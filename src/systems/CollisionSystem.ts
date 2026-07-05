/**
 * CollisionSystem.ts — Detects when an enemy has reached the center input field.
 *
 * Each frame, checks the distance from every alive enemy's world-space position
 * to the input field center. If the distance falls below the combined radii
 * (input radius + enemy collision radius), a game-over collision is reported.
 */

import { Enemy } from '../entities/Enemy';
import { Vector2D } from '../utils/Vector';
import { INPUT_CONFIG, ENEMY_CONFIG } from '../constants';

export class CollisionSystem {
  private inputCenter: Vector2D;

  /** Combined collision radius = input radius + enemy collision radius. */
  private readonly collisionThreshold: number =
    INPUT_CONFIG.RADIUS + ENEMY_CONFIG.COLLISION_RADIUS;

  /** Inner warning radius — enemies glow red when inside this. */
  private readonly warningThreshold: number =
    INPUT_CONFIG.RADIUS + ENEMY_CONFIG.COLLISION_RADIUS * 6;

  constructor(inputCenter: Vector2D) {
    this.inputCenter = inputCenter;
  }

  /** Called on window resize to keep the center reference accurate. */
  updateCenter(center: Vector2D): void {
    this.inputCenter = center;
  }

  /**
   * Check all alive enemies against the input field.
   * Returns the first enemy that has collided, or null if none.
   */
  checkCollision(enemies: Enemy[]): Enemy | null {
    for (const enemy of enemies) {
      if (!enemy.isAlive()) continue;
      if (enemy.position.distanceTo(this.inputCenter) < this.collisionThreshold) {
        return enemy;
      }
    }
    return null;
  }

  /**
   * Returns true if the enemy is inside the warning radius
   * (approaching danger zone — used by renderer for red tint).
   */
  isInWarningZone(enemy: Enemy): boolean {
    return enemy.position.distanceTo(this.inputCenter) < this.warningThreshold;
  }
}
