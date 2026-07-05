/**
 * LaserEffect.ts — Animated energy ray from the input field to an enemy.
 *
 * A LaserEffect travels from `start` to `end` over `LASER_CONFIG.DURATION` seconds.
 * It renders as three layered strokes (outer glow → mid glow → core) with
 * canvas shadowBlur for the neon look.
 *
 * Particles are emitted midway through travel to create sparks along the path.
 *
 * Call update(dt) each frame — returns false once fully complete.
 * Call render(ctx) each frame while active.
 */

import { Vector2D } from '../utils/Vector';
import { ParticleSystem } from '../systems/ParticleSystem';
import { LASER_CONFIG, COLORS } from '../constants';

export class LaserEffect {
  private progress: number = 0;    // [0, 1] travel progress
  private sparksEmitted = false;
  private _complete = false;

  constructor(
    private readonly start: Vector2D,
    private readonly end: Vector2D,
    private readonly particles: ParticleSystem,
    private readonly duration: number = LASER_CONFIG.DURATION,
  ) {}

  // ── Public API ─────────────────────────────────────────────────────

  /**
   * Advance the laser animation.
   * @returns true while the laser is still visible, false when done.
   */
  update(dt: number): boolean {
    if (this._complete) return false;

    this.progress = Math.min(1, this.progress + dt / this.duration);

    // Emit sparks when the ray is about one-third along.
    if (this.progress > 0.25 && !this.sparksEmitted) {
      this.sparksEmitted = true;
      this.emitSparks();
    }

    if (this.progress >= 1) {
      this._complete = true;
    }

    return true;
  }

  /**
   * Render the laser at its current travel progress.
   * Call after update() each frame.
   */
  render(ctx: CanvasRenderingContext2D): void {
    // Current tip position (linearly interpolated along the ray).
    const tip = Vector2D.lerp(this.start, this.end, this.progress);

    // Fade out alpha slightly as the laser fades in and then out.
    const fade = this._complete
      ? 0
      : Math.min(1, this.progress * 8) * (1 - this.progress * 0.3);

    ctx.save();
    ctx.lineCap = 'round';

    // ── Layer 1: outer glow ───────────────────────────────────────────
    ctx.globalAlpha = 0.35 * fade;
    ctx.strokeStyle = COLORS.LASER_OUTER;
    ctx.lineWidth   = LASER_CONFIG.CORE_WIDTH * 6;
    ctx.shadowColor = COLORS.LASER_MID;
    ctx.shadowBlur  = LASER_CONFIG.GLOW_RADIUS;
    this.drawLine(ctx, this.start, tip);

    // ── Layer 2: mid glow ─────────────────────────────────────────────
    ctx.globalAlpha = 0.75 * fade;
    ctx.strokeStyle = COLORS.LASER_MID;
    ctx.lineWidth   = LASER_CONFIG.CORE_WIDTH * 2.5;
    ctx.shadowBlur  = LASER_CONFIG.GLOW_RADIUS * 0.5;
    this.drawLine(ctx, this.start, tip);

    // ── Layer 3: bright core ──────────────────────────────────────────
    ctx.globalAlpha = fade;
    ctx.strokeStyle = COLORS.LASER_CORE;
    ctx.lineWidth   = LASER_CONFIG.CORE_WIDTH;
    ctx.shadowBlur  = 4;
    this.drawLine(ctx, this.start, tip);

    // ── Tip flash ─────────────────────────────────────────────────────
    if (!this._complete && this.progress > 0.05) {
      const tipGlow = Math.min(1, (1 - this.progress) * 3);
      ctx.globalAlpha = tipGlow * 0.9;
      ctx.fillStyle   = '#ffffff';
      ctx.shadowColor = COLORS.LASER_MID;
      ctx.shadowBlur  = 20;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  get isComplete(): boolean {
    return this._complete;
  }

  // ── Private helpers ────────────────────────────────────────────────

  private drawLine(ctx: CanvasRenderingContext2D, from: Vector2D, to: Vector2D): void {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  /** Emit spark particles distributed along the laser path. */
  private emitSparks(): void {
    const clusters = LASER_CONFIG.SPARK_CLUSTERS;
    for (let i = 0; i <= clusters; i++) {
      const t   = i / clusters;
      const pos = Vector2D.lerp(this.start, this.end, t);

      this.particles.emit({
        x:      pos.x,
        y:      pos.y,
        count:  3,
        colors: COLORS.LASER_SPARKS,
        speed:  [30, 100],
        life:   [0.15, 0.45],
        size:   [1, 3],
        radial: true,
        gravity: 0,
        jitter: 5,
      });
    }

    // Extra burst at the impact point (end position).
    this.particles.emit({
      x:      this.end.x,
      y:      this.end.y,
      count:  12,
      colors: COLORS.LASER_SPARKS,
      speed:  [60, 200],
      life:   [0.2, 0.6],
      size:   [2, 5],
      radial: true,
      gravity: 20,
      jitter: 8,
    });
  }
}
