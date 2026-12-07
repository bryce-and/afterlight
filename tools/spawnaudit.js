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
          { // H53: judge where the unit ARRIVED (drops relocate units after spawnUnit): its whole body, against colliders and visible meshes
            const q = e.pos, r = e.radius * 0.85, h = fly ? 0 : 1;
            if (h && [0.7, 1.3].some((dy) => Array.from({ length: 8 }, (_, k) => k * Math.PI / 4).some((a) => Ph.pointInColliders(new THREE.Vector3(q.x + Math.sin(a) * r, q.y + dy, q.z + Math.cos(a) * r), 0.05)))) fails.push('BODY');
            if (h) { const m = meshHit(THREE, G, e, r); if (m) fails.push('MESH[' + m + ']'); }
            const z0 = e.spawnAt; if (z0 && Math.hypot(q.x - z0[0], q.z - z0[2]) > 1) { const path = N.findPath(open, z0[0], z0[2], q.x, q.z); if (!path || path.partial) fails.push('CUTOFF'); }
          }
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

/** H53: the first visible level mesh a unit's body overlaps (rays out from its axis), or that it stands inside (a back face straight ahead). */
const _rc = { ray: null };
function meshHit(THREE, G, self, r) {
  const rc = _rc.ray ||= new THREE.Raycaster();
  if (!_rc.list || _rc.level !== G.level) {
    _rc.level = G.level; _rc.list = [];
    const bodies = new Set(G.enemies.map((e) => e.model?.group));
    const walk = (o) => { if (!o.visible || bodies.has(o) || o.userData?.enemy) return; if (o.isMesh && !o.isSkinnedMesh && o.material && !o.material.transparent && o.material.visible !== false && !o.userData?.noAudit) _rc.list.push(o); o.children.forEach(walk); };
    walk(G.scene);
  }
  const own = new Set(); for (const e of G.enemies) e.model?.group.traverse((o) => own.add(o));
  const sides = new Map();
  for (const m of _rc.list) for (const mt of [].concat(m.material)) { if (!sides.has(mt)) sides.set(mt, mt.side); mt.side = THREE.DoubleSide; }
  let found = null;
  try {
    for (const dy of [0.7, 1.3]) for (let k = 0; k < 8 && !found; k++) {
      const a = k * Math.PI / 4, o = new THREE.Vector3(self.pos.x, self.pos.y + dy, self.pos.z), d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      rc.set(o, d); rc.near = 0; rc.far = 30;
      const hit = rc.intersectObjects(_rc.list.filter((m) => !own.has(m)), false)[0];
      if (!hit) continue;
      const back = hit.face && hit.face.normal.clone().transformDirection(hit.object.matrixWorld).dot(d) > 0;
      if (Math.max(...new THREE.Box3().setFromObject(hit.object).getSize(new THREE.Vector3()).toArray()) < 0.3) continue;
      if (hit.distance < r || (back && hit.distance < 4)) found = `${hit.object.name || hit.object.geometry.type} ${back ? 'inside' : 'clip'} ${hit.distance.toFixed(1)} ${meshInfo(THREE, hit)}`;
    }
  } finally { for (const [mt, s] of sides) mt.side = s; }
  return found;
}

function meshInfo(THREE, hit) {
  const bx = new THREE.Box3();
  if (hit.object.isInstancedMesh) { const m = new THREE.Matrix4(); hit.object.getMatrixAt(hit.instanceId, m); hit.object.geometry.computeBoundingBox(); bx.copy(hit.object.geometry.boundingBox).applyMatrix4(m).applyMatrix4(hit.object.matrixWorld); }
  else bx.setFromObject(hit.object);
  const s = bx.getSize(new THREE.Vector3()), c = bx.getCenter(new THREE.Vector3());
  return `size ${s.x.toFixed(1)}x${s.y.toFixed(1)}x${s.z.toFixed(1)} at ${c.x.toFixed(1)},${c.y.toFixed(1)},${c.z.toFixed(1)} #${hit.object.material.color?.getHexString?.()}`;
}
