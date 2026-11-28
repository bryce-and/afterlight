// U36 The Anarchy Protocol: the three props the mission adds (built by js/mechanics.js from the layout, driven by js/anarchy-driver.js).
// Capacitor Pylon: a tall Cabal column with a shootable arc node, ringed by a shrinking charge band. Mag-Lift pad: a floor disc with a light column that
// rises while it charges. Overload Zone: a floor tile that fills with orange-red light, then detonates.
import * as THREE from 'three';

const METAL = 0x4d443d, HAZ = 0xffa31a, ARC = 0x7fd8ff, RED = 0xff4a1c;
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
/** state: 0 idle, 1 charged (steady), 2 failing (flicker); `age01` 0..1 of the charge used (the ring shrinks). */
export function setPylon(S, state, age01, t) {
  S.state = state;
  const flick = state === 2 ? (Math.sin(t * 28) > 0 ? 1 : 0.25) : 1;
  S.glow.material.opacity = state ? 0.5 * flick + S.flash * 0.4 : S.flash * 0.5;
  S.node.material.color.setHex(state ? 0xbff4ff : 0x2a3a44);
  S.band.material.color.setHex(state ? ARC : HAZ);
  S.ring.material.opacity = state ? 0.6 * flick : 0;
  S.ring.scale.setScalar(Math.max(0.15, 1 - age01 * 0.85));
  S.glow.scale.setScalar(1 + (state ? Math.sin(t * 6) * 0.08 : 0));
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
  Z.fill.material.opacity = st.s === 'burst' ? 0.95 : warn;
  Z.blast.material.opacity = st.s === 'burst' ? 0.5 : 0;
  Z.frame.material.color.setHex(st.s === 'idle' ? HAZ : RED);
}
