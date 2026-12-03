// U37 "Bows": the draw, the arrow in flight and the bow perks. Methods are mixed into Player. Rules and numbers: js/bow-rules.js.
import * as THREE from 'three';
import { G } from './state.js';
import { ELEMENTS } from './data.js';
import { dealDamage, explode, enemiesNear, getHitTargets, addTicker, spawnPlayerProjectile } from './game.js';
import { rayGround } from './physics.js';
import { sparks, lightning, ringFx, glowBurst } from './effects.js';
import { fxTracer } from './coop.js';
import { sfx } from './audio.js';
import { BOW, drawRate, drawStep, releaseShot, forkAngle, seekMult, addCharge, canPlaceRing, rapidKill } from './bow-rules.js';

const wEl = (w) => w.el || w.item.element;
const UP = new THREE.Vector3(0, 1, 0);
const ray = new THREE.Raycaster();
const v3 = () => new THREE.Vector3();

/** The first thing a segment of an arrow's flight meets: an enemy (with its precision flag), the world, or nothing. */
export function sweepArrow(from, to, team) {
  const dir = to.clone().sub(from), len = dir.length();
  if (len < 1e-6) return null;
  dir.divideScalar(len);
  ray.set(from, dir); ray.far = len;
  const groundT = rayGround(from, dir, len);
  for (const h of ray.intersectObjects(getHitTargets(), false)) {
    if (h.distance > groundT) break;
    if (h.object.userData.barricade && h.object.userData.barricade === team) continue; // your team's barricade lets your arrows through
    const e = h.object.userData.enemy;
    if (e) { if (!e.alive) continue; return { how: 'enemy', enemy: e, crit: !!h.object.userData.crit, point: h.point.clone() }; }
    return { how: 'wall', enemy: null, point: h.point.clone(), object: h.object };
  }
  if (groundT < len) return { how: 'ground', enemy: null, point: from.clone().addScaledVector(dir, groundT) };
  return null;
}

export const bowMethods = {
  /** Per frame with a bow in hand: hold to draw, release to loose; hold too long and the grip gives out. */
  updateDraw(w, dt, held) {
    if (G.time - (w.drawStamp ?? G.time) > 0.25) this.cancelDraw(w); // a super, a menu or a stun interrupted the draw
    w.drawStamp = G.time;
    if (G.input.pressed.KeyR && held) { this.cancelDraw(w); w.drawLock = true; } // reload lets the string down until the trigger is let go
    if (!held) w.drawLock = false;
    if (held && !w.drawLock && w.fireCd <= 0) {
      if (!(w.draw > 0)) { w.draw = 0; w.hold = 0; sfx.bowDraw(); }
      const A = w.A, was = w.draw;
      const failed = drawStep(w, dt, this.bowRate(w), A.draw.t, A.draw.hold);
      if (was < 1 && w.draw >= 1) sfx.bowFull();
      if (failed) this.loose(w, releaseShot(1, w.hold, true));
    } else if (!held && w.draw > 0) {
      const shot = releaseShot(w.draw, w.hold);
      if (shot) this.loose(w, shot); else this.cancelDraw(w);
    }
  },

  cancelDraw(w) { w.draw = 0; w.hold = 0; },

  bowRate(w) {
    return drawRate({ adsT: this.adsT, tempo: G.time < (w.tempoT || 0), warm: G.time < (w.warmT || 0) ? w.warm || 0 : 0, haste: G.time < (w.hasteT || 0) });
  },

  loose(w, shot) {
    shot.ads = this.adsT; shot.draw = w.draw;
    this.shot = shot;
    this.fire(w);
    this.shot = null;
    this.cancelDraw(w);
    w.fireCd = BOW.nockGap;
    w.looseT = G.time;
    if (shot.failed) { this.shake = Math.max(this.shake, BOW.failShake); sfx.bowFail(); }
  },

  /** Called by fire(): the arrows leave the string. */
  looseArrows(w, fwd, spread, applySpread) {
    const A = w.A, shot = this.shot || releaseShot(1, 0);
    const eye = this.eye, el = ELEMENTS[wEl(w)];
    const aim = applySpread(fwd.clone(), spread + shot.spread);
    if (w.has('guidancering') && canPlaceRing(w.charges || 0, shot, shot.ads)) { w.charges = 0; this.placeRing(eye, fwd); }
    const volley = { rod: false, hitFoes: new Set(), charged: false, chained: false };
    if (w.has('forkedrod') && w.rodArmed) { volley.rod = true; w.rodArmed = false; }
    const sides = w.has('splitelectron') ? [-1, 1, 0] : [0]; // the centre arrow is spawned last, so it resolves first
    for (const side of sides) {
      const dir = aim.clone();
      if (side) dir.applyAxisAngle(UP, side * forkAngle(shot.ads, shot.draw ?? 1)).normalize();
      const start = eye.clone().addScaledVector(dir, 0.35).add(new THREE.Vector3(0, -0.06, 0));
      // drawn from the bow, not the eye: the mesh starts at the arrow rest and slides onto the true flight path
      const right = v3().crossVectors(fwd, UP).normalize(), a1 = Math.min(1, shot.ads || 0);
      const vis = right.multiplyScalar(0.14 - 0.11 * a1).add(v3().set(0, -0.12 + 0.06 * a1, 0));
      spawnPlayerProjectile({
        kind: 'arrow', vis, pos: start.clone(), vel: dir.multiplyScalar(A.arrow.speed * shot.speed), gravity: A.arrow.gravity * shot.grav,
        size: A.arrow.size, color: volley.rod ? ELEMENTS.arc.hex : wEl(w) === 'kinetic' ? 0xffe3a0 : el.hex, life: 4,
        arrow: { origin: eye.clone(), shot, volley, mult: side ? BOW.trinity.side : 1, seek: null },
        sweep: (p, from, to) => this.arrowStep(w, p, from, to),
        onHit: (point, enemy, how, p) => this.arrowHit(w, p, point, enemy, how),
      });
    }
  },

  /** One frame of flight: the Guidance Ring may turn the arrow into a seeker, then whatever it meets. */
  arrowStep(w, p, from, to) {
    const a = p.arrow;
    if (!a.seek) for (const R of this.liveRings()) {
      const d0 = from.clone().sub(R.pos).dot(R.normal), d1 = to.clone().sub(R.pos).dot(R.normal);
      if (d0 <= 0 && d1 > 0) {
        const x = from.clone().lerp(to, d0 / (d0 - d1));
        if (x.distanceTo(R.pos) <= BOW.hierarchy.ringR) { this.makeSeeker(w, p, x); to.copy(x); p.pos.copy(x); break; } // the seeker turns from the ring, slow enough to see
      }
    }
    const h = sweepArrow(from, to, this.team);
    if (h || !a.seek || !p.target?.alive) return h;
    // a seeker flying at its target counts a near pass: some bodies (Shanks) hang a little above their aim point
    const c = p.target.center(v3()), seg = new THREE.Line3(from, to), near = seg.closestPointToPoint(c, true, v3());
    return near.distanceTo(c) <= Math.max(0.55, p.target.radius || 0) ? { how: 'enemy', enemy: p.target, crit: false, point: near } : null;
  },

  /** Through the ring, one arrow becomes three seekers: they fan out, then each hunts a target (sharing them when there are fewer). */
  makeSeeker(w, p, at) {
    const H = BOW.hierarchy, a = p.arrow, dir = p.vel.clone().normalize(), c = v3(), to = v3();
    const foes = [];
    for (const e of G.enemies) {
      if (!e.alive || (e.isGuardian && e.team === this.team)) continue;
      to.copy(e.center(c)).sub(at);
      const d = to.length();
      if (d < 70 && to.normalize().dot(dir) > 0.5) foes.push({ e, d });
    }
    foes.sort((x, y) => x.d - y.d);
    const target = (i) => foes[i % foes.length]?.e || null;
    a.seek = at.clone(); a.mult *= H.share;
    p.gravity = 0; p.color = 0xff9a3a; p.turn = H.turn; p.life += 1; p.target = target(0);
    p.vel.setLength(H.seekSpeed);
    for (const side of [-1, 1]) {
      const vel = dir.clone().applyAxisAngle(UP, side * H.fan).add(v3().set(0, 0.12, 0)).setLength(H.seekSpeed);
      spawnPlayerProjectile({
        kind: 'arrow', pos: at.clone(), vel, gravity: 0, size: p.size, color: 0xff9a3a, life: p.life - p.age, turn: H.turn, target: target(side < 0 ? 1 : 2),
        arrow: { ...a, seek: at.clone() },
        sweep: (q, from, next) => this.arrowStep(w, q, from, next),
        onHit: (point, enemy, how, q) => this.arrowHit(w, q, point, enemy, how),
      });
    }
    sparks(at, 0xff9a3a, 14, 5, 0.06, 0.3);
    this.ringHaste(w);
  },

  /** A seeker bursts where it lands: a small Solar explosion (not in the Crucible). */
  seekerBlast(w, point) {
    const H = BOW.hierarchy;
    explode(point, H.blastR, w.s.dmg * H.blast * this.weaponDmgMult(w, false), 'solar', { source: 'perk', small: true });
  },

  ringHaste(w) { if (w.has('ringcat')) w.hasteT = G.time + BOW.hierarchy.hasteT; },

  liveRings() { return (this.rings || []).filter((r) => G.time < r.until); },
  ringUp() { return this.liveRings().length > 0; },

  placeRing(eye, fwd) {
    let d = BOW.hierarchy.ringDist;
    const h = sweepArrow(eye, eye.clone().addScaledVector(fwd, d + 0.5), this.team);
    if (h && !h.enemy) d = Math.max(1, eye.distanceTo(h.point) - 0.5);
    const normal = fwd.clone().normalize(), pos = eye.clone().addScaledVector(normal, d);
    this.rings = this.liveRings();
    while (this.rings.length >= BOW.hierarchy.rings) this.dropRing(this.rings[0]); // the oldest ring makes way
    const mesh = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    mesh.add(new THREE.Mesh(new THREE.TorusGeometry(BOW.hierarchy.ringR, 0.035, 6, 6), m));
    mesh.add(new THREE.Mesh(new THREE.TorusGeometry(BOW.hierarchy.ringR * 0.82, 0.014, 4, 32), m));
    mesh.position.copy(pos); mesh.lookAt(pos.clone().add(normal));
    G.scene.add(mesh);
    const ring = { pos, normal, until: G.time + BOW.hierarchy.ringT, mesh };
    this.rings.push(ring);
    addTicker({ update: (dt) => { mesh.rotation.z += dt * 0.5; if (!this.rings.includes(ring) || G.time >= ring.until) { G.scene.remove(mesh); return false; } return true; } });
    sfx.bowRing();
  },

  dropRing(ring) { G.scene.remove(ring.mesh); this.rings = this.rings.filter((r) => r !== ring); },

  /** An arrow lands (or its flight times out). */
  arrowHit(w, p, point, enemy, how) {
    if (how === 'timeout') return;
    const a = p.arrow, shot = a.shot, V = a.volley, pvp = !!G.mission?.pvp;
    if (!enemy) {
      sparks(point, how === 'ground' ? 0xd8c8a0 : 0xffe0a0, 4, 3, 0.05, 0.25);
      p.hitObject?.userData.mechShot?.(point); // U21: an Attuned eye or a blight in an exotic mission
      if (w.has('leviathansigh')) this.sigh(w, point, shot);
      if (w.has('splitelectron') && !pvp) this.surfaceShock(w, point, shot, V);
      if (a.seek && !pvp) this.seekerBlast(w, point);
      return;
    }
    if (!enemy.alive) return;
    if (enemy.isGuardian) { // U25: PvP numbers only; a split volley hits one Guardian once
      if (V.hitFoes.has(enemy)) return;
      V.hitFoes.add(enemy);
    }
    const seek = a.seek ? seekMult(a.seek.distanceTo(point)) : 1;
    const dmg = w.s.dmg * a.mult * shot.power * (enemy.isGuardian ? 1 : seek) * this.falloffFor(w, a.origin.distanceTo(point));
    const deal = {};
    if (w.has('biggame') && !(enemy.shield > 0)) deal.concuss = 1;
    const crit = !!p.crit;
    // Arming happens before the damage: a kill hook may need the arrow that just landed
    if (!enemy.isGuardian) {
      if (crit && (w.has('archerstempo') || w.has('leviathancat'))) w.tempoT = G.time + BOW.tempo.t;
      if (w.has('guidancering') && !V.charged) { V.charged = true; w.charges = addCharge(w.charges || 0); }
      if (a.seek) this.ringHaste(w);
    }
    if (w.has('poisonarrow') && shot.poison && !enemy.isGuardian) deal.weaken = BOW.monarque.weaken; // the poison arrow weakens what it strikes
    this.applyHit(w, enemy, dmg, crit, point, { hit: enemy, deal, arrow: { power: shot.power, full: shot.full } });
    if (enemy.isGuardian) { if (w.has('leviathansigh') && shot.full) this.sigh(w, point, shot); return; }
    if (crit && w.has('forkedrod') && !enemy.alive) w.rodArmed = true; // Lightning Rod: a precision kill arms the next shot
    if (V.rod && !V.chained) { V.chained = true; this.rodChain(w, enemy, point); }
    if (enemy.alive && w.A.arrow.flinch && !enemy.isBoss && !(enemy.shield > 0) && !enemy.remote) enemy.stagger?.(w.A.arrow.flinch);
    if (w.has('poisonarrow')) { // the poison arrow poisons what it strikes; any precision hit bursts into the cloud
      const hit = new Set();
      if (shot.poison && enemy.alive) { this.poison(w, enemy); hit.add(enemy); }
      if (crit) this.poisonCloud(w, point, hit);
    }
    if (w.has('explosivehead')) explode(point, BOW.head.r, w.s.dmg * BOW.head.mult * this.weaponDmgMult(w, false), wEl(w), { source: 'perk', small: true });
    if (w.has('leviathansigh')) this.sigh(w, point, shot);
    if (a.seek) this.seekerBlast(w, point);
  },

  rodChain(w, from, point) {
    const T = BOW.trinity, dmg = w.s.dmg * T.chainMult * this.weaponDmgMult(w, false);
    for (const x of enemiesNear(from.pos, T.chainR, T.chain, from)) {
      const c = x.center(v3());
      lightning(point, c, ELEMENTS.arc.hex, 0.06); fxTracer(point, c, ELEMENTS.arc.hex);
      dealDamage(x, dmg, { element: 'arc', source: 'perk', pos: c, jolted: true });
    }
    sfx.zap();
  },

  /** Split Electron on a miss: the arrow earths itself and shocks and jolts what stands near. One shock per enemy per volley. */
  surfaceShock(w, point, shot, volley) {
    const T = BOW.trinity, dmg = w.s.dmg * T.shockMult * shot.power * this.weaponDmgMult(w, false);
    const near = enemiesNear(point, T.shockR, 99).filter((x) => !(x.isGuardian && x.team === this.team) && !(volley.shocked ||= new Set()).has(x)).slice(0, T.shock);
    for (const x of near) {
      volley.shocked.add(x);
      const c = x.center(v3());
      lightning(point, c, ELEMENTS.arc.hex, 0.05); fxTracer(point, c, ELEMENTS.arc.hex);
      dealDamage(x, dmg, { element: 'arc', source: 'perk', pos: c, jolted: true, jolt: T.jolt });
    }
    if (near.length) sfx.zap();
  },

  /** Le Monarque: void poison that weakens. The ticks carry the weaken to the host in co-op. */
  poison(w, e) {
    const M = BOW.monarque;
    e.status.apply('weaken', { t: M.weaken });
    this.dot(e, w.s.dmg * M.tick * this.weaponDmgMult(w, false), M.ticks, 'void', ELEMENTS.void.hex, true);
  },

  /** A precision hit leaves a pulsing void cloud: each pulse weakens everything inside, and poisons each of them once. */
  poisonCloud(w, point, poisoned) {
    const M = BOW.monarque, at = point.clone(), hex = ELEMENTS.void.hex;
    let n = 0, t = 0, age = 0;
    // the cloud: a clump of faint puffs that swells with each pulse and thins out at the end
    const cloud = new THREE.Group(); cloud.position.copy(at); G.scene.add(cloud);
    const fog = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false }), puff = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 11; i++) {
      const m = new THREE.Mesh(puff, fog), a = i * 2.4, r = i ? M.spreadR * (0.2 + 0.5 * ((i * 0.37) % 1)) : 0;
      m.position.set(Math.cos(a) * r, ((i * 0.53) % 1) * 1.4 - 0.7, Math.sin(a) * r); m.scale.setScalar(i ? 0.7 + ((i * 0.71) % 1) * 0.7 : 1.5); cloud.add(m);
    }
    const life = M.pulses * M.pulseGap;
    addTicker({ dispose: () => { G.scene.remove(cloud); fog.dispose(); puff.dispose(); }, update: (dt) => {
      age += dt;
      const beat = (age % M.pulseGap) / M.pulseGap;
      cloud.scale.setScalar(0.75 + 0.35 * beat); cloud.rotation.y += dt * 0.8;
      fog.opacity = 0.34 * (1 - 0.55 * beat) * Math.max(0, Math.min(1, (life - age) / 0.5));
      if (n >= M.pulses) return age < life;
      if ((t -= dt) > 0) return true;
      t = M.pulseGap;
      ringFx(at.clone(), M.spreadR, hex, 0.45); glowBurst(at, hex, 14, M.spreadR, 0.14, 0.6, 0.6, 0.2);
      for (const x of enemiesNear(at, M.spreadR, 12)) {
        if (x.isGuardian) continue;
        if (!poisoned.has(x)) { poisoned.add(x); this.poison(w, x); } else x.status.apply('weaken', { t: M.weaken });
      }
      n++;
      return true;
    } });
  },

  /** Leviathan's Sigh: every bolt bursts for area damage; a full draw bursts wider and harder and throws nearby enemies back. */
  sigh(w, point, shot) {
    const L = BOW.leviathan;
    if (G.mission?.pvp) { if (shot.full) explode(point, L.earlyR, L.pvpBlast, 'void', { source: 'perk' }); return; } // Crucible: a modest splash on a full draw only
    if (shot.full) for (const x of enemiesNear(point, L.blastR, 12)) if (!x.isBoss && !x.remote) x.knock?.add(x.center(v3()).sub(point).setY(0).normalize().multiplyScalar(L.knock));
    const dmg = w.s.dmg * (shot.full ? L.blast : L.early * shot.power) * this.weaponDmgMult(w, false);
    explode(point, shot.full ? L.blastR : L.earlyR, dmg, 'void', { source: 'perk' });
  },

  /** Kill hooks for bows: Forked Lightning (any Arc final blow), Successful Warm-Up, Unrelenting. */
  bowOnKill(e, o, chain) {
    if (o.element === 'arc' && !chain) for (const w of this.weapons) if (w.has('forkedrod')) w.rodArmed = true;
    const w = o.weapon;
    if (!w || w.A.mode !== 'draw') return;
    if (w.has('warmup')) { w.warm = Math.min(BOW.warmup.max, (G.time < (w.warmT || 0) ? w.warm || 0 : 0) + 1); w.warmT = G.time + BOW.warmup.t; }
    if (w.has('unrelenting')) {
      const r = rapidKill(w.killTimes || [], G.time);
      w.killTimes = r.times;
      if (r.regen) this.bowRegen();
    }
  },

  bowRegen() {
    const M = BOW.monarque;
    let t = M.regenT;
    this.regenUntil = G.time + M.regenT;
    const id = this.regenId = (this.regenId || 0) + 1; // a new trigger replaces the running one
    addTicker({ update: (dt) => { t -= dt; if (id !== this.regenId || this.dead) return false; this.healPct((M.regen / M.regenT) * dt); return t > 0; } });
  },
};
