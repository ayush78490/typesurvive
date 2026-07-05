/**
 * Vector.ts — 2D vector mathematics utility
 * Used throughout the engine for positions, directions, and velocities.
 */

export class Vector2D {
  constructor(
    public x: number,
    public y: number,
  ) {}

  /** Returns a new vector that is the sum of this and another vector. */
  add(other: Vector2D): Vector2D {
    return new Vector2D(this.x + other.x, this.y + other.y);
  }

  /** Returns a new vector that is the difference of this minus another. */
  sub(other: Vector2D): Vector2D {
    return new Vector2D(this.x - other.x, this.y - other.y);
  }

  /** Returns a new vector scaled by a scalar factor. */
  scale(factor: number): Vector2D {
    return new Vector2D(this.x * factor, this.y * factor);
  }

  /** Returns the Euclidean magnitude (length) of this vector. */
  magnitude(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  /** Returns a unit-length (normalized) copy of this vector. */
  normalize(): Vector2D {
    const mag = this.magnitude();
    if (mag === 0) return new Vector2D(0, 0);
    return this.scale(1 / mag);
  }

  /** Returns the Euclidean distance from this position to another. */
  distanceTo(other: Vector2D): number {
    return this.sub(other).magnitude();
  }

  /** Returns a deep copy of this vector. */
  clone(): Vector2D {
    return new Vector2D(this.x, this.y);
  }

  /** Mutates this vector by adding another vector (avoids allocation). */
  addInPlace(other: Vector2D): this {
    this.x += other.x;
    this.y += other.y;
    return this;
  }

  /** Returns the dot product with another vector. */
  dot(other: Vector2D): number {
    return this.x * other.x + this.y * other.y;
  }

  /** Returns the angle of this vector in radians (atan2). */
  angle(): number {
    return Math.atan2(this.y, this.x);
  }

  // ── Static helpers ────────────────────────────────────────────────

  /** Linearly interpolate between two vectors. t should be in [0, 1]. */
  static lerp(a: Vector2D, b: Vector2D, t: number): Vector2D {
    return new Vector2D(
      a.x + (b.x - a.x) * t,
      a.y + (b.y - a.y) * t,
    );
  }

  /** Create a vector from an angle in radians and a length. */
  static fromAngle(angle: number, length: number = 1): Vector2D {
    return new Vector2D(Math.cos(angle) * length, Math.sin(angle) * length);
  }

  /** Returns the zero vector. */
  static zero(): Vector2D {
    return new Vector2D(0, 0);
  }
}
