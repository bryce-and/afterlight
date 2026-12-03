import * as THREE from 'three';
import { ELEMENTS, EXOTIC_WEAPONS } from './data.js';
import { FRAMES } from './frames.js';
import { sightFor } from './sights.js';
import { BOW } from './bow-rules.js';
import { hashStr } from './util.js';
import { mat } from './world.js';
import { IMPERIAL_LOOK } from './dungeon-loot.js';
import { CRUCIBLE_LOOK } from './crucible-loot.js';

// Viewmodel guns are authored in "f" coordinates: f = metres forward of the
// pistol grip (model z = -f), y = up from the bore line, x = right.
// Every gun's sight line sits at height S; when aiming, the viewmodel moves to
// (0, -S, -adsDist) so the sight's reticle lands exactly on screen centre,
// which is where hitscan shots go.

const BODY = { common: 0x8b929b, uncommon: 0x5e8a66, rare: 0x56739e, legendary: 0x6e5a8f, exotic: 0xc9a046 };
const DS = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8, side: THREE.DoubleSide });
const darkDS = DS(0x23272d);
const lensMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
const retCache = new Map();
function retMat(color, opacity = 1) {
  const k = `${color}|${opacity}`;
  if (!retCache.has(k)) retCache.set(k, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide, toneMapped: false }));
  return retCache.get(k);
}
const RED = 0xff3b30;

function kit(g) {
  const add = (geo, m, x, y, f, rx = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, -f);
    o.rotation.x = rx;
    g.add(o);
    return o;
  };
  return {
    add,
    B: (w, h, l, x, y, f, m, rx = 0) => add(new THREE.BoxGeometry(w, h, l), m, x, y, f, rx),
    // cylinder along the barrel axis; r2 is the radius at the forward end
    T: (r, l, x, y, f, m, sides = 10, r2 = r, open = false) => {
      const geo = new THREE.CylinderGeometry(r2, r, l, sides, 1, open);
      geo.rotateX(-Math.PI / 2);
      return add(geo, m, x, y, f);
    },
    // side-profile polygon [[f, y], ...] extruded to width w (centred on x)
    P: (pts, w, m, x = 0, holes = [], bevel = 0.003) => {
      const shape = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
      for (const h of holes) shape.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
      const depth = Math.max(0.001, w - bevel * 2);
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 4 });
      geo.translate(0, 0, -depth / 2);
      geo.rotateY(Math.PI / 2);
      return add(geo, m, x, 0, 0);
    },
  };
}

// ---------------------------------------------------------------------------
// Sights
// ---------------------------------------------------------------------------
function ironSights(k, m, S, rearF, rearBase, frontF, frontBase, dot = 0x7dff9a, style = 'notch') {
  if (style === 'ghost') { // H32: a ring (aperture) rear sight; the front post tip sits in its centre, on the sight line
    k.add(new THREE.TorusGeometry(0.011, 0.003, 4, 14), m, 0, S, rearF);
    const gh = S - 0.014 - rearBase;
    if (gh > 0) k.B(0.012, gh, 0.014, 0, rearBase + gh / 2, rearF, m);
  } else {
  // rear notch: two ears whose tops sit on the sight line, with a 1.2cm gap
  k.B(0.012, 0.014, 0.012, -0.012, S - 0.007, rearF, m);
  k.B(0.012, 0.014, 0.012, 0.012, S - 0.007, rearF, m);
  const rh = S - 0.014 - rearBase;
  if (rh > 0) k.B(0.038, rh, 0.014, 0, rearBase + rh / 2, rearF, m);
  }
  // front post: its tip (level with the ear tops) is the point of aim
  const fh = S - frontBase;
  k.B(0.007, fh, 0.007, 0, frontBase + fh / 2, frontF, m);
  k.add(new THREE.SphereGeometry(0.0034, 8, 6), retMat(dot), 0, S - 0.0024, frontF + 0.004);
}

/** U23 chunk C: a sight that is not a part of the gun: a bright dot with a soft halo, hanging on the sight line (y = S) over the barrel.
 *  At full ADS the sight line sits on the screen centre, so the dot is the point of aim. Nothing holds it up. */
function floatDot(k, S, f, color = 0xffd27a) {
  const halo = k.add(new THREE.CircleGeometry(0.012, 20), retMat(color, 0.2), 0, S, f + 0.0005);
  halo.renderOrder = 4;
  const ring = k.add(new THREE.RingGeometry(0.0064, 0.0078, 24), retMat(color, 0.6), 0, S, f);
  ring.renderOrder = 4;
  const dot = k.add(new THREE.CircleGeometry(0.0036, 14), retMat(0xfff4d8), 0, S, f - 0.0005); // nearest the eye
  dot.renderOrder = 5; dot.userData.sightDot = true;
  for (const m of [halo, ring, dot]) m.castShadow = false; // circles face +z: back toward the eye (the gun points -z)
}

function redDot(k, m, S, f, y0, r = 0.02, len = 0.045, color = RED) {
  k.T(r, len, 0, S, f, darkDS, 18, r, true);
  for (const e of [-1, 1]) k.add(new THREE.TorusGeometry(r, 0.0035, 4, 18), m, 0, S, f + (e * len) / 2);
  const mh = S - r - y0;
  if (mh > 0) k.B(0.022, mh, 0.03, 0, y0 + mh / 2, f, m);
  k.add(new THREE.CircleGeometry(r * 0.96, 20), lensMat, 0, S, f + len / 2);
  k.add(new THREE.CircleGeometry(0.0017, 12), retMat(color), 0, S, f + len / 2 - 0.002);
  k.add(new THREE.CircleGeometry(0.0045, 12), retMat(color, 0.25), 0, S, f + len / 2 - 0.0025);
}

function holo(k, m, S, f, y0, color = RED, o = {}) {
  const w = o.w ?? 0.066, h = o.h ?? 0.046, d = 0.026, style = o.style ?? 'ring';
  k.B(0.006, h + 0.006, d, -w / 2, S, f, m);
  k.B(0.006, h + 0.006, d, w / 2, S, f, m);
  k.B(w + 0.006, 0.006, d, 0, S + h / 2, f, m);
  k.B(w + 0.012, 0.016, 0.07, 0, S - h / 2 - 0.006, f - 0.015, m);
  const mh = S - h / 2 - 0.014 - y0;
  if (mh > 0) k.B(0.03, mh, 0.05, 0, y0 + mh / 2, f - 0.015, m);
  k.add(new THREE.PlaneGeometry(w, h), lensMat, 0, S, f + 0.004);
  if (style === 'dot') { // a lone dot
    k.add(new THREE.CircleGeometry(0.0016, 10), retMat(color), 0, S, f + 0.003);
    k.add(new THREE.CircleGeometry(0.0042, 12), retMat(color, 0.25), 0, S, f + 0.0028);
    return;
  }
  if (style === 'chevron') { // a chevron whose tip is the point of aim
    for (const sgn of [-1, 1]) k.add(new THREE.PlaneGeometry(0.011, 0.0017), retMat(color), sgn * 0.0038, S - 0.0038, f + 0.003).rotation.z = sgn * 0.75;
    k.add(new THREE.CircleGeometry(0.0012, 8), retMat(color), 0, S, f + 0.003);
    return;
  }
  k.add(new THREE.RingGeometry(0.0072, 0.0086, 28), retMat(color), 0, S, f + 0.003);
  k.add(new THREE.CircleGeometry(0.0013, 10), retMat(color), 0, S, f + 0.003);
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    k.add(new THREE.PlaneGeometry(dx ? 0.003 : 0.0009, dy ? 0.003 : 0.0009), retMat(color), dx * 0.0115, S + dy * 0.0115, f + 0.003);
  }
}

/** H32: an open ring reflex: a thin round frame on a post, a dot in the middle. */
function ringReflex(k, m, S, f, y0, color = RED, r = 0.026) {
  k.add(new THREE.TorusGeometry(r, 0.0028, 4, 20), m, 0, S, f);
  k.add(new THREE.TorusGeometry(r * 1.02, 0.0012, 4, 20), retMat(color, 0.5), 0, S, f + 0.002);
  const mh = S - r - y0;
  if (mh > 0) k.B(0.014, mh, 0.03, 0, y0 + mh / 2, f - 0.006, m);
  k.B(0.04, 0.006, 0.05, 0, S - r - 0.003, f - 0.004, m);
  k.add(new THREE.CircleGeometry(0.0015, 10), retMat(color), 0, S, f + 0.0015);
  k.add(new THREE.CircleGeometry(0.004, 12), retMat(color, 0.25), 0, S, f + 0.001);
}

function scope(k, m, S, fRear, fFront, y0, r = 0.03, color = RED, simple = false) {
  const len = fFront - fRear, c = (fRear + fFront) / 2;
  k.T(r, len * 0.6, 0, S, c, darkDS, 18, r, true);
  k.T(r, len * 0.25, 0, S, fFront - len * 0.125, darkDS, 18, r * 1.35, true);
  k.T(r * 1.15, len * 0.2, 0, S, fRear + len * 0.1, darkDS, 18, r * 1.15, true);
  for (const f of [fRear, fFront]) k.add(new THREE.TorusGeometry(f === fFront ? r * 1.35 : r * 1.15, 0.004, 4, 20), m, 0, S, f);
  k.B(0.014, 0.016, 0.016, 0, S + r + 0.007, c, m);
  k.B(0.016, 0.014, 0.016, r + 0.007, S, c, m);
  for (const f of [fRear + len * 0.28, fFront - len * 0.38]) {
    k.add(new THREE.TorusGeometry(r + 0.004, 0.005, 4, 16), m, 0, S, f);
    const mh = S - r - y0;
    if (mh > 0) k.B(0.02, mh, 0.018, 0, y0 + mh / 2, f, m);
  }
  const rf = fFront - 0.004;
  k.add(new THREE.CircleGeometry(r * 1.3, 24), lensMat, 0, S, fFront);
  const ink = retMat(0x0b0c0e), t = 0.0011, R = r * 1.3;
  if (simple) {
    // plain thin crosshair with a dot
    k.add(new THREE.PlaneGeometry(R * 2, t * 0.6), ink, 0, S, rf);
    k.add(new THREE.PlaneGeometry(t * 0.6, R * 2), ink, 0, S, rf);
    k.add(new THREE.CircleGeometry(0.0011, 10), retMat(color), 0, S, rf + 0.0005);
    return;
  }
  // duplex crosshair: thick outer posts, thin centre lines, red centre dot
  for (const s of [-1, 1]) {
    k.add(new THREE.PlaneGeometry(R * 0.7, t * 2), ink, s * (R * 0.3 + R * 0.35), S, rf);
    k.add(new THREE.PlaneGeometry(t * 2, R * 0.7), ink, 0, S + s * (R * 0.3 + R * 0.35), rf);
  }
  k.add(new THREE.PlaneGeometry(R * 0.6, t * 0.5), ink, 0, S, rf);
  k.add(new THREE.PlaneGeometry(t * 0.5, R * 0.6), ink, 0, S, rf);
  k.add(new THREE.CircleGeometry(0.0012, 10), retMat(color), 0, S, rf + 0.0005);
}


/** U31 sights as real optics: the weapon's rolled sight (Red Dot, Holographic Ring, Micro Reflex) is a housing mounted on the gun, its dot or ring on the sight line S, so it is the point of aim. */
function sightMount(k, item, m, S, f, y0) {
  const id = sightFor(item).id;
  if (id === 'holo') return holo(k, m, S, f, y0, RED, { w: 0.05, h: 0.038 });
  if (id === 'reflex') return holo(k, m, S, f, y0, RED, { style: 'chevron', w: 0.038, h: 0.03 });
  return redDot(k, m, S, f, y0, 0.016, 0.04, RED);
}

// ---------------------------------------------------------------------------
// H32: sights by frame. Every gun of one archetype frame (all Rapid-Fire autos, all Precision scouts...) wears the same sight;
// the frames of one family differ. Hand cannons, glaives and swords keep their own sights.
// ---------------------------------------------------------------------------
const GREEN = 0x7dff9a, AMBER = 0xff9a3c, CYAN = 0x5fd8ff, WHITE = 0xffffff;
/** The frame's place in its family's list (hand cannons, swords and glaives never ask). */
function frameIdx(item) { return Math.max(0, Object.keys(FRAMES[item.arch] || {}).indexOf(item.frame)); }
// Each family walks its own ordered list, so Rapid-Fire autos always share a sight, Precision autos wear another, and a pulse rifle never matches an auto.
const OPTIC_LISTS = {
  auto: ['holo', 'ring', 'micro', 'prism'],
  pulse: ['dot', 'chevron', 'holoG', 'prism', 'ring', 'dotG'],
  smg: ['micro', 'ring', 'chevron', 'holoA'],
  rocket: ['prism', 'holoA'],
  mg: ['holoG', 'ring', 'prism'],
  xenophage: ['holoG', 'ring', 'prism'],
  trace: ['holoA', 'chevron', 'ring'],
  linear: ['ring', 'holoG', 'chevron', 'micro'],
};
const SCOPE_LISTS = { scout: ['simple', 'tactical', 'slim', 'amber'], sniper: ['long', 'fat', 'slim', 'amber'] };
const IRON_LISTS = {
  forerunner: [['notch', AMBER], ['ghost', WHITE]],
  glauncher: [['ghost', AMBER], ['notch', GREEN], ['ghost', CYAN]],
};
const pick = (list, item) => list[frameIdx(item) % list.length];
/** Reflex, holo, ring, micro and prism optics on the rail. A Linear Fusion Rifle's list has no scopes (low zoom). */
function optic(k, item, m, S, f, y0, rDot = 0.02, col = RED) {
  switch (pick(OPTIC_LISTS[item.arch] || OPTIC_LISTS.auto, item)) {
    case 'holo': return holo(k, m, S, f, y0, col);
    case 'holoG': return holo(k, m, S, f, y0, GREEN);
    case 'holoA': return holo(k, m, S, f, y0, AMBER);
    case 'chevron': return holo(k, m, S, f, y0, col === RED ? CYAN : col, { style: 'chevron', w: 0.058, h: 0.04 });
    case 'micro': return holo(k, m, S, f, y0, col, { style: 'dot', w: 0.036, h: 0.028 });
    case 'ring': return ringReflex(k, m, S, f, y0, col === RED ? GREEN : col);
    case 'dot': return redDot(k, m, S, f, y0, rDot, 0.045, col);
    case 'dotG': return redDot(k, m, S, f, y0, rDot * 1.2, 0.06, GREEN);
    default: // prism: a short fat sight with a top post
      scope(k, m, S, f - 0.04, f + 0.06, y0, 0.03, col, true);
      return k.B(0.006, 0.016, 0.05, 0, S + 0.045, f + 0.01, m);
  }
}
/** Scopes for the long guns (scout, sniper): thin crosshair, duplex, wide, slim, short tactical, amber. */
function scopeFit(k, item, m, S, rear, front, y0, r, col = RED) {
  switch (pick(SCOPE_LISTS[item.arch] || SCOPE_LISTS.sniper, item)) {
    case 'simple': return scope(k, m, S, rear, front, y0, r, col, true);
    case 'tactical': return scope(k, m, S, rear + 0.02, front - 0.03, y0, r * 1.08, GREEN, true);
    case 'slim': return scope(k, m, S, rear - 0.03, front + 0.05, y0, r * 0.78, col);
    case 'fat': return scope(k, m, S, rear, front - 0.02, y0, r * 1.18, GREEN);
    case 'amber': return scope(k, m, S, rear, front, y0, r * 1.12, AMBER, true);
    default: return scope(k, m, S, rear, front, y0, r, col);
  }
}
/** Iron sights: a notch or ring rear with a colored front dot. */
function ironFit(k, item, m, S, rearF, rearBase, frontF, frontBase) {
  const v = pick(IRON_LISTS[item.arch] || IRON_LISTS.glauncher, item);
  return ironSights(k, m, S, rearF, rearBase, frontF, frontBase, v[1], v[0]);
}

// H32: every named gun keeps its own color scheme, so two autos in the inventory never look alike. The name's hash picks the hue
// of the body, a second hue for the barrel and trim, and how bright and saturated both are.
const GUN_OVERRIDES = { 'Khvostov 7G-02': { body: 0x15171a, mid: 0x2b2f33 } }; // military black rifle (Bryce)
function gunScheme(item) {
  if (GUN_OVERRIDES[item.name]) return GUN_OVERRIDES[item.name];
  const h = hashStr(String(item.name)), h2 = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0;
  const hue = (h % 360) / 360, hue2 = (hue + 0.18 + (h2 % 55) / 100) % 1;
  const body = new THREE.Color().setHSL(hue, 0.5 + (h2 % 5) * 0.08, 0.2 + ((h >>> 9) % 4) * 0.05);
  const mid = new THREE.Color().setHSL(hue2, 0.55 + ((h2 >>> 7) % 4) * 0.1, 0.42 + ((h2 >>> 11) % 3) * 0.08);
  return { body: body.getHex(), mid: mid.getHex() };
}

// ---------------------------------------------------------------------------
// Shared parts
// ---------------------------------------------------------------------------
function grip(k, m, f = 0, w = 0.036) {
  k.P([[f - 0.03, -0.04], [f + 0.025, -0.04], [f + 0.002, -0.145], [f - 0.055, -0.135]], w, m);
}
function triggerGuard(k, m, steel, f = 0.025, top = -0.04) {
  k.P([[f, top], [f + 0.055, top], [f + 0.05, top - 0.035], [f - 0.005, top - 0.035]], 0.012, m, 0,
    [[[f + 0.006, top - 0.005], [f + 0.047, top - 0.005], [f + 0.043, top - 0.029], [f + 0.002, top - 0.029]]], 0.001);
  k.B(0.004, 0.02, 0.006, 0, top - 0.014, f + 0.02, steel, 0.3);
}
function rail(k, m, teeth, y, fFrom, fTo, w = 0.034) {
  k.B(w, 0.01, fTo - fFrom, 0, y, (fFrom + fTo) / 2, m);
  const n = Math.floor((fTo - fFrom) / 0.028);
  for (let i = 0; i <= n; i++) k.B(w + 0.004, 0.005, 0.01, 0, y + 0.007, fFrom + i * 0.028, teeth);
}

function flashMesh(color) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(0.2, 0.2);
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(geo, m); p.rotation.z = (i * Math.PI) / 3; g.add(p); }
  const side = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.3), m);
  side.rotation.y = Math.PI / 2; side.position.z = -0.1; g.add(side);
  g.visible = false;
  return g;
}

function finish(g, { muzzleF, muzzleY = 0, S, hip, ads, flash = 0xffd27a, gripF = 0 }) {
  const { B } = kit(g);
  const sleeve = B(0.1, 0.1, 0.42, 0.05, -0.22, gripF - 0.26, mat(0x3a3f47));
  sleeve.rotation.x = 0.4;
  sleeve.userData.hand = true;
  B(0.075, 0.085, 0.1, 0.0, -0.1, gripF - 0.02, mat(0x24272c)).userData.hand = true;
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, muzzleY, -muzzleF);
  g.add(muzzle);
  const fl = flashMesh(flash);
  muzzle.add(fl);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  g.userData = { muzzle, flash: fl, hip: new THREE.Vector3(...hip), ads: new THREE.Vector3(0, -S, -ads), sightY: S };
  return g;
}

// ---------------------------------------------------------------------------
// Guns
// ---------------------------------------------------------------------------
const EXO_LOOK = Object.fromEntries(EXOTIC_WEAPONS.map((e) => [e.name, e.look]));

export function buildGunModel(item) {
  const look = item.rarity === 'exotic' ? EXO_LOOK[item.name] : item.dungeon ? IMPERIAL_LOOK : item.crucible ? CRUCIBLE_LOOK : null; // U23: dungeon legendaries wear the Imperial look; U25: Crucible ones the crimson and gunmetal look
  if (look?.model) return CUSTOM_GUNS[look.model](item, look); // H22: an exotic with its own model replaces the archetype's base
  const g = buildBaseGun(item, look);
  if (look) exoticParts(g, look);
  return g;
}

// ---------------------------------------------------------------------------
// U37 Combat Bows. The riser stands right of the sight line with the sight on its left side, reaching to x = 0 (so aiming looks through it). The
// bow is held on its side from the hip and rolls upright to aim (poseBow). String, arrow and limbs hang in `userData.bow`. One 3D sight per frame and per exotic.
// ---------------------------------------------------------------------------
const BOW_X = 0.052, BOW_CANT = 1.25; // riser offset from the sight line; roll from the hip (radians)
const ELBOW = 0.25; // wrist to elbow along the draw arm
function bowModel(item, { k, g, body, mid, dark, steel, gripM, glow, fc }) {
  const { B, P, add } = k;
  const style = sightFor(item).id, big = item.arch === 'leviathan';
  const S = 0.085, X = BOW_X;
  const reach = big ? 0.46 : style === 'ring' ? 0.33 : style === 'gate' ? 0.41 : 0.37; // limb length above and below the grip
  const w = big ? 0.045 : style === 'gate' ? 0.034 : 0.026;
  const F = 0.06; // the riser sits this far forward of the grip
  // riser: grip, arrow shelf and the two limb pockets
  B(0.034, 0.12, 0.045, X, -0.045, F, gripM);
  B(0.03, 0.15, 0.03, X + 0.006, 0.085, F, body);
  P([[F - 0.03, 0.02], [F + 0.035, 0.02], [F + 0.02, -0.0], [F - 0.02, -0.0]], 0.05, dark, X - 0.012);
  for (const y of [0.17, -0.12]) B(0.04, 0.035, 0.05, X, y, F, mid);
  B(0.036, 0.012, 0.047, X, -0.1, F, glow);
  // limbs: two angled segments each, tips swept toward the target
  const limbs = [], tips = [], trims = [];
  for (const up of [1, -1]) {
    const L = new THREE.Group(); L.position.set(X, up > 0 ? 0.18 : -0.13, -F); g.add(L);
    const a = new THREE.Mesh(new THREE.BoxGeometry(w, reach * 0.6, 0.02), body); a.position.set(0, up * reach * 0.3, 0.012); a.rotation.x = up * 0.12; L.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, reach * 0.45, 0.014), mid); b.position.set(0, up * reach * 0.77, 0.012); b.rotation.x = -up * 0.42; L.add(b);
    const e = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, reach * 0.42, 0.006), glow); e.position.set(-w * 0.35, up * reach * 0.34, 0.012); e.rotation.x = up * 0.12; L.add(e); trims.push(e);
    const tip = new THREE.Object3D(); tip.position.set(0, up * reach * 0.96, 0.058); L.add(tip);
    limbs.push(L); tips.push(tip);
    if (big) { const barb = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.11, 4), steel); barb.position.set(0, up * reach, -0.015); barb.rotation.x = -up * 1.0; L.add(barb); }
    if (style === 'crescent') { const wing = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.12, 0.05), glow); wing.position.set(0.01, up * reach * 0.6, -0.025); wing.rotation.x = up * 0.5; L.add(wing); }
    if (style === 'fork') for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.05, 4), glow); t.position.set(0.012, up * reach * (0.3 + i * 0.22), -0.02); t.rotation.x = -up * 1.2; L.add(t); }
    if (style === 'hex') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 6).rotateZ(Math.PI / 2), dark); h.position.set(0, up * reach * 0.45, 0.012); L.add(h); }
  }
  // string halves (posed each frame) and the nocked arrow
  const strM = new THREE.MeshBasicMaterial({ color: 0xcfd6e0 });
  const strings = [0, 1].map(() => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 1, 0.0035), strM); g.add(s); return s; });
  const arrow = new THREE.Group(); g.add(arrow);
  const al = big ? 0.56 : 0.44, ar = big ? 1.8 : 1;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.007 * ar, 0.007 * ar, al), steel); shaft.position.z = -al / 2; arrow.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.014 * ar, 0.05 * ar, 4).rotateX(-Math.PI / 2), glow); head.position.z = -al - 0.02; arrow.add(head);
  for (const [dx, dy] of [[1, 0], [0, 1]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.004 + dx * 0.03, 0.004 + dy * 0.03, 0.06), mid); f.position.z = -0.05; arrow.add(f); }
  // the sight on the riser, 6 cm ahead of it, centred on the sight line
  const sf = F + 0.04, lit = new THREE.MeshBasicMaterial({ color: fc }), pips = [];
  const at = (geo, m, x, y, rz = 0) => { const o = add(geo, m, x, y, sf); o.rotation.z = rz; return o; };
  B(X - 0.014, 0.006, 0.01, X / 2 + 0.002, S - 0.034, sf, dark); // sight arm, out from the riser's left side
  const dot = (y, r = 0.0022) => at(new THREE.SphereGeometry(r, 6, 4), lit, 0, y);
  if (style === 'ring') { at(new THREE.TorusGeometry(0.024, 0.0022, 4, 24), dark, 0, S); dot(S); B(0.003, 0.012, 0.004, 0, S - 0.03, sf, dark); }
  else if (style === 'pin') {
    at(new THREE.TorusGeometry(0.03, 0.0018, 4, 28, Math.PI * 1.35), dark, 0, S, -Math.PI * 0.17);
    for (const [i, y] of [S, S - 0.012, S - 0.022].entries()) { dot(y, i ? 0.0016 : 0.0024); B(X - 0.014, 0.0012, 0.0012, X / 2 - 0.003, y, sf, steel); } // each pin's line runs right, into the riser
  } else if (style === 'gate') {
    for (const [x, y, ww, hh] of [[0, S + 0.026, 0.056, 0.004], [0, S - 0.028, 0.056, 0.004], [-0.027, S, 0.004, 0.056], [0.027, S, 0.004, 0.056]]) B(ww, hh, 0.006, x, y, sf, dark);
    dot(S);
    for (const x of [-0.015, 0.015]) B(0.012, 0.002, 0.002, x, S, sf, lit);
  } else if (style === 'yoke') { // a harpoon yoke: two heavy barbed prongs and a bead between them
    for (const x of [-1, 1]) { B(0.007, 0.05, 0.012, x * 0.028, S - 0.008, sf, steel); at(new THREE.ConeGeometry(0.008, 0.02, 4), lit, x * 0.022, S + 0.022, x * 0.7); }
    B(0.06, 0.007, 0.012, 0, S - 0.033, sf, steel); dot(S, 0.0028);
  } else if (style === 'fork') { // three prongs showing the split
    for (const [x, rz] of [[-0.024, 0.35], [0, 0], [0.024, -0.35]]) B(0.0035, 0.024, 0.004, x, S - 0.022, sf, dark).rotation.z = rz;
    for (const x of [-0.028, 0, 0.028]) at(new THREE.SphereGeometry(x ? 0.002 : 0.0026, 6, 4), lit, x, x ? S - 0.006 : S);
  } else if (style === 'crescent') { // a winged crescent under the bead
    at(new THREE.TorusGeometry(0.028, 0.003, 4, 24, Math.PI), glow, 0, S, Math.PI);
    for (const x of [-1, 1]) B(0.018, 0.0025, 0.004, x * 0.035, S + 0.005, sf, glow).rotation.z = x * 0.5;
    dot(S);
  } else { // hex: the Warmind sight
    at(new THREE.TorusGeometry(0.03, 0.0022, 4, 6), dark, 0, S);
    at(new THREE.TorusGeometry(0.012, 0.0012, 4, 6), lit, 0, S, Math.PI / 6); dot(S, 0.0018);
    for (const x of [-0.012, 0, 0.012]) pips.push(at(new THREE.OctahedronGeometry(0.0042, 0), new THREE.MeshBasicMaterial({ color: 0x4a2c1a }), x, S - 0.042)); // Guidance Ring charges
  }
  const out = finish(g, { muzzleF: 0.4, muzzleY: 0.025, S, hip: [0.16, -0.23, -0.72], ads: 0.62, flash: fc, gripF: 0.04 });
  for (const o of out.children) if (o.userData.hand) o.position.x += X; // the bow hand holds the riser, left of the sight line
  // the draw arm: glove on the string, a short forearm to a bent elbow, then the upper arm back to the shoulder (all marked as hands, so
  // icons and third person hide it)
  const hand = new THREE.Group(); out.add(hand);
  const piece = (w, h, d, x, y, z, color, to = hand) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); m.userData.hand = true; m.castShadow = m.receiveShadow = false; to.add(m); };
  piece(0.05, 0.062, 0.06, 0.012, -0.006, 0.03, 0x24272c);                       // palm
  for (const y of [0.018, -0.006, -0.03]) piece(0.036, 0.018, 0.028, -0.006, y, -0.004, 0x2e3238); // fingers hooked on the string
  // slim tapered limbs and a rounded elbow: square blocks this close to the camera read as a pile of boxes
  const limb = (near, far, len, z, color, to = hand, x = 0.012, y = -0.008) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(far, near, len, 7).rotateX(Math.PI / 2), mat(color)); m.position.set(x, y, z); m.userData.hand = true; m.castShadow = m.receiveShadow = false; to.add(m); };
  limb(0.036, 0.036, 0.05, 0.082, 0x8a93a3);                                      // cuff
  limb(0.03, 0.043, ELBOW - 0.09, (ELBOW + 0.09) / 2, 0x565e6c);                  // forearm
  const upper = new THREE.Group(); upper.position.set(0.012, -0.008, ELBOW); hand.add(upper);
  const joint = new THREE.Mesh(new THREE.IcosahedronGeometry(0.046, 1), mat(0x4a515e)); joint.userData.hand = true; joint.castShadow = joint.receiveShadow = false; upper.add(joint);
  limb(0.044, 0.052, 0.32, 0.16, 0x4a515e, upper, 0, 0);                          // upper arm
  out.userData.bow = { tips, limbs, strings, arrow, hand, upper, trims, aim: 0, sprint: 0, view: new THREE.Quaternion(), F, lit, base: fc, pips, travel: big ? 0.24 : 0.19 };
  poseString(out.userData.bow, 0);
  out.rotation.z = 0;
  return out;
}
const _a = new THREE.Vector3(), _n = new THREE.Vector3(), _d = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1);
const _q = new THREE.Quaternion(), _h = new THREE.Quaternion(), _e = new THREE.Euler();
/** Pulls the string back by draw share `d`: limbs flex, both string halves run from their tip to the nock, the arrow rides back. */
function poseString(bow, d) {
  const { tips, limbs, strings, arrow, F, travel } = bow;
  limbs[0].rotation.x = 0.13 * d; limbs[1].rotation.x = -0.13 * d;
  const nockZ = -F + 0.07 + travel * d;
  _n.set(BOW_X - 0.022, 0.025, nockZ);
  for (let i = 0; i < 2; i++) {
    const L = limbs[i];
    _a.copy(tips[i].position).applyEuler(L.rotation).add(L.position);
    _d.copy(_n).sub(_a);
    strings[i].position.copy(_a).addScaledVector(_d, 0.5);
    strings[i].scale.y = _d.length();
    strings[i].quaternion.setFromUnitVectors(_Y, _d.normalize());
  }
  arrow.position.copy(_n);
  // the arm is aimed in screen space (the weapon's pose is undone), so the elbow always bends out to the right and the upper arm drops back
  // to the shoulder; sprinting, the hand leaves the string and drops out of view, and the bow is carried one-handed
  const sp = bow.sprint;
  _q.copy(bow.view).invert();
  bow.hand.position.copy(_n).add(_d.set(0.22, -0.5, 0.12).multiplyScalar(sp).applyQuaternion(_q));
  bow.hand.quaternion.setFromUnitVectors(_Z, _d.set(0.8, -0.36, 0.46).normalize().applyQuaternion(_q));
  bow.upper.quaternion.setFromUnitVectors(_Z, _d.set(-0.1, -0.84, 0.52).normalize().applyQuaternion(_q).applyQuaternion(_h.copy(bow.hand.quaternion).invert()));
  // aiming, the string and the draw arm are out of view, as in Destiny 2: only the bow, its sight and the arrow remain
  strings[0].visible = strings[1].visible = bow.aim < 0.5;
  bow.hand.visible = bow.aim < 0.5 && sp < 0.6;
  for (const t of bow.trims) t.visible = bow.aim < 0.5; // the limb's bright edge reads as a string down the middle of the view
}
/** Per frame: pose a held bow from the weapon's draw. The arrow is gone while the next one nocks; a failing hold shakes the bow.
 * Returns the roll to add: on its side (sight up) from the hip, upright as `aim` reaches 1. */
export function poseBow(bow, w, vm, aim, sprint = 0) {
  const d = Math.min(1, w.draw || 0), roll = -BOW_CANT * (1 - Math.min(1, aim));
  bow.aim = Math.min(1, aim); bow.sprint = sprint;
  bow.view.setFromEuler(_e.set(vm.rotation.x, vm.rotation.y, vm.rotation.z)); // last frame's weapon pose, roll included
  poseString(bow, d);
  bow.arrow.visible = w.ammo > 0 && !w.reloading;
  if (!bow.arrow.visible) { bow.hand.position.x += 0.1; bow.hand.position.y -= 0.14; bow.hand.position.z += 0.1; } // reaching back for the next arrow
  const warn = (w.draw || 0) >= 1 ? Math.max(0, 1 - (w.A.draw.hold - (w.hold || 0)) / BOW.warn) : 0;
  // the sight's lights: gold at full draw, red as the hold gives out, green in the poison window, Arc blue while Lightning Rod is armed
  const poison = w.has('poisonarrow') && d >= BOW.forgive && (w.hold || 0) <= BOW.monarque.window;
  bow.lit.color.setHex(warn > 0 ? 0xff4a30 : poison ? 0x5cff6a : d >= 1 ? 0xffe9a8 : w.rodArmed ? 0x8ff0ff : bow.base);
  bow.pips.forEach((p, i) => p.material.color.setHex(i < (w.charges || 0) ? 0xffa040 : 0x4a2c1a));
  if (warn > 0) { vm.position.x += (Math.random() - 0.5) * 0.012 * warn; vm.position.y += (Math.random() - 0.5) * 0.012 * warn; }
  return roll;
}

// ---------------------------------------------------------------------------
// H22: exotics with a model of their own (look.model). Same conventions as buildBaseGun: f is forward of the grip,
// S the sight line (the reticle sits exactly on it, so aiming down sights looks through it), finish() adds hands and muzzle.
// ---------------------------------------------------------------------------
const CUSTOM_GUNS = {
  // Blight Edge: a Taken pump shotgun. Dark gunmetal receiver and pistol grip at the back; the boxy barrel shroud fades from
  // gunmetal into glowing Taken white toward the muzzle, with a white muzzle brace hanging under it; a dark pump with honeycomb
  // cut-outs under the barrel; an open reflex sight on the receiver.
  blightEdge(item) {
    const g = new THREE.Group();
    const k = kit(g);
    const { B, T, P, add } = k;
    const gun = mat(0x1a2124), gun2 = mat(0x262f33), steel = mat(0x56616a), hex = mat(0x07090a);
    const fade = [mat(0x59636a), mat(0x9aa3aa), mat(0xd9dee4, { emissive: 0xc8d4ff, emissiveIntensity: 0.25 })];
    const white = mat(0xf4f7fb, { emissive: 0xdfe8ff, emissiveIntensity: 0.9 });
    const S = 0.112;
    // receiver and pistol grip (no stock)
    P([[-0.11, 0.05], [0.16, 0.05], [0.18, 0.03], [0.18, -0.035], [0.06, -0.045], [-0.08, -0.045], [-0.11, -0.02]], 0.064, gun);
    B(0.066, 0.012, 0.2, 0, 0.012, 0.02, gun2); // ejection-port band
    for (const x of [-1, 1]) B(0.004, 0.008, 0.07, x * 0.034, 0.012, 0.06, steel); // side slots
    k.add(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 10).rotateZ(Math.PI / 2), gun2, 0, -0.005, 0.105); // receiver pin
    P([[-0.035, -0.04], [0.02, -0.04], [-0.005, -0.16], [-0.06, -0.155], [-0.07, -0.13]], 0.038, gun2); // pistol grip, raked back
    for (let i = 0; i < 4; i++) B(0.04, 0.004, 0.03, 0, -0.07 - i * 0.022, -0.02 - i * 0.006, hex); // grip texture
    triggerGuard(k, gun, steel);
    k.add(new THREE.CylinderGeometry(0.03, 0.03, 0.068, 12).rotateZ(Math.PI / 2), gun, 0, 0.012, -0.1); // rounded back end
    // barrel shroud: four boxy sections fading from gunmetal to Taken white
    const secs = [[0.17, 0.27, fade[0]], [0.27, 0.36, fade[1]], [0.36, 0.45, fade[2]], [0.45, 0.63, white]];
    for (const [a, b, m] of secs) B(0.07, 0.068, b - a, 0, 0.012, (a + b) / 2, m);
    B(0.05, 0.01, 0.42, 0, 0.051, 0.41, white); // top strip
    for (let i = 0; i < 9; i++) for (const x of [-1, 1]) add(new THREE.SphereGeometry(0.0045, 6, 4), steel, x * 0.0355, 0.03, 0.22 + i * 0.045); // rivets
    for (const x of [-1, 1]) B(0.004, 0.006, 0.3, x * 0.0355, -0.004, 0.42, fade[1]); // lower side seams
    T(0.017, 0.02, 0, 0.012, 0.64, gun, 10); // bore
    // white muzzle brace hanging under the barrel's end, ribbed
    P([[0.56, -0.02], [0.64, -0.02], [0.66, -0.06], [0.64, -0.135], [0.6, -0.14], [0.585, -0.06]], 0.06, white);
    for (let i = 0; i < 5; i++) B(0.064, 0.004, 0.012, 0, -0.07 - i * 0.014, 0.632 + (i % 2) * 0.002, fade[1]);
    // pump: a dark rounded handguard with honeycomb cut-outs, on a tube under the barrel
    T(0.014, 0.4, 0, -0.035, 0.38, steel, 10);
    P([[0.22, -0.025], [0.5, -0.025], [0.52, -0.045], [0.5, -0.085], [0.24, -0.09], [0.22, -0.065]], 0.06, gun);
    const hexGeo = new THREE.CylinderGeometry(0.0115, 0.0115, 0.004, 6).rotateZ(Math.PI / 2);
    for (const x of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) add(hexGeo, hex, x * 0.0302, -0.046 - r * 0.02, 0.255 + i * 0.026 + r * 0.013);
    B(0.05, 0.03, 0.04, 0, -0.05, 0.2, gun2); // pump collar
    // open reflex sight on the receiver: a square hood over a lens, white reticle on the sight line
    rail(k, gun, gun2, 0.055, -0.07, 0.12);
    holo(k, gun2, S, 0.02, 0.06, 0xeaf6ff);
    B(0.012, 0.03, 0.03, 0.04, S - 0.012, 0.0, gun2); // adjustment turret
    return finish(g, { muzzleF: 0.65, muzzleY: 0.012, S, hip: [0.21, -0.21, -0.5], ads: 0.33, flash: 0xe8eeff });
  },
};

function buildBaseGun(item, look) {
  const g = new THREE.Group();
  const k = kit(g);
  const { B, T, P } = k;
  const scheme = look ? null : gunScheme(item);
  const body = mat(look?.body ?? scheme.body);
  const dark = mat(0x262a30), mid = mat(scheme ? scheme.mid : 0x454b54), steel = mat(0x6a7078), gripM = mat(0x1d2024), wood = mat(0x5a3d2b);
  const el = ELEMENTS[item.element];
  const glow = mat(el.hex, { emissive: el.hex, emissiveIntensity: 1.4 });
  const fc = item.element === 'kinetic' ? 0xffd27a : el.hex;
  let S;
  switch (item.arch) {
    case 'auto': {
      S = 0.104;
      P([[-0.13, 0.045], [0.2, 0.045], [0.24, 0.025], [0.24, -0.035], [0.06, -0.045], [-0.13, -0.04]], 0.058, body);
      rail(k, dark, mid, 0.05, -0.1, 0.22);
      P([[0.24, 0.038], [0.5, 0.032], [0.53, 0.012], [0.53, -0.02], [0.5, -0.035], [0.24, -0.04]], 0.052, mid);
      for (let i = 0; i < 4; i++) B(0.058, 0.008, 0.028, 0, 0.0, 0.3 + i * 0.055, dark);
      T(0.011, 0.14, 0, 0.006, 0.58, steel); T(0.017, 0.045, 0, 0.006, 0.66, dark, 6);
      P([[0.07, -0.04], [0.13, -0.04], [0.17, -0.17], [0.11, -0.185]], 0.034, dark);
      grip(k, gripM); triggerGuard(k, dark, steel);
      P([[-0.13, 0.035], [-0.37, 0.03], [-0.39, -0.09], [-0.33, -0.1], [-0.13, -0.035]], 0.04, dark, 0, [[[-0.18, 0.012], [-0.31, 0.01], [-0.32, -0.06], [-0.21, -0.03]]]);
      B(0.022, 0.012, 0.04, 0.035, 0.028, -0.04, mid);
      B(0.066, 0.01, 0.2, 0, 0.02, 0.07, glow);
      optic(k, item, dark, S, 0.06, 0.055);
      return finish(g, { muzzleF: 0.69, muzzleY: 0.006, S, hip: [0.21, -0.22, -0.5], ads: 0.33, flash: fc });
    }
    case 'hand': {
      S = 0.058;
      P([[-0.06, 0.03], [0.12, 0.03], [0.13, 0.005], [0.12, -0.03], [-0.02, -0.035], [-0.065, -0.005]], 0.04, body);
      T(0.033, 0.062, 0, 0.0, 0.055, steel, 8);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; B(0.007, 0.007, 0.064, Math.cos(a) * 0.031, Math.sin(a) * 0.031, 0.055, dark); }
      T(0.007, 0.075, 0, 0, 0.055, dark, 6);
      P([[0.12, 0.034], [0.31, 0.03], [0.315, 0.0], [0.31, -0.022], [0.12, -0.024]], 0.032, body);
      B(0.012, 0.007, 0.19, 0, 0.035, 0.215, dark);
      B(0.026, 0.016, 0.16, 0, -0.03, 0.21, dark);
      T(0.0095, 0.004, 0, 0.004, 0.318, mat(0x0a0a0a));
      P([[-0.05, 0.02], [-0.038, 0.02], [-0.062, 0.042], [-0.074, 0.037]], 0.012, steel);
      P([[-0.035, -0.03], [0.02, -0.03], [-0.005, -0.135], [-0.075, -0.13], [-0.068, -0.04]], 0.038, wood);
      triggerGuard(k, dark, steel, 0.0, -0.03);
      B(0.044, 0.006, 0.13, 0, 0.016, 0.05, glow);
      sightMount(k, item, dark, S, 0.05, 0.034);
      return finish(g, { muzzleF: 0.32, muzzleY: 0.004, S, hip: [0.19, -0.2, -0.48], ads: 0.36, flash: fc });
    }
    case 'pulse': {
      S = 0.096;
      P([[-0.22, 0.05], [0.18, 0.05], [0.22, 0.03], [0.22, -0.045], [0.09, -0.055], [-0.22, -0.065]], 0.066, body);
      rail(k, dark, mid, 0.055, -0.15, 0.16);
      T(0.03, 0.17, 0, 0.0, 0.31, dark, 8);
      for (let i = 0; i < 3; i++) T(0.033, 0.01, 0, 0, 0.25 + i * 0.05, glow, 8);
      T(0.012, 0.07, 0, 0, 0.43, steel); T(0.017, 0.03, 0, 0, 0.455, mid, 6);
      P([[-0.1, -0.06], [-0.05, -0.055], [-0.04, -0.16], [-0.09, -0.165]], 0.034, dark);
      grip(k, gripM, 0.03); triggerGuard(k, dark, steel, 0.055, -0.05);
      B(0.06, 0.12, 0.03, 0, -0.012, -0.235, gripM);
      B(0.07, 0.012, 0.16, 0, 0.0, -0.05, glow);
      optic(k, item, dark, S, 0.05, 0.062, 0.021);
      return finish(g, { muzzleF: 0.47, S, hip: [0.21, -0.21, -0.5], ads: 0.31, flash: fc, gripF: 0.03 });
    }
    case 'scout': {
      S = 0.1;
      P([[-0.12, 0.042], [0.3, 0.042], [0.33, 0.02], [0.33, -0.03], [0.12, -0.04], [-0.12, -0.036]], 0.054, body);
      P([[0.33, 0.03], [0.5, 0.026], [0.52, 0.0], [0.5, -0.03], [0.33, -0.036]], 0.05, mid);
      T(0.0105, 0.2, 0, 0.008, 0.6, steel); T(0.016, 0.05, 0, 0.008, 0.72, dark, 6);
      B(0.03, 0.085, 0.055, 0, -0.08, 0.15, dark);
      grip(k, gripM); triggerGuard(k, dark, steel);
      P([[-0.12, 0.03], [-0.38, 0.025], [-0.4, -0.09], [-0.3, -0.1], [-0.12, -0.034]], 0.042, body, 0, [[[-0.16, 0.0], [-0.24, 0.0], [-0.24, -0.05], [-0.17, -0.04]]]);
      B(0.058, 0.008, 0.26, 0, 0.018, 0.12, glow);
      scopeFit(k, item, dark, S, 0.0, 0.13, 0.045, 0.028);
      return finish(g, { muzzleF: 0.75, muzzleY: 0.008, S, hip: [0.21, -0.22, -0.5], ads: 0.17, flash: fc });
    }
    case 'smg': {
      S = 0.09;
      P([[-0.08, 0.042], [0.17, 0.042], [0.19, 0.02], [0.19, -0.035], [0.06, -0.042], [-0.08, -0.04]], 0.055, body);
      rail(k, dark, mid, 0.047, -0.05, 0.15, 0.03);
      T(0.022, 0.1, 0, 0.004, 0.24, dark, 8);
      for (let i = 0; i < 3; i++) B(0.046, 0.01, 0.012, 0, 0.004, 0.21 + i * 0.03, mat(0x0b0c0e));
      T(0.01, 0.04, 0, 0.004, 0.3, steel);
      P([[0.07, -0.04], [0.11, -0.04], [0.12, -0.2], [0.085, -0.2]], 0.03, dark);
      B(0.028, 0.06, 0.03, 0, -0.07, 0.17, gripM);
      grip(k, gripM); triggerGuard(k, dark, steel, 0.02);
      for (const s of [-1, 1]) B(0.008, 0.008, 0.22, s * 0.02, 0.01, -0.19, steel);
      B(0.05, 0.07, 0.012, 0, -0.02, -0.3, dark);
      B(0.059, 0.008, 0.14, 0, 0.016, 0.05, glow);
      optic(k, item, dark, S, 0.04, 0.052, 0.018);
      return finish(g, { muzzleF: 0.32, muzzleY: 0.004, S, hip: [0.2, -0.21, -0.47], ads: 0.28, flash: fc });
    }
    case 'shotgun': {
      S = 0.062;
      P([[-0.1, 0.04], [0.17, 0.04], [0.17, -0.04], [0.05, -0.045], [-0.1, -0.04]], 0.06, body);
      T(0.018, 0.42, 0, 0.022, 0.38, steel, 10);
      T(0.015, 0.36, 0, -0.016, 0.35, dark, 10);
      B(0.01, 0.008, 0.4, 0, 0.044, 0.38, dark);
      B(0.046, 0.042, 0.14, 0, -0.018, 0.33, wood);
      for (let i = 0; i < 4; i++) B(0.048, 0.004, 0.01, 0, -0.018, 0.28 + i * 0.03, dark);
      grip(k, gripM); triggerGuard(k, dark, steel);
      P([[-0.1, 0.03], [-0.38, 0.0], [-0.39, -0.1], [-0.33, -0.11], [-0.1, -0.035]], 0.045, wood);
      B(0.064, 0.01, 0.16, 0, 0.012, 0.04, glow);
      B(0.03, 0.02, 0.05, 0.035, 0.0, 0.08, mat(0x0b0c0e));
      sightMount(k, item, dark, S, 0.0, 0.046);
      return finish(g, { muzzleF: 0.6, muzzleY: 0.022, S, hip: [0.21, -0.21, -0.5], ads: 0.32, flash: fc });
    }
    case 'sniper': {
      S = 0.106;
      P([[-0.12, 0.04], [0.28, 0.04], [0.3, 0.02], [0.3, -0.03], [0.1, -0.04], [-0.12, -0.035]], 0.056, body);
      T(0.014, 0.45, 0, 0.008, 0.53, steel); B(0.035, 0.03, 0.06, 0, 0.008, 0.78, dark);
      for (let i = 0; i < 3; i++) B(0.037, 0.006, 0.01, 0, 0.008, 0.765 + i * 0.015, mat(0x0b0c0e));
      B(0.045, 0.008, 0.008, 0.03, 0.02, 0.04, steel);
      k.add(new THREE.SphereGeometry(0.01, 8, 6), steel, 0.055, 0.02, 0.04);
      B(0.034, 0.07, 0.06, 0, -0.07, 0.14, dark);
      for (const s of [-1, 1]) B(0.008, 0.008, 0.18, s * 0.012, -0.022, 0.4, dark);
      grip(k, gripM); triggerGuard(k, dark, steel);
      P([[-0.12, 0.03], [-0.42, 0.035], [-0.44, -0.1], [-0.36, -0.11], [-0.24, -0.06], [-0.12, -0.035]], 0.046, body);
      B(0.04, 0.02, 0.12, 0, 0.045, -0.25, dark);
      B(0.06, 0.008, 0.24, 0, 0.016, 0.1, glow);
      scopeFit(k, item, dark, S, -0.03, 0.22, 0.043, 0.032);
      return finish(g, { muzzleF: 0.81, muzzleY: 0.008, S, hip: [0.21, -0.22, -0.5], ads: 0.1, flash: fc });
    }
    case 'fusion': {
      S = 0.106;
      P([[-0.12, 0.055], [0.22, 0.055], [0.26, 0.03], [0.26, -0.05], [0.06, -0.055], [-0.12, -0.05]], 0.075, body);
      T(0.03, 0.2, 0, 0, 0.37, dark, 8);
      for (let i = 0; i < 4; i++) T(0.045, 0.018, 0, 0, 0.3 + i * 0.045, glow, 8);
      for (const s of [-1, 1]) B(0.012, 0.012, 0.09, 0, s * 0.03, 0.5, steel);
      B(0.05, 0.07, 0.08, 0, -0.08, 0.13, dark); B(0.052, 0.012, 0.06, 0, -0.07, 0.13, glow);
      grip(k, gripM); triggerGuard(k, dark, steel);
      B(0.05, 0.08, 0.18, 0, -0.01, -0.2, dark);
      rail(k, dark, mid, 0.06, -0.06, 0.18);
      floatDot(k, S, 0.2, el.hex === ELEMENTS.kinetic.hex ? 0xffd27a : el.hex); // H32: no optic, a floating dot in the weapon's element color
      return finish(g, { muzzleF: 0.54, S, hip: [0.22, -0.22, -0.5], ads: 0.31, flash: el.hex });
    }
    case 'linear': {
      S = 0.112;
      P([[-0.12, 0.05], [0.36, 0.05], [0.4, 0.03], [0.4, -0.045], [0.12, -0.05], [-0.12, -0.045]], 0.07, body);
      for (let i = 0; i < 5; i++) B(0.076, 0.012, 0.02, 0, 0.0, 0.18 + i * 0.045, glow);
      for (const s of [-1, 1]) B(0.012, 0.012, 0.32, 0, s * 0.021, 0.56, steel);
      for (let i = 0; i < 3; i++) B(0.022, 0.06, 0.012, 0, 0, 0.45 + i * 0.09, dark);
      B(0.04, 0.08, 0.07, 0, -0.085, 0.18, dark);
      grip(k, gripM); triggerGuard(k, dark, steel);
      P([[-0.12, 0.04], [-0.38, 0.03], [-0.4, -0.1], [-0.3, -0.1], [-0.12, -0.04]], 0.05, dark, 0, [[[-0.16, 0.01], [-0.27, 0.005], [-0.28, -0.06], [-0.18, -0.03]]]);
      rail(k, dark, mid, 0.055, -0.08, 0.2);
      optic(k, item, dark, S, 0.05, 0.06, 0.022, el.hex === ELEMENTS.kinetic.hex ? RED : el.hex); // H32: a Linear Fusion Rifle wears a low-zoom reflex or holo, not a sniper scope
      return finish(g, { muzzleF: 0.73, S, hip: [0.22, -0.22, -0.52], ads: 0.09, flash: el.hex });
    }
    case 'rocket': {
      S = 0.055; // H32: the sight rides on the left side of the tube, not on top; aiming slides the launcher right to line it up (ads.x below)
      T(0.075, 0.9, 0, 0, 0.12, body, 12);
      T(0.08, 0.08, 0, 0, 0.6, dark, 12, 0.092);
      T(0.088, 0.08, 0, 0, -0.35, dark, 12, 0.08);
      for (const f of [-0.15, 0.25, 0.45]) T(0.078, 0.025, 0, 0, f, mid, 12);
      B(0.03, 0.09, 0.035, 0, -0.115, 0.2, gripM);
      grip(k, gripM, 0, 0.034); triggerGuard(k, dark, steel, 0.02, -0.06);
      B(0.1, 0.03, 0.2, 0, -0.085, -0.17, dark);
      B(0.03, 0.06, 0.12, -0.09, 0.0, 0.1, dark); B(0.032, 0.01, 0.1, -0.09, 0.015, 0.1, glow);
      B(0.16, 0.012, 0.03, 0, 0.0, 0.38, glow);
      const side = new THREE.Group(); side.position.x = -0.125; g.add(side);
      B(0.1, 0.014, 0.07, -0.0625, 0.0, 0.05, dark); // bracket from the tube's left flank out to the sight
      optic(kit(side), item, dark, S, 0.05, 0.0);
      const out = finish(g, { muzzleF: 0.65, S, hip: [0.25, -0.16, -0.48], ads: 0.3, flash: 0xffb060 });
      out.userData.ads.x = 0.125;
      return out;
    }
    case 'mg': case 'xenophage': {
      S = 0.118;
      P([[-0.14, 0.06], [0.24, 0.06], [0.28, 0.035], [0.28, -0.05], [0.08, -0.06], [-0.14, -0.055]], 0.08, body);
      B(0.07, 0.015, 0.22, 0, 0.066, 0.07, mid);
      T(0.026, 0.28, 0, 0.01, 0.42, dark, 8);
      for (let i = 0; i < 6; i++) B(0.056, 0.008, 0.014, 0, 0.01, 0.31 + i * 0.04, mat(0x0b0c0e));
      T(0.012, 0.12, 0, 0.01, 0.62, steel); T(0.018, 0.04, 0, 0.01, 0.67, dark, 6);
      B(0.07, 0.09, 0.11, 0.03, -0.1, 0.08, dark); B(0.03, 0.02, 0.04, 0.045, -0.045, 0.1, steel);
      B(0.012, 0.04, 0.12, 0.05, 0.05, 0.3, dark);
      for (const s of [-1, 1]) B(0.008, 0.008, 0.2, s * 0.014, -0.02, 0.45, dark);
      grip(k, gripM); triggerGuard(k, dark, steel);
      P([[-0.14, 0.045], [-0.4, 0.04], [-0.41, -0.09], [-0.14, -0.05]], 0.05, dark);
      B(0.084, 0.012, 0.2, 0, 0.03, 0.06, glow);
      optic(k, item, dark, S, 0.05, 0.074);
      return finish(g, { muzzleF: 0.7, muzzleY: 0.01, S, hip: [0.22, -0.22, -0.5], ads: 0.31, flash: fc });
    }
    case 'glauncher': {
      if (item.frame === 'lite' || item.frame === 'double') { // Special-ammo launchers: a compact break-action, one shell in the breech
        S = 0.07;
        P([[-0.16, 0.04], [0.1, 0.045], [0.14, 0.03], [0.14, -0.035], [0.0, -0.045], [-0.16, -0.03]], 0.05, body); // receiver and stock block
        P([[-0.02, -0.04], [0.04, -0.04], [0.0, -0.15], [-0.07, -0.145]], 0.03, gripM);
        triggerGuard(k, dark, steel, 0.0, -0.04);
        B(0.045, 0.012, 0.06, 0, 0.045, 0.11, steel); // hinge
        const bar = new THREE.Group(); // the barrel pivots down at the hinge to load
        bar.position.set(0, 0.0, -0.15);
        const part = (m) => { m.position.sub(bar.position); bar.add(m); return m; };
        part(T(0.052, 0.34, 0, 0.0, 0.32, mid, 12)); // fat 40mm tube
        part(T(0.058, 0.03, 0, 0.0, 0.5, dark, 12));
        part(T(0.036, 0.012, 0, 0.0, 0.52, glow, 12));
        part(B(0.012, 0.012, 0.1, 0, 0.065, 0.3, steel));
        part(B(0.07, 0.01, 0.12, 0, 0.05, 0.3, glow));
        g.add(bar);
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 10).rotateX(Math.PI / 2), glow);
        shell.visible = false; g.add(shell);
        ironFit(k, item, dark, S, -0.02, 0.05, 0.2, 0.05);
        const out = finish(g, { muzzleF: 0.54, muzzleY: 0.0, S, hip: [0.2, -0.19, -0.46], ads: 0.32, flash: fc });
        out.userData.barrel = bar; out.userData.shell = shell; out.userData.shellHome = new THREE.Vector3(0, 0.0, -0.1);
        return out;
      }
      S = 0.088;
      P([[-0.1, 0.045], [0.14, 0.045], [0.14, -0.04], [-0.1, -0.04]], 0.06, body);
      T(0.085, 0.12, 0, -0.03, 0.2, mid, 6);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; T(0.022, 0.124, Math.cos(a) * 0.05, -0.03 + Math.sin(a) * 0.05, 0.2, dark, 8); }
      T(0.034, 0.22, 0, 0.02, 0.38, dark, 10); T(0.04, 0.02, 0, 0.02, 0.48, glow, 10);
      B(0.03, 0.07, 0.04, 0, -0.04, 0.38, gripM);
      grip(k, gripM); triggerGuard(k, dark, steel);
      for (const s of [-1, 1]) B(0.008, 0.008, 0.22, s * 0.022, 0.0, -0.2, steel);
      B(0.055, 0.08, 0.014, 0, -0.02, -0.31, dark);
      B(0.064, 0.01, 0.12, 0, 0.02, 0.02, glow);
      ironFit(k, item, dark, S, -0.02, 0.045, 0.47, 0.054);
      return finish(g, { muzzleF: 0.5, muzzleY: 0.02, S, hip: [0.22, -0.2, -0.5], ads: 0.34, flash: fc });
    }
    case 'forerunner': { // the Forerunner: a long, heavy slab-sided Special sidearm with a shrouded barrel and a drum of frag
      S = 0.056;
      P([[-0.06, 0.036], [0.16, 0.036], [0.2, 0.02], [0.2, -0.02], [-0.06, -0.022]], 0.04, body);
      P([[0.14, 0.03], [0.34, 0.03], [0.36, 0.01], [0.36, -0.012], [0.14, -0.018]], 0.034, mid); // shroud
      for (let i = 0; i < 5; i++) B(0.038, 0.012, 0.014, 0, 0.034, 0.17 + i * 0.035, dark); // vents
      P([[-0.04, -0.02], [0.02, -0.02], [-0.01, -0.13], [-0.08, -0.125]], 0.036, gripM);
      triggerGuard(k, dark, steel, 0.0, -0.028);
      T(0.03, 0.05, 0, -0.045, 0.08, steel, 10); // frag drum under the receiver
      T(0.034, 0.012, 0, -0.045, 0.1, glow, 10);
      B(0.036, 0.005, 0.12, 0, 0.04, 0.06, glow);
      T(0.011, 0.03, 0, 0.008, 0.37, steel, 6);
      sightMount(k, item, dark, S, 0.02, 0.04);
      return finish(g, { muzzleF: 0.38, muzzleY: 0.008, S, hip: [0.17, -0.18, -0.42], ads: 0.3, flash: fc });
    }
    case 'sidearm': {
      S = 0.052;
      P([[-0.05, 0.03], [0.14, 0.03], [0.15, 0.012], [0.15, -0.015], [-0.05, -0.02]], 0.03, body);
      P([[0.0, -0.015], [0.13, -0.015], [0.13, -0.032], [0.0, -0.032]], 0.026, mid);
      P([[-0.035, -0.025], [0.015, -0.025], [-0.01, -0.12], [-0.07, -0.115]], 0.032, gripM);
      triggerGuard(k, dark, steel, 0.0, -0.028);
      for (let i = 0; i < 4; i++) B(0.034, 0.02, 0.006, 0, 0.012, -0.045 + i * 0.012, dark);
      B(0.032, 0.005, 0.1, 0, 0.032, 0.06, glow);
      T(0.008, 0.05, 0, 0.008, 0.172, steel, 6);
      sightMount(k, item, dark, S, 0.04, 0.032);
      return finish(g, { muzzleF: 0.2, muzzleY: 0.008, S, hip: [0.17, -0.18, -0.4], ads: 0.3, flash: fc });
    }
    case 'sword': {
      S = 0.06;
      B(0.03, 0.03, 0.2, 0, 0, -0.06, gripM); // grip
      B(0.04, 0.04, 0.05, 0, 0, -0.18, steel); // pommel
      B(0.2, 0.026, 0.035, 0, 0, 0.06, mid); // crossguard
      B(0.045, 0.045, 0.05, 0, 0, 0.06, body);
      P([[0.09, 0.04], [0.8, 0.036], [1.02, 0.0], [0.8, -0.036], [0.09, -0.04]], 0.014, body); // tapered blade, edge toward the camera
      B(0.016, 0.012, 0.66, 0, 0.034, 0.44, glow); // edge glow
      B(0.016, 0.012, 0.66, 0, -0.034, 0.44, glow);
      B(0.018, 0.022, 0.6, 0, 0.0, 0.42, dark); // fuller
      return finish(g, { muzzleF: 1.02, muzzleY: 0, S, hip: [0.2, -0.2, -0.42], ads: 0.36, flash: fc, gripF: -0.06 });
    }
    case 'bow':
    case 'leviathan':
      return bowModel(item, { k, g, body, mid, dark, steel, gripM, glow, el, fc });
    case 'glaive': {
      S = 0.07;
      B(0.026, 0.026, 1.0, 0, 0, 0.28, mid); // haft
      B(0.03, 0.03, 0.34, 0, 0, 0.1, gripM);
      T(0.075, 0.03, 0, 0, 0.2, mid, 12); // shield emitter
      T(0.06, 0.034, 0, 0, 0.2, glow, 12);
      B(0.034, 0.034, 0.12, 0, 0, 0.74, steel); // collar
      P([[0.76, 0.085], [1.08, 0.0], [0.76, -0.085], [0.84, 0.0]], 0.014, body); // blade head
      P([[0.8, 0.045], [1.0, 0.0], [0.8, -0.045], [0.86, 0.0]], 0.016, glow);
      B(0.04, 0.012, 0.16, 0, 0.0, 0.0, glow);
      const out = finish(g, { muzzleF: 1.0, muzzleY: 0, S, hip: [0.22, -0.2, -0.5], ads: 0.36, flash: fc, gripF: -0.02 });
      out.userData.ads.copy(out.userData.hip).add(new THREE.Vector3(-0.06, 0.03, 0.02)); // no sights: raising the shield keeps the Glaive out of your view
      return out;
    }
    case 'trace': {
      S = 0.09;
      P([[-0.12, 0.05], [0.2, 0.05], [0.24, 0.025], [0.24, -0.035], [0.06, -0.045], [-0.12, -0.04]], 0.056, body);
      P([[0.2, 0.034], [0.46, 0.028], [0.5, 0.0], [0.46, -0.026], [0.2, -0.034]], 0.044, mid);
      B(0.03, 0.03, 0.22, 0, 0.0, 0.3, glow); // lens channel
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), glow);
      prism.position.set(0, 0.0, -0.53); prism.scale.set(0.8, 0.8, 1.6); g.add(prism);
      for (let i = 0; i < 3; i++) B(0.06, 0.006, 0.02, 0, 0.048, 0.0 + i * 0.05, dark);
      grip(k, gripM); triggerGuard(k, dark, steel);
      rail(k, dark, mid, 0.056, -0.06, 0.18);
      optic(k, item, dark, S, 0.0, 0.056);
      return finish(g, { muzzleF: 0.56, muzzleY: 0, S, hip: [0.2, -0.2, -0.5], ads: 0.36, flash: fc });
    }
    default:
      throw new Error(`buildGunModel: unknown archetype ${item.arch}`);
  }
}

// ---------------------------------------------------------------------------
// Twilight Arsenal axe (U9): a pale haft with a dark core blade and a glowing void crescent edge.
// The haft runs along +y (head at the top); the blade faces +x. Used in hand, in flight and where it lands.
// ---------------------------------------------------------------------------
export function buildVoidAxe(scale = 1) {
  const g = new THREE.Group();
  const glow = (c, k) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, flatShading: true });
  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.95, 6), new THREE.MeshStandardMaterial({ color: 0xd8c8f0, flatShading: true }));
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0x2a2236, flatShading: true }));
  grip.position.y = -0.3;
  const blade = new THREE.Shape();
  blade.moveTo(0, 0.12); blade.quadraticCurveTo(0.22, 0.22, 0.34, 0.3); blade.quadraticCurveTo(0.24, 0, 0.34, -0.3); blade.quadraticCurveTo(0.22, -0.18, 0, -0.1); blade.lineTo(0, 0.12);
  const core = new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02), new THREE.MeshStandardMaterial({ color: 0x1a0d2a, flatShading: true }));
  core.position.set(0.02, 0.33, 0);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 4, 10, 1.6), glow(0xb07cff, 3));
  edge.rotation.z = -0.8; edge.position.set(0.06, 0.33, 0);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4).rotateZ(Math.PI / 2), glow(0xe6d0ff, 2.6));
  spike.position.set(-0.1, 0.36, 0);
  const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), glow(0xe6d0ff, 3));
  cap.position.y = 0.5;
  g.add(haft, grip, core, edge, spike, cap);
  g.scale.setScalar(scale);
  return g;
}

// ---------------------------------------------------------------------------
// Super viewmodels
// ---------------------------------------------------------------------------
export function buildSuperModel(type) {
  const g = new THREE.Group();
  const { B, T } = kit(g);
  if (type === 'hammers') {
    const glow = mat(0xff8b2b, { emissive: 0xff8b2b, emissiveIntensity: 2.2 });
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.4, 6), mat(0x5a3a22));
    h.position.set(0, 0, -0.1); h.rotation.x = -0.4; g.add(h);
    B(0.2, 0.12, 0.12, 0, 0.18, 0.18, glow);
    return finish(g, { muzzleF: 0.2, muzzleY: 0.15, S: 0.2, hip: [0.24, -0.2, -0.4], ads: 0.4, flash: 0xff8b2b });
  }
  if (type === 'revolver') {
    const gold = mat(0xd9b04a, { emissive: 0x7a4a10, emissiveIntensity: 0.6 });
    const glow = mat(0xffb547, { emissive: 0xff8b2b, emissiveIntensity: 2 });
    B(0.065, 0.1, 0.26, 0, 0.01, 0.1, gold); T(0.024, 0.24, 0, 0.02, 0.33, gold); T(0.05, 0.08, 0, -0.005, 0.1, glow, 6);
    B(0.05, 0.14, 0.06, 0, -0.1, -0.03, mat(0x2a1f10), -0.35); B(0.068, 0.016, 0.16, 0, 0.06, 0.12, glow);
    return finish(g, { muzzleF: 0.46, muzzleY: 0.02, S: 0.075, hip: [0.18, -0.17, -0.36], ads: 0.32, flash: 0xff8b2b });
  }
  if (type === 'fists') {
    const glow = mat(0x5fd3ff, { emissive: 0x5fd3ff, emissiveIntensity: 2.2 });
    const plate = mat(0x6c727b);
    for (const [x, f] of [[0.02, 0.22], [-0.3, 0.12]]) {
      B(0.16, 0.14, 0.18, x, -0.02, f, plate);
      B(0.17, 0.05, 0.04, x, 0.03, f + 0.08, glow);
      B(0.12, 0.12, 0.32, x + 0.03, -0.08, f - 0.22, mat(0x3a3f47));
    }
    return finish(g, { muzzleF: 0.3, muzzleY: 0, S: 0.05, hip: [0.2, -0.22, -0.42], ads: 0.42, flash: 0x5fd3ff });
  }
  if (type === 'staff') {
    // Arc Staff: a staff angled up and away from the hand, with crackling ends
    const glow = mat(0x5fd3ff, { emissive: 0x5fd3ff, emissiveIntensity: 2.6 });
    const st = new THREE.Group();
    st.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.95, 6), mat(0x39404c)));
    for (const s of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 6), glow);
      band.position.y = s * 0.3;
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), glow);
      tip.position.y = s * 0.5; tip.scale.y = 2;
      st.add(band, tip);
    }
    st.rotation.set(-0.9, 0.2, -0.55);
    st.position.set(0.0, 0.02, -0.12);
    g.add(st);
    B(0.07, 0.06, 0.08, 0.02, -0.03, 0.12, mat(0x24272c));
    return finish(g, { muzzleF: 0.4, muzzleY: 0.1, S: 0.1, hip: [0.2, -0.24, -0.46], ads: 0.5, flash: 0x5fd3ff });
  }
  if (type === 'sentinel') {
    // Sentinel Shield: round void shield on the left arm, glowing rim
    const glow = mat(0xb07cff, { emissive: 0xb07cff, emissiveIntensity: 2.4 });
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14).rotateX(Math.PI / 2), mat(0x3a3048));
    face.position.set(-0.16, 0.02, -0.12);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 4, 18), glow);
    rim.position.copy(face.position);
    const boss = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0xe6d0ff }));
    boss.position.set(-0.16, 0.02, -0.15);
    g.add(face, rim, boss);
    B(0.09, 0.08, 0.1, 0.08, -0.06, 0.1, mat(0x2a2d33));
    return finish(g, { muzzleF: 0.2, muzzleY: 0.02, S: 0.05, hip: [0.2, -0.2, -0.42], ads: 0.42, flash: 0xb07cff });
  }
  if (type === 'tether') {
    const glow = new THREE.MeshBasicMaterial({ color: 0xb07cff });
    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.018, 4, 18, Math.PI * 0.9), glow);
    limb.rotation.set(0, Math.PI / 2, Math.PI / 2 + Math.PI * 0.05);
    limb.position.set(0, 0, -0.15);
    g.add(limb);
    B(0.004, 0.6, 0.004, 0, 0, 0.0, new THREE.MeshBasicMaterial({ color: 0xe6d0ff }));
    B(0.02, 0.02, 0.5, 0, 0, -0.18, glow);
    B(0.05, 0.12, 0.05, 0, 0, -0.15, mat(0x2a2030));
    return finish(g, { muzzleF: 0.45, muzzleY: 0, S: 0.05, hip: [0.18, -0.18, -0.42], ads: 0.42, flash: 0xb07cff });
  }
  if (type === 'gathering' || type === 'stormsedge') {
    // Gathering Storm staff / Storm's Edge dagger held point-forward
    const glow = mat(0x5fd3ff, { emissive: 0x5fd3ff, emissiveIntensity: 2.6 });
    const len = type === 'gathering' ? 0.8 : 0.32;
    B(0.016, 0.016, len, 0, 0.02, len / 2 + 0.05, type === 'gathering' ? mat(0x39404c) : glow);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), glow);
    tip.position.set(0, 0.02, -(len + 0.08)); tip.scale.z = 2.5; g.add(tip);
    B(0.07, 0.06, 0.08, 0.02, -0.03, 0.12, mat(0x24272c));
    return finish(g, { muzzleF: len, muzzleY: 0.02, S: 0.05, hip: [0.2, -0.22, -0.4], ads: 0.42, flash: 0x5fd3ff });
  }
  if (type === 'bladebarrage') {
    // a fan of solar knives between the fingers
    const glow = mat(0xffb547, { emissive: 0xff8b2b, emissiveIntensity: 2 });
    for (let i = 0; i < 4; i++) B(0.012, 0.004, 0.16, -0.04 + i * 0.028, 0.03 + Math.abs(i - 1.5) * -0.01, 0.16 - Math.abs(i - 1.5) * 0.02, glow);
    B(0.09, 0.07, 0.1, 0, -0.02, 0.06, mat(0x2a2d33));
    return finish(g, { muzzleF: 0.2, muzzleY: 0.03, S: 0.05, hip: [0.2, -0.2, -0.4], ads: 0.42, flash: 0xffb547 });
  }
  if (type === 'well') {
    // Well of Radiance: a solar sword held point-down, ready to plant
    const glow = mat(0xffd27a, { emissive: 0xffb547, emissiveIntensity: 2.4 });
    B(0.03, 0.6, 0.008, 0, -0.18, 0.2, glow);
    B(0.14, 0.02, 0.03, 0, 0.13, 0.2, mat(0x5a3a22));
    return finish(g, { muzzleF: 0.2, muzzleY: -0.4, S: 0.05, hip: [0.18, -0.12, -0.42], ads: 0.42, flash: 0xffb547 });
  }
  if (type === 'stormtrance') {
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), new THREE.MeshBasicMaterial({ color: 0xe0f6ff }));
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: 0x5fd3ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    core.position.set(0, 0.04, -0.22); shell.position.copy(core.position); g.add(core, shell);
    return finish(g, { muzzleF: 0.22, muzzleY: 0.04, S: 0.04, hip: [0.16, -0.18, -0.38], ads: 0.4, flash: 0x5fd3ff });
  }
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: 0xe6d0ff }));
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshBasicMaterial({ color: 0xb07cff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.position.set(0, 0.06, -0.2); shell.position.copy(core.position); g.add(core, shell);
  return finish(g, { muzzleF: 0.2, muzzleY: 0.06, S: 0.06, hip: [0.16, -0.18, -0.38], ads: 0.4, flash: 0xb07cff });
}

// ---------------------------------------------------------------------------
// Exotic signature parts, layered on the archetype's base model
// ---------------------------------------------------------------------------
function exoticParts(g, look) {
  const k = kit(g);
  const { B, add } = k;
  const mf = -g.userData.muzzle.position.z; // muzzle distance forward of the grip
  const S = g.userData.sightY;
  const acc = mat(look.accent);
  const glow = mat(look.accent, { emissive: look.accent, emissiveIntensity: 1.6 });
  const fwdCone = (r, h, x, y, f, m) => add(new THREE.ConeGeometry(r, h, 5).rotateX(-Math.PI / 2), m, x, y, f);
  for (const part of look.parts) {
    switch (part) {
      case 'stripes': for (const x of [-1, 1]) B(0.006, 0.014, 0.32, x * 0.042, 0.0, 0.05, glow); break;
      case 'drum': add(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 12).rotateZ(Math.PI / 2), acc, 0, -0.12, 0.12); add(new THREE.TorusGeometry(0.06, 0.01, 4, 14).rotateY(Math.PI / 2), mat(0xc9a046, { emissive: 0x8a6a1e, emissiveIntensity: 0.6 }), 0, -0.12, 0.12); break;
      case 'fins': for (const x of [-1, 1]) B(0.006, 0.05, 0.22, x * 0.046, -0.01, mf - 0.22, glow, 0.15).rotation.z = x * 0.35; break;
      case 'spikes':
        for (let i = 0; i < 7; i++) for (const x of [-1, 1]) add(new THREE.ConeGeometry(0.01, 0.06, 4), acc, x * 0.04, 0.02 - (i % 2) * 0.02, 0.0 + i * 0.045).rotation.z = -x * Math.PI / 2;
        for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.009, 0.05, 4).rotateX(Math.PI), glow, 0, -0.05, mf * 0.3 + i * 0.05);
        break;
      case 'spade': for (const x of [-1, 1]) B(0.004, 0.04, 0.04, x * 0.034, 0.0, 0.04, glow, Math.PI / 4); break;
      case 'orb':
        add(new THREE.IcosahedronGeometry(0.03, 1), new THREE.MeshBasicMaterial({ color: look.accent }), 0.05, 0, -0.06);
        add(new THREE.IcosahedronGeometry(0.045, 1), new THREE.MeshBasicMaterial({ color: look.accent, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), 0.05, 0, -0.06);
        break;
      case 'siva': for (let i = 0; i < 5; i++) B(0.006, 0.02, 0.03, (i % 2 ? 1 : -1) * 0.043, -0.02 + (i % 3) * 0.02, -0.05 + i * 0.06, glow); break;
      case 'star': for (const x of [-1, 1]) { B(0.004, 0.07, 0.014, x * 0.04, 0.0, 0.06, glow); B(0.004, 0.07, 0.014, x * 0.04, 0.0, 0.06, glow, Math.PI / 2); B(0.004, 0.045, 0.012, x * 0.041, 0.0, 0.06, glow, Math.PI / 4); } break;
      case 'hazard': for (let i = 0; i < 6; i++) for (const x of [-1, 1]) B(0.004, 0.03, 0.025, x * 0.042, -0.01, -0.06 + i * 0.05, i % 2 ? acc : mat(0x111111)); break;
      case 'bull': for (const x of [-1, 1]) add(new THREE.ConeGeometry(0.012, 0.08, 4).rotateX(-Math.PI / 2 - 0.5), mat(0xe8dcc0), x * 0.04, 0.05, mf - 0.14).rotation.z = -x * 0.4; break;
      case 'jaw': for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.009, 0.04, 3).rotateX(Math.PI), mat(0xe8e0d0), -0.03 + i * 0.015, -0.04, mf - 0.04); B(0.07, 0.012, 0.08, 0, -0.03, mf - 0.06, glow); break;
      case 'blade': B(0.008, 0.028, 0.44, 0, -0.05, mf - 0.26, mat(0xdfe6ee)); B(0.03, 0.02, 0.02, 0, -0.05, mf - 0.49, mat(0x1b1d22)); B(0.012, 0.07, 0.012, 0, -0.09, 0.02, glow); break;
      case 'crystal': for (let i = 0; i < 5; i++) { const o = add(new THREE.OctahedronGeometry(0.022 + (i % 2) * 0.008, 0), glow, (i - 2) * 0.02, -0.06 - (i % 2) * 0.025, mf - 0.08 - (i % 3) * 0.04); o.scale.y = 1.8; o.rotation.z = (i - 2) * 0.3; } break;
      case 'coils': for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.042, 0.01, 4, 16), glow, 0, -0.01, mf - 0.2 + i * 0.06); break;
      case 'ornate': { const gold = mat(0xf4d27a, { emissive: 0x8a6a1e, emissiveIntensity: 0.5 }); for (const x of [-1, 1]) B(0.006, 0.01, 0.42, x * 0.04, 0.012, 0.15, gold); add(new THREE.ConeGeometry(0.025, 0.1, 4).rotateX(Math.PI), gold, 0, -0.09, -0.12); B(0.05, 0.05, 0.03, 0, 0.0, mf - 0.05, glow); break; }
      case 'blight': // Taken: white flame wisps licking up from the barrel and a jagged blade edge under it
        for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.014 - i * 0.002, 0.07 + (i % 2) * 0.03, 4), new THREE.MeshBasicMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.85 }), 0, 0.04 + (i % 2) * 0.01, mf - 0.05 - i * 0.07);
        for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.01, 0.05, 3).rotateX(Math.PI), acc, 0, -0.05, mf - 0.03 - i * 0.05);
        break;
      case 'wings':
        for (const x of [-1, 1]) {
          const w = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[0.04, 0.02], [0.32, 0.07], [0.26, 0.13], [0.1, 0.1]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.006, bevelEnabled: false }).rotateY(Math.PI / 2), mat(look.body));
          w.position.set(x * 0.045, 0, 0); g.add(w);
          B(0.008, 0.006, 0.26, x * 0.05, 0.075, 0.18, glow);
        }
        break;
      case 'filigree': { // U23 Imperial: gold scrollwork bands down both sides and a gold muzzle ring
        const gold = mat(look.accent, { emissive: 0x6a4a10, emissiveIntensity: 0.45 });
        for (const x of [-1, 1]) { B(0.005, 0.008, 0.36, x * 0.043, 0.018, 0.1, gold); B(0.005, 0.008, 0.3, x * 0.043, -0.022, 0.12, gold); for (let i = 0; i < 4; i++) B(0.005, 0.03, 0.008, x * 0.043, -0.002, -0.04 + i * 0.08, gold, 0.5); }
        add(new THREE.TorusGeometry(0.03, 0.006, 4, 14), gold, 0, 0, mf - 0.01);
        break;
      }
      case 'gem': { // U23 Imperial: a purple cut gem set in the frame on both sides
        const gem = mat(look.glow ?? 0xa060ff, { emissive: look.glow ?? 0xa060ff, emissiveIntensity: 1.5 });
        for (const x of [-1, 1]) add(new THREE.OctahedronGeometry(0.02, 0), gem, x * 0.045, 0.0, mf * 0.35);
        break;
      }
      case 'crucible': { // U25 Crucible: crimson panels, bronze trim, chipped edges, scorch marks and the emblem (crossed blades over a horned shield) on both sides
        const red = mat(look.panel, { emissive: look.panel, emissiveIntensity: 0.25 }), bronze = mat(look.accent, { metalness: 0.5 }), char = mat(0x0c0c0e);
        for (const x of [-1, 1]) {
          B(0.006, 0.026, 0.24, x * 0.044, 0.012, 0.08, red); // crimson panel
          B(0.006, 0.007, 0.34, x * 0.044, -0.02, 0.06, bronze); // worn bronze trim
          B(0.006, 0.02, 0.012, x * 0.044, 0.012, 0.19, bronze); // panel end cap
          for (const [f, y, w] of [[0.15, 0.02, 0.03], [0.03, 0.0, 0.022], [0.0, 0.026, 0.02]]) B(0.007, 0.008, w, x * 0.0445, y, f, char, 0.3); // scorch marks and chips
          // emblem on the rear receiver / stock: two crossed blades, a horned shield in front of them
          const e = x * 0.0475;
          B(0.004, 0.012, 0.075, e, 0.0, -0.06, bronze, 0.75); B(0.004, 0.012, 0.075, e, 0.0, -0.06, bronze, -0.75);
          B(0.005, 0.044, 0.034, e + x * 0.002, -0.004, -0.06, bronze);
          B(0.006, 0.036, 0.026, e + x * 0.003, -0.004, -0.06, red);
          for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.006, 0.026, 4), bronze, e + x * 0.003, 0.026, -0.06 + s * 0.016, 0).rotation.z = 0;
        }
        break;
      }
      case 'prongs': for (const [x, y] of [[0, 0.04], [-0.035, -0.02], [0.035, -0.02]]) B(0.01, 0.01, 0.14, x, y, mf + 0.03, glow); break;
      case 'mouth': for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; fwdCone(0.01, 0.05, Math.cos(a) * 0.04, 0.01 + Math.sin(a) * 0.04, mf + 0.01, mat(0xe8e0d0)); } add(new THREE.CircleGeometry(0.035, 10), glow, 0, 0.01, mf + 0.005); break;
      case 'wolf': {
        const gold = mat(0xf4d27a, { emissive: 0x8a6a1e, emissiveIntensity: 0.5 });
        fwdCone(0.075, 0.18, 0, -0.01, mf + 0.06, gold);
        for (const x of [-1, 1]) { add(new THREE.ConeGeometry(0.022, 0.07, 4), gold, x * 0.075, 0.04, mf - 0.06).rotation.z = -x * 0.6; B(0.02, 0.012, 0.01, x * 0.03, 0.02, mf - 0.02, glow); }
        break;
      }
      case 'skull': {
        const bone = mat(0xe8e0d0);
        for (const x of [-1, 1]) { add(new THREE.IcosahedronGeometry(0.035, 0), bone, x * 0.09, 0.02, 0.1); B(0.006, 0.012, 0.012, x * 0.12, 0.025, 0.09, glow); }
        break;
      }
      default: console.warn('Unknown exotic part', part);
    }
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
}
