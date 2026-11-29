// Dev-only (H48): spawn audit. In the browser console on the running game, or headless via tools/spawnaudit.sh:
//   const { audit } = await import('/tools/spawnaudit.js');  await audit('earth')
// For every mission of a location: walks the player to each zone, and records the first position of EVERY enemy that joins the
// world (waves, reinforcements, boss adds, dropship landings, summons). Each is checked against the walkable area:
//   OUT      outside level.bounds
//   VOID     over the abyss (level.voidAt)
//   OFFNAV   its nav cell is blocked or off the grid (a wall, a pillar, outside the playable shell)
//   INSIDE   its body overlaps a collider
//   POCKET   standable, but cut off from the player's spawn although the zone's own centre is reachable (a real fault)
//   ISLAND   as POCKET, but the zone centre is cut off too (the audit cannot follow lifts, scripted bridges or teleports: unverified)
//   MOVED-x  fine when the spawner placed it, bad by the time it was first seen (AI or physics moved it, not a spawn fault)
//   (old) standable, but cut off from the player's spawn by steps, leap links and one hop (doors open as zones clear, so they do not count as walls)
// Flyers keep their hover height, so only the ground under them is checked. Prints one line per failure: map, zone, spawner, type, x/y/z.
const map = JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports;
const mod = (name) => import(new URL(map[`./js/${name}.js`], document.baseURI).href);

export async function audit(loc, { missions = null, tierName = 'base' } = {}) {
  const [{ G }, S, g, PG, D, Ph, N, THREE] = await Promise.all([mod('state'), mod('save'), mod('game'), mod('progression'), mod('data'), mod('physics'), mod('nav'), import('three')]);
  G.spawnSnaps = []; G.save = S.createSave('vanguard'); G.save.progression.xp = PG.xpForLevel(30);
  const li = D.LOCATIONS.findIndex((l) => l.id === loc);
  if (li < 0) return 'NO SUCH LOCATION ' + loc;
  const out = [], errs = [];
  const onErr = (e) => errs.push(e.message || String(e.reason));
  window.addEventListener('error', onErr);
  let total = 0, bad = 0, island = 0, moved = 0;
  const list = missions || D.LOCATIONS[li].missions.map((_, i) => i);
  for (const mi of list) {
    try { g.startMission(li, mi, tierName); } catch (e) { out.push(`${loc} m${mi}: START ERROR ${e.message}`); continue; }
    const M = G.mission, P = G.player, name = M.def.name;
    const doors = new Set(G.level.doors.map((d) => d.collider));
    const open = N.buildNav(G.colliders.filter((c) => !doors.has(c)), G.level.bounds);
    const reach = reachable(N, open, G.level.spawn);
    const b = G.level.bounds;
    const seen = new WeakSet();
    const centreOk = (z) => { const c = N.cellIndex(open, z.center.x, z.center.z); return c >= 0 && reach[c]; }; // a pocket: the zone itself is reachable, the spot is not
    const step = (n, zi) => {
      for (let i = 0; i < n; i++) {
        G.scene.updateMatrixWorld(); P.health = P.maxHealth; g.updateGame(1 / 60);
        for (const e of G.enemies) {
          if (seen.has(e)) continue; seen.add(e); total++;
          const fails = [], at = (p) => `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`;
          const sp = e.spawnAt ? { x: e.spawnAt[0], y: e.spawnAt[1], z: e.spawnAt[2], clone() { return { ...this, setY(y) { return { x: this.x, y, z: this.z }; } }; } } : e.pos;
          const fly = !!e.def?.fly;
          const test = (p, tag) => {
            if (p.x < b.minX || p.x > b.maxX || p.z < b.minZ || p.z > b.maxZ) fails.push(tag + 'OUT');
            if (!fly && G.level.voidAt?.(p.x, p.z)) fails.push(tag + 'VOID');
            const c = N.cellIndex(open, p.x, p.z);
            if (c < 0 || open.hgt[c] < 0) fails.push(tag + 'OFFNAV');
            else if (!reach[c]) { // not reached by steps, links and one hop: ask the A* the game's units use (from the zone centre, then from the level spawn)
              const zc = M.zones[zi].center, viaA = (sx, sz) => { const r = N.findPath(open, sx, sz, p.x, p.z); return r && !r.partial; };
              if (!viaA(zc.x, zc.z) && !viaA(G.level.spawn.x, G.level.spawn.z)) fails.push(tag + (centreOk(M.zones[zi]) ? 'POCKET' : 'ISLAND'));
            }
            if (!fly && Ph.pointInColliders(new THREE.Vector3(p.x, p.y + 0.6, p.z), 0.2)) fails.push(tag + 'INSIDE');
          };
          test(sp, ''); if (e.spawnAt) { const before = fails.length; if (!fails.length) test(e.pos, 'MOVED-'); void before; }
          if (fails.length) {
            const hard = fails.filter((f) => !f.endsWith('ISLAND') && !f.startsWith('MOVED-'));
            if (hard.length) bad++; else if (fails.every((f) => f.startsWith('MOVED-'))) moved++; else island++;
            out.push(`${loc} m${mi} "${name}" zone ${zi} ${M.zones[zi]?.name || ''}: ${hard.length ? 'FAIL' : 'WARN'} ${fails.join('+')} ${e.typeId}${e.isBoss ? ' (boss)' : ''} spawned ${at(sp)}, first seen ${at(e.pos)}`);
          }
        }
      }
    };
    try {
      let prev = G.level.spawn.clone();
      for (let zi = 0; zi < M.zones.length; zi++) {
        const z = M.zones[zi], c = z.center, dir = prev.clone().sub(c).setY(0);
        if (dir.lengthSq() < 1) dir.set(0, 0, 1);
        P.pos.copy(c).addScaledVector(dir.normalize(), 20); P.pos.y = Ph.groundAt(P.pos.x, P.pos.z); P.vel.set(0, 0, 0);
        step(90, zi);
        for (let w = 0; w < 12 && z.state !== 'cleared'; w++) {
          for (const e of [...G.enemies]) if (e.alive) g.dealDamage(e, 1e7, { raw: true });
          if (z.obj) z.obj.done = true;
          step(60, zi);
        }
        prev = c.clone();
      }
    } catch (e) { errs.push(`RUN ${loc} m${mi} ${e.message}`); }
  }
  window.removeEventListener('error', onErr);
  const snaps = (G.spawnSnaps || []).map((x) => `SNAPPED ${x.map} ${x.from} -> ${x.to} by ${x.who}`);
  return `${loc}: ${total} enemies checked, ${bad} bad spawns, ${island} unverifiable-island warnings, ${moved} units that moved onto bad ground after spawning, ${snaps.length} snapped${snaps.length ? '\n' + snaps.join('\n') : ''}${out.length ? '\n' + out.join('\n') : ''}${errs.length ? '\nERRORS ' + errs.join('; ') : ''}`;
}

/** Cells a unit can reach from `from`: steps, then leap links (repeat), then one hop (NAV.hopLen, up to NAV.hop) from any reached cell. */
function reachable(N, nav, from) {
  const reach = N.floodReach(nav, from.x, from.z);
  const cx = (i) => nav.minX + ((i % nav.W) + 0.5) * nav.cell, cz = (i) => nav.minZ + (Math.floor(i / nav.W) + 0.5) * nav.cell;
  for (let again = true; again;) { // leap links: a reached source cell opens its landing, and everything walkable from there
    again = false;
    for (const [a, arr] of nav.links || []) {
      if (!reach[a]) continue;
      for (const l of arr) if (!reach[l.to]) { const r2 = N.floodReach(nav, cx(l.to), cz(l.to)); for (let i = 0; i < reach.length; i++) if (r2[i] && !reach[i]) reach[i] = 1; again = true; }
    }
  }
  const R = Math.ceil(N.NAV.hopLen / nav.cell), out = reach.slice();
  for (let j = 0; j < nav.D; j++) for (let i = 0; i < nav.W; i++) {
    const idx = j * nav.W + i; if (reach[idx] || nav.hgt[idx] < 0) continue;
    hop: for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= nav.W || nj >= nav.D) continue;
      const nb = nj * nav.W + ni;
      if (reach[nb] && Math.hypot(di, dj) * nav.cell <= N.NAV.hopLen && Math.abs(nav.hgt[nb] - nav.hgt[idx]) <= N.NAV.hop) { out[idx] = 1; break hop; }
    }
  }
  return out;
}
