// U39 Relics: the live side of the triggered boons. Rules and numbers are in proc.js; boon-run.js passes in the run's summed
// effects (`t`) and calls these from its hooks. Everything here is local to this Guardian and lives only as long as the run.
import * as THREE from 'three';
import { G } from './state.js';
import { ELEMENTS } from './data.js';
import { sparks, ringFx } from './effects.js';
import { dealDamage, enemiesNear, explode } from './game.js';
import { groundAt } from './colliders.js';
import { arc } from './boon-allies.js';
import { launchSeeker, relicZones } from './boon-relics.js';
import { PROC, CAPS, FX, lucky, rollOnHit, linearChance, childCoef, canProc, weaponCoef, stacked, hyperbolic, hpDamage, lastBreathCooldown, fireworkCount } from './proc.js';

/** The ground zones of this run's commons and relics, for the fireteam snapshot. */
export const fxZones = () => [...(G.mission?.boonState?.fx?.zones || []), ...relicZones()];
export const newFxState = () => ({
  scene: null, delayed: [], zones: [], motes: [], dots: new Map(), marks: new Map(), bombs: new Map(),
  kills: 0, fresh: new Map(), reloading: new Map(), fireworks: 0, fireworkAt: 0, breathAt: 0, retortAt: 0,
  still: 0, groveRing: 0, combatAt: 0, onGround: true, fall: 0, last: 0, frame: -1, procs: 0,
});
const state = () => (G.mission.boonState.fx ||= { ...newFxState(), scene: G.scene, last: G.time, combatAt: G.time });
const _c = new THREE.Vector3();
const centre = (e) => e.center(new THREE.Vector3());
const has = (e) => !!e && e.alive && !e.isGuardian;

/** Runs `fn` after `secs` seconds. Dropped, not queued, once the cap is reached. */
function later(S, secs, fn) { if (S.delayed.length < CAPS.delayed) S.delayed.push({ at: G.time + secs, fn }); }

/** Damage from a boon that can itself set off on-hit boons (one link deeper). */
function procDamage(P, e, dmg, ctx, element = 'kinetic', extra = {}) {
  if (!has(e)) return;
  const at = centre(e);
  dealDamage(e, dmg, { element, source: 'perk', pos: at, ...extra });
  const next = { coef: childCoef(ctx.coef), depth: ctx.depth + 1 };
  if (canProc(next.depth)) onHit(P, G.mission.fxTotals, e, dmg, at, next);
}
function blast(P, at, radius, dmg, element, ctx) {
  const hit = ctx ? enemiesNear(at, radius, 8) : [];
  explode(at, radius, dmg, element, { source: 'perk', small: true });
  if (!ctx) return;
  const next = { coef: childCoef(ctx.coef), depth: ctx.depth + 1 };
  if (canProc(next.depth)) for (const e of hit) if (e.alive) onHit(P, G.mission.fxTotals, e, dmg * 0.5, centre(e), next);
}
function bleed(S, e, perSec, secs, element) {
  const d = S.dots.get(e);
  S.dots.set(e, { perSec: Math.max(d?.perSec || 0, perSec), until: G.time + secs, next: d?.next ?? G.time + 0.5, element });
}

/** Every on-hit boon, for a weapon hit (depth 0) or a proc's own hit. */
function onHit(P, t, e, dmg, point, ctx) {
  const S = state();
  if (S.procs >= PROC.perFrame) return;
  for (const k of rollOnHit(t, ctx)) {
    if (k === 'leech') { P.heal(P.maxHealth * FX.leech.hp * t.leech * ctx.coef); continue; }
    if (!e.alive && k !== 'tremor' && k !== 'leap') continue;
    S.procs++;
    if (k === 'sticky') {
      if ((S.bombs.get(e) || 0) >= CAPS.bombsPerEnemy) continue;
      S.bombs.set(e, (S.bombs.get(e) || 0) + 1);
      sparks(point, 0xffd27a, 3, 2, 0.1, FX.sticky.delay);
      later(S, FX.sticky.delay, () => { S.bombs.set(e, Math.max(0, (S.bombs.get(e) || 1) - 1)); blast(P, centre(e), FX.sticky.radius, dmg * stacked(FX.sticky.of, FX.sticky.step, t.sticky), 'solar', ctx); });
    } else if (k === 'serrate') {
      bleed(S, e, (dmg * FX.serrate.of) / FX.serrate.secs, FX.serrate.secs, 'kinetic');
      sparks(point, 0xff4455, 3, 3, 0.07, 0.25);
    } else if (k === 'tremor') {
      const r = FX.tremor.radius + FX.tremor.radiusStep * (t.tremor - 1), at = centre(e);
      ringFx(at.clone().setY(groundAt(at.x, at.z) + 0.1), r, 0xd8c29a, 0.4);
      for (const x of enemiesNear(at, r, 8)) { if (!x.isGuardian) x.stagger?.(FX.tremor.stagger); procDamage(P, x, dmg * FX.tremor.of, ctx); }
    } else if (k === 'seeker') {
      launchSeeker(P, t, e, dmg);
    } else if (k === 'mark') {
      S.marks.set(e, G.time + FX.mark.secs);
      ringFx(centre(e), (e.radius || 0.6) * 1.8, 0xff3355, 0.5);
    } else if (k === 'leap') {
      for (const x of enemiesNear(e.pos, FX.leap.range, Math.min(FX.leap.max, Math.round(t.leap)), e)) {
        arc(point, centre(x), ELEMENTS.arc.hex, 0.025);
        procDamage(P, x, dmg * FX.leap.of, ctx, 'arc');
      }
    }
  }
}

/** After one of the Guardian's weapon hits. */
export function fxHit(P, t, e, dmg, crit, point, w = P.weapon) {
  const S = state(), at = point?.clone ? point.clone() : centre(e);
  G.mission.fxTotals = t;
  S.combatAt = G.time;
  if (t.freshMag && w) {
    const left = S.fresh.get(w) || 0;
    if (left > 0) { S.fresh.set(w, left - 1); blast(P, at.clone(), FX.freshMag.radius, dmg * FX.freshMag.of * t.freshMag, 'solar'); }
  }
  if (t.jagged && crit && e.alive && Math.random() < lucky(linearChance(FX.jagged.chance, t.jagged), t.fortune)) {
    bleed(S, e, (dmg * FX.jagged.of) / FX.jagged.secs, FX.jagged.secs, 'kinetic');
    sparks(at, 0xff4455, 3, 3, 0.07, 0.25);
  }
  if (t.recycle && w && w.ammo < w.mag && Math.random() < lucky(hyperbolic(FX.recycle.per, t.recycle), t.fortune)) w.ammo++;
  onHit(P, t, e, dmg, at, { coef: weaponCoef(w?.s?.rpm, w?.A?.pellets), depth: 0 });
}

const inBanner = (S, p) => S.zones.some((z) => z.kind === 'banner' && Math.hypot(p.x - z.pos.x, p.z - z.pos.z) <= z.r);
/** Extra damage multiplier from marks and war banners. */
export function fxOutgoing(P, t, e) {
  if (!t.mark && !t.banner) return 1;
  const S = state();
  let m = 1;
  if (t.mark && (S.marks.get(e) || 0) > G.time) m *= 1 + FX.mark.per * t.mark;
  if (t.banner && inBanner(S, P.pos)) m *= 1 + FX.banner.dmg;
  return m;
}
export function fxMove(P, t) {
  let m = 1 + (t.moveSpeed || 0);
  if (!t.tailwind && !t.banner) return m;
  const S = state();
  if (t.tailwind && G.time - S.combatAt >= FX.tailwind.after) m *= 1 + FX.tailwind.speed * t.tailwind;
  if (t.banner && inBanner(S, P.pos)) m *= 1 + FX.banner.speed;
  return m;
}

function ringMesh(r, color) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.18, r, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
function drop(o) { o.mesh.removeFromParent(); o.mesh.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); }); }
function addZone(S, kind, pos, r, secs, color, extra = {}) {
  if (S.zones.length >= CAPS.zones) drop(S.zones.shift());
  const mesh = new THREE.Group(), p = pos.clone().setY(groundAt(pos.x, pos.z));
  const ring = ringMesh(r, color); ring.position.y = 0.08; mesh.add(ring);
  if (kind === 'banner') {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.6, 0.09), new THREE.MeshBasicMaterial({ color: 0xd9d4c7 }));
    pole.position.y = 1.3; mesh.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.04), new THREE.MeshBasicMaterial({ color }));
    flag.position.set(0.48, 2.2, 0); mesh.add(flag);
  }
  mesh.position.copy(p);
  G.scene.add(mesh);
  S.zones.push({ kind, pos: p, r, until: G.time + secs, next: G.time + 0.5, mesh, ...extra });
}
function addMote(S, pos) {
  if (S.motes.length >= CAPS.motes) drop(S.motes.shift());
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: 0x7dff9b }));
  const p = pos.clone().setY(groundAt(pos.x, pos.z) + 0.6);
  mesh.position.copy(p);
  G.scene.add(mesh);
  S.motes.push({ pos: p, until: G.time + FX.mote.life, mesh });
}

/** After a kill. Kills made by a boon count and drop motes, but never start another corpse explosion; an ally's kills (`o.ally`) do. */
export function fxKill(P, t, e, o) {
  const S = state(), direct = o.source !== 'perk' || !!o.ally, boss = !!e.isBoss;
  S.combatAt = G.time;
  S.marks.delete(e); S.dots.delete(e);
  if (t.secondWind) P.shield = Math.min(P.maxShield, P.shield + P.maxShield * FX.secondWind.shield * t.secondWind);
  if (t.mote && Math.random() < lucky(FX.mote.chance, t.fortune)) addMote(S, e.pos);
  if (t.banner && ++S.kills % FX.banner.every === 0) addZone(S, 'banner', P.pos, FX.banner.radius + FX.banner.radiusStep * (t.banner - 1), FX.banner.secs, 0xffc94d);
  if (t.harvest && Math.random() < lucky(hyperbolic(FX.harvest.per, t.harvest), t.fortune)) P.cd.grenade = 0;
  if (!direct) return;
  const maxHp = e.maxHp || 100;
  if (t.gas && Math.random() < lucky(FX.gas.chance, t.fortune)) {
    const r = FX.gas.radius + FX.gas.radiusStep * (t.gas - 1);
    addZone(S, 'gas', e.pos, r, FX.gas.secs, ELEMENTS.solar.hex, { perSec: (maxHp * stacked(FX.gas.hp, FX.gas.step, t.gas)) / FX.gas.secs, boss });
  }
  if (t.wisp && Math.random() < lucky(FX.wisp.chance, t.fortune)) {
    const at = centre(e), dmg = hpDamage(stacked(FX.wisp.hp, FX.wisp.step, t.wisp), maxHp, boss);
    ringFx(at.clone().setY(groundAt(at.x, at.z) + 0.1), FX.wisp.radius, ELEMENTS.solar.hex, FX.wisp.delay);
    later(S, FX.wisp.delay, () => {
      arc(at.clone().setY(at.y + 9), at, ELEMENTS.solar.hex, 0.35);
      explode(at, FX.wisp.radius, dmg, 'solar', { source: 'perk', small: true });
    });
  }
}

/** True when Evasive Weave ignores this hit. */
export function fxEvade(P, t) {
  if (!t.evade || Math.random() >= lucky(hyperbolic(FX.evade.per, t.evade), t.fortune)) return false;
  sparks(P.pos.clone().setY(P.pos.y + 1), 0x9fd8ff, 14, 4, 0.07, 0.35);
  return true;
}
/** After the Guardian takes a hit and lives. */
export function fxHurt(P, t) {
  const S = state();
  S.combatAt = G.time;
  if (t.retort && G.time >= S.retortAt) {
    const targets = enemiesNear(P.pos, FX.retort.range, 1 + Math.round(t.retort));
    if (targets.length) S.retortAt = G.time + FX.retort.gap;
    for (const x of targets) {
      arc(P.pos.clone().setY(P.pos.y + 1.1), centre(x), 0xffe3a0, 0.02);
      later(S, FX.retort.delay, () => { if (x.alive) dealDamage(x, hpDamage(FX.retort.hp, x.maxHp || 100, !!x.isBoss), { raw: true, element: 'kinetic', source: 'perk', pos: centre(x) }); });
    }
  }
  if (t.lastBreath && P.health < P.maxHealth * FX.lastBreath.below && G.time >= S.breathAt) {
    S.breathAt = G.time + lastBreathCooldown(t.lastBreath);
    P.shield = P.maxShield;
    P.phoenixT = Math.max(P.phoenixT || 0, G.time + FX.lastBreath.safe);
    sparks(P.pos.clone().setY(P.pos.y + 1), 0x6fd6ff, 36, 6, 0.1, 0.7);
  }
}
/** A jump from the ground: Slingshot flings a sprinting Guardian forward. */
export function fxJump(P, t, wx, wz) {
  if (!t.sling || !P.sprinting) return;
  const v = stacked(FX.sling.speed, FX.sling.step / FX.sling.speed, t.sling);
  P.vel.x += wx * v; P.vel.z += wz * v;
  sparks(P.pos.clone(), 0xffffff, 10, 3, 0.06, 0.3);
}
export function fxCast(P, t, kind) {
  if (kind === 'class' && t.castReload) {
    for (const w of P.weapons) {
      if (!(w.reserve > 0)) continue;
      const give = Math.max(0, Math.min(w.reserve, w.mag - w.ammo, Math.ceil(w.mag * FX.castReload.share * t.castReload)));
      w.ammo += give; if (w.reserve !== Infinity) w.reserve -= give;
    }
  }
  if (kind === 'super' && t.rally) {
    P.health = P.maxHealth; P.shield = P.maxShield;
    for (const k of ['grenade', 'melee']) P.cd[k] = Math.max(0, P.cd[k] - P.cdMax[k] * Math.min(1, FX.rally.refund * t.rally));
  }
}
export function fxPickup(P, t) { if (t.scrounge) P.healPct(Math.min(1, FX.scrounge.heal * t.scrounge)); }
export function fxOrbOpened(t) { if (t.firework) { const S = state(); S.fireworks = Math.min(CAPS.fireworks, S.fireworks + fireworkCount(t.firework)); } }

/** Per frame. */
export function fxTick(P, t) {
  const S = state();
  if (S.scene !== G.scene) { // a new arena: nothing carries across
    for (const o of [...S.zones, ...S.motes]) drop(o);
    S.zones = []; S.motes = []; S.delayed = []; S.dots.clear(); S.marks.clear(); S.bombs.clear(); S.scene = G.scene; S.last = G.time;
  }
  const dt = Math.max(0, Math.min(0.1, G.time - S.last));
  S.last = G.time; S.procs = 0; G.mission.fxTotals = t;
  if (P.dead) return;

  if (t.regen && P.health < P.maxHealth) P.health = Math.min(P.maxHealth, P.health + P.maxHealth * FX.regen.per * t.regen * dt);

  if (S.delayed.length) {
    const due = S.delayed.filter((d) => d.at <= G.time);
    if (due.length) { S.delayed = S.delayed.filter((d) => d.at > G.time); for (const d of due) d.fn(); }
  }
  for (const [e, d] of S.dots) {
    if (!e.alive || G.time >= d.until) { S.dots.delete(e); continue; }
    if (G.time >= d.next) { d.next = G.time + 0.5; dealDamage(e, d.perSec * 0.5, { element: d.element, source: 'perk', pos: e.center(_c).clone() }); }
  }
  for (let i = S.zones.length - 1; i >= 0; i--) {
    const z = S.zones[i];
    if (G.time >= z.until) { drop(z); S.zones.splice(i, 1); continue; }
    if (z.kind === 'gas' && G.time >= z.next) {
      z.next = G.time + 0.5;
      sparks(z.pos.clone().setY(z.pos.y + 0.2), ELEMENTS.solar.hex, 6, z.r, 0.12, 0.5);
      for (const x of enemiesNear(z.pos, z.r, 12)) dealDamage(x, z.perSec * 0.5 * (x.isBoss ? FX.bossShare : 1), { raw: true, element: 'solar', source: 'perk', pos: centre(x), burn: 0.6 });
    }
  }
  for (let i = S.motes.length - 1; i >= 0; i--) {
    const m = S.motes[i];
    m.mesh.rotation.y += dt * 3;
    const d = m.pos.distanceTo(_c.copy(P.pos).setY(P.pos.y + 0.8));
    if (d < FX.mote.pull && d > 0.01) m.pos.addScaledVector(_c.sub(m.pos).normalize(), Math.min(d, 9 * dt));
    m.mesh.position.copy(m.pos);
    const taken = d < FX.mote.grab;
    if (taken) P.healPct(Math.min(1, FX.mote.heal * (t.mote || 1)));
    if (taken || G.time >= m.until) { drop(m); S.motes.splice(i, 1); }
  }
  if (t.comet) {
    if (!P.onGround) S.fall = Math.max(S.fall, -P.vel.y);
    else if (!S.onGround) {
      if (S.fall >= FX.comet.fall) {
        const at = P.pos.clone().setY(P.pos.y + 0.4);
        ringFx(P.pos.clone().setY(P.pos.y + 0.1), FX.comet.radius, ELEMENTS.solar.hex, 0.45);
        for (const x of enemiesNear(at, FX.comet.radius, 12)) { if (!x.isGuardian) x.stagger?.(0.8); dealDamage(x, hpDamage(FX.comet.hp * t.comet, x.maxHp || 100, !!x.isBoss), { raw: true, element: 'solar', source: 'perk', pos: centre(x) }); }
      }
      S.fall = 0;
    }
  }
  S.onGround = P.onGround;
  if (t.grove) {
    S.still = Math.hypot(P.vel.x, P.vel.z) < 0.3 && P.onGround ? S.still + dt : 0;
    if (S.still >= FX.grove.still) {
      P.healPct(FX.grove.heal * t.grove * dt);
      if (G.time >= S.groveRing) { S.groveRing = G.time + 0.8; ringFx(P.pos.clone().setY(P.pos.y + 0.1), FX.grove.radius * 0.5, 0x7dff9b, 0.8); }
    }
  }
  if (t.freshMag) {
    for (const w of P.weapons) {
      if (S.reloading.get(w) && !w.reloading && w.ammo > 0) S.fresh.set(w, FX.freshMag.hits);
      S.reloading.set(w, !!w.reloading);
    }
  }
  if (S.fireworks > 0 && G.time >= S.fireworkAt) {
    const near = enemiesNear(P.pos, FX.firework.range, 12);
    if (near.length) {
      const x = near[Math.floor(Math.random() * near.length)];
      S.fireworks--; S.fireworkAt = G.time + FX.firework.gap;
      const to = centre(x);
      arc(P.pos.clone().setY(P.pos.y + 2.5), to, [0xff6fae, 0x6fd6ff, 0xffd95e][S.fireworks % 3], 0.05);
      sparks(to, 0xffd95e, 4, 4, 0.08, 0.35);
      dealDamage(x, hpDamage(FX.firework.hp, x.maxHp || 100, !!x.isBoss), { raw: true, element: 'solar', source: 'perk', pos: to });
    }
  }
}
