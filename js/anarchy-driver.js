// U36 The Anarchy Protocol: the runtime of its mechanics. js/exotic-missions.js owns the shell (timer, segments, checkpoints, chest, co-op snapshots)
// and calls this driver at a few points; the rules are pure and live in anarchy-mission-rules.js, the props in anarchy-props.js.
// The host (or solo player) judges the pylons, the segment solves and the boss gates; the lifts and zones run on the shared mission clock on every machine.
import * as THREE from 'three';
import { G } from './state.js';
import * as ui from './ui.js';
import { spawnUnit, banner, damagePlayer, dealDamage } from './game.js';
import { fireEnemyShot } from './enemies.js';
import { ringFx, flashLight, sparks } from './effects.js';
import { sfx } from './audio.js';
import { stinger } from './music.js';
import { net, broadcast } from './net.js';
import { allPlayers, damageRemote } from './coop.js';
import { setPylon, setLiftPad, setZone } from './anarchy-props.js';
import { PYLON, LIFT, ZONE, BOSS, pylonState, chargedCount, pylonHold, liftState, liftVelocity, zoneState, zoneDetonated, inZone, gateFloor, bossStep, newBossState } from './anarchy-mission-rules.js';

const _v = new THREE.Vector3();

export function makeAnarchyDriver(X, H) {
  const segs = X.layout.segments;
  const D = {
    pl: segs.map((s) => (s.pylons || []).map(() => null)), // per segment, per pylon: the mission-clock time it was shot (null: never)
    hold: { t: 0 }, boss: newBossState(), prev: 0, lift: null, liftCd: 0, bossObj: null, anchor: null,
  };
  const now = () => X.mech.clock ?? 0;
  const spec = (i = X.seg) => segs[i];
  const S = (i = X.seg) => X.mech.segs[i];
  const charged = (i = X.seg) => chargedCount(D.pl[i], now());

  /** Host: a pylon was shot (a member's shot reaches here too). Always right: it charges, and a shot on a charged one only renews it. */
  D.shot = (seg, i) => {
    const sp = S(seg).pylons[i];
    if (!sp || seg !== X.seg || X.state[seg].s !== 'active') return;
    const was = pylonState(D.pl[seg][i], now()) > 0;
    D.pl[seg][i] = now();
    sp.flash = 1;
    sparks(sp.p.clone().setY(sp.p.y + 4.1), 0x7fd8ff, was ? 4 : 12, 5, 0.09, 0.4);
    sfx.eyeAgain?.();
    if (!was) { sfx.glyphRight(); ui.feed(`Pylon ${i + 1} charged  ·  ${charged(seg)} of ${S(seg).pylons.length} live`, '#7fd8ff'); }
  };

  D.activate = (i, zone) => {
    const sp = spec(i), cfg = X.def.segments[sp.id];
    D.hold.t = 0;
    if (sp.kind === 'boss') spawnValk(sp, cfg, zone);
  };

  function spawnValk(sp, cfg, zone) {
    const b = spawnUnit(zone, 'boss', new THREE.Vector3(...sp.boss), { name: X.def.boss.name, element: X.def.boss.element, model: X.def.boss.model, faction: 'legion' });
    const anchor = new THREE.Vector3(...sp.boss);
    b.thresholds = [];
    b.exoBoss = true; b.exoImm = true; b.hpFloor = b.maxHp; // shielded until two pylons are charged together
    b.orbT = 3; b.pulseT = cfg.pulseEvery;
    const upd = b.update.bind(b);
    b.update = (dt) => { const r = upd(dt); if (b.alive) b.pos.copy(anchor); return r; }; // a gantry-mounted engineer stays at his console
    b.bossUpdate = (dt) => valkAttacks(b, cfg, dt);
    X.boss = b; D.boss = newBossState(); D.pl[X.seg].fill(null);
    banner(X.def.boss.name, 'Charge two Capacitor Pylons together to short his shield', 3, 'bossIntro');
    stinger('boss');
  }

  function valkAttacks(b, cfg, dt) {
    const P = b.tgt || G.player;
    if (!P || P.dead) return;
    b.orbT -= dt;
    if (b.orbT <= 0) { // arc bolts, three in a fan
      b.orbT = cfg.orbEvery * (0.85 + Math.random() * 0.3);
      b.model.group.updateMatrixWorld(true);
      const from = b.model.muzzle ? b.model.muzzle.getWorldPosition(new THREE.Vector3()) : b.pos.clone().setY(b.pos.y + 2);
      const dir = new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z).sub(from).normalize();
      for (const a of [-0.2, 0, 0.2]) fireEnemyShot(from, dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a), 14, b.def.dmg * b.dmgMult * 0.9, 0x7fd8ff, 0.45, 2.2);
      sfx.alert();
    }
  }

  /** Every machine, every frame: the props follow the mission clock; the local player rides lifts and takes zone blasts; the host runs the solves. */
  D.update = (dt, auth) => {
    const t = now(), prev = D.prev; D.prev = t;
    X.mech.segs.forEach((Sg, si) => {
      Sg.pylons.forEach((py, k) => {
        const age = D.pl[si][k] == null ? 1 : (t - D.pl[si][k]) / PYLON.charge;
        py.flash = Math.max(0, py.flash - dt * 3);
        setPylon(py, pylonState(D.pl[si][k], t), Math.min(1, Math.max(0, age)), t);
      });
      Sg.lifts.forEach((L) => setLiftPad(L, liftState(t, L.spec.period, L.spec.phase), t));
      Sg.zones.forEach((Z) => setZone(Z, zoneState(t, Z.spec.period, Z.spec.phase), t));
    });
    const P = G.player, cur = S();
    // Overload Zones: a blast hurts whoever stands in it. Players take their own; the host handles enemies.
    cur.zones.forEach((Z) => {
      if (!zoneDetonated(prev, t, Z.spec.period, Z.spec.phase)) return;
      const c = new THREE.Vector3(Z.spec.p[0], Z.spec.p[1] + 0.3, Z.spec.p[2]);
      ringFx(c, Math.max(Z.spec.w, Z.spec.d) * 0.7, 0xff7a3a, 0.5);
      flashLight(c.clone().setY(c.y + 1), 0xff7a3a, 40, 18, 0.25);
      sfx.explosion(6, c);
      if (P && !P.dead && inZone(P.pos, Z.spec)) { damagePlayer(ZONE.dmgPlayer * (G.mission.dmgMult ?? 1), c, 'splash'); ui.feed('Overload: stay off the red tiles', '#ff7a6b'); }
      if (auth) for (const e of G.enemies) if (e.alive && !e.isBoss && inZone(e.pos, Z.spec)) dealDamage(e, ZONE.dmgEnemy, { element: 'arc', source: 'ability', pos: e.center(_v.clone()) });
    });
    // Mag-Lifts: stand on a live pad and it hurls you along a fixed arc, up to the next platform
    D.liftCd = Math.max(0, D.liftCd - dt);
    if (D.lift) {
      const L = D.lift; L.t += dt;
      const k = Math.min(L.t, LIFT.flight);
      P.pos.set(L.from.x + L.v.x * k, L.from.y + L.v.y * k - 0.5 * LIFT.g * k * k, L.from.z + L.v.z * k);
      P.vel.set(L.v.x, L.v.y - LIFT.g * k, L.v.z); P.onGround = false;
      if (L.t >= LIFT.flight) { P.vel.set(L.v.x * 0.2, 0, L.v.z * 0.2); D.lift = null; D.liftCd = 1; }
    } else if (P && !P.dead && D.liftCd <= 0 && P.onGround) {
      for (const L of cur.lifts) {
        const st = liftState(t, L.spec.period, L.spec.phase);
        if (st !== 'live') continue;
        if (Math.hypot(P.pos.x - L.p.x, P.pos.z - L.p.z) > LIFT.pad || Math.abs(P.pos.y - L.p.y) > 1.3) continue;
        const from = { x: L.p.x, y: L.p.y, z: L.p.z }, to = { x: L.spec.to[0], y: L.spec.to[1], z: L.spec.to[2] };
        D.lift = { t: 0, from, v: liftVelocity(from, to) };
        ui.feed('Mag-Lift', '#7fd8ff'); sfx.ui(); ringFx(L.p.clone().setY(L.p.y + 0.3), LIFT.pad, 0x7fd8ff, 0.5);
        break;
      }
    }
    if (!auth) return;
    const sp = spec(), st = X.state[X.seg];
    if (st.s !== 'active') return;
    if (sp.kind === 'encounter') {
      const need = X.def.segments[sp.id].pylons.need;
      if (pylonHold(D.hold, charged(), need, dt)) H.solveSegment(X.seg);
    } else if (sp.kind === 'boss') bossTick(dt, sp);
  };

  function bossTick(dt, sp) {
    const b = X.boss;
    if (!b || !b.alive) return;
    const ev = bossStep(D.boss, dt, charged(), b.hp / b.maxHp);
    if (ev === 'open') {
      b.exoImm = false; b.hpFloor = b.maxHp * gateFloor(D.boss.gate + 1);
      banner(`${X.def.boss.name}: shield down`, `Damage window ${BOSS.window} seconds`, 2, 'alert');
    } else if (ev === 'close' || ev === 'dead-gate') {
      b.exoImm = true; b.hpFloor = Math.max(0, b.maxHp * gateFloor(D.boss.gate)); D.pl[X.seg].fill(null);
      banner(`${X.def.boss.name} recovers`, D.boss.gate === 1 ? 'The shield is back. Charge two pylons again.' : 'Stand off the tiles. Charge two pylons again.', 2.5, 'alert');
      H.spawnKit(X, X.zones[X.seg], H.expandKit(X.def.segments.foundry.addsKit, G.mission.fireteam), sp.spawns);
    }
  }

  D.reset = (i) => { D.pl[i]?.fill(null); D.hold.t = 0; if (segs[i].kind === 'boss') D.boss = newBossState(); D.lift = null; };
  D.objective = (sp, st) => {
    const wp = (p) => { G.mission.waypoint = p ? new THREE.Vector3(...p) : null; };
    if (sp.kind === 'encounter') { wp(null); return `Charge ${X.def.segments[sp.id].pylons.need} pylons at once  ·  ${charged()} live`; }
    if (sp.kind === 'traversal') { wp(sp.exit.p); return `Ride the Mag-Lifts up  ·  ${sp.name}`; }
    wp(null);
    const f = D.boss;
    return f.mode === 'window' ? `Damage ${X.def.boss.name}  ·  ${Math.max(0, Math.ceil(BOSS.window - f.t))}s` : f.mode === 'recover' ? `${X.def.boss.name} recovers` : `Charge two pylons together  ·  ${charged()} live  ·  gate ${f.gate + 1} of 3`;
  };
  D.snapshot = () => ({ pl: D.pl[X.seg].map((a) => (a == null ? -1 : Math.round(a * 10) / 10)), bs: [D.boss.gate, D.boss.mode[0], Math.round(D.boss.t * 10) / 10] });
  D.apply = (m) => {
    if (!m) return;
    m.pl.forEach((a, i) => { D.pl[X.seg][i] = a < 0 ? null : a; });
    const b = G.enemies.find((e) => e.isBoss);
    if (b) { b.exoBoss = true; b.exoImm = m.bs[1] !== 'w'; b.maxShield = 1; b.shield = 0; }
  };
  D.dispose = () => { D.lift = null; };
  return D;
}
