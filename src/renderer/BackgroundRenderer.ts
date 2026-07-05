/**
 * BackgroundRenderer.ts — Animated deep-space starfield background.
 *
 * Renders in three layers:
 *   1. Radial dark-space gradient
 *   2. Twinkling star field (brightness and size oscillate per-star)
 *   3. Faint grid lines for depth
 *   4. Vignette overlay at edges
 *
 * Call initialize() once (and on resize) to generate stars,
 * then render() every frame passing the elapsed game time.
 */

import { COLORS } from '../constants';

interface Star {
  x: number;
  y: number;
  baseSize: number;
  brightness: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
}

export class BackgroundRenderer {
  private stars: Star[] = [];
  private width  = 0;
  private height = 0;

  // ── Initialization ─────────────────────────────────────────────────

  /** (Re-)generate the star field for the current canvas dimensions. */
  initialize(width: number, height: number): void {
    this.width  = width;
    this.height = height;
    this.stars  = [];

    // Density: one star per ~2 800 px².
    const count = Math.floor((width * height) / 2800);
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x:            Math.random() * width,
        y:            Math.random() * height,
        baseSize:     0.3 + Math.random() * 2.0,
        brightness:   0.25 + Math.random() * 0.75,
        twinkleSpeed: 0.4 + Math.random() * 2.2,
        twinklePhase: Math.random() * Math.PI * 2,
        color:        COLORS.STARS[Math.floor(Math.random() * COLORS.STARS.length)],
      });
    }
  }

  /** Handle canvas resize. */
  resize(width: number, height: number): void {
    this.initialize(width, height);
  }

  // ── Render ─────────────────────────────────────────────────────────

  /**
   * Draw the full background onto `ctx`.
   * @param time  Monotonically increasing game time in seconds (for animation).
   */
  render(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
    if (this.stars.length === 0) this.initialize(width, height);

    // ── 1. Deep-space radial gradient ─────────────────────────────────
    const cx = width  / 2;
    const cy = height / 2;
    const r  = Math.max(width, height) * 0.75;

    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    bg.addColorStop(0,   '#0f0f32');
    bg.addColorStop(0.4, '#080818');
    bg.addColorStop(1,   COLORS.BG_EDGE);

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // ── 2. Faint grid lines ───────────────────────────────────────────
    ctx.save();
    ctx.strokeStyle = COLORS.GRID;
    ctx.lineWidth   = 0.5;

    const gridSize = 90;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();

    // ── 3. Twinkling stars ────────────────────────────────────────────
    ctx.save();

    for (const s of this.stars) {
      const twinkle = Math.sin(time * s.twinkleSpeed + s.twinklePhase);
      const alpha   = s.brightness * (0.65 + twinkle * 0.35);
      const size    = s.baseSize   * (0.8  + twinkle * 0.2);

      ctx.globalAlpha = alpha;
      ctx.fillStyle   = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur  = size * 3.5;

      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(0.3, size), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // ── 4. Edge vignette ──────────────────────────────────────────────
    ctx.save();
    const vig = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.55);
    vig.addColorStop(0,   'transparent');
    vig.addColorStop(0.6, 'transparent');
    vig.addColorStop(1,   'rgba(0, 0, 8, 0.6)');

    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
