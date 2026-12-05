// U39 Relics: the live side of the rare and exotic boons with a trigger of their own. Numbers are RELIC in proc.js.
// boon-run.js and boon-fx.js pass in the run's summed effects (`t`) and call these from their hooks.
import * as THREE from 'three';
import { G } from './state.js';
import { ELEMENTS } from './data.js';
import { sparks, ringFx, explosionFx, tracer, flare } from './effects.js';
import { dealDamage, enemiesNear } from './game.js';
import { groundAt } from './colliders.js';
import { sendFx, fxTracer } from './coop.js';
import * as ui from './ui.js';
import { arc, buildZone, removeMesh, raiseShade, deploySpite, ZONE_COLORS } from './boon-allies.js';
import { RELIC, CAPS, lucky, hpDamage, stacked, aftershockCount, meteorEvery, wardEvery, linearChance } from './proc.js';

const METEOR = 0xff7a2a;

export const newRelicState = () => ({
  scene: null, delayed: [], seekers: [], wake: [], wells: [], echoes: new Map(), ramAt: new Map(), burnAt: new Map(),
  last: 0, deadeye: 0, skyAt: 0, giantAt: 0, frenzyUntil: 0, wakeFrom: null, burstAt: 0, shield: 0,
  siphonAt: 0, predator: [], bandAt: 0, kills: [], spreeUntil: 0, vanishAt: 0, spiteAt: 0, mines: [], momentAt: 0, wormAt: 0,
  meteorAt: 0, wardAt: 0, ward: false, wardRing: 0, locked: null, lockWave: -1,
});
const state = () => (G.mission.boonState.relic ||= { ...newRelicState(), scene: G.scene, last: G.time });
const v = () => new THREE.Vector3();
const centre = (e) => e.center(v());
const foes = (at, r, n) => enemiesNear(at, r, n).filter((e) => !e.isGuardian);
const eliteOf = (e) => !!e.isBoss || (!!e.tier && e.tier !== 'minor');
function later(S, secs, fn) { if (S.delayed.length < CAPS.delayed) S.delayed.push({ at: G.time + secs, fn }); }

/** Raw damage as a share of the target's health. */
function strike(e, share, element, extra = {}) {
  if (e.alive) dealDamage(e, hpDamage(share, e.maxHp || 100, !!e.isBoss), { raw: true, element, source: 'perk', pos: centre(e), ...extra });
}
/** An explosion that is seen by everyone and hits each enemy in it with `hit(e)`. `small`: sparks only, for the ones that come often. */
function burst(at, radius, element, hit, small = false) {
  const color = ELEMENTS[element].hex;
  if (small) sparks(at, color, 4, radius * 2, 0.1, 0.3); else explosionFx(at, radius, color);
  sendFx({ t: 'fx', k: 'boom', p: [Math.round(at.x * 100) / 100, Math.round(at.y * 100) / 100, Math.round(at.z * 100) / 100], r: radius, c: color, s: small ? 1 : 0 });
  for (const e of foes(at, radius, 12)) hit(e);
}
const spark = (S, a, e, color, fn) => { const b = centre(e); tracer(a, b, color, 0.03, 0.2); fxTracer(a, b, color); later(S, RELIC.fireSpark.delay, () => { if (e.alive) fn(e); }); };

/** Seeker Pod (an on-hit proc, rolled in boon-fx.js): a missile that flies to the target and bursts. */
export function launchSeeker(P, t, e, dmg) {
  const S = state();
  if (S.seekers.length >= CAPS.seekers || !e) return;
  const from = P.pos.clone().setY(P.pos.y + 2.1);
  from.x += (Math.random() - 0.5) * 1.6; from.z += (Math.random() - 0.5) * 1.6;
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
  mesh.position.copy(from);
  G.scene.add(mesh);
  S.seekers.push({ mesh, e, dmg: dmg * RELIC.seeker.of, goal: centre(e), until: G.time + 4 });
}

/** After one of the Guardian's weapon hits. `dmg` is the hit's damage. */
export function relicHit(P, t, e, dmg, crit, point) {
  const S = state(), at = point?.clone ? point.clone() : centre(e);
  if (t.siphon && crit && G.time >= S.siphonAt) { S.siphonAt = G.time + RELIC.siphon.gap; P.heal(P.maxHealth * RELIC.siphon.heal * t.siphon); }
  if (t.band && G.time >= S.bandAt) {
    const B = RELIC.band;
    S.bandAt = G.time + B.secs;
    burst(at.clone(), B.radius, 'solar', (x) => dealDamage(x, dmg * stacked(B.of, B.step, t.band), { element: 'solar', source: 'perk', pos: centre(x) }));
  }
  if (t.cataclysm) burst(at.clone(), RELIC.cataclysm.radius, 'solar', (x) => dealDamage(x, dmg * RELIC.cataclysm.of * t.cataclysm, { element: 'solar', source: 'perk', pos: centre(x) }), true);
  if (t.deadeye) {
    S.deadeye = crit ? S.deadeye + 1 : 0;
    if (S.deadeye >= RELIC.deadeye.hits && e.alive) {
      S.deadeye = 0;
      const c = centre(e);
      arc(c.clone().setY(c.y + 10), c, 0xffd95e, 0.12);
      dealDamage(e, dmg * RELIC.deadeye.of * t.deadeye, { element: 'solar', source: 'perk', pos: c });
    }
  }
  if (t.skyfall && !P.onGround && G.time >= S.skyAt) {
    S.skyAt = G.time + RELIC.skyfall.gap;
    const c = centre(e);
    arc(c.clone().setY(c.y + 12), c, ELEMENTS.arc.hex, 0.09);
    for (const x of foes(c, RELIC.skyfall.radius, 6)) dealDamage(x, dmg * RELIC.skyfall.of * t.skyfall, { element: 'arc', source: 'perk', pos: centre(x) });
  }
  if (t.giant && e.isBoss && e.alive && e.hp > e.maxHp * RELIC.giant.above && G.time >= S.giantAt) {
    S.giantAt = G.time + RELIC.giant.gap;
    const c = centre(e);
    ringFx(c, (e.radius || 1) * 2, 0xff7a45, 0.5); sparks(at, 0xffd27a, 24, 7, 0.12, 0.5);
    dealDamage(e, e.maxHp * RELIC.giant.hp * t.giant, { raw: true, element: 'kinetic', source: 'perk', pos: c });
  }
}

/** Weapon damage multiplier and reload multiplier from Apex Predator's frenzy. */
export const frenzied = (t) => !!t.frenzy && G.time < state().frenzyUntil;
const spreeing = (t) => !!t.spree && G.time < state().spreeUntil;
function predatorStacks(t) { if (!t.predator) return 0; const S = state(); S.predator = S.predator.filter((x) => x > G.time); return S.predator.length; }
const STATUSES = ['burn', 'poison', 'slow', 'jolt', 'unravel', 'weaken', 'frozen', 'sever', 'suspend'];
/** Death Sentence: how many of your statuses an enemy carries (boon marks and bleeds included). */
function statusCount(e) {
  const fx = G.mission?.boonState?.fx;
  return STATUSES.filter((k) => e.status?.has(k)).length + (fx?.dots.has(e) ? 1 : 0) + ((fx?.marks.get(e) || 0) > G.time ? 1 : 0);
}
export function relicOutgoing(t, e = null) {
  let m = frenzied(t) ? 1 + RELIC.frenzy.dmg * t.frenzy : 1;
  if (spreeing(t)) m *= 1 + RELIC.spree.dmg * t.spree;
  if (t.sentence && e && statusCount(e) >= RELIC.sentence.need) m *= 1 + RELIC.sentence.dmg * t.sentence;
  return m;
}
/** Reload time multiplier (lower is faster). */
export const relicReload = (t) => (frenzied(t) ? RELIC.frenzy.reload : 1) / (1 + RELIC.predator.per * (t.predator || 0) * predatorStacks(t));
export const relicFire = (t) => 1 + RELIC.predator.per * (t.predator || 0) * predatorStacks(t);
export const relicMove = (t) => (spreeing(t) ? 1 + RELIC.spree.speed * t.spree : 1);

/**
 * Before the kill's own bookkeeping. `dots`: the damage-over-time effects the dead enemy carried, [{map, value}].
 * Kills made by a boon never start another corpse effect; kills made by an ally do.
 */
export function relicKill(P, t, e, o, dots = []) {
  const S = state(), direct = o.source !== 'perk' || !!o.ally;
  if (t.superExtend && P.superActive) P.superActive.t = Math.min(P.superActive.max, P.superActive.t + RELIC.superExtend.secs * t.superExtend);
  if (t.frenzy && eliteOf(e)) { S.frenzyUntil = G.time + RELIC.frenzy.secs; sparks(P.pos.clone().setY(P.pos.y + 1), 0xff5a3c, 30, 5, 0.09, 0.6); }
  if (t.contagion && dots.length) {
    const targets = foes(e.pos, RELIC.contagion.range, 8).filter((x) => x !== e).slice(0, RELIC.contagion.base + Math.round(t.contagion));
    for (const x of targets) {
      for (const { map, value } of dots) map.set(x, structuredClone(value));
      arc(centre(e), centre(x), 0x8cff5a, 0.03);
    }
  }
  S.wormAt = G.time;
  if (t.worm) P.healPct(RELIC.worm.heal);
  if (t.predator && o.crit) { S.predator.push(G.time + RELIC.predator.secs); if (S.predator.length > RELIC.predator.max) S.predator.shift(); }
  if (t.spree) {
    S.kills = S.kills.filter((x) => x > G.time - RELIC.spree.window); S.kills.push(G.time);
    if (S.kills.length >= RELIC.spree.kills) { S.spreeUntil = G.time + RELIC.spree.secs; S.kills = []; sparks(P.pos.clone().setY(P.pos.y + 1), 0xffc94d, 20, 5, 0.08, 0.5); }
  }
  if (!direct) return;
  const maxHp = e.maxHp || 100, at = centre(e);
  if (t.mines && S.mines.length < CAPS.mines && Math.random() < lucky(linearChance(RELIC.mines.chance, t.mines), t.fortune)) {
    const pos = e.pos.clone(), mesh = buildZone('mine', RELIC.mines.trigger);
    mesh.position.copy(pos); G.scene.add(mesh);
    S.mines.push({ kind: 'mine', pos, r: RELIC.mines.trigger, mesh, arm: G.time + 0.6, until: G.time + RELIC.mines.secs });
  }
  if (t.knives) {
    const K = RELIC.knives, targets = foes(at, K.range, 8).filter((x) => x !== e);
    for (let i = 0, n = K.base + K.step * (t.knives - 1); i < n && targets.length && S.seekers.length < CAPS.seekers; i++) {
      const x = targets[i % targets.length];
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xbfeaff }));
      mesh.position.copy(at); mesh.position.x += (Math.random() - 0.5) * 1.5; mesh.position.y += 0.8 + Math.random(); G.scene.add(mesh);
      S.seekers.push({ mesh, e: x, share: K.hp, goal: centre(x), until: G.time + 4 });
    }
  }
  if (t.echo && eliteOf(e) && !e.isBoss) raiseShade(t, e.pos);
  if (t.frostNova && Math.random() < lucky(RELIC.frostNova.chance * t.frostNova, t.fortune)) {
    const F = RELIC.frostNova;
    ringFx(at.clone().setY(groundAt(at.x, at.z) + 0.1), F.radius, 0x8fd8ff, 0.5); sparks(at, 0xbfeaff, 30, 8, 0.1, 0.5);
    for (const x of foes(at, F.radius, 12)) if (x !== e) strike(x, F.hp, 'stasis', { slowAdd: 4, freezeMult: 1 });
  }
  if (t.bomblets && o.weapon?.item?.slot === 'heavy') {
    const B = RELIC.bomblets, n = B.base + Math.round(t.bomblets);
    for (let i = 0; i < n; i++) {
      const p = e.pos.clone(), a = (i / n) * Math.PI * 2 + Math.random(), r = 1 + Math.random() * B.spread;
      p.x += Math.cos(a) * r; p.z += Math.sin(a) * r; p.y += 0.4;
      arc(at, p, 0xffc94d, 0.02);
      later(S, B.delay + i * 0.12, () => burst(p, B.radius, 'solar', (x) => strike(x, B.hp, 'solar'), true));
    }
  }
  if (t.singularity && S.wells.length < CAPS.wells && Math.random() < lucky(RELIC.singularity.chance * t.singularity, t.fortune)) {
    const pos = e.pos.clone(), mesh = buildZone('well', RELIC.singularity.radius);
    mesh.position.copy(pos); G.scene.add(mesh);
    S.wells.push({ kind: 'well', pos, r: RELIC.singularity.radius, mesh, until: G.time + RELIC.singularity.secs, hp: stacked(RELIC.singularity.hp, RELIC.singularity.step, t.singularity), maxHp });
  }
}

/** True when Aegis of Ages' ward takes this hit. */
export function relicEvade(P, t) {
  if (!t.ward) return false;
  const S = state();
  if (!S.ward) return false;
  S.ward = false; S.wardAt = G.time + wardEvery(t.ward);
  const at = P.pos.clone().setY(P.pos.y + 1);
  P.phoenixT = Math.max(P.phoenixT || 0, G.time + 0.4); // the rest of the same volley
  burst(at, RELIC.ward.radius, 'void', (x) => { x.stagger?.(0.8); strike(x, RELIC.ward.hp, 'void'); });
  return true;
}
/** After the Guardian takes a hit and lives. */
export function relicHurt(P, t) {
  const S = state(), broke = S.shield > 0 && P.shield <= 0;
  S.shield = P.shield;
  if (t.vanish && P.health < P.maxHealth * RELIC.vanish.below && G.time >= S.vanishAt) { S.vanishAt = G.time + RELIC.vanish.cd / t.vanish; P.goInvisible(RELIC.vanish.secs); }
  if (t.spite && G.time >= S.spiteAt) { S.spiteAt = G.time + RELIC.spite.cd; deploySpite(P); }
  if (!t.shieldBurst || !broke || G.time < S.burstAt) return;
  const B = RELIC.shieldBurst;
  S.burstAt = G.time + B.gap;
  burst(P.pos.clone().setY(P.pos.y + 1), B.radius, 'arc', (x) => { x.stagger?.(B.stagger); strike(x, stacked(B.hp, B.step, t.shieldBurst), 'arc'); });
}
/** kind: 'grenade' | 'melee' | 'class' | 'super'. */
export function relicCast(P, t, kind) {
  if (!t.aftershock || kind === 'super') return;
  const S = state(), A = RELIC.aftershock, from = P.pos.clone().setY(P.pos.y + 1.2);
  const targets = foes(from, A.range, aftershockCount(t.aftershock));
  if (!targets.length) return;
  for (let i = 0; i < aftershockCount(t.aftershock); i++) spark(S, from, targets[i % targets.length], 0xffd27a, (e) => strike(e, A.hp, 'solar'));
}
export function relicPickup(P, t) {
  if (!t.bandolier) return;
  for (const k of ['grenade', 'melee', 'class']) P.cd[k] = Math.max(0, P.cd[k] - P.cdMax[k] * Math.min(1, RELIC.bandolier.refund * t.bandolier));
}
/** Overflow: healing the Guardian had no room for. */
export function relicOverheal(P, t, extra) {
  if (!t.overheal || !(extra > 0)) return;
  const cap = RELIC.overheal.max * t.overheal;
  if (P.over >= cap) { P.status.apply('overshield', { t: RELIC.overheal.secs }); return; }
  P.over = Math.min(cap, P.over + extra);
  P.status.apply('overshield', { t: RELIC.overheal.secs });
}
/** Mirror Guardian: one of your ability hits landed for `dmg`; it strikes again shortly, for a share. Hits on one enemy pool together. */
export function relicEcho(t, e, dmg) {
  if (!t.mirror || !(dmg > 0) || e.isGuardian) return;
  const S = state(), add = dmg * RELIC.mirror.of * t.mirror, cur = S.echoes.get(e);
  if (cur) cur.dmg += add;
  else if (S.echoes.size < CAPS.echoes) S.echoes.set(e, { at: G.time + RELIC.mirror.delay, dmg: add });
}

// ---------- Gambler's Pact ----------
const LOCKABLE = ['grenade', 'melee', 'class'];
/** The ability this wave's Gambler's Pact has locked, or null. */
export const lockedAbility = () => G.mission?.boonState?.relic?.locked ?? null;
function gamble(P, t, S) {
  if (!t.gambler) { S.locked = null; return; }
  const wave = G.mission.wave ?? 0;
  if (!S.locked || S.lockWave !== wave) {
    S.locked = LOCKABLE[Math.floor(Math.random() * LOCKABLE.length)]; S.lockWave = wave;
    ui.feed(`Gambler's Pact: your ${S.locked === 'class' ? 'class ability' : S.locked} is locked${wave ? ' this wave' : ''}.`, '#ffb347');
  }
  P.cd[S.locked] = P.cdMax[S.locked];
  if (S.locked === 'grenade') P.gBank = 0;
}

/** Zones the fireteam should see (wake patches and void wells). */
export const relicZones = () => { const S = G.mission?.boonState?.relic; return S ? [...S.wake, ...S.wells, ...S.mines] : []; };
function clear(S) {
  for (const x of [...S.seekers, ...S.wake, ...S.wells, ...S.mines]) removeMesh(x.mesh);
  S.delayed = []; S.seekers = []; S.wake = []; S.wells = []; S.mines = []; S.echoes.clear(); S.ramAt.clear(); S.burnAt.clear(); S.wakeFrom = null;
}

/** Per frame. */
export function relicTick(P, t) {
  const S = state();
  if (S.scene !== G.scene) { clear(S); S.scene = G.scene; S.last = G.time; }
  const dt = Math.max(0, Math.min(0.1, G.time - S.last));
  S.last = G.time;
  S.shield = P.shield;
  if (P.dead) return;
  gamble(P, t, S);
  if (S.delayed.length) {
    const due = S.delayed.filter((d) => d.at <= G.time);
    if (due.length) { S.delayed = S.delayed.filter((d) => d.at > G.time); for (const d of due) d.fn(); }
  }
  for (const [e, x] of S.echoes) {
    if (!e.alive) { S.echoes.delete(e); continue; }
    if (G.time < x.at) continue;
    S.echoes.delete(e);
    const c = centre(e);
    flare(c, 0xc9b6ff, 0.8, 0.2);
    dealDamage(e, x.dmg, { raw: true, element: 'void', source: 'perk', companion: true, pos: c });
  }
  for (let i = S.seekers.length - 1; i >= 0; i--) {
    const m = S.seekers[i];
    if (m.e.alive) m.e.center(m.goal);
    const to = m.goal.clone().sub(m.mesh.position), d = to.length(), step = RELIC.seeker.speed * dt;
    if (d <= Math.max(0.6, step) || G.time >= m.until) {
      removeMesh(m.mesh); S.seekers.splice(i, 1);
      if (m.share) { sparks(m.goal, 0xbfeaff, 6, 4, 0.08, 0.25); strike(m.e, m.share, 'kinetic'); }
      else burst(m.goal, RELIC.seeker.radius, 'solar', (x) => dealDamage(x, m.dmg, { element: 'solar', source: 'perk', pos: centre(x) }), true);
      continue;
    }
    const from = m.mesh.position.clone();
    m.mesh.position.addScaledVector(to, step / d);
    m.mesh.rotation.y += dt * 14;
    tracer(from, m.mesh.position, 0xffb347, 0.04, 0.05);
  }
  // Wake of Fire: a patch every few steps of a sprint
  if (t.wake) {
    const W = RELIC.wake;
    if (P.sprinting && P.onGround) {
      if (!S.wakeFrom) S.wakeFrom = P.pos.clone();
      else if (S.wakeFrom.distanceTo(P.pos) >= W.every) {
        S.wakeFrom.copy(P.pos);
        if (S.wake.length >= CAPS.wake) removeMesh(S.wake.shift().mesh);
        const pos = P.pos.clone(), mesh = buildZone('wake', W.radius);
        mesh.position.copy(pos); G.scene.add(mesh);
        S.wake.push({ kind: 'wake', pos, r: W.radius, mesh, until: G.time + W.secs, next: G.time });
      }
    } else S.wakeFrom = null;
  }
  for (let i = S.wake.length - 1; i >= 0; i--) {
    const z = S.wake[i];
    if (G.time >= z.until) { removeMesh(z.mesh); S.wake.splice(i, 1); continue; }
    if (G.time < z.next) continue;
    z.next = G.time + 0.5;
    sparks(z.pos.clone().setY(z.pos.y + 0.2), ZONE_COLORS.wake, 4, 1.5, 0.08, 0.4);
    for (const x of foes(z.pos.clone().setY(z.pos.y + 0.8), z.r, 8)) {
      if ((S.burnAt.get(x) || 0) > G.time) continue; // overlapping patches burn an enemy once per tick
      S.burnAt.set(x, G.time + 0.45);
      strike(x, RELIC.wake.hp * 0.5 * (t.wake || 1), 'solar', { burn: 0.6 });
    }
  }
  for (let i = S.wells.length - 1; i >= 0; i--) {
    const w = S.wells[i], R = RELIC.singularity;
    w.mesh.children[1] && (w.mesh.children[1].rotation.y += dt * 6);
    if (G.time >= w.until) {
      removeMesh(w.mesh); S.wells.splice(i, 1);
      burst(w.pos.clone().setY(w.pos.y + 1), R.radius * 0.5, 'void', (x) => strike(x, w.hp, 'void'));
      continue;
    }
    for (const x of foes(w.pos.clone().setY(w.pos.y + 0.8), R.radius, 12)) {
      if (x.isBoss || x.remote || !x.knock) continue; // bosses hold their ground; a teammate's host moves its own enemies
      const to = w.pos.clone().sub(x.pos).setY(0), d = to.length();
      if (d > 1) x.knock.addScaledVector(to.divideScalar(d), R.pull * dt);
    }
  }
  if (t.ram && P.sprinting) {
    const R = RELIC.ram, mid = P.pos.clone().setY(P.pos.y + 1), f = P.getForward(v()).setY(0).normalize();
    for (const x of foes(mid, R.reach, 4)) {
      const to = centre(x).sub(mid).setY(0);
      if (to.dot(f) < 0 || (S.ramAt.get(x) || 0) > G.time) continue;
      S.ramAt.set(x, G.time + R.gap);
      sparks(centre(x), 0xffffff, 16, 6, 0.09, 0.35);
      P.shake = Math.max(P.shake || 0, 0.25);
      if (!x.isBoss) x.stagger?.(R.stagger);
      strike(x, stacked(R.hp, R.step, t.ram), 'kinetic', { knock: f.clone().multiplyScalar(R.knock) });
    }
  }
  if (t.meteor) {
    const M = RELIC.meteor;
    S.meteorAt ||= G.time + meteorEvery(t.meteor);
    if (G.time >= S.meteorAt) {
      const near = foes(P.pos, M.range, 12);
      if (near.length) {
        S.meteorAt = G.time + meteorEvery(t.meteor);
        for (let i = 0; i < M.count; i++) {
          const x = near[i % near.length], p = x.pos.clone();
          p.x += (Math.random() - 0.5) * 2; p.z += (Math.random() - 0.5) * 2; p.y += 0.4;
          later(S, i * M.gap, () => {
            ringFx(p.clone().setY(p.y - 0.3), M.radius, METEOR, M.delay);
            later(S, M.delay, () => { arc(p.clone().setY(p.y + 18), p, METEOR, 0.3); burst(p, M.radius, 'solar', (e) => strike(e, M.hp, 'solar')); });
          });
        }
      }
    }
  }
  for (let i = S.mines.length - 1; i >= 0; i--) {
    const m = S.mines[i], R = RELIC.mines, mid = m.pos.clone().setY(m.pos.y + 0.8);
    if (G.time < m.arm) continue;
    if (G.time < m.until && !foes(mid, R.trigger, 1).length) continue;
    removeMesh(m.mesh); S.mines.splice(i, 1);
    burst(mid, R.radius, 'arc', (x) => strike(x, R.hp, 'arc'));
  }
  if (t.moment) {
    const M = RELIC.moment;
    S.momentAt ||= G.time + M.secs / t.moment;
    const near = G.time >= S.momentAt ? foes(P.pos, M.radius, 24) : [];
    if (near.length) {
      S.momentAt = G.time + M.secs / t.moment;
      ringFx(P.pos.clone().setY(P.pos.y + 0.15), M.radius, 0x8fd8ff, 0.8);
      for (const x of near) strike(x, 0.001, 'stasis', { slowAdd: 4, freezeMult: 1 });
    }
  }
  if (t.worm) {
    S.wormAt ||= G.time;
    if (G.time - S.wormAt > RELIC.worm.after && P.health > 1) P.health = Math.max(1, P.health - P.maxHealth * RELIC.worm.drain * dt);
  }
  if (t.ward) {
    S.wardAt ||= G.time + wardEvery(t.ward);
    if (!S.ward && G.time >= S.wardAt) { S.ward = true; sparks(P.pos.clone().setY(P.pos.y + 1), 0xc9b6ff, 30, 5, 0.09, 0.6); ui.feed('Aegis of Ages: ward ready.', '#c9b6ff'); }
    if (S.ward && G.time >= S.wardRing) { S.wardRing = G.time + 0.9; ringFx(P.pos.clone().setY(P.pos.y + 0.12), 1.3, 0xc9b6ff, 0.9); }
  } else S.ward = false;
}
