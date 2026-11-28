// U36 The Anarchy Protocol: the three props the mission adds (built by js/mechanics.js from the layout, driven by js/anarchy-driver.js).
// Capacitor Pylon: a tall Cabal column with a shootable arc node, ringed by a shrinking charge band. Mag-Lift pad: a floor disc with a light column that
// rises while it charges. Overload Zone: a floor tile that fills with orange-red light, then detonates.
import * as THREE from 'three';

const METAL = 0x4d443d, HAZ = 0xffa31a, ARC = 0x7fd8ff, RED = 0xff4a1c;
export const POL = { blue: 0x4ab0ff, orange: 0xff8a2a }; // H47: the boss pylons' polarity colours
const bm = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: o.op != null, opacity: o.op ?? 1, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !o.add, fog: o.fog ?? true, side: o.side ?? THREE.FrontSide });

/** A Capacitor Pylon at floor point p. `hit` is the shootable node. set(state): 0 idle, 1 charged, 2 failing. */
export function buildPylon(p, segI, i) {
  const g = new THREE.Group();
  g.position.set(p[0], p[1], p[2]);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 0.5, 8), bm(METAL));
  base.position.y = 0.25;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 3.1, 8), bm(0x3a332e));
  col.position.y = 2.0;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.18, 12), bm(HAZ));
  band.position.y = 1.2;
  const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), bm(0x2a3a44));
  node.position.y = 4.1;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 8), bm(ARC, { op: 0, add: true, fog: false }));
  glow.position.y = 4.1;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.95, 32), bm(ARC, { op: 0, add: true, side: THREE.DoubleSide, fog: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
  const hit = new THREE.Mesh(new THREE.SphereGeometry(1.35, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 4.1;
  g.add(base, col, band, node, glow, ring, hit);
  const S = { p: new THREE.Vector3(p[0], p[1], p[2]), group: g, node, glow, ring, band, hit, state: 0, seg: segI, i, flash: 0 };
  return S;
}
/** state: 0 idle, 1 charged (steady), 2 failing (flicker); `age01` 0..1 of the charge used (the ring shrinks). `pol` ('blue' | 'orange') tints a boss pylon (H47). */
export function setPylon(S, state, age01, t, pol = null) {
  S.state = state;
  const hue = pol ? POL[pol] : ARC;
  const flick = state === 2 ? (Math.sin(t * 28) > 0 ? 1 : 0.25) : 1;
  S.glow.material.opacity = state ? 0.5 * flick + S.flash * 0.4 : (pol ? 0.16 : 0) + S.flash * 0.5;
  S.glow.material.color.setHex(hue); S.ring.material.color.setHex(hue);
  S.node.material.color.setHex(state ? (pol ? hue : 0xbff4ff) : pol ? (pol === 'blue' ? 0x1d4466 : 0x66370f) : 0x2a3a44);
  S.band.material.color.setHex(state || pol ? hue : HAZ);
  S.ring.material.opacity = state ? 0.6 * flick : pol ? 0.12 : 0;
  S.ring.scale.setScalar(Math.max(0.15, 1 - age01 * 0.85));
  S.glow.scale.setScalar(1 + (state ? Math.sin(t * 6) * 0.08 : 0));
}

/** Surge: the bright orb that circles the boss pylons (H47). Returns { mesh, trail }; place it with surgeOrb(). */
export function buildSurgeOrb() {
  const g = new THREE.Group();
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), bm(0xffffff, { op: 0.95, add: true, fog: false }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), bm(0xbff4ff, { op: 0.35, add: true, fog: false }));
  g.add(orb, halo);
  g.visible = false;
  return { group: g, orb, halo };
}
/** Put the orb on its lap: pts are the pylon node positions in loop order; `phase` 0..1 is the lap (the orb is on pylon k at (k + 0.5) / n). */
export function surgeOrb(O, pts, phase, on, t) {
  O.group.visible = on;
  if (!on) return;
  const n = pts.length, f = ((phase * n - 0.5) % n + n) % n, i = Math.floor(f), k = f - i, a = pts[i], b = pts[(i + 1) % n];
  O.group.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 1.2, a.z + (b.z - a.z) * k);
  O.halo.scale.setScalar(1 + Math.sin(t * 20) * 0.15);
}

/** Valk-9's shield bubble (H47): visible while he is shielded, it flickers as it fails and shatters when shorted. Added to his model group. */
export function buildBubble(h) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), bm(0x7fd8ff, { op: 0.0, add: true, side: THREE.DoubleSide, fog: false }));
  m.scale.set(h * 0.62, h * 0.78, h * 0.62);
  m.position.y = h * 0.66;
  return m;
}
/** up: shield up (true) or down. `flash` 0..1 is a brief burst when it comes down. */
export function setBubble(m, up, t, flash = 0) {
  m.visible = up || flash > 0.01;
  m.material.opacity = up ? 0.16 + 0.07 * Math.sin(t * 5) : flash * 0.5;
  m.rotation.y = t * 0.5;
}

/** A Mag-Lift pad at floor point p. */
export function buildLiftPad(p, radius) {
  const g = new THREE.Group();
  g.position.set(p[0], p[1], p[2]);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.14, 24), bm(0x2b2827));
  disc.position.y = 0.07;
  const rim = new THREE.Mesh(new THREE.RingGeometry(radius * 0.86, radius, 32), bm(HAZ, { side: THREE.DoubleSide }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.16;
  const fill = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.84, 32), bm(ARC, { op: 0, add: true, side: THREE.DoubleSide, fog: false }));
  fill.rotation.x = -Math.PI / 2; fill.position.y = 0.17;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.6, radius * 0.85, 9, 16, 1, true), bm(ARC, { op: 0, add: true, side: THREE.DoubleSide, fog: false }));
  beam.position.y = 4.6;
  g.add(disc, rim, fill, beam);
  return { p: new THREE.Vector3(p[0], p[1], p[2]), group: g, rim, fill, beam, state: 'cold' };
}
export function setLiftPad(L, state, t) {
  L.state = state;
  const pulse = 0.55 + Math.sin(t * 14) * 0.25;
  L.fill.material.opacity = state === 'live' ? 0.65 : state === 'charging' ? 0.25 * pulse : 0;
  L.beam.material.opacity = state === 'live' ? 0.32 : state === 'charging' ? 0.12 * pulse : 0;
  L.rim.material.color.setHex(state === 'live' ? ARC : state === 'charging' ? 0xffe08a : HAZ);
}

/** An Overload Zone tile (centre p on the floor, w x d). */
export function buildZone(z) {
  const g = new THREE.Group();
  g.position.set(z.p[0], z.p[1], z.p[2]);
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(z.w, z.d), bm(0x2a1a14, { op: 0.9 }));
  tile.rotation.x = -Math.PI / 2; tile.position.y = 0.05;
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(z.w - 0.3, z.d - 0.3), bm(RED, { op: 0, add: true, side: THREE.DoubleSide, fog: false }));
  fill.rotation.x = -Math.PI / 2; fill.position.y = 0.07;
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(z.w, 0.02, z.d)), new THREE.LineBasicMaterial({ color: HAZ, fog: false }));
  frame.position.y = 0.09;
  const blast = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(z.w, z.d) * 0.5, Math.min(z.w, z.d) * 0.6, 6, 16, 1, true), bm(0xffd27a, { op: 0, add: true, side: THREE.DoubleSide, fog: false }));
  blast.position.y = 3;
  g.add(tile, fill, frame, blast);
  return { spec: z, group: g, fill, blast, frame, state: 'idle', flashed: false };
}
export function setZone(Z, st, t) {
  Z.state = st.s;
  const warn = st.s === 'charging' ? 0.15 + st.k * 0.6 + Math.sin(t * (10 + st.k * 24)) * 0.1 * st.k : 0;
  Z.fill.material.opacity = st.s === 'burst' ? 0.6 : warn;
  Z.blast.material.opacity = st.s === 'burst' ? 0.22 : 0;
  Z.frame.material.color.setHex(st.s === 'idle' ? HAZ : RED);
}

/** The Foundry's reactor core behind Valk-9 (H47): a big glowing sphere in its frame that brightens with the charged pylons and burns white in a Meltdown window. */
export function buildReactor(p) {
  const g = new THREE.Group();
  g.position.set(p[0], p[1], p[2]);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), bm(0x3a6a9a, { fog: false }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(4.4, 16, 10), bm(ARC, { op: 0.15, add: true, fog: false }));
  const rings = [0, 1].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(4.2 + i * 0.9, 0.18, 6, 28), bm(ARC, { op: 0.8, add: true, fog: false })); r.rotation.y = Math.PI / 2; g.add(r); return r; });
  g.add(core, halo);
  return { group: g, core, halo, rings };
}
/** charge01: how many pylons are live (0..1); hot: the shield is down (a window); melt: the Meltdown window. */
export function setReactor(R, charge01, hot, melt, t) {
  const k = Math.max(charge01, hot ? 1 : 0);
  R.core.material.color.setHex(melt && hot ? 0xffffff : hot ? 0xffb070 : 0x3a6a9a).lerp(new THREE.Color(0xbff4ff), melt && hot ? 0 : charge01 * 0.6);
  R.halo.material.opacity = 0.08 + 0.32 * k + Math.sin(t * 9) * 0.04 * k;
  R.halo.material.color.setHex(hot ? 0xff8a3a : ARC);
  R.rings[0].rotation.x = t * (0.4 + k * 2); R.rings[1].rotation.z = -t * (0.3 + k * 1.6);
  R.core.scale.setScalar(1 + 0.04 * Math.sin(t * 6) + 0.12 * k);
}

/** Red dust and embers drifting through the base (H47): one Points draw, wrapped round the player so it costs the same everywhere. */
export function buildEmbers(n = 160) {
  const pos = new Float32Array(n * 3), vel = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos.set([Math.random() * 80 - 40, Math.random() * 24 - 6, Math.random() * 80 - 40], i * 3); vel.set([(Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 1.4, (Math.random() - 0.5) * 0.8], i * 3); }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xff7a3a, size: 0.16, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
  pts.frustumCulled = false;
  return { pts, vel, n, ready: false };
}
export function stepEmbers(E, dt, c) {
  const pos = E.pts.geometry.attributes.position.array;
  for (let i = 0; i < E.n; i++) {
    const j = i * 3;
    if (!E.ready) { pos[j] += c.x; pos[j + 1] += c.y; pos[j + 2] += c.z; }
    pos[j] += (E.vel[j] + Math.sin(i + pos[j + 1] * 0.3) * 0.3) * dt; pos[j + 1] += E.vel[j + 1] * dt; pos[j + 2] += E.vel[j + 2] * dt;
    if (pos[j] - c.x > 40) pos[j] -= 80; else if (pos[j] - c.x < -40) pos[j] += 80;
    if (pos[j + 2] - c.z > 40) pos[j + 2] -= 80; else if (pos[j + 2] - c.z < -40) pos[j + 2] += 80;
    if (pos[j + 1] - c.y > 18) pos[j + 1] -= 24; else if (pos[j + 1] - c.y < -6) pos[j + 1] += 24;
  }
  E.ready = true;
  E.pts.geometry.attributes.position.needsUpdate = true;
}
