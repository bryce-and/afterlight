// U36 Anarchy (exotic heavy grenade launcher): the pure rules. Its rounds are spikes that stick to whatever they land on (ground, walls, enemies). Two or more
// armed spikes near each other connect with arc bolts, and anything standing in or crossing a link takes Arc damage over time. Runtime: js/anarchy.js.
// Points are plain {x, y, z}. All numbers are tuned by feel (Bryce: it is a damage-over-time weapon) and live in this one table.
export const ANARCHY = {
  armDelay: 0.3,     // s from landing until a spike links
  life: 20,          // s a spike lasts
  maxSpikes: 8,      // per Guardian; the oldest is removed first
  linkRange: 10,     // m: two spikes closer than this connect
  maxLinks: 3,       // links per spike
  tick: 0.25,        // s between field damage ticks
  dps: 0.8,          // field damage per second, as a multiple of the weapon's damage stat (one link, one enemy) (H47: was 0.5)
  width: 1.5,        // m: how close to the link line an enemy centre counts as in the field (plus half its radius)
  yScale: 0.6,       // vertical distance counts this much (the field is taller than it is wide)
  stackCap: 2,       // an enemy takes at most this many links' damage per tick
  bossMult: 1.25,    // multiplier against bosses, majors and minibosses (H47: was 0.75)
  joltTime: 3,       // s of Arc Jolt a field tick puts on a boss, major or miniboss (refreshed every tick, so a link they stand in keeps them Jolted)
  impact: 0.4,       // a direct hit's damage as a fraction of the weapon's damage stat (the spike does not explode) (H47: was 0.25)
  mag: 1.5, rpm: 1.36, reserve: 1.1, // arch modifiers (the grenade launcher base is 4 rounds, 110 RPM, 16 reserve: 6 rounds, 150 RPM, about 18)
};

/** Distance from point p to the segment a-b, with vertical distance scaled by yScale. */
export function distPointSegment(p, a, b, yScale = ANARCHY.yScale) {
  const bx = b.x - a.x, by = (b.y - a.y) * yScale, bz = b.z - a.z;
  const px = p.x - a.x, py = (p.y - a.y) * yScale, pz = p.z - a.z;
  const len2 = bx * bx + by * by + bz * bz;
  const t = len2 > 1e-9 ? Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / len2)) : 0;
  const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
  return Math.hypot(dx, dy, dz);
}

/** Which armed spikes connect: the closest pairs first, each spike keeping at most `maxLinks`. Returns [[i, j]] with i < j. Two armed spikes in range always link. */
export function buildLinks(spikes, range = ANARCHY.linkRange, maxLinks = ANARCHY.maxLinks) {
  const pairs = [];
  for (let i = 0; i < spikes.length; i++) {
    if (!spikes[i].armed) continue;
    for (let j = i + 1; j < spikes.length; j++) {
      if (!spikes[j].armed) continue;
      const d = Math.hypot(spikes[i].x - spikes[j].x, spikes[i].y - spikes[j].y, spikes[i].z - spikes[j].z);
      if (d <= range && d > 0.05) pairs.push([d, i, j]);
    }
  }
  pairs.sort((a, b) => a[0] - b[0]);
  const deg = new Array(spikes.length).fill(0), out = [];
  for (const [, i, j] of pairs) if (deg[i] < maxLinks && deg[j] < maxLinks) { out.push([i, j]); deg[i]++; deg[j]++; }
  return out;
}

/** How many links an enemy at `pos` (radius r) stands in, capped at stackCap. */
export function fieldStacks(pos, r, spikes, links, A = ANARCHY) {
  let n = 0;
  for (const [i, j] of links) if (distPointSegment(pos, spikes[i], spikes[j], A.yScale) <= A.width + r * 0.5) n++;
  return Math.min(n, A.stackCap);
}

/** Tough targets: bosses, majors (a captain or heavy frame, or a major-tier unit) and minibosses. The field Jolts and hits these harder; small enemies get neither. */
export const isTough = (e) => !!(e && (e.isBoss || e.cls === 'heavy' || e.cls === 'captain' || e.tier === 'major' || e.tier === 'mini' || e.miniBoss));

/** Damage of one field tick on one enemy: weapon damage stat x dps x tick x the stack count (x bossMult). */
export function fieldTickDamage(dmgStat, stacks, boss = false, A = ANARCHY) {
  return stacks <= 0 ? 0 : dmgStat * A.dps * A.tick * stacks * (boss ? A.bossMult : 1);
}

/** Adds a spike to a list, dropping the oldest past the cap. Returns the removed spikes. */
export function addSpike(list, spike, max = ANARCHY.maxSpikes) {
  list.push(spike);
  return list.length > max ? list.splice(0, list.length - max) : [];
}
