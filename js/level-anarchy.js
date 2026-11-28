// U36 "The Anarchy Protocol": the exotic mission map (static geometry only). A Golden Age substation under Meridian Bay, Mars, taken over by the Cabal.
// One linear path in five parts: The Relay Yard (encounter: Capacitor Pylons), The Rising Span (Mag-Lift climb), The Switchyard (encounter: pylons and
// Overload Zones), The Gantry Span (Mag-Lift climb, a hot landing) and The Foundry (Valk-9). Pylons, lifts and zones are built by js/mechanics.js from
// ANARCHY_LAYOUT (rules: anarchy-mission-rules.js); this file builds terrain, walls, roofs, platforms, decor and lights.
//
// HOW IT WORKS (same as the Whisper): every walkable surface is TERRAIN (plateaus), ground between them is 0 and `voidBelow: 1` makes it a void.
// THE LIFTS. Each hop climbs LIFT_RISE (8 m), more than any class jump rises (js/jump-reach.js: about 5.1 m at Mobility 50 plus a margin), and is LIFT_GAP
// (28 m) across, so a jump or glide never skips a lift. A glide only loses height; a jump cannot gain 8 m. The tests prove this with js/jump-reach.js.
import * as THREE from 'three';
import { bestRise, REACH_MOBILITY, RISE_MARGIN } from './jump-reach.js';
import { LIFT, liftVelocity, liftPeak } from './anarchy-mission-rules.js';

export const LIFT_RISE = 8, LIFT_GAP = 28;
const EDGE = 0.12;
const Y0 = 10;                                  // The Relay Yard floor
const Y1 = Y0 + 3 * LIFT_RISE;                  // The Switchyard floor (34)
const Y2 = Y1 + 3 * LIFT_RISE;                  // The Foundry floor (58)

// Palette: Cabal armour, hazard orange, Golden Age concrete, arc blue
const CAB = 0x8a7a68, CAB2 = 0x6a5d50, CAB3 = 0x52483f, DECK = 0x4a423b, CONC = 0xb9ab92, HAZ = 0xffa31a, ARC = 0x7fd8ff, RED = 0xff4a1c, GLASS = 0x3d4f5c;

// ---------------------------------------------------------------------------------------------------------------------------------
// Footholds (data first, so tests can check the route without building anything)
// ---------------------------------------------------------------------------------------------------------------------------------
export const PL = new Map(); // id -> { id, seg, x0, x1, z0, z1, top }
const plat = (id, seg, x0, x1, z0, z1, top) => { if (PL.has(id)) throw new Error('duplicate foothold ' + id); PL.set(id, { id, seg, x0, x1, z0, z1, top }); };
plat('yard', 'yard', -1, 57, -23, 23, Y0);
plat('t1', 'span1', 56.5, 70.5, -3, 3, Y0);
// span 1 (climbs 8, 8, 8)
plat('s1a', 'span1', 70, 82, -6, 6, Y0);
plat('s1b', 'span1', 98, 112, -6, 6, Y0 + LIFT_RISE);
plat('s1c', 'span1', 126, 140, -6, 6, Y0 + 2 * LIFT_RISE);
plat('s1d', 'span1', 154, 170, -6, 6, Y1);
plat('t2', 'relay', 169.5, 190.5, -3, 3, Y1);
plat('relay', 'relay', 190, 250, -23, 23, Y1);
plat('t3', 'span2', 249.5, 263.5, -3, 3, Y1);
// span 2 (climbs 8, 8, 8)
plat('s2a', 'span2', 263, 275, -6, 6, Y1);
plat('s2b', 'span2', 291, 305, -6, 6, Y1 + LIFT_RISE);
plat('s2c', 'span2', 319, 333, -6, 6, Y1 + 2 * LIFT_RISE);
plat('s2d', 'span2', 347, 363, -6, 6, Y2);
plat('t4', 'foundry', 362.5, 383.5, -3, 3, Y2);
plat('foundry', 'foundry', 383, 449, -27, 27, Y2);

/** The lift hops: from a pad on a platform to an arrival point on the next one (the arrival is where the arc ends). */
const pad = (id, dx, z = 0) => { const p = PL.get(id); return [dx, p.top, z]; };
export const LIFTS = {
  span1: [
    { id: 'l1a', p: pad('s1a', 79), to: [101, Y0 + LIFT_RISE, 0], period: 9, phase: 0, from: 's1a', dest: 's1b' },
    { id: 'l1b', p: pad('s1b', 109), to: [129, Y0 + 2 * LIFT_RISE, 0], period: 9, phase: 3, from: 's1b', dest: 's1c' },
    { id: 'l1c', p: pad('s1c', 137), to: [157, Y1, 0], period: 9, phase: 6, from: 's1c', dest: 's1d' },
  ],
  span2: [
    { id: 'l2a', p: pad('s2a', 272), to: [294, Y1 + LIFT_RISE, 0], period: 9, phase: 1.5, from: 's2a', dest: 's2b' },
    { id: 'l2b', p: pad('s2b', 302), to: [322, Y1 + 2 * LIFT_RISE, 0], period: 9, phase: 4.5, from: 's2b', dest: 's2c' },
    { id: 'l2c', p: pad('s2c', 330), to: [350, Y2, 0], period: 9, phase: 7.5, from: 's2c', dest: 's2d' },
  ],
};
// Overload Zones: the Switchyard's centre, the hot landing on the Gantry Span, and the Foundry floor
const zone = (x, y, z, w, d, period, phase) => ({ p: [x, y, z], w, d, period, phase });
export const ZONES = {
  relay: [zone(212, Y1, -9, 8, 8, 8, 0), zone(222, Y1, 9, 8, 8, 8, 2.7), zone(234, Y1, -6, 8, 8, 8, 5.3)],
  span2: [zone(324, Y1 + 2 * LIFT_RISE, -3, 5, 5, 8, 2)],
  foundry: [zone(404, Y2, -9, 9, 9, 8, 0), zone(416, Y2, 9, 9, 9, 8, 2.7), zone(428, Y2, -9, 9, 9, 8, 5.3)],
};
const at = (id, fx = 0.5, fz = 0.5) => { const p = PL.get(id); return [Math.round((p.x0 + (p.x1 - p.x0) * fx) * 100) / 100, p.top, Math.round((p.z0 + (p.z1 - p.z0) * fz) * 100) / 100]; };

function terrainFeatures() {
  return [...PL.values()].map((p) => ({ type: 'plateau', x: (p.x0 + p.x1) / 2, z: (p.z0 + p.z1) / 2, w: p.x1 - p.x0, d: p.z1 - p.z0, h: p.top, edge: EDGE }));
}

export const ANARCHY_LOC = {
  id: 'anarchy', name: 'The Anarchy Protocol', planetName: 'Mars', faction: 'legion', theme: 'mars',
  desc: 'A Golden Age substation under Meridian Bay, wired into a weapon by a Cabal engineer.',
  fog: [16, 95], sunDir: [0.3, 1, 0.2], light: { hemi: 1.6, sun: 0.3 },
  colors: { sky: 0x1a0f0c, fog: 0x1a0f0c, hemiTop: 0xc89070, hemiBot: 0x3a2218, sun: 0xffb07a, ground: 0x3a2a22, ground2: 0x2e211a, rock: 0x5a4538, rock2: 0x4a382c, wall: 0x4d443d, metal: 0x6b5d50, accent: 0xffa31a, crate: 0x4d443d, foliage: 0x5a4a30, enemy: 0x8b2c24 },
  planetColors: { sea: false, c: [0x5a3a2a, 0x8a5a3a, 0x2a2a2e, 0xc8a070] }, atmo: 0xff7a3a,
  skyBody: { color: 0x000000, size: 0.1, pos: [0, -900, 0] },
  enemyNames: {}, zoneNames: ['The Relay Yard', 'The Rising Span', 'The Switchyard', 'The Gantry Span', 'The Foundry'], missions: [],
};

export const ANARCHY_LAYOUT = {
  spawn: [8, Y0, 0],
  voidY: -40,
  segments: [
    {
      id: 'yard', name: 'The Relay Yard', kind: 'encounter',
      checkpoint: [8, Y0, 0], region: { minX: -1, maxX: 58, minZ: -23, maxZ: 23, minY: Y0 - 2, maxY: Y0 + 22 },
      pylons: [[26, Y0, -15], [26, Y0, 15], [40, Y0, -8], [40, Y0, 8], [14, Y0, 0]],
      gate: { p: [57, Y0, 0], w: 6, h: 6.5, axis: 'z' },
      spawns: [[34, Y0, -10], [34, Y0, 10], [44, Y0, -16], [44, Y0, 16], [26, Y0, 0], [48, Y0, 0], [40, Y0, -2]],
    },
    {
      id: 'span1', name: 'The Rising Span', kind: 'traversal',
      checkpoint: [76, Y0, 0], region: { minX: 70, maxX: 180, minZ: -22, maxZ: 22, minY: -45, maxY: Y1 + 12 },
      lifts: LIFTS.span1,
      spawns: [at('s1a', 0.3, 0.3), at('s1b', 0.5, 0.3), at('s1b', 0.5, 0.7), at('s1c', 0.4, 0.5), at('s1c', 0.6, 0.3), at('s1d', 0.5, 0.5)],
      ambush: [
        { p: at('s1b'), r: 9, spawns: [at('s1c', 0.3, 0.3), at('s1c', 0.7, 0.7), at('s1d', 0.5, 0.5)] },
        { p: at('s1c'), r: 9, spawns: [at('s1d', 0.3, 0.5), at('s1d', 0.7, 0.5), at('s1d', 0.5, 0.2)] },
      ],
      exit: { p: [175, Y1, 0], r: 2.4 },
    },
    {
      id: 'relay', name: 'The Switchyard', kind: 'encounter',
      checkpoint: [194, Y1, 0], region: { minX: 169, maxX: 252, minZ: -23, maxZ: 23, minY: Y1 - 2, maxY: Y1 + 22 },
      pylons: [[204, Y1, -17], [204, Y1, 17], [226, Y1, 0], [240, Y1, -15], [240, Y1, 15]],
      zones: ZONES.relay,
      gate: { p: [250, Y1, 0], w: 6, h: 6.5, axis: 'z' },
      spawns: [[208, Y1, -10], [208, Y1, 10], [216, Y1, 0], [228, Y1, -14], [228, Y1, 14], [238, Y1, 0], [222, Y1, 0]],
    },
    {
      id: 'span2', name: 'The Gantry Span', kind: 'traversal',
      checkpoint: [268, Y1, 0], region: { minX: 262, maxX: 386, minZ: -22, maxZ: 22, minY: -45, maxY: Y2 + 12 },
      lifts: LIFTS.span2, zones: ZONES.span2,
      spawns: [at('s2a', 0.3, 0.3), at('s2b', 0.5, 0.3), at('s2b', 0.5, 0.7), at('s2c', 0.3, 0.7), at('s2c', 0.7, 0.8), at('s2d', 0.5, 0.5)],
      ambush: [
        { p: at('s2b'), r: 9, spawns: [at('s2c', 0.3, 0.8), at('s2c', 0.7, 0.8), at('s2d', 0.5, 0.5)] },
        { p: at('s2c'), r: 9, spawns: [at('s2d', 0.3, 0.5), at('s2d', 0.7, 0.5), at('s2d', 0.5, 0.2)] },
      ],
      exit: { p: [368, Y2, 0], r: 2.4 },
    },
    {
      id: 'foundry', name: 'The Foundry', kind: 'boss',
      checkpoint: [388, Y2, 0], region: { minX: 362, maxX: 452, minZ: -28, maxZ: 28, minY: Y2 - 2, maxY: Y2 + 26 },
      pylons: [[398, Y2, -18], [398, Y2, 18], [416, Y2, -21], [416, Y2, 21]],
      zones: ZONES.foundry,
      boss: [438, Y2, 0], chest: [444, Y2, 10],
      spawns: [[420, Y2, -8], [420, Y2, 8], [410, Y2, 0], [428, Y2, 0], [430, Y2, -14], [430, Y2, 14]],
    },
  ],
};

/** Proof (for tests and the console) that no jump or glide skips a Mag-Lift: each hop rises more than the best class jump, and the arc is a real throw. */
export function checkAnarchyRoute() {
  const rows = [], problems = [];
  const rise = bestRise(REACH_MOBILITY) + RISE_MARGIN;
  for (const [seg, list] of Object.entries(LIFTS)) for (const L of list) {
    const A = PL.get(L.from), B = PL.get(L.dest), dz = L.to[2] - L.p[2], dx = L.to[0] - L.p[0], dist = Math.hypot(dx, dz), up = L.to[1] - L.p[1];
    const v = liftVelocity({ x: L.p[0], y: L.p[1], z: L.p[2] }, { x: L.to[0], y: L.to[1], z: L.to[2] });
    const peak = liftPeak(v);
    rows.push(`${L.id} ${seg}: ${dist.toFixed(1)} m across, +${up} m up (best jump ${rise.toFixed(2)} m), peak +${peak.toFixed(1)} m, ${LIFT.flight}s`);
    if (up <= rise) problems.push(`${L.id}: rises only ${up} m, a class jump could skip it (needs more than ${rise.toFixed(2)})`);
    if (dist < 20) problems.push(`${L.id}: only ${dist.toFixed(1)} m across`);
    if (!(L.to[0] >= B.x0 + 1 && L.to[0] <= B.x1 - 1 && Math.abs(L.to[2]) <= (B.z1 - B.z0) / 2 - 1 && Math.abs(L.to[1] - B.top) < 1e-6)) problems.push(`${L.id}: the arrival is not on ${B.id}`);
    if (!(L.p[0] >= A.x0 + 1 && L.p[0] <= A.x1 - 1 && Math.abs(L.p[1] - A.top) < 1e-6)) problems.push(`${L.id}: the pad is not on ${A.id}`);
    if (Math.hypot(L.to[0] - L.p[0], L.to[2] - L.p[2]) < 20) problems.push(`${L.id}: pad and arrival too close`);
  }
  return { rows, problems };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Building helpers (all heights ABSOLUTE)
// ---------------------------------------------------------------------------------------------------------------------------------
let _ub = null;
const UB = () => _ub || (_ub = new THREE.BoxGeometry(1, 1, 1));
function vb(K, x, y, z, w, h, d, color, o = {}) {
  const m = new THREE.Mesh(UB(), K.mat(color, o.glow));
  m.scale.set(w, h, d); m.position.set(x, y, z);
  m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.receiveShadow = true; m.userData.noCollide = true;
  K.scene.add(m);
  return m;
}
const vx = (K, x0, x1, y0, y1, z0, z1, color, o) => vb(K, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, color, o);
const solid = (K, x0, x1, y0, y1, z0, z1, color, o = {}) => K.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, color, { y: y0, abs: true, glow: o.glow });
const lamp = (K, x, y, z, color, intensity = 12, dist = 34) => K.light(x, y - K.ground(x, z), z, color, intensity, dist);
function wallRun(K, axis, fixed, a0, a1, y0, y1, t, color, gaps = []) {
  const put = (u0, u1, yb, yt) => {
    if (u1 - u0 < 0.05 || yt - yb < 0.05) return;
    if (axis === 'x') solid(K, u0, u1, yb, yt, fixed - t / 2, fixed + t / 2, color); else solid(K, fixed - t / 2, fixed + t / 2, yb, yt, u0, u1, color);
  };
  let from = a0;
  for (const g of [...gaps].sort((p, q) => p.a - q.a)) { put(from, g.a, y0, y1); put(g.a, g.b, g.top, y1); from = g.b; }
  put(from, a1, y0, y1);
}
/** An enclosure with a roof and doorways per side ({ n, s, w, e }: lists of { a, b, top }). */
function hall(K, h) {
  const t = h.t ?? 2, G = h.gaps || {};
  wallRun(K, 'x', h.z0 - t / 2, h.x0 - t, h.x1 + t, h.y0, h.y1, t, h.color, G.n);
  wallRun(K, 'x', h.z1 + t / 2, h.x0 - t, h.x1 + t, h.y0, h.y1, t, h.color, G.s);
  wallRun(K, 'z', h.x0 - t / 2, h.z0, h.z1, h.y0, h.y1, t, h.color, G.w);
  wallRun(K, 'z', h.x1 + t / 2, h.z0, h.z1, h.y0, h.y1, t, h.color, G.e);
  solid(K, h.x0 - t, h.x1 + t, h.y1, h.y1 + t, h.z0 - t, h.z1 + t, h.roof ?? h.color);
  // hazard-striped base and glowing seams: Cabal armour plates over the Golden Age concrete
  const ym = h.y0 + 1.2;
  for (let u = h.x0 + 3; u < h.x1 - 2; u += 6) for (const [z, dz] of [[h.z0, 1], [h.z1, -1]]) { vb(K, u, ym + 3, z + dz * 0.2, 2.6, 6, 0.4, CAB2); vb(K, u, ym + 6.2, z + dz * 0.42, 2.0, 0.12, 0.06, HAZ, { glow: 0.8 }); }
}
/** A narrow tunnel along x between two halls: side walls and a roof. */
function tunnel(K, x0, x1, z0, z1, floorY, ceilY, color) {
  const t = 2;
  solid(K, x0, x1, floorY + 0.01, ceilY, z0 - t, z0, color);
  solid(K, x0, x1, floorY + 0.01, ceilY, z1, z1 + t, color);
  solid(K, x0, x1, ceilY, ceilY + t, z0 - t, z1 + t, color);
  lamp(K, (x0 + x1) / 2, floorY + 3.5, (z0 + z1) / 2, HAZ, 14, 24);
}
/** A floating Cabal gantry platform: a slab under the plateau, hazard-edged. */
function gantry(K, p) {
  vx(K, p.x0, p.x1, p.top - 1.4, p.top, p.z0, p.z1, CAB2);
  vx(K, p.x0 + 0.1, p.x1 - 0.1, p.top - 0.02, p.top + 0.02, p.z0 + 0.1, p.z1 - 0.1, DECK);
  vx(K, p.x0, p.x1, p.top - 0.1, p.top + 0.05, p.z0 - 0.05, p.z0 + 0.35, HAZ, { glow: 0.5 });
  vx(K, p.x0, p.x1, p.top - 0.1, p.top + 0.05, p.z1 - 0.35, p.z1 + 0.05, HAZ, { glow: 0.5 });
  vb(K, (p.x0 + p.x1) / 2, p.top - 4.2, (p.z0 + p.z1) / 2, 1.2, 5.6, 1.2, CAB3); // a support strut into the dark
  lamp(K, (p.x0 + p.x1) / 2, p.top + 4, (p.z0 + p.z1) / 2, ARC, 18, 34);
}

const ANARCHY = {
  spawn: [8, 0],
  bounds: [-20, 470, -50, 50],
  leapLinks: [],
  zones: [],
  terrain: terrainFeatures(),
  noEdge: true, merge: true, hideBulbs: true, lightPool: 8, lockIn: false,
  voidBelow: 1,
  fallText: 'The dark takes you',
  build(K) {
    for (const o of K.scene.children.slice()) if (o.isMesh && o.material?.vertexColors && o.geometry?.attributes?.color) { K.scene.remove(o); o.geometry.dispose(); }
    // halls: floors are the plateaus; walls, roofs and decor are built here
    const H = (id, y1, color, gaps, roof) => { const p = PL.get(id); hall(K, { x0: p.x0 + 1, x1: p.x1 - 1, z0: p.z0 + 1, z1: p.z1 - 1, y0: p.top - 3, y1: p.top + y1, color, roof: roof ?? CAB3, gaps }); vx(K, p.x0, p.x1, p.top - 0.3, p.top + 0.02, p.z0, p.z1, DECK); };
    H('yard', 22, CAB, { e: [{ a: -3, b: 3, top: Y0 + 6.5 }] });
    H('relay', 22, CAB, { w: [{ a: -3, b: 3, top: Y1 + 6.5 }], e: [{ a: -3, b: 3, top: Y1 + 6.5 }] });
    H('foundry', 26, CAB, { w: [{ a: -3, b: 3, top: Y2 + 6.5 }] }, 0x2a2420);
    for (const id of ['t1', 't2', 't3', 't4']) { const p = PL.get(id); tunnel(K, p.x0, p.x1, p.z0, p.z1, p.top, p.top + 7, CAB2); vx(K, p.x0, p.x1, p.top - 0.3, p.top + 0.02, p.z0, p.z1, DECK); }
    for (const id of ['s1a', 's1b', 's1c', 's1d', 's2a', 's2b', 's2c', 's2d']) gantry(K, PL.get(id));
    // the span bays: the dark far below and distant arc pylons so the climb reads
    for (const [x0, x1] of [[70, 182], [262, 386]]) vx(K, x0, x1, -42, -41, -24, 24, 0x050305);
    // yard: a derelict drop pod and crates for cover, Cabal banners
    for (const [x, z] of [[18, -8], [18, 9], [34, -2], [46, -12], [46, 12]]) K.box(x, z, 2.4, 2.2, 2.4, CAB2, { y: Y0, abs: true });
    for (const [x, z] of [[212, 0], [230, -14], [230, 14], [244, 0]]) K.box(x, z, 2.4, 2.2, 2.4, CAB2, { y: Y1, abs: true });
    for (const [x, z] of [[392, 0], [408, 0], [424, 0], [440, -18], [440, 18]]) K.box(x, z, 2.6, 2.4, 2.6, CAB2, { y: Y2, abs: true });
    // lights: amber in the yards, arc blue on the spans, a hard white-red over the Foundry
    for (const [id, c, i] of [['yard', HAZ, 26], ['relay', HAZ, 26], ['foundry', 0xff8a5a, 30]]) { const p = PL.get(id); for (let x = p.x0 + 10; x < p.x1 - 5; x += 16) for (const z of [p.z0 + 7, p.z1 - 7]) lamp(K, x, p.top + 12, z, c, i, 42); }
    // Valk-9's console: a raised dais with a cable run to the pylons
    vx(K, 432, 446, Y2, Y2 + 1.2, -8, 8, CAB2); vx(K, 432, 446, Y2 + 1.2, Y2 + 1.3, -8, 8, DECK);
    for (const z of [-18, 18]) vx(K, 398, 438, Y2 + 0.02, Y2 + 0.08, z - 0.15, z + 0.15, ARC, { glow: 0.7 }); // cables
    solid(K, 444.5, 448, Y2 + 1.2, Y2 + 6, -5, 5, CAB3); // the console block behind him (the boss stands at x 438)
    vx(K, 444.2, 444.5, Y2 + 3.4, Y2 + 3.8, -4.5, 4.5, RED, { glow: 0.9 });
  },
};

export default { anarchy: ANARCHY };
