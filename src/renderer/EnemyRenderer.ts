/**
 * EnemyRenderer.ts — Renders a single enemy sprite + word label.
 *
 * Per enemy each frame:
 *   • Draw a soft glow ring beneath the sprite (colour changes when targeted).
 *   • Draw the sprite image (with shadowBlur for neon effect).
 *   • Draw a pill-shaped word label above the sprite showing typed vs remaining.
 *   • Add a red warning vignette when the enemy is close to the center.
 */

import { Enemy } from '../entities/Enemy';
import { CollisionSystem } from '../systems/CollisionSystem';
import { ENEMY_CONFIG, COLORS } from '../constants';

export class EnemyRenderer {
  constructor(private collision: CollisionSystem) {}

  /**
   * Render one enemy (sprite + word label).
   * @param time  Game time in seconds (used for glow animation).
   */
  render(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number): void {
    if (enemy.state === 'dead') return;

    const pos   = enemy.renderPosition;
    const size  = ENEMY_CONFIG.SPRITE_SIZE;
    const scale = enemy.scale;
    const alpha = enemy.alpha;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pos.x, pos.y);
    ctx.scale(scale, scale);

    // ── Glow ring ──────────────────────────────────────────────────────
    const glowColor = enemy.isTargeted
      ? COLORS.ENEMY_GLOW_TARGETED
      : COLORS.ENEMY_GLOW_DEFAULT;

    ctx.shadowColor = glowColor;
    ctx.shadowBlur  = 18 + enemy.glowIntensity * 14;

    // ── Sprite ─────────────────────────────────────────────────────────
    if (enemy.sprite && enemy.sprite.complete && enemy.sprite.naturalWidth > 0) {
      ctx.drawImage(enemy.sprite, -size / 2, -size / 2, size, size);
    } else {
      // Fallback: coloured circle with the first letter of the word.
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle  = '#ffffff';
      ctx.font       = `bold ${size * 0.35}px "JetBrains Mono", monospace`;
      ctx.textAlign  = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(enemy.word[0].toUpperCase(), 0, 0);
    }

    ctx.restore();

    // ── Warning ring (close to center) ────────────────────────────────
    if (this.collision.isInWarningZone(enemy) && enemy.state === 'alive') {
      const pulse = Math.sin(time * 8) * 0.5 + 0.5;
      ctx.save();
      ctx.globalAlpha = enemy.alpha * 0.25 * pulse;
      ctx.strokeStyle = COLORS.WARNING_RING;
      ctx.lineWidth   = 3;
      ctx.shadowColor = '#ff3030';
      ctx.shadowBlur  = 12;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, size * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // ── Word label (only alive enemies) ───────────────────────────────
    if (enemy.state === 'alive') {
      this.renderWordLabel(ctx, enemy, pos.x, pos.y);
    }
  }

  // ── Private helpers ────────────────────────────────────────────────

  private renderWordLabel(
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    cx: number,
    cy: number,
  ): void {
    const word    = enemy.word;
    const typed   = enemy.typedPrefix;
    const remaining = word.slice(typed.length);

    const fontSize = 14;
    const font     = `bold ${fontSize}px "JetBrains Mono", monospace`;
    ctx.font = font;

    const totalWidth   = ctx.measureText(word).width;
    const typedWidth   = ctx.measureText(typed).width;
    const padH         = 9;
    const padV         = 5;
    const labelH       = fontSize + padV * 2;
    const labelW       = totalWidth + padH * 2;
    const labelX       = cx - labelW / 2;
    const labelY       = cy - ENEMY_CONFIG.SPRITE_SIZE / 2 - labelH - 8;

    ctx.save();
    ctx.globalAlpha = enemy.alpha;

    // Pill background.
    ctx.fillStyle   = 'rgba(4, 8, 28, 0.80)';
    ctx.shadowColor = enemy.isTargeted ? 'rgba(0,255,136,0.55)' : 'rgba(0,200,255,0.35)';
    ctx.shadowBlur  = 10;
    roundRect(ctx, labelX, labelY, labelW, labelH, 5);
    ctx.fill();

    // Pill border.
    ctx.strokeStyle = enemy.isTargeted
      ? 'rgba(0, 255, 136, 0.70)'
      : 'rgba(0, 200, 255, 0.35)';
    ctx.lineWidth = 1;
    roundRect(ctx, labelX, labelY, labelW, labelH, 5);
    ctx.stroke();

    ctx.shadowBlur = 0;

    const textY = labelY + padV + fontSize - 1;

    // Typed prefix in green.
    if (typed.length > 0) {
      ctx.fillStyle  = COLORS.WORD_TYPED;
      ctx.textAlign  = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = font;
      ctx.shadowColor = COLORS.WORD_TYPED;
      ctx.shadowBlur  = 6;
      ctx.fillText(typed, labelX + padH, textY);
      ctx.shadowBlur  = 0;
    }

    // Remaining characters in white.
    ctx.fillStyle    = COLORS.WORD_REMAINING;
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = font;
    ctx.fillText(remaining, labelX + padH + typedWidth, textY);

    ctx.restore();
  }
}

// ── Shared utility ─────────────────────────────────────────────────────────

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  w: number, h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
