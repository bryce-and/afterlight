// U36: gentle aim assist for thrown melees (Throwing Hammer, Knife Trick). Pure: tuning is THROWN_ASSIST in subclass.js.
// `a` = { cone (min cosine of the angle off the flight line), range, aim (0 feet .. 1 head: where on the target it bends toward) }.
/** The enemy closest to the flight line (not the nearest), as a unit vector from `pos` toward it written into `out`; null when none is in the cone. */
export function assistPick(pos, vel, enemies, a, out, tmp, dirV, toV) {
  const dir = dirV.copy(vel).normalize();
  let found = false, score = -Infinity;
  for (const e of enemies) {
    if (!e.alive) continue;
    e.center(tmp);
    tmp.y = e.pos.y + e.height * (a.aim ?? 0.6);
    const to = toV.copy(tmp).sub(pos);
    const d = to.length();
    if (d < 1 || d > a.range) continue;
    const cos = to.divideScalar(d).dot(dir);
    if (cos < a.cone) continue;
    const s = cos - d / (a.range * 8); // mostly alignment, a little preference for closer
    if (s > score) { score = s; out.copy(to); found = true; }
  }
  return found ? out : null;
}
