// U40: the Echo of Oryx shade. A hovering Taken King in low poly: a wide jagged crown, three pale eyes, broad shoulders,
// two ragged wings, a torn navy robe, clawed arms and white-teal cracks. The pieces are merged once into one mesh per
// material and moving part, and every shade shares them.
import * as THREE from 'three';

const COLORS = { robe: 0x14213f, fold: 0x1e2f55, armor: 0x2d3c5c, plate: 0x42557a, dark: 0x090e1e, bone: 0x8196ac, glow: 0x63f2dc, eye: 0xeaffdc };
const VEIL = { wisp: [0x1a2a52, 0.42], halo: [0x7dffb8, 0.45] };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** A flat polygon from [x, y] points, as a thin slab so it reads from both sides. */
function slab(points, depth) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}
/** A tapered tube whose lower edge is torn: `drop` gives each bottom point its height. */
function skirt(top, topR, botR, drop, squash, odd) {
  const n = drop.length, pos = [];
  const at = (i, y, r) => { const a = (i / n) * Math.PI * 2; return v3(Math.sin(a) * r, y, Math.cos(a) * r * squash); };
  for (let i = 0; i < n; i++) {
    if (odd !== undefined && i % 2 !== odd) continue; // every other panel, so the folds can take a second tone
    const j = (i + 1) % n, a = at(i, top, topR), b = at(j, top, topR), c = at(j, drop[j], botR), d = at(i, drop[i], botR);
    const mid = at(i + 0.5, Math.min(drop[i], drop[j]) + (i % 2 ? 0.22 : -0.16), botR * 1.02);
    for (const p of [a, d, mid, a, mid, b, b, mid, c]) pos.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** Collects pieces for one moving part, then merges them into one geometry per colour. */
function sculptor() {
  const bins = {};
  const add = (color, geo, matrix) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    (bins[color] ||= []).push(...g.getAttribute('position').array);
    g.dispose();
  };
  const m = (p, s, q = new THREE.Quaternion()) => new THREE.Matrix4().compose(p, q, s);
  const box = new THREE.BoxGeometry(1, 1, 1), orb = new THREE.OctahedronGeometry(1, 0), cone = new THREE.ConeGeometry(1, 1, 5);
  const up = v3(0, 1, 0);
  const between = (color, geo, a, b, w, d = w) => {
    const dir = b.clone().sub(a), len = dir.length();
    add(color, geo, m(a.clone().add(b).multiplyScalar(0.5), v3(w, len, d), new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())));
  };
  return {
    add,
    box: (color, x, y, z, w, h, d, rz = 0) => add(color, box, m(v3(x, y, z), v3(w, h, d), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)))),
    orb: (color, x, y, z, sx, sy = sx, sz = sx) => add(color, orb, m(v3(x, y, z), v3(sx, sy, sz))),
    bar: (color, a, b, w, d) => between(color, box, a, b, w, d),
    spike: (color, a, b, r) => between(color, cone, a, b, r),
    crack: (points, w) => { for (let i = 1; i < points.length; i++) between('glow', box, v3(...points[i - 1]), v3(...points[i]), w, w); },
    done: () => Object.entries(bins).map(([color, pos]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeBoundingSphere();
      g.userData.shared = true;
      return [color, g];
    }),
  };
}

function sculptBody() {
  const S = sculptor();
  // torso: wide at the shoulders, pinched at the waist
  const chest = new THREE.CylinderGeometry(0.46, 0.22, 0.66, 6);
  S.add('armor', chest, new THREE.Matrix4().compose(v3(0, 1.76, 0), new THREE.Quaternion(), v3(1, 1, 0.62)));
  chest.dispose();
  // the small ribbed chest plate
  S.bar('bone', v3(0, 1.5, 0.215), v3(0, 1.86, 0.27), 0.035, 0.03);
  for (let i = 0; i < 4; i++) {
    const y = 1.56 + i * 0.085, w = 0.07 + i * 0.022, z = 0.22 + i * 0.016;
    for (const s of [-1, 1]) S.bar('bone', v3(0, y, z + 0.015), v3(s * w, y + 0.045, z - 0.01), 0.024, 0.024);
  }
  S.box('bone', 0, 1.46, 0.18, 0.22, 0.05, 0.06);
  for (const s of [-1, 1]) {
    // shoulders and their spikes
    S.orb('plate', s * 0.5, 2.03, 0, 0.3, 0.17, 0.27);
    S.orb('armor', s * 0.58, 1.95, 0.02, 0.22, 0.13, 0.24);
    S.spike('dark', v3(s * 0.56, 2.1, -0.02), v3(s * 0.74, 2.3, -0.06), 0.07);
    S.spike('dark', v3(s * 0.44, 2.13, -0.04), v3(s * 0.52, 2.33, -0.1), 0.05);
    // long arms, held out from the body
    const shoulder = v3(s * 0.58, 1.98, 0), elbow = v3(s * 0.86, 1.6, 0.04), wrist = v3(s * 1.0, 1.27, 0.34);
    S.bar('armor', shoulder, elbow, 0.15, 0.15);
    S.bar('armor', elbow, wrist, 0.12, 0.12);
    S.orb('dark', elbow.x, elbow.y, elbow.z, 0.12);
    S.spike('dark', elbow, v3(s * 1.06, 1.68, -0.12), 0.05);
    S.orb('plate', wrist.x, wrist.y - 0.04, wrist.z + 0.03, 0.11, 0.09, 0.11);
    for (const [dx, dz] of [[-0.09, 0.08], [0, 0.13], [0.09, 0.07], [-0.1, -0.04]]) {
      const knuckle = v3(wrist.x + dx * s, wrist.y - 0.14, wrist.z + dz);
      S.bar('bone', v3(wrist.x, wrist.y - 0.05, wrist.z + 0.03), knuckle, 0.035, 0.035);
      S.spike('bone', knuckle, v3(knuckle.x + dx * s * 0.2, knuckle.y - 0.16, knuckle.z + 0.04), 0.028);
    }
  }
  // glowing cracks: mostly down the right arm (the shade's own right), with a few across the chest
  S.crack([[-0.6, 2.04, 0.2], [-0.7, 1.86, 0.1], [-0.68, 1.8, 0.12], [-0.86, 1.62, 0.15], [-0.89, 1.46, 0.24], [-1.01, 1.34, 0.42]], 0.032);
  S.crack([[-0.74, 1.84, 0.12], [-0.86, 1.82, 0.08], [-0.92, 1.7, 0.1]], 0.024);
  S.crack([[-0.92, 1.44, 0.3], [-0.86, 1.32, 0.38], [-1.04, 1.24, 0.46]], 0.026);
  S.crack([[-0.38, 2.0, 0.24], [-0.26, 1.86, 0.27], [-0.29, 1.74, 0.23], [-0.16, 1.62, 0.22]], 0.022);
  S.crack([[0.78, 1.72, 0.11], [0.88, 1.58, 0.16]], 0.022);
  // head, three eyes and the wide jagged crown
  S.orb('dark', 0, 2.24, 0.08, 0.17, 0.2, 0.17);
  S.spike('dark', v3(0, 2.18, 0.13), v3(0, 1.98, 0.18), 0.09);
  for (const [x, y] of [[-0.07, 2.285], [0.07, 2.285], [0, 2.2]]) {
    S.orb('eye', x, y, 0.255, 0.03, 0.036, 0.025);
    S.orb('halo', x, y, 0.26, 0.062, 0.068, 0.04);
  }
  const crown = slab([
    [0, 2.34], [0.16, 2.31], [0.42, 2.4], [0.78, 2.5], [0.72, 2.58], [0.58, 2.54], [0.55, 2.66], [0.41, 2.55], [0.3, 2.64],
    [0.22, 2.54], [0.1, 2.74], [0, 2.58], [-0.1, 2.74], [-0.22, 2.54], [-0.3, 2.64], [-0.41, 2.55], [-0.55, 2.66], [-0.58, 2.54],
    [-0.72, 2.58], [-0.78, 2.5], [-0.42, 2.4], [-0.16, 2.31],
  ], 0.1);
  S.add('dark', crown, new THREE.Matrix4().makeTranslation(0, 0, 0.09));
  crown.dispose();
  return S.done();
}

function sculptRobe() {
  const S = sculptor();
  const drop = [0.5, 0.74, 0.42, 0.62, 0.36, 0.7, 0.46, 0.6, 0.38, 0.68];
  const outer = skirt(1.5, 0.25, 0.44, drop, 0.66, 0), folds = skirt(1.5, 0.25, 0.44, drop, 0.66, 1);
  const inner = skirt(1.42, 0.2, 0.3, [0.34, 0.58, 0.46, 0.3, 0.6, 0.4, 0.52, 0.32], 0.66);
  S.add('robe', outer); S.add('fold', folds); S.add('dark', inner);
  outer.dispose(); folds.dispose(); inner.dispose();
  // loose tatters under the hem
  for (const [x, z, y, len] of [[-0.24, 0.2, 0.5, 0.3], [0.1, 0.27, 0.45, 0.24], [0.31, 0.1, 0.52, 0.34], [-0.34, -0.08, 0.47, 0.28], [0.04, -0.24, 0.42, 0.26]]) {
    S.spike('robe', v3(x, y, z), v3(x * 1.12, y - len, z * 1.1), 0.05);
  }
  S.crack([[-0.12, 1.46, 0.19], [-0.2, 1.3, 0.22], [-0.1, 1.16, 0.25], [-0.17, 1.0, 0.27], [-0.08, 0.88, 0.28], [-0.2, 0.7, 0.3]], 0.03);
  S.crack([[-0.2, 1.3, 0.22], [-0.3, 1.2, 0.17], [-0.33, 1.04, 0.2]], 0.022);
  S.crack([[-0.1, 1.16, 0.25], [0.04, 1.1, 0.26], [0.07, 0.98, 0.28]], 0.02);
  S.crack([[0.2, 0.84, 0.25], [0.26, 0.68, 0.28], [0.18, 0.56, 0.29]], 0.02);
  for (const [x, y, z, s] of [[-0.22, 0.94, 0.29, 0.05], [-0.1, 0.74, 0.3, 0.035], [0.1, 1.2, 0.24, 0.03]]) S.orb('glow', x, y, z, s, s * 1.6, 0.02);
  return S.done();
}

/** One wing, built on the +x side with its root at the origin; the other side is its mirror. */
function sculptWing() {
  const S = sculptor();
  const sail = slab([
    [0, 0.04], [0.24, 0.46], [0.56, 0.72], [0.88, 0.7], [1.12, 0.42], [1.2, 0.02], [1.14, -0.5], [1.0, -0.2], [0.92, -0.56],
    [0.76, -0.16], [0.6, -0.46], [0.46, -0.12], [0.26, -0.36], [0.06, -0.3],
  ], 0.04);
  const wisps = slab([
    [0.2, -0.2], [0.5, -0.14], [0.85, -0.18], [1.18, 0.0], [1.2, -0.62], [1.12, -1.14], [1.03, -0.6], [0.94, -1.0], [0.84, -0.52],
    [0.72, -0.88], [0.62, -0.44], [0.48, -0.74], [0.4, -0.38], [0.24, -0.56],
  ], 0.015);
  S.add('dark', sail); S.add('wisp', wisps);
  sail.dispose(); wisps.dispose();
  S.bar('armor', v3(0, 0.04, 0.03), v3(0.56, 0.7, 0.03), 0.07, 0.05);
  S.bar('armor', v3(0.56, 0.7, 0.03), v3(1.1, 0.42, 0.03), 0.055, 0.04);
  S.bar('armor', v3(0.56, 0.7, 0.03), v3(1.12, -0.46, 0.03), 0.03, 0.03);
  S.spike('armor', v3(0.55, 0.7, 0.02), v3(0.62, 0.94, 0.02), 0.045);
  return S.done();
}

let kit = null;
function models() {
  if (kit) return kit;
  const mats = {};
  for (const [name, color] of Object.entries(COLORS)) mats[name] = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  for (const [name, [color, opacity]] of Object.entries(VEIL)) mats[name] = new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  mats.halo.blending = THREE.AdditiveBlending;
  for (const m of Object.values(mats)) m.userData.shared = true;
  const mote = new THREE.OctahedronGeometry(1, 0);
  mote.userData.shared = true;
  return (kit = { mats, mote, body: sculptBody(), robe: sculptRobe(), wing: sculptWing() });
}

const MOTES = 7;
/** A new shade, standing on its origin and facing +z. */
export function buildShade() {
  const K = models(), g = new THREE.Group(), rig = new THREE.Group();
  const part = (pieces, parent) => {
    const p = new THREE.Group();
    for (const [color, geo] of pieces) p.add(new THREE.Mesh(geo, K.mats[color]));
    parent.add(p);
    return p;
  };
  part(K.body, rig);
  const robe = part(K.robe, rig);
  robe.position.y = 1.5;
  for (const m of robe.children) m.position.y = -1.5; // it swings from the waist
  const wings = [1, -1].map((s) => {
    const w = part(K.wing, rig);
    w.position.set(s * 0.22, 1.9, -0.24);
    w.scale.x = s;
    return w;
  });
  const motes = Array.from({ length: MOTES }, () => {
    const m = new THREE.Mesh(K.mote, K.mats.dark);
    g.add(m);
    return m;
  });
  g.add(rig);
  g.userData.shade = { rig, robe, wings, motes, phase: Math.random() * Math.PI * 2 };
  animateShade(g, 0);
  return g;
}

/** The slow hover, the sway of the robe and wings, and the dark motes shed from the hem. */
export function animateShade(g, time) {
  const s = g.userData.shade;
  if (!s) return;
  const t = time + s.phase;
  s.rig.position.y = 0.04 + Math.sin(t * 1.7) * 0.07;
  s.robe.rotation.z = Math.sin(t * 1.3) * 0.045;
  s.robe.rotation.x = 0.05 + Math.sin(t * 0.9) * 0.04;
  s.wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.16 + Math.sin(t * 1.5) * 0.11); });
  s.motes.forEach((m, i) => {
    const life = (t * 0.34 + i / MOTES) % 1, a = i * 2.4 + Math.floor(t * 0.34 + i / MOTES) * 1.7;
    const r = 0.3 + life * 0.35, size = 0.05 * (1 - life) + 0.008;
    m.position.set(Math.sin(a) * r, 0.52 - life * 0.46, Math.cos(a) * r * 0.7);
    m.scale.setScalar(size);
  });
}
