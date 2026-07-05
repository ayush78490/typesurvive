/**
 * constants.ts — All tunable game configuration constants.
 * Centralised here so balancing changes never require hunting through source files.
 */

// ── Wave System ─────────────────────────────────────────────────────────────

export const WAVE_CONFIG = {
  /** Duration of Wave 1 in seconds. Each subsequent wave adds DURATION_INCREMENT. */
  BASE_DURATION: 30,
  DURATION_INCREMENT: 15,

  /** Number of enemies in Wave 1. Wave N (N≥2) uses 15 * (N-1). */
  BASE_ENEMIES: 10,

  /** Seconds of countdown between waves. */
  TRANSITION_DELAY: 5,

  /** Fraction of wave duration over which enemies are spread for spawning. */
  SPAWN_WINDOW: 0.70,
} as const;

// ── Enemy Speed ─────────────────────────────────────────────────────────────

export const SPEED_CONFIG = {
  /** Base speed (px/s) at the START of Wave 1. */
  BASE_WAVE1: 38,

  /** How much base speed increases per wave (px/s). */
  WAVE_INCREMENT: 9,

  /** Maximum speed multiplier — max = base * MULTIPLIER. */
  MAX_MULTIPLIER: 1.65,

  /**
   * Fraction of wave duration it takes to ramp from base speed to max speed.
   * Per spec: 60% of wave time is the ramp, after that speed holds at max.
   */
  RAMP_FRACTION: 0.60,

  /** Multiplier applied to all speeds if playing on mobile (width < 768px). */
  MOBILE_MULTIPLIER: 0.60,
} as const;

// ── Enemy / Collision ────────────────────────────────────────────────────────

export const ENEMY_CONFIG = {
  /** Render size of the sprite in pixels (square). */
  SPRITE_SIZE: 52,

  /** Collision radius used for game-over detection. */
  COLLISION_RADIUS: 26,

  /** How far outside the canvas edge enemies can spawn (px). */
  SPAWN_PADDING: 120,

  /** Death fade + scale animation duration in seconds. */
  DEATH_DURATION: 0.65,

  /** Bob (vertical float) amplitude in px. */
  BOB_AMPLITUDE: 6,
} as const;

// ── Player Input ─────────────────────────────────────────────────────────────

export const INPUT_CONFIG = {
  /**
   * Collision radius of the center input field.
   * Game over triggers when enemy.distance < INPUT_RADIUS + ENEMY_COLLISION_RADIUS.
   */
  RADIUS: 70,

  /** Visual half-width of the input box (for the canvas glow ring). */
  VISUAL_HALF_WIDTH: 160,
  VISUAL_HALF_HEIGHT: 28,
} as const;

// ── Screen Shake ─────────────────────────────────────────────────────────────

export const SHAKE_CONFIG = {
  /** Trauma added when an enemy is killed. */
  ENEMY_KILL: 0.12,

  /** Trauma added on game over. */
  GAME_OVER: 1.0,

  /** Maximum pixel offset at full trauma. */
  MAX_OFFSET: 22,

  /** Rate at which trauma decays per second. */
  DECAY: 1.8,
} as const;

// ── Laser Effect ─────────────────────────────────────────────────────────────

export const LASER_CONFIG = {
  /** Travel time in seconds from center to enemy. */
  DURATION: 0.30,

  /** Width of the laser core line. */
  CORE_WIDTH: 2.5,

  /** Outer glow blur radius. */
  GLOW_RADIUS: 24,

  /** Number of spark clusters along the laser path. */
  SPARK_CLUSTERS: 7,
} as const;

// ── Particle System ──────────────────────────────────────────────────────────

export const PARTICLE_CONFIG = {
  /** Maximum number of pooled particles. */
  POOL_SIZE: 1000,

  /** Particles emitted per enemy explosion. */
  EXPLOSION_COUNT: 28,

  /** Extra bright particles for the flash on kill. */
  FLASH_COUNT: 12,

  /** Ember particles that drift and linger longer. */
  EMBER_COUNT: 10,
} as const;

// ── Combo & Scoring ──────────────────────────────────────────────────────────

export const SCORE_CONFIG = {
  /** Base score per enemy kill (multiplied by combo tier). */
  BASE_PER_KILL: 100,

  /** Seconds of inactivity after which the combo resets. */
  COMBO_TIMEOUT: 3.5,

  /** Every N kills contributes 1 combo multiplier tier. */
  KILLS_PER_TIER: 3,
} as const;

// ── Visual Palette ───────────────────────────────────────────────────────────

export const COLORS = {
  // Background
  BG_CENTER: '#0d0d2b',
  BG_EDGE: '#020208',

  // Grid lines
  GRID: 'rgba(0, 245, 255, 0.035)',

  // Laser
  LASER_OUTER: 'rgba(0, 245, 255, 0.55)',
  LASER_MID: '#00f5ff',
  LASER_CORE: '#ffffff',

  // Enemy label
  WORD_REMAINING: '#e8e8ff',
  WORD_TYPED: '#00ff88',

  // Enemy glow
  ENEMY_GLOW_DEFAULT: 'rgba(220, 80, 80, 0.65)',
  ENEMY_GLOW_TARGETED: 'rgba(0, 255, 136, 0.85)',

  // Warning ring (enemy near center)
  WARNING_RING: 'rgba(255, 60, 60, 0.5)',

  // Particles
  FIRE: ['#ff6b35', '#ffd700', '#ff4444', '#ff8c00', '#ffee44'] as string[],
  LASER_SPARKS: ['#00f5ff', '#88ffff', '#ffffff', '#aaffee'] as string[],
  DESTRUCTION: ['#ff4444', '#ff6b35', '#ffd700', '#ffffff', '#ff88aa'] as string[],
  EMBER: ['#ff6b35', '#ffa030', '#ffd700'] as string[],

  // HUD
  HUD_PRIMARY: '#dde0ff',
  HUD_DIM: 'rgba(200, 210, 255, 0.55)',
  SCORE: '#ffd700',
  COMBO: '#ffd700',
  WAVE_COLOR: '#00f5ff',

  // Stars
  STARS: ['#ffffff', '#c8c8ff', '#ffc8c8', '#c8ffff', '#ffffc8'] as string[],
} as const;
