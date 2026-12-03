// U37 "Bows": the pure draw and exotic rules (no Three.js), so tools/tests.js can check them. The runtime is js/bows.js.
// Frame numbers (draw time, damage, arrow flight) live in data.js ARCHETYPES and frames.js FRAMES; this file holds the shared timing and the exotics.

export const BOW = {
  forgive: 0.93,    // a release from this share of the draw counts as full
  perfect: 0.18,    // s past full that still counts as a perfect (quiet) release
  minDraw: 0.25,    // releases below this share are cancelled: no arrow is spent
  adsSlow: 0.08,    // aiming slows the draw by this share
  failSpread: 0.035, failShake: 0.1, // the grip gives out: the arrow flies wide
  warn: 0.45,       // s before the hold gives out that the sight starts to shake
  nockGap: 0.12,    // s after a release before the next arrow starts to nock
  tempo: { rate: 1.25, t: 4 },              // Archer's Tempo (and the Leviathan catalyst)
  warmup: { rate: 0.08, max: 3, t: 6 },     // Successful Warm-Up
  head: { r: 2.4, mult: 0.25 },             // Explosive Head
  trinity: { hip: 0.055, ads: 0.011, side: 0.35, chain: 3, chainR: 8, chainMult: 0.9, shockR: 5, shock: 3, shockMult: 0.45, jolt: 4 },
  monarque: { window: 0.35, tick: 0.12, ticks: 4, spreadR: 5, pulses: 4, pulseGap: 0.6, kills: 2, within: 4, regen: 0.3, regenT: 3, weaken: 4 },
  hierarchy: { charges: 3, ringT: 20, ringR: 1.5, ringDist: 4.5, seekRamp: 0.8, seekDist: 40, turn: 14, seekSpeed: 80, share: 0.6, fan: 0.4, blastR: 2.5, blast: 0.3, hasteT: 5, haste: 1.2 },
  leviathan: { blastR: 6, blast: 0.6, earlyR: 3.5, early: 0.3, knock: 9, pvpBlast: 250 }, // every bolt bursts; a full draw bursts bigger and throws
};

/** How fast the draw fills: 1 is the frame's listed draw time. */
export function drawRate({ adsT = 0, tempo = false, warm = 0, haste = false } = {}) {
  return (1 - BOW.adsSlow * adsT) * (tempo ? BOW.tempo.rate : 1) * (1 + BOW.warmup.rate * Math.min(BOW.warmup.max, warm)) * (haste ? BOW.hierarchy.haste : 1);
}

/** One frame of a held draw. `st`: { draw (share of full, 0..1), hold (s past full) }. Returns true when the grip gives out. */
export function drawStep(st, dt, rate, drawTime, holdTime) {
  if (st.draw < 1) {
    const need = (1 - st.draw) * drawTime / rate;
    if (dt < need) { st.draw += dt * rate / drawTime; return false; }
    st.draw = 1; dt -= need;
  }
  st.hold += dt;
  return st.hold >= holdTime;
}

/**
 * What a release looses. Null: too little draw, nothing leaves the string.
 * `power` scales damage, `speed` the arrow's speed, `grav` its drop, `spread` the extra cone.
 */
export function releaseShot(draw, hold = 0, failed = false) {
  if (failed) return { full: true, perfect: false, failed: true, poison: false, power: 1, speed: 1, grav: 1, spread: BOW.failSpread };
  if (draw < BOW.minDraw) return null;
  const full = draw >= BOW.forgive;
  if (full) return { full, perfect: hold <= BOW.perfect, failed: false, poison: hold <= BOW.monarque.window, power: 1, speed: 1, grav: 1, spread: 0 };
  const slack = 1 - draw; // an early release is slow and heavy, so it falls well short of a full draw
  return { full, perfect: false, failed: false, poison: false, power: 0.2 + 0.6 * draw, speed: 0.1 + 0.6 * draw, grav: 1 + 30 * slack * slack, spread: 0.02 * slack };
}

/** Split Electron: the side arrows' angle (radians). Aiming and a full draw close the fork. */
export const forkAngle = (adsT, draw) => BOW.trinity.hip + (BOW.trinity.ads - BOW.trinity.hip) * Math.min(1, adsT) * Math.min(1, draw);

/** Guidance Ring seekers: damage rises with the distance flown past the ring. */
export const seekMult = (d) => 1 + BOW.hierarchy.seekRamp * Math.min(1, Math.max(0, d) / BOW.hierarchy.seekDist);

/** Guidance Ring charge: any hit adds one, up to the cap; none while a ring stands. */
export const addCharge = (n, ringUp) => (ringUp ? n : Math.min(BOW.hierarchy.charges, n + 1));
/** A fully drawn hip-fire release with every charge places the ring. */
export const canPlaceRing = (charges, shot, adsT, ringUp) => !ringUp && !!shot?.full && adsT < 0.3 && charges >= BOW.hierarchy.charges;

/** Unrelenting (Le Monarque catalyst): the kill times that count now, and whether regeneration starts. */
export function rapidKill(times, now) {
  const live = [...times.filter((t) => now - t < BOW.monarque.within), now];
  return live.length >= BOW.monarque.kills ? { times: [], regen: true } : { times: live, regen: false };
}
