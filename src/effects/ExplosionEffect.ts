/**
 * ExplosionEffect.ts — Enemy destruction burst.
 *
 * Fires three waves of particles into the ParticleSystem:
 *   1. Main burst — fast, colourful fire particles (gravity-affected)
 *   2. Flash      — bright white/yellow instant burst
 *   3. Embers     — slow, lingering sparks that drift downward
 *
 * This is a fire-and-forget function. No instance state is kept —
 * the ParticleSystem owns the particle lifetime from this point.
 */

import { Vector2D } from '../utils/Vector';
import { ParticleSystem } from '../systems/ParticleSystem';
import { COLORS, PARTICLE_CONFIG } from '../constants';

/**
 * Emit an explosion burst centred at `position`.
 * @param position  World-space centre of the explosion.
 * @param particles The shared particle system.
 * @param scale     Multiplier for particle counts (1 = normal, 3 = game-over).
 */
export function createExplosion(
  position: Vector2D,
  particles: ParticleSystem,
  scale: number = 1,
): void {
  const s = scale;

  // ── 1. Main fire burst ─────────────────────────────────────────────
  particles.emit({
    x:      position.x,
    y:      position.y,
    count:  Math.round(PARTICLE_CONFIG.EXPLOSION_COUNT * s),
    colors: COLORS.FIRE,
    speed:  [90, 420],
    life:   [0.45, 1.55],
    size:   [3, 10],
    radial: true,
    gravity: 90,
    jitter: 10,
  });

  // ── 2. Flash (bright white/yellow) ────────────────────────────────
  particles.emit({
    x:      position.x,
    y:      position.y,
    count:  Math.round(PARTICLE_CONFIG.FLASH_COUNT * s),
    colors: ['#ffffff', '#ffffaa', '#ffee55'],
    speed:  [40, 160],
    life:   [0.12, 0.35],
    size:   [4, 9],
    radial: true,
    gravity: 0,
    jitter: 6,
  });

  // ── 3. Embers (slow, long-lived) ──────────────────────────────────
  particles.emit({
    x:      position.x,
    y:      position.y,
    count:  Math.round(PARTICLE_CONFIG.EMBER_COUNT * s),
    colors: COLORS.EMBER,
    speed:  [25, 100],
    life:   [0.9, 2.8],
    size:   [1.5, 4],
    radial: true,
    gravity: 45,
    jitter: 15,
  });
}

/**
 * Emit the special destruction burst for the player's input field.
 * Larger and uses the destruction colour palette.
 */
export function createInputDestruction(
  position: Vector2D,
  particles: ParticleSystem,
): void {
  particles.emit({
    x:      position.x,
    y:      position.y,
    count:  65,
    colors: COLORS.DESTRUCTION,
    speed:  [100, 520],
    life:   [0.7, 2.8],
    size:   [3, 13],
    radial: true,
    gravity: 110,
    jitter: 20,
  });

  // Inner white flash.
  particles.emit({
    x:      position.x,
    y:      position.y,
    count:  20,
    colors: ['#ffffff', '#aaffff'],
    speed:  [60, 200],
    life:   [0.1, 0.3],
    size:   [5, 12],
    radial: true,
    gravity: 0,
    jitter: 5,
  });
}
