// U40: the words on a boon card. Every number is read from the same constants the effects use (boons.js, proc.js, combat.js,
// darkness-rules.js), so a card cannot drift from the code. Pure: covered by tools/tests.js.
import { BOON_BY_ID, BOON_CONST, PULSES, boonTotals, shieldMult, reserveMult, chargeMult, weaponPact, pactHealth, pulseEvery, reloadTimeMult } from './boons.js';
import { FX, RELIC, ONHIT, linearChance, hyperbolic, stacked, swarmCount, bladeCount, shadeCap, aftershockCount, meteorEvery, wardEvery, lastBreathCooldown, fireworkCount, bladeHit, bladeBossHit } from './proc.js';
import { JOLT } from './combat.js';
import { STRAND } from './darkness-rules.js';

const num = (x) => String(Math.round(x * 10) / 10);
export const pct = (x) => `${num(x * 100)}%`;
const secs = (x) => `${num(x)} s`;
const PLURAL = { enemy: 'enemies', 'more enemy': 'more enemies', 'extra try': 'extra tries' };
const s = (n, word) => `${n} ${n === 1 ? word : PLURAL[word] || `${word}s`}`;

/**
 * One entry per triggered boon: (n, v) => sentence, where n is the stack count the card would give and v(fn) prints fn(n),
 * adding "(from fn(n-1))" when a stack you already hold gives a different number.
 */
const TEXT = {
  sticky_charge: (n, v) => `${pct(ONHIT.sticky(n))} chance on hit to stick a bomb: after ${secs(FX.sticky.delay)} it bursts for ${v((k) => pct(stacked(FX.sticky.of, FX.sticky.step, k)))} of the hit in ${FX.sticky.radius} m`,
  serrated_edge: (n, v) => `${v((k) => pct(ONHIT.serrate(k)))} chance on hit to bleed the target for ${pct(FX.serrate.of)} of the hit over ${secs(FX.serrate.secs)}`,
  tremor_round: (n, v) => `${pct(ONHIT.tremor(n))} chance on hit for a shockwave: ${pct(FX.tremor.of)} of the hit and a stagger within ${v((k) => `${FX.tremor.radius + FX.tremor.radiusStep * (k - 1)} m`)}`,
  hunters_mark: (n, v) => `${pct(ONHIT.mark(n))} chance on hit to mark the target: it takes ${v((k) => pct(FX.mark.per * k))} more weapon damage for ${secs(FX.mark.secs)}`,
  static_leap: (n, v) => `${pct(ONHIT.leap(n))} chance on hit for lightning to leap to ${v((k) => s(Math.min(FX.leap.max, k), 'enemy'))} for ${pct(FX.leap.of)} of the hit`,
  leech_seed: (n, v) => `Each hit heals ${v((k) => pct(FX.leech.hp * k))} of max health (less per hit on fast-firing guns)`,
  gas_leak: (n, v) => `${pct(FX.gas.chance)} chance on kill for a ${secs(FX.gas.secs)} burning pool, ${v((k) => `${FX.gas.radius + FX.gas.radiusStep * (k - 1)} m`)} wide, dealing ${v((k) => pct(stacked(FX.gas.hp, FX.gas.step, k)))} of the dead enemy's max health`,
  ember_wisp: (n, v) => `${pct(FX.wisp.chance)} chance on kill for a fire pillar ${secs(FX.wisp.delay)} later: ${v((k) => pct(stacked(FX.wisp.hp, FX.wisp.step, k)))} of the dead enemy's max health in ${FX.wisp.radius} m`,
  light_mote: (n, v) => `${pct(FX.mote.chance)} chance on kill to drop a mote that restores ${v((k) => pct(FX.mote.heal * k))} health`,
  war_banner: (n, v) => `Every ${FX.banner.every}th kill plants a ${secs(FX.banner.secs)} banner, ${v((k) => `${FX.banner.radius + FX.banner.radiusStep * (k - 1)} m`)} wide: +${pct(FX.banner.dmg)} weapon damage and +${pct(FX.banner.speed)} speed inside`,
  harvest: (n, v) => `${v((k) => pct(hyperbolic(FX.harvest.per, k)))} chance on kill to ready your grenade at once`,
  momentum: (n, v) => `Each kill gives +${v((k) => pct(0.01 * k))} weapon damage for ${secs(BOON_CONST.momentumSecs)}, up to ${v((k) => `+${pct(0.01 * k * BOON_CONST.momentumMax)}`)}`,
  evasive_weave: (n, v) => `${v((k) => pct(hyperbolic(FX.evade.per, k)))} chance to ignore a hit completely`,
  retort: (n, v) => `Being hit fires sparks at ${v((k) => s(1 + k, 'enemy'))} within ${FX.retort.range} m, each ${pct(FX.retort.hp)} of max health (${secs(FX.retort.gap)} gap)`,
  plating: (n, v) => `Every hit on you is ${v((k) => String(FX.plate.flat * k))} damage weaker (never below ${pct(FX.plate.minShare)} of it)`,
  last_breath: (n, v) => `Dropping below ${pct(FX.lastBreath.below)} health refills your shield and protects you for ${secs(FX.lastBreath.safe)} (${v((k) => secs(lastBreathCooldown(k)))} recharge)`,
  strider: (n, v) => `${v((k) => s(k, 'extra air jump'))}`,
  slingshot: (n, v) => `Jumping out of a sprint adds ${v((k) => `${num(stacked(FX.sling.speed, FX.sling.step / FX.sling.speed, k))} m/s`)} of forward speed`,
  comet_landing: (n, v) => `Landing at ${FX.comet.fall} m/s or faster slams for ${v((k) => pct(FX.comet.hp * k))} of max health and staggers within ${FX.comet.radius} m`,
  rooted_grove: (n, v) => `Stand still for ${secs(FX.grove.still)} to heal ${v((k) => pct(FX.grove.heal * k))} of max health per second until you move`,
  tailwind: (n, v) => `Move ${v((k) => pct(FX.tailwind.speed * k))} faster after ${secs(FX.tailwind.after)} without dealing or taking damage`,
  first_strike: (n, v) => `+${v((k) => pct(0.30 * k))} weapon damage to enemies at full health`,
  fresh_mag: (n, v) => `The first ${FX.freshMag.hits} hits after a reload explode for ${v((k) => pct(FX.freshMag.of * k))} of the hit in ${FX.freshMag.radius} m`,
  firework_cache: (n, v) => `Opening a boon orb loads ${v((k) => s(fireworkCount(k), 'firework'))}, each dealing ${pct(FX.firework.hp)} of max health to an enemy within ${FX.firework.range} m`,
  combat_reload: (n, v) => `Using your class ability loads ${v((k) => pct(Math.min(1, FX.castReload.share * k)))} of a magazine into every weapon`,
  rally_flare: (n, v) => `Casting your super restores full health and shield and ${v((k) => pct(Math.min(1, FX.rally.refund * k)))} of your grenade and melee`,
  scrounger: (n, v) => `Picking up ammo restores ${v((k) => pct(Math.min(1, FX.scrounge.heal * k)))} health`,
  crown_detonation: (n, v) => `Precision kills explode the corpse: ${v((k) => pct(BOON_CONST.crownBlastDmg * Math.min(3, k)))} of its max health in ${BOON_CONST.crownBlastRadius} m`,
  arc_conductor: (n, v) => `Precision hits chain lightning to ${v((k) => s(Math.min(4, k), 'enemy'))} for 50% of the hit`,
  multishot: (n, v) => `Primary weapons fire ${v((k) => `+${pct(0.5 * Math.min(4, k))}`)} bullets per shot (at least +${n}). Extra bullets deal 50% damage`,
  cryo_rounds: (n, v) => `Each hit adds ${v((k) => s(k, 'slow stack'))}; 4 stacks freeze`,
  burning_rounds: (n, v) => `Hits burn for ${v((k) => pct(Math.min(1, 0.18 * k)))} of the hit per second for 3 s`,
  toxic_rounds: (n, v) => `Hits poison for ${v((k) => pct(0.12 * k))} of the hit per second for 5 s, stacking 5 times`,
  static_rounds: () => `Hits jolt for 4 s: the next hit on a jolted enemy arcs ${JOLT.dmg} damage to ${JOLT.n} neighbors within ${JOLT.r} m`,
  threadneedle_rounds: () => `Precision hits unravel for 3 s: hits on the target send ${STRAND.unravel.n} threads, ${STRAND.unravel.dmg} damage each, within ${STRAND.unravel.r} m`,
  blast_rounds: (n, v) => `Every 6th hit detonates for ${v((k) => pct(0.5 * Math.min(4, k)))} of its damage in 3 m`,
  seeker_pod: (n, v) => `${v((k) => pct(ONHIT.seeker(k)))} chance on hit to launch a missile: ${pct(RELIC.seeker.of)} of the hit in ${RELIC.seeker.radius} m`,
  deadeye_volley: (n, v) => `${RELIC.deadeye.hits} precision hits in a row call a bolt for ${v((k) => pct(RELIC.deadeye.of * k))} of the third hit`,
  death_from_above: (n, v) => `Weapon hits while airborne call lightning for ${v((k) => pct(RELIC.skyfall.of * k))} of the hit in ${RELIC.skyfall.radius} m (${secs(RELIC.skyfall.gap)} gap)`,
  giants_fall: (n, v) => `A weapon hit on a boss above ${pct(RELIC.giant.above)} health tears off ${v((k) => pct(RELIC.giant.hp * k))} of its max health (every ${secs(RELIC.giant.gap)})`,
  sentry_frame: (n, v) => `A turret deploys each wave and hits every ${secs(RELIC.sentry.gap)} for ${v((k) => pct(stacked(RELIC.sentry.hp, RELIC.sentry.step, k)))} of max health (${pct(FX.bossShare)} of that to bosses)`,
  ghost_swarm: (n, v) => `${v((k) => s(swarmCount(k), 'drone'))}, each hitting every ${secs(RELIC.swarm.gap)} for ${pct(RELIC.swarm.hp)} of max health (${pct(RELIC.swarm.hp * FX.bossShare)} to bosses)`,
  orbit_blades: (n, v) => `${v((k) => s(bladeCount(k), 'blade'))} cut everything within ${num(RELIC.blades.orbit + RELIC.blades.reach)} m every ${secs(RELIC.blades.gap)} for ${v((k) => pct(bladeHit(k)))} of max health (${v((k) => pct(bladeBossHit(k)))} to bosses)`,
  frost_nova: (n, v) => `${v((k) => pct(linearChance(RELIC.frostNova.chance, k)))} chance on kill for a frost burst: freezes and deals ${pct(RELIC.frostNova.hp)} of max health within ${RELIC.frostNova.radius} m`,
  contagion: (n, v) => `When a burning, poisoned or bleeding enemy dies, its effects spread to ${v((k) => s(RELIC.contagion.base + k, 'enemy'))} within ${RELIC.contagion.range} m`,
  apex_predator: (n, v) => `Killing an elite or boss starts a ${secs(RELIC.frenzy.secs)} frenzy: +${v((k) => pct(RELIC.frenzy.dmg * k))} weapon damage, reload time -${pct(1 - RELIC.frenzy.reload)}`,
  heavy_ordnance: (n, v) => `Heavy weapon kills scatter ${v((k) => s(RELIC.bomblets.base + k, 'bomblet'))}, each ${pct(RELIC.bomblets.hp)} of max health in ${RELIC.bomblets.radius} m`,
  seismic_knuckles: (n, v) => `Melee kills release a shockwave: ${v((k) => pct(BOON_CONST.meleeBlastDmg * Math.min(3, k)))} of the dead enemy's max health in ${BOON_CONST.meleeBlastRadius} m`,
  auto_loader: (n, v) => `Weapon kills have a ${v((k) => pct(Math.min(1, 0.12 * k)))} chance to refill the magazine from reserves`,
  ashes_to_embers: (n, v) => `Grenade, melee and super kills cut grenade and melee cooldowns by ${v((k) => pct(Math.min(0.5, 0.10 * k)))}`,
  aftershock: (n, v) => `Grenade, melee or class ability fires ${v((k) => s(aftershockCount(k), 'spark'))}, each ${pct(RELIC.aftershock.hp)} of max health`,
  bandolier: (n, v) => `Picking up ammo recharges ${v((k) => pct(Math.min(1, RELIC.bandolier.refund * k)))} of grenade, melee and class ability`,
  wake_of_fire: (n, v) => `Sprinting leaves ${secs(RELIC.wake.secs)} fire patches burning ${v((k) => pct(RELIC.wake.hp * k))} of max health per second`,
  battering_ram: (n, v) => `Sprinting into an enemy rams it for ${v((k) => pct(stacked(RELIC.ram.hp, RELIC.ram.step, k)))} of max health and a stagger (every ${secs(RELIC.ram.gap)} per enemy)`,
  aegis_burst: (n, v) => `Your shield breaking releases a ${RELIC.shieldBurst.radius} m shockwave: ${v((k) => pct(stacked(RELIC.shieldBurst.hp, RELIC.shieldBurst.step, k)))} of max health (${secs(RELIC.shieldBurst.gap)} recharge)`,
  overflow: (n, v) => `Healing past full becomes an overshield of up to ${v((k) => String(RELIC.overheal.max * k))} points for ${secs(RELIC.overheal.secs)}`,
  beacon: () => '+1 boon orb every round',
  phoenix_rite: (n, v) => `Survive ${v((k) => s(k, 'killing blow'))} per wave at 1 health`,
  heart_of_the_storm: (n, v) => `Kills arc lightning to ${v((k) => s(Math.min(6, 2 * k), 'enemy'))} for 50% of the dead enemy's max health`,
  dying_star: (n, v) => `A solar nova every ${v((k) => secs(pulseEvery({ nova: k }, 'nova')))}: ${pct(PULSES.nova.hp)} of max health within ${PULSES.nova.range} m (${pct(PULSES.nova.boss)} to bosses)`,
  stormcallers_crown: (n, v) => `Lightning strikes the nearest enemy every ${v((k) => secs(pulseEvery({ bolt: k }, 'bolt')))} for ${pct(PULSES.bolt.hp)} of max health (${pct(PULSES.bolt.boss)} to bosses)`,
  meteor_rain: (n, v) => `${RELIC.meteor.count} meteors every ${v((k) => secs(meteorEvery(k)))}, each ${pct(RELIC.meteor.hp)} of max health in ${RELIC.meteor.radius} m`,
  reapers_verdict: (n, v) => `Weapon hits instantly kill unshielded non-boss enemies below ${v((k) => pct(Math.min(BOON_CONST.cullMax, 0.12 * k)))} health`,
  hydras_maw: (n, v) => `Primary weapons fire +${v((k) => pct(0.5 * Math.min(4, 2 * k)))} bullets, and hits bounce to ${v((k) => s(Math.min(4, k), 'more enemy'))} for ${pct(BOON_CONST.ricochetDmg)}`,
  pantheon: (n, v) => `Hits burn (${v((k) => pct(0.20 * k))} of the hit per second), poison (${v((k) => pct(0.10 * k))}), add ${v((k) => s(k, 'slow stack'))} and jolt`,
  echo_of_oryx: (n, v) => `Elites you kill rise as Taken shades for ${secs(RELIC.echo.secs)} (up to ${v((k) => String(shadeCap(k)))}), hitting every ${secs(RELIC.echo.gap)} for ${pct(RELIC.echo.hp)} of max health`,
  singularity: (n, v) => `${v((k) => pct(linearChance(RELIC.singularity.chance, k)))} chance on kill for a void well that drags enemies in, then crushes for ${v((k) => pct(stacked(RELIC.singularity.hp, RELIC.singularity.step, k)))} of max health`,
  mirror_guardian: (n, v) => `Grenade, melee and super hits strike again for ${v((k) => pct(RELIC.mirror.of * k))} of the damage`,
  eternity_engine: (n, v) => `Kills during your super add ${v((k) => secs(RELIC.superExtend.secs * k))} to it`,
  aegis_of_ages: (n, v) => `Every ${v((k) => secs(wardEvery(k)))} a ward forms: it blocks the next hit and bursts for ${pct(RELIC.ward.hp)} of max health in ${RELIC.ward.radius} m`,
  fortune_of_the_nine: (n, v) => `Every boon that rolls a chance gets ${v((k) => s(k, 'extra try'))}`,
  close_quarters: (n, v) => `+${v((k) => pct(0.12 * k))} weapon damage to enemies within ${BOON_CONST.closeRange} m`,
  long_watch: (n, v) => `+${v((k) => pct(0.12 * k))} weapon damage to enemies beyond ${BOON_CONST.farRange} m`,
  executioner: (n, v) => `+${v((k) => pct(0.15 * k))} weapon damage to enemies below ${pct(BOON_CONST.execBelow)} health`,
  regrowth: (n, v) => `Regenerate ${v((k) => pct(FX.regen.per * k))} of max health per second`,
  thick_hide: (n, v) => `Take ${v((k) => pct(hyperbolic(FX.hide.per, k)))} less damage`,
  second_wind: (n, v) => `Each kill restores ${v((k) => pct(FX.secondWind.shield * k))} of max shield`,
  jagged_sights: (n, v) => `Precision hits: ${v((k) => pct(linearChance(FX.jagged.chance, k)))} chance to bleed for ${pct(FX.jagged.of)} of the hit over ${secs(FX.jagged.secs)}`,
  recycler: (n, v) => `Each hit has a ${v((k) => pct(hyperbolic(FX.recycle.per, k)))} chance to return the bullet to the magazine`,
  siphon_scope: (n, v) => `Precision hits heal ${v((k) => pct(RELIC.siphon.heal * k))} of max health (${secs(RELIC.siphon.gap)} gap)`,
  predators_focus: (n, v) => `Precision kills: +${v((k) => pct(RELIC.predator.per * k))} rate of fire and reload speed for ${secs(RELIC.predator.secs)}, up to ${RELIC.predator.max} stacks`,
  kinetic_band: (n, v) => `Every ${secs(RELIC.band.secs)} your next weapon hit explodes for ${v((k) => pct(stacked(RELIC.band.of, RELIC.band.step, k)))} of the hit in ${RELIC.band.radius} m`,
  death_sentence: (n, v) => `+${v((k) => pct(RELIC.sentence.dmg * k))} weapon damage to enemies carrying ${RELIC.sentence.need} or more statuses`,
  killing_spree: (n, v) => `${RELIC.spree.kills} kills within ${secs(RELIC.spree.window)}: +${v((k) => pct(RELIC.spree.dmg * k))} weapon damage and +${v((k) => pct(RELIC.spree.speed * k))} speed for ${secs(RELIC.spree.secs)}`,
  vanishing_act: (n, v) => `Dropping below ${pct(RELIC.vanish.below)} health turns you invisible for ${secs(RELIC.vanish.secs)} (${v((k) => secs(RELIC.vanish.cd / k))} recharge)`,
  spite_turret: (n, v) => `Being hit drops a ${secs(RELIC.spite.secs)} turret hitting every ${secs(RELIC.spite.gap)} for ${v((k) => pct(stacked(RELIC.spite.hp, RELIC.spite.step, k)))} of max health (${secs(RELIC.spite.cd)} recharge)`,
  arc_mines: (n, v) => `${v((k) => pct(linearChance(RELIC.mines.chance, k)))} chance on kill to leave a mine: ${pct(RELIC.mines.hp)} of max health in ${RELIC.mines.radius} m`,
  cataclysm_rounds: (n, v) => `Every weapon hit explodes for ${v((k) => pct(RELIC.cataclysm.of * k))} of the hit in ${RELIC.cataclysm.radius} m`,
  knife_storm: (n, v) => `Kills throw ${v((k) => s(RELIC.knives.base + RELIC.knives.step * (k - 1), 'homing blade'))}, each ${pct(RELIC.knives.hp)} of max health`,
  warminds_arsenal: (n, v) => `Turret, drones, blades and shades deal ${v((k) => `x${1 + RELIC.arsenal.mult * k}`)} damage`,
  frozen_moment: (n, v) => `Every ${v((k) => secs(RELIC.moment.secs / k))} freeze everything within ${RELIC.moment.radius} m (bosses are slowed)`,
  worm_pact: () => `Pact: kills heal ${pct(RELIC.worm.heal)}, but after ${secs(RELIC.worm.after)} without a kill you lose ${pct(RELIC.worm.drain)} of max health per second (never fatal)`,
  ritual_pact: () => 'Pact: grenade, melee and super damage x2, weapon damage x0.65',
  gamblers_pact: () => 'Pact: grenade, melee and class cooldowns are halved, but each wave one of them is locked',
  glass_pact: () => 'Pact: you deal double damage, but your max health and shield are halved',
};

/** Boons that are only a stat: their card line is the stat itself, with your total. */
const STATS = {
  dmg: { label: 'Weapon Damage', total: (t) => (1 + (t.dmg || 0)) * weaponPact(t) },
  precDmg: { label: 'Precision Damage', total: (t) => 1 + (t.precDmg || 0) },
  fireRate: { label: 'Rate of Fire', total: (t) => 1 + (t.fireRate || 0) },
  moveSpeed: { label: 'Move Speed', total: (t) => 1 + (t.moveSpeed || 0) },
  reload: { label: 'Reload Speed', total: (t) => 1 / reloadTimeMult(t) },
  hpMax: { label: 'Max Health', total: (t) => (1 + (t.hpMax || 0)) * pactHealth(t) },
  shieldMax: { label: 'Max Shield', total: (t) => shieldMult(t) },
  reserve: { label: 'Reserve Ammo', total: (t) => reserveMult(t) },
  grenadeRate: { label: 'Grenade Recharge', total: (t) => chargeMult(t, 'grenade') },
  meleeRate: { label: 'Melee Recharge', total: (t) => chargeMult(t, 'melee') },
  classRate: { label: 'Class Recharge', total: (t) => chargeMult(t, 'class') },
  superRate: { label: 'Super Recharge', total: (t) => chargeMult(t, 'super') },
};
const PLAIN = new Set(['trigger_discipline', 'fleetfoot', 'marksman', 'sharpshooter', 'quickhands', 'vitality', 'shieldwall', 'quickening', 'ammo_satchel']);

/** The stat lines "+20% Grenade Recharge (140%)" for a boon, with the totals the run would have after one more stack. */
export function statLines(id, run) {
  const b = BOON_BY_ID[id];
  const after = boonTotals({ boons: { ...run.boons, [id]: (run.boons[id] || 0) + 1 } });
  if (b.fx.ritual) return ['x0.65 Weapon Damage (' + pct(STATS.dmg.total(after)) + ')'];
  const lines = Object.entries(b.fx).filter(([k]) => STATS[k]).map(([k, per]) => `+${pct(per)} ${STATS[k].label} (${pct(STATS[k].total(after))})`);
  if (b.fx.glassPact) lines.push(`x2 Weapon Damage (${pct(STATS.dmg.total(after))})`, `x0.5 Max Health (${pct(STATS.hpMax.total(after))})`, `x0.5 Max Shield (${pct(STATS.shieldMax.total(after))})`);
  if (b.fx.gambler) for (const k of ['grenadeRate', 'meleeRate', 'classRate']) lines.push(`x2 ${STATS[k].label} (${pct(STATS[k].total(after))})`);
  return lines;
}
/** The sentence on the card for taking `id` once more (`held` stacks already). Plain stat boons have none: their stat lines say it all. */
export function boonSentence(id, held = 0) {
  if (PLAIN.has(id)) return '';
  const f = TEXT[id];
  if (!f) throw new Error(`boonSentence: no card text for ${id}`);
  const n = held + 1;
  const v = (fn) => (held > 0 && fn(n) !== fn(held) ? `${fn(n)} (from ${fn(held)})` : fn(n));
  return f(n, v);
}
/** Everything the run's boons add up to: { always: [lines], conditional: [lines] }. Boons only: no armor, mods or weapons. */
export function totalsSummary(run) {
  const t = boonTotals(run), always = [], conditional = [];
  for (const [k, S] of Object.entries(STATS)) {
    const x = S.total(t);
    if (Math.abs(x - 1) > 1e-9) always.push(`${S.label} ${pct(x)}`);
  }
  if (t.multishot) always.push(`Primary bullets +${pct(0.5 * Math.min(4, t.multishot))}`);
  if (t.burnDot) always.push(`Burn ${pct(Math.min(1, t.burnDot))} of hit per second`);
  if (t.toxic) always.push(`Poison ${pct(t.toxic)} of hit per second`);
  if (t.leech) always.push(`Heal per hit ${pct(FX.leech.hp * t.leech)} of max health`);
  if (t.evade) always.push(`Hits ignored ${pct(hyperbolic(FX.evade.per, t.evade))}`);
  if (t.plate) always.push(`Damage taken -${FX.plate.flat * t.plate} per hit`);
  if (t.airJump) always.push(`Extra air jumps ${t.airJump}`);
  if (t.hide) always.push(`Damage taken -${pct(hyperbolic(FX.hide.per, t.hide))}`);
  if (t.regen) always.push(`Regeneration ${pct(FX.regen.per * t.regen)} per second`);
  if (t.ritual) always.push('Grenade, melee and super damage x2');
  if (t.glassPact) always.push('Grenade, melee and super damage x2 (Glass Pact)');
  if (t.closeDmg) conditional.push(`Within ${BOON_CONST.closeRange} m +${pct(t.closeDmg)} damage`);
  if (t.farDmg) conditional.push(`Beyond ${BOON_CONST.farRange} m +${pct(t.farDmg)} damage`);
  if (t.execDmg) conditional.push(`Below ${pct(BOON_CONST.execBelow)} health +${pct(t.execDmg)} damage`);
  if (t.opener) conditional.push(`Full-health targets +${pct(t.opener)} damage`);
  if (t.momentum) conditional.push(`Momentum up to +${pct(t.momentum * BOON_CONST.momentumMax)} damage`);
  if (t.mark) conditional.push(`Marked targets +${pct(FX.mark.per * t.mark)} damage`);
  if (t.frenzy) conditional.push(`Frenzy +${pct(RELIC.frenzy.dmg * t.frenzy)} damage`);
  if (t.tailwind) conditional.push(`Out of combat +${pct(FX.tailwind.speed * t.tailwind)} speed`);
  if (t.banner) conditional.push(`In banner +${pct(FX.banner.dmg)} damage, +${pct(FX.banner.speed)} speed`);
  return { always, conditional };
}
