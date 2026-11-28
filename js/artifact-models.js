// U35: low-poly models for the three artifacts (shown turning on the Artifact tab). Each builder returns a THREE.Group about 2 units tall.
import * as THREE from 'three';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.6, metalness: 0.35, ...o });
const glow = (color, k = 1.4) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, flatShading: true, roughness: 0.4 });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

/** Gate Lord's Eye: a dark iron ring and spikes around a glowing violet eye. */
function eye() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.TorusGeometry(0.85, 0.12, 6, 12), std(0x2a2733, { metalness: 0.6 })));
  const iris = mesh(new THREE.IcosahedronGeometry(0.46, 0), glow(0xb07cff, 1.6)); g.add(iris);
  g.add(mesh(new THREE.SphereGeometry(0.18, 8, 6), std(0x0b0a10)), mesh(new THREE.SphereGeometry(0.0, 4, 3), std(0)));
  g.children[2].position.z = 0.42;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, s = mesh(new THREE.ConeGeometry(0.1, 0.42, 4), std(0x3b3649));
    s.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0); s.rotation.z = a - Math.PI / 2; g.add(s);
  }
  g.userData.tick = (t) => { iris.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06); };
  return g;
}

/** Acolyte's Staff: a long shaft, a green Strand crescent and a floating orb. */
function staff() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.3, 6), std(0x4a3a2a), 0, -0.1, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 6), std(0xb89b5e, { metalness: 0.7 }), 0, 0.55, 0));
  const cres = mesh(new THREE.TorusGeometry(0.42, 0.07, 5, 10, Math.PI * 1.5), std(0x1f6b3a, { metalness: 0.5 }), 0, 0.98, 0);
  cres.rotation.z = Math.PI * 0.75; g.add(cres);
  const orb = mesh(new THREE.IcosahedronGeometry(0.2, 0), glow(0x35e366, 1.7), 0, 0.98, 0); g.add(orb);
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.OctahedronGeometry(0.06, 0), glow(0x9dffb6, 1.2)));
  g.userData.tick = (t) => {
    orb.position.y = 0.98 + Math.sin(t * 2) * 0.05;
    for (let i = 0; i < 3; i++) { const a = t * 1.6 + (i * Math.PI * 2) / 3, m = g.children[4 + i]; m.position.set(Math.cos(a) * 0.5, 0.98 + Math.sin(a * 1.3) * 0.15, Math.sin(a) * 0.5); }
  };
  g.scale.setScalar(0.78); g.position.y = -0.05;
  return g;
}

/** Queensfoil Censer: a hanging brass bowl on chains with a solar flame. */
function censer() {
  const g = new THREE.Group();
  const brass = std(0xc9a24a, { metalness: 0.75, roughness: 0.4 });
  g.add(mesh(new THREE.SphereGeometry(0.62, 8, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), brass, 0, -0.1, 0));
  g.add(mesh(new THREE.TorusGeometry(0.62, 0.06, 5, 10), brass, 0, -0.1, 0).rotateX(Math.PI / 2));
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.18, 0.3, 6), brass, 0, -0.78, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2, c = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 4), std(0x6b5a2a), Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3);
    c.rotation.set(Math.sin(a) * -0.4, 0, Math.cos(a) * 0.4); g.add(c);
  }
  g.add(mesh(new THREE.TorusGeometry(0.1, 0.03, 4, 8), brass, 0, 1.25, 0).rotateX(Math.PI / 2));
  const fl = mesh(new THREE.ConeGeometry(0.32, 0.8, 6), glow(0xff8b2b, 1.8), 0, 0.3, 0); g.add(fl);
  const core = mesh(new THREE.ConeGeometry(0.16, 0.5, 5), glow(0xffe08a, 2), 0, 0.2, 0); g.add(core);
  g.userData.tick = (t) => { fl.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 7) * 0.12, 1); core.scale.y = 1 + Math.sin(t * 11) * 0.15; g.rotation.z = Math.sin(t * 1.3) * 0.05; };
  return g;
}

const BUILD = { eye, staff, censer };
export function buildArtifactModel(id) {
  const b = BUILD[id];
  if (!b) throw new Error(`No artifact model for ${id}`);
  return b();
}
