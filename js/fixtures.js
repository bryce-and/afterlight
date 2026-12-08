// H56: campaign lighting. A light with nothing visible near it gets a fitting on the wall or ceiling, styled for its destination; near-black
// paint is lifted so walls and pillars have a shape. Visual only (no colliders).
import * as THREE from 'three';

const WALL = 5, CEIL = 10; // m: how far a light may reach for a wall or a ceiling
const GLOWING = 2.5;       // m: a glowing piece this close is already the light's visible source (a brazier, crystals, a lamp head)
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map((d) => new THREE.Vector3(...d));
const UP = new THREE.Vector3(0, 1, 0);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);
const CRYSTAL = new THREE.OctahedronGeometry(0.32), FLAME = new THREE.ConeGeometry(0.28, 0.8, 5), BAR = new THREE.BoxGeometry(0.32, 0.9, 0.32), ORB = new THREE.IcosahedronGeometry(0.3);
const BOWL = cyl(0.55, 0.25, 0.3, 6), SHADE = cyl(0.2, 0.6, 0.35, 8), CAP = cyl(0.32, 0.32, 0.18, 6), HOOP = new THREE.TorusGeometry(0.45, 0.07, 4, 8).rotateX(Math.PI / 2);

// per destination: frame colour, the glowing part, and what carries it (`under` below the glow, `over` above it)
const STYLE = {
  earth:     { frame: 0x5c6168, glow: BAR, under: CAP, over: CAP },       // Fallen scavenged strip lamps
  moon:      { frame: 0xb8b09a, glow: CRYSTAL, under: BOWL },             // Hive crystal in a bone bowl
  titan:     { frame: 0x3b4438, glow: CRYSTAL, under: BOWL },             // Hive growth on the Arcology
  mars:      { frame: 0x4a2a22, glow: BAR, under: CAP, over: SHADE },     // Cabal armoured lamp
  io:        { frame: 0x8a6a3a, glow: ORB, under: HOOP, over: HOOP },     // Vex bronze rings
  tangled:   { frame: 0x3a2c26, glow: FLAME, under: BOWL },               // Scorn fire bowl
  dc:        { frame: 0xcfc7b4, glow: CRYSTAL, under: HOOP, over: SHADE }, // Awoken ivory lantern
  leviathan: { frame: 0xc9a23a, glow: FLAME, under: BOWL },               // the Emperor's gold braziers
};

const glows = (m) => (m.isMeshBasicMaterial && !m.transparent) || (m.emissiveIntensity > 0 && m.emissive && m.emissive.getHex() !== 0);

export function addFixtures(scene, lamps, locId) {
  const style = STYLE[locId] || STYLE.earth;
  scene.updateMatrixWorld(true);
  const solid = [], sources = [];
  scene.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.transparent) return;
    const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3());
    if (glows(o.material)) { if (Math.max(size.x, size.y, size.z) < 40) sources.push(box); return; }
    solid.push(o);
    o.userData.size = size;
  });
  const rc = new THREE.Raycaster(), metal = new THREE.MeshLambertMaterial({ color: style.frame }), lit = new Map();
  const cast = (from, dir, far, big) => { rc.set(from, dir); rc.far = far; const h = rc.intersectObjects(solid, false)[0]; return h && big(h.object.userData.size) ? h : null; };
  const isWall = (s) => s.y >= 2.5 && Math.max(s.x, s.z) >= 1.5, isCeil = (s) => s.x >= 3 && s.z >= 3;
  const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); scene.add(m); };
  const lamp = (x, y, z, glow) => {
    part(style.glow, glow, x, y, z);
    if (style.under) part(style.under, metal, x, y - 0.45, z);
    if (style.over) part(style.over, metal, x, y + 0.5, z);
  };
  for (const L of lamps) {
    const at = new THREE.Vector3(L.x, L.y, L.z);
    if (sources.some((b) => b.distanceToPoint(at) < GLOWING)) continue;
    if (!lit.has(L.color)) lit.set(L.color, new THREE.MeshBasicMaterial({ color: L.color }));
    const wall = DIRS.map((d) => ({ d, hit: cast(at, d, WALL, isWall) })).filter((w) => w.hit).sort((a, b) => a.hit.distance - b.hit.distance)[0];
    if (wall) { // a sconce: an arm out of the wall carries the lamp
      const w = wall.hit.point, d = wall.d, x = w.x - d.x * 0.6, z = w.z - d.z * 0.6;
      part(BOX, metal, w.x - d.x * 0.3, L.y - 0.5, w.z - d.z * 0.3, d.x ? 0.6 : 0.2, 0.14, d.z ? 0.6 : 0.2);
      lamp(x, L.y, z, lit.get(L.color));
      L.x = x; L.z = z;
      continue;
    }
    const roof = cast(at, UP, CEIL, isCeil);
    if (roof) { // hung from the ceiling
      const top = L.y + 0.5, len = roof.point.y - top;
      if (len > 0) part(BOX, metal, L.x, top + len / 2, L.z, 0.08, len, 0.08);
      lamp(L.x, L.y, L.z, lit.get(L.color));
    } // open air: the light stays unfitted, as outdoor light does
  }
}

const MIN_L = 0.3; // near-black paint swallows any light: wall and pillar paint is lifted to at least about this lightness

/** Level materials come from a cache shared by every map and mode, so a lifted piece gets its own copy. */
export function liftDarkPaint(scene) {
  const lifted = new Map(), hsl = {};
  scene.traverse((o) => {
    const m = o.isMesh && o.material;
    if (!m || Array.isArray(m) || !m.color || m.isMeshBasicMaterial || m.transparent) return;
    if (!lifted.has(m)) {
      m.color.getHSL(hsl, THREE.SRGBColorSpace);
      let out = m;
      if (hsl.l < MIN_L) { out = m.clone(); out.color.setHSL(hsl.h, hsl.s, MIN_L - (MIN_L - hsl.l) * 0.25, THREE.SRGBColorSpace); }
      lifted.set(m, out);
    }
    o.material = lifted.get(m);
  });
}
