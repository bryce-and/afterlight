// Weapon archetypes (Destiny 2 "intrinsic frames"). Each weapon family has a few, and the
// archetype fixes the weapon's stats: every drop of a weapon shoots the same, only perks roll.
// Named legendaries always have the same archetype and element (sourced from Destinypedia,
// see docs/DECISIONS.md). Pure data and functions, shared by loot, the Player, the UI and tests.
import { ARCHETYPES, RARITIES, EXOTIC_WEAPONS, HEAVY_VERSION, PERK_COLUMNS, PERK_ELEMENT, PERK_SLOTS, PERK_ARCH, DARK_SIGNATURE_PERKS } from './data.js';

// stats: multipliers on the family's base stats. handling: `mult` multiplies the family's
// handling, `set` replaces it (burst size, charge time...), `projectile` multiplies projectile values.
// Damage and rate of fire trade off so each archetype's damage per second stays within ~10%.
export const FRAMES = {
  auto: {
    rapid: { name: 'Rapid-Fire Frame', desc: 'Fast rate of fire, deep magazine, lower damage per round.', stats: { rpm: 1.2, dmg: 0.84, mag: 1.25, range: 0.85, spread: 1.1 }, handling: { mult: { recoil: 0.8 } } },
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced damage and rate of fire.', stats: {} },
    precision: { name: 'Precision Frame', desc: 'Recoil pattern is predictable and kicks straight up. Hits harder per round.', stats: { rpm: 0.75, dmg: 1.3, range: 1.15, spread: 0.85 }, handling: { mult: { recoil: 0.75, prec: 1.06 } } },
    highimpact: { name: 'High-Impact Frame', desc: 'Slow-firing, hard-hitting, with a long reach.', stats: { rpm: 0.6, dmg: 1.62, range: 1.2, mag: 0.85 }, handling: { mult: { recoil: 1.4 } } },
  },
  hand: {
    aggressive: { name: 'Aggressive Frame', desc: 'High damage, heavy recoil.', stats: { rpm: 0.857, dmg: 1.2, range: 1.05, mag: 0.8 }, handling: { mult: { recoil: 1.25 }, set: { recoilTweak: { flip: 3.2, roll: 0.08, push: 2.1, angle: 23 } } } },
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced damage and rate of fire.', stats: {} },
    precision: { name: 'Precision Frame', desc: 'Recoil pattern is predictable and kicks straight up. Fires faster.', stats: { rpm: 1.286, dmg: 0.78, range: 0.95, mag: 1.15 }, handling: { mult: { recoil: 0.75 }, set: { recoilTweak: { angle: 0, jitter: 1.5, roll: 0, flip: 2.2 } } } },
    lightweight: { name: 'Lightweight Frame', desc: 'Superior mobility while this weapon is held.', stats: { rpm: 1.07, dmg: 0.93, range: 0.95 }, handling: { set: { move: 1.06 } } },
  },
  pulse: {
    rapid: { name: 'Rapid-Fire Frame', desc: 'Short pauses between bursts, lower damage per round.', stats: { dmg: 0.77 }, handling: { set: { burstDelay: 0.2 } } },
    lightweight: { name: 'Lightweight Frame', desc: 'Superior mobility while this weapon is held.', stats: { dmg: 0.9 }, handling: { set: { burstDelay: 0.25, move: 1.06 } } },
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced damage and rate of fire.', stats: {} },
    highimpact: { name: 'High-Impact Frame', desc: 'Slower bursts that hit harder and reach farther.', stats: { dmg: 1.15, range: 1.15 }, handling: { set: { burstDelay: 0.36 } } },
    aggressive: { name: 'Aggressive Frame', desc: 'Fires a four-round burst. Heavy recoil.', stats: { dmg: 1.05 }, handling: { set: { burst: 4, burstDelay: 0.4 }, mult: { recoil: 1.3 } } },
    rocket: { name: 'Rocket-Assisted Frame', desc: 'Special ammo. Each shot is a three-round burst of fast rockets that burst on impact. Six shots to a magazine.', slot: 'special', stats: { rpm: 0.667, dmg: 2.4, mag: 0.2 }, handling: { set: { burstDelay: 0.45, shotMag: true, rocketRound: { radius: 2.0, splash: 0.45, speed: 115 }, reserve: 21, brick: 6 } } },
  },
  scout: {
    rapid: { name: 'Rapid-Fire Frame', desc: 'Fast rate of fire, deep magazine, lower damage per round.', stats: { rpm: 1.3, dmg: 0.78, mag: 1.25, range: 0.9 }, handling: { mult: { recoil: 0.85 } } },
    lightweight: { name: 'Lightweight Frame', desc: 'Superior mobility while this weapon is held.', stats: {}, handling: { set: { move: 1.06 } } },
    precision: { name: 'Precision Frame', desc: 'Recoil pattern is predictable and kicks straight up.', stats: { rpm: 0.9, dmg: 1.1 }, handling: { mult: { recoil: 0.8 } } },
    highimpact: { name: 'High-Impact Frame', desc: 'Slow-firing, hard-hitting, with a long reach.', stats: { rpm: 0.75, dmg: 1.33, range: 1.1 }, handling: { mult: { recoil: 1.2 } } },
    aggressive: { name: 'Aggressive Frame', desc: 'High damage, heavy recoil.', stats: { rpm: 0.6, dmg: 1.65, range: 0.9, mag: 0.8 }, handling: { mult: { recoil: 1.4 } } },
  },
  smg: {
    aggressive: { name: 'Aggressive Frame', desc: 'High damage, heavy recoil.', stats: { rpm: 0.833, dmg: 1.2, range: 1.1 }, handling: { mult: { recoil: 1.3 } } },
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced damage and rate of fire.', stats: {} },
    lightweight: { name: 'Lightweight Frame', desc: 'Superior mobility while this weapon is held.', stats: { range: 0.9 }, handling: { set: { move: 1.08 } } },
    precision: { name: 'Precision Frame', desc: 'Recoil pattern is predictable and kicks straight up. Slower, longer reach.', stats: { rpm: 0.667, dmg: 1.48, range: 1.25, spread: 0.8 }, handling: { mult: { recoil: 0.8 } } },
  },
  shotgun: {
    aggressive: { name: 'Aggressive Frame', desc: 'Hard-hitting, wide spread, slow to fire.', stats: { rpm: 0.786, dmg: 1.27, spread: 1.1 } },
    precision: { name: 'Precision Frame', desc: 'Tight, consistent pellet spread.', stats: { rpm: 0.93, dmg: 1.07, spread: 0.7, range: 1.1 } },
    rapid: { name: 'Rapid-Fire Frame', desc: 'Fast rate of fire, deep magazine, lower damage per shot.', stats: { rpm: 2.0, dmg: 0.55, mag: 1.6, range: 0.85 } },
    slug: { name: 'Pinpoint Slug Frame', desc: 'Fires a single slug instead of pellets. Rewards precision hits.', stats: { rpm: 0.93, dmg: 9.5, spread: 0.08, range: 1.4 }, handling: { set: { pellets: 1, slug: true }, mult: { prec: 1.3, ads: 0.05 } } },
  },
  sniper: {
    aggressive: { name: 'Aggressive Frame', desc: 'High damage, heavy recoil.', stats: { rpm: 0.95, dmg: 1.1 }, handling: { mult: { recoil: 1.2 } } },
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced damage and rate of fire.', stats: { rpm: 1.25, dmg: 0.85 } },
    rapid: { name: 'Rapid-Fire Frame', desc: 'Fast rate of fire, deep magazine, lower damage per round.', stats: { rpm: 1.9, dmg: 0.56, mag: 1.5 }, handling: { mult: { recoil: 0.8 } } },
  },
  fusion: {
    rapid: { name: 'Rapid-Fire Frame', desc: 'Charges faster, lower damage per bolt.', stats: { dmg: 0.9 }, handling: { set: { charge: 0.46 } } },
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced damage and charge time.', stats: {} },
    precision: { name: 'Precision Frame', desc: 'Tighter bolt spread, slower charge.', stats: { dmg: 1.12, spread: 0.7, range: 1.15 }, handling: { set: { charge: 0.75 } } },
    highimpact: { name: 'High-Impact Frame', desc: 'Long charge, hard-hitting bolts.', stats: { dmg: 1.22, range: 1.1 }, handling: { set: { charge: 0.9 } } },
  },
  linear: {
    precision: { name: 'Precision Frame', desc: 'Fires a single, precise bolt.', stats: {} },
    aggressive: { name: 'Aggressive Frame', desc: 'Fires a three-bolt burst for each round. Slower charge.', stats: { dmg: 0.38 }, handling: { set: { charge: 0.7, chargeBurst: 3 } } },
  },
  rocket: {
    aggressive: { name: 'Aggressive Frame', desc: 'Larger blast radius, slower rockets.', stats: { dmg: 1.05 }, handling: { projectile: { radius: 1.15, speed: 0.9 } } },
    highimpact: { name: 'High-Impact Frame', desc: 'Heavier warhead, tighter blast, slower to fire.', stats: { dmg: 1.2, rpm: 0.85 }, handling: { projectile: { radius: 0.9 } } },
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced blast radius and velocity.', stats: {} },
    precision: { name: 'Precision Frame', desc: 'Rockets track their target. Slightly less damage.', stats: { dmg: 0.9 }, handling: { set: { tracking: true }, projectile: { speed: 1.1 } } },
  },
  mg: {
    rapid: { name: 'Rapid-Fire Frame', desc: 'Fast rate of fire, deep magazine, lower damage per round.', stats: { rpm: 1.15, dmg: 0.87, mag: 1.3 }, handling: { mult: { recoil: 0.85 } } },
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced damage and rate of fire.', stats: { rpm: 0.75, dmg: 1.33 } },
    highimpact: { name: 'High-Impact Frame', desc: 'Slow-firing, hard-hitting, with a long reach.', stats: { rpm: 0.6, dmg: 1.65, range: 1.15, mag: 0.85 }, handling: { mult: { recoil: 1.3 } } },
  },
  glauncher: {
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced blast radius and velocity.', stats: {} },
    rapid: { name: 'Rapid-Fire Frame', desc: 'Fires faster with a smaller blast and a deeper magazine.', stats: { rpm: 1.25, dmg: 0.8, mag: 1.25 }, handling: { projectile: { radius: 0.9 } } },
    wave: { name: 'Compressed Wave Frame', desc: 'Grenades fly flat and burst into a wave that rolls along the ground, hitting everything in its path.', stats: { dmg: 0.34 }, handling: { set: { wave: 5 }, projectile: { gravity: 0, speed: 1.3 } } },
    lite: { name: 'Light Launcher Frame', desc: 'Special ammo. Small, fast grenades with a tighter blast. Single-shot: one grenade in the magazine.', slot: 'special', single: true, stats: { dmg: 0.34, rpm: 1.2, mag: 0.25 }, handling: { set: { reserve: 14, brick: 3 }, projectile: { radius: 0.6, speed: 1.15 } } },
    double: { name: 'Double-Fire Frame', desc: 'Special ammo. Launches two grenades in a short spread with every shot.', slot: 'special', single: true, stats: { dmg: 0.19, rpm: 1.0, mag: 0.25 }, handling: { set: { grenades: 2, reserve: 14, brick: 3 }, projectile: { radius: 0.55 } } },
  },
  sidearm: {
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced damage and rate of fire.', stats: {} },
    lightweight: { name: 'Lightweight Frame', desc: 'Superior mobility while this weapon is held.', stats: { rpm: 1.07, dmg: 0.93, range: 0.95 }, handling: { set: { move: 1.06 } } },
    rapid: { name: 'Rapid-Fire Frame', desc: 'Fires full-auto: fast rate of fire, deep magazine, lower damage per round.', stats: { rpm: 1.5, dmg: 0.65, mag: 1.3, range: 0.85 }, handling: { set: { mode: 'auto' }, mult: { recoil: 0.85 } } },
    aggressive: { name: 'Aggressive Frame', desc: 'High damage, slow to fire, heavy recoil.', stats: { rpm: 0.8, dmg: 1.25, range: 1.1, mag: 0.8 }, handling: { mult: { recoil: 1.3 } } },
    burst: { name: 'Burst Frame', desc: 'Fires a three-round burst with a pause between bursts.', stats: { rpm: 2.222, dmg: 0.94, range: 1.05 }, handling: { set: { mode: 'burst', burst: 3, burstDelay: 0.32 } } },
    rocket: { name: 'Rocket-Assisted Frame', desc: 'Special ammo. Single shots of fast rockets that burst on impact. Slow, heavy-hitting.', slot: 'special', stats: { rpm: 0.5, dmg: 2.75, mag: 0.75 }, handling: { set: { rocketRound: { radius: 2.2, splash: 0.5, speed: 115 }, reserve: 22, brick: 5 } } },
  },
  sword: {
    aggressive: { name: 'Aggressive Frame', desc: 'A wide three-swing combo with a long lunge. Heavy attack: a very slow overhead slam with enormous impact.', stats: { dmg: 1.15, rpm: 0.87 }, handling: { set: { sword: { pool: 45, reach: 3.9, cone: 0.5, combo: 3, lunge: 4.5, guard: 0.7, heavy: 2.2, heavyKind: 'slam' } } } },
    lightweight: { name: 'Lightweight Frame', desc: 'Quick swings and superior mobility while this weapon is held. Heavy attack: a fast dash through your enemies.', stats: { dmg: 0.85, rpm: 1.18 }, handling: { set: { move: 1.06, sword: { pool: 60, reach: 3.6, cone: 0.55, combo: 2, lunge: 3.5, guard: 0.6, heavy: 2.2, heavyKind: 'dash' } } } },
    caster: { name: 'Caster Frame', desc: 'Balanced swings. Heavy attack: throws a powerful energy wave far down range.', stats: {}, handling: { set: { sword: { pool: 50, reach: 3.6, cone: 0.55, combo: 3, lunge: 3.0, guard: 0.7, heavy: 2.2, heavyKind: 'wave' } } } },
    vortex: { name: 'Vortex Frame', desc: 'Balanced swings. Heavy attack: a spinning strike that hits everything around you.', stats: {}, handling: { set: { sword: { pool: 55, reach: 3.6, cone: 0.55, combo: 2, lunge: 3.0, guard: 0.65, heavy: 2.0, heavyKind: 'spin' } } } },
  },
  bow: {
    lightweight: { name: 'Lightweight Frame', desc: 'A quick draw, quick feet and quick hands. The lightest hit.', stats: { dmg: 0.89, rpm: 1.1 }, handling: { set: { draw: { t: 0.55, hold: 1.6 }, move: 1.07, arrow: { speed: 135, gravity: 4, size: 0.045 } }, mult: { spread: 0.9 } } },
    precision: { name: 'Precision Frame', desc: 'A longer draw for more damage and a truer arrow.', stats: {}, handling: { set: { draw: { t: 0.68, hold: 1.5 }, arrow: { speed: 165, gravity: 3, size: 0.045 } }, mult: { spread: 0.7 } } },
    heavyweight: { name: 'Heavyweight Frame', desc: 'The slowest draw and the hardest hit. A heavier arrow that drops more and makes targets flinch.', stats: { dmg: 1.18, rpm: 0.85 }, handling: { set: { draw: { t: 0.85, hold: 1.3 }, arrow: { speed: 115, gravity: 7, size: 0.055, flinch: 0.3 } } } },
  },
  leviathan: { adaptive: { name: 'Leviathan Frame', desc: 'A great bow: a very long draw and a very heavy bolt.', stats: {} } },
  xenophage: { adaptive: { name: 'Xenophage Frame', desc: 'A Heavy machine gun. Each round streaks out as a brief solar laser, bursts where it lands and leaves targets burning.', stats: {} } },
  forerunner: { adaptive: { name: 'Forerunner Frame', desc: 'A heavy-hitting Special sidearm: slow, precise and hard-hitting.', stats: {} } },
  glaive: {
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: balanced shots, shield and thrust.', stats: {} },
    aggressive: { name: 'Aggressive Frame', desc: 'Heavier bolts, slower to fire, and a harder thrust.', stats: { dmg: 1.3, rpm: 0.77, mag: 0.67 }, handling: { set: { glaive: { block: 0.9, drain: 9, gain: 20, meleeDmg: 6.5, meleeCd: 1.8, thrust: 6 } } } },
    precision: { name: 'Precision Frame', desc: 'Tight, accurate bolts that reward precision hits.', stats: { dmg: 1.25, rpm: 0.8, range: 1.1, mag: 0.83 }, handling: { set: { prec: 2.2 }, mult: { spread: 0.6 } } },
    lightweight: { name: 'Lightweight Frame', desc: 'Superior mobility and a faster thrust.', stats: { dmg: 0.9, rpm: 1.11, mag: 1.33 }, handling: { set: { move: 1.06, glaive: { block: 0.9, drain: 9, gain: 20, meleeDmg: 4.6, meleeCd: 1.2, thrust: 6.5 } } } },
  },
  trace: {
    adaptive: { name: 'Adaptive Frame', desc: 'Well-rounded: a steady beam.', stats: {} },
    rapid: { name: 'Rapid-Fire Frame', desc: 'A faster beam with a deeper battery, weaker per tick.', stats: { rpm: 1.25, dmg: 0.8, mag: 1.2 } },
    precision: { name: 'Precision Frame', desc: 'A tight, accurate beam that rewards precision hits.', stats: { rpm: 0.87, dmg: 1.15, range: 1.1 }, handling: { set: { prec: 2.0 }, mult: { spread: 0.5 } } },
  },
};

// Named legendaries: family, archetype and element are fixed. `src: 'rpm'` marks archetypes
// inferred from the weapon's rate of fire or charge time because the source didn't name the frame.
export const LEGENDARY_WEAPONS = [
  // Auto Rifles
  { name: 'Gnawing Hunger', arch: 'auto', frame: 'adaptive', element: 'void' },
  { name: 'Age-Old Bond', arch: 'auto', frame: 'highimpact', element: 'void' },
  { name: 'Shadow Price', arch: 'auto', frame: 'precision', element: 'arc' },
  { name: 'Ammit AR2', arch: 'auto', frame: 'precision', element: 'solar' },
  { name: 'The Summoner', arch: 'auto', frame: 'adaptive', element: 'solar', src: 'rpm' },
  { name: 'Ghost Primus', arch: 'auto', frame: 'adaptive', element: 'kinetic' },
  { name: "Rufus's Fury", arch: 'auto', frame: 'rapid', element: 'strand' },
  // Hand Cannons
  { name: 'Fatebringer', arch: 'hand', frame: 'adaptive', element: 'kinetic', src: 'rpm' },
  { name: 'Midnight Coup', arch: 'hand', frame: 'adaptive', element: 'kinetic' },
  { name: 'Igneous Hammer', arch: 'hand', frame: 'aggressive', element: 'solar' },
  { name: 'Not Forgotten', arch: 'hand', frame: 'precision', element: 'solar' },
  { name: "Luna's Howl", arch: 'hand', frame: 'precision', element: 'solar' },
  { name: 'Exalted Truth', arch: 'hand', frame: 'adaptive', element: 'void' },
  // Pulse Rifles
  { name: 'Bygones', arch: 'pulse', frame: 'adaptive', element: 'kinetic' },
  { name: 'Blast Furnace', arch: 'pulse', frame: 'aggressive', element: 'kinetic' },
  { name: 'The Messenger', arch: 'pulse', frame: 'highimpact', element: 'kinetic' },
  { name: 'Inaugural Address', arch: 'pulse', frame: 'adaptive', element: 'void' },
  { name: 'Outlast', arch: 'pulse', frame: 'rapid', element: 'solar' },
  { name: 'Chattering Bone', arch: 'pulse', frame: 'lightweight', element: 'kinetic' },
  { name: 'Stay Frosty', arch: 'pulse', frame: 'lightweight', element: 'stasis' },
  { name: 'Different Times', arch: 'pulse', frame: 'rapid', element: 'strand' },
  // Scout Rifles
  { name: 'Nameless Midnight', arch: 'scout', frame: 'precision', element: 'kinetic' },
  { name: 'Night Watch', arch: 'scout', frame: 'lightweight', element: 'kinetic' },
  { name: 'Vision of Confluence', arch: 'scout', frame: 'precision', element: 'solar' },
  { name: 'Hung Jury SR4', arch: 'scout', frame: 'precision', element: 'kinetic' },
  { name: 'Vouchsafe', arch: 'scout', frame: 'lightweight', element: 'void' },
  { name: 'Perses-D', arch: 'scout', frame: 'highimpact', element: 'stasis' },
  { name: 'Glissando-47', arch: 'scout', frame: 'precision', element: 'strand' },
  { name: 'The Prophet', arch: 'scout', frame: 'aggressive', element: 'stasis' },
  // Submachine Guns
  { name: 'Multimach CCX', arch: 'smg', frame: 'lightweight', element: 'kinetic' },
  { name: 'Funnelweb', arch: 'smg', frame: 'lightweight', element: 'void' },
  { name: "Shayura's Wrath", arch: 'smg', frame: 'precision', element: 'void', src: 'rpm' },
  { name: 'IKELOS_SMG_v1.0.3', arch: 'smg', frame: 'aggressive', element: 'arc', src: 'rpm' },
  { name: 'The Title', arch: 'smg', frame: 'aggressive', element: 'void' },
  // Shotguns
  { name: "Felwinter's Lie", arch: 'shotgun', frame: 'aggressive', element: 'solar', src: 'rpm' },
  { name: 'The Comedian', arch: 'shotgun', frame: 'aggressive', element: 'void', src: 'rpm' },
  { name: "Mindbender's Ambition", arch: 'shotgun', frame: 'aggressive', element: 'solar' },
  { name: 'Matador 64', arch: 'shotgun', frame: 'precision', element: 'arc' },
  { name: 'Heritage', arch: 'shotgun', frame: 'slug', element: 'kinetic' },
  // Sniper Rifles
  { name: 'Beloved', arch: 'sniper', frame: 'adaptive', element: 'solar' },
  { name: '1000 Yard Stare', arch: 'sniper', frame: 'adaptive', element: 'void' },
  { name: 'Eye of Sol', arch: 'sniper', frame: 'adaptive', element: 'kinetic' },
  { name: "Praedyth's Revenge", arch: 'sniper', frame: 'rapid', element: 'kinetic', src: 'rpm' },
  { name: 'Twilight Oath', arch: 'sniper', frame: 'rapid', element: 'solar' },
  // Fusion Rifles
  { name: 'Main Ingredient', arch: 'fusion', frame: 'precision', element: 'arc', src: 'rpm' },
  { name: 'Plug One.1', arch: 'fusion', frame: 'precision', element: 'arc' },
  { name: 'Glacioclasm', arch: 'fusion', frame: 'highimpact', element: 'void' },
  { name: 'Loaded Question', arch: 'fusion', frame: 'highimpact', element: 'arc' },
  { name: 'Deliverance', arch: 'fusion', frame: 'precision', element: 'stasis' },
  // Linear Fusion Rifles
  { name: 'Taipan-4fr', arch: 'linear', frame: 'precision', element: 'void' },
  { name: 'Stormchaser', arch: 'linear', frame: 'aggressive', element: 'arc' },
  { name: "Briar's Contempt", arch: 'linear', frame: 'aggressive', element: 'solar' },
  { name: 'Cataclysmic', arch: 'linear', frame: 'precision', element: 'solar' },
  { name: "Reed's Regret", arch: 'linear', frame: 'precision', element: 'stasis' },
  { name: 'Fire and Forget', arch: 'linear', frame: 'aggressive', element: 'stasis' },
  // Rocket Launchers
  { name: 'Hezen Vengeance', arch: 'rocket', frame: 'aggressive', element: 'solar' },
  { name: "Tomorrow's Answer", arch: 'rocket', frame: 'highimpact', element: 'void' },
  { name: 'Bad Omens', arch: 'rocket', frame: 'aggressive', element: 'void' },
  { name: 'Apex Predator', arch: 'rocket', frame: 'adaptive', element: 'solar' },
  // Machine Guns
  { name: 'Hammerhead', arch: 'mg', frame: 'adaptive', element: 'void' },
  { name: 'Corrective Measure', arch: 'mg', frame: 'adaptive', element: 'void' },
  { name: 'Commemoration', arch: 'mg', frame: 'adaptive', element: 'void' },
  { name: 'Fixed Odds', arch: 'mg', frame: 'highimpact', element: 'solar' },
  { name: "Qullim's Terminus", arch: 'mg', frame: 'highimpact', element: 'stasis' },
  { name: "Planck's Stride", arch: 'mg', frame: 'rapid', element: 'arc' },
  { name: 'Recurrent Impact', arch: 'mg', frame: 'rapid', element: 'stasis' },
  { name: 'Retrofit Escapade', arch: 'mg', frame: 'rapid', element: 'void' },
  { name: 'Circular Logic', arch: 'mg', frame: 'adaptive', element: 'strand' },
  // Grenade Launchers
  { name: 'Wendigo GL3', arch: 'glauncher', frame: 'adaptive', element: 'arc' },
  { name: 'Tarnation', arch: 'glauncher', frame: 'rapid', element: 'arc' },
  { name: 'Edge Transit', arch: 'glauncher', frame: 'adaptive', element: 'void' },
  { name: 'Regnant', arch: 'glauncher', frame: 'adaptive', element: 'void' },
  { name: 'Hullabaloo', arch: 'glauncher', frame: 'wave', element: 'arc' },
  // U11 Arsenal II. Drang, Indebted Kindness, Falling Guillotine, Eternity's Edge, Lubrae's Ruin, Forthcoming Deviance, Judgment of Kelgorath, Backfang, Albedo Wing,
  // Retraced Path, Hollow Denial and Path of Least Resistance are Destiny 2 names; `orig: true` marks original names where Destiny ran out.
  { name: 'Drang', arch: 'sidearm', frame: 'burst', element: 'solar' },
  { name: 'Indebted Kindness', arch: 'sidearm', frame: 'rocket', element: 'void' },
  { name: 'Hollowpoint Vow', arch: 'sidearm', frame: 'rapid', element: 'arc', orig: true },
  { name: 'Ardent Rebuke', arch: 'sidearm', frame: 'lightweight', element: 'solar', orig: true },
  { name: 'Cinder Verdict', arch: 'sidearm', frame: 'aggressive', element: 'kinetic', orig: true },
  { name: 'Falling Guillotine', arch: 'sword', frame: 'vortex', element: 'void' },
  { name: "Eternity's Edge", arch: 'sword', frame: 'vortex', element: 'solar' },
  { name: 'Wraithcleaver', arch: 'sword', frame: 'aggressive', element: 'arc', orig: true },
  { name: 'Larkspur Edge', arch: 'sword', frame: 'caster', element: 'void', orig: true },
  { name: 'Hearthblade', arch: 'sword', frame: 'lightweight', element: 'solar', orig: true },
  { name: "Lubrae's Ruin", arch: 'glaive', frame: 'aggressive', element: 'solar' },
  { name: 'Forthcoming Deviance', arch: 'glaive', frame: 'adaptive', element: 'void' },
  { name: 'Judgment of Kelgorath', arch: 'glaive', frame: 'precision', element: 'arc' },
  { name: 'Backfang', arch: 'glaive', frame: 'lightweight', element: 'void' },
  { name: 'Albedo Wing', arch: 'glaive', frame: 'adaptive', element: 'solar' },
  { name: 'Retraced Path', arch: 'trace', frame: 'adaptive', element: 'arc' },
  { name: 'Hollow Denial', arch: 'trace', frame: 'precision', element: 'solar' },
  { name: 'Path of Least Resistance', arch: 'trace', frame: 'rapid', element: 'void' },
  { name: 'Fathom Line', arch: 'trace', frame: 'adaptive', element: 'void', orig: true },
  { name: 'Kindred Salvo', arch: 'glauncher', frame: 'lite', element: 'arc', orig: true },
  { name: 'Twin Gravity', arch: 'glauncher', frame: 'double', element: 'void', orig: true },
  { name: 'Blightpipe', arch: 'glauncher', frame: 'lite', element: 'solar', orig: true },
  { name: 'Ember Cadence', arch: 'pulse', frame: 'rocket', element: 'solar', orig: true },
  { name: 'Ruinous Pace', arch: 'pulse', frame: 'rocket', element: 'arc', orig: true },
  // U31: twenty-four new legendaries, ten Stasis and nine Strand (original Afterlight names, orig: true) plus five of other elements
  { name: 'Hoarfrost Verdict', arch: 'hand', frame: 'aggressive', element: 'stasis', orig: true },
  { name: 'Glacier Psalm', arch: 'pulse', frame: 'adaptive', element: 'stasis', orig: true },
  { name: 'Rimebound', arch: 'scout', frame: 'precision', element: 'stasis', orig: true },
  { name: 'Whiteout Protocol', arch: 'smg', frame: 'aggressive', element: 'stasis', orig: true },
  { name: 'Frostline', arch: 'sidearm', frame: 'lightweight', element: 'stasis', orig: true },
  { name: 'Cold Reckoning', arch: 'shotgun', frame: 'precision', element: 'stasis', orig: true },
  { name: 'Permafrost Sermon', arch: 'auto', frame: 'precision', element: 'stasis', orig: true },
  { name: 'Shiver Crown', arch: 'fusion', frame: 'adaptive', element: 'stasis', orig: true },
  { name: 'Dead of Winter', arch: 'sniper', frame: 'aggressive', element: 'stasis', orig: true },
  { name: 'Avalanche Drum', arch: 'mg', frame: 'adaptive', element: 'stasis', orig: true },
  { name: "Weaver's Oath", arch: 'hand', frame: 'precision', element: 'strand', orig: true },
  { name: 'Silk and Sorrow', arch: 'pulse', frame: 'lightweight', element: 'strand', orig: true },
  { name: 'Needlepoint', arch: 'sniper', frame: 'adaptive', element: 'strand', orig: true },
  { name: 'Loomkeeper', arch: 'auto', frame: 'adaptive', element: 'strand', orig: true },
  { name: 'Threadbare Mercy', arch: 'sidearm', frame: 'adaptive', element: 'strand', orig: true },
  { name: 'Snarewire', arch: 'smg', frame: 'lightweight', element: 'strand', orig: true },
  { name: 'Gossamer Tithe', arch: 'scout', frame: 'lightweight', element: 'strand', orig: true },
  { name: 'Tautline', arch: 'shotgun', frame: 'aggressive', element: 'strand', orig: true },
  { name: 'Unspooler', arch: 'linear', frame: 'precision', element: 'strand', orig: true },
  { name: 'Ember Cantor', arch: 'hand', frame: 'aggressive', element: 'solar', orig: true },
  { name: 'Stormwright', arch: 'pulse', frame: 'aggressive', element: 'arc', orig: true },
  { name: 'Hollow Chorus', arch: 'mg', frame: 'highimpact', element: 'void', orig: true },
  { name: 'Quiet Thunder', arch: 'glauncher', frame: 'wave', element: 'kinetic', orig: true },
  { name: 'Rustbelt Saint', arch: 'rocket', frame: 'adaptive', element: 'kinetic', orig: true },
  // Combat Bows (U37): two per frame
  { name: 'Under Your Skin', arch: 'bow', frame: 'lightweight', element: 'void' },
  { name: 'Arsenic Bite-4b', arch: 'bow', frame: 'lightweight', element: 'kinetic' },
  { name: 'Subtle Calamity', arch: 'bow', frame: 'precision', element: 'arc' },
  { name: 'Tyranny of Heaven', arch: 'bow', frame: 'precision', element: 'solar' },
  { name: 'Accrued Redemption', arch: 'bow', frame: 'heavyweight', element: 'kinetic' },
  { name: 'Whispering Slab', arch: 'bow', frame: 'heavyweight', element: 'strand' },
];

// Loot 2.0 (U10): named weapons below legendary. Like legendaries, a name fixes the archetype and element.
// Destiny 2 world-drop names where they exist (checked on godroll.tv's Red War list, 2026-10-19); `orig: true`
// marks an original name where Destiny ran out. Frames Afterlight lacks map to the nearest one it has.
export const NAMED_WEAPONS = [
  // Auto Rifles
  { name: 'Khvostov 7G-02', rarity: 'common', arch: 'auto', frame: 'adaptive', element: 'kinetic' },
  { name: 'Cydonia-AR1', rarity: 'uncommon', arch: 'auto', frame: 'adaptive', element: 'kinetic' },
  { name: 'Vesper AR3', rarity: 'uncommon', arch: 'auto', frame: 'rapid', element: 'solar', orig: true },
  { name: 'Cuboid ARu', rarity: 'rare', arch: 'auto', frame: 'precision', element: 'kinetic' },
  { name: 'Halcyon ARv', rarity: 'rare', arch: 'auto', frame: 'highimpact', element: 'arc', orig: true },
  // Hand Cannons
  { name: 'Ostrom HC1', rarity: 'common', arch: 'hand', frame: 'adaptive', element: 'kinetic', orig: true },
  { name: 'Brevin HC4', rarity: 'uncommon', arch: 'hand', frame: 'precision', element: 'solar', orig: true },
  { name: 'Tallis-C', rarity: 'uncommon', arch: 'hand', frame: 'lightweight', element: 'void', orig: true },
  { name: 'Allegro-34', rarity: 'rare', arch: 'hand', frame: 'adaptive', element: 'solar' },
  { name: 'Azimuth DSu', rarity: 'rare', arch: 'hand', frame: 'aggressive', element: 'kinetic' },
  { name: 'Ballyhoo Mk.27', rarity: 'rare', arch: 'hand', frame: 'adaptive', element: 'kinetic' },
  { name: 'Guseva-C', rarity: 'rare', arch: 'hand', frame: 'aggressive', element: 'kinetic' },
  // Pulse Rifles
  { name: 'Lumen PR1', rarity: 'common', arch: 'pulse', frame: 'adaptive', element: 'kinetic', orig: true },
  { name: 'Cadenza-11', rarity: 'uncommon', arch: 'pulse', frame: 'adaptive', element: 'solar' },
  { name: 'Sonata-9', rarity: 'uncommon', arch: 'pulse', frame: 'rapid', element: 'arc', orig: true },
  { name: 'Agrona PR2', rarity: 'rare', arch: 'pulse', frame: 'lightweight', element: 'solar' },
  { name: 'Bayesian MSu', rarity: 'rare', arch: 'pulse', frame: 'adaptive', element: 'kinetic' },
  { name: 'Encore-25', rarity: 'rare', arch: 'pulse', frame: 'adaptive', element: 'solar' },
  // Scout Rifles
  { name: 'Pathfinder SR1', rarity: 'common', arch: 'scout', frame: 'lightweight', element: 'kinetic', orig: true },
  { name: 'Fare-Thee-Well', rarity: 'uncommon', arch: 'scout', frame: 'lightweight', element: 'kinetic' },
  { name: 'Meridian SRt', rarity: 'uncommon', arch: 'scout', frame: 'precision', element: 'arc', orig: true },
  { name: 'Armillary PSu', rarity: 'rare', arch: 'scout', frame: 'precision', element: 'kinetic' },
  { name: 'Black Tiger-2sr', rarity: 'rare', arch: 'scout', frame: 'rapid', element: 'arc' },
  // Submachine Guns
  { name: 'Etude-12', rarity: 'common', arch: 'smg', frame: 'adaptive', element: 'void' },
  { name: 'Daystar SMG2', rarity: 'uncommon', arch: 'smg', frame: 'lightweight', element: 'solar' },
  { name: 'Forte-15', rarity: 'uncommon', arch: 'smg', frame: 'adaptive', element: 'void' },
  { name: 'Furina-2mg', rarity: 'rare', arch: 'smg', frame: 'lightweight', element: 'solar' },
  { name: 'Harmony-21', rarity: 'rare', arch: 'smg', frame: 'adaptive', element: 'void' },
  // Shotguns
  { name: 'Häkke SG-3', rarity: 'common', arch: 'shotgun', frame: 'aggressive', element: 'arc', orig: true },
  { name: 'Ded Nemoris II', rarity: 'uncommon', arch: 'shotgun', frame: 'aggressive', element: 'arc' },
  { name: 'Hand in Hand', rarity: 'uncommon', arch: 'shotgun', frame: 'precision', element: 'solar' },
  { name: 'Botheration Mk.28', rarity: 'rare', arch: 'shotgun', frame: 'aggressive', element: 'solar' },
  { name: 'Fussed Dark Mk.21', rarity: 'rare', arch: 'shotgun', frame: 'precision', element: 'arc' },
  // Sniper Rifles
  { name: 'Dead Zone Rifle', rarity: 'common', arch: 'sniper', frame: 'adaptive', element: 'void' },
  { name: 'Longwatch SN2', rarity: 'uncommon', arch: 'sniper', frame: 'rapid', element: 'solar', orig: true },
  { name: 'Steadfast-LR1', rarity: 'uncommon', arch: 'sniper', frame: 'aggressive', element: 'arc', orig: true },
  { name: 'Aachen-LR2', rarity: 'rare', arch: 'sniper', frame: 'adaptive', element: 'void' },
  { name: 'Damietta-LR2', rarity: 'rare', arch: 'sniper', frame: 'aggressive', element: 'arc' },
  // Fusion Rifles
  { name: 'Corona FR1', rarity: 'common', arch: 'fusion', frame: 'adaptive', element: 'solar', orig: true },
  { name: 'Equinox Tsu', rarity: 'uncommon', arch: 'fusion', frame: 'precision', element: 'solar' },
  { name: 'Solstice Fsu', rarity: 'uncommon', arch: 'fusion', frame: 'rapid', element: 'arc', orig: true },
  { name: 'Parallax Fu', rarity: 'rare', arch: 'fusion', frame: 'highimpact', element: 'void', orig: true },
  { name: 'Zenith FR4', rarity: 'rare', arch: 'fusion', frame: 'adaptive', element: 'arc', orig: true },
  // Linear Fusion Rifles
  { name: 'Lancet LFR1', rarity: 'common', arch: 'linear', frame: 'precision', element: 'void', orig: true },
  { name: 'Spindle LFR2', rarity: 'uncommon', arch: 'linear', frame: 'precision', element: 'solar', orig: true },
  { name: 'Needle-6', rarity: 'uncommon', arch: 'linear', frame: 'aggressive', element: 'arc', orig: true },
  { name: 'Filament LFR4', rarity: 'rare', arch: 'linear', frame: 'aggressive', element: 'void', orig: true },
  { name: 'Tracer Line-7', rarity: 'rare', arch: 'linear', frame: 'precision', element: 'arc', orig: true },
  // Rocket Launchers
  { name: 'Tumbril RL1', rarity: 'common', arch: 'rocket', frame: 'adaptive', element: 'solar', orig: true },
  { name: 'Butler RS/2', rarity: 'uncommon', arch: 'rocket', frame: 'highimpact', element: 'arc' },
  { name: 'Porter RS/1', rarity: 'uncommon', arch: 'rocket', frame: 'adaptive', element: 'void', orig: true },
  { name: 'Cup-Bearer SA/2', rarity: 'rare', arch: 'rocket', frame: 'adaptive', element: 'void' },
  { name: 'Steward SA/3', rarity: 'rare', arch: 'rocket', frame: 'precision', element: 'solar', orig: true },
  // Machine Guns
  { name: 'Ramrod MG1', rarity: 'common', arch: 'mg', frame: 'adaptive', element: 'solar', orig: true },
  { name: 'Rampart MG2', rarity: 'uncommon', arch: 'mg', frame: 'rapid', element: 'arc', orig: true },
  { name: 'Palisade MG3', rarity: 'uncommon', arch: 'mg', frame: 'adaptive', element: 'void', orig: true },
  { name: 'Parapet MG4', rarity: 'rare', arch: 'mg', frame: 'highimpact', element: 'solar', orig: true },
  { name: 'Embrasure MG5', rarity: 'rare', arch: 'mg', frame: 'rapid', element: 'arc', orig: true },
  // Grenade Launchers
  { name: 'Mortar GL1', rarity: 'common', arch: 'glauncher', frame: 'adaptive', element: 'solar', orig: true },
  { name: 'Gareth-C', rarity: 'uncommon', arch: 'glauncher', frame: 'rapid', element: 'void' },
  { name: 'Hadrian-A', rarity: 'uncommon', arch: 'glauncher', frame: 'rapid', element: 'arc' },
  { name: 'Harsh Language', rarity: 'rare', arch: 'glauncher', frame: 'adaptive', element: 'arc' },
  { name: 'Salvo GL4', rarity: 'rare', arch: 'glauncher', frame: 'adaptive', element: 'solar', orig: true },
  // U11 Arsenal II (original names)
  { name: 'Hollis SD1', rarity: 'common', arch: 'sidearm', frame: 'adaptive', element: 'kinetic', orig: true },
  { name: 'Quill SD2', rarity: 'uncommon', arch: 'sidearm', frame: 'lightweight', element: 'arc', orig: true },
  { name: 'Vanta SD3', rarity: 'uncommon', arch: 'sidearm', frame: 'burst', element: 'void', orig: true },
  { name: 'Calder SDu', rarity: 'rare', arch: 'sidearm', frame: 'rapid', element: 'solar', orig: true },
  { name: 'Marrow SDv', rarity: 'rare', arch: 'sidearm', frame: 'aggressive', element: 'arc', orig: true },
  { name: 'Bellwether SDr', rarity: 'rare', arch: 'sidearm', frame: 'rocket', element: 'void', orig: true },
  { name: 'Gladius SW1', rarity: 'common', arch: 'sword', frame: 'aggressive', element: 'arc', orig: true },
  { name: 'Falchion SW2', rarity: 'uncommon', arch: 'sword', frame: 'lightweight', element: 'void', orig: true },
  { name: 'Estoc SW3', rarity: 'uncommon', arch: 'sword', frame: 'caster', element: 'solar', orig: true },
  { name: 'Claymore SWu', rarity: 'rare', arch: 'sword', frame: 'vortex', element: 'arc', orig: true },
  { name: 'Sabre SWv', rarity: 'rare', arch: 'sword', frame: 'aggressive', element: 'void', orig: true },
  { name: 'Pike GV1', rarity: 'common', arch: 'glaive', frame: 'adaptive', element: 'arc', orig: true },
  { name: 'Halberd GV2', rarity: 'uncommon', arch: 'glaive', frame: 'lightweight', element: 'solar', orig: true },
  { name: 'Partisan GV3', rarity: 'uncommon', arch: 'glaive', frame: 'aggressive', element: 'void', orig: true },
  { name: 'Naginata GVu', rarity: 'rare', arch: 'glaive', frame: 'precision', element: 'arc', orig: true },
  { name: 'Voulge GVv', rarity: 'rare', arch: 'glaive', frame: 'adaptive', element: 'solar', orig: true },
  { name: 'Lumen TR1', rarity: 'common', arch: 'trace', frame: 'adaptive', element: 'arc', orig: true },
  { name: 'Filament TR2', rarity: 'uncommon', arch: 'trace', frame: 'rapid', element: 'solar', orig: true },
  { name: 'Strand TR3', rarity: 'uncommon', arch: 'trace', frame: 'precision', element: 'void', orig: true },
  { name: 'Aperture TRu', rarity: 'rare', arch: 'trace', frame: 'adaptive', element: 'void', orig: true },
  { name: 'Prism TRv', rarity: 'rare', arch: 'trace', frame: 'rapid', element: 'arc', orig: true },
  { name: 'Mortar GLs1', rarity: 'common', arch: 'glauncher', frame: 'lite', element: 'solar', orig: true },
  { name: 'Culver GLs2', rarity: 'uncommon', arch: 'glauncher', frame: 'double', element: 'arc', orig: true },
  { name: 'Tamper GLs3', rarity: 'uncommon', arch: 'glauncher', frame: 'lite', element: 'void', orig: true },
  { name: 'Parley GLsu', rarity: 'rare', arch: 'glauncher', frame: 'double', element: 'solar', orig: true },
  { name: 'Cinder RP1', rarity: 'common', arch: 'pulse', frame: 'rocket', element: 'solar', orig: true },
  { name: 'Kiln RP2', rarity: 'uncommon', arch: 'pulse', frame: 'rocket', element: 'arc', orig: true },
  { name: 'Forge RPu', rarity: 'rare', arch: 'pulse', frame: 'rocket', element: 'void', orig: true },
  // U37 Bows
  { name: 'Ashwood Recurve', rarity: 'common', arch: 'bow', frame: 'precision', element: 'kinetic', orig: true },
  { name: 'Dunmarrow Bow', rarity: 'uncommon', arch: 'bow', frame: 'lightweight', element: 'solar', orig: true },
  { name: 'Hollow Reed', rarity: 'uncommon', arch: 'bow', frame: 'heavyweight', element: 'void', orig: true },
  { name: 'Kestrel Longbow', rarity: 'rare', arch: 'bow', frame: 'heavyweight', element: 'arc', orig: true },
  { name: 'Sable Flight', rarity: 'rare', arch: 'bow', frame: 'lightweight', element: 'void', orig: true },
];

/** Named weapons of an archetype at a rarity below exotic (legendaries included). */
export const namedFor = (arch, rarity) => (rarity === 'legendary' ? legendariesFor(arch) : NAMED_WEAPONS.filter((n) => n.arch === arch && n.rarity === rarity));
/** The named entry behind an item (any rarity below exotic), or null. */
export const findNamed = (name, arch) => findLegendary(name, arch) || NAMED_WEAPONS.find((n) => n.name === name && n.arch === arch) || null;

/** Every perk of a column that can roll on this archetype and element. */
export function eligiblePerks(col, arch, element, frame = null) {
  const A = ARCHETYPES[arch], slot = frameSlot(arch, frame);
  return PERK_COLUMNS[col].filter((p) => (PERK_ARCH[p] ? PERK_ARCH[p].includes(arch) : arch !== 'sword') && (!PERK_SLOTS[p] || PERK_SLOTS[p].includes(slot)) && !A.noPerks?.includes(p) && (!PERK_ELEMENT[p] || PERK_ELEMENT[p] === element) && !(p === 'extmag' && (A.mag === 1 || FRAMES[arch]?.[frame]?.single)));
}

export const POOL_PER_COLUMN = 3;
/**
 * U31 loot reshuffle. A named weapon's 9-perk pool: 3 per column, the same for every drop of that weapon, now planned for the whole
 * loot table at once. Weapons are walked in a fixed order and each perk pick is weighted two ways: by the weapon family's fit (PERK_FIT:
 * a shotgun likes Closer, a sniper Long Shot) and by how rarely the perk has been placed so far, so every perk ends up on many weapons
 * instead of a few lucky ones. An entry's own `pool` ({ mag, damage, effect }) wins. Owned weapons keep the perks they rolled.
 */
export const POOL_SEED = 'u31';
/** Perks each family leans toward (3x as likely to be picked as a neutral perk). */
export const PERK_FIT = {
  bow: ['archerstempo', 'explosivehead', 'warmup', 'precise', 'opening', 'firefly', 'rampage', 'outlaw'],
  auto: ['rampage', 'focusfire', 'rapidhit', 'subsistence', 'adrenaline', 'extmag', 'killclip'],
  hand: ['precise', 'opening', 'finishing', 'ammoreturn', 'firefly', 'killclip', 'lastround', 'outlaw'],
  pulse: ['precise', 'rapidhit', 'firefly', 'killclip', 'ambush', 'outlaw', 'voltshot'],
  scout: ['precise', 'longshot', 'ammoreturn', 'outlaw', 'opening', 'anchored', 'rapidhit'],
  smg: ['closer', 'hipfire', 'surrounded', 'rapidhit', 'frenzy', 'feeding', 'extmag'],
  shotgun: ['closer', 'surrounded', 'hipfire', 'opening', 'lastround', 'killclip', 'incandescent'],
  sniper: ['longshot', 'precise', 'opening', 'finishing', 'ambush', 'anchored', 'firefly'],
  fusion: ['closer', 'killclip', 'rampage', 'hotstart', 'lastround', 'voltshot', 'surrounded'],
  linear: ['longshot', 'precise', 'ambush', 'finishing', 'anchored', 'opening', 'hotstart'],
  rocket: ['chainreaction', 'demolitionist', 'surrounded', 'scavenger', 'overflow', 'lastround', 'tremors'],
  glauncher: ['chainreaction', 'demolitionist', 'surrounded', 'scavenger', 'overflow', 'lastround', 'tremors'],
  mg: ['extmag', 'rampage', 'focusfire', 'frenzy', 'anchored', 'adrenaline', 'surrounded'],
  sidearm: ['closer', 'ammoreturn', 'killclip', 'opening', 'rapidhit', 'outlaw', 'hipfire'],
  glaive: ['shieldrounds', 'healer', 'leech', 'surrounded', 'killclip', 'scavenger', 'repulsor'],
  trace: ['focusfire', 'frenzy', 'extmag', 'anchored', 'adrenaline', 'rapidhit', 'surrounded'],
};
const FIT_WEIGHT = 3, ELEMENT_WEIGHT = 2.5, FRESH_SCALE = 5; // a perk already placed FRESH_SCALE times is half as likely again
const hashStr = (str) => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
const seededRnd = (seed) => { let h = seed >>> 0; return () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** One weapon's pool, given the running tally of how often each perk has been placed. Pure. */
function planPool(named, used) {
  const rnd = seededRnd(hashStr(`${POOL_SEED}:${named.name}`));
  const fit = new Set(PERK_FIT[named.arch] || []);
  const out = {};
  for (const col of Object.keys(PERK_COLUMNS)) {
    const list = eligiblePerks(col, named.arch, named.element, named.frame);
    const pick = [];
    const left = [...list];
    while (pick.length < POOL_PER_COLUMN && left.length) {
      const w = left.map((p) => (fit.has(p) ? FIT_WEIGHT : 1) * (PERK_ELEMENT[p] ? ELEMENT_WEIGHT : 1) / (1 + (used[p] || 0) / FRESH_SCALE));
      let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0;
      while (i < left.length - 1 && (r -= w[i]) > 0) i++;
      pick.push(left.splice(i, 1)[0]);
    }
    out[col] = pick;
    // H23: Stasis and Strand weapons always carry one of their element's Darkness perks in the Effect column
    if (col === 'effect' && !out[col].some((p) => DARK_SIGNATURE_PERKS.includes(p))) {
      const sig = list.find((p) => DARK_SIGNATURE_PERKS.includes(p));
      if (sig) out[col][out[col].length - 1] = sig;
    }
    for (const p of out[col]) used[p] = (used[p] || 0) + 1;
  }
  return out;
}
let poolCache = null;
/** Plans every named weapon's pool once (legendaries first, then the lower rarities), in a fixed order. */
function planAllPools() {
  poolCache = new Map();
  const used = {};
  const all = [...LEGENDARY_WEAPONS.map((l) => ({ ...l, rarity: 'legendary' })), ...NAMED_WEAPONS]
    .sort((a, b) => (a.arch === 'bow') - (b.arch === 'bow')); // U37: bows are planned last, so no older weapon's pool moves
  for (const n of all) {
    const key = `${n.arch}:${n.name}`;
    if (!poolCache.has(key) && !n.pool) poolCache.set(key, planPool(n, used));
  }
}
export function perkPoolFor(named) {
  if (named.pool) return named.pool;
  if (!poolCache) planAllPools();
  const key = `${named.arch}:${named.name}`;
  if (!poolCache.has(key)) poolCache.set(key, planPool(named, {})); // a weapon outside the tables (tests, spawned items): its own seeded pool
  return poolCache.get(key);
}

/** The perks a drop rolls from its pool: uncommon one Magazine or Reload perk, rare adds a Damage or Effect perk, legendary all three. */
export function rollPerks(pool, rarity, rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  if (rarity === 'uncommon') return [pick(pool.mag)];
  if (rarity === 'rare') return [pick(pool.mag), pick(rnd() < 0.5 ? pool.damage : pool.effect)];
  if (rarity === 'legendary') return [pick(pool.mag), pick(pool.damage), pick(pool.effect)];
  return [];
}

/** The ammo slot a family's frame uses: Rocket-Assisted frames and special Grenade Launchers move to Special. */
export const frameSlot = (arch, frame) => FRAMES[arch]?.[frame]?.slot ?? ARCHETYPES[arch].slot;
/** Every family with a weapon that sits in this ammo slot. */
export const archesForSlot = (slot) => Object.values(ARCHETYPES).filter((a) => a.slot === slot || Object.values(FRAMES[a.id] || {}).some((f) => f.slot === slot)).map((a) => a.id);
export const framesFor = (arch) => Object.keys(FRAMES[arch] || {});
export const legendariesFor = (arch) => LEGENDARY_WEAPONS.filter((l) => l.arch === arch);
export const findLegendary = (name, arch) => LEGENDARY_WEAPONS.find((l) => l.name === name && l.arch === arch) || null;
export const frameDef = (item) => (item.frame ? FRAMES[item.arch]?.[item.frame] ?? null : null);

/** A stable archetype for an item that has none yet (older saves): from its name if it's a named legendary, else from its id. */
export function frameFor(item) {
  const named = findLegendary(item.name, item.arch);
  if (named) return named.frame;
  const ids = framesFor(item.arch);
  let h = 0;
  for (const ch of String(item.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ids[h % ids.length];
}

const STAT_KEYS = ['dmg', 'rpm', 'mag', 'reload', 'spread', 'range'];

/** The weapon's stats: family base x archetype x rarity (exotics: x their own mods). No randomness. */
export function weaponStats(item) {
  const A = ARCHETYPES[item.arch];
  const rar = RARITIES.find((r) => r.id === item.rarity) || RARITIES[0];
  const f = { dmg: 1, rpm: 1, mag: 1, reload: 1, spread: 1, range: 1 };
  const fr = frameDef(item);
  if (fr) Object.assign(f, fr.stats);
  if (item.rarity === 'exotic') {
    const tpl = EXOTIC_WEAPONS.find((e) => e.name === item.name);
    const legacySlot = tpl?.slot && item.slot !== tpl.slot; // U31: an Arbalest still in the Heavy slot (old save, no spare Heavy) keeps its old damage
    for (const [k, v] of Object.entries(tpl?.mods || {})) if (STAT_KEYS.includes(k) && !(legacySlot && k === 'dmg')) f[k] *= v;
  }
  const stats = {
    dmg: +(A.dmg * rar.mult * f.dmg).toFixed(1),
    rpm: Math.max(1, Math.round(A.rpm * f.rpm)),
    mag: A.mag === 1 ? 1 : Math.max(1, Math.round(A.mag * f.mag)),
    reload: +(A.reload * f.reload).toFixed(2),
    spread: +(A.spread * f.spread).toFixed(4),
    range: Math.round(A.range * f.range),
  };
  // a special-ammo type re-slotted as Heavy (Acrius, old saves) hits harder; frames and exotics that set their own slot tune their own damage
  if (item.slot === 'heavy' && A.slot !== 'heavy' && !fr?.slot) stats.dmg = +(stats.dmg * HEAVY_VERSION.dmg).toFixed(1);
  return stats;
}

// ---- H22: hand cannon recoil (pure math; the Player feeds it each shot and each frame) ----
/** The weapon's recoil profile (archetype profile plus its frame's tweak), or null for families that keep the legacy kick. */
export function recoilProfileFor(A) {
  if (!A?.recoilProfile) return null;
  return { ...A.recoilProfile, ...(A.recoilTweak || {}) };
}
/** One shot's camera kick in radians: pitch up, yaw RIGHT (yaw decreases to turn right, as with mouse dx). `mag` is the already-reduced base recoil. Null without a profile. */
export function recoilKick(profile, mag, rand = Math.random) {
  if (!profile) return null;
  const m = mag * (profile.mag ?? 1);
  const a = ((profile.angle ?? 0) + (rand() - 0.5) * 2 * (profile.jitter ?? 0)) * Math.PI / 180;
  return { pitch: m * Math.cos(a), yaw: -m * Math.sin(a) };
}
export const newRecoilState = () => ({ pp: 0, py: 0, rp: 0, ry: 0 }); // pending kick, recoverable pool
/** Queue a kick: it rises over riseTime and `recover` of it is added to the pool that eases back. */
export function recoilQueue(st, profile, kick) {
  st.pp += kick.pitch; st.py += kick.yaw;
  st.rp += kick.pitch * profile.recover; st.ry += kick.yaw * profile.recover;
}
/** Advance one frame; returns the {pitch, yaw} camera delta (rise minus recovery). Only kick that has already risen recovers. */
export function recoilStep(st, profile, dt) {
  const k = profile.riseTime > 0 ? Math.min(1, dt / profile.riseTime) : 1;
  const dp = st.pp * k, dy = st.py * k;
  st.pp -= dp; st.py -= dy;
  const r = Math.min(1, dt / (profile.recoverTime || 0.3));
  const ap = st.rp - st.pp * profile.recover, ay = st.ry - st.py * profile.recover; // the risen part of the pool
  const cp = ap * r, cy = ay * r;
  st.rp -= cp; st.ry -= cy;
  return { pitch: dp - cp, yaw: dy - cy };
}

/** The handling the Player fires with: family archetype, then the frame, then exotic overrides. */
export function weaponHandling(item) {
  const A = { ...ARCHETYPES[item.arch] };
  const h = frameDef(item)?.handling;
  if (h) {
    for (const [k, v] of Object.entries(h.mult || {})) A[k] = (A[k] ?? 0) * v;
    Object.assign(A, h.set || {});
    if (h.projectile && A.projectile) {
      A.projectile = { ...A.projectile };
      for (const [k, v] of Object.entries(h.projectile)) A.projectile[k] = k === 'gravity' ? v : A.projectile[k] * v;
    }
  }
  return Object.assign(A, item.mods || {});
}
