import * as THREE from 'three';
import { mat } from './world.js';
import { PI, cone, cyl, tor, ico, legs, arm, grow, horns, shoulderSpikes, cape } from './boss-kit.js';
import { cabal } from './models-cabal.js';

// U29: Cabal bosses are the Legion's own units grown and made more imposing: Valus a Centurion in a red war-cape and crest, Bracus a Phalanx
// with a horned helm, Ghaul a Colossus under a tall gold crown, the Psion Flayers three Psions linked by Light. (The Leviathan dungeon bosses
// and Emperor Calus keep their own models.)
const gold = () => mat(0xb89a5a), steel = () => mat(0x4a4440);
const psi = () => mat(0xff9a6a, { emissive: 0xff5a2a, emissiveIntensity: 2.2 });
const light = () => mat(0xfff4d0, { emissive: 0xffd36a, emissiveIntensity: 2.8 });

/** H47 Valk-9, Legion Engineer (the Anarchy Protocol's boss): built from scratch, 3.3 m (8.6 m on the field) in a powered exo-frame. Hazard-striped plate, twin arc-coil shoulders, a welding-visor
 *  helm with one red lens under a gold crest, a bolt-launcher gauntlet on the right arm, and the arc reactor on a frame behind and above his head, so it shows over his
 *  shoulder from the front: that core (c.core, crit) is the weak spot, and the runtime colours it with the shield state (dim blue shielded, orange in a window, white-hot in Meltdown). */
function valk9(c) {
  const { B } = c;
  const plate = mat(0x6d665c), dark = mat(0x2a2724), steel = mat(0x4a4440), haz = mat(0xffb020), hazD = mat(0x1c1a18), cable = mat(0x151312);
  const crest = gold(), arc = mat(0x9ad8ff, { emissive: 0x4ab0ff, emissiveIntensity: 2.4 }), lens = mat(0xff3a2a, { emissive: 0xff2010, emissiveIntensity: 3.2 });
  legs(c, 1.55, 0.5, 0.5, plate, dark);
  for (const hip of c.legs) { B(0.58, 0.16, 0.64, 0, -0.78, 0.04, haz, hip); B(0.6, 0.1, 0.66, 0, -0.9, 0.04, hazD, hip); B(0.62, 0.34, 0.2, 0, -0.55, 0.36, steel, hip); } // knee band and a guard plate
  const t = c.pivot(0, 1.55, 0);
  t.rotation.x = 0.05;
  c.torso = t;
  B(1.1, 0.5, 0.8, 0, 0.25, 0, dark, t); // pelvis
  B(1.55, 1.15, 1.0, 0, 1.05, 0, plate, t); // chest
  B(1.6, 0.3, 1.04, 0, 0.66, 0, hazD, t);
  for (let i = -3; i <= 3; i++) B(0.14, 0.3, 0.06, i * 0.21, 0.66, 0.53, haz, t, false, [0, 0, 0.6]); // hazard stripes on the belly plate
  B(0.38, 0.38, 0.06, 0, 1.25, 0.52, crest, t, false, [0, 0, PI / 4]); // the gold Legion crest on his chest
  B(0.14, 0.14, 0.07, 0, 1.25, 0.55, lens, t, false, [0, 0, PI / 4]);
  B(1.5, 0.06, 0.04, 0, 0.88, 0.52, arc, t);
  // the reactor frame: housing on his back, two struts rising past his head, a ring and the exposed core (the weak spot)
  B(0.95, 0.95, 0.5, 0, 1.15, -0.75, steel, t);
  B(0.5, 0.5, 0.08, 0, 1.15, -1.02, dark, t);
  for (const sx of [-1, 1]) { B(0.14, 1.7, 0.14, sx * 0.4, 2.2, -0.82, steel, t); B(0.1, 1.5, 0.1, sx * 0.4, 0.15, -1.1, cable, t, false, [0.3, 0, 0]); B(0.05, 1.2, 0.05, sx * 0.4, 0.15, -1.16, arc, t, false, [0.3, 0, 0]); }
  B(1.0, 0.12, 0.14, 0, 1.78, -0.82, steel, t);
  tor(c, 0.66, 0.07, steel, 0, 3.0, -0.82, t, false, null, 14);
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x3a6a9a, emissive: 0x4ab0ff, emissiveIntensity: 3, flatShading: true, roughness: 0.4 });
  c.core = ico(c, 0.42, 1, coreMat, 0, 3.0, -0.82, t, true);
  for (const a of [0, PI / 2]) tor(c, 0.52, 0.03, arc, 0, 3.0, -0.82, t, false, [0, a, 0], 10);
  // twin arc-coil shoulders
  for (const sx of [-1, 1]) {
    B(0.78, 0.5, 1.0, sx * 1.12, 1.62, 0, plate, t, false, [0, 0, sx * -0.15]);
    B(0.8, 0.08, 1.02, sx * 1.13, 1.9, 0, haz, t, false, [0, 0, sx * -0.15]);
    cyl(c, 0.17, 0.21, 0.9, 8, steel, sx * 1.16, 2.3, -0.06, t);
    for (const y of [2.02, 2.28, 2.54]) tor(c, 0.25, 0.05, arc, sx * 1.16, y, -0.06, t, false, [PI / 2, 0, 0], 8);
    ico(c, 0.15, 0, arc, sx * 1.16, 2.85, -0.06, t);
  }
  // helm: a welding visor over one red lens, a flip-up brow, a gold crest fin
  B(0.4, 0.3, 0.4, 0, 1.7, 0, dark, t);
  B(0.6, 0.55, 0.62, 0, 2.0, 0.04, plate, t, true);
  B(0.66, 0.26, 0.1, 0, 2.02, 0.4, dark, t, true);
  B(0.44, 0.1, 0.06, 0, 2.02, 0.46, lens, t, true);
  B(0.7, 0.12, 0.4, 0, 2.25, 0.3, haz, t, false, [-0.35, 0, 0]);
  B(0.06, 0.34, 0.56, 0, 2.43, -0.02, crest, t);
  // left arm swings; the right is a fixed bolt-launcher gauntlet: a barrelled block with a hazard band, two barrels and a glowing muzzle
  const l = arm(c, t, -1.12, 1.55, 1.2, 0.36, plate, -0.5, 0.1);
  B(0.52, 0.5, 0.52, 0, -1.28, 0, dark, l);
  B(0.4, 0.14, 0.4, 0, -0.55, 0, haz, l);
  c.arms.push(l);
  B(0.36, 1.0, 0.36, 1.18, 1.1, 0.3, plate, t, false, [-0.6, 0, 0]);
  B(0.64, 0.64, 1.7, 1.15, 0.78, 1.15, dark, t);
  B(0.68, 0.14, 0.24, 1.15, 0.78, 0.7, haz, t);
  B(0.5, 0.12, 0.8, 1.15, 1.14, 1.0, arc, t);
  for (const bx of [-0.12, 0.12]) { cyl(c, 0.1, 0.1, 0.9, 8, steel, 1.15 + bx, 0.78, 2.0, t, false, [PI / 2, 0, 0]); cyl(c, 0.07, 0.07, 0.06, 8, arc, 1.15 + bx, 0.78, 2.48, t, false, [PI / 2, 0, 0]); }
  c.muzzle.position.set(1.15, 0.78, 2.55);
  t.add(c.muzzle);
  const k = 3.3 / 3.7; // built at 3.7 m, scaled to 3.3 (the boss unit scale makes that about 8.6 m on the field: taller than Ghaul's 7.5)
  for (const ch of c.g.children) { ch.position.multiplyScalar(k); ch.scale.multiplyScalar(k); }
  c.height = 3.3;
}

/** A copy of the build kit that builds a second unit into its own pivot (so the Flayers' twins get their own legs, arms and torso). */
function subKit(c, root) {
  const sub = { ...c, g: root, legs: [], arms: [], torso: null, muzzle: new THREE.Object3D() };
  sub.add = (geo, m, x, y, z, parent = root, crit = false, r = null) => c.add(geo, m, x, y, z, parent, crit, r);
  sub.B = (w, h, d, x, y, z, m, parent = root, crit = false, r = null) => c.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent, crit, r);
  sub.pivot = (x, y, z, parent = root) => c.pivot(x, y, z, parent);
  return sub;
}

export const CABAL_BOSSES = {
  valk9,
  valus: (c) => grow(c, (k) => cabal(k, 'captain'), 2.45, (k) => {
    const t = k.torso;
    k.B(0.05, 0.15, 0.45, 0, 1.08, -0.02, mat(c.C.accent), t, true); // a tall crest over the helm
    shoulderSpikes(k, t, 0.42, 0.84, 2, 0.4, gold());
    cape(k, t, 0.8, 1.5, mat(c.C.accent));
  }, 0.107),
  bracus: (c) => grow(c, (k) => cabal(k, 'lg_phalanx'), 2.4, (k) => {
    const t = k.torso;
    horns(k, t, 1.02, -0.02, 2, 0.5, gold(), 0.2, 1.0);
    shoulderSpikes(k, t, 0.44, 0.86, 2, 0.4, gold());
  }, 0.215),
  ghaul: (c) => grow(c, (k) => cabal(k, 'heavy'), 2.9, (k) => {
    const t = k.torso;
    k.B(0.04, 0.5, 0.04, 0, 1.4, -0.04, gold(), t);
    horns(k, t, 1.2, -0.06, 2, 0.75, gold(), 0.18, 0.4); // a tall horned crown
    for (const y of [0.4, 0.62]) k.B(0.6, 0.03, 0.03, 0, y, 0.3, light(), t); // Light through the armour seams
    shoulderSpikes(k, t, 0.5, 0.95, 2, 0.5, gold());
    cape(k, t, 0.95, 2.0, mat(0x2a2420));
    ico(k, 0.13, 1, light(), 0.4, 0.4, 0.55, t);
  }, 0.506),
  /** The Psion Flayers: built from scratch. Three tall robed Psions with swollen domed heads and a single glowing visor slit, gold shoulder plates
   *  and a fin crest; the lead walks, the twins float behind on rings of Light, all three joined by psionic arcs. */
  psionflayer(c) {
    const { B, bodyMat, dark } = c;
    const suit = mat(0x6a2a24), gold = mat(0xb08a3a), plate = mat(0x2a2228);
    const psion = (parent, x, z, s) => {
      const p = c.pivot(x, 0, z, parent);
      p.scale.setScalar(s);
      p.userData.hips = [-1, 1].map((k) => {
        const hip = c.pivot(k * 0.09, 0.95, 0, p);
        B(0.09, 0.45, 0.1, 0, -0.23, 0.02, suit, hip);
        B(0.09, 0.5, 0.1, 0, -0.7, 0, dark, hip);
        B(0.1, 0.06, 0.16, 0, -0.95, 0.04, gold, hip);
        return hip;
      });
      cone(c, 0.3, 0.6, 6, suit, 0, 0.95, 0, p); // a robe skirt over the hips
      B(0.32, 0.4, 0.2, 0, 1.12, 0, suit, p);
      B(0.36, 0.08, 0.24, 0, 1.3, 0, gold, p);
      for (const k of [-1, 1]) { B(0.2, 0.06, 0.26, k * 0.24, 1.34, 0, gold, p, false, [0, 0, k * -0.25]); cone(c, 0.04, 0.2, 4, gold, k * 0.32, 1.44, -0.02, p, false, [0, 0, k * -0.5]); }
      // the big domed Psion head with its single slit visor (crit) and a fin crest behind it
      c.add(new THREE.SphereGeometry(0.2, 8, 6), bodyMat, 0, 1.55, 0.02, p, true).scale.set(1, 1.15, 1.2);
      B(0.22, 0.04, 0.04, 0, 1.56, 0.24, psi(), p, true);
      for (let i = -2; i <= 2; i++) cone(c, 0.03, 0.34 - Math.abs(i) * 0.05, 4, gold, i * 0.07, 1.78, -0.12, p, false, [-0.4, 0, -i * 0.3]);
      for (const k of [-1, 1]) B(0.06, 0.5, 0.06, k * 0.22, 1.05, 0.12, plate, p, false, [-0.9, 0, k * -0.2]);
      ico(c, 0.07, 0, psi(), 0, 1.18, 0.42, p);
      return p;
    };
    const lead = psion(c.g, 0, 0, 1.15);
    c.torso = lead;
    for (const s of [-1, 1]) {
      const t = psion(c.g, s * 0.75, -0.45, 0.85);
      t.position.y = 0.35;
      t.rotation.y = s * -0.3;
      c.add(new THREE.TorusGeometry(0.22, 0.03, 4, 12), psi(), 0, 0.02, 0, t, false, [PI / 2, 0, 0]);
    }
    for (const s of [-1, 1]) B(0.03, 0.03, 0.85, s * 0.38, 1.95, -0.22, psi(), c.g, false, [0, s * 1.0, 0]); // arcs between the three heads
    c.legs.push(...lead.userData.hips);
    c.muzzle.position.set(0, 1.18, 0.55);
    lead.add(c.muzzle);
    c.height = 2.2;
  },
};
