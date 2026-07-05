/**
 * Enemy.ts — The Enemy entity.
 *
 * Each enemy spawns outside the canvas and marches toward the center.
 * It holds its assigned word, current typed prefix (for UI highlighting),
 * sprite reference, and animation state (bob, glow pulse, death fade).
 */

import { Vector2D } from '../utils/Vector';
import { ENEMY_CONFIG } from '../constants';

export type EnemyState = 'alive' | 'dying' | 'dead';

export interface EnemyConfig {
  id: number;
  position: Vector2D;
  word: string;
  sprite: HTMLImageElement;
  spriteIndex: number;
}

export class Enemy {
  readonly id: number;

  /** World-space position of the enemy's center. */
  position: Vector2D;

  /** Pre-computed normalised direction vector toward the canvas center. */
  readonly direction: Vector2D;

  /** The word the player must type to destroy this enemy. */
  readonly word: string;

  /** Typed prefix that has been confirmed as matching this enemy's word. */
  typedPrefix: string = '';

  /** Whether this enemy is the active typing target. */
  isTargeted: boolean = false;

  /** Sprite reference and index for rendering. */
  sprite: HTMLImageElement;
  spriteIndex: number;

  // ── State machine ──────────────────────────────────────────────────

  state: EnemyState = 'alive';

  /** Alpha for death fade — starts at 1, trends to 0 during death. */
  alpha: number = 1;

  /** Scale factor — grows slightly during death burst. */
  private _scale: number = 1;

  // ── Animation fields ───────────────────────────────────────────────

  /** Current vertical bob offset in pixels. */
  private bobOffset: number = 0;

  /** Per-enemy randomised bob frequency multiplier. */
  private readonly bobFreq: number;

  /** Per-enemy random phase offset so enemies don't bob in sync. */
  private readonly bobPhase: number;

  /** Current glow phase (cycles with time). */
  private glowPhase: number;

  // ── Death timer ────────────────────────────────────────────────────

  private deathTimer: number = 0;
  private readonly DEATH_DURATION = ENEMY_CONFIG.DEATH_DURATION;

  // ── Spawn fade-in ──────────────────────────────────────────────────

  private spawnTimer: number = 0;
  private readonly SPAWN_FADE_DURATION = 0.4;

  constructor(config: EnemyConfig, canvasCenter: Vector2D) {
    this.id = config.id;
    this.position = config.position.clone();
    this.word = config.word;
    this.sprite = config.sprite;
    this.spriteIndex = config.spriteIndex;

    // Direction toward center is fixed at spawn time.
    const delta = canvasCenter.sub(this.position);
    this.direction = delta.normalize();

    // Randomise animation so each enemy feels independent.
    this.bobFreq   = 1.2 + Math.random() * 1.8;
    this.bobPhase  = Math.random() * Math.PI * 2;
    this.glowPhase = Math.random() * Math.PI * 2;

    // Start invisible for spawn fade-in.
    this.alpha = 0;
  }

  // ── Public API ─────────────────────────────────────────────────────

  /**
   * Advance the enemy's simulation by `dt` seconds.
   * @param dt    Delta time in seconds.
   * @param speed Current movement speed in px/s (driven by WaveManager).
   */
  update(dt: number, speed: number): void {
    if (this.state === 'dead') return;

    if (this.state === 'dying') {
      this.deathTimer += dt;
      const progress = this.deathTimer / this.DEATH_DURATION;
      this.alpha  = 1 - progress;
      this._scale = 1 + progress * 0.6;

      if (this.deathTimer >= this.DEATH_DURATION) {
        this.state = 'dead';
      }
      return;
    }

    // Spawn fade-in.
    if (this.spawnTimer < this.SPAWN_FADE_DURATION) {
      this.spawnTimer += dt;
      this.alpha = Math.min(1, this.spawnTimer / this.SPAWN_FADE_DURATION);
    }

    // Move toward center.
    this.position = this.position.add(this.direction.scale(speed * dt));

    // Bobbing animation (sinusoidal vertical offset).
    const t = performance.now() / 1000;
    this.bobOffset = Math.sin(t * this.bobFreq * Math.PI * 2 + this.bobPhase)
      * ENEMY_CONFIG.BOB_AMPLITUDE;

    // Advance glow phase.
    this.glowPhase += dt * 2.5;
  }

  /** Trigger the death animation sequence. */
  triggerDeath(): void {
    if (this.state !== 'alive') return;
    this.state = 'dying';
    this.deathTimer = 0;
  }

  /** Returns true when the enemy is alive and participating in gameplay. */
  isAlive(): boolean {
    return this.state === 'alive';
  }

  /**
   * The position to render the sprite at — includes the bob offset.
   * Separate from `position` so collision still uses the non-bobbed position.
   */
  get renderPosition(): Vector2D {
    return new Vector2D(this.position.x, this.position.y + this.bobOffset);
  }

  /** Current render scale (1 normally, > 1 during death burst). */
  get scale(): number {
    return this._scale;
  }

  /**
   * Glow intensity in [0.25, 1.0], oscillating with time.
   * Spikes to 1 when targeted.
   */
  get glowIntensity(): number {
    if (this.isTargeted) return 1.0;
    return 0.35 + (Math.sin(this.glowPhase) * 0.5 + 0.5) * 0.4;
  }
}
