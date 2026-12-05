// U39: a live trigger test for every boon, in a real Roguelike Horde. Run: sh tools/playcheck.sh boons
// Each case takes only that boon, sets off its trigger through the same hooks the game uses, and checks what happens to real
// enemies or the Guardian. Time is advanced by hand and enemy AI is not stepped, so the dummies stand still.
const map = JSON.parse(document.querySelector('script[type="importmap"]').textContent).imports;
const mod = (name) => import(new URL(map[`./js/${name}.js`] || `./js/${name}.js`, document.baseURI).href);

export async function boontest() {
  const [{ G }, S, g, B, BR, A, THREE] = await Promise.all([mod('state'), mod('save'), mod('game'), mod('boons'), mod('boon-run'), mod('boon-allies'), import('three')]);
  const errs = [], onErr = (e) => errs.push(e.message || String(e.reason));
  window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onErr);
  const cerr = console.error;
  console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 200)); cerr.apply(console, a); };
  const realRandom = Math.random;
  try {
    G.save = S.createSave('vanguard');
    g.startActivity('horde_rogue', 4242);
    const M = G.mission, P = G.player;
    for (let i = 0; i < 60 * 30 && !G.enemies.some((e) => e.alive && !e.isBoss && !e.def?.suicide); i++) { G.scene.updateMatrixWorld(); g.updateGame(1 / 60); }
    const sample = G.enemies.find((e) => e.alive && !e.isBoss && !e.def?.suicide);
    if (!sample) return 'BOONTEST ERROR no enemy spawned';
    const type = sample.typeId || sample.type, zone = M.zones[0];
    const home = zone.center.clone(); home.y = sample.pos.y;
    P.die = () => {};
    const sweep = () => { M.boonRun = null; for (const e of [...G.enemies]) if (e.alive) g.dealDamage(e, 1e12, { raw: true }); G.enemies.length = 0; };
    const base = {};
    const w0 = () => P.weapons.find((w) => w.item.slot === 'primary');
    const heavy = () => P.weapons.find((w) => w.item.slot === 'heavy');
    function fresh(...ids) {
      sweep();
      BR.endBoonRun(M);
      M.boonRun = null;
      P.applyStats();
      if (P.hpBase) { P.maxHealth = P.hpBase; }
      for (const w of P.weapons) { if (w.reserveBase) { w.maxReserve = w.reserveBase; w.reserve = w.reserveBase; } w.ammo = w.mag; w.reloading = false; }
      Object.assign(P, { health: P.maxHealth, shield: P.maxShield, over: 0, phoenixT: 0, superActive: null, sprinting: false, onGround: true, dead: false, yaw: 0, pitch: 0, gBank: 0 });
      P.pos.copy(home); P.vel.set(0, 0, 0); P.cur = w0().idx; P.air.boon = 0;
      Object.assign(base, { hp: P.maxHealth, shield: P.maxShield, cd: { ...P.cdMax }, reserve: reserves() });
      M.boonRun = B.newBoonRun(); M.boonState = { momentum: [], savesUsed: 0 };
      for (const id of ids) BR.takeOption(P, { kind: 'boon', id });
      G.time += 1;
    }
    const reserves = () => P.weapons.reduce((a, w) => a + (w.maxReserve === Infinity ? 0 : w.maxReserve), 0);
    /** A still target `dist` m straight ahead of the Guardian (or offset sideways by `side`). */
    function dummy(dist = 5, side = 0, o = {}) {
      const e = g.spawnUnit(zone, type, new THREE.Vector3(home.x + side, home.y, home.z - dist), { tier: o.tier || 'minor', noDrops: true });
      e.pos.set(home.x + side, home.y, home.z - dist);
      e.hp = e.maxHp = o.hp || 100000; e.shield = 0; e.remote = false;
      if (o.boss) e.isBoss = true;
      return e;
    }
    const pair = (o = {}) => [dummy(5, 0, o), dummy(5, 1.8)];
    const tick = (secs) => { for (let i = 0; i < Math.ceil(secs * 30); i++) { G.time += 1 / 30; BR.roundsTick(1 / 30); } };
    const mid = (e) => e.center(new THREE.Vector3());
    const hit = (e, crit = false, dmg = 100) => P.applyHit(w0(), e, dmg, crit, mid(e));
    const kill = (e, o = {}) => g.dealDamage(e, 1e12, { raw: true, source: 'weapon', weapon: w0(), pos: mid(e), ...o });
    const lost = (e) => e.maxHp - e.hp;
    const sure = (fn, v = 0) => { Math.random = () => v; try { return fn(); } finally { Math.random = realRandom; } };
    /** True when `after` seconds of boon time take more health from `e` than it had already lost. */
    const grows = (e, secs) => { const was = lost(e); tick(secs); return lost(e) > was; };

    const CASES = {
      marksman: () => BR.outgoing(P, dummy(), w0()) > 1.04,
      sharpshooter: () => { const e = dummy(); return BR.outgoing(P, e, w0(), true) > BR.outgoing(P, e, w0(), false); },
      quickhands: () => BR.reloadMult() < 1,
      vitality: () => P.maxHealth > base.hp,
      shieldwall: () => P.maxShield > base.shield,
      quickening: () => P.cdMax.grenade < base.cd.grenade && P.cdMax.melee < base.cd.melee && P.cdMax.class < base.cd.class,
      ammo_satchel: () => reserves() > base.reserve,
      sticky_charge: () => { const e = dummy(); sure(() => hit(e)); return grows(e, 1.6); },
      serrated_edge: () => { const e = dummy(); sure(() => hit(e)); return grows(e, 1.2); },
      tremor_round: () => { const [e, n] = pair(); sure(() => hit(e)); return lost(n) > 0; },
      hunters_mark: () => { const e = dummy(); const was = BR.outgoing(P, e, w0()); sure(() => hit(e)); return BR.outgoing(P, e, w0()) > was; },
      static_leap: () => { const [e, n] = pair(); sure(() => hit(e)); return lost(n) > 0; },
      leech_seed: () => { P.health = 10; P.shield = 0; hit(dummy()); return P.health > 10; },
      gas_leak: () => { const [e, n] = pair(); sure(() => kill(e)); return grows(n, 1.2); },
      ember_wisp: () => { const [e, n] = pair(); sure(() => kill(e)); return grows(n, 1.4); },
      light_mote: () => { const e = dummy(); sure(() => kill(e)); const m = M.boonState.fx.motes[0]; if (!m) return false; P.health = 10; P.pos.set(m.pos.x, m.pos.y - 0.8, m.pos.z); tick(0.2); return P.health > 10; },
      war_banner: () => { for (let i = 0; i < 25; i++) kill(dummy(8, i % 5)); const e = dummy(); tick(0.1); return M.boonState.fx.zones.some((z) => z.kind === 'banner') && BR.outgoing(P, e, w0()) > 1; },
      harvest: () => { P.cd.grenade = 9; sure(() => kill(dummy())); return P.cd.grenade === 0; },
      momentum: () => { const e = dummy(); kill(dummy(8)); return BR.outgoing(P, e, w0()) > 1; },
      evasive_weave: () => sure(() => BR.evade(P)) === true && sure(() => BR.evade(P), 0.99) === false,
      retort: () => { const e = dummy(); BR.onHurt(P); return grows(e, 0.6); },
      plating: () => BR.incoming(20) === 18,
      last_breath: () => { P.health = 5; P.shield = 0; tick(0.1); BR.onHurt(P); return P.shield === P.maxShield && P.phoenixT > G.time; },
      strider: () => BR.airJump(P) === true && BR.airJump(P) === false,
      slingshot: () => { P.sprinting = true; BR.onJump(P, 1, 0); return P.vel.x > 5; },
      comet_landing: () => { const e = dummy(3); P.onGround = false; P.vel.y = -16; tick(0.2); P.onGround = true; P.vel.y = 0; tick(0.2); return lost(e) > 0; },
      rooted_grove: () => { P.health = 10; tick(2.5); return P.health > 10; },
      tailwind: () => { tick(5); return BR.moveMult() > 1; },
      first_strike: () => { const e = dummy(); const full = BR.outgoing(P, e, w0()); e.hp = e.maxHp / 2; return full > BR.outgoing(P, e, w0()); },
      fresh_mag: () => { const [e, n] = pair(); const w = w0(); tick(0.1); w.reloading = true; tick(0.1); w.reloading = false; tick(0.1); sure(() => hit(e), 0.99); return lost(n) > 0; },
      firework_cache: () => { const e = dummy(); return grows(e, 1.5); },
      combat_reload: () => { const w = w0(); w.ammo = 0; if (w.reserve !== Infinity) w.reserve = w.maxReserve; BR.onCast(P, 'class'); return w.ammo > 0; },
      rally_flare: () => { P.health = 10; P.cd.grenade = 9; BR.onCast(P, 'super'); return P.health === P.maxHealth && P.cd.grenade < 9; },
      scrounger: () => { P.health = 10; P.shield = 0; BR.onPickup(P); return P.health > 10; },
      crown_detonation: () => { const [e, n] = pair(); kill(e, { crit: true }); return lost(n) > 0; },
      arc_conductor: () => { const [e, n] = pair(); sure(() => hit(e, true), 0.99); return lost(n) > 0; },
      multishot: () => BR.shots(1, 'primary').total === 2 && BR.shots(1, 'heavy').total === 1,
      cryo_rounds: () => { const e = dummy(); hit(e); return e.status.has('slow') || e.status.has('frozen'); },
      burning_rounds: () => { const e = dummy(); hit(e); return grows(e, 1.2); },
      toxic_rounds: () => { const e = dummy(); hit(e); return grows(e, 1.2); },
      static_rounds: () => { const e = dummy(); hit(e); return e.status.has('jolt'); },
      threadneedle_rounds: () => { const e = dummy(); hit(e, true); return e.status.has('unravel'); },
      blast_rounds: () => { const [e, n] = pair(); for (let i = 0; i < 6; i++) hit(e); return lost(n) > 0; },
      seeker_pod: () => { const e = dummy(8); sure(() => hit(e)); return grows(e, 1.5); },
      deadeye_volley: () => { const e = dummy(); hit(e, true); const one = lost(e); hit(e, true); const two = lost(e); hit(e, true); return lost(e) - two > (two - one) * 1.5; },
      death_from_above: () => { const [e, n] = pair(); P.onGround = false; hit(e); return lost(n) > 0; },
      giants_fall: () => { const e = dummy(5, 0, { boss: true }); hit(e, false, 1); return lost(e) >= e.maxHp * 0.019; },
      sentry_frame: () => { const e = dummy(); tick(2.5); return !!M.boonState.allies.sentry && lost(e) > 0; },
      ghost_swarm: () => { const e = dummy(); tick(2.5); return M.boonState.allies.drones.length === 2 && lost(e) > 0; },
      orbit_blades: () => { const e = dummy(2.6); tick(2); return M.boonState.allies.blades.length === 2 && lost(e) > 0; },
      frost_nova: () => { const [e, n] = pair(); sure(() => kill(e)); const ok = lost(n) > 0 && (n.status.has('slow') || n.status.has('frozen')); if (!ok) errs.push(`frost diag lost ${lost(n)} alive ${n.alive} type ${type} slow ${n.status.has('slow')} frozen ${n.status.has('frozen')} stacks ${JSON.stringify(n.slowStacks ?? n.chill)}`); return ok; },
      contagion: () => { BR.takeOption(P, { kind: 'boon', id: 'burning_rounds' }); const [e, n] = pair(); hit(e); kill(e); return grows(n, 1.2); },
      apex_predator: () => { const e = dummy(); const was = BR.outgoing(P, e, w0()); kill(dummy(8, 0, { tier: 'major' })); return BR.outgoing(P, e, w0()) > was && BR.reloadMult() < 1; },
      heavy_ordnance: () => { const e = dummy(); const near = [-2, 2, -3.5, 3.5].map((x) => dummy(5, x)); kill(e, { weapon: heavy() }); tick(1.5); return near.some((n) => lost(n) > 0); },
      seismic_knuckles: () => { const [e, n] = pair(); kill(e, { source: 'melee', weapon: null }); return lost(n) > 0; },
      auto_loader: () => { const w = w0(); w.ammo = 0; if (w.reserve !== Infinity) w.reserve = w.maxReserve; sure(() => kill(dummy())); return w.ammo === w.mag; },
      ashes_to_embers: () => { P.cd.grenade = 9; sure(() => kill(dummy(), { source: 'ability', weapon: null }), 0.99); return P.cd.grenade < 9 - 2.4; },
      aftershock: () => { const e = dummy(); BR.onCast(P, 'grenade'); return grows(e, 0.6); },
      bandolier: () => { P.cd.grenade = P.cdMax.grenade; BR.onPickup(P); return P.cd.grenade < P.cdMax.grenade * 0.8; },
      wake_of_fire: () => { const e = dummy(0.2, 3); P.sprinting = true; for (let i = 0; i <= 6; i++) { P.pos.set(home.x + i, home.y, home.z); tick(0.1); } return lost(e) > 0; },
      battering_ram: () => { const e = dummy(1.4); P.sprinting = true; tick(0.1); return lost(e) > 0; },
      aegis_burst: () => { const e = dummy(4); P.shield = 40; tick(0.1); P.shield = 0; BR.onHurt(P); return lost(e) > 0; },
      overflow: () => { P.heal(30); return P.over > 0; },
      beacon: () => BR.beaconDrops() === 1,
      phoenix_rite: () => BR.phoenixSave(P) === true && BR.phoenixSave(P) === false,
      heart_of_the_storm: () => { const [e, n] = pair({ hp: 1000 }); kill(e); return lost(n) > 0; },
      dying_star: () => { const e = dummy(); return grows(e, 9); },
      stormcallers_crown: () => { const e = dummy(); return grows(e, 4); },
      meteor_rain: () => { const e = dummy(); tick(15); return lost(e) > 0; },
      reapers_verdict: () => { const e = dummy(); e.hp = e.maxHp * 0.1; hit(e, false, 1); return !e.alive; },
      hydras_maw: () => { const [e, n] = pair(); sure(() => hit(e), 0.99); return BR.shots(1, 'primary').total === 3 && lost(n) > 0; },
      pantheon: () => { const e = dummy(); hit(e); return e.status.has('jolt') && grows(e, 1.2); },
      echo_of_oryx: () => { const e = dummy(7); tick(0.05); kill(dummy(5, 0, { tier: 'major' })); tick(4); return M.boonState.allies.shades.length === 1 && lost(e) > 0; },
      singularity: () => { const e = dummy(); const n = dummy(5, 3); sure(() => kill(e)); tick(0.5); const pulled = n.knock.x < 0; tick(1.2); return pulled && lost(n) > 0; },
      mirror_guardian: () => { const e = dummy(); g.dealDamage(e, 50, { source: 'ability', pos: mid(e) }); return grows(e, 0.6); },
      eternity_engine: () => { P.superActive = { type: 'test', t: 2, max: 10 }; kill(dummy(), { source: 'super', weapon: null }); const ok = P.superActive.t > 2; P.superActive = null; return ok; },
      aegis_of_ages: () => { if (sure(() => BR.evade(P)) !== false) return false; tick(16); return BR.evade(P) === true && BR.evade(P) === false; },
      fortune_of_the_nine: () => { BR.takeOption(P, { kind: 'boon', id: 'harvest' }); P.cd.grenade = 9; sure(() => kill(dummy()), 0.1); return P.cd.grenade === 0; },
      close_quarters: () => BR.outgoing(P, dummy(5), w0()) > BR.outgoing(P, dummy(18), w0()),
      long_watch: () => BR.outgoing(P, dummy(30), w0()) > BR.outgoing(P, dummy(18), w0()),
      trigger_discipline: () => BR.fireMult() > 1,
      fleetfoot: () => BR.moveMult() > 1.07,
      executioner: () => { const e = dummy(18); const full = BR.outgoing(P, e, w0()); e.hp = e.maxHp * 0.2; return BR.outgoing(P, e, w0()) > full; },
      regrowth: () => { P.health = 10; tick(1); return P.health > 10; },
      thick_hide: () => BR.incoming(100) < 95,
      second_wind: () => { P.shield = 0; kill(dummy()); return P.shield > 0; },
      jagged_sights: () => { const e = dummy(); sure(() => hit(e, true)); return grows(e, 1.2); },
      recycler: () => { const w = w0(); w.ammo = 1; sure(() => hit(dummy())); return w.ammo === 2; },
      siphon_scope: () => { P.health = 10; P.shield = 0; hit(dummy(), true); return P.health > 10; },
      predators_focus: () => { kill(dummy(), { crit: true }); return BR.fireMult() > 1 && BR.reloadMult() < 1; },
      kinetic_band: () => { const [e, n] = pair(); hit(e); return lost(n) > 0; },
      death_sentence: () => { const e = dummy(18); const was = BR.outgoing(P, e, w0()); e.status.apply('slow', { t: 5 }); e.status.apply('jolt', { t: 5 }); return BR.outgoing(P, e, w0()) > was; },
      killing_spree: () => { const e = dummy(18); const was = BR.outgoing(P, e, w0()); for (let i = 0; i < 3; i++) kill(dummy(8, i)); return BR.outgoing(P, e, w0()) > was && BR.moveMult() > 1; },
      vanishing_act: () => { P.health = 5; BR.onHurt(P); return P.status.has('invisible'); },
      spite_turret: () => { const e = dummy(); BR.onHurt(P); tick(2); return !!M.boonState.allies.spite && lost(e) > 0; },
      arc_mines: () => { const [e, n] = pair(); sure(() => kill(e)); return grows(n, 1.2); },
      cataclysm_rounds: () => { const [e, n] = pair(); sure(() => hit(e), 0.99); return lost(n) > 0; },
      knife_storm: () => { const [e, n] = pair(); kill(e); return grows(n, 1.5); },
      warminds_arsenal: () => { BR.takeOption(P, { kind: 'boon', id: 'orbit_blades' }); const e = dummy(2.6); tick(0.2); return lost(e) >= e.maxHp * 0.27; },
      frozen_moment: () => { const e = dummy(); tick(21); return e.status.has('slow') || e.status.has('frozen'); },
      worm_pact: () => { P.health = P.maxHealth; tick(6); const fed = P.health < P.maxHealth; const was = P.health; kill(dummy()); return fed && P.health > was; },
      ritual_pact: () => { const e = dummy(18); const a = dummy(18, 2); g.dealDamage(a, 100, { source: 'ability', pos: mid(a) }); return BR.outgoing(P, e, w0()) < 0.7 && lost(a) > 150; },
      glass_pact: () => P.maxHealth === Math.round(base.hp * 0.5) && P.maxShield <= Math.ceil(base.shield * 0.5) && Math.abs(BR.outgoing(P, dummy(), w0()) - 2) < 1e-6,
      gamblers_pact: () => { tick(0.2); const k = ['grenade', 'melee', 'class'].filter((x) => P.cd[x] === P.cdMax[x]); return k.length === 1 && P.cdMax.grenade <= base.cd.grenade * 0.51; },
    };

    const failed = [], missing = B.BOONS.filter((b) => !CASES[b.id]).map((b) => b.id);
    let passed = 0;
    for (const b of B.BOONS) {
      const test = CASES[b.id];
      if (!test) continue;
      try { fresh(b.id); if (test()) passed++; else failed.push(b.id); } catch (e) { failed.push(`${b.id} (${e.message} @ ${String(e.stack).split('\n')[1]?.trim()})`); }
    }
    // the fireteam picture: a snapshot of every kind of ally and zone builds copies for a teammate, and clears them again
    fresh('sentry_frame', 'ghost_swarm', 'orbit_blades', 'echo_of_oryx', 'wake_of_fire');
    dummy(7); kill(dummy(5, 0, { tier: 'major' })); P.sprinting = true; for (let i = 0; i <= 4; i++) { P.pos.set(home.x + i * 2, home.y, home.z); tick(0.1); }
    const snap = A.snapshot([...(M.boonState.relic?.wake || [])]);
    A.showRemoteAllies({ ...snap, id: 'peer' });
    const copy = A.remoteCopies().get('peer');
    const seen = copy ? `${copy.units.length} units, ${copy.drones.length} drones, ${copy.blades.length} blades, ${copy.zones.length} zones` : 'nothing';
    const mirrorOk = !!copy && copy.units.length === 2 && copy.drones.length === 2 && copy.blades.length === 2 && copy.zones.length > 0;
    A.showRemoteAllies({ id: 'peer', z: [], u: [], o: [0, 0] });
    if (!mirrorOk || A.remoteCopies().size) failed.push(`fireteam snapshot (${seen})`);
    sweep(); BR.endBoonRun(M);
    // H52: a landed grenade's floating icon must not break the dropship roof check, which rays the whole scene
    try {
      const [E, DS] = await Promise.all([mod('enemies'), mod('dropships')]);
      E.spawnEnemyGrenade(home.clone().setY(home.y + 0.5), new THREE.Vector3(0, -4, 0), 1, 0xff5533);
      for (let i = 0; i < 20; i++) { G.scene.updateMatrixWorld(); g.updateGame(1 / 60); }
      let icons = 0; G.scene.traverse((o) => { if (o.isSprite && o.material?.sizeAttenuation === false) icons++; });
      DS.arrivalSite(home.x, home.z);
      if (!icons) failed.push('grenade icon check (no icon appeared)');
    } catch (e) { failed.push(`grenade icon check (${e.message})`); }
    const bad = failed.length || missing.length || errs.length;
    return `U39 boon triggers: ${bad ? 'PROBLEM' : 'ok'}, ${passed} of ${B.BOONS.length} boons passed; teammate copies: ${seen}${failed.length ? `\n  FAILED ${failed.join('; ')}` : ''}${missing.length ? `\n  NO CASE ${missing.join(', ')}` : ''}${errs.length ? `\n  ERRORS ${[...new Set(errs)].slice(0, 8).join('; ')}` : '\n  no errors'}`;
  } catch (e) {
    return `RUN ERROR ${e.message} | ${String(e.stack).split('\n').slice(1, 3).join(' | ')}${errs.length ? `\n  ERRORS ${errs.join('; ')}` : ''}`;
  } finally {
    Math.random = realRandom;
    window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onErr); console.error = cerr;
  }
}
