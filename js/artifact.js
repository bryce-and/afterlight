// U35 Seasonal Artifacts: three swappable artifacts, each a 5x5 grid of mods (D2 style). Pure data and logic (no Three.js) so tools/tests.js can run it.
// Every mod is a list of small effects (`fx`). The runtime that applies them lives in js/artifact-fx.js; this file only says what they are.
// Column gates, 12 picks, 2 in column 5. Artifacts give no Light and do nothing in PvP.
//
// Effect kinds (k):
//   loader {t,v}    reload speed +v for weapon types t           reserve {t,v}  reserve ammo +v        target {t,v}  tighter aimed spread +v
//   dmg    {t,v,c,w,s}  weapon damage +v. t: weapon types (omit = all). c: condition (shield, boss, weak, jolt, burn, crit, nearby, solo, combo, mono, lowmag).
//                         w: the weapon's element, s: the equipped Super's element
//   hit    {t,w,s,d,every,crit}  a weapon hit applies debuff d (every nth hit, or only precision hits)
//   kill   {t,w,s,slot,give,src,a,...} on a kill: a = heal, orb, thread, burst, buff, ammo, stack, combo (gap = seconds between procs)
//   gren   {el,d}   grenade hits apply debuff d       melee {el,d}  melee hits apply debuff d
//   orbpick {...}   what picking up an Orb of Power also does   blast {t,v}  explosion radius +v
//   foe    {fac,v}  +v damage to a faction's enemies
// Weapon types use archetype ids (data.js ARCHETYPES). Bows are `bow` plus Leviathan's Breath's own `leviathan` family (U37).

export const GATES = [0, 1, 4, 7, 10]; // picks needed before column 1..5 opens
export const MAX_PICKS = 12;
export const COL5_MAX = 2;
export const ARTIFACT_IDS = ['eye', 'staff', 'censer'];

const HC = ['hand'], SMG = ['smg'], AR = ['auto'], SCOUT = ['scout'], FUS = ['fusion'], PULSE = ['pulse'], SNI = ['sniper'], MG = ['mg'], ROCK = ['rocket'], GL = ['glauncher'], SIDE = ['sidearm'], BOW = ['bow', 'leviathan'];
const PRIMARY_TYPES = ['auto', 'hand', 'pulse', 'scout', 'smg', 'sidearm', 'bow'];
const loader = (name, t, v = 0.15) => ({ name, desc: `${pct(v)} faster reload for ${typeNames(t)}.`, fx: [{ k: 'loader', t, v }] });
const targeting = (name, t, v = 0.15) => ({ name, desc: `${typeNames(t)}: ${pct(v)} tighter aimed spread and faster aim-in.`, fx: [{ k: 'target', t, v }] });
const reserves = (name, t, v = 0.25) => ({ name, desc: `+${pct(v)} reserve ammo for ${typeNames(t)}.`, fx: [{ k: 'reserve', t, v }] });
function pct(x) { return `${Math.round(x * 100)}%`; }
const TYPE_NAME = { auto: 'Auto Rifles', hand: 'Hand Cannons', smg: 'Submachine Guns', scout: 'Scout Rifles', pulse: 'Pulse Rifles', fusion: 'Fusion Rifles', sniper: 'Sniper Rifles', mg: 'Machine Guns', rocket: 'Rocket Launchers', glauncher: 'Grenade Launchers', sidearm: 'Sidearms', bow: 'Combat Bows' };
function typeNames(t) { return t.filter((x) => x !== 'leviathan').map((x) => TYPE_NAME[x] || x).join(', ').replace(/, ([^,]*)$/, ' and $1'); }

/** The three artifacts. Each mod: id (the key), name, col (1-5, set below), desc, fx. */
const RAW = {
  eye: {
    name: "Gate Lord's Eye", season: 'Season of the Undying', blurb: 'Arc and Void. Hand Cannons, SMGs, Auto Rifles, Scouts, Fusion Rifles.', element: 'void',
    mods: [
      // column 1: loaders (D2's column 1 was Glimmer farming)
      ['e_ld_hc', loader('Hand Cannon Loader', HC)], ['e_ld_smg', loader('Submachine Gun Loader', SMG)], ['e_ld_ar', loader('Auto Rifle Loader', AR)],
      ['e_ld_scout', loader('Bow Loader', BOW)], ['e_ld_fus', loader('Fusion Rifle Loader', FUS)],
      // column 2: weakening and shield-breaking
      ['e_pierce_ar', { name: 'Shield-Piercing Rounds', desc: 'Auto Rifles and SMGs deal 30% more damage to shields.', fx: [{ k: 'dmg', t: [...AR, ...SMG], v: 0.3, c: 'shield' }] }],
      ['e_pierce_hc', { name: 'Shield-Piercing Hand Cannon', desc: 'Hand Cannons deal 30% more damage to shields.', fx: [{ k: 'dmg', t: HC, v: 0.3, c: 'shield' }] }],
      ['e_disrupt', { name: 'Disrupting Rounds', desc: 'Every 10th Auto Rifle or SMG hit weakens the target.', fx: [{ k: 'hit', t: [...AR, ...SMG], d: 'weaken', every: 10 }] }],
      ['e_arrow', { name: 'Disrupting Arrowheads', desc: 'Combat Bow precision hits weaken the target.', fx: [{ k: 'hit', t: BOW, d: 'weaken', crit: true }] }],
      ['e_conc_hc', { name: 'Concussive Hand Cannon', desc: 'Hand Cannon precision hits concuss the target: it staggers for a moment (bosses only flinch).', fx: [{ k: 'hit', t: HC, d: 'concuss', crit: true }] }],
      // column 3: enhanced loaders
      ['e_ld2_hc', { ...loader('Enhanced Hand Cannon Loader', HC, 0.25), fx: [{ k: 'loader', t: HC, v: 0.25 }, { k: 'target', t: HC, v: 0.1 }] }],
      ['e_ld2_smg', { ...loader('Enhanced SMG Loader', SMG, 0.25), fx: [{ k: 'loader', t: SMG, v: 0.25 }, { k: 'target', t: SMG, v: 0.1 }] }],
      ['e_ld2_ar', { ...loader('Enhanced Auto Rifle Loader', AR, 0.25), fx: [{ k: 'loader', t: AR, v: 0.25 }, { k: 'target', t: AR, v: 0.1 }] }],
      ['e_ld2_scout', { ...loader('Enhanced Bow Loader', BOW, 0.25), fx: [{ k: 'loader', t: BOW, v: 0.25 }, { k: 'target', t: BOW, v: 0.1 }] }],
      ['e_ld2_fus', { ...loader('Enhanced Fusion Rifle Loader', FUS, 0.25), fx: [{ k: 'loader', t: FUS, v: 0.25 }, { k: 'target', t: FUS, v: 0.1 }] }],
      // column 4
      ['e_breach', { name: 'Breach Refractor', desc: 'Void weapon kills burst for 45 Void damage and weaken enemies nearby (once per 4s).', fx: [{ k: 'kill', w: 'void', a: 'burst', el: 'void', dmg: 45, r: 5, d: 'weaken', gap: 4 }] }],
      ['e_ballistic', { name: 'Ballistic Combo', desc: 'A Primary weapon kill gives +20% damage to your Special and Heavy weapons for 5s.', fx: [{ k: 'kill', slot: 0, a: 'combo', v: 0.2, tm: 5 }, { k: 'dmg', v: 0.2, c: 'combo', slots: [1, 2] }] }],
      ['e_disrupt_g', { name: 'Disrupting Grenades', desc: 'Void grenade hits weaken enemies.', fx: [{ k: 'gren', el: 'void', d: 'weaken' }] }],
      ['e_spike', { name: 'Disruptor Spike', desc: 'Every 6th Arc weapon hit jolts the target.', fx: [{ k: 'hit', w: 'arc', d: 'jolt', every: 6 }] }],
      ['e_conc_melee', { name: 'Concussive Melee', desc: 'Arc melee hits concuss the target.', fx: [{ k: 'melee', el: 'arc', d: 'concuss' }] }],
      // column 5
      ['e_finisher', { name: 'Heavy Finisher', desc: 'Melee kills refill a full brick of Heavy ammo and a full brick of Special ammo, and give 30% grenade energy.', fx: [{ k: 'kill', src: 'melee', a: 'ammo', slot: 2, frac: 1 }, { k: 'kill', src: 'melee', a: 'ammo', slot: 1, frac: 1 }, { k: 'kill', src: 'melee', a: 'grenade', v: 0.3 }] }],
      ['e_oppress', { name: 'Oppressive Darkness', desc: 'Weapons deal 50% more damage to weakened enemies. Void kills detonate for 90 Void damage in 8m and weaken everything hit (once per 1.5s).', fx: [{ k: 'dmg', v: 0.5, c: 'weak' }, { k: 'kill', w: 'void', a: 'burst', el: 'void', dmg: 90, r: 8, d: 'weaken', gap: 1.5 }] }],
      ['e_battery', { name: 'Arc Battery', desc: 'Arc weapons deal 40% more damage to jolted enemies, and every 4th hit jolts. Arc kills discharge 70 Arc damage in 7m and jolt (once per 2s).', fx: [{ k: 'dmg', w: 'arc', v: 0.4, c: 'jolt' }, { k: 'hit', w: 'arc', d: 'jolt', every: 4 }, { k: 'kill', w: 'arc', a: 'burst', el: 'arc', dmg: 70, r: 7, d: 'jolt', gap: 2 }] }],
      ['e_coil', { name: 'Thunder Coil', desc: 'Arc weapon kills: +35% weapon damage, +25% move speed and 30% faster reload for 8s.', fx: [{ k: 'kill', w: 'arc', a: 'buff', v: 0.35, move: 0.25, rl: 0.3, tm: 8 }] }],
      ['e_depths', { name: 'From the Depths', desc: 'Void weapon kills restore 25% health, give 15% grenade energy and create an Orb of Power (once per 5s).', fx: [{ k: 'kill', w: 'void', a: 'heal', v: 0.25 }, { k: 'kill', w: 'void', a: 'grenade', v: 0.15 }, { k: 'kill', w: 'void', a: 'orb', gap: 5 }] }],
    ],
  },
  staff: {
    name: "Acolyte's Staff", season: 'Season of the Witch', blurb: 'Strand and elemental Orbs. Pulse Rifles, Scouts, Snipers, Auto Rifles, Machine Guns.', element: 'strand',
    mods: [
      ['s_tg_pulse', targeting('Pulse Rifle Targeting', PULSE)], ['s_tg_scout', targeting('Bow Targeting', BOW)], ['s_res_sni', reserves('Sniper Rifle Reserves', SNI)],
      ['s_tg_ar', targeting('Auto Rifle Targeting', AR)], ['s_tg_mg', targeting('Machine Gun Targeting', MG)],
      ['s_sip_arc', { name: 'Arc/Strand Siphon', desc: 'Arc weapon kills while a Strand Super is equipped spawn a Threadling and arc 30 damage to enemies nearby.', fx: [{ k: 'kill', w: 'arc', s: 'strand', a: 'thread', n: 1, gap: 1.5 }, { k: 'kill', w: 'arc', s: 'strand', a: 'burst', el: 'arc', dmg: 30, r: 5, gap: 1.5 }] }],
      ['s_sip_sol', { name: 'Solar/Strand Siphon', desc: 'Solar weapon kills while a Strand Super is equipped spawn a Threadling and scorch enemies nearby.', fx: [{ k: 'kill', w: 'solar', s: 'strand', a: 'thread', n: 1, gap: 1.5 }, { k: 'kill', w: 'solar', s: 'strand', a: 'burst', el: 'solar', dmg: 0, r: 5, d: 'burn', gap: 1.5 }] }],
      ['s_sip_void', { name: 'Void/Strand Siphon', desc: 'Void weapon kills while a Strand Super is equipped spawn a Threadling and weaken enemies nearby.', fx: [{ k: 'kill', w: 'void', s: 'strand', a: 'thread', n: 1, gap: 1.5 }, { k: 'kill', w: 'void', s: 'strand', a: 'burst', el: 'void', dmg: 0, r: 5, d: 'weaken', gap: 1.5 }] }],
      ['s_discount', { name: "Diviner's Discount", desc: 'Picking up an Orb of Power gives 8% grenade, melee and class ability energy.', fx: [{ k: 'orbpick', cd: 0.08 }] }],
      ['s_origin', { name: 'Origin Specialization', desc: 'Scout, Pulse, Sniper and Auto Rifles and Combat Bows deal 8% more damage.', fx: [{ k: 'dmg', t: ['scout', 'pulse', 'sniper', 'auto', ...BOW], v: 0.08 }] }],
      ['s_thanatotic', { name: 'Thanatotic Tangles', desc: 'Weapon kills spawn a Threadling (once per 4s).', fx: [{ k: 'kill', a: 'thread', n: 1, gap: 4 }] }],
      ['s_orb_void', { name: 'Void Elemental Orbs', desc: 'Void weapon kills create an Orb of Power (once per 10s).', fx: [{ k: 'kill', w: 'void', a: 'orb', gap: 10 }] }],
      ['s_orb_arc', { name: 'Arc Elemental Orbs', desc: 'Arc weapon kills create an Orb of Power (once per 10s).', fx: [{ k: 'kill', w: 'arc', a: 'orb', gap: 10 }] }],
      ['s_orb_sol', { name: 'Solar Elemental Orbs', desc: 'Solar weapon kills create an Orb of Power (once per 10s).', fx: [{ k: 'kill', w: 'solar', a: 'orb', gap: 10 }] }],
      ['s_origin2', { name: 'Origin Specialization II', desc: 'Scout, Pulse, Sniper and Auto Rifles and Combat Bows deal 12% more damage.', fx: [{ k: 'dmg', t: ['scout', 'pulse', 'sniper', 'auto', ...BOW], v: 0.12 }] }],
      ['s_fury', { name: 'Elemental Fury', desc: 'Arc, Solar, Void, Stasis and Strand weapons deal 15% more damage to bosses.', fx: [{ k: 'dmg', v: 0.15, c: 'boss', elem: true }] }],
      ['s_communal', { name: 'Communal Pickups', desc: 'Picking up an Orb of Power also refills 15% of your Special and Heavy reserves.', fx: [{ k: 'orbpick', ammo: 0.15 }] }],
      ['s_refresh', { name: 'Refreshing Pickups', desc: 'Picking up an Orb of Power restores 20% health and recharges your shield.', fx: [{ k: 'orbpick', heal: 0.2, shield: true }] }],
      ['s_semi', { name: 'Semi-Auto Striker', desc: 'Semi-automatic Primaries and Combat Bows deal 10% more damage, 20% against bosses.', fx: [{ k: 'dmg', t: ['hand', 'scout', 'sidearm', 'pulse', 'bow'], v: 0.1 }, { k: 'dmg', t: ['hand', 'scout', 'sidearm', 'pulse', 'bow'], v: 0.1, c: 'boss' }] }],
      ['s_mg_res', reserves('Machine Gun Reserves', MG, 0.3)],
      ['s_mono', { name: 'Monochromatic Maestro', desc: 'While all three weapons share the element of your Super: +45% damage.', fx: [{ k: 'dmg', v: 0.45, c: 'mono' }] }],
      ['s_ranger', { name: 'Rapid-Fire Ranger', desc: 'Scout, Pulse and Sniper Rifles and Combat Bows: +25% damage, 35% faster reload and 20% tighter aimed spread.', fx: [{ k: 'dmg', t: ['scout', 'pulse', 'sniper', ...BOW], v: 0.25 }, { k: 'loader', t: ['scout', 'pulse', 'sniper', ...BOW], v: 0.35 }, { k: 'target', t: ['scout', 'pulse', 'sniper', ...BOW], v: 0.2 }] }],
      ['s_embrace', { name: 'Elemental Embrace', desc: 'Elemental weapon kills restore 20% health, give 15% grenade energy and refill part of a Special brick (once per 3s).', fx: [{ k: 'kill', a: 'heal', v: 0.2, elem: true }, { k: 'kill', a: 'grenade', v: 0.15, elem: true }, { k: 'kill', a: 'ammo', give: 1, frac: 0.5, elem: true, gap: 3 }] }],
      ['s_munitions', { name: 'Elemental Munitions', desc: '+50% Special and Heavy reserves. Elemental kills refill half a Special brick (once per 3s) and a Heavy brick (once per 6s).', fx: [{ k: 'reserve', slots: [1, 2], v: 0.5 }, { k: 'kill', a: 'ammo', give: 1, frac: 0.5, elem: true, gap: 3 }, { k: 'kill', a: 'ammo', give: 2, frac: 1, elem: true, gap: 6 }] }],
      ['s_frenzy', { name: 'Frenzied Stacks', desc: 'Kills stack +8% weapon damage (up to 8 stacks, 64%) for 8s.', fx: [{ k: 'kill', a: 'stack', v: 0.08, max: 8, tm: 8 }] }],
    ],
  },
  censer: {
    name: 'Queensfoil Censer', season: 'Season of the Wish', blurb: 'Solar, Stasis and Strand. Rocket and Grenade Launchers.', element: 'solar',
    mods: [
      ['c_tg_rocket', targeting('Rocket Launcher Targeting', ROCK)], ['c_tg_gl', targeting('Grenade Launcher Targeting', GL)], ['c_tg_side', targeting('Combat Bow Targeting', BOW)],
      ['c_tg_hc', targeting('Hand Cannon Targeting', HC)], ['c_tg_scout', targeting('Scout Rifle Targeting ', SCOUT)],
      ['c_fff', { name: 'Flame, Fibre, and Freeze', desc: 'Every 6th hit from a Solar weapon scorches, Strand severs, Stasis slows.', fx: [{ k: 'hit', w: 'solar', d: 'burn', every: 6 }, { k: 'hit', w: 'strand', d: 'sever', every: 6 }, { k: 'hit', w: 'stasis', d: 'slow', every: 6 }] }],
      ['c_kindling', { name: 'Kindling Trigger', desc: 'Solar weapon kills: 30% faster reload for 6s.', fx: [{ k: 'kill', w: 'solar', a: 'buff', rl: 0.3, tm: 6 }] }],
      ['c_blast', { name: 'Blast Radius', desc: 'Rocket and Grenade Launcher explosions are 15% wider.', fx: [{ k: 'blast', t: [...ROCK, ...GL], v: 0.15 }] }],
      ['c_whence', { name: 'From Whence You Came', desc: 'Weapons deal 15% more damage to Taken and Scorn.', fx: [{ k: 'foe', fac: ['taken', 'scorn'], v: 0.15 }] }],
      ['c_origin', { name: 'Origin Specialization', desc: 'Rocket and Grenade Launchers deal 8% more damage.', fx: [{ k: 'dmg', t: [...ROCK, ...GL], v: 0.08 }] }],
      ['c_flint', { name: 'Flint Striker', desc: 'Solar weapon kills burst for 40 Solar damage (once per 3s).', fx: [{ k: 'kill', w: 'solar', a: 'burst', el: 'solar', dmg: 40, r: 4.5, gap: 3 }] }],
      ['c_torch', { name: 'Torch', desc: 'Rocket and Grenade Launcher hits scorch the target.', fx: [{ k: 'hit', t: [...ROCK, ...GL], d: 'burn' }] }],
      ['c_heart', { name: 'Heart of the Flame', desc: 'With a Solar Super equipped, Solar weapons deal 15% more damage and kills restore 5% health.', fx: [{ k: 'dmg', w: 'solar', s: 'solar', v: 0.15 }, { k: 'kill', w: 'solar', s: 'solar', a: 'heal', v: 0.05 }] }],
      ['c_wished', { name: 'Wished Into Being', desc: 'Heavy weapon kills create an Orb of Power (once per 15s).', fx: [{ k: 'kill', slot: 2, a: 'orb', gap: 15 }] }],
      ['c_origin2', { name: 'Origin Specialization II', desc: 'Rocket and Grenade Launchers deal 12% more damage.', fx: [{ k: 'dmg', t: [...ROCK, ...GL], v: 0.12 }] }],
      ['c_unravel', { name: 'Unravelling Orbs', desc: 'Picking up an Orb of Power unravels enemies within 8m.', fx: [{ k: 'orbpick', d: 'unravel', r: 8 }] }],
      ['c_pillar', { name: 'Pillar of Ice', desc: 'Stasis weapon kills burst and slow enemies nearby (once per 5s).', fx: [{ k: 'kill', w: 'stasis', a: 'burst', el: 'stasis', dmg: 25, r: 5, d: 'slow', gap: 5 }] }],
      ['c_revital', { name: 'Revitalizing Blast', desc: 'Rocket and Grenade Launchers deal 15% more damage to bosses.', fx: [{ k: 'dmg', t: [...ROCK, ...GL], v: 0.15, c: 'boss' }] }],
      ['c_dragon', { name: "Dragon's Bite", desc: 'Rocket and Grenade Launcher kills burst for 60 Solar damage.', fx: [{ k: 'kill', t: [...ROCK, ...GL], a: 'burst', el: 'solar', dmg: 60, r: 5, d: 'burn', gap: 2 }] }],
      ['c_rkt_res', { ...reserves('Rocket Reserves', [...ROCK, ...GL], 0.3) }],
      ['c_horde', { name: 'Horde Shuttle', desc: 'With 3 or more enemies within 8m: +40% weapon damage.', fx: [{ k: 'dmg', v: 0.4, c: 'nearby' }] }],
      ['c_storm', { name: 'Hail the Storm', desc: 'Rocket and Grenade Launcher kills call an Arc storm: 150 damage in 9m, and jolt (once per 2s).', fx: [{ k: 'kill', t: [...ROCK, ...GL], a: 'burst', el: 'arc', dmg: 150, r: 9, d: 'jolt', gap: 2 }] }],
      ['c_rays', { name: 'Rays of Precision', desc: 'Precision hits from Hand Cannons, Scouts, Pulse Rifles, Snipers and Combat Bows deal 45% more damage.', fx: [{ k: 'dmg', t: ['hand', 'scout', 'pulse', 'sniper', ...BOW], v: 0.45, c: 'crit' }] }],
      ['c_solo', { name: 'Solo Operative', desc: 'With no fireteam members, +50% weapon damage and 25% less damage taken.', fx: [{ k: 'dmg', v: 0.5, c: 'solo' }, { k: 'resist', v: 0.25, c: 'solo' }] }],
      ['c_argent', { name: 'Argent Ordinance', desc: 'Heavy weapons deal 30% more damage. Heavy kills refill a full brick of Heavy ammo (once per 2s) and create an Orb of Power (once per 8s).', fx: [{ k: 'dmg', slots: [2], v: 0.3 }, { k: 'kill', slot: 2, a: 'ammo', frac: 1, gap: 2 }, { k: 'kill', slot: 2, a: 'orb', gap: 8 }] }],
    ],
  },
};

/** ARTIFACTS[id] = { id, name, season, blurb, element, mods: { id: { id, name, desc, fx, col, row, art } }, order: [ids by column then row] } */
export const ARTIFACTS = {};
for (const aid of ARTIFACT_IDS) {
  const raw = RAW[aid], mods = {}, order = [];
  raw.mods.forEach(([id, def], i) => {
    mods[id] = { ...def, id, art: aid, col: Math.floor(i / 5) + 1, row: i % 5 };
    order.push(id);
  });
  if (order.length !== 25) throw new Error(`artifact ${aid} must have 25 mods, has ${order.length}`);
  ARTIFACTS[aid] = { id: aid, name: raw.name, season: raw.season, blurb: raw.blurb, element: raw.element, mods, order };
}
export const MOD_BY_ID = Object.assign({}, ...ARTIFACT_IDS.map((a) => ARTIFACTS[a].mods));
export const PRIMARIES = PRIMARY_TYPES;

// ---------- picks ----------
/** The save slice for one Guardian. */
export const newArtifactState = () => ({ active: null, picks: Object.fromEntries(ARTIFACT_IDS.map((a) => [a, []])) });
/** Picks for one artifact, in the order they were made (invalid ids are dropped). */
export function picksOf(st, aid) {
  const A = ARTIFACTS[aid];
  const list = st?.picks?.[aid];
  return A && Array.isArray(list) ? list.filter((id, i) => A.mods[id] && list.indexOf(id) === i) : [];
}
/** Is this set of picks legal? Sorted by column, the k-th pick (0 based) needs its column's gate <= k. Max 12, max 2 in column 5. */
export function picksValid(aid, ids) {
  const A = ARTIFACTS[aid];
  if (!A || ids.length > MAX_PICKS || new Set(ids).size !== ids.length) return false;
  if (ids.some((id) => !A.mods[id])) return false;
  const cols = ids.map((id) => A.mods[id].col).sort((a, b) => a - b);
  if (cols.filter((c) => c === 5).length > COL5_MAX) return false;
  return cols.every((c, k) => GATES[c - 1] <= k);
}
/** Highest column open with n picks. */
export const openColumns = (n) => GATES.filter((g) => n >= g).length;
/** Why `id` can't be picked right now, or null. */
export function pickError(aid, ids, id) {
  const A = ARTIFACTS[aid], m = A?.mods[id];
  if (!m) return 'Unknown mod.';
  if (ids.includes(id)) return 'Already picked.';
  if (ids.length >= MAX_PICKS) return `You can pick ${MAX_PICKS} mods.`;
  if (m.col === 5 && ids.filter((x) => A.mods[x].col === 5).length >= COL5_MAX) return `Only ${COL5_MAX} mods from column 5.`;
  if (ids.length < GATES[m.col - 1]) return `Column ${m.col} opens after ${GATES[m.col - 1]} picks.`;
  return picksValid(aid, [...ids, id]) ? null : 'That pick would break a column gate.';
}
/** Why `id` can't be removed (a later column would lose its gate), or null. */
export function unpickError(aid, ids, id) {
  if (!ids.includes(id)) return 'Not picked.';
  return picksValid(aid, ids.filter((x) => x !== id)) ? null : 'Remove picks from the later columns first.';
}
/** Pick or unpick in a save slice. Returns an error string or null. */
export function togglePick(st, aid, id) {
  const ids = picksOf(st, aid);
  const err = ids.includes(id) ? unpickError(aid, ids, id) : pickError(aid, ids, id);
  if (err) return err;
  st.picks[aid] = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
  return null;
}
export function resetPicks(st, aid) { st.picks[aid] = []; }
/** Make an artifact the active one. Returns an error string or null. */
export function setActive(st, aid) {
  if (aid != null && !ARTIFACTS[aid]) return 'Unknown artifact.';
  st.active = aid;
  return null;
}
/** The mod ids that are live: the active artifact's picks, or nothing (also nothing in PvP). */
export function activeMods(st, pvp = false) {
  if (pvp || !st?.active || !ARTIFACTS[st.active]) return [];
  const ids = picksOf(st, st.active);
  return picksValid(st.active, ids) ? ids : [];
}
/** Repairs a saved slice: unknown artifacts and ids dropped, invalid pick sets trimmed to what is legal. */
export function sanitizeArtifacts(st) {
  const out = newArtifactState();
  if (!st || typeof st !== 'object') return out;
  if (ARTIFACTS[st.active]) out.active = st.active;
  for (const aid of ARTIFACT_IDS) {
    const kept = [];
    for (const id of picksOf(st, aid)) if (!pickError(aid, kept, id)) kept.push(id);
    out.picks[aid] = kept;
  }
  return out;
}
/** Every effect of the live mods: [{ id, fx }]. */
export function liveEffects(st, pvp = false) {
  return activeMods(st, pvp).flatMap((id) => MOD_BY_ID[id].fx.map((fx) => ({ id, fx })));
}
