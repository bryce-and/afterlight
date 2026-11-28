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
import { setPylon, setLiftPad, setZone, buildSurgeOrb, surgeOrb, buildBubble, setBubble, buildReactor, setReactor, buildEmbers, stepEmbers } from './anarchy-props.js';
import { PYLON, LIFT, ZONE, BOSS, heldState, pylonHold, liftState, liftVelocity, zoneState, zoneDetonated, inZone, gateFloor, gateRule, polarity, pairResult, overloadSet, chargeHold, bossStep, newBossState } from './anarchy-mission-rules.js';

const _v = new THREE.Vector3();

export function makeAnarchyDriver(X, H) {
  const segs = X.layout.segments;
  const D = {
    pl: segs.map((s) => (s.pylons || []).map(() => null)), // per segment, per pylon: the mission-clock time it was shot (null: never)
    hd: segs.map((s) => (s.pylons || []).map(() => null)), // how long that charge holds (null: the base PYLON.charge; the boss gates vary it)
    hold: { t: 0 }, boss: newBossState(), prev: 0, lift: null, liftCd: 0, bossObj: null, anchor: null, ovT: 0, orb: null, reactor: null, embers: null, bubble: null, bubbleFlash: 0, wasUp: null,
  };
  const now = () => X.mech.clock ?? 0;
  const spec = (i = X.seg) => segs[i];
  const S = (i = X.seg) => X.mech.segs[i];
  const stateOf = (si, k, t = now()) => heldState(D.pl[si][k], D.hd[si][k] ?? PYLON.charge, t);
  const states = (si = X.seg, t = now()) => D.pl[si].map((_, k) => stateOf(si, k, t));
  const charged = (i = X.seg) => states(i).reduce((n, v) => n + (v > 0 ? 1 : 0), 0);
  const isBossSeg = (si = X.seg) => segs[si].kind === 'boss';
  const rule = () => gateRule(D.boss.gate);
  const bossObj = () => X.boss || G.enemies.find((e) => e.isBoss);
  const zonesOn = (si) => !isBossSeg(si) || D.boss.gate >= 2; // the boss room's tiles light only in the Meltdown gate

  /** Host: a pylon was shot (a member's shot reaches here too). Always right: it charges, and a shot on a charged one only renews it.
   *  In the boss room the gate's rule sets how long it holds: Surge (and Meltdown) reward a shot on the beat. */
  D.shot = (seg, i) => {
    const sp = S(seg).pylons[i];
    if (!sp || seg !== X.seg || X.state[seg].s !== 'active') return;
    const t = now(), was = stateOf(seg, i, t) > 0, boss = isBossSeg(seg);
    D.pl[seg][i] = t;
    D.hd[seg][i] = boss ? chargeHold(rule(), t, i, S(seg).pylons.length) : null;
    sp.flash = 1;
    const caught = boss && D.hd[seg][i] === BOSS.surge.hold;
    sparks(sp.p.clone().setY(sp.p.y + 4.1), caught ? 0xffffff : boss ? (polarity(i) === 'blue' ? 0x4ab0ff : 0xff8a2a) : 0x7fd8ff, was ? 4 : caught ? 22 : 12, 5, 0.09, 0.4);
    sfx.eyeAgain?.();
    if (boss && (rule() === 'surge' || rule() === 'meltdown')) ui.feed(caught ? `Caught on the surge  ·  holds ${BOSS.surge.hold} s` : `Off the beat  ·  holds only ${BOSS.surge.off} s`, caught ? '#bff4ff' : '#ffb36b');
    else if (!was) { sfx.glyphRight(); ui.feed(boss ? `${polarity(i) === 'blue' ? 'Blue' : 'Orange'} pylon ${i + 1} charged` : `Pylon ${i + 1} charged  ·  ${charged(seg)} of ${S(seg).pylons.length} live`, boss ? (polarity(i) === 'blue' ? '#7fc4ff' : '#ffb36b') : '#7fd8ff'); }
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
    b.maxShield = 1; b.shield = 0; if (b.model.shield) b.model.shield.visible = false; // H47: no faction shield on top of the gates (it soaked a whole window, as the Whisper's boss never does)
    b.exoBoss = true; b.exoImm = true; b.hpFloor = b.maxHp; b.precBonus = 1; // shielded until an opposite pair of pylons is charged together
    b.orbT = 3; b.pulseT = cfg.pulseEvery;
    const upd = b.update.bind(b);
    b.update = (dt) => { const r = upd(dt); if (b.alive) b.pos.copy(anchor); return r; }; // a gantry-mounted engineer stays at his console
    b.bossUpdate = (dt) => valkAttacks(b, cfg, dt);
    X.boss = b; D.boss = newBossState(); D.pl[X.seg].fill(null); D.hd[X.seg].fill(null); D.ovT = 0;
    banner(X.def.boss.name, 'Polarity: charge one blue and one orange pylon together to short his shield', 3.5, 'bossIntro');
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
        const age = D.pl[si][k] == null ? 1 : (t - D.pl[si][k]) / (D.hd[si][k] ?? PYLON.charge);
        py.flash = Math.max(0, py.flash - dt * 3);
        setPylon(py, stateOf(si, k, t), Math.min(1, Math.max(0, age)), t, isBossSeg(si) ? polarity(k) : null);
      });
      Sg.lifts.forEach((L) => setLiftPad(L, liftState(t, L.spec.period, L.spec.phase), t));
      const on = zonesOn(si);
      Sg.zones.forEach((Z) => { Z.group.visible = on; if (on) setZone(Z, zoneState(t, Z.spec.period, Z.spec.phase), t); });
    });
    bossVisuals(dt, t);
    if (G.player) { if (!D.embers) { D.embers = buildEmbers(); G.scene.add(D.embers.pts); } stepEmbers(D.embers, dt, G.player.pos); }
    const P = G.player, cur = S();
    // Overload Zones: a blast hurts whoever stands in it. Players take their own; the host handles enemies.
    cur.zones.forEach((Z) => {
      if (!zonesOn(X.seg) || !zoneDetonated(prev, t, Z.spec.period, Z.spec.phase)) return;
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

  /** Every machine: Valk-9's shield bubble (up while shielded, a flash when it is shorted), his reactor glow, and the Surge arc circling the pylons. */
  function bossVisuals(dt, t) {
    const b = bossObj();
    if (!b || !b.alive || !isBossSeg(X.seg)) { if (D.orb) D.orb.group.visible = false; if (D.bubble) D.bubble.visible = false; return; }
    if (D.vb !== b) { // build once per boss entity (members get their copy from the snapshot)
      D.vb = b;
      D.bubble = buildBubble(b.model.height || 3.6); b.model.group.add(D.bubble);
      if (!D.orb) { D.orb = buildSurgeOrb(); G.scene.add(D.orb.group); }
      if (!D.reactor) { const bp = spec().boss; D.reactor = buildReactor([bp[0] + 8.5, bp[1] - 1 + 15, bp[2]]); G.scene.add(D.reactor.group); }
      D.wasUp = null;
    }
    const up = !!b.exoImm, f = D.boss, r = rule();
    if (D.wasUp === true && !up) { D.bubbleFlash = 1; sfx.shieldBreak?.(b.pos); sparks(b.center(_v.clone()), 0x7fd8ff, 26, 8, 0.12, 0.6); ringFx(b.pos, 6, 0x7fd8ff, 0.5); }
    if (D.wasUp === false && up) { sfx.ui(); ringFx(b.pos, 4, 0x7fd8ff, 0.5); }
    D.wasUp = up; D.bubbleFlash = Math.max(0, D.bubbleFlash - dt * 2.2);
    setBubble(D.bubble, up, t, D.bubbleFlash);
    // the reactor: dim blue while shielded, hot orange in a window, white-hot when it is the exposed Meltdown core
    const core = b.model.core;
    if (core) {
      const hot = !up ? (r === 'meltdown' ? 1 : 0.7) : 0.25 + 0.15 * Math.sin(t * 4);
      core.material.emissiveIntensity = 0.8 + hot * 4.2 * (0.85 + 0.15 * Math.sin(t * 12));
      core.material.emissive.setHex(!up ? (r === 'meltdown' ? 0xffffff : 0xff7a3a) : 0x4ab0ff);
      core.material.color.setHex(!up ? 0xffe0c0 : 0x3a6a9a);
      core.scale.setScalar(1 + (!up && r === 'meltdown' ? 0.25 : 0));
    }
    if (D.reactor) setReactor(D.reactor, charged() / S().pylons.length, !up, r === 'meltdown', t);
    const surge = (r === 'surge' || r === 'meltdown') && f.mode !== 'recover';
    if (D.orb) { const pts = S().pylons.map((py) => py.p.clone().setY(py.p.y + 4.1)); surgeOrb(D.orb, pts, (((t % BOSS.surge.lap) + BOSS.surge.lap) % BOSS.surge.lap) / BOSS.surge.lap, surge, t); }
  }

  function bossTick(dt, sp) {
    const b = X.boss;
    if (!b || !b.alive) return;
    const t = now(), st = states(X.seg, t), f = D.boss;
    D.ovT = Math.max(0, D.ovT - dt);
    const pair = pairResult(st);
    if (f.mode === 'shielded' && pair === 'overload' && D.ovT <= 0) overload(overloadSet(st), sp);
    const ev = bossStep(f, dt, f.mode === 'shielded' ? pair : null, b.hp / b.maxHp);
    b.precBonus = f.mode === 'window' && rule() === 'meltdown' ? BOSS.core.prec : 1; // Meltdown: the exposed reactor takes double on precision hits
    if (ev === 'open') {
      b.exoImm = false; b.hpFloor = b.maxHp * gateFloor(f.gate + 1);
      banner(`${X.def.boss.name}: shield down`, rule() === 'meltdown' ? `Shoot the reactor over his head: double precision damage  ·  ${BOSS.window} s` : `Damage window  ·  ${BOSS.window} s`, 2.5, 'alert');
    } else if (ev === 'close' || ev === 'dead-gate') {
      b.exoImm = true; b.hpFloor = Math.max(0, b.maxHp * gateFloor(f.gate)); D.pl[X.seg].fill(null); D.hd[X.seg].fill(null); b.precBonus = 1;
      banner(`${X.def.boss.name} recovers`, ruleHint(rule()), 3, 'alert');
      H.spawnKit(X, X.zones[X.seg], H.expandKit(X.def.segments.foundry.addsKit, G.mission.fireteam), sp.spawns);
    }
  }
  const ruleHint = (r) => r === 'polarity' ? 'Polarity: one blue and one orange pylon, together.' : r === 'surge' ? 'Surge: shoot a pylon as the arc passes it, and still one blue with one orange.' : 'Meltdown: Surge and Polarity, with the tiles live under two pylons.';

  /** Two pylons of one colour charged together: both blast, discharge, and Valk-9 sends adds. Host only; each blast hurts whoever stands near it. */
  function overload(idx, sp) {
    D.ovT = 6;
    const O = BOSS.overload, mult = G.mission.dmgMult ?? 1;
    for (const k of idx) {
      const py = S().pylons[k], c = py.p.clone().setY(py.p.y + 1);
      ringFx(c, O.radius, 0xff4a1c, 0.6); flashLight(c.clone().setY(c.y + 2), 0xff7a3a, 45, 20, 0.3); sfx.explosion(5, c); sparks(c.clone().setY(c.y + 3), 0xffd27a, 30, 9, 0.12, 0.7);
      for (const pl of allPlayers()) {
        if (!pl || pl.dead || Math.hypot(pl.pos.x - c.x, pl.pos.z - c.z) > O.radius || Math.abs(pl.pos.y - c.y) > 5) continue;
        if (pl === G.player) damagePlayer(O.dmgPlayer * mult, c, 'splash'); else damageRemote(pl, O.dmgPlayer * mult, c);
      }
      for (const e of G.enemies) if (e.alive && !e.isBoss && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) <= O.radius) dealDamage(e, O.dmgEnemy, { element: 'arc', source: 'ability', pos: e.center(_v.clone()) });
      D.pl[X.seg][k] = null; D.hd[X.seg][k] = null;
    }
    banner('Overload', 'Same colour: the pylons blast and Valk-9 sends reinforcements. One blue, one orange.', 3, 'alert');
    H.spawnKit(X, X.zones[X.seg], H.expandKit(X.def.segments.foundry.addsKit, G.mission.fireteam).slice(0, O.adds + 2), sp.spawns);
  }

  D.reset = (i) => { D.pl[i]?.fill(null); D.hd[i]?.fill(null); D.hold.t = 0; if (segs[i].kind === 'boss') { D.boss = newBossState(); D.ovT = 0; D.wasUp = null; } D.lift = null; };
  D.objective = (sp, st) => {
    const wp = (p) => { G.mission.waypoint = p ? new THREE.Vector3(...p) : null; };
    if (sp.kind === 'encounter') { wp(null); return `Charge ${X.def.segments[sp.id].pylons.need} pylons at once  ·  ${charged()} live`; }
    if (sp.kind === 'traversal') { wp(sp.exit.p); return `Ride the Mag-Lifts up  ·  ${sp.name}`; }
    wp(null);
    const f = D.boss, r = rule(), n = `${Math.min(3, f.gate + 1)}/3`;
    if (f.mode === 'window') return `${r === 'meltdown' ? 'Shoot the reactor over his head' : 'Damage Valk-9'}  ·  ${Math.max(0, Math.ceil(BOSS.window - f.t))}s  ·  ${n}`;
    if (f.mode === 'recover') return `Valk-9 recovers  ·  ${n}`;
    return r === 'polarity' ? `Polarity: blue + orange together  ·  ${n}` : r === 'surge' ? `Surge: shoot on the beat, blue + orange  ·  ${n}` : `Meltdown: on the beat, off the tiles  ·  ${n}`;
  };
  D.snapshot = () => ({ pl: D.pl[X.seg].map((a) => (a == null ? -1 : Math.round(a * 10) / 10)), hd: D.hd[X.seg].map((a) => (a == null ? -1 : a)), bs: [D.boss.gate, D.boss.mode[0], Math.round(D.boss.t * 10) / 10] });
  D.apply = (m) => {
    if (!m) return;
    m.pl.forEach((a, i) => { D.pl[X.seg][i] = a < 0 ? null : a; });
    (m.hd || []).forEach((a, i) => { D.hd[X.seg][i] = a < 0 ? null : a; });
    D.boss.gate = m.bs[0]; D.boss.mode = { s: 'shielded', w: 'window', r: 'recover' }[m.bs[1]] || 'shielded'; D.boss.t = m.bs[2]; // members mirror the gate, so they see the same rule and tiles
    const b = G.enemies.find((e) => e.isBoss);
    if (b) { b.exoBoss = true; b.exoImm = m.bs[1] !== 'w'; b.maxShield = 1; b.shield = 0; b.precBonus = m.bs[1] === 'w' && rule() === 'meltdown' ? BOSS.core.prec : 1; }
  };
  D.dispose = () => { D.lift = null; for (const k of ['orb', 'reactor']) if (D[k]) { G.scene.remove(D[k].group); D[k] = null; } if (D.embers) { G.scene.remove(D.embers.pts); D.embers.pts.geometry.dispose(); D.embers = null; } D.bubble = null; D.vb = null; };
  return D;
}
