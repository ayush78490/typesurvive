/**
 * Random.ts — Random number / selection utilities
 * Centralises all randomness so it can easily be seeded later.
 */

export class Random {
  /** Uniform float in [min, max). */
  static float(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  /** Uniform integer in [min, max] (inclusive on both ends). */
  static int(min: number, max: number): number {
    return Math.floor(min + Math.random() * (max - min + 1));
  }

  /** Pick a random element from an array. */
  static pick<T>(array: readonly T[]): T {
    return array[Math.floor(Math.random() * array.length)];
  }

  /** Random angle in radians [0, 2π). */
  static angle(): number {
    return Math.random() * Math.PI * 2;
  }

  /** Returns -1 or 1 with equal probability. */
  static sign(): number {
    return Math.random() < 0.5 ? -1 : 1;
  }

  /** Returns true with the given probability (default 50%). */
  static bool(probability: number = 0.5): boolean {
    return Math.random() < probability;
  }

  /** Gaussian-distributed random number (Box–Muller transform). */
  static gaussian(mean: number = 0, std: number = 1): number {
    const u = 1 - Math.random();
    const v = Math.random();
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    return mean + z * std;
  }

  /** Shuffle an array in-place using Fisher-Yates and return it. */
  static shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }
}
