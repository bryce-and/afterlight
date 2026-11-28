// U36 Anarchy runtime: spikes stuck to ground, walls and enemies, arc links between nearby ones, and the damage field along every link.
// Rules and numbers: js/anarchy-rules.js. One manager per Guardian (player.anarchy); the host's own simulation runs it, like Witherhoard's blight.
import * as THREE from 'three';
import { G } from './state.js';
import { ELEMENTS } from './data.js';
import { dealDamage, addTicker } from './game.js';
import { sparks } from './effects.js';
import { groundAt } from './physics.js';
import { ANARCHY, buildLinks, fieldStacks, fieldTickDamage, addSpike, isTough } from './anarchy-rules.js';

const SEG = 7; // points per drawn bolt
const spikeGeo = new THREE.ConeGeometry(0.07, 0.5, 6).translate(0, 0.25, 0).rotateX(Math.PI / 2);
const _v = new THREE.Vector3(), _c = new THREE.Vector3();

function makeBolt(color) {
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 3), 3));
  const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  line.frustumCulled = false;
  return line;
}

/** Fires one spike's landing: sticks at `p` (on `enemy` if it hit one). Called where a grenade would have exploded. */
export function landSpike(player, w, p, enemy, dir) {
  const M = (player.anarchy ??= newManager(player));
  const col = ELEMENTS.arc.hex;
  const mesh = new THREE.Mesh(spikeGeo, new THREE.MeshBasicMaterial({ color: 0xbff4ff }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  mesh.add(halo);
  mesh.position.copy(p);
  if (dir) mesh.lookAt(_v.copy(p).add(dir)); // the point faces where it flew, so it reads as stuck into the surface
  G.scene.add(mesh);
  const s = { x: p.x, y: p.y, z: p.z, armed: false, age: 0, mesh, halo, host: null, off: null, w };
  if (enemy && enemy.alive) { s.host = enemy; s.off = p.clone().sub(enemy.pos); }
  for (const r of addSpike(M.spikes, s)) disposeSpike(r);
  M.w = w;
  sparks(p, col, 6, 3, 0.05, 0.3);
}

function disposeSpike(s) { s.dead = true; if (s.mesh.parent) s.mesh.parent.remove(s.mesh); s.halo.geometry.dispose(); s.halo.material.dispose(); s.mesh.material.dispose(); }

function newManager(player) {
  const M = { spikes: [], bolts: [], tickT: 0, w: null };
  addTicker({
    dispose() { for (const s of M.spikes) disposeSpike(s); for (const b of M.bolts) { b.parent?.remove(b); b.geometry.dispose(); b.material.dispose(); } M.spikes.length = 0; if (player.anarchy === M) player.anarchy = null; },
    update(dt) { return stepAnarchy(player, M, dt); },
  });
  return M;
}

function stepAnarchy(player, M, dt) {
  if (!G.mission || G.scene == null) return false;
  const sp = M.spikes;
  for (let i = sp.length - 1; i >= 0; i--) {
    const s = sp[i];
    s.age += dt;
    if (s.host) {
      if (s.host.alive) { s.x = s.host.pos.x + s.off.x; s.y = s.host.pos.y + s.off.y; s.z = s.host.pos.z + s.off.z; }
      else { s.host = null; s.y = Math.max(groundAt(s.x, s.z) + 0.1, s.y - 1); } // the host died: the spike drops where it stood and stays
    }
    s.mesh.position.set(s.x, s.y, s.z);
    if (!s.armed && s.age >= ANARCHY.armDelay) { s.armed = true; sparks(s.mesh.position, 0xbff4ff, 5, 2, 0.05, 0.25); }
    s.halo.scale.setScalar(s.armed ? 1 + Math.sin(G.time * 12 + i) * 0.25 : 0.6);
    if (s.age > ANARCHY.life) { disposeSpike(s); sp.splice(i, 1); }
  }
  const links = buildLinks(sp);
  // bolts: one jittering arc per link
  while (M.bolts.length < links.length) { const b = makeBolt(0x7fd8ff); G.scene.add(b); M.bolts.push(b); }
  M.bolts.forEach((b, k) => {
    const l = links[k];
    b.visible = !!l;
    if (!l) return;
    const a = sp[l[0]], c = sp[l[1]], pos = b.geometry.attributes.position;
    for (let n = 0; n < SEG; n++) {
      const t = n / (SEG - 1), j = n === 0 || n === SEG - 1 ? 0 : 0.35;
      pos.setXYZ(n, a.x + (c.x - a.x) * t + (Math.random() - 0.5) * j, a.y + (c.y - a.y) * t + (Math.random() - 0.5) * j, a.z + (c.z - a.z) * t + (Math.random() - 0.5) * j);
    }
    pos.needsUpdate = true;
    b.material.opacity = 0.65 + Math.random() * 0.35;
  });
  // the damage field
  M.tickT -= dt;
  if (M.tickT <= 0 && links.length && M.w) {
    M.tickT = ANARCHY.tick;
    const dmgStat = M.w.s.dmg * player.weaponDmgMult(M.w, false);
    for (const e of G.enemies) {
      if (!e.alive) continue;
      e.center(_c);
      const stacks = fieldStacks(_c, e.radius, sp, links);
      if (!stacks) continue;
      const tough = isTough(e); // H47: bosses, majors and minibosses take more and are Jolted every tick; small enemies are neither
      dealDamage(e, fieldTickDamage(dmgStat, stacks, tough), { element: 'arc', source: 'perk', pos: _c.clone(), ...(tough ? { jolt: ANARCHY.joltTime } : null) });
      if (Math.random() < 0.5) sparks(_c, 0x7fd8ff, 2, 2, 0.05, 0.25);
    }
  }
  return true;
}
