/**
 * Game.ts — Central game controller and state machine.
 *
 * States:
 *   loading          → assets are loading (shows loading screen)
 *   wave_transition  → between waves (5 s countdown shown)
 *   playing          → wave is active, enemies move and player types
 *   game_over        → enemy reached the input field (game over screen fades in)
 *
 * Typing system:
 *   • The HTML <input> captures all keystrokes natively.
 *   • On each 'input' event, the current value is matched against all alive
 *     enemy words.
 *   • Once a prefix match is found, that enemy is "locked" — further typing
 *     continues targeting it even if another enemy would become a better match.
 *     The lock breaks if the typed string no longer starts with that word.
 *   • On exact match → fire laser → clear input.
 *
 * Accuracy:
 *   • Every net-forward key press is counted as a typed character.
 *   • On each kill, the word length is added to correctChars.
 *   • accuracy = correctChars / typedChars * 100 (capped at 100%).
 */

import { Enemy } from './entities/Enemy';
import { PlayerInput } from './entities/PlayerInput';
import { WaveManager } from './systems/WaveManager';
import { ParticleSystem } from './systems/ParticleSystem';
import { CollisionSystem } from './systems/CollisionSystem';
import { AssetManager } from './systems/AssetManager';
import { LaserEffect } from './effects/LaserEffect';
import { createExplosion, createInputDestruction } from './effects/ExplosionEffect';
import { GameRenderer } from './renderer/GameRenderer';
import type { GameStats } from './renderer/UIRenderer';
import { SHAKE_CONFIG, SCORE_CONFIG, LASER_CONFIG } from './constants';

type GameState = 'loading' | 'start' | 'wave_transition' | 'playing' | 'game_over';

export class Game {
  // ── Canvas & context ───────────────────────────────────────────────

  private readonly canvas: HTMLCanvasElement;
  private readonly ctx:    CanvasRenderingContext2D;

  // ── Systems ────────────────────────────────────────────────────────

  private readonly assetManager: AssetManager;
  private          waveManager:  WaveManager;   // recreated on restart
  private readonly particles:    ParticleSystem;
  private readonly collision:    CollisionSystem;
  private readonly playerInput:  PlayerInput;
  private readonly renderer:     GameRenderer;

  // ── Entity pools ───────────────────────────────────────────────────

  private enemies: Enemy[]       = [];
  private lasers:  LaserEffect[] = [];

  // ── Game state ─────────────────────────────────────────────────────

  private state: GameState = 'loading';

  /** Previous WaveManager state — used to detect transition boundaries. */
  private prevWaveState: 'active' | 'transition' = 'transition';

  // ── Statistics ─────────────────────────────────────────────────────

  private score:             number = 0;
  private combo:             number = 0;
  private comboTimer:        number = 0;
  private enemiesDestroyed:  number = 0;
  private wavesCleared:      number = 0;
  private typedChars:        number = 0;  // total forward keystrokes
  private correctChars:      number = 0;  // chars from successfully killed words
  private lastInputLength:   number = 0;  // track net-forward presses

  // ── Game-over ──────────────────────────────────────────────────────

  private gameOverAlpha:     number = 0;
  private restartButtonEl:   HTMLButtonElement | null = null;

  // ── Typing target lock ─────────────────────────────────────────────

  private lockedTarget: Enemy | null = null;

  // ── Mouse tracking (for start screen button hover) ────────────────

  private mouseX: number = 0;
  private mouseY: number = 0;

  // Cached start button rect (updated each render frame).
  private startBtnRect = { x: 0, y: 0, w: 0, h: 0 };

  // ── Canvas dimensions ──────────────────────────────────────────────

  private width:  number;
  private height: number;

  // ──────────────────────────────────────────────────────────────────

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
    if (!canvas) throw new Error('Game: #game-canvas not found');
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d', { alpha: false })!;

    this.resize();
    this.width  = canvas.width;
    this.height = canvas.height;

    // Systems.
    this.assetManager = new AssetManager();
    this.particles    = new ParticleSystem();
    this.playerInput  = new PlayerInput('typing-input', this.width, this.height);
    this.collision    = new CollisionSystem(this.playerInput.center);

    this.waveManager  = this.createWaveManager();

    this.renderer = new GameRenderer(
      this.ctx,
      this.collision,
      this.width,
      this.height,
    );

    this.setupEventListeners();
  }

  // ── Initialization ─────────────────────────────────────────────────

  /** Load assets and begin the first wave transition. */
  async init(): Promise<void> {
    this.state = 'loading';
    this.renderer.renderLoading(this.width, this.height, 0);

    await this.assetManager.load((loaded, total) => {
      // Render loading progress (called from async context — no game loop yet).
      this.renderer.renderLoading(this.width, this.height, loaded / total);
    });

    // After loading → show the start screen (not auto-start).
    this.state = 'start';
    // Hide the input field until the game actually begins.
    (document.getElementById('typing-input') as HTMLInputElement).style.display = 'none';
  }

  // ── Main loop ──────────────────────────────────────────────────────

  /** Called every frame by main.ts. dt is capped to prevent spiral-of-death. */
  update(dt: number): void {
    // Always update renderer (screen shake decay).
    this.renderer.update(dt);

    // Always update particles and laser effects.
    this.particles.update(dt);
    this.lasers = this.lasers.filter(l => l.update(dt));

    if (this.state === 'loading') return;
    if (this.state === 'start')   return;  // No simulation on start screen.

    if (this.state === 'game_over') {
      this.gameOverAlpha = Math.min(1, this.gameOverAlpha + dt * 1.8);
      return;
    }

    // ── Combo timeout ──────────────────────────────────────────────────
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // ── Wave manager ───────────────────────────────────────────────────
    this.waveManager.update(dt, this.enemies, (enemy) => {
      this.enemies.push(enemy);
    });

    // Detect state changes driven by the wave manager.
    const currentWaveState = this.waveManager.waveState;
    if (this.prevWaveState === 'active' && currentWaveState === 'transition') {
      // Wave just ended naturally — all enemies killed.
      this.wavesCleared = this.waveManager.currentWave;
      this.state = 'wave_transition';
    } else if (this.prevWaveState === 'transition' && currentWaveState === 'active') {
      // New wave has started.
      this.state = 'playing';
    }
    this.prevWaveState = currentWaveState;

    // ── Enemy updates ──────────────────────────────────────────────────
    const speed = this.waveManager.getCurrentSpeed();
    for (const enemy of this.enemies) {
      enemy.update(dt, speed);
    }

    // Prune fully-dead enemies.
    this.enemies = this.enemies.filter(e => e.state !== 'dead');

    // ── Collision check ────────────────────────────────────────────────
    if (this.state === 'playing') {
      const collider = this.collision.checkCollision(this.enemies);
      if (collider) this.triggerGameOver();
    }
  }

  render(): void {
    const { width, height } = this;
    const stats = this.buildStats();

    if (this.state === 'loading') {
      this.renderer.renderLoading(width, height, 0);
      return;
    }

    // ── Start screen ───────────────────────────────────────────────────
    if (this.state === 'start') {
      const isHovering = this.isMouseOverStartBtn();
      this.startBtnRect = this.renderer.renderStartScreen(width, height, isHovering);
      return;
    }

    // ── World (with shake) ─────────────────────────────────────────────
    this.renderer.renderWorld(width, height, this.enemies, this.particles, this.lasers);

    // ── HUD ────────────────────────────────────────────────────────────
    this.renderer.renderHUD(width, height, stats, this.waveManager.getWaveTimeLeft());

    // ── Overlays ───────────────────────────────────────────────────────
    if (this.state === 'wave_transition') {
      this.renderer.renderWaveTransition(
        width, height,
        this.waveManager.currentWave + 1,
        this.waveManager.getTransitionTimeLeft(),
      );
    }

    if (this.state === 'game_over') {
      this.renderer.renderGameOver(width, height, stats, this.gameOverAlpha);
    }
  }

  // ── Private: typing system ─────────────────────────────────────────

  private handleInput(): void {
    if (this.state !== 'playing') return;

    const typed = this.playerInput.getValue().trim();

    // Track accuracy: count net-forward characters.
    if (typed.length > this.lastInputLength) {
      this.typedChars += typed.length - this.lastInputLength;
    }
    this.lastInputLength = typed.length;

    // ── Reset all targeting first ──────────────────────────────────────
    for (const enemy of this.enemies) {
      enemy.isTargeted  = false;
      enemy.typedPrefix = '';
    }

    if (typed.length === 0) {
      this.lockedTarget = null;
      this.playerInput.setTargeted(false);
      return;
    }

    // ── Try to keep the locked target ─────────────────────────────────
    if (this.lockedTarget && this.lockedTarget.isAlive()) {
      const word = this.lockedTarget.word.toLowerCase();
      if (word.startsWith(typed)) {
        // Locked target still matches — continue targeting it.
        this.lockedTarget.isTargeted  = true;
        this.lockedTarget.typedPrefix = typed;
        this.playerInput.setTargeted(true);

        // Exact match → kill.
        if (typed === word) {
          this.killEnemy(this.lockedTarget);
        }
        return;
      } else {
        // Typed string no longer matches locked target — release lock.
        this.lockedTarget = null;
      }
    }

    // ── Find new best target (closest to center, prefix match) ─────────
    let bestTarget: Enemy | null = null;
    let minDist = Infinity;

    for (const enemy of this.enemies) {
      if (!enemy.isAlive()) continue;
      const word = enemy.word.toLowerCase();
      if (!word.startsWith(typed)) continue;

      // Prioritise exact matches.
      if (word === typed) {
        bestTarget = enemy;
        break;
      }

      const dist = enemy.position.distanceTo(this.playerInput.center);
      if (dist < minDist) {
        minDist    = dist;
        bestTarget = enemy;
      }
    }

    if (bestTarget) {
      this.lockedTarget          = bestTarget;
      bestTarget.isTargeted      = true;
      bestTarget.typedPrefix     = typed;
      this.playerInput.setTargeted(true);

      if (typed === bestTarget.word.toLowerCase()) {
        this.killEnemy(bestTarget);
      }
    } else {
      this.lockedTarget = null;
      this.playerInput.setTargeted(false);
    }
  }

  // ── Private: kill an enemy ─────────────────────────────────────────

  private killEnemy(enemy: Enemy): void {
    // Clear input immediately for the next word.
    this.playerInput.clear();
    this.lastInputLength = 0;
    this.lockedTarget    = null;

    // Accuracy: count chars from this word.
    this.correctChars += enemy.word.length;

    // Fire laser from input center to enemy position.
    const laser = new LaserEffect(
      this.playerInput.center.clone(),
      enemy.position.clone(),
      this.particles,
    );
    this.lasers.push(laser);

    // Delay explosion until the laser reaches the enemy.
    const delayMs = LASER_CONFIG.DURATION * 1000;
    setTimeout(() => {
      if (enemy.state !== 'alive') return; // Already dead (e.g., game over).

      enemy.triggerDeath();
      createExplosion(enemy.position, this.particles);
      this.renderer.addShake(SHAKE_CONFIG.ENEMY_KILL);

      this.enemiesDestroyed++;
      this.combo++;
      this.comboTimer = SCORE_CONFIG.COMBO_TIMEOUT;

      const tier = Math.max(1, Math.floor(this.combo / SCORE_CONFIG.KILLS_PER_TIER));
      this.score += SCORE_CONFIG.BASE_PER_KILL * tier;
    }, delayMs);
  }

  // ── Private: game over ─────────────────────────────────────────────

  private triggerGameOver(): void {
    if (this.state === 'game_over') return;

    this.state = 'game_over';

    // Destroy the input field visually.
    this.playerInput.destroy();

    // Big particle burst at the center.
    createInputDestruction(this.playerInput.center, this.particles);
    this.renderer.addShake(SHAKE_CONFIG.GAME_OVER);

    // Show restart button after the game-over overlay finishes fading in.
    setTimeout(() => this.showRestartButton(), 1600);
  }

  private showRestartButton(): void {
    this.restartButtonEl?.remove();

    const btn = document.createElement('button');
    btn.id          = 'restart-btn';
    btn.textContent = 'PLAY AGAIN';
    Object.assign(btn.style, {
      position:    'absolute',
      left:        '50%',
      top:         '50%',
      transform:   'translate(-50%, 145px)',
      padding:     '14px 56px',
      background:  'transparent',
      border:      '2px solid #00f5ff',
      borderRadius:'8px',
      color:       '#00f5ff',
      fontFamily:  "'Orbitron', monospace",
      fontSize:    '18px',
      fontWeight:  '700',
      letterSpacing:'4px',
      cursor:      'pointer',
      boxShadow:   '0 0 24px rgba(0,245,255,0.5), 0 0 50px rgba(0,245,255,0.2)',
      transition:  'all 0.2s ease',
      zIndex:      '20',
    });

    btn.addEventListener('mouseover', () => {
      btn.style.background  = 'rgba(0,245,255,0.12)';
      btn.style.boxShadow   = '0 0 36px rgba(0,245,255,0.8), 0 0 72px rgba(0,245,255,0.4)';
      btn.style.letterSpacing = '6px';
    });
    btn.addEventListener('mouseout', () => {
      btn.style.background  = 'transparent';
      btn.style.boxShadow   = '0 0 24px rgba(0,245,255,0.5), 0 0 50px rgba(0,245,255,0.2)';
      btn.style.letterSpacing = '4px';
    });

    btn.addEventListener('click', () => this.restart());

    document.getElementById('game-container')!.appendChild(btn);
    this.restartButtonEl = btn;
  }

  // ── Private: restart ───────────────────────────────────────────────

  private restart(): void {
    // Reset all state.
    this.enemies           = [];
    this.lasers            = [];
    this.score             = 0;
    this.combo             = 0;
    this.comboTimer        = 0;
    this.enemiesDestroyed  = 0;
    this.wavesCleared      = 0;
    this.typedChars        = 0;
    this.correctChars      = 0;
    this.lastInputLength   = 0;
    this.lockedTarget      = null;
    this.gameOverAlpha     = 0;
    this.prevWaveState     = 'transition';

    // Recreate wave manager (clean slate).
    this.waveManager = this.createWaveManager();

    // Reset DOM.
    this.playerInput.reset();
    this.restartButtonEl?.remove();
    this.restartButtonEl = null;

    // Return to start screen.
    const inputEl = document.getElementById('typing-input') as HTMLInputElement;
    inputEl.style.display = 'none';
    this.state = 'start';
  }

  // ── Private: event listeners ───────────────────────────────────────

  private setupEventListeners(): void {
    // Resize.
    window.addEventListener('resize', () => {
      this.resize();
      this.width  = this.canvas.width;
      this.height = this.canvas.height;
      this.playerInput.resize(this.width, this.height);
      this.collision.updateCenter(this.playerInput.center);
      this.waveManager.resize(this.width, this.height);
      this.renderer.resize(this.width, this.height);
    });

    // Mouse tracking (for start screen button hover).
    this.canvas.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
      // Change cursor on hover over start button.
      if (this.state === 'start') {
        this.canvas.style.cursor = this.isMouseOverStartBtn() ? 'pointer' : 'default';
      }
    });

    // Canvas click — start screen button OR re-focus input.
    this.canvas.addEventListener('click', (e) => {
      if (this.state === 'start') {
        if (this.isMouseOverStartBtn()) {
          this.beginGame();
        }
      } else if (this.state !== 'game_over') {
        this.playerInput.focus();
      }
    });

    // Any key press on the start screen starts the game.
    window.addEventListener('keydown', (e) => {
      if (this.state === 'start') {
        // Ignore pure modifier keys.
        if (!['Shift','Control','Alt','Meta','Tab'].includes(e.key)) {
          this.beginGame();
        }
      }
    });

    // Typing.
    this.playerInput.onInput(() => this.handleInput());

    // Prevent space/enter from doing weird things.
    this.playerInput.onKeyDown((e) => {
      if (e.key === ' ' || e.key === 'Enter') e.preventDefault();
    });

    // Re-focus input if user accidentally clicks elsewhere.
    this.playerInput.onBlur(() => {
      if (this.state === 'playing' || this.state === 'wave_transition') {
        requestAnimationFrame(() => this.playerInput.focus());
      }
    });
  }

  // ── Private: start game ────────────────────────────────────────────

  private beginGame(): void {
    this.state = 'wave_transition';
    this.canvas.style.cursor = 'default';
    // Show and focus the typing input.
    const inputEl = document.getElementById('typing-input') as HTMLInputElement;
    inputEl.style.display = '';
    this.playerInput.focus();
  }

  private isMouseOverStartBtn(): boolean {
    const r = this.startBtnRect;
    return (
      this.mouseX >= r.x && this.mouseX <= r.x + r.w &&
      this.mouseY >= r.y && this.mouseY <= r.y + r.h
    );
  }

  // ── Private: helpers ───────────────────────────────────────────────

  private resize(): void {
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  private createWaveManager(): WaveManager {
    return new WaveManager(
      this.assetManager,
      this.canvas.width,
      this.canvas.height,
    );
  }

  private buildStats(): GameStats {
    const accuracy = this.typedChars === 0
      ? 100
      : Math.min(100, (this.correctChars / this.typedChars) * 100);

    return {
      wave:             this.waveManager.currentWave,
      score:            this.score,
      combo:            this.combo,
      accuracy,
      enemiesDestroyed: this.enemiesDestroyed,
      wavesCleared:     this.wavesCleared,
    };
  }
}
