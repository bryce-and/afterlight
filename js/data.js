import { CLASS_BASE } from './armor.js';
// ---------- Elements & rarity ----------
// `symbol`: inner SVG markup (viewBox 0 0 64 64, filled with currentColor) for icons and the HUD.
export const ELEMENTS = {
  kinetic: { id: 'kinetic', name: 'Kinetic', color: '#dfe6ee', hex: 0xdfe6ee, symbol: '<path d="M32 6 54 28 32 58 10 28z" fill-opacity="0.25"/><path d="M32 6 54 28 32 58 10 28zm0 10L18 29l14 19 14-19z"/>' },
  solar: { id: 'solar', name: 'Solar', color: '#ff8b2b', hex: 0xff8b2b, symbol: '<circle cx="32" cy="32" r="11"/><path d="M32 2l4 13h-8zM32 62l-4-13h8zM2 32l13-4v8zM62 32l-13 4v-8zM11 11l12 6-6 6zM53 53l-12-6 6-6zM53 11l-6 12-6-6zM11 53l6-12 6 6z"/>' },
  arc: { id: 'arc', name: 'Arc', color: '#5fd3ff', hex: 0x5fd3ff, symbol: '<path d="M38 2 12 36h16l-6 26 30-36H36z"/>' },
  void: { id: 'void', name: 'Void', color: '#b07cff', hex: 0xb07cff, symbol: '<path d="M32 4a28 28 0 1 0 0.1 0zm0 8a20 20 0 1 1-0.1 0z"/><path d="M32 18 46 42H18z"/>' },
  stasis: { id: 'stasis', name: 'Stasis', color: '#4d88ff', hex: 0x4d88ff, symbol: '<path d="M32 2 40 20 32 30 24 20zM32 62 24 44 32 34 40 44zM6 17l19 3 5 11-12-1zM58 47l-19-3-5-11 12 1zM6 47l11-15h12l-8 10zM58 17 47 32H35l8-10z"/>' },
  strand: { id: 'strand', name: 'Strand', color: '#35e366', hex: 0x35e366, symbol: '<path d="M32 4c10 8 10 20 0 28-10-8-10-20 0-28zm0 6c-4 6-4 12 0 16 4-4 4-10 0-16z"/><path d="M8 50c3-12 14-18 24-18-2 12-12 20-24 18zm6-4c8 0 13-4 15-10-6 1-12 4-15 10z"/><path d="M56 50c-12 2-22-6-24-18 10 0 21 6 24 18zm-6-4c-3-6-9-9-15-10 2 6 7 10 15 10z"/>' },
  // U27: the Prismatic subclass's own colour (its abilities keep their elements; this is the subclass, the meters and the unlock card)
  prismatic: { id: 'prismatic', name: 'Prismatic', color: '#ff9be8', hex: 0xff9be8, symbol: '<path d="M32 4 58 52H6z" fill-opacity="0.25"/><path d="M32 4 58 52H6zm0 14L17 44h30z"/><path d="M32 26v12"/>' },
};
// Energy elements a non-exotic weapon can roll (Kinetic is primary-only).
export const ENERGY = ['solar', 'arc', 'void', 'stasis', 'strand'];
// Enemy shields stay Light elements until Darkness (U17).
export const SHIELD_ELEMENTS = ['solar', 'arc', 'void', 'stasis', 'strand']; // U22: Darkness Captains carry Stasis or Strand shields

export const RARITIES = [
  { id: 'common', name: 'Common', color: '#c9ced4', hex: 0xc9ced4, perks: 0, mult: 1.0 },
  { id: 'uncommon', name: 'Uncommon', color: '#45b764', hex: 0x45b764, perks: 1, mult: 1.04 },
  { id: 'rare', name: 'Rare', color: '#4d8fe0', hex: 0x4d8fe0, perks: 2, mult: 1.08 },
  { id: 'legendary', name: 'Legendary', color: '#a066ea', hex: 0xa066ea, perks: 3, mult: 1.13 },
  { id: 'exotic', name: 'Exotic', color: '#f4c542', hex: 0xf4c542, perks: 2, mult: 1.3 },
];
export const rarityIndex = (id) => RARITIES.findIndex((r) => r.id === id);

// ---------- Slots ----------
export const WEAPON_SLOTS = ['primary', 'special', 'heavy'];
// U27: the class item (Hunter cloak, Titan mark, Warlock bond) is the fifth armor piece. Every armor slot list goes through ARMOR_SLOTS.
export const ARMOR_SLOTS = ['helmet', 'arms', 'chest', 'legs', 'classitem'];
export const SLOTS = [...WEAPON_SLOTS, ...ARMOR_SLOTS];
export const AMMO = {
  primary: { name: 'Primary', color: '#f2f4f7', hex: 0xf2f4f7 },
  special: { name: 'Special', color: '#3fd17a', hex: 0x3fd17a },
  heavy: { name: 'Heavy', color: '#a66bff', hex: 0xa66bff },
};
export const SLOT_NAMES = {
  primary: 'Primary', special: 'Special', heavy: 'Heavy',
  helmet: 'Helmet', arms: 'Gauntlets', chest: 'Chest Armor', legs: 'Leg Armor', classitem: 'Class Item',
};
/** U27: what the class item is called for each class. */
export const CLASS_ITEM_NAMES = { vanguard: 'Mark', stalker: 'Cloak', arcanist: 'Bond' };
/** A slot's display name; the class item is named for its class (Cloak, Mark, Bond). */
export const slotName = (slot, classId) => (slot === 'classitem' && CLASS_ITEM_NAMES[classId]) || SLOT_NAMES[slot] || slot;

// ---------- Weapon archetypes ----------
// H3: Auto Rifles 600 to 650 RPM, Fusion Rifles 70 to 80, SMG range 20 to 15 m, Shotguns 23 to 22 damage
// with a smaller point-blank bonus (1.3 to 1.15) and range 12 to 9 m, heavy weapons +10% damage.
export const ARCHETYPES = {
  auto: { id: 'auto', name: 'Auto Rifle', slot: 'primary', dmg: 15, rpm: 650, mode: 'auto', mag: 34, reload: 1.9, spread: 0.028, ads: 0.0038, zoom: 1.35, prec: 1.6, range: 38, recoil: 0.010, bloom: 0.003 },
  hand: { id: 'hand', name: 'Hand Cannon', slot: 'primary', dmg: 60, rpm: 140, mode: 'semi', mag: 11, reload: 1.7, spread: 0.014, ads: 0.001, zoom: 1.45, prec: 2.0, range: 32, recoil: 0.045,
    // H22: Destiny-style kick. Each shot climbs up and to the right (angle degrees off vertical, jitter degrees random), applied over riseTime s, then `recover` of it eases back over recoverTime s. mag scales the base recoil. flip/roll/push/settle shape the viewmodel, shake/fov the camera punch.
    recoilProfile: { angle: 20, jitter: 2, mag: 1.6, riseTime: 0.05, recover: 0.8, recoverTime: 0.26, flip: 2.6, roll: 0.06, push: 1.7, settle: 12, shake: 0.03, fov: 0.5 } }, // U23 chunk C: up and to the right, snappier (settle 8 felt clunky)
  pulse: { id: 'pulse', name: 'Pulse Rifle', slot: 'primary', dmg: 22, rpm: 900, mode: 'burst', burst: 3, burstDelay: 0.3, mag: 30, reload: 2.0, spread: 0.02, ads: 0.0022, zoom: 1.5, prec: 1.7, range: 42, recoil: 0.012 },
  scout: { id: 'scout', name: 'Scout Rifle', slot: 'primary', dmg: 40, rpm: 200, mode: 'semi', mag: 16, reload: 2.1, spread: 0.02, ads: 0.0005, zoom: 1.7, prec: 1.8, range: 60, recoil: 0.02 },
  smg: { id: 'smg', name: 'Submachine Gun', slot: 'primary', dmg: 10, rpm: 900, mode: 'auto', mag: 42, reload: 1.6, spread: 0.04, ads: 0.009, zoom: 1.2, prec: 1.5, range: 15, recoil: 0.006, bloom: 0.002 },
  shotgun: { id: 'shotgun', name: 'Shotgun', slot: 'special', dmg: 22, pellets: 10, rpm: 70, mode: 'semi', mag: 5, reserve: 20, brick: 4, reload: 2.2, spread: 0.075, ads: 0.05, zoom: 1.15, prec: 1.4, range: 9, recoil: 0.08, falloff: { close: 4, bonus: 1.15, min: 0.15, span: 1 } },
  sniper: { id: 'sniper', name: 'Sniper Rifle', slot: 'special', dmg: 360, rpm: 50, mode: 'semi', mag: 4, reserve: 16, brick: 4, reload: 2.5, spread: 0.07, ads: 0.0, zoom: 4.5, prec: 2.6, range: 150, recoil: 0.09 },
  fusion: { id: 'fusion', name: 'Fusion Rifle', slot: 'special', dmg: 52, pellets: 7, charge: 0.6, rpm: 80, mode: 'charge', mag: 5, reserve: 20, brick: 5, reload: 2.3, spread: 0.026, ads: 0.011, falloff: { close: 8, bonus: 1.15, min: 0.3, span: 1 }, zoom: 1.3, prec: 1.3, range: 28, recoil: 0.06 },
  linear: { id: 'linear', name: 'Linear Fusion Rifle', slot: 'heavy', dmg: 580, charge: 0.55, rpm: 70, mode: 'charge', mag: 6, reserve: 14, brick: 3, reload: 2.6, spread: 0.045, ads: 0.0, zoom: 1.5, prec: 2.4, range: 120, recoil: 0.025, pierce: true },
  rocket: { id: 'rocket', name: 'Rocket Launcher', slot: 'heavy', dmg: 1210, rpm: 40, mode: 'semi', mag: 1, reserve: 8, brick: 2, reload: 2.4, spread: 0.004, ads: 0.0, zoom: 1.4, prec: 1, range: 200, recoil: 0.08, projectile: { speed: 42, gravity: 0, radius: 6.5, size: 0.18 } },
  mg: { id: 'mg', name: 'Machine Gun', slot: 'heavy', dmg: 41, rpm: 720, mode: 'auto', mag: 70, reserve: 210, brick: 50, reload: 3.0, spread: 0.032, ads: 0.0072, zoom: 1.35, prec: 1.5, range: 45, recoil: 0.012, bloom: 0.002 },
  glauncher: { id: 'glauncher', name: 'Grenade Launcher', slot: 'heavy', dmg: 510, rpm: 110, mode: 'semi', mag: 4, reserve: 16, brick: 3, reload: 2.6, spread: 0.01, ads: 0.0024, zoom: 1.3, prec: 1, range: 120, recoil: 0.05, projectile: { speed: 32, gravity: 16, radius: 4.5, size: 0.12 } },
  // U11 Arsenal II: five new behaviors. Sidearms are a primary; Swords are melee heavies; Glaives and Trace Rifles are special.
  sidearm: { id: 'sidearm', name: 'Sidearm', slot: 'primary', dmg: 26, rpm: 360, mode: 'semi', mag: 15, reload: 1.5, spread: 0.02, ads: 0.0016, zoom: 1.25, prec: 1.7, range: 20, recoil: 0.014 },
  sword: { id: 'sword', name: 'Sword', slot: 'heavy', dmg: 520, rpm: 90, mode: 'sword', mag: 50, reserve: 0, brick: 10, reload: 0.6, spread: 0, ads: 0, zoom: 1, prec: 1.3, range: 4, recoil: 0, sword: { reach: 3.8, cone: 0.55, combo: 2, lunge: 3.5, guard: 0.7, heavy: 2.2 }, noPerks: ['precise', 'opening', 'outlaw', 'killclip', 'tremors', 'jolting', 'rapidhit', 'reconstruction', 'killingwind', 'feeding', 'hotswap', 'envious', 'firefly'] },
  glaive: { id: 'glaive', name: 'Glaive', slot: 'special', dmg: 110, rpm: 160, mode: 'auto', mag: 6, reserve: 28, brick: 6, reload: 1.8, spread: 0.02, ads: 0.004, zoom: 1.12, prec: 1.5, range: 28, recoil: 0.01, glaive: { block: 0.9, drain: 9, gain: 20, meleeDmg: 5.5, meleeCd: 1.6, thrust: 6, bolt: { speed: 135, size: 0.07, life: 1.6 } }, noPerks: ['tremors', 'jolting', 'reconstruction'] },
  xenophage: { id: 'xenophage', name: 'Machine Gun', slot: 'heavy', exoticOnly: true, dmg: 185, rpm: 144, mode: 'auto', mag: 12, reserve: 44, brick: 11, reload: 3.0, spread: 0.032, ads: 0.0072, zoom: 1.35, prec: 1.5, range: 45, recoil: 0.012, bloom: 0.002, laser: true, noPerks: ['spinup'] }, // Xenophage's own family: a Heavy hitscan machine gun whose rounds streak as a brief solar laser and burst where they land
  forerunner: { id: 'forerunner', name: 'Sidearm', slot: 'special', exoticOnly: true, dmg: 62, rpm: 190, mode: 'semi', mag: 12, reserve: 40, brick: 6, reload: 1.6, spread: 0.014, ads: 0.0014, zoom: 1.25, prec: 1.8, range: 26, recoil: 0.016, noPerks: ['tremors', 'jolting'] }, // the Forerunner's own family: a heavy-hitting Special sidearm
  // U37 Bows: `mode: 'draw'`. Hold to draw, release to loose. `draw`: full draw and hold times (s); `arrow`: flight. `reload` is the nock time, `rpm` is for display only.
  bow: { id: 'bow', name: 'Combat Bow', slot: 'primary', dmg: 150, rpm: 80, mode: 'draw', mag: 1, reload: 0.6, spread: 0.012, ads: 0.0006, zoom: 1.45, prec: 2.0, range: 55, recoil: 0.012, draw: { t: 0.68, hold: 1.5 }, arrow: { speed: 150, gravity: 3.5, size: 0.045 }, falloff: { close: 0, bonus: 1, min: 0.75, span: 1.5 }, noPerks: ['extmag', 'alloymag', 'highcal', 'lastround', 'killclip', 'reconstruction', 'subsistence', 'envious', 'overflow', 'spinup', 'hotstart', 'silkreload'] },
  leviathan: { id: 'leviathan', name: 'Combat Bow', slot: 'heavy', exoticOnly: true, dmg: 900, rpm: 42, mode: 'draw', mag: 1, reserve: 19, brick: 4, reload: 0.9, spread: 0.012, ads: 0.0006, zoom: 1.4, prec: 1.5, range: 90, recoil: 0.04, draw: { t: 1.33, hold: 1.6 }, arrow: { speed: 100, gravity: 4.5, size: 0.08 }, falloff: { close: 0, bonus: 1, min: 0.8, span: 1.5 }, noPerks: ['tremors', 'jolting', 'reconstruction'] }, // Leviathan's Breath: its own heavy bow family
  trace: { id: 'trace', name: 'Trace Rifle', slot: 'special', dmg: 15, rpm: 1020, mode: 'beam', mag: 140, reserve: 280, brick: 70, reload: 2.0, spread: 0.006, ads: 0.002, zoom: 1.4, prec: 1.4, range: 30, recoil: 0.0025, noPerks: ['tremors', 'jolting', 'rapidhit', 'adrenaline', 'reconstruction', 'envious', 'feeding'] },
};

// Damage falloff: full damage out to the weapon's range, then it drops to `min` over
// range * `span`. Inside `close` meters, damage rises toward `bonus` (point blank).
export const DEFAULT_FALLOFF = { close: 0, bonus: 1, min: 0.5, span: 1.5 };

// ---------- Perks ----------
export const PERKS = {
  // U23: The Emperor's Shadow exclusives. Only the dungeon's weapons roll them (js/dungeon-loot.js); they sit in no perk column.
  gildedtithe: { name: 'Gilded Tithe', exclusive: 'shadow', desc: 'Precision kills build Tithe. At 5 stacks: a full reload and +15% damage for 6s.' },
  tastersinstinct: { name: "Taster's Instinct", exclusive: 'shadow', desc: 'Gaining Favor or picking up an Orb of Power reloads this weapon and adds 15% damage for 8s.' },
  emperorsfeast: { name: "Emperor's Feast", exclusive: 'shadow', desc: 'Kills heal 20% of your health over 2s, up to 3 at once.' },
  royalguard: { name: 'Royal Guard', exclusive: 'shadow', desc: 'While this weapon is drawn, take 25% less damage standing on a plate or dais.' },
  psionicecho: { name: 'Psionic Echo', exclusive: 'shadow', desc: 'Every 5th hit sends out a psionic pulse that hits nearby enemies for 30% of the damage.' },
  banquetrush: { name: 'Banquet Rush', exclusive: 'shadow', desc: 'Kills make your reloads 40% faster for 5s.' },
  // U37 Bows
  archerstempo: { name: "Archer's Tempo", desc: 'Precision hits make your next draws 25% faster for 4s.' },
  explosivehead: { name: 'Explosive Head', desc: 'Arrows burst on the target they hit for extra splash damage.' },
  warmup: { name: 'Successful Warm-Up', desc: 'Kills make draws 8% faster for 6s, up to 3 stacks.' },
  rampage: { name: 'Rampage', desc: 'Kills grant stacking +12% damage (x3) for 5s.' },
  killclip: { name: 'Kill Clip', desc: 'Reloading within 3s of a kill grants +30% damage for 5s.' },
  outlaw: { name: 'Outlaw', desc: 'Precision kills greatly increase reload speed for 6s.' },
  extmag: { name: 'Extended Mag', desc: '+30% magazine size.' },
  firefly: { name: 'Firefly', desc: 'Precision kills cause a solar explosion.' },
  leech: { name: 'Vampire Touch', desc: 'Kills restore 20% of your health.' },
  steady: { name: 'Steady Hands', desc: '35% less spread and recoil.' },
  eager: { name: 'Eager Edge', desc: 'The first swing within a second of drawing this sword lunges much farther.' },
  harvest: { name: 'Soul Harvest', desc: 'Sword kills return 4 ammo.' },
  deepreserve: { name: 'Deep Reserve', desc: '+20% ammo capacity.' },
  thrift: { name: 'Thrifty Strikes', desc: 'Light swings have a 25% chance to cost no ammo.' },
  relentless: { name: 'Relentless Strikes', desc: 'Swings chained within 1.2s stack +8% damage (x5).' },
  crescendo: { name: 'Crescendo', desc: 'The final swing of a combo deals 40% more damage.' },
  executioner: { name: 'Executioner', desc: 'Swings deal 35% more damage to enemies below 35% health.' },
  bloodletter: { name: 'Bloodletter', desc: 'Each swing that hits restores 4% of your health.' },
  sweep: { name: 'Sweeping Arc', desc: 'Swings reach 20% farther and cut a wider arc.' },
  hotswap: { name: 'Quickdraw', desc: 'Much faster weapon swap and 15% faster reload.' },
  highcal: { name: 'High-Caliber Rounds', desc: '+10% damage.' },
  precise: { name: 'Precision Instrument', desc: '+20% precision damage.' },
  scavenger: { name: 'Scavenger', desc: 'Kills have a chance to refill reserve ammo.' },
  overflow: { name: 'Overflow', desc: 'Ammo pickups overfill the magazine to 2x.' },
  surrounded: { name: 'Surrounded', desc: '+25% damage while 3 or more enemies are within 8m.' },
  opening: { name: 'Opening Shot', desc: 'The first shot after 2s without firing deals +25% damage with much tighter spread.' },
  frenzy: { name: 'Frenzy', desc: 'After 6s of steady fighting: +20% damage and 30% faster reload until you stop for 3s.' },
  feeding: { name: 'Feeding Frenzy', desc: 'Reloading within 3.5s of a kill is 45% faster.' },
  incandescent: { name: 'Incandescent', desc: 'Kills set enemies within 5m burning for 3s.' },
  voltshot: { name: 'Voltshot', desc: 'Reloading within 4s of a kill charges the next hit to jolt up to 3 nearby enemies.' },
  destabilizing: { name: 'Destabilizing Rounds', desc: 'Kills pulse void energy that weakens enemies within 6m, so they take 30% more damage for 4s.' },
  // H23: Darkness weapon perks (Stasis and Strand weapons only)
  chillclip: { name: 'Chill Clip', desc: 'Hits slow the target; precision hits slow it twice. Four slow stacks freeze.' },
  headstone: { name: 'Headstone', desc: 'Precision kills raise a Stasis crystal where the target fell.' },
  hatchling: { name: 'Hatchling', desc: 'Precision kills weave a threadling that hunts the next enemy.' },
  slice: { name: 'Slice', desc: 'Three hits on one enemy within 1.5s sever it: it deals less damage.' },
  // U31: thirty new perks (tuning in js/weapon-perks-u31.js PK31). Stasis and Strand perks roll only on weapons of their element (PERK_ELEMENT).
  lastround: { name: 'Final Round', desc: 'The last round in the magazine deals +50% damage.' },
  ambush: { name: 'Ambush', desc: 'The first hit on each enemy deals +30% damage.' },
  closer: { name: 'Closer', desc: '+25% damage to enemies within 10m.' },
  longshot: { name: 'Long Shot', desc: '+25% damage to enemies beyond 30m.' },
  focusfire: { name: 'Focus Fire', desc: 'Consecutive hits on one enemy stack +4% damage each (x5). Resets after 2s.' },
  finishing: { name: 'Finisher', desc: '+40% damage to enemies below 30% health.' },
  hipfire: { name: 'Hip Fire Grip', desc: '+20% damage while not aiming down sights.' },
  anchored: { name: 'Anchored', desc: '+25% damage after standing still for 1s.' },
  echochamber: { name: 'Echo Chamber', desc: 'Three kills within 4s grant +30% damage for 6s.' },
  hotstart: { name: 'Hot Start', desc: 'Reloading grants +15% damage for 5s.' },
  ammoreturn: { name: 'Ammo Return', desc: 'Precision kills return a round to the magazine.' },
  healer: { name: 'Field Medic', desc: 'Each hit restores 2 health.' },
  shieldrounds: { name: 'Bastion Rounds', desc: 'Kills grant a 15 point overshield (up to 60).' },
  tenderize: { name: 'Tenderize', desc: 'Every 6th hit weakens the target for 4s.' },
  permafrost: { name: 'Permafrost', desc: 'Slowed or frozen targets take +20% damage from this weapon.' },
  winterbite: { name: "Winter's Bite", desc: 'Every 5th hit freezes the target outright.' },
  frostburst: { name: 'Frost Burst', desc: 'Kills on slowed or frozen enemies chill everything within 5m.' },
  crystalline: { name: 'Crystalline Rounds', desc: 'Kills on slowed or frozen enemies raise a Stasis crystal.' },
  coldreload: { name: 'Cold Reload', desc: 'Kills on frozen enemies reload the magazine.' },
  glacialguard: { name: 'Glacial Guard', desc: 'Kills on frozen enemies grant a 25 point overshield.' },
  coldfront: { name: 'Cold Front', desc: 'Precision hits send out a chill that slows enemies within 4m of the target.' },
  brittle: { name: 'Brittle Aim', desc: 'Precision hits on slowed enemies add two more slow stacks.' },
  unravelrounds: { name: 'Unraveling Rounds', desc: 'Precision hits unravel the target.' },
  tangle: { name: 'Tangle', desc: 'Every 4th hit suspends the target.' },
  weaver: { name: "Weaver's Call", desc: 'Kills weave a threadling that hunts the next enemy.' },
  severing: { name: 'Severing Rounds', desc: 'Hits on unraveled enemies sever them.' },
  frayed: { name: 'Frayed Edges', desc: 'Severed targets take +25% damage from this weapon.' },
  tautline: { name: 'Taut Line', desc: 'Suspended targets take +40% damage from this weapon.' },
  spindle: { name: 'Spindle', desc: 'Kills on severed or unraveled enemies burst into a Strand explosion.' },
  silkreload: { name: 'Silk Reload', desc: 'Kills on suspended enemies refill a quarter of the magazine.' },
  chainreaction: { name: 'Chain Reaction', desc: 'Every kill sets off an elemental explosion.' },
  demolitionist: { name: 'Demolitionist', desc: 'Kills take an extra 2.5s off your grenade cooldown.' },
  snapshot: { name: 'Snapshot Sights', desc: 'Aim down sights twice as fast.' },
  reconstruction: { name: 'Reconstruction', desc: 'After 4s without firing, the magazine refills itself from reserves.' },
  killingwind: { name: 'Killing Wind', desc: 'Kills give +15% movement speed and +25% range for 5s.' },
  // Loot 2.0 (U10): Destiny 2 perks added with the perk columns
  alloymag: { name: 'Alloy Magazine', desc: 'Reloading from an empty magazine is 40% faster.' },
  rapidhit: { name: 'Rapid Hit', desc: 'Precision hits grant stacking reload speed (x5, 6% each) for 2s.' },
  subsistence: { name: 'Subsistence', desc: 'Kills load 20% of the magazine from reserves.' },
  envious: { name: 'Envious Assassin', desc: 'Kills with your other weapons bank rounds for this one. Switching to it loads them from reserves, overfilling up to 2x.' },
  adrenaline: { name: 'Adrenaline Junkie', desc: 'Weapon kills grant stacking +6.5% damage (x5) for 4.5s. A grenade kill grants all five stacks.' },
  oneforall: { name: 'One for All', desc: 'Hitting three different enemies within 3s grants +35% damage for 10s.' },
  baitswitch: { name: 'Bait and Switch', desc: 'Dealing damage with all three weapons within 3s grants this weapon +35% damage for 10s.' },
  tremors: { name: 'Kinetic Tremors', desc: 'Landing repeated hits on one target within 3s sends out 3 shockwaves that damage enemies around it.' },
  repulsor: { name: 'Repulsor Brace', desc: 'Killing a weakened enemy grants an overshield.' },
  jolting: { name: 'Jolting Feedback', desc: 'Every 4th hit on the same target within 2s jolts it.' },
};
export const EXOTIC_PERKS = {
  royalmandate: { name: 'Royal Mandate', desc: 'Precision hits mark the target. A third precision hit on a marked target within 3s sets off a golden Solar burst and returns 2 rounds to the magazine.' }, // U23 Sovereign's Gaze
  chain: { name: 'Lightning Rod', desc: 'Every hit arcs to a nearby enemy for 50% damage.' },
  tracking: { name: 'Seeker', desc: 'Rockets track the nearest enemy.' },
  cluster: { name: 'Cluster Bombs', desc: 'Explosions scatter 4 secondary blasts.' },
  voidheart: { name: 'Cosmology', desc: 'Every kill detonates the target in an explosion of its element.' },
  pierce: { name: 'Overpenetration', desc: 'Shots pierce through every enemy in their path.' },
  sunburst: { name: 'Perfect Fifth', desc: 'Every 5th precision hit detonates and refills the magazine.' },
  thorn: { name: 'Mark of the Devourer', desc: 'Hits poison the target for 4 seconds. Kills spread the poison to up to 3 nearby enemies.' },
  memento: { name: 'Memento Mori', desc: 'Kills instantly refill the magazine and load 6 Memento rounds that deal +50% damage and double Firefly blasts. Reloading also loads them.' },
  explosive: { name: 'Explosive Payload', desc: 'Every hit explodes for extra splash damage.' },
  spinup: { name: 'Spinning Up', desc: 'Holding the trigger ramps up rate of fire (and charge speed) by up to 70%.' },
  whitenail: { name: 'White Nail', desc: 'Three precision hits in a row return 3 rounds to the magazine for free.' },
  shieldbreaker: { name: 'Compressed Impact', desc: 'Shreds enemy shields of any element.' },
  regime: { name: 'SUROS Regime', desc: 'The bottom half of the magazine deals 25% more damage, and every hit with it restores 2% of your health.' },
  payday: { name: 'Payday', desc: 'Once fully spun up, hits have a 50% chance to put the round back in the magazine.' },
  volatile: { name: 'Volatile Light', desc: 'Every hit bounces to another enemy for 70% damage. Reloading cycles the element between Arc, Solar and Void.' },
  sunshot: { name: 'Sunburn', desc: 'Kills set off a solar blast that leaps to up to 3 nearby enemies.' },
  honed: { name: 'Honed Edge', desc: 'Reload with a full magazine to load every round into one shot that multiplies its damage by the rounds loaded.' },
  siva: { name: 'Parasitic Nanites', desc: 'Precision hits release a SIVA swarm that seeks up to 2 nearby enemies and bursts on them.' },
  conductor: { name: 'Arc Conductor', desc: 'Taking damage charges the gun for 6s: you take 25% less damage, Lightning Rod arcs to 3 enemies, and every other hit refunds a round.' },
  ridebull: { name: 'Ride the Bull', desc: 'Kills refill the magazine and instantly max out Spinning Up.' },
  wolves: { name: 'Release the Wolves', desc: 'Kills unleash the pack for 6s: bursts fire twice as fast and deal 25% more damage.' },
  telesto: { name: 'Unstable Payload', desc: 'Bolts stick to enemies and detonate a second later in a void blast.' },
  merciless: { name: 'Conserve Momentum', desc: 'Kills supercharge the weapon for 4s: shots charge six times faster.' },
  acrius: { name: 'Royal Decree', desc: 'Kills send out an arc shockwave that hits everything within 7m.' },
  blightharvest: { name: 'Blight Harvest', desc: 'Kills have a 50% chance (100% on a precision kill) to leave a blight bomb that detonates after 1.2s: a 4m Void blast that weakens survivors for 4s. Bomb kills have a 25% chance to leave another, up to 3 bombs deep. Never hurts you.' },
  sleeper: { name: 'Refraction', desc: 'Each bolt refracts into up to 2 more enemies within 15m for 80% damage.' },
  reign: { name: 'Reign Havoc', desc: 'Every 8th hit calls down a lightning strike on the target.' },
  // U37 Bows
  biggame: { name: 'Big-Game Hunter', desc: 'A heavy bolt that staggers enemies without a shield.' },
  leviathansigh: { name: "Leviathan's Sigh", desc: 'Every bolt bursts for Void area damage. A fully drawn one bursts wider and harder and throws nearby enemies back.' },
  leviathancat: { name: "Leviathan's Catalyst", desc: 'Carries 5 more arrows. Precision hits make your next draws 25% faster for 4s.' },
  splitelectron: { name: 'Split Electron', desc: 'The arrow splits in three. Aiming and a full draw tighten the spread. An arrow that strikes anything but an enemy shocks and jolts enemies nearby.' },
  forkedrod: { name: 'Forked Lightning', desc: 'A precision kill with this bow, or any Arc final blow, arms the next shot to chain lightning through enemies within 8m.' },
  poisonarrow: { name: 'Poison Arrows', desc: 'Release just after a full draw to loose a poison arrow that weakens. Precision hits burst into a pulsing void cloud that weakens and poisons enemies nearby.' },
  unrelenting: { name: 'Unrelenting', desc: 'Rapid kills with this bow start health regeneration.' },
  guidancering: { name: 'Guidance Ring', desc: 'Hits build 3 charges. Then a fully drawn hip-fire shot places a ring for 20s; up to 3 rings stand at once. An arrow through it splits into three seekers that burst on impact and hit harder the farther they fly.' },
  ringcat: { name: 'Warmind Focus', desc: 'Passing the ring and seeker hits speed up your draw and nocking for 5s.' },
  xeno: { name: 'Scorched Earth', desc: 'Every round is a solar explosion that leaves enemies burning for 3s.' },
  wolfpack: { name: 'Wolfpack Rounds', desc: 'Explosions release 4 wolfpack rounds that hunt down nearby enemies.' },
  truth: { name: "Hunter's Trace", desc: 'Rocket kills instantly reload the launcher from reserves.' },
  // U11 Arsenal II: Destiny 2 exotics, one signature each
  tesseract: { name: 'Tesseract', desc: 'Sprint and use a heavy attack (right-click): blink forward through enemies for heavy arc damage. Swing again within 1.5s to blink back.' },
  exhumation: { name: 'Exhumation', desc: 'A heavy swing makes you invisible and fires exploding void bolts. 15s cooldown. Staying invisible for 2.5s boosts damage and makes void bolts weaken.' },
  wail: { name: "Banshee's Wail", desc: 'Hold Block to rev the blade. Revved swings pierce shields and deal 30% more; each hit stacks (5) damage and resistance for heavy swings.' },
  quarrel: { name: 'Hungering Quarrel', desc: 'Fires two tracking bolts per shot. Bolts that land heal you for a share of the damage.' },
  reanimate: { name: 'Violent Reanimation', desc: 'Two kills within 4s grant Devour.' },
  fullstop: { name: 'Full Stop', desc: 'Precision hits deal 25% more damage to unshielded targets.' },
  fragout: { name: 'Frag Out', desc: 'Reload after a kill to get a frag grenade. It replaces your grenade until you throw it.' },
  pace: { name: 'Pace Yourself', desc: 'Tap-firing (a gap of 0.35s) cuts recoil and spread by half.' },
  torment: { name: "Primeval's Torment", desc: 'One round per reload. A direct hit sticks to the enemy and corrodes it; if it dies with the round attached, or the round runs out, a blight pool drops there. A miss pools where it lands. Only the stuck target and enemies in the pool are corroded.' },
  arctraps: { name: 'Arc Traps', desc: 'Rounds are spikes, not grenades. They stick to the ground, walls and enemies. Two or more nearby spikes connect with arc bolts and create a damage field that burns anything inside it, even as it moves with a spiked enemy.' },
  trinary: { name: 'Trinary Vision', desc: 'Grenades split into three energy waves in a fan when they hit the ground.' },
  fundamentals: { name: 'The Fundamentals', desc: 'Reload with a full magazine to cycle Void, Solar and Arc. 30% more damage when the element matches your subclass.' },
  concurrence: { name: 'Edge of Concurrence', desc: 'Bolts track the nearest enemy. At full energy, the next shot is a Lightning Seeker: it races along the ground to the nearest enemy and chains lightning.' },
  action: { name: 'Edge of Action', desc: 'At full energy, the next shot lays down a Remote Shield where it lands: anyone inside takes 60% less damage for 10s.' },
  intent: { name: 'Edge of Intent', desc: 'At full energy, a shot plants a Healing Turret that heals you and allies within 6m for 8s.' },
  coldfusion: { name: 'Cold Fusion', desc: 'The longer the beam stays on a target, the harder it hits, up to double damage after 2.5s.' },
  longestwinter: { name: 'Longest Winter', desc: 'At maximum damage the beam sheds an Ionic Trace every 1.5s that restores ability energy.' },
  inferno: { name: 'Prismatic Inferno', desc: 'A heat field grows around the target while you keep firing, burning enemies in it and applying Scorch.' },
  retraction: { name: 'Frame Retraction', desc: 'Kills return a third of the magazine.' },
  harmonic: { name: 'Harmonic Laser', desc: 'Damage cycles through three power levels (100%, 135%, 170%) while the trigger is held.' },
  supercharged: { name: 'Supercharged Battery', desc: 'Picking up an Orb of Power reloads the weapon and holds maximum power for 6s. Sustained fire suppresses.' },
  judgment: { name: 'Judgment', desc: 'Sustained fire wraps the target in a field that weakens and stuns it.' },
  penance: { name: 'Penance', desc: 'A target held in Judgment for 2.5s is struck by a burst of arc damage.' },
};
// Elemental perks roll only on weapons of their element (H3).
export const PERK_ELEMENT = { incandescent: 'solar', voltshot: 'arc', destabilizing: 'void', tremors: 'kinetic', repulsor: 'void', jolting: 'arc', chillclip: 'stasis', headstone: 'stasis', hatchling: 'strand', slice: 'strand', permafrost: 'stasis', winterbite: 'stasis', frostburst: 'stasis', crystalline: 'stasis', coldreload: 'stasis', glacialguard: 'stasis', coldfront: 'stasis', brittle: 'stasis', unravelrounds: 'strand', tangle: 'strand', weaver: 'strand', severing: 'strand', frayed: 'strand', tautline: 'strand', spindle: 'strand', silkreload: 'strand' };
/** H23: every Stasis or Strand named weapon's Effect pool holds at least one of its element's perks (frames.js perkPoolFor). */
export const DARK_SIGNATURE_PERKS = ['chillclip', 'headstone', 'hatchling', 'slice'];
// Loot 2.0 (U10): three perk columns, Destiny 2 style. A perk goes by its payoff (docs/DECISIONS.md 2026-10-17).
// Steady Hands and Snapshot Sights no longer roll (no column fits them); old weapons keep them.
export const PERK_COLUMNS = {
  mag: ['harvest', 'deepreserve', 'thrift', 'extmag', 'alloymag', 'highcal', 'overflow', 'outlaw', 'feeding', 'reconstruction', 'rapidhit', 'subsistence', 'envious', 'hotswap', 'scavenger', 'ammoreturn', 'hotstart', 'healer', 'shieldrounds', 'coldreload', 'silkreload', 'archerstempo'],
  damage: ['relentless', 'crescendo', 'executioner', 'rampage', 'killclip', 'frenzy', 'surrounded', 'opening', 'precise', 'adrenaline', 'oneforall', 'baitswitch', 'lastround', 'ambush', 'closer', 'longshot', 'focusfire', 'finishing', 'hipfire', 'anchored', 'echochamber', 'permafrost', 'frayed', 'tautline', 'warmup'],
  effect: ['eager', 'bloodletter', 'sweep', 'firefly', 'incandescent', 'voltshot', 'destabilizing', 'chainreaction', 'leech', 'demolitionist', 'killingwind', 'tremors', 'repulsor', 'jolting', 'chillclip', 'headstone', 'hatchling', 'slice', 'tenderize', 'winterbite', 'frostburst', 'crystalline', 'glacialguard', 'coldfront', 'brittle', 'unravelrounds', 'tangle', 'weaver', 'severing', 'spindle', 'explosivehead'],
};
export const PERK_COLUMN_NAMES = { mag: 'Magazine or Reload', damage: 'Damage', effect: 'Effect' };
/** The column a perk belongs to, or null (Steady Hands, Snapshot Sights). */
export const perkColumn = (p) => Object.keys(PERK_COLUMNS).find((c) => PERK_COLUMNS[c].includes(p)) || null;
/** Perks grouped by column for the inspect screen (perks from before the columns go under "other"). */
export function perksByColumn(perks = []) {
  const out = Object.fromEntries(Object.keys(PERK_COLUMNS).map((c) => [c, []]));
  out.other = [];
  for (const p of perks) out[perkColumn(p) || 'other'].push(p);
  return out;
}
// Perks that only roll on certain weapon families.
// A perk listed here rolls only on those families, and swords roll only perks listed for them.
export const PERK_ARCH = Object.fromEntries(['eager', 'harvest', 'deepreserve', 'thrift', 'relentless', 'crescendo', 'executioner', 'bloodletter', 'sweep'].map((p) => [p, ['sword']]));
for (const p of ['archerstempo', 'explosivehead', 'warmup']) PERK_ARCH[p] = ['bow']; // U37: draw perks roll only on bows
// Perks that only roll in some ammo slots (the rest roll everywhere).
export const PERK_SLOTS = {
  scavenger: ['special', 'heavy'], overflow: ['special', 'heavy'], chainreaction: ['special', 'heavy'], envious: ['special', 'heavy'],
  precise: ['primary'], reconstruction: ['primary', 'heavy'],
  outlaw: ['primary', 'special'], firefly: ['primary', 'special'], surrounded: ['primary', 'special'], opening: ['primary', 'special'],
  feeding: ['primary', 'special'], destabilizing: ['primary', 'special'], killingwind: ['primary', 'special'],
  rapidhit: ['primary', 'special'], subsistence: ['primary', 'special'], tremors: ['primary', 'special'], jolting: ['primary', 'special'],
  ammoreturn: ['primary', 'special'], hipfire: ['primary', 'special'], healer: ['primary', 'special'], focusfire: ['primary', 'special'], longshot: ['primary', 'special'], closer: ['primary', 'special'], tenderize: ['primary', 'special'], tangle: ['primary', 'special'], winterbite: ['primary', 'special'], coldfront: ['primary', 'special'],
};
// Exotics: perks (first one is the signature), stat mods (numbers multiply the roll,
// mode/burst/pellets/charge replace the archetype), and a unique look for the model.
// Slot overrides follow Destiny 2: Legend of Acrius and Whisper of the Worm are Heavy (Power) weapons.
// U21: an entry with `mission` is earned only in that exotic mission (exotic-rules.js): it never drops, rolls in a reward menu or sells at the kiosk unowned.
export const EXOTIC_WEAPONS = [
  { name: 'SUROS Regime', arch: 'auto', element: 'kinetic', perks: ['regime', 'spinup'], look: { body: 0xe8e4da, accent: 0xff6a1a, parts: ['stripes'] }, flavor: 'Spin up. Never stop.' },
  { name: 'Sweet Business', arch: 'auto', element: 'kinetic', perks: ['payday', 'spinup', 'overflow'], mods: { mag: 3, spread: 1.3 }, look: { body: 0xc9a046, accent: 0x2a2d33, parts: ['drum'] }, flavor: 'Business is good.' },
  { name: 'Hard Light', arch: 'auto', element: 'arc', perks: ['volatile', 'pierce'], look: { body: 0xf2f2f2, accent: 0x5fd3ff, parts: ['fins'] }, flavor: 'Bounces off walls. Not off enemies.' },
  { name: 'Sunshot', arch: 'hand', element: 'solar', perks: ['sunshot', 'explosive'], look: { body: 0xb33a1e, accent: 0xffc04a, parts: [] }, flavor: 'Every target becomes a small sun.' },
  { name: 'Thorn', arch: 'hand', element: 'kinetic', perks: ['thorn'], look: { body: 0x2c3a24, accent: 0x6dff8e, parts: ['spikes'] }, flavor: 'To rend one\'s enemies is to see them not as equals.' },
  { name: 'Ace of Spades', arch: 'hand', element: 'kinetic', perks: ['memento', 'firefly'], mods: { rpm: 1.15, reload: 0.8, range: 1.25, spread: 0.75 }, look: { body: 0x1b1d22, accent: 0xffffff, parts: ['spade'] }, flavor: 'Always kept close.' },
  { name: 'Graviton Lance', arch: 'pulse', element: 'void', perks: ['voidheart'], mods: { burst: 2, burstDelay: 0.36, dmg: 1.5 }, look: { body: 0x16141c, accent: 0xb07cff, parts: ['orb'] }, flavor: 'A burst that folds space around the fallen.' },
  { name: 'Outbreak Perfected', arch: 'pulse', element: 'kinetic', perks: ['siva', 'rampage'], look: { body: 0xe8e8e8, accent: 0xd8333a, parts: ['siva'] }, flavor: 'The swarm spreads.' },
  { name: 'Polaris Lance', arch: 'scout', element: 'solar', perks: ['sunburst', 'outlaw'], look: { body: 0x1d2230, accent: 0xffd27a, parts: ['star'] }, flavor: 'Five notes, and the last one burns.' },
  { name: 'Riskrunner', arch: 'smg', element: 'arc', perks: ['conductor', 'chain'], look: { body: 0xe8c840, accent: 0x1b1d22, parts: ['hazard'] }, flavor: 'Ride the lightning.' },
  { name: 'The Huckleberry', arch: 'smg', element: 'arc', perks: ['ridebull', 'spinup'], look: { body: 0x8a5a2b, accent: 0x5fd3ff, parts: ['bull'] }, flavor: 'Keep the trigger down and it never stops.' },
  { name: 'Lord of Wolves', arch: 'shotgun', element: 'solar', perks: ['wolves'], mods: { mode: 'burst', burst: 5, burstDelay: 0.45, pellets: 4, rpm: 8.5, mag: 4, range: 1.5, reserve: 80, brick: 15 }, look: { body: 0x1b1d22, accent: 0xd8333a, parts: ['jaw'] }, flavor: 'The pack hunts as one.' },
  { name: 'Izanagi\'s Burden', arch: 'sniper', element: 'kinetic', perks: ['honed'], mods: { dmg: 1.15 }, look: { body: 0x23354f, accent: 0xd8333a, parts: ['blade'] }, flavor: 'One shot, all of it.' },
  { name: 'Telesto', arch: 'fusion', element: 'void', perks: ['telesto'], look: { body: 0x2a3a6a, accent: 0xb07cff, parts: ['crystal'] }, flavor: 'Nobody knows why it works. Nobody asks.' },
  { name: 'Merciless', arch: 'fusion', element: 'solar', perks: ['merciless', 'spinup'], look: { body: 0xeeeeee, accent: 0xffc04a, parts: ['coils'] }, flavor: 'It never stops charging.' },
  { name: 'Legend of Acrius', arch: 'shotgun', element: 'arc', slot: 'heavy', perks: ['acrius', 'pierce'], mods: { pellets: 14, dmg: 1.2 }, look: { body: 0xc9a046, accent: 0x5fd3ff, parts: ['ornate'] }, flavor: 'A king\'s weapon, built to end arguments.' },
  { name: 'Whisper of the Worm', arch: 'sniper', element: 'void', slot: 'heavy', perks: ['whitenail', 'pierce'], look: { body: 0xd9d2bd, accent: 0x6dff8e, parts: ['wings'] }, flavor: 'It hungers for one more shot.' },
  { name: 'Sleeper Simulant', arch: 'linear', element: 'solar', perks: ['sleeper'], look: { body: 0xb8bcc4, accent: 0xd8333a, parts: ['stripes'] }, flavor: 'A single line that bends to find its mark.' },
  { name: 'Arbalest', arch: 'linear', element: 'kinetic', slot: 'special', perks: ['shieldbreaker'], mods: { dmg: 0.62, reserve: 12, brick: 3 }, look: { body: 0xd0d4da, accent: 0xff6a1a, parts: ['fins'] }, flavor: 'Built to break shields.' },
  { name: 'Thunderlord', arch: 'mg', element: 'arc', perks: ['reign', 'spinup'], look: { body: 0x1b1d22, accent: 0x5fd3ff, parts: ['prongs'] }, flavor: 'The longer it sings, the louder the storm.' },
  { name: 'Xenophage', arch: 'xenophage', element: 'solar', perks: ['xeno'], look: { body: 0x2a1c18, accent: 0xff8b2b, parts: ['mouth'] }, flavor: 'Every round a small explosion.' },
  { name: 'Gjallarhorn', arch: 'rocket', element: 'solar', perks: ['wolfpack', 'tracking'], look: { body: 0xc9a046, accent: 0xff8b2b, parts: ['wolf'] }, flavor: 'Wolves run in packs.' },
  { name: 'Truth', arch: 'rocket', element: 'void', perks: ['truth', 'tracking'], look: { body: 0x2a2d33, accent: 0xb07cff, parts: ['skull'] }, flavor: 'It finds you.' },
  { name: 'The Prospector', arch: 'glauncher', element: 'arc', perks: ['cluster'], mods: { mag: 2 }, look: { body: 0xe8c840, accent: 0x5fd3ff, parts: ['hazard'] }, flavor: 'Strike it rich.' },
  // U11 Arsenal II: real Destiny 2 exotics for the new families (perks follow Destinypedia)
  { name: 'Worldline Zero', arch: 'sword', element: 'arc', perks: ['tesseract'], mods: { dmg: 1.05 }, look: { body: 0xcfd6e0, accent: 0x5fd3ff, parts: ['stripes'] }, flavor: 'A sword that has been everywhere you will ever stand.' },
  { name: 'Heartshadow', arch: 'sword', element: 'void', perks: ['exhumation'], look: { body: 0x2a2236, accent: 0xb07cff, parts: ['crystal'] }, flavor: 'Whatever it cuts forgets to bleed.' },
  { name: 'The Lament', arch: 'sword', element: 'solar', perks: ['wail'], mods: { dmg: 0.95, rpm: 1.05 }, look: { body: 0x3a2a24, accent: 0xff8b2b, parts: ['stripes'] }, flavor: 'Wield it long enough and you will hear it sing.' },
  { name: 'Buried Bloodline', arch: 'sidearm', element: 'void', slot: 'special', perks: ['quarrel', 'reanimate'], mods: { dmg: 1.8, pellets: 2, rpm: 0.55, mag: 0.6, reserve: 18, brick: 4 }, look: { body: 0x3a2a4a, accent: 0xb07cff, parts: ['jaw'] }, flavor: 'It hunts, and it feeds.' },
  { name: 'Forerunner', arch: 'forerunner', element: 'kinetic', perks: ['fragout', 'fullstop'], look: { body: 0x7a6a4a, accent: 0xffd27a, parts: ['stripes'] }, flavor: 'Made to stop whatever is in the way.' },
  { name: 'Witherhoard', arch: 'glauncher', element: 'kinetic', slot: 'special', perks: ['torment'], mods: { dmg: 0.26, rpm: 0.9, mag: 0.25, reserve: 12, brick: 3, projectile: { speed: 30, gravity: 14, radius: 4.2, size: 0.14 } }, look: { body: 0x4a3a1e, accent: 0xb8c24a, parts: ['spikes'] }, flavor: 'Where it lands, nothing grows back.' },
  { name: 'Dead Messenger', arch: 'glauncher', element: 'void', slot: 'special', perks: ['trinary', 'fundamentals'], mods: { dmg: 0.18, rpm: 0.85, mag: 0.25, reserve: 10, brick: 3, fan: 3, projectile: { speed: 36, gravity: 9, radius: 2.6, size: 0.1 } }, look: { body: 0x23283a, accent: 0xb07cff, parts: ['skull'] }, flavor: 'Some news is better left undelivered.' },
  { name: 'Edge of Concurrence', arch: 'glaive', element: 'arc', perks: ['concurrence'], mods: { mag: 1.33 }, look: { body: 0xe8e4da, accent: 0x5fd3ff, parts: ['fins'] }, flavor: 'Many blades, one purpose.' },
  { name: 'Edge of Action', arch: 'glaive', element: 'void', perks: ['action'], mods: { dmg: 0.95 }, look: { body: 0x2c3a4a, accent: 0xb07cff, parts: ['coils'] }, flavor: 'The wall that walks.' },
  { name: 'Edge of Intent', arch: 'glaive', element: 'solar', perks: ['intent'], mods: { mag: 0.83 }, look: { body: 0xd8b24a, accent: 0xff8b2b, parts: ['stripes'] }, flavor: 'Wherever it points, light follows.' },
  { name: 'Coldheart', arch: 'trace', element: 'arc', perks: ['coldfusion', 'longestwinter'], mods: { dmg: 0.85 }, look: { body: 0xcfd6e0, accent: 0x5fd3ff, parts: ['stripes'] }, flavor: 'The cold gets in through the cracks.' },
  { name: 'Prometheus Lens', arch: 'trace', element: 'solar', perks: ['inferno', 'retraction'], mods: { dmg: 0.9 }, look: { body: 0xb8742a, accent: 0xffc04a, parts: ['coils'] }, flavor: 'Steal fire. Keep stealing.' },
  { name: 'Wavesplitter', arch: 'trace', element: 'void', perks: ['harmonic', 'supercharged'], mods: { dmg: 0.85 }, look: { body: 0x2a2236, accent: 0xb07cff, parts: ['fins'] }, flavor: 'Every wave breaks eventually.' },
  { name: 'Divinity', arch: 'trace', element: 'arc', perks: ['judgment', 'penance'], mods: { dmg: 0.9 }, look: { body: 0xf2ecdc, accent: 0xffd27a, parts: ['crystal'] }, flavor: 'The verdict is the light.' },
  // U37 Bows (D2 exotics; catalysts baked in)
  { name: "Leviathan's Breath", arch: 'leviathan', element: 'void', perks: ['biggame', 'leviathansigh', 'leviathancat'], look: { body: 0x2c2438, accent: 0xb07cff, parts: [] }, flavor: 'Draw it, and the deep draws breath with you.' },
  { name: 'Trinity Ghoul', arch: 'bow', element: 'arc', perks: ['splitelectron', 'forkedrod'], mods: { dmg: 0.95 }, look: { body: 0x23303a, accent: 0x5fd3ff, parts: [] }, flavor: 'One string. Three answers.' },
  { name: 'Le Monarque', arch: 'bow', element: 'void', perks: ['poisonarrow', 'unrelenting'], look: { body: 0xd9d4c8, accent: 0x9a6cff, parts: [] }, flavor: 'Long live the queen.' },
  { name: 'Hierarchy of Needs', arch: 'bow', element: 'solar', perks: ['guidancering', 'ringcat'], mods: { dmg: 1.1 }, look: { body: 0x7a3322, accent: 0xffa040, parts: [] }, flavor: 'The Warmind provides.' },
  // U21 Exotic Missions: earned only in the Whisper (mission), never from a random roll
  { name: 'Blight Edge', mission: 'whisper', arch: 'shotgun', element: 'void', slot: 'special', perks: ['blightharvest'], look: { body: 0x14141a, accent: 0xf2f2f2, parts: [], model: 'blightEdge' }, flavor: 'What the Taken touch, they keep.' },
  // U36 The Anarchy Protocol: earned only in that exotic mission, never from a random roll
  { name: 'Anarchy', mission: 'anarchy', arch: 'glauncher', element: 'arc', slot: 'heavy', perks: ['arctraps'], mods: { mag: 1.5, rpm: 1.36, reserve: 1.1, dmg: 0.5, projectile: { speed: 40, gravity: 9, radius: 0.1, size: 0.12 } }, look: { body: 0x2c3036, accent: 0x7fd8ff, parts: ['spikes', 'coils'] }, flavor: 'Chaos, arranged.' },
  // U23 The Emperor's Shadow: a 5% drop from the dungeon's encounters, never from a random roll
  { name: "Sovereign's Gaze", dungeon: 'shadow', arch: 'hand', element: 'solar', perks: ['royalmandate'], look: { body: 0xe9e2d2, accent: 0xd9a520, parts: ['filigree', 'gem', 'sun'] }, flavor: 'He sees you. He has always seen you.' },
];
/** U21: the exotic weapons that can drop, roll in a reward menu or sell at the kiosk unowned (mission-only exotics excluded). */
export const EXOTIC_RANDOM_WEAPONS = EXOTIC_WEAPONS.filter((e) => !e.mission && !e.dungeon); // U23: dungeon exotics too
/** Special-ammo weapon types re-slotted as Heavy hit harder and carry less ammo. */
export const HEAVY_VERSION = { dmg: 1.7, reserve: 7, brick: 2 };
// What each exotic armor piece does. Exotic armor belongs to one class, like Destiny 2.
// U27: `spirit: true` marks the generic ones an exotic class item can roll (Prismatic only); perks tied to a subclass or a super Prismatic can't equip are left out.
export const EXOTIC_ARMOR_PERKS = {
  // Titan
  'An Insurmountable Skullfort': { id: 'skullfort', spirit: true, name: 'Cranial Spike', desc: 'Kills with your powered melee fully recharge it and restore your health.' },
  Synthoceps: { id: 'synthoceps', spirit: true, name: 'Biotic Enhancements', desc: 'Melee abilities and melee supers deal double damage while 3 or more enemies are within 12m. Your powered melee recharges 25% faster.' },
  'Heart of Inmost Light': { id: 'heart', spirit: true, name: 'Overflowing Light', desc: 'Using an ability empowers your other two for 8s: they recharge 150% faster and deal 50% more damage.' },
  Dunemarchers: { id: 'dunemarchers', spirit: true, name: 'Linear Actuators', desc: 'Sprinting builds static. Your next melee chains lightning into up to 3 enemies.' },
  'Mask of the Quiet One': { id: 'quietone', spirit: true, name: 'Eye for an Eye', desc: 'Taking damage makes your abilities recharge 150% faster for 4s. Void ability kills heal you for 40% of your health.' },
  'Ursa Furiosa': { id: 'ursa', name: 'Bear Mother', desc: 'Damage you block while guarding with Sentinel Shield returns super energy when the super ends (up to 50%).' },
  'Hallowfire Heart': { id: 'hallowfire', spirit: true, name: 'Sunheart', desc: 'While your super is fully charged, your abilities recharge 150% faster.' },
  Peacekeepers: { id: 'peacekeepers', spirit: true, name: 'Hip Holsters', desc: 'Submachine guns reload themselves while stowed, and you switch to them twice as fast.' },
  // Hunter
  'Celestial Nighthawk': { id: 'nighthawk', spirit: true, name: 'Hawkeye Hack', desc: 'Golden Gun fires a single shot that deals 5x damage. A kill with it returns 30% super energy.' },
  "Liar's Handshake": { id: 'liars', spirit: true, name: 'Cross Counter', desc: 'Powered melee hits grant Cross Counter for 5s: your next uncharged melee deals double damage and heals you for 40% of your health.' },
  'Raiden Flux': { id: 'raiden', name: 'Shocking Blows', desc: 'Each Arc Staff hit extends the super by 0.5s (up to 5s). Quick successive hits deal 10% more damage, stacking to 50%.' },
  'St0mp-EE5': { id: 'stomp', spirit: true, name: 'Hydraulic Boosters', desc: 'Jump 30% higher, move 8% faster, and your dodge recharges 30% faster.' },
  'Graviton Forfeit': { id: 'graviton', spirit: true, name: 'Vanishing Shadow', desc: 'Invisibility lasts 50% longer. While invisible, your melee recharges twice as fast and you regenerate health.' },
  "Young Ahamkara's Spine": { id: 'ahamkara', spirit: true, name: 'Wish-Dragon Teeth', desc: 'Grenade hits return 15% of your melee and class ability energy.' },
  'Lucky Raspberry': { id: 'raspberry', spirit: true, name: 'Sparkling Personality', desc: 'Arc grenades chain lightning into 2 more enemies. An Arc grenade that catches an enemy refunds 60% of its cooldown.' },
  'Orpheus Rig': { id: 'orpheus', spirit: true, name: 'Uncanny Arrows', desc: 'Every enemy caught by a Shadowshot tether returns 5% super energy when the super ends (up to 50%).' },
  // Warlock
  "Nezarec's Sin": { id: 'nezarec', spirit: true, name: 'Abyssal Extractors', desc: 'Void ability kills make all of your abilities recharge three times as fast for 5s.' },
  'Contraverse Hold': { id: 'contraverse', spirit: true, name: 'Chaos Accelerant', desc: 'Void grenades that catch enemies refund 60% of their cooldown. Take 20% less damage for 3s after throwing one.' },
  'Starfire Protocol': { id: 'starfire', spirit: true, name: 'Fusion Harness', desc: 'Your grenade gains a second charge. Solar grenade kills return 50% grenade energy.' },
  'Transversive Steps': { id: 'transversive', spirit: true, name: 'Strategic Relocation', desc: 'Sprint 15% faster. Sprinting for a moment reloads the weapon in your hands.' },
  'Skull of Dire Ahamkara': { id: 'direahamkara', spirit: true, name: 'Dire Promise', desc: 'Nova Bomb kills return 5% super energy each (up to 40%) and make you take 30% less damage for 5s.' },
  Sunbracers: { id: 'sunbracers', spirit: true, name: 'Helium Spirals', desc: 'Solar melee kills give you free Solar grenades for 5s.' },
  "Stormdancer's Brace": { id: 'stormdancer', spirit: true, name: 'Eye of the Storm', desc: 'Stormtrance kills extend the super by 0.5s (up to 5s) and stack 10% more damage, up to 50%.' },
  'Lunafaction Boots': { id: 'lunafaction', spirit: true, name: 'Lunafaction Rift', desc: 'Your rifts also reload the weapons of every Guardian standing inside them, fireteam included.' },
  // U31: fifteen new pieces (numbers in exotic-armor-u31.js EXO31)
  'Loreley Splendor Helm': { id: 'loreley', spirit: true, name: 'Sunspot', desc: 'Dropping below 35% health ignites a Sunspot: Restoration and a 40 point overshield for 6s (once every 25s).' },
  'Precious Scars': { id: 'scars', spirit: true, name: 'Scar Tissue', desc: 'Ability and melee hits restore 8 health each, up to 40 per 4s.' },
  'Doom Fang Pauldron': { id: 'doomfang', spirit: true, name: 'Shoulder Charge', desc: 'Sprinting into enemies slams them with arc for 240 damage (up to 4 at a time).' },
  'Actium War Rig': { id: 'actium', spirit: true, name: 'Auto-Loading Holster', desc: 'Auto rifle and machine gun kills stack a 6 point overshield (up to 60).' },
  'Path of Burning Steps': { id: 'burningsteps', spirit: true, name: 'Scorched Trail', desc: 'Sprinting leaves a trail of solar fire that burns enemies for 3s.' },
  'Mask of Bakris': { id: 'bakris', spirit: true, name: 'Stillness', desc: 'Stand still for 1.5s and you vanish: invisible for 3s (every 9s).' },
  "Assassin's Cowl": { id: 'cowl', spirit: true, name: 'Cloak of Blades', desc: 'A kill restores 25 health and cloaks you for 1.5s (every 6s).' },
  "Mechaneer's Tricksleeves": { id: 'tricksleeves', spirit: true, name: 'Quick Draw', desc: 'Sidearms deal 50% more damage and reload themselves while stowed.' },
  "Gyrfalcon's Hauberk": { id: 'gyrfalcon', spirit: true, name: 'Outreach', desc: 'Kills while invisible give a 40 point overshield.' },
  "Dragon's Shadow": { id: 'dragonshadow', name: 'Rolling Reload', desc: 'Hunters: dodging reloads every weapon and gives you Killing Wind speed for 3s.' },
  "Verity's Brow": { id: 'verity', spirit: true, name: 'Overcharge', desc: 'Every kill adds an Overcharge stack, up to 5, for 10s: each gives +10% ability damage and +10% faster ability recharge. Full stacks reload every weapon and give a 60 point overshield.' },
  'Crown of Tempests': { id: 'crown', spirit: true, name: 'Arc Conductor', desc: 'Grenades recharge 75% faster. Arc ability kills arc to up to 3 more enemies within 10m for 260 damage.' },
  'Phoenix Cradle': { id: 'phoenixcradle', spirit: true, name: 'Ember Pools', desc: 'Solar grenades leave a pool of fire for 4s that burns everything inside.' },
  'Karnstein Armlets': { id: 'karnstein', spirit: true, name: 'Blood Pact', desc: 'Melee hits restore 40 health.' },
  'Vesper of Radius': { id: 'vesper', name: 'Radius Burst', desc: 'Warlocks: placing a rift detonates it for 400 damage in 8m and gives you a 40 point overshield.' },
  // H26 Darkness exotics: `sub` is the Darkness subclass the perk works with; they drop from that subclass's unlock level (exoticArmorFor)
  'Hoarfrost-Z': { id: 'hoarfrost', sub: 'behemoth', name: 'Glacial Fortification', desc: 'Behemoth: your barricade is a wall of Stasis crystals that freezes enemies beside it and shatters when shot.' },
  'Abeyant Leap': { id: 'abeyant', sub: 'berserker', name: 'Strand Shackles', desc: "Berserker: your class ability recharges 30% faster, and Drengr's Lash threads travel 50% farther." },
  'Renewal Grasps': { id: 'renewal', sub: 'revenant', name: 'Glacial Guard', desc: 'Revenant: your Duskfield is 50% larger, and Guardians inside it take 30% less damage.' },
  "Cyrtarachne's Facade": { id: 'cyrtarachne', sub: 'threadrunner', name: 'Fighting Spirit', desc: 'Threadrunner: grappling gives you Woven Mail for 6s.' },
  'Osmiomancy Gloves': { id: 'osmiomancy', sub: 'shadebinder', name: 'Cold Snap Gloves', desc: 'Shadebinder: your Coldsnap grenade gains a second charge, and its hits return 20% grenade energy.' },
  Swarmers: { id: 'swarmers', sub: 'broodweaver', name: 'Swarming Threadlings', desc: 'Broodweaver: you weave one extra threadling each time, and threadlings live 50% longer.' },
};
/** Exotic armor by class and slot (drops only for its class). The first per slot is the original v1.6 piece. */
export const EXOTIC_ARMOR = {
  vanguard: { helmet: ['An Insurmountable Skullfort', 'Mask of the Quiet One', 'Loreley Splendor Helm', 'Precious Scars'], arms: ['Synthoceps', 'Ursa Furiosa', 'Doom Fang Pauldron'], chest: ['Heart of Inmost Light', 'Hallowfire Heart', 'Hoarfrost-Z', 'Actium War Rig'], legs: ['Dunemarchers', 'Peacekeepers', 'Abeyant Leap', 'Path of Burning Steps'] },
  stalker: { helmet: ['Celestial Nighthawk', 'Graviton Forfeit', "Cyrtarachne's Facade", 'Mask of Bakris', "Assassin's Cowl"], arms: ["Liar's Handshake", "Young Ahamkara's Spine", 'Renewal Grasps', "Mechaneer's Tricksleeves"], chest: ['Raiden Flux', 'Lucky Raspberry', "Gyrfalcon's Hauberk"], legs: ['St0mp-EE5', 'Orpheus Rig', "Dragon's Shadow"] },
  arcanist: { helmet: ["Nezarec's Sin", 'Skull of Dire Ahamkara', "Verity's Brow", 'Crown of Tempests'], arms: ['Contraverse Hold', 'Sunbracers', 'Osmiomancy Gloves', 'Phoenix Cradle', 'Karnstein Armlets'], chest: ['Starfire Protocol', "Stormdancer's Brace", 'Vesper of Radius'], legs: ['Transversive Steps', 'Lunafaction Boots', 'Swarmers'] },
};
/** The level a Guardian of this class must reach before this exotic can drop (H26: a Darkness exotic waits for its subclass). */
export const exoticArmorLevel = (classId, name) => { const sub = EXOTIC_ARMOR_PERKS[name]?.sub; return sub ? CLASSES[classId].subclasses[sub]?.unlockLevel ?? 1 : 1; };
/** Every exotic armor piece a class can find, with its slot. `level` (H26): only pieces that Guardian level can find. */
export const exoticArmorFor = (classId, level = Infinity) => Object.entries(EXOTIC_ARMOR[classId]).flatMap(([slot, names]) => names.map((name) => ({ name, slot }))).filter((x) => level >= exoticArmorLevel(classId, x.name));

// ---------- Classes ----------
export const CLASSES = {
  vanguard: {
    id: 'vanguard', name: 'Titan', color: '#ff8b2b',
    base: CLASS_BASE.vanguard, jump: 'lift', jumpName: 'Catapult Lift (hold Space in air)',
    subclasses: {
      sunbreaker: {
        name: 'Sunbreaker', element: 'solar', color: '#ff8b2b', tagline: 'Walls, hammers, and fire.',
        defaults: { grenade: 'solar', class: 'barricade', aspects: ['pyre'] },
        abilities: {
          melee: { id: 'hammerthrow', name: 'Throwing Hammer', cd: 10, desc: 'Hurl a solar hammer. Walk over it after it lands to pick it up: your melee recharges instantly and you heal.' },
          super: { id: 'hammers', camera: 'third', name: 'Hammer of Sol', desc: 'For 15s hurl explosive solar hammers and take 70% less damage.' },
        },
      },
      striker: {
        name: 'Striker', element: 'arc', color: '#5fd3ff', tagline: 'Charge in and hit like lightning.',
        defaults: { grenade: 'pulse', class: 'barricade', aspects: ['amplitude'] },
        abilities: {
          melee: { id: 'charge', name: 'Shoulder Charge', cd: 9, desc: 'Sprint-tackle forward, slamming the first enemy you hit.' },
          super: { id: 'fists', camera: 'third', name: 'Fists of Havoc', desc: 'For 14s, each click is a lunging arc slam. Take 70% less damage and move faster.' },
        },
      },
      sentinel: {
        name: 'Sentinel', unlockLevel: 10, element: 'void', color: '#b07cff', tagline: 'A shield for the fireteam. Overshields and suppression.',
        defaults: { grenade: 'suppressor', class: 'barricade', aspects: ['resolve'] },
        abilities: {
          melee: { id: 'shieldthrow', name: 'Shield Throw', cd: 11, desc: 'Throw your shield to ricochet through up to 3 enemies. Grants an overshield.' },
          super: { id: 'sentinel', camera: 'third', name: 'Sentinel Shield', desc: 'For 15s: click to throw a shield that ricochets through enemies and returns, hold right-click to guard, V to bash.' },
        },
      },
      behemoth: { // U22 Darkness
        name: 'Behemoth', unlockLevel: 28, element: 'stasis', color: '#4d88ff', tagline: 'Crystal walls and a frozen fist.',
        defaults: { grenade: 'glacier', class: 'barricade', aspects: ['diamondlance'] },
        abilities: {
          melee: { id: 'shiver', name: 'Shiver Strike', cd: 10, desc: 'Lunge forward in a Stasis shoulder slam that slows the target and everything around it.' },
          super: { id: 'glacialquake', camera: 'third', name: 'Glacial Quake', desc: 'For 14s wield a Stasis gauntlet: click to slam a shockwave that slows and raises a cluster of crystals (walk or sprint through them to shatter them), right-click for a heavy slam that shatters everything frozen around you. Take 70% less damage.' },
        },
      },
      berserker: { // U22 Darkness
        name: 'Berserker', unlockLevel: 28, element: 'strand', color: '#35e366', tagline: 'Tear through them with a blade of thread.',
        defaults: { grenade: 'shackle', class: 'barricade', aspects: ['bannerofwar'] },
        abilities: {
          melee: { id: 'frenzied', name: 'Frenzied Blade', cd: 10, desc: 'Dash forward and slash with a Strand blade, severing everything in your path.' },
          super: { id: 'bladefury', camera: 'third', name: 'Bladefury', desc: 'For 13s wield two Strand blades: click for fast slashes that sever, right-click to hurl a blade that suspends where it lands. Take 70% less damage.' },
        },
      },
    },
  },
  stalker: {
    id: 'stalker', name: 'Hunter', color: '#ffb547',
    base: CLASS_BASE.stalker, jump: 'double', jumpName: 'Triple Jump (press Space in air)',
    subclasses: {
      gunslinger: {
        name: 'Gunslinger', element: 'solar', color: '#ffb547', tagline: 'Dodges, knives, and the Golden Gun.',
        defaults: { grenade: 'swarm', class: 'marksman', aspects: ['chainofwoe'] },
        abilities: {
          melee: { id: 'knife', name: 'Knife Trick', cd: 9, desc: 'Throw a flaming knife. Precision hits deal double damage.' },
          super: { id: 'revolver', camera: 'first', name: 'Golden Gun', desc: 'Six devastating solar shots that burn nearby enemies.' },
        },
      },
      nightstalker: {
        name: 'Nightstalker', element: 'void', color: '#b07cff', tagline: 'Smoke, invisibility, and tethers.',
        defaults: { grenade: 'axion', class: 'marksman', aspects: ['vanishing', 'abyssal'] },
        abilities: {
          melee: { id: 'snare', name: 'Snare Bomb', cd: 10, desc: 'Throw a smoke bomb that sticks, then bursts into a cloud that slows and weakens enemies.' },
          super: { id: 'tether', camera: 'third', name: 'Shadowshot', desc: 'Three void arrows that tether enemies: pulled, slowed, weakened, and burned.' },
        },
      },
      arcstrider: {
        name: 'Arcstrider', unlockLevel: 10, element: 'arc', color: '#5fd3ff', tagline: 'Up close and never still. Dodge, strike, repeat.',
        defaults: { grenade: 'flux', class: 'gambler', aspects: ['lethal', 'crackling'] },
        abilities: {
          melee: { id: 'combo', name: 'Combination Blow', cd: 9, desc: 'Lunging arc strike. A kill fully heals you and refunds half the melee.' },
          super: { id: 'staff', camera: 'third', name: 'Arc Staff', desc: 'For 14s, wield a staff: three-hit combos with a shockwave finisher, dodge freely with C, and take 70% less damage.' },
        },
      },
      revenant: { // U22 Darkness
        name: 'Revenant', unlockLevel: 28, element: 'stasis', color: '#4d88ff', tagline: 'Winter in a pair of kama.',
        defaults: { grenade: 'coldsnap', class: 'marksman', aspects: ['wintersshroud'] },
        abilities: {
          melee: { id: 'withering', name: 'Withering Blade', cd: 9, desc: 'Throw two Stasis kunai that seek enemies and slow them.' },
          super: { id: 'silencesquall', camera: 'third', name: 'Silence and Squall', desc: 'Throw two Stasis kama. Silence freezes every enemy where it lands; Squall becomes a storm that roams after enemies, slowing them.' },
        },
      },
      threadrunner: { // U22 Darkness
        name: 'Threadrunner', unlockLevel: 28, element: 'strand', color: '#35e366', tagline: 'Swing in on a thread and cut the line.',
        defaults: { grenade: 'grapple', class: 'gambler', aspects: ['threadedspecter'] },
        abilities: {
          melee: { id: 'spike', name: 'Threaded Spike', cd: 9, desc: 'Throw a Strand spike that ricochets through up to three enemies, severing them, then returns to you.' },
          super: { id: 'silkstrike', camera: 'third', name: 'Silkstrike', desc: 'For 12s wield a Strand rope dart: click to whip through enemies and unravel them, right-click to leap forward and slam. Take 70% less damage.' },
        },
      },
    },
  },
  arcanist: {
    id: 'arcanist', name: 'Warlock', color: '#b07cff',
    base: CLASS_BASE.arcanist, jump: 'glide', jumpName: 'Burst Glide (press Space in air)',
    subclasses: {
      voidwalker: {
        name: 'Voidwalker', element: 'void', color: '#b07cff', tagline: 'Heal, drain, and annihilate.',
        defaults: { grenade: 'vortex', class: 'rift', aspects: ['bloom'] },
        abilities: {
          melee: { id: 'siphon', name: 'Energy Drain', cd: 11, desc: 'Ranged void strike that restores health and shields.' },
          super: { id: 'nova', camera: 'third', name: 'Nova Bomb', desc: 'Hurl a massive ball of void energy that erases everything it hits, then leaves a void field for 6s that damages, weakens and suppresses enemies inside.' },
        },
      },
      stormcaller: {
        name: 'Stormcaller', unlockLevel: 10, element: 'arc', color: '#5fd3ff', tagline: 'Call down the storm.',
        defaults: { grenade: 'storm', class: 'empower', aspects: ['unlimitedpower'] },
        abilities: {
          melee: { id: 'chainl', name: 'Chain Lightning', cd: 10, desc: 'Ranged arc strike that jumps to three more enemies.' },
          super: { id: 'stormtrance', camera: 'third', name: 'Stormtrance', desc: 'For 12s, hold fire to pour chain lightning from your hands.' },
        },
      },
      dawnblade: { // shown as Sunsinger; the id stays 'dawnblade' so saves and fireteam messages keep working
        name: 'Sunsinger', element: 'solar', color: '#ffb547', tagline: 'Fire that heals. Abilities that never stop.',
        defaults: { grenade: 'solar', class: 'rift', aspects: ['icarus', 'giftsun'] },
        abilities: {
          melee: { id: 'snap', name: 'Incinerator Snap', cd: 9, desc: 'Snap your fingers: three explosions burst down a line ahead and set enemies burning.' },
          super: { id: 'songflame', camera: 'first', name: 'Song of Flame', desc: 'For 10s keep your guns: grenades and melees recharge almost instantly, your weapons deal 30% more damage, and nearby allies are empowered.' },
        },
      },
      shadebinder: { // U22 Darkness
        name: 'Shadebinder', unlockLevel: 28, element: 'stasis', color: '#4d88ff', tagline: 'Hold the battlefield still.',
        defaults: { grenade: 'duskfield', class: 'rift', aspects: ['frostpulse'] },
        abilities: {
          melee: { id: 'penumbral', name: 'Penumbral Blast', cd: 10, desc: 'Fire a burst of Stasis from your staff that freezes the enemy it hits and slows everyone near it.' },
          super: { id: 'winterswrath', camera: 'third', name: "Winter's Wrath", desc: 'For 12s wield a Stasis staff: click to fire shards that freeze the enemy they hit, right-click to send out a shockwave that shatters every frozen enemy in front of you. Take 70% less damage.' },
        },
      },
      broodweaver: { // U22 Darkness
        name: 'Broodweaver', unlockLevel: 28, element: 'strand', color: '#35e366', tagline: 'Weave threadlings and let them hunt.',
        defaults: { grenade: 'threadling', class: 'rift', aspects: ['weaverscall'] },
        abilities: {
          melee: { id: 'needle', name: 'Arcane Needle', cd: 9, desc: 'Throw three Strand needles that home in on enemies and unravel them.' },
          super: { id: 'needlestorm', camera: 'third', name: 'Needlestorm', desc: 'Rain a storm of Strand needles on the ground in front of you. They unravel everything they hit, then become threadlings that hunt the survivors.' },
        },
      },
    },
  },
};

// ---------- U27 Prismatic ----------
// A curated pick list per class: one super, melee, grenade and aspect per element (five of each). Every id already exists; the abilities
// keep their own element. Class abilities and jumps: all of the class's own.
export const PRISMATIC = {
  stalker: {
    supers: ['tether', 'revolver', 'stormsedge', 'silencesquall', 'silkstrike'],
    melees: ['snare', 'knife', 'combo', 'withering', 'spike'],
    grenades: ['axion', 'swarm', 'flux', 'duskfield', 'grapple'],
    aspects: ['executioner', 'gunpowder', 'ascension', 'wintersshroud', 'threadedspecter'],
  },
  vanguard: {
    supers: ['twilight', 'hammers', 'thundercrash', 'glacialquake', 'bladefury'],
    melees: ['shieldthrow', 'hammerthrow', 'charge', 'shiver', 'frenzied'],
    grenades: ['suppressor', 'solar', 'pulse', 'glacier', 'shackle'],
    aspects: ['unbreakable', 'consecration', 'knockout', 'diamondlance', 'drengrslash'],
  },
  arcanist: {
    supers: ['nova', 'songflame', 'stormtrance', 'winterswrath', 'needlestorm'],
    melees: ['siphon', 'snap', 'chainl', 'penumbral', 'needle'],
    grenades: ['vortex', 'healing', 'storm', 'coldsnap', 'threadling'],
    aspects: ['feedvoid', 'hellion', 'surge', 'bleakwatcher', 'weaverscall'],
  },
};
/** The Prismatic grenade Transcendence swaps in (js/prismatic.js), per class. */
export const PRISMATIC_GRENADES = { vanguard: 'hailfire', stalker: 'electrified', arcanist: 'freezing' };
// The subclass is built from the class's own abilities so the descriptions stay in one place. Its first super and melee are the defaults.
const PRISM_BASE = { vanguard: 'sunbreaker', stalker: 'nightstalker', arcanist: 'voidwalker' };
for (const [classId, c] of Object.entries(CLASSES)) {
  const base = c.subclasses[PRISM_BASE[classId]], L = PRISMATIC[classId];
  const find = (key, id) => Object.values(c.subclasses).map((sc) => sc.abilities[key]).find((x) => x.id === id);
  c.subclasses.prismatic = {
    name: 'Prismatic', element: 'prismatic', color: ELEMENTS.prismatic.color, prismatic: true,
    tagline: 'Light and Darkness in one hand. Mix any element.',
    defaults: { grenade: L.grenades[1], class: base.defaults.class, aspects: L.aspects.slice(0, 2) },
    abilities: { melee: find('melee', L.melees[0]) || base.abilities.melee, super: find('super', L.supers[0]) || base.abilities.super },
  };
}

/** Merged class + subclass data. Falls back to the class's first subclass. */
export function classKit(classId, subId) {
  const c = CLASSES[classId];
  const ids = Object.keys(c.subclasses);
  const sid = c.subclasses[subId] ? subId : ids[0];
  const sub = c.subclasses[sid];
  return { ...c, ...sub, className: c.name, subclassId: sid, subclass: sub.name, color: sub.color };
}

// ---------- Enemies ----------
export const ENEMY_TYPES = {
  grunt: { hp: 95, speed: 3.4, range: 26, prefer: 14, fireCd: [1.9, 3.0], burst: 3, burstGap: 0.14, dmg: 6, projSpeed: 26, shotSize: 0.11, scale: 1.0, closeMelee: true },
  rusher: { hp: 70, speed: 7.2, melee: true, meleeDmg: 16, scale: 0.9 },
  // U13a: Cursed Thrall (Hive) and Explosive Shank (Fallen). Numbers for the blast are in ai.js SUICIDE.
  suicide: { hp: 45, speed: 7.0, suicide: true, scale: 0.9 },
  captain: { hp: 300, shield: 180, speed: 3.8, range: 30, prefer: 16, fireCd: [1.6, 2.6], burst: 5, burstGap: 0.1, dmg: 7, projSpeed: 30, shotSize: 0.12, scale: 1.2, closeMelee: true },
  heavy: { hp: 900, speed: 2.3, range: 34, prefer: 13, fireCd: [2.8, 3.8], burst: 1, burstGap: 0.2, dmg: 26, projSpeed: 17, shotSize: 0.3, splash: 3, scale: 1.65, closeMelee: true },
  boss: { hp: 5200, shield: 1500, speed: 2.6, range: 45, prefer: 16, fireCd: [1.6, 2.4], burst: 5, burstGap: 0.12, dmg: 12, projSpeed: 24, shotSize: 0.22, splash: 2.5, scale: 2.6, closeMelee: true },
};

// ---------- Locations ----------
export const LOCATIONS = [
  {
    id: 'earth', name: 'The Cosmodrome', planetName: 'Earth', faction: 'Fallen',
    desc: 'The rusted launch yards of Old Russia, where humanity once reached for the stars. House of Devils Fallen pick through the wreckage of the Golden Age.',
    fog: [40, 190], sunDir: [0.6, 1, 0.35], light: { hemi: 1.6, sun: 2.4 },
    colors: { sky: 0xe7b585, fog: 0xdcaa7c, hemiTop: 0xffe3bd, hemiBot: 0x5e4a36, sun: 0xfff1d8, ground: 0x9c7d57, ground2: 0x8a6c47, rock: 0x7f6f5f, rock2: 0x675a4c, wall: 0x8c8378, metal: 0x6d7279, accent: 0xb0562c, crate: 0x7a8a5a, foliage: 0x3f5a3a, enemy: 0x46627f, enemy2: 0x262f3a, eye: 0x7fd8ff },
    planetColors: { sea: true, c: [0x2b5d8f, 0x3f7d4a, 0x8a7350, 0xe2e2e2] }, atmo: 0x6fb2ff,
    skyBody: { color: 0xeaeef2, size: 38, pos: [-260, 150, -420] },
    enemyNames: { grunt: 'Vandal', rusher: 'Dreg', captain: 'Fallen Captain', heavy: 'Fallen Brig', suicide: 'Explosive Shank' },
    zoneNames: ['The Steppes', 'Skywatch', 'The Divide', 'Forgotten Shore', 'Rocketyard', 'Mothyards'],
    missions: [
      { id: 'e1', mood: 'dawn', name: 'A Guardian Rises', power: 10, zones: 3, boss: { name: 'Riksis, Devil Archon', element: 'arc' , model: 'archon' }, desc: 'Your Ghost has brought you back. Fight through the Fallen and get to the Wall.' },
      { id: 'e2', mood: 'day', name: 'The Last Array', power: 19, zones: 3, boss: { name: 'Sepiks Prime', element: 'solar' , model: 'servitor' }, desc: 'Restore the old Rasputin array and reach out to the stars.' },
      { id: 'e3', mood: 'dusk', name: "The Devils' Lair", power: 28, zones: 4, boss: { name: 'Draksis, Winter Kell', element: 'void' , model: 'kell' }, desc: 'Strike at the heart of the House of Devils and bring down their Kell.' },
    ],
    // U17a: the free-roam patrol zone (js/patrol-earth.js, js/patrol.js). Not a mission: no zones to clear, no timer, no end.
    patrol: { id: 'e_patrol', mood: 'day', name: 'Cosmodrome Patrol', power: 10, zones: 0, boss: { name: '', element: 'solar', model: 'archon' }, desc: 'Roam the Cosmodrome. Activate beacons, join public events, and ride a Sparrow across the yard.' },
  },
  {
    id: 'moon', name: 'The Hellmouth', planetName: 'Moon', faction: 'Hive',
    desc: 'The Hive have carved a fortress into the Moon. Below the Hellmouth, the brood of Crota waits in the dark.',
    fog: [30, 165], sunDir: [-0.4, 1, 0.5], light: { hemi: 1.7, sun: 2.0 },
    colors: { sky: 0x0b0e16, fog: 0x161c29, hemiTop: 0xaab6cc, hemiBot: 0x2a2e36, sun: 0xd8e4ff, ground: 0x9da2a8, ground2: 0x8a8f95, rock: 0x6c7177, rock2: 0x575c62, wall: 0x7d7f86, metal: 0x50555d, accent: 0x58ff9c, crate: 0x5c6a62, foliage: 0x3b4a44, enemy: 0xd6cfb8, enemy2: 0x3a382f, eye: 0x6dff8e },
    planetColors: { sea: false, c: [0x5d6268, 0x7d8288, 0x9ea3a8, 0xc8ccd0] }, atmo: 0x9fb4d0,
    skyBody: { color: 0x4d8fd8, size: 60, pos: [200, 120, -400] },
    enemyNames: { grunt: 'Acolyte', rusher: 'Thrall', captain: 'Knight', heavy: 'Ogre', suicide: 'Cursed Thrall' },
    zoneNames: ["Archer's Line", 'Anchor of Light', 'Hellmouth', 'Temple of Crota', 'Gatehouse', "World's Grave"],
    missions: [
      { id: 'm1', mood: 'night', name: 'The Dark Beyond', power: 37, zones: 3, boss: { name: 'Sardok, Eye of Oryx', element: 'void' , model: 'knight' }, desc: 'Follow the trail of a lost Guardian into the Hive tunnels.' },
      { id: 'm2', mood: 'night', name: 'Chamber of Night', power: 46, zones: 4, boss: { name: 'Omnigul, Will of Crota', element: 'arc' , model: 'wizard' }, desc: 'Silence the wizard whose screams carry Crota\'s will across the Moon.' },
      { id: 'm3', mood: 'storm', name: "Crota's End", power: 55, zones: 4, boss: { name: 'Crota, Son of Oryx', element: 'solar' , model: 'crota' }, desc: 'Descend into the Hellmouth and end the god-prince of the Hive.' },
    ],
    // U17b: the free-roam patrol zone (js/patrol-moon.js, js/patrol.js)
    patrol: { id: 'm_patrol', mood: 'day', name: 'Lunar Patrol', objective: 'Patrol the Moon', power: 37, zones: 0, boss: { name: '', element: 'void', model: 'knight' }, desc: 'Roam the Moon. Activate beacons, join public events, and ride a Sparrow across the craters.' },
  },
  {
    id: 'mars', name: 'Meridian Bay', planetName: 'Mars', faction: 'Cabal',
    desc: 'The Cabal Sand Eaters hold the red dunes of Mars. Their soldiers are bigger, their walls are thicker, and their guns are much bigger.',
    fog: [40, 190], sunDir: [0.3, 1, -0.4], light: { hemi: 1.5, sun: 2.5 },
    colors: { sky: 0xe39a6b, fog: 0xd98c5e, hemiTop: 0xffd2b0, hemiBot: 0x5c2c1c, sun: 0xfff0da, ground: 0xc0633b, ground2: 0xa9542f, rock: 0x8a3f25, rock2: 0x70321f, wall: 0x9a7d6a, metal: 0x5c5651, accent: 0xffcb47, crate: 0x6e5e4a, foliage: 0x5b3a2a, enemy: 0x8b2c24, enemy2: 0x3a2420, eye: 0xffb347 },
    planetColors: { sea: false, c: [0x7a3420, 0xb3552f, 0xd07a45, 0xe8c4a0] }, atmo: 0xff9a6a,
    skyBody: { color: 0xbfa898, size: 18, pos: [-200, 170, -380] },
    enemyNames: { grunt: 'Legionary', rusher: 'War Beast', captain: 'Centurion', heavy: 'Colossus' },
    zoneNames: ['The Barrens', 'Scablands', 'The Buried City', 'Dust Palace', 'Valley of Kings', 'Hollows'],
    missions: [
      { id: 'r1', mood: 'day', name: 'The Buried City', power: 64, zones: 4, boss: { name: 'Valus Ta\'aurc', element: 'solar' , model: 'valus' }, desc: 'Push through the Cabal lines into the ruins buried under the sand.' },
      { id: 'r2', mood: 'dusk', name: 'Dust Palace', power: 73, zones: 4, boss: { name: 'Bracus Zahn', element: 'void' , model: 'bracus' }, desc: 'Storm the Cabal command post and bring down the Bracus who holds it.' },
      { id: 'r3', mood: 'storm', name: 'The Red War', power: 82, zones: 5, boss: { name: 'Dominus Ghaul', element: 'arc' , model: 'ghaul' }, desc: 'The Red Legion\'s commander has come for the Light. Send him back to the dark.' },
    ],
    // U17b: the free-roam patrol zone (js/patrol-mars.js, js/patrol.js)
    patrol: { id: 'r_patrol', mood: 'day', name: 'Martian Patrol', objective: 'Patrol Mars', power: 64, zones: 0, boss: { name: '', element: 'solar', model: 'valus' }, desc: 'Roam the Red Legion\'s dunes. Activate beacons, join public events, and ride a Sparrow past the buried towers.' },
  },
  {
    id: 'io', name: 'Io', planetName: 'Io', faction: 'Cabal',
    desc: 'The moon the Traveler touched last, sulfur-yellow under the bulk of Jupiter. The Red Legion drill for its secrets, the Taken stalk the Rupture and the Vex guard the Pyramidion.',
    fog: [36, 190], sunDir: [0.6, 1, -0.3], light: { hemi: 1.7, sun: 2.2 },
    colors: { sky: 0xd8c08a, fog: 0xc8b07a, hemiTop: 0xfff0c8, hemiBot: 0x5a3e26, sun: 0xfff2d0, ground: 0xc9b46a, ground2: 0xb39a52, rock: 0x9a5a34, rock2: 0x6e3e26, wall: 0x8a8478, metal: 0x55504a, accent: 0xff5a2a, crate: 0x6a5a40, foliage: 0x5ab8a8, enemy: 0x7a3a2a, enemy2: 0x2a1c18, eye: 0xff7a3a },
    planetColors: { sea: false, c: [0x8a5a2a, 0xc9a24a, 0xe2cf7a, 0xf4ecc0] }, atmo: 0xffe08a,
    skyBody: { color: 0xd8a878, size: 120, pos: [-320, 190, -460] },
    enemyNames: { grunt: 'Legionary', rusher: 'War Beast', captain: 'Centurion', heavy: 'Colossus' },
    zoneNames: ['Lost Oasis', "Giant's Scar", 'The Rupture', 'Terrabase Charon', 'Echo Mesa', 'Excavation Site XII', 'Aphix Conduit', 'The Pyramidion'],
    missions: [
      { id: 'io2', mood: 'day', name: 'Echo Mesa', power: 91, zones: 4, boss: { name: 'The Psion Flayers', element: 'solar', model: 'psionflayer' }, desc: 'Break the Red Legion lines from Terrabase Charon to the great drill and silence the Psions running it.' },
      { id: 'io1', mood: 'dawn', name: 'Sacred Ground', power: 100, zones: 3, boss: { name: 'Malok-Ra, Taken Captain', element: 'void', model: 'takencaptain' }, desc: 'Cross the Lost Oasis and Giant\'s Scar to the Rupture, where the Taken have gathered at the Traveler\'s last touch.' },
      { id: 'io3', mood: 'night', name: 'The Pyramidion', power: 109, zones: 4, boss: { name: 'Protheon, Modular Mind', element: 'arc', model: 'vexmind' }, desc: 'Descend past Excavation Site XII into the Vex Pyramidion and take apart the Mind that guards it.' },
    ],
    // U17e: the free-roam patrol zone (js/patrol-io.js, js/patrol.js)
    patrol: { id: 'i_patrol', mood: 'day', name: 'Io Patrol', objective: 'Patrol Io', power: 109, zones: 0, boss: { name: '', element: 'void', model: 'broodwizard' }, desc: 'Roam the green canyons of Io. Activate beacons, join public events, ride a Sparrow along the dirt roads, and walk the vast Vex hall under the Pyramidion.' },
  },
  {
    id: 'titan', name: 'New Pacific Arcology', planetName: 'Titan', faction: 'Hive', sea: true,
    desc: 'A Golden Age city on stilts rises out of the methane seas of Saturn\'s largest moon. The Hive have nested in its flooded towers.',
    fog: [24, 150], sunDir: [-0.3, 1, 0.6], light: { hemi: 1.7, sun: 1.6 },
    colors: { sky: 0x9fb5a9, fog: 0xa9bcae, hemiTop: 0xd8e6dc, hemiBot: 0x3a4a44, sun: 0xfff4e0, ground: 0x6f7a74, ground2: 0x5f6a64, rock: 0x4f5a55, rock2: 0x414b47, wall: 0xc9cfcb, metal: 0x7a8580, accent: 0xffc56a, crate: 0x8a7a5a, foliage: 0x3b4a44, sea: 0x2f4f4a, enemy: 0xd6cfb8, enemy2: 0x2a2d2a, eye: 0x6dff8e },
    planetColors: { sea: true, c: [0x2f4a46, 0x8c7a52, 0xb59a62, 0xdcc48e] }, atmo: 0xe8c890,
    skyBody: { color: 0xe0c89a, size: 80, pos: [300, 170, -420], ring: true },
    enemyNames: { grunt: 'Acolyte', rusher: 'Thrall', captain: 'Knight', heavy: 'Ogre', suicide: 'Cursed Thrall' },
    zoneNames: ['The Rig', "Siren's Watch", 'The Solarium', 'Arcology Interior', 'The Methane Sea', 'Spine of Keres'],
    missions: [
      { id: 't1', mood: 'storm', name: 'Hope', power: 118, zones: 4, boss: { name: 'Kathok, Swordbearer', element: 'arc' , model: 'swordbearer' }, desc: 'Find the Guardians holed up in the Arcology and break the Hive siege on the rigs.' },
      { id: 't2', mood: 'day', name: 'The Sunken Labs', power: 127, zones: 4, boss: { name: 'Ir Halak, Brood Wizard', element: 'void' , model: 'broodwizard' }, desc: 'Push into the flooded labs where the Hive are growing something in the dark.' },
      { id: 't3', mood: 'dusk', name: "Savathûn's Song", power: 136, zones: 5, boss: { name: "Sedrak, Song of Savathûn", element: 'solar' , model: 'shrieker' }, desc: 'Silence the Hive choir singing Savathûn\'s song beneath the Arcology.' },
    ],
    // U17c: the free-roam patrol zone (js/patrol-titan.js, js/patrol.js)
    patrol: { id: 't_patrol', mood: 'day', name: 'Titan Patrol', objective: 'Patrol Titan', power: 118, zones: 0, boss: { name: '', element: 'void', model: 'broodwizard' }, desc: 'Roam the rigs and the ruined biosphere high above the methane sea. Activate beacons, join public events, and ride a Sparrow along the pipe bridges.' },
  },
  {
    id: 'tangled', name: 'The Tangled Shore', planetName: 'The Reef', faction: 'Scorn', // U17d: the Scorn replaced the Fallen here
    desc: 'A lawless snarl of asteroids lashed together with Fallen cable and scrap. The Spider runs the markets; Uldren\'s Barons run everything else.',
    fog: [34, 175], sunDir: [0.5, 1, 0.2], light: { hemi: 1.6, sun: 2.1 },
    colors: { sky: 0x8a78a8, fog: 0x7c6c98, hemiTop: 0xeadcff, hemiBot: 0x3a2e38, sun: 0xffe2c4, ground: 0x7a5e52, ground2: 0x6a5048, rock: 0x5e4842, rock2: 0x4a3a36, wall: 0x6e6460, metal: 0x58606a, accent: 0xff9a3c, crate: 0x6a5a48, foliage: 0x4a3a4a, enemy: 0x5a4a78, enemy2: 0x241e2c, eye: 0xc37aff },
    planetColors: { sea: false, c: [0x3a2e3a, 0x6a5048, 0x8a7a6a, 0xb8a890] }, atmo: 0xb89aff,
    skyBody: { color: 0xd8c8b0, size: 34, pos: [-240, 150, -400] },
    enemyNames: { grunt: 'Vandal', rusher: 'Dreg', captain: 'Baron\'s Captain', heavy: 'Fallen Brig', suicide: 'Explosive Shank' },
    zoneNames: ["Thieves' Landing", 'The Rift', 'Four-Holed Cove', "Trapper's Cave", 'Jetsam of Saturn', 'Spider\'s Market'],
    missions: [
      { id: 'ts1', mood: 'dusk', name: 'The Trickster', power: 145, zones: 3, boss: { name: 'Araskes, the Trickster', element: 'arc' , model: 'baron' }, desc: 'Chase one of Uldren\'s Barons through the scrap alleys of Thieves\' Landing. Mind the mines.' },
      { id: 'ts2', mood: 'night', name: 'The Mindbender', power: 154, zones: 4, boss: { name: 'Reksis Vahn, the Mindbender', element: 'void' , model: 'mindbender' }, desc: 'Follow the Mindbender\'s Hive-tainted crew down through the Rift to his ritual cavern.' },
      { id: 'ts3', mood: 'storm', name: 'Scorned', power: 163, zones: 4, boss: { name: 'Fikrul, the Fanatic', element: 'solar' , model: 'fanatic' }, desc: 'Cross the wreck fields of Jetsam of Saturn and end the Fanatic who raises the Scorn.' },
    ],
    // U17f: the free-roam patrol zone (js/patrol-tangled.js, js/patrol.js)
    patrol: { id: 'ts_patrol', mood: 'day', name: 'Tangled Shore Patrol', objective: 'Patrol the Tangled Shore', power: 145, zones: 0, boss: { name: '', element: 'arc', model: 'baron' }, desc: "Roam the chained rocks of the Reef over the cloud abyss. Visit the Spider in his lair, activate beacons, join public events, and mind the edge." },
  },
  {
    id: 'dc', name: 'The Dreaming City', planetName: 'Dreaming City', faction: 'Taken',
    desc: "The Awoken Queen's hidden capital, ivory towers and crystal gardens under a violet sky. Oryx's Taken have broken through the veil and nest around the last Ahamkara's brood.",
    fog: [28, 170], sunDir: [0.2, 1, 0.4], light: { hemi: 1.7, sun: 1.9 },
    colors: { sky: 0xb9a6d8, fog: 0xa898c8, hemiTop: 0xf3e6ff, hemiBot: 0x4a3a5a, sun: 0xffe9c8, ground: 0x8f8aa0, ground2: 0x7d7890, rock: 0x6a6482, rock2: 0x564f6e, wall: 0xd9d2c4, metal: 0x8a8aa8, accent: 0xffd36b, crate: 0x8a7a68, foliage: 0x5a7a68, enemy: 0x2a2438, enemy2: 0x0e0b16, eye: 0xff9a3c },
    planetColors: { sea: false, c: [0x4a3a6a, 0x8a78b0, 0xc7b4e8, 0xf0e6ff] }, atmo: 0xc7a8ff,
    skyBody: { color: 0xf4e3c8, size: 52, pos: [260, 160, -430] },
    enemyNames: { grunt: 'Taken Acolyte', rusher: 'Taken Thrall', captain: 'Taken Captain', heavy: 'Taken Phalanx' },
    zoneNames: ['Divalian Mists', 'Rheasilvia', 'The Strand', 'Gardens of Esila', 'Spine of Keres', 'Harbinger\'s Seclude', 'The Wishing Chamber'],
    // U17g: the free-roam patrol zone (js/patrol-dreaming.js, js/patrol.js)
    patrol: { id: 'dc_patrol', mood: 'dusk', name: 'Dreaming City Patrol', objective: 'Patrol the Dreaming City', power: 165, zones: 0, boss: { name: '', element: 'void', model: 'takenchampion' }, desc: 'Roam the cliffs and towers of the Dreaming City under the torn ring. Hold the Blind Well, walk the Gardens and the palace, activate beacons, join public events, and mind the edge.' },
    missions: [
      { id: 'dc1', mood: 'dusk', name: 'The Divalian Mists', power: 172, zones: 4, boss: { name: 'The Corrupted Champion', element: 'void', model: 'takenchampion' }, desc: 'Petra Venj waits at the gate. The Taken have torn the veil, and the Mists swallow everything past ten metres. Light the beacons and hold the line.' },
      { id: 'dc2', mood: 'day', name: 'The Spine of Keres', power: 181, zones: 4, boss: { name: 'Morgeth, the Spirekeeper', element: 'solar', model: 'morgeth' }, desc: 'Mara Sov asks you to climb the Spine to the Oracle. Morgeth holds the temple, and Mara has something to tell you.' },
      { id: 'dc3', mood: 'storm', name: 'The Wishing Chamber', power: 190, zones: 4, boss: { name: "Veshra, Riven's Brood", element: 'void', model: 'veshra' }, desc: "Riven's whisper fills the chamber in voices you know. Destroy her Blight and her child, and hear what she says of the Emperor." },
    ],
  },
  {
    id: 'leviathan', name: 'The Leviathan', planetName: 'The Leviathan', faction: 'Cabal',
    desc: "Emperor Calus's world-ship, white marble and gold, a feast prepared in your honor. Accept his invitation and end the Emperor on his throne.",
    fog: [34, 180], sunDir: [0.3, 1, 0.2], light: { hemi: 1.5, sun: 1.5 },
    colors: { sky: 0xe6d9bc, fog: 0xd8c9a8, hemiTop: 0xfff6e2, hemiBot: 0xb8a888, sun: 0xfff0d8, ground: 0xd8d0c0, ground2: 0xcbc2b0, rock: 0xbfb5a0, rock2: 0xa99f8c, wall: 0xe4dccb, metal: 0xb9a98a, accent: 0xffc247, crate: 0x5a4a3a, foliage: 0x3a6a4a, enemy: 0x8a6a2a, enemy2: 0x2a2018, eye: 0xffc247, loyalist: true },
    planetColors: { sea: false, c: [0x2a1c34, 0x6a5a4e, 0xffc247, 0xffe3a8] }, atmo: 0xffc247,
    skyBody: { color: 0xd8a64a, size: 90, pos: [-300, 180, -440] },
    enemyNames: { grunt: 'Loyalist Legionary', rusher: 'War Beast', captain: 'Loyalist Centurion', heavy: 'Loyalist Colossus' },
    zoneNames: ['Docking Bay', 'The Pleasure Gardens', 'The Royal Pools', 'The Gauntlet', 'The Throne Room'],
    missions: [
      { id: 'lev1', name: "The Emperor's Throne", power: 200, zones: 5, boss: { name: 'Emperor Calus', element: 'void', model: 'emperorCalus' }, desc: "Cross the docking bay, the Pleasure Gardens, the Royal Pools and the Gauntlet to the Emperor's throne. Calus is expecting you." },
    ],
  },
];

// ---------- Activities ----------
// U40: arenas the wave modes use that belong to no mission (their maps are ts_arena and r_arena in the level files).
export const WAVE_ARENAS = [
  { loc: 'tangled', def: { id: 'ts_arena', name: "Thieves' Landing Square", mood: 'dusk', power: 145, zones: 1, boss: { name: 'Hiraks, the Mad Bomber', element: 'solar', model: 'baron' }, desc: 'The open market of Thieves\' Landing.' } },
  { loc: 'mars', def: { id: 'r_arena', name: 'Glacier Basin', mood: 'day', power: 73, zones: 1, boss: { name: 'Primus Sha\'aull', element: 'void', model: 'bracus' }, desc: 'A Cabal dig on the Martian ice.' } },
];
/** U40: mission boss rooms too closed in for wave fights (The Throne Hangar, The Mindbender's Cavern). Their missions keep them. */
export const NOT_ARENAS = ['r2', 'ts2'];
/** The wave modes' arena pool: [{ li, mi }] for a mission's boss room, [{ li, extra }] for one of WAVE_ARENAS. */
export const arenaPool = () => [
  ...LOCATIONS.flatMap((l, li) => l.missions.map((m, mi) => ({ id: m.id, li, mi }))).filter((a) => !NOT_ARENAS.includes(a.id)).map(({ li, mi }) => ({ li, mi })),
  ...WAVE_ARENAS.map((a, extra) => ({ li: LOCATIONS.findIndex((l) => l.id === a.loc), extra })),
];

// Wave modes played on boss arenas; every 10th wave is that arena's boss.
export const ACTIVITIES = [
  { id: 'horde', name: 'Horde', waves: 30, chestEvery: 5, arenaEvery: 10, desc: 'Survive 30 waves. A cache every 5 waves, a new arena and its boss every 10, and a guaranteed exotic at the end.' },
  // U24: the roguelike run: boons, the Horde kit, a sealed arena. Classic Horde above is unchanged.
  { id: 'horde_rogue', name: 'Roguelike Horde', roguelike: true, waves: 30, chestEvery: 5, arenaEvery: 10, desc: 'Survive 30 waves as a roguelike run. You start with a random legendary primary, special and heavy, and open the boon orbs your kills leave behind. Boss rooms are sealed, and the arena moves every 10 waves. A cache every 5 waves and a guaranteed exotic at the end. Boons and weapon swaps last only for the run.' },
  { id: 'endless', name: 'Endless', waves: Infinity, chestEvery: 5, arenaEvery: 10, desc: 'The waves never stop and keep getting harder. A cache every 5 waves, a new arena every 10, and past wave 30 a guaranteed exotic every 10 waves. How long can you last?' },
  // U24: the roguelike run without an end: boons, the Horde kit, a sealed arena, and a curve that never stops rising
  { id: 'endless_rogue', name: 'Roguelike Endless', roguelike: true, waves: Infinity, chestEvery: 5, arenaEvery: 10, desc: 'Horde with no end. You start with a random legendary primary, special and heavy, and open the boon orbs your kills leave behind. Enemies keep getting denser and tougher, and bosses faster. A cache every 5 waves, a new sealed arena every 10, and past wave 30 a guaranteed exotic every 10 waves. Boons and weapon swaps last only for the run.' },
];

export const CONTROLS = [
  ['WASD', 'Move'], ['Shift', 'Sprint'], ['Space', 'Jump / class jump'], ['Mouse', 'Look'],
  ['LMB', 'Fire'], ['RMB', 'Aim down sights'], ['R', 'Reload'], ['1 2 3 / Wheel', 'Switch weapon'],
  ['Q', 'Grenade'], ['B', 'Melee'], ['Hold E', 'Revive a teammate'], ['V', 'Charged melee ability'], ['C', 'Class ability'], ['F', 'Super'], ['E', 'Interact'], ['I', 'Character (gear, mods, vault)'], ['Esc', 'Pause'],
];
