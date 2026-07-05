/**
 * WaveManager.ts — Manages infinite wave progression.
 *
 * Wave lifecycle:
 *   transition (5 s countdown) → active (wave running) → transition → …
 *
 * During 'active':
 *   • Enemies are spawned across the first SPAWN_WINDOW fraction of waveDuration.
 *   • Enemy speed ramps from baseSpeed → maxSpeed over 60% of waveDuration.
 *   • Wave ends when all spawned enemies are dead (state ≠ 'alive' | 'dying').
 *
 * Word difficulty changes every 4 waves (bracket = floor(wave / 4)).
 */

import { Enemy } from '../entities/Enemy';
import { AssetManager } from './AssetManager';
import { Vector2D } from '../utils/Vector';
import { getWordForWave } from '../words';
import { WAVE_CONFIG, SPEED_CONFIG, ENEMY_CONFIG } from '../constants';

export type WaveState = 'transition' | 'active';

export class WaveManager {
  // ── Public readable state ──────────────────────────────────────────

  currentWave: number = 0;
  private _waveState: WaveState = 'transition';

  // ── Internal timing ────────────────────────────────────────────────

  private transitionTimer: number = 0;
  private waveTimer: number = 0;
  private waveDuration: number = 0;

  // ── Spawn state ────────────────────────────────────────────────────

  private enemiesToSpawn: number = 0;
  private enemiesSpawned: number = 0;
  private spawnTimer: number = 0;
  private spawnInterval: number = 0;

  // ── Unique enemy ID counter ────────────────────────────────────────

  private nextId: number = 0;

  constructor(
    private assetManager: AssetManager,
    private canvasWidth: number,
    private canvasHeight: number,
  ) {}

  // ── Public API ─────────────────────────────────────────────────────

  /** Advance the wave simulation. Call once per frame. */
  update(
    dt: number,
    enemies: Enemy[],
    spawnCallback: (enemy: Enemy) => void,
  ): void {
    if (this._waveState === 'transition') {
      this.transitionTimer += dt;
      if (this.transitionTimer >= WAVE_CONFIG.TRANSITION_DELAY) {
        this.transitionTimer = 0;
        this.startNextWave();
      }
      return;
    }

    // ── Active wave ──────────────────────────────────────────────────

    this.waveTimer += dt;

    // Spawn enemies evenly across the spawn window.
    if (this.enemiesSpawned < this.enemiesToSpawn) {
      this.spawnTimer += dt;
      while (
        this.enemiesSpawned < this.enemiesToSpawn &&
        this.spawnTimer >= this.spawnInterval
      ) {
        this.spawnTimer -= this.spawnInterval;
        spawnCallback(this.createEnemy());
        this.enemiesSpawned++;
      }
    }

    // Wave ends when all spawned enemies are gone (not alive, not dying).
    const active = enemies.filter(e => e.state === 'alive' || e.state === 'dying').length;
    if (this.enemiesSpawned >= this.enemiesToSpawn && active === 0) {
      this._waveState = 'transition';
      this.transitionTimer = 0;
    }
  }

  /** Returns the current enemy movement speed in px/s. */
  getCurrentSpeed(): number {
    if (this._waveState !== 'active') return 0;

    const base    = SPEED_CONFIG.BASE_WAVE1 + (this.currentWave - 1) * SPEED_CONFIG.WAVE_INCREMENT;
    const max     = base * SPEED_CONFIG.MAX_MULTIPLIER;
    const waveProgress = Math.min(1, this.waveTimer / Math.max(1, this.waveDuration));

    // Ramp: linearly interpolate from base to max over RAMP_FRACTION of wave duration.
    const ramp    = Math.min(1, waveProgress / SPEED_CONFIG.RAMP_FRACTION);
    let speed     = base + (max - base) * ramp;

    if (this.isMobile) {
      speed *= SPEED_CONFIG.MOBILE_MULTIPLIER;
    }

    return speed;
  }

  /** Seconds remaining in the current wave (0 during transition). */
  getWaveTimeLeft(): number {
    if (this._waveState === 'transition') return 0;
    return Math.max(0, this.waveDuration - this.waveTimer);
  }

  /** Seconds remaining in the inter-wave transition countdown. */
  getTransitionTimeLeft(): number {
    return Math.max(0, WAVE_CONFIG.TRANSITION_DELAY - this.transitionTimer);
  }

  /** Returns 0–1 progress through the current wave (capped at 1). */
  getWaveProgress(): number {
    if (this._waveState !== 'active' || this.waveDuration === 0) return 0;
    return Math.min(1, this.waveTimer / this.waveDuration);
  }

  /** Wave state: 'active' | 'transition'. */
  get waveState(): WaveState {
    return this._waveState;
  }

  get isTransitioning(): boolean {
    return this._waveState === 'transition';
  }

  /** Wave duration for wave N (used externally for display). */
  waveDurationFor(wave: number): number {
    return WAVE_CONFIG.BASE_DURATION + (wave - 1) * WAVE_CONFIG.DURATION_INCREMENT;
  }

  /** Update canvas dimensions (called on window resize). */
  resize(width: number, height: number): void {
    this.canvasWidth  = width;
    this.canvasHeight = height;
  }

  // ── Private helpers ────────────────────────────────────────────────

  private get isMobile(): boolean {
    return this.canvasWidth < 768;
  }

  private startNextWave(): void {
    this.currentWave++;
    this._waveState = 'active';
    this.waveTimer = 0;
    this.spawnTimer = 0;
    this.enemiesSpawned = 0;

    this.waveDuration   = this.waveDurationFor(this.currentWave);
    this.enemiesToSpawn = this.calcEnemyCount(this.currentWave);

    // Distribute spawns over the first SPAWN_WINDOW of the wave.
    this.spawnInterval = (this.waveDuration * WAVE_CONFIG.SPAWN_WINDOW)
      / Math.max(1, this.enemiesToSpawn);

    console.log(
      `[WaveManager] Wave ${this.currentWave} started | ` +
      `${this.enemiesToSpawn} enemies | ${this.waveDuration}s | ` +
      `spawn interval: ${this.spawnInterval.toFixed(2)}s`,
    );
  }

  /**
   * Enemy count formula per spec:
   *   Wave 1  → 10
   *   Wave N (N ≥ 2) → 15 * (N - 1)
   */
  private calcEnemyCount(wave: number): number {
    return wave === 1 ? WAVE_CONFIG.BASE_ENEMIES : 15 * (wave - 1);
  }

  private createEnemy(): Enemy {
    const center = new Vector2D(this.canvasWidth / 2, this.canvasHeight / 2);
    const position = this.randomEdgePosition();
    const { sprite, index } = this.assetManager.getRandomSprite();
    const word = getWordForWave(this.currentWave);

    return new Enemy(
      { id: this.nextId++, position, word, sprite, spriteIndex: index },
      center,
    );
  }

  /** Pick a random point just outside one of the four canvas edges (or only top for mobile). */
  private randomEdgePosition(): Vector2D {
    const pad = ENEMY_CONFIG.SPAWN_PADDING;
    const w   = this.canvasWidth;
    const h   = this.canvasHeight;

    const edge = this.isMobile ? 0 : Math.floor(Math.random() * 4);
    switch (edge) {
      case 0: // Top edge
        return new Vector2D(Math.random() * (w + pad * 2) - pad, -pad);
      case 1: // Right edge
        return new Vector2D(w + pad, Math.random() * (h + pad * 2) - pad);
      case 2: // Bottom edge
        return new Vector2D(Math.random() * (w + pad * 2) - pad, h + pad);
      default: // Left edge
        return new Vector2D(-pad, Math.random() * (h + pad * 2) - pad);
    }
  }
}
