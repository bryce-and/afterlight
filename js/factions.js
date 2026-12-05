// U14 New Factions: pure data and rules (no scene), so tools/tests.js can exercise them.
// Taken and Scorn as full factions: unit roster (Destiny 2 names), their stats on top of the five base
// classes, which skills each unit runs, how mission zones mix factions, and what a wave of each faction holds.
// Unit sheets come from Destiny 2 (Destinypedia). Shield elements where the sources disagreed are marked.
import { ENEMY_TYPES, LOCATIONS } from './data.js';
import { wrapAngle } from './util.js';

// ---- factions ----
// `colors` replace the destination's enemy colors for these units (the mission's own scenery colors are untouched).
export const FACTIONS = {
  taken: {
    name: 'Taken', short: 'Taken',
    colors: { enemy: 0x14131c, enemy2: 0x07070c, eye: 0xf2f6ff },
    shot: 0xdfe8ff,
  },
  scorn: {
    name: 'Scorn', short: 'Scorn',
    colors: { enemy: 0x8b8470, enemy2: 0x3a342c, eye: 0xc37aff },
    shot: 0xb46bff,
  },
  // v2.9: the Vex; U17d: bronze and black with a red photoreceptor (models-vex.js builds with the same colours)
  vex: {
    name: 'Vex', short: 'Vex',
    colors: { enemy: 0x9c7a44, enemy2: 0x17140f, eye: 0xff0d08 },
    shot: 0xff8a3a,
  },
};
export function isNewFaction(f) { return !!FACTIONS[f]; }

// U17d: one look per faction on every destination (Bryce, 2026-11-02). The Fallen, Hive and Red Legion wear their home
// destination's enemy colours wherever they are met; the Loyalist Cabal (a destination marked `loyalist`) are a subtype and keep theirs.
// Bosses with their own model keep the destination's colours. The rest of the destination's palette (sky, ground...) is untouched.
export const FACTION_HOME = { scrappers: 'earth', hollow: 'moon', legion: 'mars' };
const LOOK = ['enemy', 'enemy2', 'eye', 'accent'];
// U18: Loyalist Cabal wear royal purple in place of the Red Legion red (models-cabal.js).
// U18: the Fallen wear the red and bone of Bryce's references (2026-11-05) instead of the Earth blue: bone plates, dark red
// undersuit, blue eyes, red cloth. models-fallen.js builds with these; the Servitor keeps its own purple.
const OWN_LOOK = { scrappers: { enemy: 0xd8ccae, enemy2: 0x5a2622, eye: 0x7fd8ff, accent: 0xa3281f } };
/** The colours an enemy of `faction` is built and lit with on destination `loc`. */
export function enemyColors(faction, loc, bossModel = false) {
  const C = loc.colors;
  if (bossModel) return C;
  if (FACTIONS[faction]) return { ...C, ...FACTIONS[faction].colors };
  if (faction === 'legion' && C.loyalist) return C;
  const home = LOCATIONS.find((l) => l.id === FACTION_HOME[faction]);
  if (!home) throw new Error(`No default look for faction ${faction}`);
  const out = { ...C, loyalist: false };
  const look = OWN_LOOK[faction] || home.colors;
  for (const k of LOOK) out[k] = look[k];
  return out;
}

// ---- profiles ----
// Same shape as tiers.js FACTION_PROFILES. Taken blink and weave; Scorn charge, never hide, and rush even alone.
export const NEW_PROFILES = {
  taken: { strafe: 1.2, burstMul: 1, coverMul: 0.6, rushAlone: false, jet: false },
  scorn: { strafe: 0.4, burstMul: 0.8, coverMul: 0, rushAlone: true, jet: false },
  vex: { strafe: 0.6, burstMul: 1, coverMul: 0.4, rushAlone: false, jet: false }, // a steady advance in ranks; they hold ground more than they hide
};

// ---- units ----
// Each unit extends one of the five base classes (`base`), which keeps cover, stagger, XP, drops and close
// melee working. `skills` are run by enemy-skills.js. `shield` is an elemental shield (weighted list, as in tiers.js).
// `sources` marks the one thing the research could not confirm.
export const UNITS = {
  // ---- Taken (Hive, Fallen and Cabal corrupted by the Darkness) ----
  tk_thrall:    { faction: 'taken', base: 'rusher', name: 'Taken Thrall', hp: 90, speed: 7.4, meleeDmg: 18, skills: ['blink'], blink: { cd: [4, 7], range: [6, 10], toward: true } },
  tk_shadow:    { faction: 'taken', base: 'rusher', name: 'Shadow Thrall', hp: 36, speed: 8.0, meleeDmg: 12, scale: 0.8, life: 16, noDrops: true, skills: [] },
  tk_acolyte:   { faction: 'taken', base: 'grunt', name: 'Taken Acolyte', hp: 105, dmg: 6, skills: [] },
  tk_vandal:    { faction: 'taken', base: 'grunt', name: 'Taken Vandal', hp: 100, range: 55, prefer: 26, skills: ['snipe'], snipe: { charge: 1.5, dmg: 34, cd: [3.4, 5.0] } }, // U17d: a sniper (it had a ward)
  tk_hobgoblin: { faction: 'taken', base: 'grunt', name: 'Taken Hobgoblin', hp: 120, range: 60, prefer: 28, speed: 2.8, scale: 1.1, skills: ['snipe', 'blink'], snipe: { charge: 1.6, dmg: 38, cd: [3.2, 4.6] }, blink: { cd: [7, 11], range: [5, 8], onHit: true } }, // U17d: no reference; the Vex Hobgoblin frame, Taken
  tk_psion:     { faction: 'taken', base: 'grunt', name: 'Taken Psion', hp: 85, speed: 3.9, skills: ['clone'], clone: { below: 0.7, hpFrac: 0.5, maxPerZone: 3 } },
  tk_goblin:    { faction: 'taken', base: 'grunt', name: 'Taken Goblin', hp: 80, dmg: 3, speed: 3.2, prefer: 20, skills: ['allyShield'], allyShield: { range: 16, retarget: 2.5 } },
  tk_wizard:    { faction: 'taken', base: 'captain', name: 'Taken Wizard', hp: 260, shield: 140, shieldEl: 'void', prefer: 20, speed: 3.0, skills: ['summon', 'blink'], summon: { type: 'tk_shadow', cd: [11, 15], n: 2, max: 4 }, blink: { cd: [7, 11], range: [5, 8], toward: false } },
  tk_captain:   { faction: 'taken', base: 'captain', name: 'Taken Captain', shieldEl: 'solar', skills: [], throws: 'orb' },
  tk_centurion: { faction: 'taken', base: 'captain', name: 'Taken Centurion', shieldEl: 'arc', skills: ['blink'], blink: { cd: [6, 9], range: [4, 7], toward: false, onHit: true } },
  tk_phalanx:   { faction: 'taken', base: 'heavy', name: 'Taken Phalanx', hp: 760, dmg: 12, burst: 3, burstGap: 0.18, fireCd: [2.4, 3.4], speed: 2.6, skills: ['frontGuard'], frontGuard: { mult: 0.3, box: { x: -0.62, y: 1.2, z: 0.5, w: 0.6, h: 1.2, d: 0.3 }, knock: { range: 4.5, cd: 7, dmg: 14, push: 11 } } },
  tk_knight:    { faction: 'taken', base: 'heavy', name: 'Taken Knight', hp: 860, shield: 220, shieldEl: 'void', skills: ['blink'], blink: { cd: [7, 11], range: [4, 7], toward: false, onHit: true } },
  tk_ogre:      { faction: 'taken', base: 'heavy', name: 'Taken Ogre', hp: 980, shield: 240, shieldEl: 'void', skills: [], enrage: true },
  // ---- Scorn (Fallen raised by Dark Ether) ----
  sc_screeb:    { faction: 'scorn', base: 'suicide', name: 'Screeb', hp: 55, speed: 7.4, blastMul: 1.35 },
  sc_wraith:    { faction: 'scorn', base: 'rusher', name: 'Scorn Wraith', hp: 105, speed: 7.0, meleeDmg: 20, skills: ['revive'], revive: { delay: [4, 6], hpFrac: 0.4 } },
  // U18: a red-bar melee unit at normal size (Bryce, 2026-11-05): whirls its lantern overhead, slams it down and leaves a fire pool (lampSlam)
  sc_ravager:   { faction: 'scorn', base: 'rusher', name: 'Scorn Ravager', hp: 110, speed: 5.6, meleeDmg: 24, skills: ['lampSlam'], lampSlam: { spin: 0.8, reach: 3.0, radius: 2.4, dmg: 24, cd: [2.4, 3.4], pool: { radius: 2.2, life: 5, dps: 12 } } },
  sc_stalker:   { faction: 'scorn', base: 'grunt', name: 'Scorn Stalker', hp: 95, skills: ['revive'], revive: { delay: [4, 6], hpFrac: 0.4 } },
  sc_raider:    { faction: 'scorn', base: 'grunt', name: 'Scorn Raider', hp: 110, range: 55, prefer: 26, burst: 1, burstGap: 0.2, fireCd: [2.4, 3.4], dmg: 12, projSpeed: 36, shotSize: 0.12, skills: ['snipe', 'blink', 'revive'], snipe: { charge: 1.6, dmg: 34, cd: [3.4, 5.0] }, blink: { cd: [7, 11], range: [7, 12], toward: false, onHit: true }, revive: { delay: [4, 6], hpFrac: 0.4 } }, // U18: the crossbow sniper
  sc_lurker:    { faction: 'scorn', base: 'grunt', name: 'Scorn Lurker', hp: 150, speed: 4.6, skills: ['frontGuard'], frontGuard: { mult: 0.35, box: { x: -0.6, y: 1.1, z: 0.5, w: 0.72, h: 0.72, d: 0.3 }, knock: null } }, // U18: box fits the round shield
  sc_abomination: { faction: 'scorn', base: 'heavy', name: 'Scorn Abomination', hp: 1000, scale: 1.3, dmg: 14, burst: 2, burstGap: 0.2, fireCd: [2.2, 3.2], shotColor: 0x5fd3ff, skills: [], enrage: true },
  sc_chieftain: { faction: 'scorn', base: 'captain', name: 'Scorn Chieftain', hp: 340, shield: 160, shieldEl: 'solar', skills: ['totem'], totem: { cd: [14, 19], max: 2, life: 22 } },
  // U15: a story objective target (consoles, totems, emitters): a standing glowing pylon, takes the destination's colors, never moves or shoots
  obj_node:     { base: 'grunt', name: 'Objective Target', hp: 380, speed: 0, static: true, support: true, noDrops: true, objective: true, skills: [] },
  sc_totem:     { faction: 'scorn', base: 'grunt', name: 'Ether Totem', hp: 420, speed: 0, static: true, noDrops: true, support: true, scale: 1.0, skills: ['totemAura'], totemAura: { radius: 11, mult: 0.55 } },
  // ---- v2.9: the Vex (Destiny 2). `fly` lifts a floating unit; `stationary` units never move but still shoot; `lob` fires a mortar arc; `noShield` skips the heavy class shield ----
  vx_goblin:    { faction: 'vex', base: 'grunt', name: 'Goblin', hp: 90, skills: [] },
  vx_fanatic:   { faction: 'vex', base: 'suicide', name: 'Fanatic', hp: 40, speed: 6.6, scale: 0.95, blastMul: 1 },
  vx_hobgoblin: { faction: 'vex', base: 'grunt', name: 'Hobgoblin', hp: 110, range: 60, prefer: 26, speed: 2.8, burst: 1, burstGap: 0.2, fireCd: [2.4, 3.4], dmg: 14, projSpeed: 38, shotSize: 0.13, scale: 1.1, skills: ['snipe'], snipe: { charge: 1.6, dmg: 38, cd: [3.2, 4.6] } },
  vx_harpy:     { faction: 'vex', base: 'grunt', name: 'Harpy', hp: 70, speed: 5.0, prefer: 16, burst: 2, burstGap: 0.12, dmg: 5, scale: 0.9, fly: 2.0, skills: [] },
  vx_minotaur:  { faction: 'vex', base: 'rusher', name: 'Minotaur', hp: 420, shield: 200, shieldEl: 'void', speed: 5.6, meleeDmg: 30, scale: 1.25, skills: ['blink'], blink: { cd: [4, 7], range: [7, 12], toward: true } },
  vx_wyvern:    { faction: 'vex', base: 'rusher', name: 'Wyvern', hp: 640, shield: 320, shieldEl: 'void', speed: 6.4, meleeDmg: 38, scale: 1.35, skills: ['blink'], blink: { cd: [3, 5], range: [8, 13], toward: true } },
  vx_hydra:     { faction: 'vex', base: 'heavy', name: 'Hydra', hp: 820, noShield: true, speed: 2.2, prefer: 12, range: 28, burst: 1, dmg: 22, projSpeed: 20, splash: 2.5, fly: 0.9, skills: ['spinGuard', 'deathBlast'], spinGuard: { arc: 2.6, speed: 1.3, mult: 0.1 }, deathBlast: { radius: 5, dmg: 28 } },
  vx_cyclops:   { faction: 'vex', base: 'heavy', name: 'Cyclops', hp: 1100, noShield: true, stationary: true, lob: true, range: 46, prefer: 30, burst: 1, dmg: 30, fireCd: [3.2, 4.4], scale: 1.5, berserk: { below: 0.35, cdMul: 0.3 }, skills: [] },
  vx_imp:       { faction: 'vex', base: 'suicide', name: 'Imp', hp: 14, speed: 8.5, scale: 0.7, fly: 0.8, blastMul: 0.25, noDrops: true },
  vx_imp_swarm: { faction: 'vex', base: 'grunt', name: 'Imp Swarm', hp: 55, speed: 4.6, burst: 2, dmg: 4, fly: 1.2, skills: ['deathSpawn'], deathSpawn: { type: 'vx_imp', n: 5 } },
  // ---- v2.9: Destiny 2 units the older factions were missing ----
  fl_shank:     { faction: 'scrappers', base: 'grunt', name: 'Shank', hp: 60, speed: 4.4, prefer: 12, range: 28, burst: 3, burstGap: 0.12, fireCd: [1.2, 1.9], dmg: 4, projSpeed: 24, shotSize: 0.1, shotColor: 0x62b4ff, scale: 0.9, fly: 1.5, skills: [] }, // v3.0.3: the ordinary Fallen drone, sent in groups (game.js spawnWave keeps them together)
  fl_servitor:  { faction: 'scrappers', base: 'grunt', name: 'Servitor', hp: 150, speed: 3.2, prefer: 18, burst: 1, burstGap: 0.2, dmg: 9, projSpeed: 22, fly: 0.3, shotColor: 0xb26bff, skills: ['allyShield', 'blink'], allyShield: { range: 16, retarget: 2.5 }, blink: { cd: [6, 9], range: [6, 10], toward: false, onHit: true } }, // U18: hovers low (fly 0.3), Bryce 2026-11-05
  hv_shrieker:  { faction: 'hollow', base: 'grunt', name: 'Shrieker', hp: 360, stationary: true, fly: 1.0, range: 40, prefer: 25, burst: 10, burstGap: 0.09, fireCd: [1.6, 2.4], dmg: 4, projSpeed: 20, shotSize: 0.13, shotColor: 0xb26bff, spiral: { r: 0.12, turn: 0.9 }, skills: [] },
  hv_wizard:    { faction: 'hollow', base: 'captain', name: 'Wizard', hp: 240, shield: 140, shieldEl: 'solar', speed: 2.8, fly: 1.2, range: 40, prefer: 22, burst: 3, burstGap: 0.25, fireCd: [1.8, 2.6], dmg: 9, projSpeed: 14, shotSize: 0.2, shotColor: 0xd8b0ff, skills: ['blink'], blink: { cd: [7, 11], range: [5, 8], toward: false, onHit: true } }, // U18: a floating caster that keeps its distance (Bryce, 2026-11-05)
  lg_incendior: { faction: 'legion', base: 'grunt', name: 'Incendior', hp: 240, noShield: true, speed: 2.4, range: 15, prefer: 7, burst: 10, burstGap: 0.07, fireCd: [1.2, 2.0], dmg: 3.5, projSpeed: 17, shotSize: 0.2, splash: 1.5, shotColor: 0xff7a2a, scale: 1.05, skills: ['knockBurst', 'deathBlast'], knockBurst: { range: 4.5, cd: 6, dmg: 12, push: 12 }, deathBlast: { radius: 5, dmg: 40, critOnly: true, enemyDmg: 160 } },
  lg_gladiator: { faction: 'legion', base: 'rusher', name: 'Gladiator', hp: 700, speed: 6.2, meleeDmg: 40, scale: 1.35, skills: [] },
  // U18: the Cabal Psion and Phalanx (Bryce's references, 2026-11-05). Stats are a first pass. The Psion snipes with the shared aim line;
  // the Phalanx's shield block projects a diamond energy panel (the Taken Phalanx's frontGuard; the boxes match models-cabal.js).
  // Shooting the orange core drops the panel for 5 to 8 s, then it flickers back on (Bryce, 2026-11-05).
  lg_psion:     { faction: 'legion', base: 'grunt', name: 'Psion', hp: 90, speed: 3.6, range: 55, prefer: 26, burst: 1, burstGap: 0.2, fireCd: [2.4, 3.4], dmg: 12, projSpeed: 36, shotSize: 0.12, shotColor: 0xff6a3a, scale: 0.8, skills: ['snipe'], snipe: { charge: 1.6, dmg: 32, cd: [3.6, 5.2] } },
  lg_phalanx:   { faction: 'legion', base: 'grunt', name: 'Phalanx', hp: 260, noShield: true, speed: 2.6, dmg: 10, burst: 3, burstGap: 0.18, fireCd: [2.2, 3.2], scale: 1.05, skills: ['frontGuard'], frontGuard: { mult: 0.2, box: { x: -0.4, y: 1.15, z: 0.62, w: 1.1, h: 1.2, d: 0.3 }, core: { x: -0.4, y: 1.15, z: 0.7, w: 0.22, h: 0.22, d: 0.2 }, breakFor: [5, 8], restore: 0.7, knock: { range: 4.5, cd: 7, dmg: 14, push: 11 } } },
  // U23 The Emperor's Shadow: Loyalist units of the Imperial Baths. A Ceremonial Bather is a slow, heavy Gladiator that wades the
  // pools (it corrupts a pool it stands in too long); a Royal Taster is a Psion that drops the chalice that gives Favor.
  lg_bather:    { faction: 'legion', base: 'rusher', name: 'Ceremonial Bather', dungeon: 'shadow', hp: 820, speed: 4.6, meleeDmg: 46, scale: 1.4, skills: [] },
  // U23 chunk B: an Imperial Watcher is a floating sentry that only watches (the runtime sweeps it and calls reinforcements); a Royal
  // Beast is the Emperor's kennel hound, immune, walked along its patrol by the runtime (it hunts by sight, it never fights).
  lg_watcher:   { faction: 'legion', base: 'grunt', name: 'Imperial Watcher', dungeon: 'shadow', hp: 70, noShield: true, stationary: true, fly: 3, speed: 0, range: 1, prefer: 1, burst: 1, burstGap: 1, fireCd: [1e9, 1e9], dmg: 0, scale: 1, noDrops: true, skills: [] },
  lg_royalbeast: { faction: 'legion', base: 'rusher', name: 'Royal Beast', dungeon: 'shadow', hp: 9000, noShield: true, static: true, speed: 3, meleeDmg: 0, scale: 1, noDrops: true, skills: [] },
  lg_taster:    { faction: 'legion', base: 'grunt', name: 'Royal Taster', dungeon: 'shadow', hp: 140, speed: 3.4, range: 50, prefer: 22, burst: 1, burstGap: 0.2, fireCd: [2.6, 3.6], dmg: 11, projSpeed: 34, shotSize: 0.12, shotColor: 0xffc247, scale: 0.85, noDrops: true, skills: [] },
  // U23 chunk C: a Psychic Echo is one of the Emperor's thoughts given form in the Throne room (a Psion's frame, slow purple bolts, no snipe)
  lg_echo:      { faction: 'legion', base: 'grunt', name: 'Psychic Echo', dungeon: 'shadow', hp: 120, speed: 3.8, range: 40, prefer: 16, burst: 2, burstGap: 0.3, fireCd: [2.2, 3.2], dmg: 8, projSpeed: 26, shotSize: 0.16, shotColor: 0xb06cff, scale: 0.85, skills: [] },
};

// Scorn shield elements by unit id are the Ether Totem kinds (Chieftain totems: Ether Bind arc, Ether Torch solar, Ether Shield void).
export const TOTEM_KINDS = [
  { id: 'bind', el: 'arc', name: 'Ether Bind' },
  { id: 'torch', el: 'solar', name: 'Ether Torch' },
  { id: 'shield', el: 'void', name: 'Ether Shield' },
];

/** Register every unit as an ENEMY_TYPES entry (base stats plus overrides). Idempotent. */
export function registerUnits(types = ENEMY_TYPES) {
  for (const [id, u] of Object.entries(UNITS)) {
    if (types[id]) continue;
    const { faction, name, skills, ...stats } = u;
    types[id] = { ...types[u.base], ...stats, unit: id, faction, skills: skills || [] };
  }
  return types;
}
registerUnits();

/** Base class of any type id (the five original types are their own class). */
export function classOf(typeId) { return UNITS[typeId]?.base || typeId; }
export function unitName(typeId) { return UNITS[typeId]?.name || null; }
/** Shield elements for a new-faction unit, or null. */
export function unitShield(typeId) {
  const u = UNITS[typeId];
  if (!u || !u.shieldEl) return null;
  return [u.shieldEl];
}

// ---- rosters ----
// What each faction sends. `min` is the first zone index and the lowest power band where the unit appears; `n(zi, g)` the count.
// `wave`: 0 = opening group, 1 = reinforcements, 'both'. g is the power band (0 and up), zi the zone index.
export const ROSTER = {
  taken: [
    { t: 'tk_thrall',    wave: 'both', n: (zi, g) => 2 + Math.floor(g / 5) + (zi > 0 ? 1 : 0) },
    { t: 'tk_acolyte',   wave: 0,      n: (zi, g) => 2 + Math.floor(g / 4) },
    { t: 'tk_vandal',    wave: 0,      n: (zi, g) => 1 + (zi > 0 ? 1 : 0) },
    { t: 'tk_psion',     wave: 'both', n: (zi, g) => (zi >= 1 || g >= 2 ? 1 : 0) },
    { t: 'tk_goblin',    wave: 1,      n: (zi, g) => (zi >= 1 && g >= 1 ? 1 : 0) },
    { t: 'tk_captain',   wave: 0,      n: (zi, g) => (zi >= 1 || g >= 2 ? 1 : 0) },
    { t: 'tk_centurion', wave: 1,      n: (zi, g) => (zi >= 1 || g >= 2 ? 1 : 0) },
    { t: 'tk_wizard',    wave: 1,      n: (zi, g) => (g >= 2 && zi >= 1 ? 1 : 0) },
    { t: 'tk_phalanx',   wave: 1,      n: (zi, g) => (zi >= 1 && g >= 1 ? 1 : 0) },
    { t: 'tk_knight',    wave: 1,      n: (zi, g) => (zi >= 2 && g >= 2 ? 1 : 0) },
    { t: 'tk_ogre',      wave: 1,      n: (zi, g) => (zi >= 1 && g >= 3 ? 1 : 0) },
    { t: 'tk_hobgoblin', wave: 1,      n: (zi, g) => (zi >= 1 && g >= 2 ? 1 : 0) },
  ],
  scorn: [
    { t: 'sc_screeb',    wave: 'both', n: (zi, g) => (zi > 0 ? 1 : 0) + Math.floor(g / 8) },
    // U18 (Bryce, 2026-11-05): Stalkers and Lurkers are the common Scorn, Wraiths are rare, Ravagers come in packs of one to four
    { t: 'sc_wraith',    wave: 1,      n: (zi, g) => (zi >= 1 && g >= 1 ? 1 : 0) },
    { t: 'sc_stalker',   wave: 0,      n: (zi, g) => 2 + Math.floor(g / 4) },
    { t: 'sc_stalker',   wave: 1,      n: (zi, g) => 1 + Math.floor(g / 6) },
    { t: 'sc_raider',    wave: 'both', n: (zi, g) => (zi >= 1 || g >= 1 ? 1 + Math.floor(g / 6) : 0) },
    { t: 'sc_lurker',    wave: 0,      n: (zi, g) => 1 + Math.floor(g / 6) },
    { t: 'sc_lurker',    wave: 1,      n: (zi, g) => (zi >= 1 ? 1 : 0) },
    { t: 'sc_ravager',   wave: 1,      n: (zi, g) => (zi >= 1 || g >= 2 ? ravagerPack(zi, g) : 0) },
    { t: 'sc_chieftain', wave: 1,      n: (zi, g) => (g >= 1 && zi >= 1 ? 1 : 0) },
    { t: 'sc_abomination', wave: 1,    n: (zi, g) => (zi >= 1 && g >= 3 ? 1 : 0) },
  ],
  vex: [
    { t: 'vx_goblin',     wave: 'both', n: (zi, g) => 3 + Math.floor(g / 3) },
    { t: 'vx_fanatic',    wave: 0,      n: (zi, g) => (zi > 0 ? 1 : 0) + Math.floor(g / 8) },
    { t: 'vx_hobgoblin',  wave: 0,      n: (zi, g) => 1 + (zi > 0 ? 1 : 0) },
    { t: 'vx_harpy',      wave: 'both', n: (zi, g) => (zi >= 1 || g >= 1 ? 1 + Math.floor(g / 5) : 0) },
    { t: 'vx_imp_swarm',  wave: 1,      n: (zi, g) => (zi >= 1 && g >= 1 ? 1 : 0) },
    { t: 'vx_cyclops',    wave: 0,      n: (zi, g) => (zi >= 1 && g >= 1 ? 1 : 0) },
    { t: 'vx_minotaur',   wave: 1,      n: (zi, g) => (zi >= 1 || g >= 2 ? 1 : 0) },
    { t: 'vx_hydra',      wave: 1,      n: (zi, g) => (zi >= 1 && g >= 2 ? 1 : 0) },
    { t: 'vx_wyvern',     wave: 1,      n: (zi, g) => (zi >= 2 && g >= 3 ? 1 : 0) },
  ],
};
// v2.9: the Destiny 2 units added to the three older factions, mixed into their ordinary waves (game.js baseWaves). Keyed by the destination's own faction.
export const BASE_EXTRAS = {
  scrappers: [
    { t: 'fl_servitor', wave: 1, n: (zi, g) => (zi >= 1 && g >= 1 ? 1 : 0) },
    { t: 'fl_shank', wave: 0, n: (zi, g) => (zi >= 1 ? 3 : g >= 2 ? 2 : 0) },
    { t: 'fl_shank', wave: 1, n: (zi, g) => (zi >= 1 && g >= 1 ? 3 + (g >= 4 ? 1 : 0) : 0) },
  ],
  hollow: [
    { t: 'hv_shrieker', wave: 0, n: (zi, g) => (zi >= 1 ? 1 + (g >= 4 ? 1 : 0) : 0) },
    { t: 'hv_wizard', wave: 1, n: (zi, g) => (zi >= 1 && g >= 1 ? 1 : 0) },
  ],
  legion: [
    // U18: Incendiors and Phalanxes are ordinary red-bar units (grunt class), common but fewer than Legionaries (Bryce, 2026-11-05)
    { t: 'lg_incendior', wave: 0, n: (zi, g) => (zi >= 1 || g >= 1 ? 1 : 0) },
    { t: 'lg_incendior', wave: 1, n: (zi, g) => 1 + (zi >= 1 && g >= 3 ? 1 : 0) },
    { t: 'lg_gladiator', wave: 1, n: (zi, g) => (zi >= 1 && g >= 2 ? 1 : 0) },
    { t: 'lg_psion', wave: 0, n: (zi, g) => (zi >= 1 ? 1 + (g >= 3 ? 1 : 0) : 0) },
    { t: 'lg_phalanx', wave: 0, n: (zi, g) => (zi >= 1 || g >= 1 ? 1 : 0) },
    { t: 'lg_phalanx', wave: 1, n: (zi, g) => 1 + (zi >= 1 && g >= 3 ? 1 : 0) },
  ],
};
/** Each destination's own enemy faction. */
export const LOC_FACTION = { earth: 'scrappers', moon: 'hollow', mars: 'legion', titan: 'hollow', tangled: 'scorn', io: 'legion', dc: 'hollow', leviathan: 'legion' };
/** Extra unit ids for a wave of an ordinary destination wave (`waveIdx` 0 or 1+). */
export function baseExtras(locId, waveIdx, zi, g, more = 1) {
  const out = [];
  for (const r of BASE_EXTRAS[LOC_FACTION[locId]] || []) {
    if (r.wave !== (waveIdx === 0 ? 0 : 1)) continue;
    for (let i = 0, n = Math.round(r.n(zi, g) * more); i < n; i++) out.push(r.t);
  }
  return out;
}

/** Spawn list for one wave of a new faction: array of unit ids, scaled by `more` (fireteam count multiplier). */
/** U18: a Ravager pack is one to four, a little bigger deeper in and at higher power. */
export function ravagerPack(zi, g, r = Math.random()) { return Math.min(4, 1 + Math.floor(r * 2) + Math.floor((zi + g) / 4)); }
export function composeWave(faction, waveIdx, zi, g, more = 1) {
  const out = [];
  for (const r of ROSTER[faction] || []) {
    if (r.wave !== 'both' && r.wave !== (waveIdx === 0 ? 0 : 1)) continue;
    const n = Math.round(r.n(zi, g) * more);
    for (let i = 0; i < n; i++) out.push(r.t);
  }
  return out;
}

// ---- how a mission mixes factions ----
// A zone has a faction for its opening group and one for its reinforcements: a mission can open on its own
// destination's faction and then be breached. `null` means the destination's own faction. A plan applies to the
// zones listed by index; the boss zone is always the last one.
//   io1 Sacred Ground:  Legion hold the Oasis; the Taken breach into Giant's Scar behind them; the Rupture is Taken all through.
//   Tangled Shore:      U17d: the Scorn throughout (they replaced the Fallen there, Bryce 2026-11-02); the Barons keep their boss models.
export const MISSION_FACTIONS = {
  io1: [[null, null], [null, 'taken'], 'boss:taken'],
  ts1: [['scorn', 'scorn'], 'boss:scorn'],
  ts2: [['scorn', 'scorn'], 'boss:scorn'],
  ts3: [['scorn', 'scorn'], 'boss:scorn'],
  // U15: the Dreaming City is Taken throughout; the Leviathan is Loyalist Cabal, and the Taken stalk the Royal Pools (zone 2)
  dc1: [['taken', 'taken'], 'boss:taken'],
  dc2: [['taken', 'taken'], 'boss:taken'],
  dc3: [['taken', 'taken'], 'boss:taken'],
  // v2.9: the Pyramidion is Vex all the way down; its Mind keeps the last chamber
  io3: [['vex', 'vex'], ['vex', 'vex'], [null, 'vex'], 'boss:vex'],
  lev1: [[null, null], [null, null], ['taken', 'taken'], [null, null], [null, null]],
};
// Missions that only brush the second faction: a lone reinforcement wave in the deepest zone before the boss.
export const MISSION_TASTE = { io2: 'taken' };
// Wave activities (Horde/Endless) bring the destination's second faction every third wave.
export const ACTIVITY_SECOND = { io: 'vex' };
// U17d: destinations whose own enemies are one of the new factions: every activity wave (arena adds included) is that faction.
export const ACTIVITY_OWN = { tangled: 'scorn', dc: 'taken' }; // U40: the Dreaming City is Taken in every activity wave, as in the campaign (its Hive carried Taken names)

/**
 * Faction plan for a zone: { open, reinf } (faction ids; null = the destination's own).
 * `zoneCount` is the number of zones including the boss. Missions with no plan use the destination's faction throughout.
 */
export function zonePlan(missionId, zi, zoneCount, isBoss) {
  const plan = MISSION_FACTIONS[missionId];
  if (plan) {
    const e = isBoss ? plan[plan.length - 1] : plan[Math.min(zi, plan.length - 2)];
    if (typeof e === 'string') { const f = e.split(':')[1]; return { open: f, reinf: f }; }
    return { open: e[0], reinf: e[1] };
  }
  const taste = MISSION_TASTE[missionId];
  if (taste && !isBoss && zi === zoneCount - 2 && zi > 0) return { open: null, reinf: taste };
  return { open: null, reinf: null };
}

/** Wave faction for activity wave n (1-based): every third wave is the second faction, or every wave on a new-faction destination (ACTIVITY_OWN). */
export function activityFaction(locId, n) {
  if (ACTIVITY_OWN[locId]) return ACTIVITY_OWN[locId];
  const f = ACTIVITY_SECOND[locId];
  return f && n % 3 === 0 ? f : null;
}

// ---- U40: one wave budget for every faction ----
/** The base (Fallen, Hive, Cabal) activity wave n as [opening group, reinforcements] of base type ids. `more` scales every count. */
export function baseActivityWave(n, more = 1) {
  const T = (type, c) => Array.from({ length: Math.round(c * more) }, () => type), k = Math.min(n, 20);
  const first = [...T('grunt', 3 + Math.floor(k / 3)), ...T('rusher', 1 + Math.floor(k / 4))];
  const second = [...T('grunt', 2 + Math.floor(k / 4)), ...T('rusher', 1 + Math.floor(k / 5))];
  if (n >= 3) first.push(...T('captain', 1 + Math.floor(k / 9)));
  if (n >= 4) second.push(...T('captain', 1));
  if (n >= 6) second.push(...T('heavy', 1 + Math.floor(k / 14)));
  return [first, second];
}
const unitHp = (id) => (ENEMY_TYPES[id]?.hp || 0) + (ENEMY_TYPES[id]?.shield || 0);
/** Captain- and heavy-class units, and anything as tough (Vex Minotaurs and Wyverns are rusher class). */
const ELITE_HP = 300;
const isElite = (id) => ['captain', 'heavy'].includes(UNITS[id]?.base || id) || unitHp(id) >= ELITE_HP;
const sumHp = (list) => list.reduce((a, id) => a + unitHp(id), 0);
/** `n` picks spread evenly across `list` (repeating it when `n` is longer), so a trimmed or topped-up wave keeps its mix. */
const spread = (list, n) => (list.length ? Array.from({ length: n }, (_, i) => list[n <= list.length ? Math.floor((i * list.length) / n) : i % list.length]) : []);
/**
 * Cuts or fills a faction's roster to exactly as many units as the base wave half `base`, with no more captain- and heavy-class ones
 * than it has. Each elite slot takes the roster elite nearest the health still to be matched (least used first on a tie), and
 * stays a basic unit when even the lightest elite is far too tough. Basic units keep the roster's mix.
 */
export function fitWave(list, base, elitePool = list) {
  const big = [...new Set(elitePool.filter(isElite))], small = list.filter((id) => !isElite(id));
  const wanted = base.filter(isElite), picked = [], used = new Map();
  let left = sumHp(wanted);
  for (let i = 0; i < wanted.length; i++) {
    const target = left / (wanted.length - i);
    const fit = big.filter((id) => unitHp(id) <= target * 1.35);
    if (!fit.length) continue;
    const score = (id) => Math.abs(unitHp(id) - target) / target + 0.2 * (used.get(id) || 0);
    const id = fit.sort((a, b) => score(a) - score(b))[0];
    picked.push(id); used.set(id, (used.get(id) || 0) + 1); left -= unitHp(id);
  }
  return [...spread(small, base.length - picked.length), ...picked];
}
/**
 * A new faction's activity wave n, held to the base wave's budget: the same number of units in each half, no more captains and
 * heavies, and close to its health. Which units come still follows the roster at power band g, but how many no longer grows with Light.
 */
export function activityRoster(faction, n, g, more = 1) {
  const halves = [0, 1].map((wi) => composeWave(faction, wi, 1, Math.max(2, g), 1)); // band 2 and up: every rank of the roster is available
  return baseActivityWave(n, more).map((base, wi) => fitWave(halves[wi], base, halves.flat())); // elites may come from either half: some rosters hold their captains back
}

// ---- skill numbers ----
export const SKILL = {
  blinkTell: 0.35,        // seconds of shimmer before a blink lands
  blinkHitCd: 3.5,        // a hit can trigger a dodge-blink at most this often
  allyShieldHp: 1,        // protected allies take this fraction of nothing while the Goblin lives (see dealDamage)
  summonTell: 0.8,
  reviveWindow: 8,        // a Scorn corpse that has not been burned comes back within this many seconds
  reviveMaxPerZone: 6,    // revivals per zone, so a zone always ends
  reviveBurn: ['burn'],   // a burning corpse is burned beyond recognition and does not revive
  orb: { speed: 9, gravity: 6, fuse: 1.6, radius: 3.4, dmg: 22, color: 0xdfe8ff },
  // U17d sniper (Vex Hobgoblin, Taken Vandal, Taken Hobgoblin): an aim line tracks the target for `charge` seconds (the unit's own number),
  // stops following for the last `lock` seconds so a sidestep dodges it, then fires along the line; it hits a Guardian whose chest is within `hitR`
  snipe: { lock: 0.4, track: 5, hitR: 0.9, width: 0.035 },
  totemTick: 0.4,
  // U18 Ravager lantern slam: the slam lands `ahead` metres in front of the unit; its fire pool burns every `tick` seconds
  lampSlam: { ahead: 1.4, tick: 0.25 },
};

/** Ravager lantern slam: the swing's phase with `left` seconds of spin to go out of `spin` ('spin' while the lantern whirls, 'slam' as it lands). */
export function slamPhase(left) { return left > 0 ? 'spin' : 'slam'; }
/** Fire pool: the damage one burn tick deals a Guardian at (x, z), from a pool at `at` with `pool` numbers (0 outside it). */
export function poolTickDmg(pool, at, x, z) { return Math.hypot(x - at.x, z - at.z) <= pool.radius ? pool.dps * SKILL.lampSlam.tick : 0; }

/** Sniper: the phase of a charge with `left` seconds to go (`track` follows the target, `lock` holds still, `fire` shoots). */
export function snipePhase(left) { return left <= 0 ? 'fire' : left <= SKILL.snipe.lock ? 'lock' : 'track'; }
/** Sniper: does a shot along the locked line hit a Guardian whose chest is at `chest`? (the line ends at the locked point) */
export function snipeHits(lock, chest) { return Math.hypot(lock.x - chest.x, lock.y - chest.y, lock.z - chest.z) <= SKILL.snipe.hitR; }

/** Blink destination distance and tell are chosen by the unit; this clamps a requested range to its definition. */
export function blinkRange(def, r = Math.random()) {
  const [a, b] = def.blink.range;
  return a + (b - a) * r;
}

/** Whether a corpse may revive: a Scorn unit with the skill, under the zone cap, not burned, not already revived. */
export function mayRevive({ hasSkill, zoneRevives, burned, alreadyRevived }) {
  return !!hasSkill && !burned && !alreadyRevived && zoneRevives < SKILL.reviveMaxPerZone;
}

/** Damage multiplier through a guard shield. (lx, ly, lz) is the hit point in the unit's own space (x right, y up from the feet, z forward, before its scale);
 *  only a hit inside the shield's box `def.frontGuard.box` is reduced, so the rest of the body takes full damage. */
const inBox = (b, lx, ly, lz) => Math.abs(lx - b.x) <= b.w / 2 && Math.abs(ly - b.y) <= b.h / 2 && Math.abs(lz - b.z) <= b.d / 2;
export function guardMult(def, lx, ly, lz, raw = false) {
  const g = def.frontGuard;
  if (raw || !g) return 1;
  return inBox(g.box, lx, ly, lz) ? g.mult : 1;
}
/** Does a hit at unit-space (lx, ly, lz) land on the guard's breakable core (Cabal Phalanx)? */
export function guardCoreHit(def, lx, ly, lz) {
  const b = def.frontGuard?.core;
  return !!b && inBox(b, lx, ly, lz);
}

/** Does a Hydra's rotating shield stop a shot? `angle` is the shield's centre bearing (radians, world) and `bearing` the direction of the shooter from the unit. */
export function spinBlocks(def, angle, bearing) {
  const g = def.spinGuard;
  if (!g) return false;
  const d = wrapAngle(bearing - angle);
  return Math.abs(d) < g.arc / 2;
}
