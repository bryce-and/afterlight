// Dev-only performance bench (H22). In the browser console on the running game:
//   const { bench } = await import('/tools/perfbench.js');  await bench()
// Starts mission (li, mi), spawns `n` enemies at fixed spots in front of the player, steps the game and
// renders `frames` frames synchronously, and reports CPU time per frame (update and render submit) plus
// draw calls and triangles. Compare runs on the same machine only; absolute numbers depend on the GPU.
const map = JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports;
const mod = (name) => import(new URL(map[`./js/${name}.js`], document.baseURI).href);

const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };

export async function bench({ li = 0, mi = 0, n = 24, frames = 240, types = ['grunt', 'rusher', 'captain', 'heavy'] } = {}) {
  const [{ G }, S, g] = await Promise.all([mod('state'), mod('save'), mod('game')]);
  G.save = S.createSave('vanguard');
  g.startMission(li, mi);
  const M = G.mission, P = G.player, z = M.zones[0];
  P.pos.copy(z.center); P.yaw = 0; P.pitch = 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n - 0.5) * 1.6, d = 9 + (i % 4) * 3;
    const pos = P.pos.clone(); pos.x += Math.sin(a) * d; pos.z -= Math.cos(a) * d;
    g.spawnUnit(z, types[i % types.length], pos, { tier: 'minor' });
  }
  const R = G.renderer, upd = [], ren = [];
  let calls = 0, tris = 0;
  for (let f = 0; f < frames + 60; f++) {
    P.health = P.maxHealth; P.dead = false;
    const t0 = performance.now();
    g.updateGame(1 / 60);
    const t1 = performance.now();
    R.render(G.scene, G.camera);
    const t2 = performance.now();
    if (f >= 60) { upd.push(t1 - t0); ren.push(t2 - t1); calls = R.info.render.calls; tris = R.info.render.triangles; }
  }
  const alive = G.enemies.filter((e) => e.alive).length;
  return { enemies: alive, calls, tris, updMed: pct(upd, 0.5), updP95: pct(upd, 0.95), renMed: pct(ren, 0.5), renP95: pct(ren, 0.95) };
}

// U35 memory mode: renderer.info.memory (GPU geometries and textures) before and after N repeats of an action.
// A site that frees what it makes returns to its baseline; a leak grows by about the same amount every repeat.
//   const { memBench } = await import('/tools/perfbench.js');  await memBench('zones')      // or 'crystal', 'chalice', or your own async () => {}
// The Inspect screen uses its own renderer, so renderer.info cannot see it (its fix is covered by the disposeObject unit test).
export async function memBench(action = 'zones', { repeats = 20, li = 0, mi = 0 } = {}) {
  const [{ G }, S, g, AB, DK, DM, THREE] = await Promise.all([mod('state'), mod('save'), mod('game'), mod('abilities'), mod('darkness'), mod('dungeon-mech'), import('three')]);
  G.save = S.createSave('vanguard');
  g.startMission(li, mi);
  for (let i = 0; i < 100 && !G.player; i++) await new Promise((r) => setTimeout(r, 50)); // the mission may still be loading
  const P = G.player, R = G.renderer, at = P.pos.clone().add(new THREE.Vector3(0, 0, -6));
  const step = (n) => { for (let i = 0; i < n; i++) { G.scene.updateMatrixWorld(); g.updateGame(1 / 60); if (i % 10 === 0) R.render(G.scene, G.camera); } R.render(G.scene, G.camera); }; // render along the way so what the action makes reaches the GPU
  const ACTIONS = {
    zones: async () => { AB.abilityFx('pulse', { p: at, el: 'solar', n: 2 }, false); step(150); }, // a grenade zone: made, then expires
    crystal: async () => { DK.raiseCrystal(at, 1); step(20); DK.resetDark(); step(5); },
    chalice: async () => { const B = { chalices: [] }; DM.addChalice(B, 'bench', at); step(5); DM.removeChalice(B, 'bench'); step(5); },
  };
  const fn = typeof action === 'function' ? action : ACTIONS[action];
  if (!fn) throw new Error(`Unknown action ${action}; try ${Object.keys(ACTIONS).join(', ')}`);
  const mem = () => ({ geometries: R.info.memory.geometries, textures: R.info.memory.textures });
  await fn(); await fn(); step(5); // warm up: shared geometries and materials upload once
  const before = mem();
  for (let i = 0; i < repeats; i++) await fn();
  step(5);
  const after = mem();
  const grew = after.geometries - before.geometries + (after.textures - before.textures);
  return { action: typeof action === 'string' ? action : 'custom', repeats, before, after, leaked: grew > 0, perRepeat: +(grew / repeats).toFixed(2) };
}
