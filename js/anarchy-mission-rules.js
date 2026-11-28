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

// ---------------------------------------------------------------- the boss: Valk-9 (H47: a different rule at each gate)
/** Gate k (1..3) lets damage through down to this fraction of health. The third gate is the kill. */
export const gateFloor = (gate) => Math.max(0, 1 - gate / 3);
export const BOSS = {
  need: 2, window: 14, recover: 3, shorted: 0.6,             // pylons that short the shield; damage window (s); pause between gates; s a pair must hold
  surge: { lap: 4, catch: 0.55, hold: 14, off: 4 },            // Surge: seconds per lap of the arc round the pylons; how close (s) a shot must be to the arc's pass; charge held when caught, and off-beat
  overload: { radius: 7, dmgPlayer: 34, dmgEnemy: 400, adds: 2 }, // a same-colour pair: the blast radius (m), damage, and the adds Valk-9 sends
  core: { prec: 2 },                                           // Meltdown: the exposed reactor takes this multiple on precision hits
  rules: ['polarity', 'surge', 'meltdown'],
};
/** The rule in force at a gate (0..2): Polarity, then Surge, then Meltdown (both rules plus the core). */
export const gateRule = (gate) => BOSS.rules[Math.min(2, Math.max(0, gate))];
/** Pylon polarity alternates: even indexes blue, odd orange. */
export const polarity = (i) => (i % 2 === 0 ? 'blue' : 'orange');
/** Two charged pylons short the shield only as an opposite pair. `states` is 0/1/2 per pylon (index = loop position). Returns 'short' (an opposite pair is charged),
 *  'overload' (two or more of one colour and no opposite) or null. */
export function pairResult(states, ruleFn = polarity) {
  let blue = 0, orange = 0;
  states.forEach((s, i) => { if (s > 0) { if (ruleFn(i) === 'blue') blue++; else orange++; } });
  if (blue && orange) return 'short';
  return blue >= BOSS.need || orange >= BOSS.need ? 'overload' : null;
}
/** The indexes of the pylons in a same-colour pair (the ones that blast), or [] (an opposite one charged means nothing blasts). */
export function overloadSet(states, ruleFn = polarity) {
  if (pairResult(states, ruleFn) !== 'overload') return [];
  return states.map((s, i) => (s > 0 ? i : -1)).filter((i) => i >= 0);
}
/** Surge: which pylon (0..n-1) the arc is passing at time t, and how far (s) from the arc's pass t is to pylon i. */
export function surgeAt(t, n = 4, lap = BOSS.surge.lap) { return Math.floor((((t % lap) + lap) % lap) / (lap / n)) % n; }
export function surgeOffset(t, i, n = 4, lap = BOSS.surge.lap) {
  const seg = lap / n, c = (((t % lap) + lap) % lap), at = i * seg + seg / 2; // the arc reaches the pylon's centre mid-segment
  const d = Math.abs(c - at); return Math.min(d, lap - d);
}
/** How long a shot at time t holds pylon i's charge: caught on the arc holds long, off the beat holds short. Without a surge it is the base charge. */
export function chargeHold(rule, t, i, n = 4) {
  if (rule !== 'surge' && rule !== 'meltdown') return PYLON.charge;
  return surgeOffset(t, i, n) <= BOSS.surge.catch ? BOSS.surge.hold : BOSS.surge.off;
}
/** Pylon state with a per-pylon hold: `at` is the shot time and `hold` how long it lasts (the last PYLON.warn seconds flicker). */
export function heldState(at, hold, now) {
  if (at == null) return 0;
  const age = now - at;
  if (age < 0 || age >= hold) return 0;
  return age >= hold - PYLON.warn ? 2 : 1;
}
/** Boss state machine. st = { gate (0..2 gates opened so far), mode: 'shielded' | 'window' | 'recover', t, hold }.
 *  `pair` is pairResult(): only an opposite pair (or, without polarity, any two) counts. Shielded: the pair held 0.6 s shorts the shield and opens a damage window. */
export function bossStep(st, dt, pair, hpFrac) {
  st.t = (st.t || 0) + dt;
  if (st.mode === 'shielded') {
    st.hold = pair === 'short' ? (st.hold || 0) + dt : 0;
    if (st.hold >= BOSS.shorted) { st.mode = 'window'; st.t = 0; st.hold = 0; return 'open'; }
  } else if (st.mode === 'window') {
    if (hpFrac <= gateFloor(st.gate + 1) + 1e-6 || st.t >= BOSS.window) { st.gate++; st.mode = 'recover'; st.t = 0; return st.gate >= 3 ? 'dead-gate' : 'close'; }
  } else if (st.mode === 'recover') {
    if (st.t >= BOSS.recover) { st.mode = 'shielded'; st.t = 0; return 'shield'; }
  }
  return null;
}
export const newBossState = () => ({ gate: 0, mode: 'shielded', t: 0, hold: 0 });
