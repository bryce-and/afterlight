// U24 Roguelike Horde: the runtime side of boons. The rules and numbers live in boons.js; this file applies them to the live
// Guardian and enemies through hooks that player.js and game.js call (each hook is a no-op outside a Horde run).
import * as THREE from 'three';
import { G } from './state.js';
import { makeWeapon as makeItemWeapon, makeExotic } from './loot.js';
import { lightning, sparks } from './effects.js';
import { ELEMENTS, EXOTIC_WEAPONS, ARCHETYPES } from './data.js';
import { CRUCIBLE_WEAPONS, makeCrucibleWeapon } from './crucible-loot.js';
import { DUNGEON_WEAPONS, makeDungeonWeapon } from './dungeon-loot.js';
import {
  newBoonRun, resetBoonRun, boonTotals, damageMult, damageTakenMult, reloadTimeMult, magMult, shieldMult, speedMult, jumpMult, extraDrops, shotCount, MULTISHOT_EXTRA_DMG, reserveMult, abilityMult,
  chargeMult, specialDropMult, frostSlow, PULSES, pulseEvery, pulseDamage, cullable, BOON_CONST, BOONS, BOON_BY_ID, applyOption, rollOffer, addBoon,
} from './boons.js';
import { dealDamage, enemiesNear, explode } from './game.js';
import { fxHit, fxOutgoing, fxMove, fxKill, fxEvade, fxHurt, fxJump, fxCast, fxPickup, fxOrbOpened, fxTick } from './boon-fx.js';
import { plated } from './proc.js';

/** H35: the slots every Roguelike run starts with. The weapon in each slot is a random legendary (any archetype of that slot), whatever the player owns. */
export const HORDE_KIT = [{ slot: 'primary' }, { slot: 'special' }, { slot: 'heavy' }];

export const hordeRun = () => G.mission?.boonRun || null; // U31: /give can start a boon run in any mission (it ends with the mission)
let cache = { run: null, picks: -1, t: {} };
/** The summed boon effects for the running Horde, {} outside one. Cached until a pick changes the run. */
export function bt() {
  const run = hordeRun();
  if (!run) return NOEFFECT;
  if (cache.run !== run || cache.picks !== run.picks) cache = { run, picks: run.picks, t: boonTotals(run) };
  return cache.t;
}
const NOEFFECT = {};
const on = () => !!hordeRun();

/** Starts a fresh run inventory for this Horde and swaps in the kit (the save's own loadout is not touched). */
export function startBoonRun(M, P, power) {
  M.boonRun = newBoonRun();
  M.boonState = { momentum: [], rushUntil: 0, saves: 0, savesUsed: 0, lastWave: 0 };
  cache = { run: null, picks: -1, t: {} };
  for (const k of HORDE_KIT) {
    const item = makeItemWeapon(k.slot, power, 3);
    item.isNew = false;
    P.swapWeapon(P.weapons.findIndex((w) => w.item.slot === k.slot), item);
  }
  refreshBoons(P);
}
/** Run over (death or clear): the inventory is gone. */
export function endBoonRun(M) { if (M.boonRun) { resetBoonRun(M.boonRun); M.boonRun.devIn = false; } }

/** Combat Bows, and Leviathan's Breath (its own heavy bow family). */
const isBow = (arch) => arch === 'bow' || arch === 'leviathan';
/** The weapon pool a swap offer draws from: random legendaries (always including a bow, a Crucible one and a dungeon one), plus every exotic,
 * mission and dungeon rewards included: a swap lasts only for the run and grants nothing. */
export function weaponPool(power) {
  const pool = [];
  const legendary = (slot, it) => pool.push({ slot, name: it.name, exotic: false, bow: isBow(it.arch), item: it });
  for (const slot of ['primary', 'special', 'heavy']) {
    for (let i = 0; i < 2; i++) { // two random legendaries per slot, rolled now so the offer names real items
      try { legendary(slot, makeItemWeapon(slot, power, 3)); } catch { /* a slot with no named weapon is skipped */ }
    }
  }
  legendary('primary', makeItemWeapon('primary', power, 3, 'bow')); // U38: a legendary bow is always on the table
  const earned = [[CRUCIBLE_WEAPONS, makeCrucibleWeapon], [DUNGEON_WEAPONS, makeDungeonWeapon]];
  for (const [list, make] of earned) {
    const it = make(power, Math.random, list[Math.floor(Math.random() * list.length)]);
    legendary(it.slot, it);
  }
  for (const e of EXOTIC_WEAPONS) pool.push({ slot: e.slot || ARCHETYPES[e.arch].slot, name: e.name, exotic: true, bow: isBow(e.arch) });
  return pool;
}
/** Builds the actual item for a weapon option (legendary from the offer's own roll, or the named exotic). */
export function itemForOption(o, power, pool) {
  if (o.exotic) { const it = makeExotic(o.name, power); it.isNew = false; return it; }
  const it = pool.find((w) => w.name === o.name && w.slot === o.slot)?.item;
  if (!it) throw new Error(`itemForOption: ${o.name} is not in the offer pool`);
  it.isNew = false;
  return it;
}

/** Applies one chosen option for the local Guardian: a buff, or a weapon swap that replaces the slot for the run. */
export function takeOption(P, option, item = null) {
  const run = G.mission.boonRun;
  applyOption(run, option);
  fxOrbOpened(bt()); // U39: Firework Cache (counts the orb that granted it too)
  if (option.kind === 'weapon') P.swapWeapon(P.weapons.findIndex((w) => w.item.slot === option.slot), item);
  refreshBoons(P);
}

/** Re-reads every stat a boon touches (call after any pick, and after the kit swap). */
export function refreshBoons(P) {
  P.applyStats();
  for (const w of P.weapons) {
    w.magBase ??= w.mag;
    const m = Math.max(1, Math.round(w.magBase * magMult(bt())));
    w.mag = m;
    w.ammo = Math.min(w.ammo, m);
    if (w.reserve !== Infinity) { // Ammo Satchel: the extra capacity arrives filled
      w.reserveBase ??= w.maxReserve;
      const r = Math.round(w.reserveBase * reserveMult(bt()));
      w.reserve = Math.max(0, w.reserve + r - w.maxReserve);
      w.maxReserve = r;
    }
  }
}

// ---- stats (called from Player.applyStats) ----
export function applyBoonStats(P) {
  if (!on()) return;
  const t = bt();
  P.maxShield = Math.round(P.maxShield * shieldMult(t));
  P.hpBase ??= P.maxHealth; // Vitality: scale from the Guardian's own base, and give the new health when it grows
  const hp = Math.round(P.hpBase * (1 + (t.hpMax || 0)));
  if (hp > P.maxHealth) P.health += hp - P.maxHealth;
  P.maxHealth = hp; P.health = Math.min(P.health, hp);
  if (t.regen) { P.regenRate *= 1 + t.regen; P.regenDelay /= 1 + t.regen; }
  if (t.regenSoon) P.regenDelay /= 1 + t.regenSoon;
  P.speed *= speedMult(t);
  P.jumpV *= jumpMult(t);
  P.superRate *= chargeMult(t, 'super');
  P.cdMax.grenade /= chargeMult(t, 'grenade');
  P.cdMax.melee /= chargeMult(t, 'melee');
  P.cdMax.class /= chargeMult(t, 'class');
}
/** Reload time and move-speed multipliers read each use. */
export const reloadMult = () => (on() ? reloadTimeMult(bt()) : 1);
export function moveMult() {
  if (!on()) return 1;
  const S = G.mission.boonState;
  return (G.time < S.rushUntil ? 1 + (bt().rushSpeed || 0) : 1) * fxMove(G.player, bt());
}
export const dropMult = () => (on() ? specialDropMult(bt()) : 1);

// ---- damage dealt ----
const _c = new THREE.Vector3();
function momentumStacks() {
  const S = G.mission.boonState;
  S.momentum = S.momentum.filter((t) => t > G.time);
  return S.momentum.length;
}
/** The boon multiplier for one weapon hit on enemy e. */
export function outgoing(P, e, w = null, crit = false) {
  if (!on() || !e) return 1;
  const t = bt();
  return fxOutgoing(P, t, e) * damageMult(t, {
    boss: !!e.isBoss, elite: !!(e.isBoss ? false : e.tier === 'major' || e.cls === 'heavy'),
    crit, slot: w?.item?.slot, magFrac: w?.mag ? w.ammo / w.mag : null, dist: P.pos.distanceTo(e.pos), airborne: !P.onGround,
    shieldDown: P.maxShield > 0 && P.shield <= 0, targetFrac: e.maxHp ? e.hp / e.maxHp : null, selfFrac: P.maxHealth ? P.health / P.maxHealth : null, momentumStacks: momentumStacks(),
  });
}
/** The boon multiplier for a grenade, melee or super hit. */
export const abilityBoon = (source) => (on() ? abilityMult(bt(), source) : 1);
/** After a weapon hit lands: Frostbite slow, Arc Conductor chain (precision), Ricochet. `dmg` is the hit's final damage. */
export function afterHit(P, e, dmg, crit, point) {
  if (!on() || !e || e.isGuardian) return;
  const t = bt();
  const slow = frostSlow(t);
  if (slow > 0 && e.alive) e.status?.apply?.('slow', { t: BOON_CONST.frostSecs });
  if (crit && t.arcChain) {
    for (const o of enemiesNear(e.pos, 9, Math.min(4, Math.round(t.arcChain)), e)) {
      o.center(_c); lightning(point, _c, ELEMENTS.arc.hex, 0.03);
      dealDamage(o, dmg * 0.5, { element: 'arc', source: 'perk', pos: _c.clone() });
    }
  }
  roundsAfter(P, e, dmg, point);
  fxHit(P, t, e, dmg, crit, point); // U39: triggered commons
  if (t.cull && e.alive && e.maxHp && cullable(t, e.hp / e.maxHp, !!e.isBoss, e.shield)) {
    dealDamage(e, e.maxHp * 2, { raw: true, element: 'void', source: 'perk', pos: e.center(new THREE.Vector3()) });
  }
  if (t.ricochet) {
    const n = Math.min(4, Math.round(t.ricochet));
    for (const o of enemiesNear(e.pos, BOON_CONST.ricochetRange, n, e)) {
      o.center(_c); lightning(point, _c, 0xffe3a0, 0.02);
      dealDamage(o, dmg * BOON_CONST.ricochetDmg, { element: 'kinetic', source: 'perk', pos: _c.clone() });
    }
  }
}

// ---- kills ----
/** Moves a share of the magazine from reserves into it (at least 1 round). */
function refill(w, frac) {
  if (!(w.reserve > 0)) return;
  const give = Math.min(w.reserve, Math.max(1, Math.ceil(w.mag * frac)), w.mag - w.ammo);
  if (give > 0) { w.ammo += give; if (w.reserve !== Infinity) w.reserve -= give; }
}
export function onKillBoons(P, e, o) {
  if (!on()) return;
  const t = bt(), S = G.mission.boonState;
  fxKill(P, t, e, o);
  if (t.killHeal) P.healPct(Math.min(1, t.killHeal));
  if (t.killShield) P.shield = Math.min(P.maxShield, P.shield + P.maxShield * t.killShield);
  if (t.killSuper && !P.superActive) P.superCharge = Math.min(100, P.superCharge + t.killSuper);
  if (t.killCd) for (const k of ['grenade', 'melee', 'class']) P.cd[k] = Math.max(0, P.cd[k] - P.cdMax[k] * Math.min(0.5, t.killCd));
  if (t.stormKill) {
    const from = e.center(new THREE.Vector3());
    for (const x of enemiesNear(e.pos, 10, Math.min(6, Math.round(t.stormKill)), e)) {
      x.center(_c); lightning(from, _c, ELEMENTS.arc.hex, 0.03);
      dealDamage(x, (e.maxHp || 100) * 0.5, { element: 'arc', source: 'perk', pos: _c.clone() });
    }
  }
  const ability = o.source === 'ability' || o.source === 'melee' || o.source === 'super';
  if (t.meleeHeal && (o.source === 'melee' || (o.source === 'ability' && P.meleeT > 0))) P.healPct(Math.min(1, t.meleeHeal));
  if (t.abilityShield && ability) P.shield = Math.min(P.maxShield, P.shield + P.maxShield * t.abilityShield);
  if (t.precSuper && o.crit && !P.superActive) P.superCharge = Math.min(100, P.superCharge + t.precSuper);
  if (t.killReserve && P.weapon && P.weapon.reserve !== Infinity) P.weapon.reserve = Math.min(P.weapon.maxReserve, P.weapon.reserve + Math.max(1, Math.round(P.weapon.maxReserve * t.killReserve)));
  if (t.precRefill && o.crit && o.weapon) refill(o.weapon, t.precRefill);
  if (t.momentum) S.momentum.push(G.time + BOON_CONST.momentumSecs);
  if (t.rushSpeed) S.rushUntil = G.time + BOON_CONST.rushSecs;
  if (t.gravePct && P.weapon) refill(P.weapon, t.gravePct);
  if (t.abilityRefund && ability) for (const k of ['grenade', 'melee']) P.cd[k] = Math.max(0, P.cd[k] - P.cdMax[k] * Math.min(0.5, t.abilityRefund));
  if (t.killReload && o.source === 'weapon' && o.weapon && Math.random() < t.killReload) refill(o.weapon, 1);
  // blasts only start from a direct weapon or melee kill, so a blast's own kills never chain into more
  if (t.killBlast && o.source === 'weapon' && Math.random() < t.killBlast) {
    explode(e.center(new THREE.Vector3()), BOON_CONST.killBlastRadius, (e.maxHp || 100) * BOON_CONST.killBlastDmg, 'solar', { source: 'perk', small: true });
  }
  if (t.meleeBlast && (o.source === 'melee' || (o.source === 'ability' && P.meleeT > 0))) {
    explode(e.center(new THREE.Vector3()), BOON_CONST.meleeBlastRadius, (e.maxHp || 100) * BOON_CONST.meleeBlastDmg * Math.min(3, t.meleeBlast), 'kinetic', { source: 'perk' });
  }
  if (t.crownBlast && o.crit) {
    const c = e.center(new THREE.Vector3());
    explode(c, BOON_CONST.crownBlastRadius, (e.maxHp || 100) * BOON_CONST.crownBlastDmg * Math.min(3, t.crownBlast), 'solar', { source: 'perk', small: true });
  }
  if (t.grenadeHeavy && o.source === 'ability' && P.grenadeWin && G.time < P.grenadeWin) {
    const w = P.weapons.find((x) => x.item.slot === 'heavy');
    if (w && w.reserve !== Infinity) w.reserve = Math.min(w.maxReserve, w.reserve + Math.max(1, Math.round(w.brick * 0.5 * t.grenadeHeavy)));
  }
}
// ---- U31: elemental rounds (Cryo, Burning, Toxic, Static, Devouring, Threadneedle, Blast) ----
/** Extra dealDamage options for a weapon hit from the rounds boons (merged in weapon-perks-u31.js perkDeal). */
export function roundsDeal(w, e, crit) {
  if (!on() || !e || e.isGuardian) return null;
  const t = bt(), o = {}, n = (w.rdHits = (w.rdHits || 0) + 1);
  if (t.cryo) { o.slowAdd = Math.round(t.cryo); o.freezeMult = 1; }
  if (t.staticJolt) o.jolt = 4;
  if (t.voidWeaken && n % 3 === 0) o.weaken = 3;
  if (t.unravelCrit && crit) o.unravel = 3;
  if (t.weakenCrit && crit) o.weaken = 3;
  if (t.burnDot) o.burn = 3;
  if (t.toxic) o.poison = 5;
  return Object.keys(o).length ? o : null;
}
/** Damage over time (Burning, Toxic) and the Blast Rounds counter. Called from afterHit with the hit's final damage. */
function roundsAfter(P, e, dmg, point) {
  const t = bt(), S = G.mission.boonState;
  const dots = (S.dots ||= new Map());
  const add = (kind, perSec, secs, element) => {
    const d = dots.get(e) || {}; const cur = d[kind];
    // burning refreshes (it keeps its strongest hit); poison stacks up to five hits
    if (kind === 'toxic') d[kind] = { perSec: Math.min(5, (cur?.n || 0) + 1) * perSec, n: Math.min(5, (cur?.n || 0) + 1), until: G.time + secs, next: cur?.next ?? G.time + 0.5, element };
    else d[kind] = { perSec: Math.max(cur?.perSec || 0, perSec), until: G.time + secs, next: cur?.next ?? G.time + 0.5, element };
    dots.set(e, d);
  };
  if (t.burnDot) add('burn', dmg * Math.min(1, t.burnDot), 3, 'solar');
  if (t.toxic) add('toxic', dmg * t.toxic, 5, 'void');
  if (t.blastRounds) {
    S.blastN = (S.blastN || 0) + 1;
    if (S.blastN % 6 === 0) explode(point.clone ? point.clone() : e.center(new THREE.Vector3()), 3, dmg * 0.5 * Math.min(4, t.blastRounds), 'solar', { source: 'perk', small: true, jolted: true });
  }
}
/** Dying Star and Stormcaller's Crown. A pulse waits, ready, until something is in range. */
function pulseTick() {
  const t = bt(), P = G.player, S = G.mission.boonState;
  if (!P || P.dead) return;
  for (const kind of ['nova', 'bolt']) {
    const every = pulseEvery(t, kind);
    if (!every) continue;
    const next = ((S.pulses ||= {})[kind] ??= G.time + every);
    if (G.time < next) continue;
    const K = PULSES[kind], hits = enemiesNear(P.pos, K.range, K.targets);
    if (!hits.length) continue;
    S.pulses[kind] = G.time + every;
    const from = P.pos.clone().setY(P.pos.y + 1.2);
    if (kind === 'nova') sparks(from, ELEMENTS.solar.hex, 50, K.range, 0.12, 0.6);
    for (const x of hits) {
      const at = x.center(new THREE.Vector3());
      if (kind === 'bolt') lightning(at.clone().setY(at.y + 12), at, ELEMENTS.arc.hex, 0.05);
      dealDamage(x, pulseDamage(kind, x.maxHp || 100, !!x.isBoss), { raw: true, element: K.element, source: 'perk', pos: at });
    }
  }
}
/** Per frame: the timed exotic pulses and the DOT ticks. */
export function roundsTick() {
  restoreDevBoons(G.player);
  if (!on()) return;
  fxTick(G.player, bt());
  pulseTick();
  const S = G.mission.boonState, dots = S?.dots;
  if (!dots?.size) return;
  for (const [e, d] of dots) {
    if (!e.alive) { dots.delete(e); continue; }
    for (const kind of ['burn', 'toxic']) {
      const x = d[kind]; if (!x) continue;
      if (G.time >= x.until) { delete d[kind]; continue; }
      if (G.time >= x.next) { x.next = G.time + 0.5; dealDamage(e, x.perSec * 0.5, { element: x.element, source: 'perk', pos: e.center(_c).clone(), jolted: true, burn: kind === 'burn' ? 0.6 : 0, poison: kind === 'toxic' ? 0.6 : 0 }); }
    }
    if (!d.burn && !d.toxic) dots.delete(e);
  }
}
/** /effect boons, by id. Kept in memory only, so they last until the game is closed or reloaded; the save never sees them. */
const devHeld = new Map();
export const clearDevBoons = () => devHeld.clear();
/** Puts the /effect boons into the current mission's run, once per run. Never in the Crucible. */
export function restoreDevBoons(P) {
  const M = G.mission;
  if (!devHeld.size || !M || M.pvp || M.boonRun?.devIn) return false;
  if (!M.boonRun) { M.boonRun = newBoonRun(); M.boonState = { momentum: [], rushUntil: 0, saves: 0, savesUsed: 0, lastWave: 0 }; }
  M.boonRun.devIn = true;
  for (const [id, n] of devHeld) for (let i = 0; i < n; i++) addBoon(M.boonRun, id);
  cache = { run: null, picks: -1, t: {} };
  refreshBoons(P);
  return true;
}
/** H30b /effect: add n stacks of a boon to the current mission's run (starting one if the mission has none). U39: they carry on into later missions. */
export function devGiveBoon(P, id, n = 1) {
  const M = G.mission;
  if (!M) throw new Error('Start a mission first, then the boon stays with you until you close the game.');
  if (M.pvp) throw new Error('Boons are not available in the Crucible.');
  restoreDevBoons(P);
  if (!M.boonRun) { M.boonRun = newBoonRun(); M.boonState = { momentum: [], rushUntil: 0, saves: 0, savesUsed: 0, lastWave: 0 }; cache = { run: null, picks: -1, t: {} }; }
  let stacks = 0;
  for (let i = 0; i < n; i++) stacks = addBoon(M.boonRun, id);
  M.boonRun.devIn = true;
  devHeld.set(id, (devHeld.get(id) || 0) + n);
  refreshBoons(P);
  return stacks;
}
/** Scorched Earth: a grenade's burst leaves burning ground. */
export function onGrenade(P, pt) {
  if (!on() || !bt().scorch) return;
  const n = Math.round(bt().scorch);
  const until = G.time + BOON_CONST.scorchSecs;
  let next = 0;
  G.tickers.push({ update(dt) {
    next -= dt;
    if (next <= 0) {
      next = 0.5;
      for (const x of enemiesNear(pt, 3.2, 8)) dealDamage(x, 60 * n, { element: 'solar', source: 'perk', pos: x.center(new THREE.Vector3()), burn: 0.6 });
      sparks(pt.clone().setY(0.2), ELEMENTS.solar.hex, 6, 2, 0.08, 0.5);
    }
    return G.time < until;
  } });
}

// ---- damage taken ----
/** Iron Skin: returns the reduced amount. */
export const incoming = (amount) => (on() ? plated(amount * damageTakenMult(bt(), G.player?.shield > 0, G.player?.health < G.player?.maxHealth * BOON_CONST.lastStandBelow), bt().plate || 0) : amount);
// ---- U39 hooks (called from player.js and game.js) ----
export const evade = (P) => on() && fxEvade(P, bt());
export const onHurt = (P) => { if (on()) fxHurt(P, bt()); };
export const onJump = (P, wx, wz) => { if (on()) fxJump(P, bt(), wx, wz); };
/** kind: 'grenade' | 'melee' | 'class' | 'super'. */
export const onCast = (P, kind) => { if (on()) fxCast(P, bt(), kind); };
export const onPickup = (P) => { if (on()) fxPickup(P, bt()); };
/** Strider: uses one of the boon's extra air jumps. False when there are none left. */
export function airJump(P) {
  if (!on() || (P.air.boon || 0) >= Math.round(bt().airJump || 0)) return false;
  P.air.boon = (P.air.boon || 0) + 1;
  return true;
}
/** Multishot: { total, extra, dmg } for a gun that fires `base` bullets (no boon: { total: base, extra: 0 }). */
export const shots = (base, slot = 'primary') => (on() && slot === 'primary' ? { ...shotCount(bt(), base), dmg: MULTISHOT_EXTRA_DMG } : { total: base, extra: 0, dmg: 1 }); // U31: Multishot only works on primary-ammo weapons
/** Beacon: extra boon orbs this round. */
export const beaconDrops = () => (on() ? extraDrops(bt()) : 0);
export const PHOENIX_GRACE = 2.5; // seconds of invulnerability after Phoenix Rite saves you
/** Phoenix Rite: true when a killing blow was absorbed (the Guardian is left at 1 health). Saves refill each wave. */
export function phoenixSave(P) {
  if (!on()) return false;
  const S = G.mission?.boonState, saves = Math.round(bt().phoenix || 0);
  if (!S || S.savesUsed >= saves) return false;
  S.savesUsed++;
  P.health = 1;
  P.phoenixT = G.time + PHOENIX_GRACE; // U31: a moment of safety, so the rest of the volley that landed the killing blow cannot finish you
  sparks(P.pos.clone().setY(1), 0xffb347, 40, 8, 0.1, 0.8);
  return true;
}
/** A new wave starts: Phoenix Rite saves refill. */
export function newWave() { if (G.mission?.boonState) G.mission.boonState.savesUsed = 0; }

// ---- display ----
/** "Name x2" lines for the HUD / pause list. */
export const boonLines = () => {
  const run = hordeRun();
  if (!run) return [];
  return Object.entries(run.boons).map(([id, n]) => `${BOON_BY_ID[id].name}${n > 1 ? ` x${n}` : ''}`);
};
export { BOONS, rollOffer };
