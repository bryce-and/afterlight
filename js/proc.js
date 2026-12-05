// U39 Relics: pure rules for triggered boons (chances, stacking formulas, proc coefficients, chain depth and caps).
// No rendering or game state in here; js/boon-fx.js applies these to the live game. Covered by tools/tests.js.

/** A weapon hit is depth 0. A proc it sets off may set off one more; that second link ends the chain. */
export const PROC = { maxDepth: 2, chainCoef: 0.35, refRate: 2.5, minCoef: 0.1, perFrame: 24 };
/** Hard limits on what boons can have alive at once. */
export const BOLTS = { window: 0.18, max: 8 }; // lightning arcs boons may draw at once; damage is never skipped, only the picture
export const CAPS = { delayed: 40, bombsPerEnemy: 3, motes: 12, zones: 8, fireworks: 36, seekers: 12, shades: 3, wake: 12, mines: 6, wells: 2, echoes: 40 };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Proc coefficient of one bullet: guns that hit often proc less per hit, so every gun procs about equally often per second. */
export const weaponCoef = (rpm, pellets = 1) => (rpm > 0 ? clamp(PROC.refRate / ((rpm / 60) * Math.max(1, pellets)), PROC.minCoef, 1) : 1);
export const canProc = (depth) => depth < PROC.maxDepth;
export const childCoef = (coef) => coef * PROC.chainCoef;
export const linearChance = (base, n = 1) => clamp(base * n, 0, 1);
/** Approaches 1 and never gets there. */
export const hyperbolic = (per, n) => (n > 0 ? 1 - 1 / (1 + per * n) : 0);
/** Fortune of the Nine: each stack gives a chance roll one more try. */
export const lucky = (p, luck = 0) => 1 - (1 - clamp(p, 0, 1)) ** (1 + luck);
/** The nth stack's value: `base`, plus `step` shares of it for every stack past the first. */
export const stacked = (base, step, n) => (n > 0 ? base * (1 + step * (n - 1)) : 0);

/** On-hit boons by fx key: the chance (before the coefficient) at n stacks. */
export const ONHIT = {
  sticky: () => 0.06,
  serrate: (n) => linearChance(0.10, n),
  tremor: () => 0.08,
  mark: () => 0.10,
  leap: () => 0.12,
  leech: () => 1,
  seeker: (n) => linearChance(0.08, n),
};
/** The on-hit boons one hit sets off: fx keys. Rolls nothing once the chain is at its depth limit. */
export function rollOnHit(t, { coef = 1, depth = 0 } = {}, rnd = Math.random) {
  if (!canProc(depth)) return [];
  return Object.keys(ONHIT).filter((k) => t[k] > 0 && (k === 'leech' || rnd() < lucky(ONHIT[k](t[k]) * coef, t.fortune)));
}

/** Every number a triggered boon uses. Damage "of" is a share of the hit that set it off; "hp" is a share of the target's maximum health. */
export const FX = {
  sticky: { delay: 1.2, radius: 3, of: 1.5, step: 0.6 },
  serrate: { secs: 3, of: 0.8 },
  tremor: { radius: 4, radiusStep: 1, of: 0.4, stagger: 0.6 },
  mark: { secs: 5, per: 0.10 },
  leap: { range: 9, of: 0.5, max: 6 },
  leech: { hp: 0.006 },
  gas: { chance: 0.25, secs: 3, radius: 5, radiusStep: 1.5, hp: 0.25, step: 0.5 },
  wisp: { chance: 0.2, delay: 0.8, radius: 3.5, hp: 0.4, step: 0.6 },
  mote: { chance: 0.35, heal: 0.08, life: 20, grab: 1.6, pull: 5 },
  banner: { every: 25, secs: 12, radius: 6, radiusStep: 2, dmg: 0.15, speed: 0.15 },
  harvest: { per: 0.08 },
  evade: { per: 0.10 },
  retort: { gap: 1, range: 15, hp: 0.10, delay: 0.25 },
  plate: { flat: 2, minShare: 0.25 },
  lastBreath: { below: 0.25, cd: 40, safe: 1.5 },
  sling: { speed: 9, step: 4 },
  comet: { fall: 11, radius: 6, hp: 0.35 },
  grove: { still: 1, radius: 4, heal: 0.04 },
  tailwind: { after: 4, speed: 0.15 },
  freshMag: { hits: 3, radius: 3, of: 0.6 },
  firework: { base: 6, step: 3, gap: 0.15, range: 30, hp: 0.2 },
  castReload: { share: 0.5 },
  rally: { refund: 0.35 },
  scrounge: { heal: 0.10 },
  // U40
  regen: { per: 0.008 },
  hide: { per: 0.06 },
  secondWind: { shield: 0.05 },
  jagged: { chance: 0.15, of: 0.8, secs: 3 },
  recycle: { per: 0.08 },
  bossShare: 0.1, // a share-of-health effect does this much of its number to a boss
};
/** Damage from a share-of-health effect. */
export const hpDamage = (share, maxHp, boss = false) => maxHp * share * (boss ? FX.bossShare : 1);
/** Plating: a flat cut from each hit, never below a quarter of it. */
export const plated = (amount, n) => (n > 0 ? Math.max(amount * FX.plate.minShare, amount - FX.plate.flat * n) : amount);
export const lastBreathCooldown = (n) => (n > 0 ? FX.lastBreath.cd / n : Infinity);
export const fireworkCount = (n) => (n > 0 ? FX.firework.base + FX.firework.step * (n - 1) : 0);

/** Every number a rare or exotic boon uses. "hp" is a share of the target's maximum health (bossShare applies); "of" a share of the hit. */
export const RELIC = {
  seeker: { of: 1.2, radius: 2.5, speed: 26 },
  deadeye: { hits: 3, of: 2 },
  skyfall: { gap: 0.5, of: 0.6, radius: 2.5 },
  giant: { above: 0.5, hp: 0.02, gap: 3 },
  sentry: { gap: 0.7, range: 25, hp: 0.04, step: 0.5, leash: 35, redeploy: 45 },
  swarm: { base: 1, gap: 1.6, range: 18, hp: 0.025, orbit: 1.5 },
  blades: { base: 1, orbit: 3.0, reach: 0.7, gap: 0.5, hp: 0.14, boss: 0.008, step: 0.5, spin: 3.4 }, // U40: buffed; each stack adds damage as well as a blade
  frostNova: { chance: 0.2, radius: 6, hp: 0.06 },
  contagion: { range: 8, base: 1 },
  frenzy: { secs: 10, dmg: 0.30, reload: 0.7 },
  bomblets: { base: 2, radius: 3.5, hp: 0.2, spread: 3, delay: 0.5 },
  aftershock: { base: 2, step: 2, range: 18, hp: 0.12 },
  bandolier: { refund: 0.25 },
  wake: { every: 1.6, secs: 3, radius: 1.4, hp: 0.10 },
  ram: { reach: 1.9, gap: 2, hp: 0.2, step: 0.5, knock: 9, stagger: 0.8 },
  shieldBurst: { gap: 6, radius: 7, hp: 0.25, step: 0.5, stagger: 0.8 },
  overheal: { max: 40, secs: 6 },
  meteor: { secs: 12, count: 5, range: 28, radius: 4, hp: 0.3, delay: 0.9, gap: 0.2 },
  echo: { secs: 18, base: 0, speed: 7, reach: 2.4, gap: 0.8, hp: 0.12, range: 40 },
  singularity: { chance: 0.12, radius: 9, secs: 1.2, pull: 14, hp: 0.2, step: 0.5 },
  mirror: { of: 0.4, delay: 0.35 },
  superExtend: { secs: 0.8 },
  ward: { secs: 15, radius: 6, hp: 0.15 },
  fireSpark: { delay: 0.25 },
  // U40
  siphon: { heal: 0.015, gap: 0.5 },
  predator: { per: 0.08, secs: 5, max: 3 },
  band: { secs: 8, of: 3, step: 0.5, radius: 4 },
  sentence: { need: 2, dmg: 0.25 },
  spree: { kills: 3, window: 2, secs: 6, dmg: 0.25, speed: 0.25 },
  vanish: { below: 0.3, secs: 4, cd: 30 },
  spite: { secs: 8, cd: 20, gap: 0.7, range: 20, hp: 0.04, step: 0.5 },
  mines: { chance: 0.15, secs: 8, trigger: 2.5, radius: 4, hp: 0.2 },
  cataclysm: { of: 0.3, radius: 3 },
  knives: { base: 3, step: 2, hp: 0.08, range: 22 },
  arsenal: { mult: 1 },
  moment: { secs: 20, radius: 12 },
  worm: { heal: 0.06, after: 4, drain: 0.03 },
};
export const swarmCount = (n) => (n > 0 ? RELIC.swarm.base + n : 0);
export const bladeCount = (n) => (n > 0 ? RELIC.blades.base + n : 0);
/** U40 Orbit Blades: one hit's share of max health at n stacks, for an ordinary enemy and for a boss (the boss number is what it really takes). */
export const bladeHit = (n) => stacked(RELIC.blades.hp, RELIC.blades.step, n);
export const bladeBossHit = (n) => stacked(RELIC.blades.boss, RELIC.blades.step, n);
export const shadeCap = (n) => (n > 0 ? Math.min(CAPS.shades, RELIC.echo.base + n + 1) : 0);
export const aftershockCount = (n) => (n > 0 ? RELIC.aftershock.base + RELIC.aftershock.step * (n - 1) : 0);
export const meteorEvery = (n) => (n > 0 ? RELIC.meteor.secs / n : Infinity);
export const wardEvery = (n) => (n > 0 ? RELIC.ward.secs / n : Infinity);
