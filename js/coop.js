import * as THREE from 'three';
import { showRemoteAllies } from './boon-allies.js';
import { G } from './state.js';
import { net, send, broadcast, sendTo } from './net.js';
import { buildCharacter, ghost } from './characters.js';
import { decodeAppearance } from './style.js';
import { UNITS, FACTIONS } from './factions.js';
import { Enemy, fireEnemyShot, spawnEnemyGrenade } from './enemies.js';
import { TIERS } from './tiers.js';
import { showRemoteShip } from './dropships.js';
import { withinNotice } from './ai.js';
import { wrapAngle } from './util.js';
import { tracer, explosionFx, sparks, firePool } from './effects.js';
import { replayFx } from './abilities.js';
import { classKit, ARCHETYPES } from './data.js';
import { openZoneDoors, objSnapshot, syncObjMarkers, startMission, startBlitzStep, claimPendingCache, startActivity, spawnBoonOrb, newSeed, moveArena, placeActChest, missionFailed, abandonMission, damagePlayer, dealDamage, spawnPlayerProjectile, rollDrops, spawnChest, getEnemyByNetId, gainXp, reviveForCompletion } from './game.js';
import { XP } from './progression.js';
import { barrierStops } from './combat.js';
import { playerPower, playerLevel } from './save.js';
import { selectedTier, tierOf } from './campaign.js';
import { newRun, runAt, blitzUnlocked } from './blitz.js';
import { sfx } from './audio.js';
import { stinger } from './music.js';
import { buildSparrowModel } from './sparrow.js';
import { startPatrol, patrolSnapshot, applyPatrolSnapshot, receivePatrolReward } from './patrol.js';
import { startTower } from './tower.js';
import { blightBombFx } from './mechanics.js';
import { BLIGHT } from './exotic-rules.js';
import { startDungeon, dungeonWipe } from './dungeon.js';
import { dungeonList, dungeonUnlocked } from './dungeon-rules.js';
import { startExotic, exoticWipe, onSnapshot, onRemoteShot, onChest, onReset, onWipe, failOutOfTime } from './exotic-missions.js';
import { startCrucible } from './crucible.js';
import { crNetTick, crMemberLeft } from './crucible-net.js';
import { buildRoster } from './pvp.js';
import * as ui from './ui.js';
import { keyName } from './keybinds.js';
import { coopFlag } from './prismatic-rules.js';

// Glue between the network layer and the game.
//  - Host: runs enemies + mission; sends snapshots (15/s), enemy shots, kills.
//  - Members: mirror enemies as "remote" proxies, send their state + hits.
//  - Everyone rolls their own loot from kill events (client-side loot).

const TYPES = ['grunt', 'rusher', 'captain', 'heavy', 'boss', 'suicide', ...Object.keys(UNITS)]; // U14: unit ids are appended so earlier indices never change
const DEBUFF_BITS = ['weaken', 'slow', 'suppress', 'burn', 'poison', 'jolt', 'blind', 'judged', 'corrosive', 'frozen', 'suspend', 'unravel', 'sever']; // snapshot bit order (U22: Darkness appended)
/** Host: an enemy's debuffs as a bitmask. */
const debuffBits = (en) => DEBUFF_BITS.reduce((b, k, i) => (en.status.has(k) ? b | (1 << i) : b), 0);
const r2 = (v) => Math.round(v * 100) / 100;

export const remotes = new Map(); // id -> remote player record
const netEnemies = new Map(); // member side: enemy netId -> proxy
const lastHits = new Map(); // member side: enemy netId -> opts of my last hit
let nextId = 1, sendT = 0, snapT = 0, rosterT = 0, snapClock = 0;
const FAR2 = 60 * 60; // H22: enemies beyond 60 m of every player are sent less often
const sqXZ = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z);

export function profile() {
  const s = G.save;
  if (!s.settings.name) { s.settings.name = `Guardian${Math.floor(1000 + Math.random() * 9000)}`; }
  return { name: s.settings.name, cls: s.classId, power: playerPower(s), level: playerLevel(s), dun: dungeonList().filter((d) => dungeonUnlocked(s, d)).map((d) => d.id), bz: blitzUnlocked(s) }; // bz: U28 Mission Blitz is open on this account; level: U21 exotic missions gate every member; dun: U23 dungeons this Guardian has unlocked
}

/** Everyone enemies can target: the local player plus teammates in this mission. */
export function allPlayers() {
  const list = [G.player];
  for (const r of remotes.values()) if (r.inMission) list.push(r);
  return list;
}

export function pickTarget(e) {
  let best = null, bd = Infinity;
  const R = G.mission?.notice; // U17g: patrol zones set a notice range; nobody further away is seen
  for (const p of allPlayers()) {
    if (!p || p.dead || p.stasis) continue; // U30: a Guardian choosing a boon cannot be targeted
    const d = (p.pos.x - e.pos.x) ** 2 + (p.pos.z - e.pos.z) ** 2;
    const provoked = G.time < (e.provokedT ?? 0) && e.provokedBy === (p === G.player ? 'local' : p.id); // U17g: whoever hurt it is seen from any range
    if (!provoked && !withinNotice(d, R)) continue;
    if ((p.status?.has('invisible') || p.inv) && d > 9) continue; // Vanishing Step
    if (d < bd) { bd = d; best = p; }
  }
  return best || null;
}

// ---------------------------------------------------------------------------
// Mission lifecycle
// ---------------------------------------------------------------------------
export function onMissionStart() {
  for (const r of remotes.values()) { removeAvatar(r); r.inMission = false; }
  netEnemies.clear();
  lastHits.clear();
  nextId = 1; sendT = 0; snapT = 0;
}

export function launchFireteam(li, mi) {
  const tier = selectedTier(G.save); // U20a: the fireteam plays the leader's campaign pick
  if (net.isHost) broadcast({ t: 'cut', op: 'setting', v: !!G.save.settings.skipCutscenes }); // U33: the leader's Skip cutscenes setting rules the fireteam
  if (net.isHost) broadcast({ t: 'start', li, mi, lp: playerPower(G.save), tier }); // U19: members play at no less than the leader's Light
  startMission(li, mi, tier);
}

/**
 * Host: start a Mission Blitz run (U28, no run: a new seeded one) or move the fireteam to the run's next mission. The host picks the seed and
 * the mission list; members rebuild the same run from the seed and step in the 'start' message. Solo plays the same path.
 */
export function launchBlitz(run = newRun(newSeed())) {
  if (net.isHost) broadcast({ t: 'start', bz: { s: run.seed, n: run.step }, lp: playerPower(G.save) });
  startBlitzStep(run);
}

/** Host: launch an exotic mission (U21) for the whole fireteam. Members start it from the 'start' message. */
export function launchExotic(id) {
  if (net.isHost) broadcast({ t: 'start', exo: id, lp: playerPower(G.save) });
  return startExotic(id);
}

/** Host: launch a dungeon (U23) for the whole fireteam. Members start it from the 'start' message. */
export function launchDungeon(id) {
  if (net.isHost) broadcast({ t: 'start', dun: id, lp: playerPower(G.save) });
  return startDungeon(id);
}

/** Host: launch the patrol zone of destination li for the whole fireteam. */
/**
 * Host: start a Crucible match (U25). The host builds the roster (humans by team, AI Guardians fill the rest) and sends it; every member
 * starts the same match from it. Solo plays the same path.
 */
export function launchCrucible(modeId) {
  const roster = buildRoster(net.active ? net.members : [{ id: 'me', name: G.save.settings.name || 'You', cls: G.save.classId, team: 'blue' }], modeId);
  if (net.isHost) broadcast({ t: 'start', cr: { mode: modeId, roster }, lp: playerPower(G.save) });
  startCrucible(modeId, { roster });
}

export function launchPatrol(li) {
  if (net.isHost) broadcast({ t: 'start', li, mi: -1, lp: playerPower(G.save) });
  startPatrol(li);
}

/** H25: host takes the whole fireteam to the Tower (a social space: everyone sees each other, kiosks stay personal). */
export function launchTower() {
  if (net.isHost) broadcast({ t: 'start', tower: 1, lp: playerPower(G.save) });
  startTower();
}

/** Host: a patrol reward (engrams and XP) is rolled by every member on their own machine. */
export function announcePatrolReward(pos, n, xp) { if (net.isHost) broadcast({ t: 'ptr', x: r2(pos.x), y: r2(pos.y), z: r2(pos.z), n, xp }); }

/** Host: launch an activity (Horde / Endless) for the whole fireteam on a shared arena seed. */
export function launchActivity(actId) {
  const seed = newSeed();
  if (net.isHost) broadcast({ t: 'start', act: actId, seed, lp: playerPower(G.save) });
  startActivity(actId, seed);
}

/** The level was rebuilt (activity arena move): avatars and enemy proxies belong to the old scene. */
export function onLevelSwap() {
  for (const r of remotes.values()) removeAvatar(r);
  netEnemies.clear();
  lastHits.clear();
}
export function announceArena(i) { if (net.isHost) broadcast({ t: 'arena', i }); }
// U30 boon drops: orbs are personal and local (the host's kill message carries the orb id); a pick is reported so the host can tally it.
export function sendBoonPick(id, choice) {
  if (!net.active) return;
  if (net.isHost) tallyBoonPick(net.myId, id, choice); else send({ t: 'bnok', id, ch: choice });
}
function tallyBoonPick(who, id, choice) {
  const M = G.mission;
  if (!M) return;
  M.boonTally ||= {};
  (M.boonTally[who] ||= []).push({ id, ch: choice });
}
/** Host: a Horde wave was cleared, so every downed fireteam member comes back inside the boss room. */
export function reviveAllDown() {
  if (!net.isHost) return;
  if (G.player.dead) revivePlayer(net.myId, false);
  for (const r of remotes.values()) if (r.inMission && r.dead) revivePlayer(r.id, false);
}
export function announceActChest(pos, n, final) { if (net.isHost) broadcast({ t: 'ach', x: r2(pos.x), z: r2(pos.z), n, f: final ? 1 : 0 }); }

// ---------------------------------------------------------------------------
// Downed players and pooled lives (host keeps the count)
// ---------------------------------------------------------------------------
export const DOWN_TIME = 10; // seconds a teammate has to revive you before a life is spent
const REVIVE_TIME = 1.5;

/** Downed too long: ask the host to spend a pooled life on me. */
export function requestLife() {
  if (net.isHost) hostUseLife(net.myId);
  else send({ t: 'life' });
}
function hostUseLife(id) {
  const M = G.mission;
  if (M.lives <= 0) return; // no lives left: only a teammate can bring them back
  M.lives--;
  broadcast({ t: 'lv', n: M.lives });
  // H18: the last life does not bring you back (as solo revives since H17): you stay down for a teammate, and a full wipe ends the run
  if (M.lives <= 0 && !M.patrol) { ui.feed('The last life is spent  ·  only a teammate can revive you now', '#ff8a6b'); return; }
  ui.feed(`A life was used  ·  ${M.lives} left`, '#ffb36b');
  revivePlayer(id, false);
}
function revivePlayer(id, inPlace) {
  if (id === net.myId) { if (G.player.dead) G.player.respawn(inPlace); }
  else sendTo(id, { t: 'revive', ip: inPlace ? 1 : 0 });
}

/** Per frame (fireteam only): hold E next to a downed teammate to revive them; host checks for a wipe. */
function updateRevives(dt) {
  const P = G.player, M = G.mission;
  // a wipe with no lives left ends the activity, unless it is already complete (boss cache, final cache)
  if (M.dungeon) { // U23: as exotic missions: no lives; everyone down resets the encounter (dungeon.js)
    if (net.isHost && G.state === 'playing') dungeonWipe(allPlayers().map((p) => !!p.dead));
    reviveNearby(dt);
    return;
  }
  if (M.exotic) { // U21: no lives and no wipe failure: everyone down resets the segment (exotic-missions.js); revives below work as usual
    if (net.isHost && G.state === 'playing') exoticWipe(allPlayers().map((p) => !!p.dead));
    reviveNearby(dt);
    return;
  }
  const complete = ['loot', 'done', 'final'].includes(M.phase) || !!M.patrol || !!M.tower; // a patrol never ends in a wipe: lives are pooled without end and you wake at the landing; H45: nor does the Tower (its lives field is now really 0)
  // U20a: Ultimate is lethal: any death in the fireteam ends the run
  if (net.isHost && G.state === 'playing' && !complete && ((M.lethal ?? tierOf(M.tier).lethal) ? allPlayers().some((p) => p.dead) : M.lives <= 0 && allPlayers().every((p) => p.dead))) {
    broadcast({ t: 'wipe' });
    missionFailed();
    return;
  }
  reviveNearby(dt);
}

function reviveNearby(dt) {
  const P = G.player;
  let target = null, bd = 2.6;
  if (!P.dead) for (const r of remotes.values()) {
    if (!r.inMission || !r.dead || r.state?.rg) continue; // U17f: nobody revives a Guardian who fell
    const d = Math.hypot(r.pos.x - P.pos.x, r.pos.z - P.pos.z);
    if (d < bd) { bd = d; target = r; }
  }
  if (!target) {
    if (P.reviveTarget) { P.reviveTarget = null; P.reviveT = 0; ui.prompt(null); }
    return;
  }
  P.reviveTarget = target;
  if (G.input.keys.KeyE) {
    P.reviveT = (P.reviveT || 0) + dt;
    ui.prompt(`Reviving ${target.name}  ${Math.min(100, Math.round((P.reviveT / REVIVE_TIME) * 100))}%`);
    if (P.reviveT >= REVIVE_TIME) {
      P.reviveT = 0;
      if (net.isHost) revivePlayer(target.id, true); else send({ t: 'rev', id: target.id });
      ui.feed(`You revived ${target.name}`, '#7fd8ff');
    }
  } else {
    P.reviveT = 0;
    ui.prompt(`[Hold ${keyName('interact')}]  Revive ${target.name}`);
  }
}

export function onAbandon() {
  if (net.isHost) broadcast({ t: 'end' });
  else if (net.isClient) send({ t: 'leave' });
  for (const r of remotes.values()) { removeAvatar(r); r.inMission = false; }
}

/** Host: give a freshly spawned enemy a network id and announce it. */
export function registerEnemy(e) {
  if (!net.isHost) return;
  e.netId = nextId++;
  broadcast({ t: 'sp', id: e.netId, ty: e.typeId, x: r2(e.pos.x), z: r2(e.pos.z), n: e.name, el: e.shieldEl, mh: Math.round(e.maxHp), ms: Math.round(e.maxShield), bm: e.bossModel || undefined, tr: e.tier || undefined, fc: e.isBoss && FACTIONS[e.faction] ? e.faction : undefined, nd: e.noDrops ? 1 : undefined });
}

export function announceKill(e, o) {
  if (!net.isHost || !e.netId) return;
  broadcast({ t: 'kill', id: e.netId, by: o.by || net.myId, c: o.crit ? 1 : 0, bd: o.bd || 0 });
}

/** U32: the host's dropship, so every player sees it arrive (units still join through `sp` when they land). */
export function announceDrop(d) { if (net.isHost) broadcast({ t: 'ship', ...d }); }

export function announceSay(w, x) { if (net.isHost) broadcast({ t: 'say', w, x }); }
export function announceBanner(ti, su, du, so) { if (net.isHost) broadcast({ t: 'bn', ti, su, du, so }); }

export function announceLoot(pos) {
  if (net.isHost) broadcast({ t: 'loot', x: r2(pos.x), z: r2(pos.z) });
}

export function announceGrenade(from, vel, dmg, color, el = null) {
  if (net.isHost) broadcast({ t: 'gr', f: [r2(from.x), r2(from.y), r2(from.z)], v: [r2(vel.x), r2(vel.y), r2(vel.z)], m: dmg, c: color, el });
}

export function announceShot(from, dir, speed, dmg, color, size, splash) {
  if (net.isHost) broadcast({ t: 'es', f: [r2(from.x), r2(from.y), r2(from.z)], d: [r2(dir.x * 1000) / 1000, r2(dir.y * 1000) / 1000, r2(dir.z * 1000) / 1000], v: speed, m: dmg, c: color, s: size, sp: splash || 0 });
}

/** Host: an enemy hit a teammate (melee, slam). */
export function damageRemote(r, dmg, from) {
  sendTo(r.id, { t: 'dmg', m: dmg, x: r2(from.x), z: r2(from.z) });
}

/** Member: report a hit on a host-owned enemy. */
export function sendHit(e, dmg, o) {
  lastHits.set(e.netId, { weapon: o.weapon, crit: o.crit, source: o.source, ally: o.ally, companion: o.companion, blightDepth: o.blightDepth, blightDmg: o.blightDmg });
  send({ t: 'hit', id: e.netId, m: Math.round(dmg * 10) / 10, el: o.element || 'kinetic', c: o.crit ? 1 : 0, src: o.source || 'weapon', wk: o.weaken || 0, sl: o.slow || 0, su: o.suppress || 0, bu: o.burn || 0, po: o.poison || 0, jo: o.jolt || 0, bl: o.blind || 0, jg: o.judged || 0, co: o.corrosive || 0, sb: o.shieldBreaker ? 1 : 0, gb: o.guardBreak ? 1 : 0, sa: o.slowAdd || 0, fz: o.freeze || 0, ss: o.suspend || 0, un: o.unravel || 0, sv: o.sever || 0 }); // U22: Darkness debuffs
}

export function sendFx(msg) { if (net.active && G.state === 'playing') send(msg); }
export function fxTracer(a, b, color) { if (net.active) sendFx({ t: 'fx', k: 'tr', a: [r2(a.x), r2(a.y), r2(a.z)], b: [r2(b.x), r2(b.y), r2(b.z)], c: color }); }
export function fxFirePool(p, r, l) { if (net.active) sendFx({ t: 'fx', k: 'fp', p: [r2(p.x), r2(p.y), r2(p.z)], r, l }); } // U18 Ravager slam
export function fxProjectile(o) {
  if (!net.active || o.visualOnly) return;
  sendFx({ t: 'fx', k: 'pj', kind: o.kind, p: [r2(o.pos.x), r2(o.pos.y), r2(o.pos.z)], v: [r2(o.vel.x), r2(o.vel.y), r2(o.vel.z)], g: o.gravity || 0, s: o.size, c: o.color, l: o.life });
}

// ---------------------------------------------------------------------------
// Per-frame
// ---------------------------------------------------------------------------
function myState() {
  const P = G.player;
  const wi = P.weapon.item;
  return {
    id: net.myId, n: G.save.settings.name, c: G.save.classId, sc: P.cls.subclassId, lk: P.lookCode,
    x: r2(P.pos.x), y: r2(P.pos.y), z: r2(P.pos.z), yw: r2(P.yaw), pt: r2(P.pitch), d: P.dead ? 1 : 0, sb: P.stasis ? 1 : 0, h: r2(P.health / P.maxHealth), iv: P.status.has('invisible') ? 1 : 0, tr: coopFlag(P.cls, P.prism), // U27: 2 = Transcendent
   
    // animation: sprinting, airborne, firing, and the gun in hand
    s: P.sprinting ? 1 : 0, a: P.onGround ? 0 : 1, f: G.time - P.lastFire < 0.15 ? 1 : 0, pu: P.punchT > 0 ? r2(1 - P.punchT / P.punchMax) : 0, sp: P.tpsProp || '', gd: P.superActive?.guard ? 1 : 0, gv: P.shieldHex || 0, po: P.superPose || '', hv: P.superHover ? 1 : 0, gh: P.guardHits, mt: P.mount ? 1 : 0, mh: P.mount ? r2(P.mount.heading) : 0, gm: P.ghostOut || P.mount ? 1 : 0, rg: P.ragdoll ? 1 : 0, w: (P.superActive && !P.keepsGuns) || P.holdingAxe || P.holdingLance || P.ghostOut || P.mount ? '' : `${wi.arch}|${wi.rarity}|${wi.element}|${wi.rarity === 'exotic' ? wi.name : ''}`,
  };
}

let lastE = false;
export function netTick(dt) {
  if (!net.active || !G.mission) return;
  if (G.mission.pvp) { crNetTick(dt); return; } // U25: a Crucible match has its own messages (js/crucible-net.js)
  updateRevives(dt);
  if (G.state !== 'playing') return;
  sendT -= dt; snapT -= dt; rosterT -= dt;
  if (net.isClient && sendT <= 0) { sendT = 0.05; send({ t: 'p', ...myState() }); }
  if (net.isClient) { const e = !!G.input.keys.KeyE; if (e !== lastE) { lastE = e; send({ t: 'ih', on: e ? 1 : 0 }); } } // U15: host needs a member's E for consoles and items
  if (net.isHost && snapT <= 0) {
    snapT = 1 / 15;
    const e = [];
    snapClock += 1 / 15;
    // H22: send an enemy only when a packed field changed, or as a keyframe every 0.5 s; enemies far from everyone go at most every 0.2 s.
    // Members never remove enemies for being absent from a snapshot (removal is the 'kill' message), so omitting rows is safe.
    const pp = G.player.pos, near = [];
    for (const r of remotes.values()) if (r.inMission && !r.dead) near.push(r.pos);
    for (const en of G.enemies) {
      if (!en.alive || !en.netId) continue;
      const far = !(sqXZ(en.pos, pp) < FAR2) && !near.some((q) => sqXZ(en.pos, q) < FAR2);
      const sn = en._snap;
      if (sn && far && snapClock - sn.t < 0.2) continue;
      const row = [en.netId, TYPES.indexOf(en.typeId), r2(en.pos.x), r2(en.pos.z), r2(en.yaw), Math.round((en.hp / en.maxHp) * 1000), en.maxShield ? Math.round((en.shield / en.maxShield) * 1000) : 0, debuffBits(en), Math.round(en.staggerT * 100), r2(en.pos.y), (en.cmWind > 0 || en.cmSwing > 0 ? 1 : 0) | (en.fuse > 0 ? 2 : 0) | (en.enraged ? 4 : 0) | (en.jet && en.jet.s !== 'ground' && en.jet.s !== 'crouch' ? 8 : 0) | (en.sk?.aim > 0 ? 16 : 0) | (en.sk?.guardOff > 0 ? 32 : 0) | (en.def.lampSlam && en.windup > 0 ? 64 : 0)];
      let changed = !sn || snapClock - sn.t >= 0.5 || row[7] !== 0; // an active debuff is re-sent every time: the member lets it lapse in 0.3 s
      if (!changed) for (let i = 1; i < row.length; i++) if (row[i] !== sn.row[i]) { changed = true; break; }
      if (!changed) continue;
      en._snap = { row, t: snapClock };
      e.push(row);
    }
    const M = G.mission;
    const z = M.zones[M.current];
    const ms = { pt: M.patrol ? patrolSnapshot() : 0, cur: M.current, zs: z ? z.state : 'cleared', obj: M.phase === 'loot' || M.phase === 'done' ? 'Open the cache' : M.objective, wp: M.waypoint ? [r2(M.waypoint.x), r2(M.waypoint.y || 0), r2(M.waypoint.z)] : null, cp: [r2(M.checkpoint.x), r2(M.checkpoint.z)], lv: M.lives, w: M.wave ?? 0, ob: objSnapshot() };
    const ps = [myState()];
    for (const r of remotes.values()) if (r.inMission && r.state) ps.push(r.state);
    broadcast({ t: 's', e, ms, ps });
  }
  updateAvatars(dt);
  if (rosterT <= 0) { rosterT = 0.25; ui.updateRoster(rosterRows()); }
}

function rosterRows() {
  const rows = [{ name: G.save.settings.name, cls: G.save.classId, h: G.player.health / G.player.maxHealth, dead: G.player.dead, me: true }];
  for (const r of remotes.values()) if (r.inMission) rows.push({ name: r.name, cls: r.cls, h: r.h ?? 1, dead: r.dead });
  return rows;
}

// ---------------------------------------------------------------------------
// Remote players (avatars + targeting records)
// ---------------------------------------------------------------------------
function ensureRemote(st) {
  let r = remotes.get(st.id);
  if (!r) {
    r = { id: st.id, remote: true, pos: new THREE.Vector3(st.x, st.y, st.z), target: new THREE.Vector3(st.x, st.y, st.z), eye: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: st.yw, dead: false, inMission: false, avatar: null, plate: null };
    remotes.set(st.id, r);
  }
  r.name = st.n; r.h = st.h; r.dead = !!st.d; r.inv = !!st.iv; r.stasis = !!st.sb; r.state = st;
  if (!r.inMission) { r.pos.set(st.x, st.y, st.z); r.inMission = true; }
  if (r.cls !== st.c || r.sc !== st.sc || r.lk !== st.lk) { removeAvatar(r); r.cls = st.c; r.sc = st.sc; r.lk = st.lk; }
  r.target.set(st.x, st.y, st.z);
  r.targetYaw = st.yw;
  if (!r.avatar && G.scene) {
    const ch = buildCharacter(st.c, classKit(st.c, st.sc).element, decodeAppearance(st.lk));
    ch.group.children[1].visible = false; // stage disc
    ch.group.children[2].visible = false; // stage ring
    r.avatar = ch;
    G.scene.add(ch.group);
    r.plate = ui.makeNameplate(st.n, classKit(st.c, st.sc).color);
  }
  return r;
}

/** Downed teammate: their Ghost hovers over the body, glowing, until they're back up. */
function setReviveGhost(r, on) {
  if (!on) { if (r.reviveGhost) { r.reviveGhost.parent?.remove(r.reviveGhost); r.reviveGhost = null; } return; }
  if (r.reviveGhost) return;
  const g = new THREE.Group();
  const model = ghost();
  model.scale.setScalar(3.2);
  const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
  const beamM = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.18, 1.2, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beamM.position.y = -0.65;
  g.add(model, glow, beamM);
  g.userData = { model, glow };
  G.scene.add(g);
  r.reviveGhost = g;
}

/** U9: a teammate's Sentinel Shield barrier stops enemy shots on this screen too, so it protects you when you stand behind it. */
export function remoteBarrierBlocks(p) {
  for (const r of remotes.values()) if (r.inMission && !r.dead && r.state?.sp === 'sentinel' && r.state.gd && barrierStops(r.pos.x, r.pos.y, r.pos.z, r.yaw, p)) return true;
  return false;
}

function removeAvatar(r) {
  setReviveGhost(r, false);
  if (r.sparrow) { r.sparrow.removeFromParent(); r.sparrow = null; }
  if (r.avatar) { r.avatar.group.parent?.remove(r.avatar.group); r.avatar = null; r.gunKey = undefined; r.prop = undefined; r.wasInv = false; r.glow = null; }
  r.plate?.remove(); r.plate = null;
}

const _p = new THREE.Vector3();
function updateAvatars(dt) {
  const k = Math.min(1, dt * 12);
  for (const r of remotes.values()) {
    if (!r.inMission || !r.avatar) continue;
    const ox = r.pos.x, oz = r.pos.z;
    r.pos.lerp(r.target, k);
    r.vel.set((r.pos.x - ox) / Math.max(dt, 1e-3), 0, (r.pos.z - oz) / Math.max(dt, 1e-3));
    const dy = wrapAngle(r.targetYaw - (r.yaw ?? 0));
    r.yaw = (r.yaw ?? 0) + dy * k;
    r.eye.set(r.pos.x, r.pos.y + 1.62, r.pos.z);
    const g = r.avatar.group;
    const mounted = !!r.state?.mt && !r.dead; // U17a: a teammate on a Sparrow
    if (mounted) {
      if (!r.sparrow && G.scene) { r.sparrow = buildSparrowModel(); G.scene.add(r.sparrow); r.mh = r.state.mh; }
      let dh = r.state.mh - (r.mh ?? 0);
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      r.mh = (r.mh ?? 0) + dh * k;
      r.sparrow.position.copy(r.pos).y += 0.55;
      r.sparrow.rotation.set(0, r.mh, 0, 'YXZ');
      g.position.set(r.pos.x + Math.sin(r.mh) * 0.45, r.pos.y + 0.97, r.pos.z + Math.cos(r.mh) * 0.45);
      g.rotation.y = r.mh + Math.PI;
    } else {
      if (r.sparrow) { r.sparrow.removeFromParent(); r.sparrow = null; }
      g.position.copy(r.pos);
      g.rotation.y = r.yaw + Math.PI;
    }
    const fell = r.dead && !!r.state?.rg; // U17f: a teammate who fell tumbles on the way down and cannot be revived
    if (fell) { r.tumble = (r.tumble ?? 0) + dt * 4; g.rotation.set(r.tumble, g.rotation.y + r.tumble * 0.3, r.tumble * 0.7, 'YXZ'); }
    else { r.tumble = 0; g.rotation.x = r.dead ? -1.4 : 0; g.rotation.z = 0; }
    setReviveGhost(r, r.dead && !fell);
    if (r.reviveGhost) {
      const gh = r.reviveGhost;
      gh.position.set(r.pos.x, r.pos.y + 1.3 + Math.sin(G.time * 2.4) * 0.08, r.pos.z);
      gh.userData.model.lookAt(G.camera.position);
      gh.userData.glow.scale.setScalar(1 + Math.sin(G.time * 5) * 0.18);
    }
    const st = r.state || {};
    const gunKey = st.w ?? '';
    if (r.gunKey !== gunKey) {
      r.gunKey = gunKey;
      const [arch, rarity, element, name] = gunKey.split('|');
      r.avatar.setGun(gunKey ? { arch, rarity, element, name } : null);
    }
    // a fireteam member's gunfire, placed in the world; they only send an is-firing flag, so pace it by the weapon's rate
    if (st.f && gunKey && r.avatar && G.time - (r.shotSfxT || 0) > 60 / Math.min(600, ARCHETYPES[gunKey.split('|')[0]]?.rpm || 300)) {
      r.shotSfxT = G.time;
      const [a, , el] = gunKey.split('|');
      sfx.shot(a, r.pos, el);
    }
    // super prop in hand (hammer, gauntlets, staff, shield, storm orbs)
    const prop = st.sp || null;
    if (r.prop !== prop) { r.prop = prop; r.avatar.setProp(prop); }
    // Sentinel Shield guard: the shield flashes when the count of blocked hits goes up
    r.avatar.setShield(st.gv || 0); // a raised Glaive shield, in the glaive's element colour
    if (st.gh > r.guardHits) r.avatar.blockHit();
    r.guardHits = st.gh || 0;
    r.avatar.update(dt, { ride: mounted, speed: mounted ? 0 : Math.hypot(r.vel.x, r.vel.z), sprint: !!st.s, air: !!st.a, pitch: st.pt || 0, firing: !!st.f, armsLow: prop === 'fists' && !st.pu, punch: st.pu || 0, guard: prop === 'sentinel' && !!st.gd, superPose: st.po || null, hover: !!st.hv });
    // Vanishing Step: barely visible to teammates too
    if (r.wasInv !== r.inv) {
      r.wasInv = r.inv;
      // character materials are per-avatar; gun materials are shared, so hide the gun instead of fading it
      r.avatar.group.traverse((o) => { if (o.material && !o.userData.gunPart) { o.material.transparent = r.inv; o.material.opacity = r.inv ? 0.18 : 1; } });
      if (r.avatar.gun) r.avatar.gun.visible = !r.inv;
    }
    // U27: a Transcendent teammate glows
    const tr = st.tr === 2 && !r.dead;
    if (!!r.glow !== tr) {
      if (tr) { r.glow = new THREE.PointLight(0xff9be8, 2.2, 7); r.glow.position.y = 1.1; r.avatar.group.add(r.glow); }
      else { r.avatar.group.remove(r.glow); r.glow = null; }
      r.plate?.classList.toggle('transcend', tr);
    }
    _p.set(r.pos.x, r.pos.y + (r.dead ? 1.85 : 2.35), r.pos.z).project(G.camera);
    if (r.plate) {
      const vis = _p.z < 1;
      r.plate.style.display = vis ? 'block' : 'none';
      if (vis) r.plate.style.transform = `translate(${((_p.x * 0.5 + 0.5) * innerWidth).toFixed(0)}px, ${((-_p.y * 0.5 + 0.5) * innerHeight).toFixed(0)}px) translate(-50%, -100%)`;
      r.plate.classList.toggle('down', r.dead);
    }
  }
}

// ---------------------------------------------------------------------------
// Member-side enemy proxies
// ---------------------------------------------------------------------------
function proxy(id, type, x, z, info = {}) {
  const M = G.mission;
  const e = new Enemy(type, new THREE.Vector3(x, 0, z), { zone: M.zones[M.current] || { enemies: [] }, hpMult: 1, dmgMult: 1, element: info.el, name: info.n, model: info.bm, tier: info.tr, faction: info.fc, noDrops: !!info.nd });
  e.remote = true;
  e.netId = id;
  if (info.mh) { e.maxHp = info.mh; e.hp = info.mh; }
  if (info.ms) { e.maxShield = info.ms; e.shield = info.ms; }
  e.netPos = e.pos.clone();
  e.netYaw = 0;
  G.enemies.push(e);
  netEnemies.set(id, e);
  G.hitDirty = true;
  return e;
}

// ---------------------------------------------------------------------------
// Message handlers
// ---------------------------------------------------------------------------
const inMission = () => G.mission && ['playing', 'paused'].includes(G.state);

net.on('start', (m) => {
  if (G.mission) abandonMission(true);
  G.leaderLight = m.lp; // U19: read by combatLight() while this machine is a member
  ui.hideOverlays();
  if (m.cr) startCrucible(m.cr.mode, { roster: m.cr.roster });
  else if (m.dun) startDungeon(m.dun).catch((e) => { console.error(e); ui.orbitNotice(`Could not start the dungeon: ${e.message}`); });
  else if (m.exo) startExotic(m.exo).catch((e) => { console.error(e); ui.orbitNotice(`Could not start the exotic mission: ${e.message}`); });
  else if (m.tower) startTower(); // H25
  else if (m.bz) { claimPendingCache(); startBlitzStep(runAt(m.bz.s, m.bz.n)); } // U28: an unopened cache goes to the Postmaster first
  else if (m.act) startActivity(m.act, m.seed); else if (m.mi === -1) startPatrol(m.li); else startMission(m.li, m.mi, m.tier || 'base');
  ui.feed(m.tower ? 'Fireteam leader took the fireteam to the Tower. Click to capture the mouse.' : m.cr ? 'The leader launched the match. Click to capture the mouse.' : 'Fireteam leader launched the mission. Click to capture the mouse.', '#7fd8ff');
});
net.on('end', () => {
  if (!(inMission() || (G.mission?.blitz && G.state === 'complete' && !G.mission.blitzReward))) return;
  const msg = G.mission.blitz ? 'The fireteam leader ended the Blitz run.' : 'The fireteam leader ended the mission.';
  abandonMission(true);
  ui.orbitNotice(msg);
});
net.on('hostgone', () => { if (G.mission && (G.state !== 'complete' || (G.mission.blitz && !G.mission.blitzReward))) { abandonMission(true); } }); // U28: a member waiting on the Blitz card must not be left there
net.on('disbanded', (m) => { if (m.reason) ui.orbitNotice(m.reason); });
net.on('joined', () => { sfx.ui(); });
net.on('left', (m) => {
  if (G.mission?.pvp) { crMemberLeft(m.id); return; } // U25
  const r = remotes.get(m.id);
  if (r) { removeAvatar(r); remotes.delete(m.id); }
  if (inMission() && m.name) ui.feed(`${m.name} left the fireteam`, '#aab3bf');
});
net.on('leave', (m, from) => { if (G.mission?.pvp) { crMemberLeft(from); return; } const r = remotes.get(from); if (r) { removeAvatar(r); r.inMission = false; } });

// host <- member
net.on('p', (m, from) => { if (inMission() && !G.mission.pvp) ensureRemote({ ...m, id: from }); });
net.on('hit', (m, from) => {
  if (!inMission()) return;
  const e = getEnemyByNetId(m.id);
  if (e && e.alive) dealDamage(e, m.m, { raw: true, element: m.el, crit: !!m.c, source: m.src, by: from, remoteHit: true, weaken: m.wk, slow: m.sl, suppress: m.su, burn: m.bu, poison: m.po, jolt: m.jo, blind: m.bl, judged: m.jg, corrosive: m.co, shieldBreaker: !!m.sb, guardBreak: !!m.gb, slowAdd: m.sa, freeze: m.fz, suspend: m.ss, unravel: m.un, sever: m.sv });
});

// both: effects
net.on('fx', (m, from) => {
  if (!inMission()) return;
  if (net.isHost) broadcast(m, from);
  if (m.k === 'tr') tracer(new THREE.Vector3(...m.a), new THREE.Vector3(...m.b), m.c, 0.02, 0.06);
  else if (m.k === 'pj') {
    // visual copy only: the caster's explosion arrives as its own 'boom'
    spawnPlayerProjectile({ kind: m.kind, pos: new THREE.Vector3(...m.p), vel: new THREE.Vector3(...m.v), gravity: m.g, size: m.s, color: m.c, life: m.l, visualOnly: true, onHit: () => {} });
  } else if (m.k === 'boom') {
    const p = new THREE.Vector3(...m.p);
    if (m.s) sparks(p, m.c, 6, m.r * 2, 0.08, 0.4); else explosionFx(p, m.r, m.c);
  } else if (m.k === 'fp') {
    firePool(new THREE.Vector3(...m.p), m.r, m.l);
  } else if (m.k === 'ab') {
    replayFx(m.kind, m.o);
  } else if (m.k === 'bn') {
    showRemoteAllies(m); // U39: a teammate's boon allies and zones, picture only
  } else if (m.k === 'bb') {
    blightBombFx(new THREE.Vector3(...m.p), BLIGHT.fuse); // U21 Blight Edge: a teammate's bomb, picture only (they resolve it)
  }
});

// member <- host
net.on('ship', (m) => { if (inMission()) showRemoteShip(m); }); // U32 (H51: its own type; 'ds' is the dungeon snapshot)
net.on('sp', (m) => { if (inMission() && !netEnemies.has(m.id)) proxy(m.id, m.ty, m.x, m.z, m); });
net.on('s', (m) => {
  if (!inMission()) return;
  for (const [id, ti, x, z, yaw, hp, sh, db = 0, st = 0, y = 0, fl = 0] of m.e) {
    const e = netEnemies.get(id) || proxy(id, TYPES[ti], x, z);
    if (!e.alive) continue;
    e.netPos.set(x, y, z);
    e.netFl = fl; // bit 1: swinging at someone in reach, bit 2: suicide fuse lit, bit 4: enraged, bit 8: Centurion in the air
    e.netYaw = yaw;
    e.hp = (hp / 1000) * e.maxHp;
    e.shield = (sh / 1000) * e.maxShield;
    // the leader's debuffs and stagger: refreshed every snapshot, so they lapse soon after the leader's do
    DEBUFF_BITS.forEach((k, i) => { if (db & (1 << i)) e.status.apply(k, { t: 0.3 }); });
    if (st > (e.netStag ?? 0)) e.staggerT = e.staggerMax = st / 100; // a rise means a new stagger on the leader's side
    e.netStag = st;
  }
  const M = G.mission, ms = m.ms;
  if (M.phase !== 'loot' && M.phase !== 'done') {
    for (let i = 0; i < M.zones.length; i++) M.zones[i].state = i < ms.cur ? 'cleared' : i === ms.cur ? ms.zs : 'pending';
    for (let i = 0; i < ms.cur; i++) openZoneDoors(i);
    M.current = ms.cur;
    M.objective = ms.obj;
    M.waypoint = ms.wp ? new THREE.Vector3(...ms.wp) : null;
    if (!M.exotic) M.checkpoint.set(ms.cp[0], 0, ms.cp[1]); // exotic missions send the full checkpoint in their own snapshot
    syncObjMarkers(ms.ob);
  }
  M.lives = ms.lv;
  if (M.patrol && ms.pt) applyPatrolSnapshot(ms.pt);
  if (M.act && ms.w > (M.wave ?? 0)) {
    M.wave = ms.w;
    ui.centerMessage(ms.w % M.act.arenaEvery === 0 ? M.arenaDef.boss.name : `Wave ${ms.w}`, M.act.waves === Infinity ? '' : `of ${M.act.waves}`, 2);
  }
  for (const st of m.ps) if (st.id !== net.myId) ensureRemote(st);
});
net.on('kill', (m) => {
  if (!inMission()) return;
  const e = netEnemies.get(m.id);
  if (!e || !e.alive) return;
  e.alive = false; e.hp = 0;
  G.hitDirty = true;
  e.onDeath();
  sfx.kill();
  rollDrops(e); // every player rolls their own loot
  if (m.bd) spawnBoonOrb(e.pos, m.bd); // U30: and their own boon orb
  if (!e.noDrops) gainXp(Math.round((XP.kill[e.cls] ?? 0) * (TIERS[e.tier]?.xp ?? 1))); // the whole fireteam shares kill XP
  if (m.by === net.myId) {
    G.mission.kills++;
    if (m.c) G.mission.crits++;
    const o = lastHits.get(m.id) || {};
    G.player.onKill(e, { ...o, crit: !!m.c });
    ui.hitmarker(!!m.c, true);
  }
  if (e.isBoss) explosionFx(e.center(new THREE.Vector3()), 6, G.mission.loc.colors.eye);
});
net.on('ih', (m, from) => { const r = remotes.get(from); if (r) { if (m.on && !r.ih) r.ihp = true; r.ih = !!m.on; } });
net.on('say', (m) => { if (inMission()) ui.say(m.w, m.x); });
net.on('bn', (m) => { if (inMission()) { ui.centerMessage(m.ti, m.su, m.du); sfx[m.so]?.(); } });
net.on('es', (m) => { if (inMission()) fireEnemyShot(new THREE.Vector3(...m.f), new THREE.Vector3(...m.d), m.v, m.m, m.c, m.s, m.sp, true); });
net.on('gr', (m) => { if (inMission()) spawnEnemyGrenade(new THREE.Vector3(...m.f), new THREE.Vector3(...m.v), m.m, m.c, true, m.el || null); });
net.on('dmg', (m) => { if (inMission() && !G.player.dead) damagePlayer(m.m, new THREE.Vector3(m.x, 0, m.z)); });
net.on('loot', (m) => {
  const M = G.mission;
  if (!inMission() || M.phase === 'loot' || M.phase === 'done') return;
  for (const z of M.zones) { z.state = 'cleared'; openZoneDoors(z.idx); }
  M.phase = 'loot';
  M.chest = spawnChest(new THREE.Vector3(m.x, 0, m.z));
  reviveForCompletion();
  G.player.health = G.player.maxHealth; G.player.shield = G.player.maxShield;
  ui.centerMessage('Boss Defeated', 'Claim your reward', 3);
  sfx.missionComplete();
  stinger('complete');
});

// U21 exotic missions
net.on('xs', (m) => { if (inMission()) onSnapshot(m); });
net.on('xh', (m) => { if (inMission() && net.isHost) onRemoteShot(m); });
net.on('xc', (m) => { if (inMission()) onChest(m); });
net.on('xrst', () => { if (inMission()) onReset(); });
net.on('xwipe', () => { if (inMission()) onWipe(); });
net.on('xfail', () => { if (inMission()) failOutOfTime(); });

// activities
net.on('bnok', (m, from) => { if (inMission() && net.isHost) tallyBoonPick(from, m.id, m.ch); });
net.on('arena', (m) => { if (inMission() && G.mission.act) moveArena(m.i); });
net.on('ptr', (m) => { if (inMission() && G.mission.patrol) receivePatrolReward(new THREE.Vector3(m.x, m.y, m.z), m.n, m.xp); });
net.on('ach', (m) => { if (inMission() && G.mission.act) placeActChest(new THREE.Vector3(m.x, 0, m.z), m.n, !!m.f); });

// revives
net.on('life', (m, from) => { if (inMission() && net.isHost) hostUseLife(from); });
net.on('rev', (m, from) => { if (inMission() && net.isHost) revivePlayer(m.id, true); });
net.on('revive', (m) => { if (inMission() && G.player.dead) G.player.respawn(!!m.ip); });
net.on('lv', (m) => { if (inMission()) G.mission.lives = m.n; });
net.on('wipe', () => { if (inMission()) missionFailed(); });
