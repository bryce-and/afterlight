// U24 Roguelike Horde: boons, the run inventory, the wave scaling curve and the fair-spawn rule.
// Pure rules (no DOM, no Three.js) so tools/tests.html can check them, like js/blitz.js. Game code only calls into this file.
// Every boon is one data row. Taking a boon again stacks it: each effect value below is the amount ONE stack adds.
import { mulberry32 } from './util.js';

export const BOON_EVERY = 1;        // a boon choice after every wave (waves 1, 2, 3, ...)
export const BOON_OFFER_SIZE = 3;   // options per member
export const BOON_PICK_SECONDS = 10; // (pre-U30 wave pick timer; pickState still uses it)
export const ORB_IDLE_SECONDS = 12;  // U30 co-op: an open orb menu closes (the orb stays) after this long, so a stalled opener is not stuck in stasis
export const EXOTIC_SHARE = 0.4;         // chance a weapon option is an exotic (H37: was 0.1)
export const BOW_SHARE = 0.2;            // U38: chance the weapon option is drawn from the bows alone (they can also come up in the normal draw)

/**
 * The boon table. `fx` keys are read through boonTotals(); values are per stack.
 *  rate*    : added to a charge-speed multiplier (1 stack = 2x, 2 stacks = 3x)
 *  flag     : a yes/no effect, any stack turns it on (the `n` is still counted for strength where noted)
 */
export const BOONS = [
  // U39 Relics, commons: each has its own trigger and result. Plain stats first (kept few); the rest are triggered, with numbers in proc.js.
  { id: 'marksman', name: 'Marksman', desc: '+5% damage to everything', fx: { dmg: 0.05 } },
  { id: 'sharpshooter', name: 'Sharpshooter', desc: '+10% precision damage', fx: { precDmg: 0.10 } },
  { id: 'quickhands', name: 'Quickhands', desc: 'Reload 12% faster', fx: { reload: 0.12 } },
  { id: 'vitality', name: 'Vitality', desc: '+12% maximum health', fx: { hpMax: 0.12 } },
  { id: 'shieldwall', name: 'Shieldwall', desc: '+15% maximum shield', fx: { shieldMax: 0.15 } },
  { id: 'quickening', name: 'Quickening', desc: 'Grenade, melee, class and super all charge 20% faster', fx: { grenadeRate: 0.2, meleeRate: 0.2, classRate: 0.2, superRate: 0.2 } },
  { id: 'ammo_satchel', name: 'Ammo Satchel', desc: '+20% reserve ammo', fx: { reserve: 0.20 } },
  // on hit (a chance per bullet, lower for fast-firing guns; these can set each other off)
  { id: 'sticky_charge', name: 'Sticky Charge', desc: 'Hits may stick a bomb that bursts a moment later', fx: { sticky: 1 } },
  { id: 'serrated_edge', name: 'Serrated Edge', desc: 'Hits have a 10% chance to make the target bleed', fx: { serrate: 1 } },
  { id: 'tremor_round', name: 'Tremor Round', desc: 'Hits may set off a shockwave that staggers enemies around the target', fx: { tremor: 1 } },
  { id: 'hunters_mark', name: "Hunter's Mark", desc: 'Hits may mark the target: it takes 10% more weapon damage for 5 s', fx: { mark: 1 } },
  { id: 'static_leap', name: 'Static Leap', desc: 'Hits may leap lightning to another enemy for half the damage', fx: { leap: 1 } },
  { id: 'leech_seed', name: 'Leech Seed', desc: 'Every hit restores a little health', fx: { leech: 1 } },
  // on kill
  { id: 'gas_leak', name: 'Gas Leak', desc: 'Kills may leave a burning pool where the enemy fell', fx: { gas: 1 } },
  { id: 'ember_wisp', name: 'Ember Wisp', desc: 'Kills may call a delayed pillar of fire onto the corpse', fx: { wisp: 1 } },
  { id: 'light_mote', name: 'Light Mote', desc: 'Kills may drop a mote: pick it up to restore 8% health', fx: { mote: 1 } },
  { id: 'war_banner', name: 'War Banner', desc: 'Every 25th kill plants a banner: more damage and speed while inside its ring', fx: { banner: 1 } },
  { id: 'harvest', name: 'Harvest', desc: 'Kills have a chance to ready your grenade at once', fx: { harvest: 1 } },
  { id: 'momentum', name: 'Momentum', desc: 'Each kill gives +1% damage for 5 s, stacking to 10', fx: { momentum: 0.01 } },
  // being hit
  { id: 'evasive_weave', name: 'Evasive Weave', desc: 'A chance to ignore a hit completely (about 9% for one stack)', fx: { evade: 1 } },
  { id: 'retort', name: 'Retort', desc: 'Being hit fires sparks back at nearby enemies', fx: { retort: 1 } },
  { id: 'plating', name: 'Plating', desc: 'Every hit on you is 2 damage weaker (never below a quarter of it)', fx: { plate: 1 } },
  { id: 'last_breath', name: 'Last Breath', desc: 'Dropping below 25% health refills your shield and makes you untouchable for a moment (40 s recharge)', fx: { lastBreath: 1 }, max: 3 },
  // movement
  { id: 'strider', name: 'Strider', desc: 'One extra jump in the air', fx: { airJump: 1 }, max: 3 },
  { id: 'slingshot', name: 'Slingshot', desc: 'Jumping out of a sprint flings you forward', fx: { sling: 1 }, max: 3 },
  { id: 'comet_landing', name: 'Comet Landing', desc: 'Landing from a long fall slams the ground, hurting and staggering enemies', fx: { comet: 1 }, max: 3 },
  { id: 'rooted_grove', name: 'Rooted Grove', desc: 'Stand still for a second to heal until you move', fx: { grove: 1 } },
  { id: 'tailwind', name: 'Tailwind', desc: 'Move 15% faster after 4 s without dealing or taking damage', fx: { tailwind: 1 }, max: 3 },
  // openers and rhythm
  { id: 'first_strike', name: 'First Strike', desc: '+30% damage to enemies at full health', fx: { opener: 0.30 }, max: 3 },
  { id: 'fresh_mag', name: 'Fresh Mag', desc: 'The first 3 hits after a reload explode', fx: { freshMag: 1 }, max: 3 },
  { id: 'firework_cache', name: 'Firework Cache', desc: 'Opening a boon orb loads fireworks that seek out the next enemies you meet', fx: { firework: 1 } },
  { id: 'combat_reload', name: 'Combat Reload', desc: 'Using your class ability loads half a magazine into every weapon', fx: { castReload: 1 }, max: 2 },
  { id: 'rally_flare', name: 'Rally Flare', desc: 'Casting your super restores full health and shield and part of your grenade and melee', fx: { rally: 1 }, max: 3 },
  { id: 'scrounger', name: 'Scrounger', desc: 'Picking up ammo restores 10% health', fx: { scrounge: 1 } },
  // U40 commons
  { id: 'close_quarters', name: 'Close Quarters', desc: '+12% weapon damage within 10 m', fx: { closeDmg: 0.12 } },
  { id: 'long_watch', name: 'Long Watch', desc: '+12% weapon damage beyond 25 m', fx: { farDmg: 0.12 } },
  { id: 'trigger_discipline', name: 'Trigger Discipline', desc: '+8% rate of fire', fx: { fireRate: 0.08 } },
  { id: 'fleetfoot', name: 'Fleetfoot', desc: '+8% move speed', fx: { moveSpeed: 0.08 } },
  { id: 'executioner', name: 'Executioner', desc: '+15% weapon damage to enemies below 30% health', fx: { execDmg: 0.15 } },
  { id: 'regrowth', name: 'Regrowth', desc: 'Regenerate 0.8% max health per second', fx: { regen: 1 } },
  { id: 'thick_hide', name: 'Thick Hide', desc: 'Take 6% less damage (diminishing)', fx: { hide: 1 } },
  { id: 'second_wind', name: 'Second Wind', desc: 'Kills restore 5% shield', fx: { secondWind: 1 } },
  { id: 'jagged_sights', name: 'Jagged Sights', desc: 'Precision hits may bleed the target', fx: { jagged: 1 }, max: 3 },
  { id: 'recycler', name: 'Recycler', desc: 'Hits may return the bullet to the magazine', fx: { recycle: 1 } },
  // Rare boons: build-makers. Never in a normal orb; only a rare orb offers them. Triggered numbers are in proc.js (RELIC).
  // bullets
  { id: 'crown_detonation', name: 'Crown Detonation', desc: 'Precision kills make the corpse explode', fx: { crownBlast: 1 }, rare: true, max: 3 },
  { id: 'arc_conductor', name: 'Arc Conductor', desc: 'Precision hits chain lightning to the nearest enemy', fx: { arcChain: 1 }, rare: true, max: 3 },
  { id: 'multishot', name: 'Multishot', desc: 'Primary weapons fire 50% more bullets per shot (at least +1). Extra bullets deal half damage', fx: { multishot: 1 }, rare: true, max: 4 },
  { id: 'cryo_rounds', name: 'Cryo Rounds', desc: 'Hits build slow on enemies; four stacks freeze them', fx: { cryo: 1 }, rare: true, max: 3 },
  { id: 'burning_rounds', name: 'Burning Rounds', desc: 'Hits set enemies burning for 3 s (18% of the hit per second)', fx: { burnDot: 0.18 }, rare: true, max: 3 },
  { id: 'toxic_rounds', name: 'Toxic Rounds', desc: 'Hits poison enemies for 5 s (12% of the hit per second, stacking)', fx: { toxic: 0.12 }, rare: true, max: 3 },
  { id: 'static_rounds', name: 'Static Rounds', desc: 'Hits jolt enemies: the next hit on a jolted enemy arcs lightning to its neighbors', fx: { staticJolt: 1 }, rare: true, max: 1 },
  { id: 'threadneedle_rounds', name: 'Threadneedle Rounds', desc: 'Precision hits unravel the target', fx: { unravelCrit: 1 }, rare: true, max: 1 },
  { id: 'blast_rounds', name: 'Blast Rounds', desc: 'Every 6th hit detonates for 50% of its damage in 3 m', fx: { blastRounds: 1 }, rare: true, max: 3 },
  { id: 'seeker_pod', name: 'Seeker Pod', desc: 'Hits may launch a homing missile at the target', fx: { seeker: 1 }, rare: true, max: 3 },
  { id: 'deadeye_volley', name: 'Deadeye Volley', desc: 'Three precision hits in a row call down a golden bolt worth twice the third hit', fx: { deadeye: 1 }, rare: true, max: 3 },
  { id: 'death_from_above', name: 'Death from Above', desc: 'Weapon hits while airborne call lightning onto the target', fx: { skyfall: 1 }, rare: true, max: 3 },
  { id: 'giants_fall', name: "Giant's Fall", desc: 'A weapon hit on a boss above half health tears 2% off it (once every 3 s)', fx: { giant: 1 }, rare: true, max: 3 },
  // allies and things that circle you
  { id: 'sentry_frame', name: 'Sentry Frame', desc: 'A turret deploys beside you each wave and shoots for you. Its kills set off your on-kill boons', fx: { sentry: 1 }, rare: true, max: 3 },
  { id: 'ghost_swarm', name: 'Ghost Swarm', desc: 'Two drones circle you and shoot nearby enemies (one more per stack)', fx: { swarm: 1 }, rare: true, max: 3 },
  { id: 'orbit_blades', name: 'Orbit Blades', desc: 'Blades whirl around you and cut everything close (each stack adds a blade and damage)', fx: { blades: 1 }, rare: true, max: 3 },
  // kills
  { id: 'frost_nova', name: 'Frost Nova', desc: 'Kills may burst into frost, freezing enemies nearby', fx: { frostNova: 1 }, rare: true, max: 3 },
  { id: 'contagion', name: 'Contagion', desc: 'When an enemy your boons set burning, poisoned or bleeding dies, it passes that on to others nearby', fx: { contagion: 1 }, rare: true, max: 3 },
  { id: 'apex_predator', name: 'Apex Predator', desc: 'Killing an elite or a boss starts a 10 s frenzy: +30% weapon damage and faster reloads', fx: { frenzy: 1 }, rare: true, max: 3 },
  { id: 'heavy_ordnance', name: 'Heavy Ordnance', desc: 'Heavy weapon kills scatter bomblets around the corpse', fx: { bomblets: 1 }, rare: true, max: 3 },
  { id: 'seismic_knuckles', name: 'Seismic Knuckles', desc: 'Melee kills release a shockwave', fx: { meleeBlast: 1 }, rare: true, max: 3 },
  { id: 'auto_loader', name: 'Auto-Loader', desc: 'Weapon kills have a 12% chance to refill the whole magazine from reserves', fx: { killReload: 0.12 }, rare: true, max: 3 },
  { id: 'ashes_to_embers', name: 'Ashes to Embers', desc: 'Grenade, melee and super kills cut grenade and melee cooldowns by 10%', fx: { abilityRefund: 0.10 }, rare: true, max: 3 },
  // abilities, movement, defense, orbs
  { id: 'aftershock', name: 'Aftershock', desc: 'Using a grenade, melee or class ability fires sparks at nearby enemies', fx: { aftershock: 1 }, rare: true, max: 3 },
  { id: 'bandolier', name: 'Bandolier', desc: 'Picking up ammo recharges 25% of your grenade, melee and class ability', fx: { bandolier: 1 }, rare: true, max: 3 },
  { id: 'wake_of_fire', name: 'Wake of Fire', desc: 'Sprinting leaves a trail of fire behind you', fx: { wake: 1 }, rare: true, max: 3 },
  { id: 'battering_ram', name: 'Battering Ram', desc: 'Sprinting into an enemy rams it: heavy damage and a stagger', fx: { ram: 1 }, rare: true, max: 3 },
  { id: 'aegis_burst', name: 'Aegis Burst', desc: 'When your shield breaks, a shockwave tears into enemies around you (6 s recharge)', fx: { shieldBurst: 1 }, rare: true, max: 3 },
  { id: 'overflow', name: 'Overflow', desc: 'Healing past full health becomes an overshield', fx: { overheal: 1 }, rare: true, max: 2 },
  { id: 'beacon', name: 'Beacon', desc: '+1 boon orb every round', fx: { dropExtra: 1 }, rare: true, max: 1 },
  // U40 rares
  { id: 'siphon_scope', name: 'Siphon Scope', desc: 'Precision hits heal you', fx: { siphon: 1 }, rare: true, max: 3 },
  { id: 'predators_focus', name: "Predator's Focus", desc: 'Precision kills speed up your fire and reloads', fx: { predator: 1 }, rare: true, max: 3 },
  { id: 'kinetic_band', name: 'Kinetic Band', desc: 'Now and then a weapon hit explodes hard', fx: { band: 1 }, rare: true, max: 3 },
  { id: 'death_sentence', name: 'Death Sentence', desc: 'Enemies with two of your statuses take more damage', fx: { sentence: 1 }, rare: true, max: 3 },
  { id: 'killing_spree', name: 'Killing Spree', desc: 'Quick kills start a spree of damage and speed', fx: { spree: 1 }, rare: true, max: 3 },
  { id: 'vanishing_act', name: 'Vanishing Act', desc: 'Low health turns you invisible', fx: { vanish: 1 }, rare: true, max: 3 },
  { id: 'spite_turret', name: 'Spite Turret', desc: 'Being hit drops a small turret', fx: { spite: 1 }, rare: true, max: 3 },
  { id: 'arc_mines', name: 'Arc Mines', desc: 'Kills may leave an arc mine', fx: { mines: 1 }, rare: true, max: 3 },
  // H30b: exotic boons. Never in a normal orb; a boss kill always leaves a boss orb that offers three of them. Each stacks up to `max`.
  { id: 'phoenix_rite', name: 'Phoenix Rite', desc: 'Once per wave, survive a killing blow at 1 health', fx: { phoenix: 1 }, exotic: true, max: 3 },
  { id: 'heart_of_the_storm', name: 'Heart of the Storm', desc: 'Kills arc lightning to 2 nearby enemies for half the dead enemy\'s health', fx: { stormKill: 2 }, exotic: true, max: 3 },
  { id: 'dying_star', name: 'Dying Star', desc: 'A solar nova bursts from you every 8 s: 25% of nearby enemies\' health (1.5% for bosses)', fx: { nova: 1 }, exotic: true, max: 3 },
  { id: 'stormcallers_crown', name: "Stormcaller's Crown", desc: 'Every 3 s lightning strikes the nearest enemy for 30% of its health (1% for bosses)', fx: { bolt: 1 }, exotic: true, max: 3 },
  { id: 'meteor_rain', name: 'Meteor Rain', desc: 'Every 12 s meteors crash down on enemies around you', fx: { meteor: 1 }, exotic: true, max: 3 },
  { id: 'reapers_verdict', name: "Reaper's Verdict", desc: 'Your weapon hits instantly kill unshielded non-boss enemies below 12% health', fx: { cull: 0.12 }, exotic: true, max: 2 },
  { id: 'hydras_maw', name: "Hydra's Maw", desc: 'Primary weapons fire two stacks of Multishot, and bullets bounce to a second enemy', fx: { multishot: 2, ricochet: 1 }, exotic: true, max: 2 },
  { id: 'pantheon', name: 'Pantheon of Elements', desc: 'Hits burn, poison, slow toward a freeze and jolt', fx: { burnDot: 0.20, toxic: 0.10, cryo: 1, staticJolt: 1 }, exotic: true, max: 2 },
  { id: 'echo_of_oryx', name: 'Echo of Oryx', desc: 'Elites you kill rise as Taken shades and fight for you for 18 s', fx: { echo: 1 }, exotic: true, max: 2 },
  { id: 'singularity', name: 'Singularity', desc: 'Kills may collapse into a void well that drags enemies in and crushes them', fx: { singularity: 1 }, exotic: true, max: 3 },
  { id: 'mirror_guardian', name: 'Mirror Guardian', desc: 'Your grenade, melee and super hits strike a second time for 40% of the damage', fx: { mirror: 1 }, exotic: true, max: 2 },
  { id: 'eternity_engine', name: 'Eternity Engine', desc: 'Kills during your super add time to it', fx: { superExtend: 1 }, exotic: true, max: 3 },
  { id: 'aegis_of_ages', name: 'Aegis of Ages', desc: 'Every 15 s a ward forms: it blocks the next hit completely and bursts outward', fx: { ward: 1 }, exotic: true, max: 3 },
  { id: 'fortune_of_the_nine', name: 'Fortune of the Nine', desc: 'Every boon that rolls a chance gets a second try', fx: { fortune: 1 }, exotic: true, max: 2 },
  // U40 exotics
  { id: 'cataclysm_rounds', name: 'Cataclysm Rounds', desc: 'Every weapon hit explodes', fx: { cataclysm: 1 }, exotic: true, max: 2 },
  { id: 'knife_storm', name: 'Knife Storm', desc: 'Kills throw homing blades', fx: { knives: 1 }, exotic: true, max: 3 },
  { id: 'warminds_arsenal', name: "Warmind's Arsenal", desc: 'Your allies hit much harder', fx: { arsenal: 1 }, exotic: true, max: 2 },
  { id: 'frozen_moment', name: 'Frozen Moment', desc: 'Time and again everything around you freezes', fx: { moment: 1 }, exotic: true, max: 2 },
  // pacts: a large gain with a real price
  { id: 'worm_pact', name: 'Worm Pact', desc: 'Pact: +60% weapon damage and kills heal you, but go without a kill and the worm feeds', fx: { worm: 1, dmg: 0.6 }, exotic: true, max: 1, pact: true },
  { id: 'ritual_pact', name: 'Ritual Pact', desc: 'Pact: grenade, melee and super damage doubled, weapon damage -35%', fx: { ritual: 1 }, exotic: true, max: 1, pact: true },
  { id: 'glass_pact', name: 'Glass Pact', desc: 'Pact: you deal double damage, but your maximum health and shield are halved', fx: { glassPact: 1 }, exotic: true, max: 1, pact: true },
  { id: 'gamblers_pact', name: "Gambler's Pact", desc: 'Pact: grenade, melee and class cooldowns are halved, but each wave one of them is locked', fx: { gambler: 1 }, exotic: true, max: 1, pact: true },
];
export const BOON_BY_ID = Object.fromEntries(BOONS.map((b) => [b.id, b]));
/** 'common', 'rare' or 'exotic'. */
export const boonTier = (b) => (b.exotic ? 'exotic' : b.rare ? 'rare' : 'common');
export const STACK_CAP = 5; // a boon with no `max` of its own can be held this many times
/** How many stacks of a boon can be held (a `max` on the row, otherwise STACK_CAP; 1 means single use). */
export const boonMax = (id) => BOON_BY_ID[id]?.max ?? STACK_CAP;
/** Can another stack of this boon still do something? Single-use and capped boons drop out of offers once held to their max. */
export const boonOpen = (run, id) => (run?.boons?.[id] || 0) < boonMax(id);
const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
/** U31 /give: a boon by id or name. Exact first, then a unique prefix, then a unique substring. Returns { boon } or { error } (error is null when nothing matched). */
export function findBoon(text) {
  const q = norm(text);
  if (!q) return { error: null };
  const exact = BOONS.find((b) => norm(b.id) === q || norm(b.name) === q);
  if (exact) return { boon: exact };
  for (const test of [(n) => n.startsWith(q), (n) => n.includes(q)]) {
    const hits = BOONS.filter((b) => test(norm(b.id)) || test(norm(b.name)));
    if (hits.length === 1) return { boon: hits[0] };
    if (hits.length > 1) return { error: `Which boon? ${hits.slice(0, 6).map((b) => b.id).join(', ')}${hits.length > 6 ? ', ...' : ''}` };
  }
  return { error: null };
}

/** Fixed numbers the effect code reads (not per stack). Kept here so tuning never touches game code. */
export const BOON_CONST = {
  momentumMax: 10, momentumSecs: 5,      // Momentum: stacks of kill bonus, and how long each lasts
  ricochetDmg: 0.30, ricochetRange: 9,    // Hydra's Maw: bounce damage fraction and search radius (m)
  crownBlastRadius: 4, crownBlastDmg: 0.6, // Crown Detonation: radius (m) and fraction of the kill's damage
  meleeBlastRadius: 5, meleeBlastDmg: 0.5, // Seismic Knuckles
  cullMax: 0.30,                          // Reaper's Verdict never reaches higher than this health fraction
  reloadFloor: 0.25,                      // reload time never below 25%
  closeRange: 10, farRange: 25, execBelow: 0.3, // U40: Close Quarters, Long Watch, Executioner
};

// ---------- the run inventory ----------
/** A fresh run inventory: boons (id to stack count), swapped weapons (slot to { name, exotic }), and the picks made. */
export const newBoonRun = () => ({ boons: {}, weapons: {}, picks: 0 });
/** Resets the run inventory in place (death, clear or a new run). Caches never touch it. */
export function resetBoonRun(run) { run.boons = {}; run.weapons = {}; run.picks = 0; return run; }
export const boonCount = (run, id) => run.boons[id] || 0;
export const totalBoons = (run) => Object.values(run.boons).reduce((a, n) => a + n, 0);

/** Adds one stack of a boon. Returns the new stack count. Throws on an unknown id. */
export function addBoon(run, id) {
  if (!BOON_BY_ID[id]) throw new Error(`addBoon: no boon called ${id}`);
  run.boons[id] = (run.boons[id] || 0) + 1;
  run.picks++;
  return run.boons[id];
}
/** Swaps the weapon in a slot for the rest of the run. */
export function swapWeapon(run, slot, name, exotic = false) {
  if (!slot || !name) throw new Error('swapWeapon: needs a slot and a weapon name');
  run.weapons[slot] = { name, exotic: !!exotic };
  run.picks++;
  return run.weapons[slot];
}

/**
 * Sums every effect over the run's stacks: { grenadeRate: 2, ... }. Missing effects are 0.
 * Use the helpers below for the numbers the game actually multiplies by.
 */
export function boonTotals(run) {
  const t = {};
  for (const [id, n] of Object.entries(run.boons)) {
    const b = BOON_BY_ID[id];
    if (!b) continue;
    for (const [k, v] of Object.entries(b.fx)) t[k] = (t[k] || 0) + v * n;
  }
  return t;
}
const g = (t, k) => t[k] || 0;
/** The multiplier each charge runs at: 1 with no boon, 1.2 with one Quickening. Gambler's Pact doubles grenade, melee and class. */
export const chargeMult = (t, kind) => (1 + g(t, `${kind}Rate`)) * (kind !== 'super' && g(t, 'gambler') ? 2 : 1);
export const reserveMult = (t) => 1 + g(t, 'reserve');
/** Glass Pact: damage dealt and the health and shield it leaves you. */
export const pactDamage = (t) => (g(t, 'glassPact') ? 2 : 1);
/** U40 Ritual Pact: abilities double, weapons lose a share. */
export const weaponPact = (t) => pactDamage(t) * (g(t, 'ritual') ? 0.65 : 1);
export const abilityPact = (t) => pactDamage(t) * (g(t, 'ritual') ? 2 : 1);
export const pactHealth = (t) => (g(t, 'glassPact') ? 0.5 : 1);
/** U38 timed exotics: Dying Star and Stormcaller's Crown. `hp` and `boss` are shares of the target's maximum health. */
export const PULSES = {
  nova: { secs: 8, range: 9, targets: 24, hp: 0.25, boss: 0.015, element: 'solar' },
  bolt: { secs: 3, range: 22, targets: 1, hp: 0.30, boss: 0.01, element: 'arc' },
};
/** Seconds between pulses: each stack past the first fires them more often (2 stacks = half the wait). 0 when not held. */
export const pulseEvery = (t, kind) => (g(t, kind) > 0 ? PULSES[kind].secs / g(t, kind) : 0);
export const pulseDamage = (kind, maxHp, boss) => maxHp * (boss ? PULSES[kind].boss : PULSES[kind].hp);
/** Reaper's Verdict: does a weapon hit finish this enemy (health left `frac`, 0-1)? Never a boss or a shielded enemy. */
export const cullable = (t, frac, boss = false, shield = 0) => !boss && !(shield > 0) && frac > 0 && frac < Math.min(BOON_CONST.cullMax, g(t, 'cull'));
/** Reload time multiplier: 20% faster per stack as a rate, never below the floor. */
export const reloadTimeMult = (t) => Math.max(BOON_CONST.reloadFloor, 1 / (1 + g(t, 'reload')));
export const shieldMult = (t) => (1 + g(t, 'shieldMax')) * pactHealth(t);
/** Multishot: bullets per trigger pull for a gun that fires `base`. Each stack adds half the base (at least 1); 4 stacks at most. `extra` are the bullets past the base, which deal MULTISHOT_EXTRA_DMG of a normal bullet. */
export const MULTISHOT_EXTRA_DMG = 0.5, MULTISHOT_MAX_STACKS = 4;
export function shotCount(t, base = 1) {
  const n = Math.min(MULTISHOT_MAX_STACKS, Math.round(g(t, 'multishot')));
  const extra = n > 0 ? n * Math.max(1, Math.ceil(base * 0.5)) : 0;
  return { total: base + extra, extra };
}
/** Extra boon orbs a round from Beacon (never more than +1). */
export const extraDrops = (t) => Math.min(1, Math.round(g(t, 'dropExtra')));

/**
 * The outgoing damage multiplier for one weapon hit. `ctx`: { crit, targetFrac (target health 0-1), momentumStacks }.
 * Additive terms share one bonus, so many stacks grow it linearly; Glass Pact doubles the result.
 */
export function damageMult(t, ctx = {}) {
  let bonus = g(t, 'dmg');
  if (ctx.dist != null && ctx.dist <= BOON_CONST.closeRange) bonus += g(t, 'closeDmg');
  if (ctx.dist != null && ctx.dist >= BOON_CONST.farRange) bonus += g(t, 'farDmg');
  if (ctx.targetFrac != null && ctx.targetFrac < BOON_CONST.execBelow) bonus += g(t, 'execDmg');
  if (ctx.crit) bonus += g(t, 'precDmg');
  if (ctx.targetFrac != null && ctx.targetFrac >= 0.99) bonus += g(t, 'opener');
  bonus += g(t, 'momentum') * Math.min(BOON_CONST.momentumMax, ctx.momentumStacks || 0);
  return (1 + bonus) * weaponPact(t);
}

// ---------- the offer ----------
/**
 * H30b: one orb's offer: BOON_OFFER_SIZE different buffs, then ONE weapon swap, so every orb carries a swap (when `weaponPool` has anything).
 * A normal orb draws common boons; a `rare` orb draws rare ones; a `boss` orb (left by a boss kill) draws exotic ones and its swap is always
 * an exotic weapon when one exists. A rare or boss orb that runs short falls back down the tiers. A boon held to its `max` is left out.
 * `held`: the run's boon stacks. The weapon is the last card, so the timeout pick (the first option) never swaps a weapon unasked.
 */
export function rollOffer(rnd = Math.random, weaponPool = [], size = BOON_OFFER_SIZE, { held = {}, boss = false, rare = false } = {}) {
  const open = (b) => (held[b.id] || 0) < boonMax(b.id);
  const take = (arr, n) => { const a = [...arr], r = []; while (a.length && r.length < n) r.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return r; };
  const tier = (t) => BOONS.filter((b) => boonTier(b) === t && open(b));
  const order = boss ? ['exotic', 'rare', 'common'] : rare ? ['rare', 'common'] : ['common'];
  const picked = [];
  for (const t of order) if (picked.length < size) picked.push(...take(tier(t), size - picked.length));
  const out = picked.map((b) => ({ kind: 'boon', id: b.id }));
  if (weaponPool.length) {
    const ex = weaponPool.filter((w) => w.exotic), leg = weaponPool.filter((w) => !w.exotic);
    const from = ex.length && (boss || !leg.length || rnd() < EXOTIC_SHARE) ? ex : leg.length ? leg : ex;
    const bows = from.filter((w) => w.bow), group = bows.length && rnd() < BOW_SHARE ? bows : from;
    const w = group[Math.floor(rnd() * group.length)];
    out.push({ kind: 'weapon', slot: w.slot, name: w.name, exotic: !!w.exotic });
  }
  return out;
}
/** Each member rolls separately, so teammates get different offers. `members`: array of ids; returns { id: offer }. */
export function rollOffers(members, rnd = Math.random, weaponPool = [], opts = {}) {
  return Object.fromEntries(members.map((m) => [m, rollOffer(rnd, weaponPool, BOON_OFFER_SIZE, opts)]));
}
/** Which option is taken on timeout: the first that is not a pact (a trade-off is never taken unasked). */
export const autoPick = (offer) => { if (!offer?.length) throw new Error('autoPick: empty offer'); return Math.max(0, offer.findIndex((o) => !BOON_BY_ID[o.id]?.pact)); };
/** Applies an offer option to the run. Returns the option applied. */
export function applyOption(run, option) {
  if (option.kind === 'boon') addBoon(run, option.id);
  else if (option.kind === 'weapon') swapWeapon(run, option.slot, option.name, option.exotic);
  else throw new Error(`applyOption: unknown option kind ${option.kind}`);
  return option;
}
/** Kept for old callers: U30 removed the wave-clear boon, so no wave ever earns a pick by clearing. Boons come from drops (below). */
export const boonDue = () => false;

// ---------- U30 boon drops: orbs left by kills (Risk of Rain style) ----------
/** A flat number of common orbs a round, however many enemies or Guardians there are: 2 for the first three waves, then 3 for good. Beacon adds at most 1. */
export const ORB_BUDGET = { base: 2, late: 3, lateFrom: 4 };
export const orbBudget = (wave = 1) => (wave >= ORB_BUDGET.lateFrom ? ORB_BUDGET.late : ORB_BUDGET.base);
export const DROP_ELITE_WEIGHT = 2.5; // an elite or major kill is this much likelier to drop an orb than a grunt
/** Rare orbs: each round has a flat `chance` of holding one, whatever its size (about one every other round). */
export const RARE_DROP = { chance: 0.5 };
/** A round's drop plan: `left` common orbs still to drop over `remaining` expected kills, and `rareLeft` rare ones that may. */
export const newDropPlan = (enemyCount, extra = 0, wave = 1, rnd = Math.random) => ({ left: orbBudget(wave) + extra, rareLeft: rnd() < RARE_DROP.chance ? 1 : 0, remaining: Math.max(1, enemyCount), seq: 0 });
/**
 * Called after shouldDropBoon for a kill that left no common orb: does it leave the round's rare one? Spread over the kills the common
 * orbs don't need, leaning toward elites; forced once every kill left is spoken for, so a round that rolled one doesn't lose it.
 */
export function shouldDropRare(plan, weight = 1, rnd = Math.random) {
  if (!plan || plan.rareLeft <= 0) return false;
  const free = plan.remaining - plan.left + 1; // kills, this one included, that can carry it
  if (free > 1 && rnd() >= weight / free) return false;
  plan.rareLeft--;
  return true;
}
/**
 * Called once per kill by whoever decides (solo, or the host). Returns true if this kill drops an orb. Spreads the budget over the
 * round's kills, leans toward elites, and always drops once the kills left only just cover the orbs left (so a round never ends short).
 */
export function shouldDropBoon(plan, weight = 1, rnd = Math.random) {
  if (!plan || plan.left <= 0) { if (plan) plan.remaining = Math.max(0, plan.remaining - 1); return false; }
  const p = plan.remaining <= plan.left ? 1 : Math.min(1, (plan.left / plan.remaining) * weight);
  plan.remaining = Math.max(0, plan.remaining - 1);
  if (rnd() < p) { plan.left--; plan.seq++; return true; }
  return false;
}
/** The offer for one orb is seeded from the drop id and the player's slot, so a reopened or reconnected orb shows the same three choices. */
export const offerSeed = (wave, dropId, playerIdx) => ((wave * 7919 + dropId * 104729 + playerIdx * 1299709 + 0x9e3779b9) >>> 0);
/** Same as rollOffer but from the drop's seed. */
export const rollOrbOffer = (seed, weaponPool = [], opts = {}) => rollOffer(mulberry32(seed), weaponPool, BOON_OFFER_SIZE, opts);
/** H30b: a boss kill's orb id ends in 99 (regular orbs count up from 1, never past 33). */
export const BOSS_ORB_SLOT = 99, RARE_ORB_SLOT = 90; // a rare orb's id ends in 90
export const isBossOrb = (id) => id % 100 === BOSS_ORB_SLOT;
export const orbTier = (id) => (isBossOrb(id) ? 'exotic' : id % 100 === RARE_ORB_SLOT ? 'rare' : 'common');

/**
 * The host's wave-break timer for the pick. `picked`: Set of member ids who have picked. Counts down once per update.
 * Returns { done, remaining, timedOut: [ids] } (timedOut members are auto-picked by the caller when the timer ends).
 */
export function pickState(members, picked, elapsed, limit = BOON_PICK_SECONDS) {
  const waiting = members.filter((m) => !picked.has(m));
  const ended = elapsed >= limit;
  return { done: !waiting.length || ended, remaining: Math.max(0, limit - elapsed), timedOut: ended ? waiting : [] };
}

// ---------- enemy scaling (data, tuned with playcheck) ----------
/** Per wave past 1: more enemies, tougher enemies, harder hits; bosses grow faster. Caps stop it running away. */
export const HORDE_SCALE = {
  countPerWave: 0.035, countMax: 2.2,
  hpPerWave: 0.06, hpMax: 4,
  dmgPerWave: 0.02, dmgMax: 1.6,
  bossHpPerWave: 0.02, bossHpMax: 1.6, // H35b: bosses use this curve alone (game.js divides out the normal hp curve)
};
/**
 * Roguelike Endless: the same start as Horde, but nothing levels off. Past wave 30 the slopes steepen, because boons stack without end
 * and a flat curve would let a long run coast. Only the enemy count is capped (frame rate); health, damage and boss health keep rising.
 */
export const ENDLESS_SCALE = {
  countPerWave: 0.04, countMax: 3.5,
  hpPerWave: 0.07, hpMax: Infinity,
  dmgPerWave: 0.025, dmgMax: Infinity,
  bossHpPerWave: 0.03, bossHpMax: Infinity,
};
/** The multipliers for a wave (1-based): { count, hp, dmg, bossHp }. Wave 1 is exactly 1 for all four. */
export function waveScale(wave, S = HORDE_SCALE) {
  const w = Math.max(0, wave - 1);
  return {
    count: Math.min(S.countMax, 1 + S.countPerWave * w),
    hp: Math.min(S.hpMax, 1 + S.hpPerWave * w),
    dmg: Math.min(S.dmgMax, 1 + S.dmgPerWave * w),
    bossHp: Math.min(S.bossHpMax, 1 + S.bossHpPerWave * w),
  };
}

// ---------- fair spawns ----------
/** Distances (m): nothing spawns closer than these. */
export const SPAWN_RULES = { suicideFromPlayer: 15, enemyFromPlayer: 15, playerFromSuicide: 15, playerFromEnemy: 8 };
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
/** Is point `p` {x,z} a fair spot for an enemy to appear? `players`: living players' positions. `suicide`: the spawning unit is a suicide unit. */
export function enemySpotOk(p, players, suicide, R = SPAWN_RULES) {
  const min = suicide ? R.suicideFromPlayer : R.enemyFromPlayer;
  return players.every((q) => d2(p, q) >= min * min);
}
/** Is point `p` {x,z} a fair spot for a player to appear? `enemies`: [{x,z,suicide}] living enemies. */
export function playerSpotOk(p, enemies, R = SPAWN_RULES) {
  return enemies.every((e) => d2(p, e) >= (e.suicide ? R.playerFromSuicide : R.playerFromEnemy) ** 2);
}
/**
 * Picks the first fair candidate from a shuffled list; when none is fair, the one farthest from the nearest threat (never fails).
 * `fair(p)` is enemySpotOk or playerSpotOk bound to the current state; `score(p)` is the distance to the nearest threat.
 */
export function pickFairSpot(candidates, fair, score, rnd = Math.random) {
  if (!candidates.length) throw new Error('pickFairSpot: no candidates');
  const order = [...candidates].sort(() => rnd() - 0.5);
  const ok = order.find(fair);
  if (ok) return ok;
  return order.reduce((best, p) => (score(p) > score(best) ? p : best), order[0]);
}
/** The distance (m) from p to the nearest of `things` ({x,z}); Infinity when there are none. */
export const nearestDist = (p, things) => things.reduce((m, q) => Math.min(m, Math.sqrt(d2(p, q))), Infinity);

/** Deterministic candidate ring for tests and the game: `n` points around (cx,cz) between r0 and r1, from a seed. */
export function ringCandidates(cx, cz, r0, r1, n, seed = 1) {
  const rng = mulberry32(seed), out = [];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, r = r0 + rng() * (r1 - r0);
    out.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  return out;
}
