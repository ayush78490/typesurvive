/**
 * UIRenderer.ts — Heads-Up Display and overlay screens.
 *
 * Responsibilities:
 *   • HUD: wave number, wave timer, score, combo, accuracy, kill count
 *   • Wave-transition overlay: "Wave X Cleared!" + countdown
 *   • Game-over overlay: stats card (waves, kills, accuracy, score)
 *   • Loading screen: title + progress bar
 */

import { COLORS } from '../constants';

export interface GameStats {
  wave:              number;
  score:             number;
  combo:             number;
  accuracy:          number;
  enemiesDestroyed:  number;
  wavesCleared:      number;
}

export class UIRenderer {
  // ── HUD ────────────────────────────────────────────────────────────

  renderHUD(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    stats: GameStats,
    waveTimeLeft: number,
  ): void {
    ctx.save();

    this.drawWavePanel(ctx, width, height, stats.wave, waveTimeLeft);
    this.drawScorePanel(ctx, width, stats.score);
    if (stats.combo >= 2) this.drawCombo(ctx, width, stats.combo);
    this.drawAccuracy(ctx, height, stats.accuracy);
    this.drawKillCount(ctx, width, height, stats.enemiesDestroyed);

    ctx.restore();
  }

  // ── Wave transition ────────────────────────────────────────────────

  renderWaveTransition(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    nextWave: number,
    timeLeft: number,
  ): void {
    const cx = width  / 2;
    const cy = height / 2;

    ctx.save();

    // Semi-transparent overlay (leave the canvas visible underneath).
    ctx.fillStyle = 'rgba(0, 0, 10, 0.42)';
    ctx.fillRect(0, 0, width, height);

    // Make sure all text in the overlay is centered.
    ctx.textAlign = 'center';

    // "Wave N cleared" ribbon (above the input field).
    if (nextWave > 1) {
      ctx.font      = 'bold 22px Orbitron, monospace';
      ctx.fillStyle = '#00ff88';
      ctx.shadowColor = '#00ff88';
      ctx.shadowBlur  = 18;
      ctx.fillText(`WAVE ${nextWave - 1} CLEARED!`, cx, cy - 230);
    }

    // Countdown text.
    ctx.font      = `bold 15px "JetBrains Mono", monospace`;
    ctx.fillStyle = COLORS.HUD_PRIMARY;
    ctx.shadowColor = COLORS.WAVE_COLOR;
    ctx.shadowBlur  = 10;
    ctx.fillText(
      `NEXT WAVE IN  ${Math.ceil(timeLeft)}...`,
      cx, cy - 195,
    );

    // Large "WAVE N" title.
    const titleSize = width < 768 ? 36 : 52;
    ctx.font      = `bold ${titleSize}px Orbitron, monospace`;
    ctx.fillStyle = COLORS.WAVE_COLOR;
    ctx.shadowColor = COLORS.WAVE_COLOR;
    ctx.shadowBlur  = 35;
    ctx.fillText(`WAVE  ${nextWave}`, cx, cy - 130);

    ctx.restore();
  }

  // ── Game over ──────────────────────────────────────────────────────

  renderGameOver(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    stats: GameStats,
    alpha: number,
  ): void {
    if (alpha <= 0) return;

    const cx = width  / 2;
    const cy = height / 2;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Dark overlay.
    ctx.fillStyle = 'rgba(0, 0, 10, 0.82)';
    ctx.fillRect(0, 0, width, height);

    // "GAME OVER" title.
    const titleSize = width < 768 ? 42 : 72;
    ctx.font      = `bold ${titleSize}px Orbitron, monospace`;
    ctx.fillStyle = '#ff3333';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff2222';
    ctx.shadowBlur  = 45;
    ctx.fillText('GAME OVER', cx, cy - 170);

    // Stats card.
    const cardW = Math.min(420, width - 40);
    const cardH = 220;
    const cardX = cx - cardW / 2;
    const cardY = cy - 120;

    ctx.fillStyle   = 'rgba(5, 8, 30, 0.75)';
    ctx.shadowBlur  = 0;
    roundRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fill();

    ctx.strokeStyle = 'rgba(0, 200, 255, 0.35)';
    ctx.lineWidth   = 1.5;
    roundRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.stroke();

    const rows: [string, string][] = [
      ['Waves Survived',    String(stats.wavesCleared)],
      ['Enemies Destroyed', String(stats.enemiesDestroyed)],
      ['Accuracy',          `${stats.accuracy.toFixed(1)}%`],
      ['Final Score',       String(stats.score).padStart(8, '0')],
    ];

    ctx.font      = '15px "JetBrains Mono", monospace';
    ctx.shadowBlur = 0;

    rows.forEach(([label, value], i) => {
      const y = cardY + 42 + i * 46;

      // Separator line.
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.moveTo(cardX + 20, y - 16);
        ctx.lineTo(cardX + cardW - 20, y - 16);
        ctx.stroke();
      }

      ctx.fillStyle = COLORS.HUD_DIM;
      ctx.textAlign = 'left';
      ctx.fillText(label, cardX + 24, y);

      ctx.fillStyle = i === 3 ? COLORS.SCORE : COLORS.HUD_PRIMARY;
      ctx.textAlign = 'right';
      if (i === 3) {
        ctx.font = 'bold 15px "JetBrains Mono", monospace';
        ctx.shadowColor = COLORS.SCORE;
        ctx.shadowBlur  = 8;
      }
      ctx.fillText(value, cardX + cardW - 24, y);
      ctx.shadowBlur = 0;
      ctx.font = '15px "JetBrains Mono", monospace';
    });

    ctx.restore();
  }

  // ── Loading screen ─────────────────────────────────────────────────

  renderLoading(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    progress: number,
  ): void {
    ctx.save();

    ctx.fillStyle = COLORS.BG_EDGE;
    ctx.fillRect(0, 0, width, height);

    const cx = width  / 2;
    const cy = height / 2;

    // Title.
    ctx.font      = 'bold 52px Orbitron, monospace';
    ctx.fillStyle = COLORS.WAVE_COLOR;
    ctx.textAlign = 'center';
    ctx.shadowColor = COLORS.WAVE_COLOR;
    ctx.shadowBlur  = 30;
    ctx.fillText('TYPESURVIVE', cx, cy - 55);

    ctx.font      = '13px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.HUD_DIM;
    ctx.shadowBlur = 0;
    ctx.fillText('TYPE. DESTROY. SURVIVE.', cx, cy - 22);

    // Progress bar track.
    const barW = 320;
    const barH = 5;
    const barX = cx - barW / 2;
    const barY = cy + 10;

    ctx.fillStyle = 'rgba(0, 200, 255, 0.15)';
    roundRect(ctx, barX, barY, barW, barH, 3);
    ctx.fill();

    // Progress bar fill.
    if (progress > 0) {
      ctx.fillStyle   = COLORS.WAVE_COLOR;
      ctx.shadowColor = COLORS.WAVE_COLOR;
      ctx.shadowBlur  = 8;
      roundRect(ctx, barX, barY, barW * progress, barH, 3);
      ctx.fill();
    }

    // Percentage label.
    ctx.font      = '12px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.HUD_DIM;
    ctx.shadowBlur = 0;
    ctx.fillText(
      `Loading assets  ${Math.floor(progress * 100)}%`,
      cx, barY + 22,
    );

    ctx.restore();
  }

  // ── Private panel helpers ──────────────────────────────────────────

  private drawWavePanel(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    wave: number,
    timeLeft: number,
  ): void {
    // Positioned just above the center input box.
    // Input box is at (width/2, height/2); place the badge ~85px above it.
    const cx  = width  / 2;
    const cy  = height / 2 - 68; // base y of the wave badge

    const urgent = timeLeft < 10;
    const timerColor = urgent ? '#ff5555' : COLORS.HUD_DIM;

    // Build label strings.
    const waveLabel  = `WAVE  ${wave}`;
    const timerLabel = `${Math.max(0, Math.ceil(timeLeft))}s`;

    // Measure total pill width.
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    const waveW  = ctx.measureText(waveLabel).width;
    ctx.font = `${urgent ? 'bold ' : ''}12px "JetBrains Mono", monospace`;
    const timerW = ctx.measureText(timerLabel).width;

    const dividerW = 1;
    const padH     = 14;
    const padV     = 7;
    const pillH    = 30;
    const gap      = 12;
    const pillW    = padH + waveW + gap + dividerW + gap + timerW + padH;
    const pillX    = cx - pillW / 2;
    const pillY    = cy - pillH / 2;

    // Pill background.
    ctx.save();
    ctx.fillStyle   = 'rgba(4, 8, 30, 0.82)';
    ctx.shadowColor = COLORS.WAVE_COLOR;
    ctx.shadowBlur  = urgent ? 14 : 8;
    roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();

    // Pill border.
    ctx.strokeStyle = urgent ? 'rgba(255,80,80,0.7)' : 'rgba(0,245,255,0.45)';
    ctx.lineWidth   = 1.5;
    ctx.shadowBlur  = 0;
    roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.stroke();

    // Wave label (left side).
    ctx.font      = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.WAVE_COLOR;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = COLORS.WAVE_COLOR;
    ctx.shadowBlur  = 6;
    ctx.fillText(waveLabel, pillX + padH, cy);

    // Divider.
    ctx.shadowBlur  = 0;
    ctx.strokeStyle = 'rgba(0,245,255,0.2)';
    ctx.lineWidth   = 1;
    const divX = pillX + padH + waveW + gap;
    ctx.beginPath();
    ctx.moveTo(divX, pillY + 6);
    ctx.lineTo(divX, pillY + pillH - 6);
    ctx.stroke();

    // Timer label (right side).
    ctx.font      = `${urgent ? 'bold ' : ''}12px "JetBrains Mono", monospace`;
    ctx.fillStyle = timerColor;
    ctx.textAlign = 'left';
    if (urgent) { ctx.shadowColor = '#ff3333'; ctx.shadowBlur = 8; }
    ctx.fillText(timerLabel, divX + gap, cy);
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  private drawScorePanel(
    ctx: CanvasRenderingContext2D,
    width: number,
    score: number,
  ): void {
    const x = width - 22, y = 28;

    ctx.font      = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.HUD_DIM;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('SCORE', x, y);

    ctx.font      = 'bold 28px Orbitron, monospace';
    ctx.fillStyle = COLORS.SCORE;
    ctx.shadowColor = COLORS.SCORE;
    ctx.shadowBlur  = 10;
    ctx.fillText(String(score).padStart(8, '0'), x, y + 30);
    ctx.shadowBlur = 0;
  }

  private drawCombo(
    ctx: CanvasRenderingContext2D,
    width: number,
    combo: number,
  ): void {
    ctx.font      = 'bold 17px Orbitron, monospace';
    ctx.fillStyle = COLORS.COMBO;
    ctx.textAlign = 'right';
    ctx.shadowColor = COLORS.COMBO;
    ctx.shadowBlur  = 14;
    ctx.fillText(`×${combo}  COMBO`, width - 22, 93);
    ctx.shadowBlur = 0;
  }

  private drawAccuracy(
    ctx: CanvasRenderingContext2D,
    height: number,
    accuracy: number,
  ): void {
    const x = 22, y = height - 36;

    ctx.font      = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.HUD_DIM;
    ctx.textAlign = 'left';
    ctx.fillText('ACCURACY', x, y);

    const color = accuracy >= 90
      ? '#00ff88'
      : accuracy >= 70
        ? COLORS.SCORE
        : '#ff6b35';

    ctx.font      = 'bold 19px "JetBrains Mono", monospace';
    ctx.fillStyle = color;
    ctx.fillText(`${accuracy.toFixed(1)}%`, x, y + 20);
  }

  private drawKillCount(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    kills: number,
  ): void {
    const x = width - 22, y = height - 36;

    ctx.font      = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.HUD_DIM;
    ctx.textAlign = 'right';
    ctx.fillText('DESTROYED', x, y);

    ctx.font      = 'bold 19px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.HUD_PRIMARY;
    ctx.fillText(String(kills), x, y + 20);
  }
  // ── Start Screen ──────────────────────────────────────────────────

  /**
   * Render the full-canvas start screen.
   * @param isHovering  True when the mouse is over the START GAME button.
   * @param time        Game time in seconds (for pulse animations).
   * @returns           The start button bounding rect {x,y,w,h} for click detection.
   */
  renderStartScreen(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    isHovering: boolean,
    time: number,
  ): { x: number; y: number; w: number; h: number } {
    const cx = width  / 2;
    const cy = height / 2;

    ctx.save();

    // ── Background gradient ────────────────────────────────────────────
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.8);
    bg.addColorStop(0,   '#0e0e30');
    bg.addColorStop(0.5, '#080818');
    bg.addColorStop(1,   '#020208');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // ── Subtle grid ────────────────────────────────────────────────────
    ctx.strokeStyle = 'rgba(0,245,255,0.04)';
    ctx.lineWidth   = 0.5;
    for (let x = 0; x < width;  x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
    for (let y = 0; y < height; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }

    // ── Title ─────────────────────────────────────────────────────────
    const titlePulse = Math.sin(time * 1.4) * 0.15 + 0.85; // 0.7–1.0
    ctx.globalAlpha  = titlePulse;
    const titleSize  = width < 768 ? 42 : 72;
    ctx.font         = `bold ${titleSize}px Orbitron, monospace`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle    = COLORS.WAVE_COLOR;
    ctx.shadowColor  = COLORS.WAVE_COLOR;
    ctx.shadowBlur   = 40;
    ctx.fillText('TYPESURVIVE', cx, cy - 145);
    ctx.globalAlpha  = 1;
    ctx.shadowBlur   = 0;

    // ── Tagline ────────────────────────────────────────────────────────
    ctx.font      = '14px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.HUD_DIM;
    ctx.shadowBlur = 0;
    ctx.fillText('TYPE  ·  DESTROY  ·  SURVIVE', cx, cy - 108);

    // ── Divider line ───────────────────────────────────────────────────
    const lineW = 280;
    ctx.strokeStyle = 'rgba(0,245,255,0.18)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(cx - lineW / 2, cy - 88);
    ctx.lineTo(cx + lineW / 2, cy - 88);
    ctx.stroke();

    // ── How to play ────────────────────────────────────────────────────
    const tips = [
      [ 'Type words to lock on to enemies'],
      [ 'Complete the word to fire a laser'],
      [ 'Enemy reaches center  →  GAME OVER'],
      [ 'Kill streaks build your combo multiplier'],
    ];
    ctx.font      = '13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    tips.forEach(([icon, text], i) => {
      const ty = cy - 60 + i * 28;
      ctx.fillStyle = 'rgba(180,190,255,0.55)';
      ctx.fillText(`${icon}  ${text}`, cx, ty);
    });

    // ── START GAME button ──────────────────────────────────────────────
    const btnW  = 220;
    const btnH  = 52;
    const btnX  = cx - btnW / 2;
    const btnY  = cy + 60;

    const hoverPulse = isHovering
      ? 1.0
      : 0.7 + Math.sin(time * 2.5) * 0.15;

    ctx.save();
    ctx.globalAlpha = hoverPulse;

    // Button glow.
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur  = isHovering ? 35 : 18;
    ctx.fillStyle   = isHovering ? 'rgba(0,245,255,0.18)' : 'rgba(0,245,255,0.07)';
    roundRect(ctx, btnX, btnY, btnW, btnH, 10);
    ctx.fill();

    // Button border.
    ctx.strokeStyle = '#00f5ff';
    ctx.lineWidth   = isHovering ? 2 : 1.5;
    ctx.shadowBlur  = isHovering ? 20 : 8;
    roundRect(ctx, btnX, btnY, btnW, btnH, 10);
    ctx.stroke();

    ctx.restore();

    // Button text.
    ctx.font         = `bold 18px Orbitron, monospace`;
    ctx.fillStyle    = '#00f5ff';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = '#00f5ff';
    ctx.shadowBlur   = isHovering ? 20 : 8;
    ctx.fillText('START  GAME', cx, btnY + btnH / 2);
    ctx.shadowBlur = 0;

    // ── Hint text ──────────────────────────────────────────────────────
    ctx.font      = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(150,160,200,0.4)';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Click or press any key to begin', cx, btnY + btnH + 22);

    ctx.restore();

    return { x: btnX, y: btnY, w: btnW, h: btnH };
  }
}

// ── Shared ────────────────────────────────────────────────────────────────────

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
