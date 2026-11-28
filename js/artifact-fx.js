// U35 Seasonal Artifacts: the runtime. One ArtFx per Guardian per mission; the player asks it for multipliers and calls its hooks.
// What each mod is lives in js/artifact.js. Nothing here runs in PvP (the artifact reads as empty) or for a member's remote hits.
import { liveEffects } from './artifact.js';
import { G } from './state.js';
import { net } from './net.js';
import { ELEMENTS } from './data.js';

const DEBUFF_T = { weaken: 5, jolt: 6, burn: 4, slow: 4, sever: 5, unravel: 5 };
// The game functions it calls are set by player.js (ArtFx.env), so this file loads without the whole game and tools/tests.js can drive it with fakes.
const E = (name) => ArtFx.env[name];
const wEl = (w) => w.el || w.item.element;

export class ArtFx {
  static env = {}; // { explode, enemiesNear, sparks }
  /** st: the Guardian's s.artifacts slice. pvp: no effects at all. */
  constructor(st, pvp = false) {
    this.list = liveEffects(st, pvp); // [{ id, fx }]
    this.counter = new Map(); // fx -> hit counter
    this.last = new Map(); // fx -> time of the last proc
    this.buff = { dmg: 0, move: 0, rl: 0, until: 0 };
  }
  get on() { return this.list.length > 0; }
  of(kind) { return this.list.filter((x) => x.fx.k === kind).map((x) => x.fx); }

  // ---- stat hooks ----
  static types(f, w) { return !f.t || f.t.includes(w.A.id); }
  static slotOk(f, w) { return (!f.slot && f.slot !== 0 || f.slot === w.idx) && (!f.slots || f.slots.includes(w.idx)); }
  matches(f, w) { return ArtFx.types(f, w) && ArtFx.slotOk(f, w); }
  /** Reload speed bonus for a weapon (added to 1). */
  loader(w) { let v = 0; for (const f of this.of('loader')) if (this.matches(f, w)) v += f.v; if (G.time < this.buff.until) v += this.buff.rl; return v; }
  /** Aimed-spread reduction and aim-in speed bonus. */
  target(w) { let v = 0; for (const f of this.of('target')) if (this.matches(f, w)) v += f.v; return v; }
  /** Reserve ammo multiplier bonus, applied once when the mission spawns. */
  reserve(w) { let v = 0; for (const f of this.of('reserve')) if (this.matches(f, w)) v += f.v; return v; }
  /** Explosion radius multiplier for a launcher. */
  blast(w) { let v = 0; for (const f of this.of('blast')) if (this.matches(f, w)) v += f.v; return 1 + v; }
  /** Damage taken multiplier. */
  resist() { let m = 1; for (const f of this.of('resist')) if (f.c !== 'solo' || this.solo()) m *= 1 - f.v; return m; }
  moveBonus() { return G.time < this.buff.until ? this.buff.move : 0; }
  solo() { return !net.active || (net.members?.length ?? 1) <= 1; }
  superEl(P) { return P.cls?.abilities?.super?.element || P.cls?.element; }

  /** Weapon damage multiplier for a hit on e (called from dealDamage for the owner's weapon hits). */
  dmgMult(P, e, o) {
    const w = o.weapon;
    if (!w || o.source !== 'weapon') return 1;
    let m = 1;
    const el = wEl(w);
    for (const f of this.of('dmg')) {
      if (!this.matches(f, w)) continue;
      if (f.w && el !== f.w) continue;
      if (f.s && this.superEl(P) !== f.s) continue;
      if (f.elem && el === 'kinetic') continue;
      if (f.c && !this.cond(f.c, P, e, o)) continue;
      m += f.v;
    }
    for (const f of this.of('foe')) if (f.fac.includes(e.faction)) m += f.v;
    if (G.time < this.buff.until) m += this.buff.dmg;
    m += P.status.stacks('a_stack') * (this.stackV || 0);
    return m;
  }
  cond(c, P, e, o) {
    switch (c) {
      case 'shield': return e.shield > 0;
      case 'boss': return !!e.isBoss;
      case 'weak': return e.status.has('weaken');
      case 'jolt': return e.status.has('jolt');
      case 'burn': return e.status.has('burn');
      case 'crit': return !!o.crit;
      case 'nearby': return E('enemiesNear')(P.pos, 8, 3).length >= 3;
      case 'solo': return this.solo();
      case 'combo': return P.status.has('a_combo');
      case 'mono': { const se = this.superEl(P); return P.weapons.every((x) => wEl(x) === se); }
      default: return false;
    }
  }

  // ---- hit hooks ----
  /** Debuffs from weapon, grenade and melee hits. Sets the same debuff fields dealDamage already reads. */
  onHit(P, e, o) {
    if (o.source === 'weapon' && o.weapon) {
      const w = o.weapon, el = wEl(w);
      for (const f of this.of('hit')) {
        if (!this.matches(f, w) || (f.w && el !== f.w) || (f.s && this.superEl(P) !== f.s)) continue;
        if (f.crit && !o.crit) continue;
        if (f.every) { const n = (this.counter.get(f) || 0) + 1; if (n < f.every) { this.counter.set(f, n); continue; } this.counter.set(f, 0); }
        this.apply(o, f.d);
      }
    } else if (o.source === 'ability' || o.source === 'melee') {
      for (const f of this.of(o.source === 'melee' ? 'melee' : 'gren')) if (!f.el || f.el === o.element) this.apply(o, f.d);
    }
  }
  apply(o, d) { if (d === 'concuss') o.concuss = true; else o[d] = Math.max(o[d] || 0, DEBUFF_T[d] || 4); }

  // ---- kills ----
  onKill(P, e, o) {
    if (!this.list.length) return;
    const w = o.weapon, isWeapon = o.source === 'weapon' && !!w, el = isWeapon ? wEl(w) : o.element;
    for (const f of this.of('kill')) {
      if (f.src ? o.source !== f.src : !isWeapon) continue;
      if (isWeapon && !this.matches(f, w)) continue;
      if (f.w && el !== f.w) continue;
      if (f.s && this.superEl(P) !== f.s) continue;
      if (f.elem && (!isWeapon || el === 'kinetic')) continue;
      if (f.gap) { if (G.time < (this.last.get(f) || 0)) continue; this.last.set(f, G.time + f.gap); }
      this.run(P, f, e, o);
    }
  }
  run(P, f, e, o) {
    const pos = e.pos.clone(); pos.y += e.height * 0.4;
    switch (f.a) {
      case 'heal': P.healPct(f.v); break;
      case 'orb': P.spawnOrb(e.pos); break;
      case 'thread': P.threadlings?.(pos, f.n || 1); break;
      case 'grenade': P.cd.grenade = Math.max(0, P.cd.grenade - P.cdMax.grenade * f.v); break;
      case 'combo': P.status.apply('a_combo', { t: f.tm, set: true }); break;
      case 'buff': this.buff = { dmg: f.v || 0, move: f.move || 0, rl: f.rl || 0, until: G.time + f.tm }; P.status.apply('a_boost', { t: f.tm, set: true }); if (f.rl) P.status.apply('a_reload', { t: f.tm, set: true }); break;
      case 'stack': this.stackV = f.v; P.status.apply('a_stack', { t: f.tm, add: 1, set: true }); break;
      case 'ammo': {
        const w = P.weapons[f.give ?? f.slot]; // give: refill this slot whatever weapon made the kill (slot: only that slot's kills count)
        if (w && w.reserve !== Infinity) w.reserve = Math.min(w.maxReserve, w.reserve + Math.max(1, Math.ceil((w.A.brick || 2) * f.frac)));
        break;
      }
      case 'burst': this.burst(P, f, pos); break;
    }
  }
  burst(P, f, pos) {
    const col = ELEMENTS[f.el]?.hex ?? 0xffaa55;
    if (f.dmg > 0) E('explode')(pos, f.r, f.dmg, f.el, { source: 'perk', small: true });
    else E('sparks')(pos, col, 10, f.r * 1.4, 0.08, 0.4);
    if (f.d) for (const x of E('enemiesNear')(pos, f.r, 12)) {
      if (f.d === 'concuss') x.concuss?.(); else x.status.apply(f.d, { t: DEBUFF_T[f.d] || 4 });
    }
  }

  // ---- orbs ----
  onOrbPickup(P) {
    for (const f of this.of('orbpick')) {
      if (f.cd) for (const k of ['grenade', 'melee', 'class']) P.cd[k] = Math.max(0, P.cd[k] - P.cdMax[k] * f.cd);
      if (f.ammo) for (const w of P.weapons) if (w.idx > 0 && w.reserve !== Infinity) w.reserve = Math.min(w.maxReserve, w.reserve + Math.ceil(w.maxReserve * f.ammo));
      if (f.heal) P.healPct(f.heal);
      if (f.shield) P.regenT = 0;
      if (f.d) for (const x of E('enemiesNear')(P.pos, f.r || 8, 16)) x.status.apply(f.d, { t: DEBUFF_T[f.d] || 4 });
    }
  }
}
