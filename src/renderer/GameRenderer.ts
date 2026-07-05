/**
 * GameRenderer.ts — Master render orchestrator.
 *
 * Owns:
 *   • BackgroundRenderer   — starfield + grid
 *   • EnemyRenderer        — sprite + word labels
 *   • UIRenderer           — HUD / overlays
 *   • Screen-shake state   — trauma-based camera shake
 *
 * Call update(dt) each frame before render().
 * Call the specific render* methods depending on the current game state.
 */

import { Enemy } from '../entities/Enemy';
import { LaserEffect } from '../effects/LaserEffect';
import { ParticleSystem } from '../systems/ParticleSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { BackgroundRenderer } from './BackgroundRenderer';
import { EnemyRenderer } from './EnemyRenderer';
import { UIRenderer } from './UIRenderer';
import type { GameStats } from './UIRenderer';
import { SHAKE_CONFIG } from '../constants';

export class GameRenderer {
  private readonly bg:    BackgroundRenderer;
  readonly enemies: EnemyRenderer;        // exposed so Game can pass collision ref
  private readonly ui:    UIRenderer;

  // ── Screen shake ──────────────────────────────────────────────────
  private trauma:  number = 0;   // [0, 1]
  private shakeX:  number = 0;
  private shakeY:  number = 0;

  private gameTime: number = 0;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    collision: CollisionSystem,
    width: number,
    height: number,
  ) {
    this.bg      = new BackgroundRenderer();
    this.enemies = new EnemyRenderer(collision);
    this.ui      = new UIRenderer();

    this.bg.initialize(width, height);
  }

  // ── Per-frame update ───────────────────────────────────────────────

  update(dt: number): void {
    this.gameTime += dt;

    // Decay trauma over time.
    this.trauma = Math.max(0, this.trauma - dt * SHAKE_CONFIG.DECAY);

    // Compute shake offset (quadratic trauma for feel).
    const magnitude = this.trauma * this.trauma;
    this.shakeX = (Math.random() * 2 - 1) * SHAKE_CONFIG.MAX_OFFSET * magnitude;
    this.shakeY = (Math.random() * 2 - 1) * SHAKE_CONFIG.MAX_OFFSET * magnitude;
  }

  /** Add trauma to the screen-shake pool. Clamped to [0, 1]. */
  addShake(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  // ── Render API ─────────────────────────────────────────────────────

  /**
   * Render the full game world (background, particles, enemies, lasers).
   * Applies screen-shake transform around the world layer.
   */
  renderWorld(
    width:     number,
    height:    number,
    enemies:   Enemy[],
    particles: ParticleSystem,
    lasers:    LaserEffect[],
  ): void {
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    // Background.
    this.bg.render(ctx, width, height, this.gameTime);

    // Particles (rendered behind sprites for depth).
    particles.render(ctx);

    // Enemy sprites + labels.
    for (const enemy of enemies) {
      this.enemies.render(ctx, enemy, this.gameTime);
    }

    // Laser beams (in front of enemies).
    for (const laser of lasers) {
      laser.render(ctx);
    }

    ctx.restore();
  }

  /** Render the HUD overlay (no shake applied). */
  renderHUD(
    width:         number,
    height:        number,
    stats:         GameStats,
    waveTimeLeft:  number,
  ): void {
    this.ui.renderHUD(this.ctx, width, height, stats, waveTimeLeft);
  }

  /** Render the wave-transition countdown overlay. */
  renderWaveTransition(
    width:     number,
    height:    number,
    nextWave:  number,
    timeLeft:  number,
  ): void {
    this.ui.renderWaveTransition(this.ctx, width, height, nextWave, timeLeft);
  }

  /** Render the game-over stats overlay. */
  renderGameOver(
    width:  number,
    height: number,
    stats:  GameStats,
    alpha:  number,
  ): void {
    this.ui.renderGameOver(this.ctx, width, height, stats, alpha);
  }

  /** Render the asset loading screen. */
  renderLoading(width: number, height: number, progress: number): void {
    this.ui.renderLoading(this.ctx, width, height, progress);
  }

  /**
   * Render the canvas start screen.
   * @returns Button bounding rect for click-hit detection.
   */
  renderStartScreen(
    width:      number,
    height:     number,
    isHovering: boolean,
  ): { x: number; y: number; w: number; h: number } {
    return this.ui.renderStartScreen(this.ctx, width, height, isHovering, this.gameTime);
  }

  // ── Resize ─────────────────────────────────────────────────────────

  resize(width: number, height: number): void {
    this.bg.resize(width, height);
  }
}
