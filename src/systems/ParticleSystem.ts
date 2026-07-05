/**
 * ParticleSystem.ts — Pool-based particle engine.
 *
 * Pre-allocates a fixed pool of Particle objects to avoid garbage collection
 * spikes during intense gameplay. Particles are emitted via emit() and
 * automatically returned to the pool when their lifetime expires.
 *
 * Supports per-particle: position, velocity, gravity, lifetime, colour,
 * and size-fade-over-lifetime.
 */

import { PARTICLE_CONFIG } from '../constants';

// ── Internal particle data (flat struct — avoids allocation) ─────────────────

interface Particle {
  active:   boolean;
  x:        number;
  y:        number;
  vx:       number;
  vy:       number;
  life:     number;  // remaining seconds
  maxLife:  number;
  color:    string;
  size:     number;  // current radius (shrinks to 0 by end)
  maxSize:  number;
  gravity:  number;  // downward acceleration (px/s²)
}

// ── Public emit configuration ────────────────────────────────────────────────

export interface EmitConfig {
  /** World-space origin of the burst. */
  x: number;
  y: number;

  /** Number of particles to emit. */
  count: number;

  /** Array of CSS color strings — each particle picks one at random. */
  colors: readonly string[];

  /** Speed range [min, max] in px/s. Default [50, 250]. */
  speed?: [number, number];

  /** Angle range [min, max] in radians. Default full circle. */
  angle?: [number, number];

  /** Lifetime range [min, max] in seconds. Default [0.4, 1.4]. */
  life?: [number, number];

  /** Radius range [min, max] in pixels. Default [2, 7]. */
  size?: [number, number];

  /**
   * If set, overrides `angle` and emits in all directions
   * (angle is sampled uniformly over [0, 2π]).
   */
  radial?: boolean;

  /** Downward gravity applied to each particle (px/s²). Default 0. */
  gravity?: number;

  /** Optional small random position jitter radius in pixels. */
  jitter?: number;
}

// ── System class ─────────────────────────────────────────────────────────────

export class ParticleSystem {
  private readonly pool: Particle[];
  private activeCount: number = 0;

  constructor(poolSize: number = PARTICLE_CONFIG.POOL_SIZE) {
    // Pre-allocate all particles up front.
    this.pool = Array.from({ length: poolSize }, (): Particle => ({
      active:  false,
      x: 0, y: 0,
      vx: 0, vy: 0,
      life: 0, maxLife: 1,
      color: '#ffffff',
      size: 4, maxSize: 4,
      gravity: 0,
    }));
  }

  // ── Emit ───────────────────────────────────────────────────────────

  /** Emit a burst of particles according to the given config. */
  emit(cfg: EmitConfig): void {
    const jitter = cfg.jitter ?? 0;

    for (let i = 0; i < cfg.count; i++) {
      const p = this.acquire();
      if (!p) break; // Pool exhausted — skip remaining particles.

      const angle   = cfg.radial
        ? Math.random() * Math.PI * 2
        : lerp(cfg.angle?.[0] ?? 0, cfg.angle?.[1] ?? Math.PI * 2, Math.random());
      const speed   = lerp(cfg.speed?.[0]  ?? 50,  cfg.speed?.[1]  ?? 250,  Math.random());
      const life    = lerp(cfg.life?.[0]   ?? 0.4, cfg.life?.[1]   ?? 1.4,  Math.random());
      const size    = lerp(cfg.size?.[0]   ?? 2,   cfg.size?.[1]   ?? 7,    Math.random());
      const colorI  = Math.floor(Math.random() * cfg.colors.length);

      p.active  = true;
      p.x       = cfg.x + (Math.random() - 0.5) * jitter * 2;
      p.y       = cfg.y + (Math.random() - 0.5) * jitter * 2;
      p.vx      = Math.cos(angle) * speed;
      p.vy      = Math.sin(angle) * speed;
      p.life    = life;
      p.maxLife = life;
      p.color   = cfg.colors[colorI];
      p.size    = size;
      p.maxSize = size;
      p.gravity = cfg.gravity ?? 0;

      this.activeCount++;
    }
  }

  // ── Update ─────────────────────────────────────────────────────────

  /** Advance all active particles. Call once per frame. */
  update(dt: number): void {
    for (const p of this.pool) {
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.activeCount--;
        continue;
      }

      // Integrate position.
      p.x  += p.vx * dt;
      p.y  += p.vy * dt;
      p.vy += p.gravity * dt;

      // Damping (slight air resistance).
      p.vx *= 0.97;
      p.vy *= 0.97;

      // Shrink particle radius linearly toward zero.
      p.size = p.maxSize * (p.life / p.maxLife);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────

  /** Draw all active particles onto the canvas. */
  render(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    for (const p of this.pool) {
      if (!p.active || p.size <= 0.3) continue;

      const alpha = p.life / p.maxLife; // Fade out linearly.

      ctx.globalAlpha = alpha;
      ctx.fillStyle   = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur  = p.size * 2.5;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }

  /** Number of currently active (live) particles in the pool. */
  get active(): number {
    return this.activeCount;
  }

  // ── Private helpers ────────────────────────────────────────────────

  /** Retrieve an inactive particle from the pool, or null if pool is full. */
  private acquire(): Particle | null {
    for (const p of this.pool) {
      if (!p.active) return p;
    }
    return null;
  }
}

// ── Module-level utility ─────────────────────────────────────────────────────

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
