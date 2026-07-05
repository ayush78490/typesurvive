/**
 * words.ts — Tiered word dictionary for TypeSurvive.
 *
 * Word difficulty scales with a bracket system keyed to wave number:
 *   bracket = Math.floor(wave / 4)
 *   - bracket 0  (waves 1–3):   4–8  character words
 *   - bracket 1  (waves 4–7):   8–12 character words
 *   - bracket 2  (waves 8–11): 12–16 character words
 *   - bracket 3+ (waves 12+):  16–20 character words
 *
 * Adding more words: just push to the appropriate array.
 */

// ── Bracket 0: 4–8 characters (waves 1–3) ──────────────────────────────────

export const WORDS_4_8: readonly string[] = [
  // 4-char
  "fire", "star", "dark", "wave", "void", "soul", "wind", "doom", "burn", "nova",
  "flux", "grim", "sync", "echo", "apex", "warp", "hack", "rune", "bolt", "beam",
  "fray", "glow", "haze", "mist", "rage", "rift", "ruin", "dusk", "fate", "orb",
  // 5-char
  "blast", "crush", "death", "ember", "forge", "ghost", "havoc", "laser", "morph",
  "nexus", "orbit", "pulse", "quake", "rogue", "surge", "toxic", "ultra", "venom",
  "cyber", "drift", "flame", "glare", "honor", "jolt", "karma", "might", "night",
  "power", "realm", "shade", "steel", "stone", "swift", "titan", "valor", "wrath",
  "chaos", "storm", "blaze", "slash", "brawl", "guard", "risky", "harsh",
  // 6-char
  "battle", "cosmic", "danger", "effect", "frenzy", "hazard", "impact", "lethal",
  "mayhem", "nebula", "plasma", "raptor", "sector", "target", "arcane", "breach",
  "combat", "defcon", "energy", "falcon", "hunter", "ignite", "knight", "launch",
  "menace", "outrun", "photon", "reaper", "shadow", "thrash", "undead", "vertex",
  "weapon", "scorch", "blades", "steele", "covert", "ravage", "strike", "typhon",
  // 7-char
  "assault", "barrier", "chaotic", "disrupt", "extreme", "faction", "gateway",
  "hostile", "inferno", "kinetic", "lineage", "malware", "neutron", "orbital",
  "phantom", "quantum", "reactor", "stealth", "tachyon", "undying", "vampire",
  "warzone", "blazing", "crusade", "eclipse", "fighter", "hellion", "impulse",
  "kryptic", "mutagen", "noxious", "oblique", "patriot", "quantum", "rampage",
  "thunder", "vitality", "warlord",
  // 8-char
  "absolute", "blackout", "conflict", "darkness", "electron", "guardian", "hyperion",
  "invasion", "junction", "kilowatt", "midnight", "navigate", "outbreak", "predator",
  "sentinel", "toxicity", "uprising", "vanguard", "wildfire", "advanced", "blizzard",
  "critical", "deadzone", "energize", "firebolt", "ghosting", "highland", "incision",
];

// ── Bracket 1: 8–12 characters (waves 4–7) ─────────────────────────────────

export const WORDS_8_12: readonly string[] = [
  "blackhole", "cyberpunk", "disruptor", "firestorm", "galactic", "hyperdrive",
  "imploding", "killswitch", "launchpad", "megabytes", "nanorobot", "overcharge",
  "parallax", "quarantine", "radiation", "satellite", "thermostat", "underglow",
  "volatility", "wanderlust", "xenomorph", "apocalypse", "biohazard", "catapulted",
  "energized", "flashpoint", "graphene", "hologram", "irradiate", "juggernaut",
  "manifested", "nightmare", "overthrown", "paramount", "quantified", "resonance",
  "stratagem", "unbreakable", "vandalized", "aftershock", "blastwave", "emergence",
  "frequency", "graviton", "highvoltage", "infecting", "locksmith", "machinery",
  "nocturnal", "overdrive", "proximity", "quicksand", "riptide", "shockwave",
  "timeshift", "unraveled", "vortexing", "warpfield", "xenolysis", "zeropoint",
  "cataclysm", "darkforce", "eliminat", "forcewave", "gridlock", "hellscape",
  "immolate", "jumpstart", "kinectic", "lightwave", "mindwipe", "nighfall",
];

// ── Bracket 2: 12–16 characters (waves 8–11) ───────────────────────────────

export const WORDS_12_16: readonly string[] = [
  "annihilation", "biomechanical", "catastrophic", "deconstruction",
  "astrophysics", "intelligence", "jurisdictions", "kaleidoscope",
  "miscellaneous", "nanotechnology", "orchestration", "pharmaceutical",
  "quintessential", "revolutionary", "sophisticated", "transcendence",
  "unpredictable", "visualization", "weaponization", "counterassault",
  "destabilizing", "electrocution", "fortification", "groundbreaking",
  "hallucination", "incapacitation", "justification", "lasertargeted",
  "mechanization", "obliteration", "parasitically", "recalibration",
  "stabilization", "unauthorized", "verification", "disintegration",
  "electromagnetic", "fragmentation", "hyperventilate", "intimidation",
  "juxtaposition", "kinematically", "liqueformation", "microchipping",
];

// ── Bracket 3+: 16–20 characters (waves 12+) ───────────────────────────────

export const WORDS_16_20: readonly string[] = [
  "biotransformation", "counterintelligence", "destabilization",
  "fundamentalization", "hyperstimulation", "intercommunication",
  "multidimensionalism", "nanotechnological", "overcomplication",
  "parameterization", "quintessentiality", "revolutionization",
  "superintelligence", "thermodynamically", "xenobiologicalscan",
  "bioelectrogenesis", "chronokinetically", "destabilizewarp",
  "electromagneticly", "fortificationzone", "gravitationshift",
  "hyperresonancing", "interconnecting", "justicialization",
  "kilowattsurging",
];

/**
 * Return a random word appropriate for the given wave number.
 *
 * Bracket formula: bracket = Math.floor(wave / 4)
 *   bracket 0 → 4-8 chars   (waves 1-3)
 *   bracket 1 → 8-12 chars  (waves 4-7)
 *   bracket 2 → 12-16 chars (waves 8-11)
 *   bracket 3+→ 16-20 chars (waves 12+)
 */
export function getWordForWave(wave: number): string {
  const bracket = Math.floor(wave / 4);

  let pool: readonly string[];
  switch (bracket) {
    case 0:  pool = WORDS_4_8;   break;
    case 1:  pool = WORDS_8_12;  break;
    case 2:  pool = WORDS_12_16; break;
    default: pool = WORDS_16_20; break;
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
