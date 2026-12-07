// H53: spawn spots against what the player SEES. Many props (rocks, domes, pipes) have no collider, so nav and the collider
// checks call the spot free and an enemy appears inside them.
import * as THREE from 'three';
import { G } from './state.js';

const HEIGHTS = [0.7, 1.3], REACH = 0.7, INSIDE = 4; // m: body ray heights, body radius, how far a back face still means "inside"
const SPECK = 0.3; // m: grass and pebbles are not walls
const GROUND_SIZE = 200; // m: anything wider is terrain, sea or sky, not a wall
const _ray = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _box = new THREE.Box3(), _size = new THREE.Vector3();
let cache = { level: null, meshes: [] };

function levelMeshes() {
  if (cache.level === G.level) return cache.meshes;
  const meshes = [], units = new Set((G.enemies || []).map((e) => e.model?.group));
  G.scene.updateMatrixWorld();
  const walk = (o) => {
    if (!o.visible || units.has(o)) return;
    if (o.isMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.material.transparent) { const s = _box.setFromObject(o).getSize(_size); if (s.x < GROUND_SIZE && Math.max(s.x, s.y, s.z) > SPECK) meshes.push(o); }
    o.children.forEach(walk);
  };
  walk(G.scene);
  cache = { level: G.level, meshes };
  return meshes;
}

const shown = (o) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === G.scene) return true; } return false; }; // an opened door or a removed prop no longer counts

/** False when a unit standing at `p` would overlap, or be inside, visible level geometry. */
export function visibleClear(p) {
  if (!G.scene || !G.level) return true;
  const meshes = levelMeshes().filter(shown), sides = new Map();
  for (const m of meshes) if (!sides.has(m.material)) sides.set(m.material, m.material.side);
  for (const mt of sides.keys()) mt.side = THREE.DoubleSide; // raycast only: nothing renders before the sides are put back
  try {
    for (const h of HEIGHTS) {
      for (let k = 0; k < 8; k++) {
        _ray.set(_o.set(p.x, p.y + h, p.z), _d.set(Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4)));
        _ray.far = INSIDE;
        const hit = _ray.intersectObjects(meshes, false)[0];
        if (!hit) continue;
        if (hit.distance < REACH) return false;
        if (sides.get(hit.object.material) === THREE.FrontSide && hit.face && _n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).dot(_d) > 0) return false;
      }
    }
    return true;
  } finally { for (const [mt, s] of sides) mt.side = s; }
}
