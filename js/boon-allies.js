// U39 Relics: the things that fight beside a Guardian (turret, drones, blades, Taken shades) and how a fireteam sees them.
// Damage is decided on the owner's machine, like every boon. Teammates get a small snapshot a few times a second and draw
// copies from it, so nothing has to be simulated twice and nothing can drift apart.
import * as THREE from 'three';
import { G } from './state.js';
import { ringFx, sparks, tracer, lightning } from './effects.js';
import { dealDamage, enemiesNear } from './game.js';
import { groundAt } from './colliders.js';
import { hasLOS } from './physics.js';
import { net } from './net.js';
import { sendFx, fxTracer, remotes } from './coop.js';
import { RELIC, BOLTS, hpDamage, stacked, swarmCount, bladeCount, shadeCap, bladeHit, bladeBossHit, FX } from './proc.js';

const v = () => new THREE.Vector3();
const centre = (e) => e.center(v());

/** A hit made by something that fights for you: a share of the target's health. Its kills set off your on-kill boons (`ally`). */
export function allyStrike(e, share, element) {
  if (!e.alive || e.isGuardian) return;
  const mult = 1 + RELIC.arsenal.mult * (G.mission.boonState.allies?.arsenal || 0); // U40: Warmind's Arsenal
  dealDamage(e, hpDamage(share, e.maxHp || 100, !!e.isBoss) * mult, { raw: true, element, source: 'perk', companion: true, ally: true, pos: centre(e) });
}
let boltFrom = 0, bolts = 0;
/** A boon's lightning arc. A full inventory can ask for dozens in a frame, so only so many are drawn at once. */
export function arc(a, b, color, width) {
  if (G.time - boltFrom > BOLTS.window || G.time < boltFrom) { boltFrom = G.time; bolts = 0; }
  if (bolts < BOLTS.max) { bolts++; lightning(a, b, color, width); }
}
const shot = (a, b, color) => { tracer(a, b, color, 0.035, 0.09); fxTracer(a, b, color); };
/** The nearest enemy within `range` that `from` can see. */
function target(from, range) {
  for (const e of enemiesNear(from, range, 6)) if (!e.isGuardian && hasLOS(from, centre(e))) return e;
  return null;
}

// ---------- looks (shared geometry and materials; a copy on a teammate's screen uses the same builder) ----------
const basic = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
let kit = null;
function parts() {
  return (kit ||= {
    box: new THREE.BoxGeometry(1, 1, 1), orb: new THREE.OctahedronGeometry(1, 0), body: new THREE.CapsuleGeometry(0.34, 0.9, 3, 8),
    metal: basic(0x6b6f7a), gold: basic(0xffc94d), drone: basic(0x9fe8ff), blade: basic(0xe8f4ff, 0.85), shade: basic(0x1b2430, 0.6), eye: basic(0x7ff6ff),
  });
}
function piece(g, geo, mat, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m);
  return m;
}
export function buildUnit(kind) {
  const K = parts(), g = new THREE.Group();
  g.userData.ally = kind;
  if (kind === 'turret') {
    piece(g, K.box, K.metal, 0.62, 0.14, 0.62, 0, 0.07, 0);
    piece(g, K.box, K.metal, 0.16, 0.7, 0.16, 0, 0.48, 0);
    piece(g, K.box, K.gold, 0.42, 0.3, 0.42, 0, 0.98, 0);
    piece(g, K.box, K.metal, 0.12, 0.12, 0.55, 0, 0.98, 0.4);
  } else if (kind === 'drone') {
    piece(g, K.orb, K.drone, 0.16, 0.12, 0.16);
    piece(g, K.box, K.metal, 0.46, 0.03, 0.08);
  } else if (kind === 'blade') {
    piece(g, K.box, K.blade, 0.12, 0.05, 0.7);
    piece(g, K.box, K.gold, 0.2, 0.08, 0.14, 0, 0, -0.34);
  } else if (kind === 'shade') {
    const body = new THREE.Mesh(K.body, K.shade); body.position.y = 0.95; g.add(body);
    piece(g, K.orb, K.shade, 0.24, 0.24, 0.24, 0, 1.85, 0);
    piece(g, K.box, K.eye, 0.22, 0.05, 0.05, 0, 1.86, 0.2);
    piece(g, K.box, K.shade, 0.9, 0.13, 0.13, 0, 1.3, 0);
  }
  return g;
}
function ringMesh(r, color) {
  const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.1, r - 0.18), r, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.08;
  return m;
}
export const ZONE_COLORS = { mine: 0x5fd3ff, banner: 0xffc94d, gas: 0xff8b2b, wake: 0xff6a2a, well: 0xb06cff };
/** A ground zone's look: a ring, plus a banner pole or a flame or a void core by kind. */
export function buildZone(kind, r) {
  const K = parts(), g = new THREE.Group(), color = ZONE_COLORS[kind] ?? 0xffffff;
  g.userData.zone = kind;
  g.add(ringMesh(r, color));
  if (kind === 'banner') {
    piece(g, K.box, K.metal, 0.09, 2.6, 0.09, 0, 1.3, 0);
    piece(g, K.box, K.gold, 0.9, 0.7, 0.04, 0.48, 2.2, 0);
  } else if (kind === 'wake') {
    piece(g, K.orb, basic(color, 0.6), 0.24, 0.5, 0.24, 0, 0.35, 0);
  } else if (kind === 'well') {
    piece(g, K.orb, basic(0x2a1048, 0.9), 0.55, 0.55, 0.55, 0, 1.1, 0);
  }
  return g;
}
/** Takes a zone or unit out of the scene. Only the ring and one-off materials are its own; the shared kit stays. */
export function removeMesh(m) {
  m.removeFromParent();
  const K = parts(), shared = new Set(Object.values(K));
  m.traverse((x) => { if (x.geometry && !shared.has(x.geometry)) x.geometry.dispose(); if (x.material && !shared.has(x.material)) x.material.dispose(); });
}

// ---------- the owner's side ----------
export const newAllyState = () => ({ scene: null, sentry: null, spite: null, arsenal: 0, drones: [], blades: [], shades: [], spin: 0, hitAt: new Map() });
function state() { return (G.mission.boonState.allies ||= { ...newAllyState(), scene: G.scene }); }
function clear(A) {
  for (const x of [A.sentry, A.spite, ...A.drones, ...A.blades, ...A.shades]) if (x) removeMesh(x.mesh);
  A.sentry = null; A.spite = null; A.drones = []; A.blades = []; A.shades = []; A.hitAt.clear();
}
const spawn = (kind, pos, extra = {}) => { const mesh = buildUnit(kind); mesh.position.copy(pos); G.scene.add(mesh); return { mesh, ...extra }; };
/** Keeps a list of orbiting units at the wanted size. */
function resize(list, n, kind, at) {
  while (list.length < n) list.push(spawn(kind, at, { next: G.time + 0.4 + list.length * 0.3 }));
  while (list.length > n) removeMesh(list.pop().mesh);
}
function deploySentry(A, P) {
  if (A.sentry) removeMesh(A.sentry.mesh);
  const f = P.getForward(v()).setY(0).normalize(), at = P.pos.clone().addScaledVector(f, 1.2);
  at.x -= f.z * 2.4; at.z += f.x * 2.4; // off to the right, clear of the crosshair
  if (!hasLOS(P.pos.clone().setY(P.pos.y + 1), at.clone().setY(P.pos.y + 1))) at.copy(P.pos);
  at.y = groundAt(at.x, at.z);
  if (Math.abs(at.y - P.pos.y) > 2) at.y = P.pos.y; // on a ledge or a platform: stay with the Guardian
  A.sentry = spawn('turret', at, { next: G.time + 0.6, born: G.time, wave: G.mission.wave ?? 0 });
  ringFx(at.clone().setY(at.y + 0.1), 1.4, 0xffc94d, 0.5);
}
/** A Taken shade rises where an elite fell. */
export function raiseShade(t, at) {
  const A = state(), cap = shadeCap(t.echo);
  if (!cap) return null;
  while (A.shades.length >= cap) removeMesh(A.shades.shift().mesh);
  const p = at.clone(); p.y = groundAt(p.x, p.z);
  if (Math.abs(p.y - at.y) > 2) p.y = at.y;
  const s = spawn('shade', p, { until: G.time + RELIC.echo.secs, next: G.time + 0.8 });
  A.shades.push(s);
  ringFx(p.clone().setY(p.y + 0.1), 2, 0x7ff6ff, 0.7);
  return s;
}
/** U40 Spite Turret: a small turret that stays a few seconds where you were hit. */
export function deploySpite(P) {
  const A = state();
  if (A.spite) removeMesh(A.spite.mesh);
  const at = P.pos.clone(); at.x += (Math.random() - 0.5) * 2; at.z += (Math.random() - 0.5) * 2;
  at.y = groundAt(at.x, at.z); if (Math.abs(at.y - P.pos.y) > 2) at.y = P.pos.y;
  A.spite = spawn('turret', at, { next: G.time + 0.4, until: G.time + RELIC.spite.secs });
  A.spite.mesh.scale.setScalar(0.65);
}
/** Per frame, for the local Guardian. */
export function allyTick(P, t, dt) {
  const A = state();
  if (A.scene !== G.scene) { clear(A); A.scene = G.scene; }
  if (P.dead) return;
  A.spin += dt;
  // Sentry Frame: one turret, redeployed each wave (or when left far behind, or after a while outside wave modes)
  const S = RELIC.sentry;
  if (t.sentry) {
    const s = A.sentry, wave = G.mission.wave ?? 0;
    if (!s || s.wave !== wave || s.mesh.position.distanceTo(P.pos) > S.leash || (!wave && G.time - s.born > S.redeploy)) deploySentry(A, P);
    const u = A.sentry;
    if (G.time >= u.next) {
      const from = u.mesh.position.clone().setY(u.mesh.position.y + 1), e = target(from, S.range);
      u.next = G.time + (e ? S.gap : 0.25);
      if (e) { const to = centre(e); u.mesh.lookAt(to.x, u.mesh.position.y, to.z); shot(from, to, 0xffc94d); allyStrike(e, stacked(S.hp, S.step, t.sentry), 'kinetic'); }
    }
  } else if (A.sentry) { removeMesh(A.sentry.mesh); A.sentry = null; }
  A.arsenal = t.arsenal || 0;
  const V = RELIC.spite, st = A.spite;
  if (st && (G.time >= st.until || !t.spite)) { removeMesh(st.mesh); A.spite = null; }
  else if (st && G.time >= st.next) {
    const from = st.mesh.position.clone().setY(st.mesh.position.y + 0.7), e = target(from, V.range);
    st.next = G.time + (e ? V.gap : 0.25);
    if (e) { const to = centre(e); st.mesh.lookAt(to.x, st.mesh.position.y, to.z); shot(from, to, 0xff8a6a); allyStrike(e, stacked(V.hp, V.step, t.spite), 'kinetic'); }
  }
  // Ghost Swarm
  const W = RELIC.swarm;
  resize(A.drones, swarmCount(t.swarm || 0), 'drone', P.pos);
  A.drones.forEach((d, i) => {
    const a = A.spin * 0.9 + (i / A.drones.length) * Math.PI * 2;
    d.mesh.position.set(P.pos.x + Math.cos(a) * W.orbit, P.pos.y + 2.15 + Math.sin(A.spin * 2 + i) * 0.1, P.pos.z + Math.sin(a) * W.orbit);
    d.mesh.rotation.y = -a;
    if (G.time < d.next) return;
    const e = target(d.mesh.position, W.range);
    d.next = G.time + (e ? W.gap : 0.3);
    if (e) { shot(d.mesh.position.clone(), centre(e), 0x9fe8ff); allyStrike(e, W.hp, 'arc'); }
  });
  // Orbit Blades
  const B = RELIC.blades;
  resize(A.blades, bladeCount(t.blades || 0), 'blade', P.pos);
  A.blades.forEach((b, i) => {
    const a = A.spin * B.spin + (i / A.blades.length) * Math.PI * 2;
    b.mesh.position.set(P.pos.x + Math.cos(a) * B.orbit, P.pos.y + 1, P.pos.z + Math.sin(a) * B.orbit);
    b.mesh.rotation.y = -a;
  });
  if (A.blades.length) {
    const mid = P.pos.clone().setY(P.pos.y + 1);
    for (const e of enemiesNear(mid, B.orbit + B.reach, 12)) {
      if (e.isGuardian || (A.hitAt.get(e) || 0) > G.time) continue;
      const c = centre(e);
      A.hitAt.set(e, G.time + B.gap);
      sparks(c, 0xe8f4ff, 2, 4, 0.06, 0.2);
      allyStrike(e, e.isBoss ? bladeBossHit(t.blades) / FX.bossShare : bladeHit(t.blades), 'kinetic'); // allyStrike takes the boss cut; undo it so a boss takes bladeBossHit
    }
    if (A.hitAt.size > 60) for (const [e, at] of A.hitAt) if (at <= G.time) A.hitAt.delete(e);
  }
  // Echo of Oryx: shades walk to the nearest enemy and strike it
  const E = RELIC.echo;
  for (let i = A.shades.length - 1; i >= 0; i--) {
    const s = A.shades[i], p = s.mesh.position;
    if (G.time >= s.until) { sparks(p.clone().setY(p.y + 1), 0x7ff6ff, 20, 4, 0.08, 0.5); removeMesh(s.mesh); A.shades.splice(i, 1); continue; }
    const e = enemiesNear(p, E.range, 8).find((x) => !x.isGuardian);
    const goal = e ? e.pos : P.pos, dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz);
    if (p.distanceTo(P.pos) > E.range) { p.copy(P.pos); continue; }
    if (d > 0.01) s.mesh.rotation.y = Math.atan2(dx, dz);
    const near = e ? d <= E.reach + e.radius : d <= 3;
    if (!near && d > 0.01) {
      const step = Math.min(d, E.speed * dt);
      p.x += (dx / d) * step; p.z += (dz / d) * step;
    }
    const floor = groundAt(p.x, p.z), want = Math.abs(floor - goal.y) < 2.5 ? floor : goal.y; // follow terrain, or climb to a target on a platform
    p.y += Math.max(-9 * dt, Math.min(9 * dt, want - p.y));
    if (e && near && G.time >= s.next) {
      s.next = G.time + E.gap;
      const c = centre(e);
      if (c.distanceTo(p.clone().setY(c.y)) <= E.reach + e.radius + 0.2) { sparks(c, 0x7ff6ff, 3, 4, 0.08, 0.25); allyStrike(e, E.hp, 'void'); }
    }
  }
}
export function clearAllies() { const A = G.mission?.boonState?.allies; if (A) clear(A); }

// ---------- the fireteam ----------
const r1 = (n) => Math.round(n * 10) / 10;
/** What teammates need to draw this Guardian's boon things. `zones`: [{kind, pos, r}]. */
export function snapshot(zones = []) {
  const A = G.mission?.boonState?.allies;
  const unit = (kind, m) => [kind, r1(m.position.x), r1(m.position.y), r1(m.position.z), r1(m.rotation.y)];
  return {
    z: zones.map((z) => [z.kind, r1(z.pos.x), r1(z.pos.y), r1(z.pos.z), r1(z.r)]),
    u: A ? [...(A.sentry ? [unit('turret', A.sentry.mesh)] : []), ...(A.spite ? [unit('turret', A.spite.mesh)] : []), ...A.shades.map((s) => unit('shade', s.mesh))] : [],
    o: A ? [A.drones.length, A.blades.length] : [0, 0],
  };
}
const isEmpty = (s) => !s.z.length && !s.u.length && !s.o[0] && !s.o[1];
let sentAt = 0, sentSomething = false;
/** Sends the snapshot a few times a second while there is anything to show, and once more when it empties. */
export function shareAllies(zones) {
  if (!net.active || G.time < sentAt) return;
  sentAt = G.time + 0.2;
  const s = snapshot(zones);
  if (isEmpty(s) && !sentSomething) return;
  sentSomething = !isEmpty(s);
  sendFx({ t: 'fx', k: 'bn', id: net.myId, ...s });
}
const copies = new Map(); // teammate id -> { scene, at, zones: [], units: [], drones: [], blades: [] }
const REMOTE_TTL = 1.5;
function dropCopy(id) {
  const c = copies.get(id);
  if (!c) return;
  for (const m of [...c.zones, ...c.units, ...c.drones, ...c.blades]) removeMesh(m);
  copies.delete(id);
}
/** Matches a list of meshes to a list of rows by kind, building and removing as needed. */
function match(list, rows, build, place) {
  while (list.length > rows.length) removeMesh(list.pop());
  rows.forEach((row, i) => {
    let m = list[i];
    if (!m || m.userData.row !== row[0]) {
      if (m) removeMesh(m);
      m = list[i] = build(row); m.userData.row = row[0]; place(m, row, true); G.scene.add(m);
    } else place(m, row, false);
  });
}
/** A teammate's snapshot arrived. */
export function showRemoteAllies(msg) {
  if (!G.scene || !msg.id || msg.id === net.myId) return;
  let c = copies.get(msg.id);
  if (c && c.scene !== G.scene) { dropCopy(msg.id); c = null; }
  if (isEmpty(msg)) { dropCopy(msg.id); return; }
  if (!c) copies.set(msg.id, (c = { scene: G.scene, at: 0, zones: [], units: [], drones: [], blades: [] }));
  c.at = G.time;
  match(c.zones, msg.z.map((z) => [`${z[0]}:${z[4]}`, ...z]), (row) => buildZone(row[1], row[5]), (m, row) => m.position.set(row[2], row[3], row[4]));
  match(c.units, msg.u, (row) => buildUnit(row[0]), (m, row, fresh) => {
    const to = (m.userData.to ||= v()).set(row[1], row[2], row[3]);
    if (fresh) m.position.copy(to);
    m.rotation.y = row[4];
  });
  const orbiting = (list, n, kind) => match(list, Array.from({ length: n }, () => [kind]), () => buildUnit(kind), () => {});
  orbiting(c.drones, msg.o[0], 'drone');
  orbiting(c.blades, msg.o[1], 'blade');
}
/** Per frame: teammates' drones and blades circle their avatar, shades glide to where they were last reported, stale copies go. */
export function remoteTick(dt) {
  for (const [id, c] of copies) {
    if (c.scene !== G.scene || G.time - c.at > REMOTE_TTL || G.time < c.at - 1) { dropCopy(id); continue; }
    for (const m of c.units) if (m.userData.to) m.position.lerp(m.userData.to, Math.min(1, dt * 10));
    const r = remotes.get(id);
    const circle = (list, radius, speed, y) => list.forEach((m, i) => {
      m.visible = !!r && !r.dead;
      if (!r) return;
      const a = G.time * speed + (i / list.length) * Math.PI * 2;
      m.position.set(r.pos.x + Math.cos(a) * radius, r.pos.y + y, r.pos.z + Math.sin(a) * radius);
      m.rotation.y = -a;
    });
    circle(c.drones, RELIC.swarm.orbit, 0.9, 2.15);
    circle(c.blades, RELIC.blades.orbit, RELIC.blades.spin, 1);
  }
}
export const remoteCopies = () => copies;
export function clearRemoteAllies() { for (const id of [...copies.keys()]) dropCopy(id); }
