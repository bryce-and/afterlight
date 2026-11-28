// U36 "The Anarchy Protocol": the pure rules for its three new mechanics. Every one is a function of the shared mission clock (or of plain state),
// so a fireteam sees the same thing and the tests need no scene.
//   Capacitor Pylons : shoot one to charge it for a while; a segment (or a boss gate) wants several charged AT THE SAME TIME.
//   Mag-Lifts        : a pad charges on a cycle; stand on it while it is live and it hurls you along a fixed arc, UP to the next platform.
//   Overload Zones   : floor tiles that telegraph, then detonate on a cycle. Herd the Cabal onto them, stay off them yourself.
export const PYLON = { charge: 10, warn: 3, hold: 1.2 };    // s charged after a shot; the last `warn` s flicker; s all must hold to solve a segment
export const LIFT = { period: 9, telegraph: 2.2, live: 3.2, flight: 1.9, g: 24, pad: 2.2, land: 4.2 }; // s per cycle, charging, live; flight time; player gravity; pad and landing radii (m)
export const ZONE = { period: 8, telegraph: 2.4, burst: 0.5, dmgPlayer: 38, dmgEnemy: 520, knock: 9 }; // s per cycle, charging, detonation; damage

// ---------------------------------------------------------------- pylons
/** 0 = idle, 1 = charged, 2 = charged but about to fail (flickering). `at` is when it was shot (mission clock); null when never. */
export function pylonState(at, now) {
  if (at == null) return 0;
  const age = now - at;
  if (age < 0 || age >= PYLON.charge) return 0;
  return age >= PYLON.charge - PYLON.warn ? 2 : 1;
}
export const chargedCount = (list, now) => list.reduce((n, at) => n + (pylonState(at, now) > 0 ? 1 : 0), 0);
/** Segment puzzle: `need` pylons charged together for `hold` seconds. `st` = { t }: returns true once solved. */
export function pylonHold(st, charged, need, dt) {
  st.t = charged >= need ? (st.t || 0) + dt : 0;
  return st.t >= PYLON.hold;
}

// ---------------------------------------------------------------- mag-lifts
/** 'cold' | 'charging' | 'live' at mission time t. A cycle is [cold ... charging (telegraph) ... live]. */
export function liftState(t, period = LIFT.period, phase = 0) {
  const c = (((t + phase) % period) + period) % period, liveStart = period - LIFT.live, chargeStart = liveStart - LIFT.telegraph;
  return c >= liveStart ? 'live' : c >= chargeStart ? 'charging' : 'cold';
}
/** Seconds until the lift is next live (0 while live). */
export function liftWait(t, period = LIFT.period, phase = 0) {
  const c = (((t + phase) % period) + period) % period, liveStart = period - LIFT.live;
  return c >= liveStart ? 0 : liveStart - c;
}
/** The launch velocity that lands exactly on `to` after LIFT.flight seconds under gravity LIFT.g. */
export function liftVelocity(from, to, flight = LIFT.flight, g = LIFT.g) {
  return { x: (to.x - from.x) / flight, z: (to.z - from.z) / flight, y: (to.y - from.y + 0.5 * g * flight * flight) / flight };
}
/** The peak height above the start of that arc. */
export const liftPeak = (v, g = LIFT.g) => (v.y * v.y) / (2 * g);

// ---------------------------------------------------------------- overload zones
/** 'idle' | 'charging' (0..1 progress) | 'burst' at mission time t. */
export function zoneState(t, period = ZONE.period, phase = 0) {
  const c = (((t + phase) % period) + period) % period, burstStart = period - ZONE.burst, chargeStart = burstStart - ZONE.telegraph;
  if (c >= burstStart) return { s: 'burst', k: 1 };
  if (c >= chargeStart) return { s: 'charging', k: (c - chargeStart) / ZONE.telegraph };
  return { s: 'idle', k: 0 };
}
/** True on the first frame of a burst between times a and b (so a detonation damages once per cycle). */
export function zoneDetonated(a, b, period = ZONE.period, phase = 0) {
  const burstAt = (x) => Math.floor((x + phase + ZONE.burst) / period);
  return burstAt(b) > burstAt(a);
}
export const inZone = (p, z) => Math.abs(p.x - z.p[0]) <= z.w / 2 && Math.abs(p.z - z.p[2]) <= z.d / 2 && p.y >= z.p[1] - 0.6 && p.y <= z.p[1] + 3;

// ---------------------------------------------------------------- the boss: Valk-9
/** Gate k (1..3) lets damage through down to this fraction of health. The third gate is the kill. */
export const gateFloor = (gate) => Math.max(0, 1 - gate / 3);
export const BOSS = { need: 2, window: 12, shield: 'Shield', recover: 3 };
/** Boss state machine. st = { gate (0..2 gates opened so far), mode: 'shielded' | 'window' | 'recover', t, hold }.
 *  Shielded: two pylons charged together short the shield, opening a damage window (to the next floor). The window ends on time or at the floor. */
export function bossStep(st, dt, charged, hpFrac) {
  st.t = (st.t || 0) + dt;
  if (st.mode === 'shielded') {
    st.hold = charged >= BOSS.need ? (st.hold || 0) + dt : 0;
    if (st.hold >= 0.6) { st.mode = 'window'; st.t = 0; st.hold = 0; return 'open'; }
  } else if (st.mode === 'window') {
    if (hpFrac <= gateFloor(st.gate + 1) + 1e-6 || st.t >= BOSS.window) { st.gate++; st.mode = 'recover'; st.t = 0; return st.gate >= 3 ? 'dead-gate' : 'close'; }
  } else if (st.mode === 'recover') {
    if (st.t >= BOSS.recover) { st.mode = 'shielded'; st.t = 0; return 'shield'; }
  }
  return null;
}
export const newBossState = () => ({ gate: 0, mode: 'shielded', t: 0, hold: 0 });
