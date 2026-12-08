// H56 (prototype): every campaign light gets a fitting that touches something: a sconce on the nearest wall, a lamp hung from the ceiling,
// or a standing lamp on the floor. Visual only (no colliders).
import * as THREE from 'three';

const WALL = 5, CEIL = 10; // m: how far a light may reach for a wall or a ceiling
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map((d) => new THREE.Vector3(...d));
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const FLAME = new THREE.OctahedronGeometry(0.32), BRACKET = new THREE.BoxGeometry(1, 1, 1), BOWL = new THREE.CylinderGeometry(0.55, 0.25, 0.3, 6);

export function addFixtures(scene, lamps) {
  scene.updateMatrixWorld(true);
  const solid = [];
  scene.traverse((o) => { if (o.isMesh && !o.material.transparent && o.geometry.type !== 'SphereGeometry') solid.push(o); });
  const rc = new THREE.Raycaster(), metal = new THREE.MeshLambertMaterial({ color: 0x3a3f46 });
  const cast = (from, dir, far) => { rc.set(from, dir); rc.far = far; return rc.intersectObjects(solid, false)[0]; };
  const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); scene.add(m); return m; };
  for (const L of lamps) {
    const at = new THREE.Vector3(L.x, L.y, L.z), glow = new THREE.MeshBasicMaterial({ color: L.color });
    const wall = DIRS.map((d) => ({ d, hit: cast(at, d, WALL) })).filter((w) => w.hit).sort((a, b) => a.hit.distance - b.hit.distance)[0];
    if (wall) { // a sconce: arm out of the wall, bowl, flame
      const w = wall.hit.point, d = wall.d, x = w.x - d.x * 0.55, z = w.z - d.z * 0.55;
      part(BRACKET, metal, w.x - d.x * 0.3, L.y - 0.45, w.z - d.z * 0.3, d.x ? 0.6 : 0.2, 0.14, d.z ? 0.6 : 0.2);
      part(BOWL, metal, x, L.y - 0.3, z);
      part(FLAME, glow, x, L.y + 0.05, z, 1, 1.5, 1);
      L.x = x; L.z = z;
      continue;
    }
    const roof = cast(at, UP, CEIL);
    if (roof) { // hung from the ceiling on a chain
      const len = roof.point.y - L.y;
      part(BRACKET, metal, L.x, L.y + len / 2, L.z, 0.08, len, 0.08);
      part(BOWL, metal, L.x, L.y - 0.1, L.z, 1.4, 1, 1.4);
      part(FLAME, glow, L.x, L.y - 0.4, L.z, 1.2, 1, 1.2);
      continue;
    }
    const floor = cast(at, DOWN, 12), y0 = floor ? floor.point.y : 0; // a standing lamp
    part(BRACKET, metal, L.x, (y0 + L.y) / 2, L.z, 0.16, L.y - y0, 0.16);
    part(BOWL, metal, L.x, L.y, L.z);
    part(FLAME, glow, L.x, L.y + 0.35, L.z, 1, 1.5, 1);
  }
}

const MIN_L = 0.3; // linear albedo near black swallows any light: wall and pillar paint is lifted to at least this lightness
export function liftDarkPaint(scene) {
  const done = new Set(), hsl = {};
  scene.traverse((o) => {
    const m = o.isMesh && o.material;
    if (!m || !m.color || m.isMeshBasicMaterial || m.transparent || done.has(m)) return;
    done.add(m);
    m.color.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.l < MIN_L) { m.color = m.color.clone().setHSL(hsl.h, hsl.s, MIN_L - (MIN_L - hsl.l) * 0.25, THREE.SRGBColorSpace); }
  });
}
