// Dev-only (H46): lists, for every mission zone, whether a drop there counts as open sky (ships) or indoors (vent, crack, plain spawn).
//   const { audit } = await import('/tools/arrivalaudit.js');  await audit('earth')   // or tools/arrivalaudit.html?loc=earth
const map = JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports;
const mod = (name) => import(new URL(map[`./js/${name}.js`], document.baseURI).href);
export async function audit(loc, { ring = 12 } = {}) {
  const [{ G }, S, g, PG, D, DS] = await Promise.all([mod('state'), mod('save'), mod('game'), mod('progression'), mod('data'), mod('dropships')]);
  G.save = S.createSave('vanguard'); G.save.progression.xp = PG.xpForLevel(30);
  const li = D.LOCATIONS.findIndex((l) => l.id === loc);
  if (li < 0) return 'NO SUCH LOCATION ' + loc;
  const lines = [];
  for (let mi = 0; mi < D.LOCATIONS[li].missions.length; mi++) {
    try { g.startMission(li, mi, 'base'); } catch (e) { lines.push(`${loc} ${mi}: START ERROR ${e.message}`); continue; }
    G.scene.updateMatrixWorld();
    const M = G.mission;
    for (let zi = 0; zi < M.zones.length; zi++) {
      const z = M.zones[zi], c = z.center, facs = [...new Set(z.waves.flat().map((s) => s.faction || M.loc.faction))].join('/');
      const pts = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4) * ring, Math.cos(i * Math.PI / 4) * ring])];
      const r = pts.map(([ox, oz]) => DS.arrivalSite(c.x + ox, c.z + oz));
      const open = r.filter((x) => x.open).length, roofs = r.map((x) => (x.roof === Infinity ? 'sky' : Math.round(x.roof))).join(',');
      lines.push(`${loc} m${mi} z${zi} ${(z.name || '').slice(0, 30)} [${facs}] open ${open}/9 (centre ${r[0].open ? 'OPEN' : 'ROOF'}) roofs ${roofs} ring ${r.map((x) => x.ring).join('')}`);
    }
  }
  return lines.join('\n');
}
