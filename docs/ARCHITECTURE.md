# Architecture notes

The module map is in the README. These notes cover systems added during the overhaul and the rules for extending them.

## Save (`js/save.js`)
- Key `afterlight_save_v2`, `version: SAVE_VERSION` (currently 16: v3 added loadouts, v4 weapon archetypes, v5 armor stats and mods, v6 sets, shaders and characters, v7 `exoticsFound`, v8 XP on the v2.0 curve, v16 Seasonal Artifacts and Loadouts, additive, see the Artifacts section).
- Changing the save shape means: add `MIGRATIONS[n]` (upgrades version n to n + 1 in place), bump `SAVE_VERSION`, and add a fixture test in `tools/tests.js`. `loadSave` runs the steps in order and refuses saves from a newer version without touching them.
- Pre-overhaul saves (`afterlight_save_v1`) are copied once to `afterlight_backup_v1`, then removed. A new Guardian takes only its settings.
- Storage is swappable (`useStorage`) so tests never touch the real save.

## Progression (`js/progression.js`)
- Pure data and functions: `XP` values, `xpToNext` curve, `levelInfo`, `rewardAt`, `RARITY_CURVE` + `rollRarity`, `LIGHT_CAP`.
- Level is derived from total XP (`save.progression.xp`) and never stored, so it can't drift. Claimed rewards are `save.progression.claimed` (level numbers).
- Level is account-wide (shared by every class, like the shared inventory). Subclass gating reads `unlockLevel` on the subclass in `data.js`; `activeKit` falls back to a starter if the stored choice is locked.
- XP is awarded through `gainXp` in `game.js`. Kills award it on every fireteam member's machine (host via `killEnemy`, members via the `kill` message in `coop.js`). Mission and cache XP go to whoever opens the cache.
- Drop rarity reads the player's level. Boss caches read a few levels higher (`bonus`), and the first item keeps its rare floor.

## Armor, mods and orbs (`js/armor.js`, `js/mods-ui.js`)
- `js/armor.js` is pure data and rules. `STAT_KEYS` (six stats, 0 to 100, tier = stat / 10), `CLASS_BASE`, `CLASS_STAT`, tier functions (`cooldownMult`, `superRateMult`) and the calibrated `speedMult`, `shieldMax`, `regenDelay`, `regenRate`. `MODS` holds all 57 mods (`slot`: `any` for stat mods in socket 0, or one armor slot; `cost`; `unlock` level). `ORB`, `CHARGE`, `MODS_TUNE` hold the numbers.
- An armor piece is `{ stats: { mob, res, rec, dis, int, str }, mods: [socket0..socket3] }`. `activeMods(item, level)` is the one rule for what works (right socket, unlocked, within energy, level 5 or above); `setMod` validates a change. `armorStats(classId, items, level)` gives the six stats and `modCounts` the mod counts that `Player.ap` reads (the former perks kept their ids, so `ap.handson`, `ap.dynamo` and the rest still work).
- `Player.applyStats` derives speed, shield, regen and `cdMax` from the stats (plus Fonts while armor is charged); change a stat source and call it. `statBase` is the stats without charge.
- Orbs: `Player.spawnOrb` sends an `orb` ability fx; every screen replays it (`abilities.js`), whoever touches it first calls `pickupOrb` and sends `orbc`, which removes it elsewhere. Armor charge is `armorCharge` / `armorChargeT` (not `charge`, which is the shoulder-charge state) mirrored to the `charge` status for the buff HUD.
- Kill mods go through `Player.modsOnKill` and hit mods through `Player.modOnHit`. They match grenade, melee and class ability use by time windows (`grenadeWin`, `meleeWin`, `classWin`). Anything with `companion: true` or `jolted: true` is a chain: no orbs, no Hands-On, no traces, weapon-kill super.
- Enemy melee and splash damage go through `damagePlayer(amount, from, 'melee' | 'splash')` so the resistance mods apply.
- The Mods screen (`mods-ui.js`) is a `.cs-mods` overlay inside the character screen; hovering a socket shows the list (CSS), clicking pins it.

## Characters (`js/save.js`)
- One Guardian per class. The active one's gear is `s.inventory` / `s.equipped`; the others wait in `s.chars[classId] = { inventory, equipped }`. `switchCharacter` swaps them (a first-time class gets `starterKit`). Everything that reads the inventory keeps working on the active Guardian.
- Shared: XP/level, glimmer, `s.shaders.owned`, `s.vault`, `s.cleared`. Per Guardian: Light (`playerPower` / `charPower`), subclass and loadouts (already keyed by class), applied shader.
- Armor carries `classId` (exotics too). `usableBy(it, classId)` is the rule: `equipItem` refuses other-class armor and `fromVault` won't hand it out. Drops pass the class being played to `rollItem` / `makeArmor`.
- Exotic armor: `EXOTIC_ARMOR[classId][slot]` is a list (two per slot since v1.7; the first is the v1.6 piece), `exoticArmorFor(classId)` flattens it (`data.js`). Perks in `EXOTIC_ARMOR_PERKS` with ids the Player checks in `this.exo`; their numbers live in `combat.js`.
- Exotic duplicate protection: `rollItem(..., found)` with `save.exoticsFound` picks exotics through `pickExotic` (`loot.js`). `noteExotic` (`save.js`) records one whenever it reaches the player (`addItem`, reward claims, auto-dismantle). The list is shared by every Guardian.

## Style: looks, sets, shaders (`js/style.js`, `js/characters.js`)
- `style.js` is pure data and rules. `LOOKS` (palette or null for class colors, plus a variant per slot: visor, crest, cuff, plate, shoulder, knee, shin), `SETS` (one per destination id: piece names, bonus text, look; the Crucible set's bonus is Spoils of War, H50), `SET_TUNE`, `SHADERS`, `lookOf(item)`, `activeSets(items)` (any `SET_PIECES` of one set, exotics never count), `rollShader`, `shaderFor`, `appearance` / `encodeAppearance` / `decodeAppearance`.
- `buildCharacter(classId, elementId, appearance)` builds the class silhouette and each slot from its look; the shader replaces the colors, glows keep the subclass color. Armor meshes carry `userData.slot`. The skeleton exposes `hip.userData.knee` and `shoulder.userData.elbow`.
- Appearance reaches fireteams as `lk` in the player state (`"helmet,arms,chest,legs|shader"`); a change rebuilds the avatar.
- Armor icons (`icons.js` `armorIconURL`) render the slot's meshes of the item's class in the current shader (`setArmorIconContext`), cached.
- A new set: add a `SETS` entry keyed by a location id, a look, a bonus, and its check in the Player (`sets.has(id)`). A new look variant: handle it in `body` / `helmet` in `characters.js`.

## Status effects (`js/status.js`)
- `STATUS` defines every player-visible timed effect once: name, HUD group (`general` above the abilities, `weapon` below), glyph, color, default duration, max stacks. `StatusSet` (on `Player.status`) holds the live ones: `apply`, `has`, `remaining`, `stacks`, `consume`, `remove`, `clearScope`, `tick`, `list`.
- Weapon effects pass `scope: w.idx` (the weapon slot). Heart of Inmost Light uses the ability name as its scope.
- The buff HUD (`updateBuffs` in `ui.js`) renders whatever is in the set, so a new effect needs only a `STATUS` entry and an `apply` call. `Player.update` ticks the set once per frame while alive.
- Enemy debuffs use the same class with `ENEMY_STATUS` (`Enemy.status`): weaken, slow, suppress, burn, poison, jolt. Pass them as `dealDamage` options (`{ weaken: 4 }`); members' hits carry them to the owner over the network (`hit` message). `explode` takes `debuffs`. The enemy plate lists them.
- Not on the registry: internal arming windows (Kill Clip and Voltshot reload windows), cooldowns.

## Subclasses (`js/subclass.js`)
- Pure data and rules. `GRENADES` (shared by element, `kind` names the behavior), `CLASS_ABILITIES` (shared by class), `ASPECTS` (one subclass each; `slots` = fragment slots opened, optional `unlockLevel`, `cd` multipliers, `classAs` to replace the class ability), `FRAGMENTS` (shared by element, optional `unlockLevel`). Melees and each subclass's original super stay on the subclass in `data.js`, with `defaults` for the loadout and `camera` on each super.
- Supers (v1.8): `SUPERS` holds the 12 Light Ascendant supers (`cls`, `sub`, `camera`, `unlockLevel`). `supersFor` lists a subclass's supers (original first), `superDef` returns the definition, `superLevel` the unlock. Durations are `SUPER_TIME` and numbers `SUPER_TUNE` in `combat.js`. In the Player, `startSuper` runs once at cast, `updateSuperMove` owns movement (Thundercrash flight, Daybreak hover, Nova Warp warps) and `updateAscendantSuper` runs each frame. Shared effects in `abilities.js`: `tornado`, `voidaxe` (claimed like an orb), `gatherstorm`, `well`, `blink`, and `ward` with `life` and `wol` (Ward of Dawn).
- Jumps (v1.8): `JUMPS[classId]` (optional `sub` limits one to a subclass, as Blink) and `JUMP_TUNE`. `Player.blink` moves in small `moveBody` steps so it cannot pass through a wall.
- Light Ascendant aspect and fragment numbers are `ASPECT_TUNE` and `FRAGMENT_TUNE`. Hellion and Ionic Sentry are `companion` effects with `fixed: true` (they stay where summoned). Aftershocks is called from `dealDamage` for this player's own Arc ability and super hits.
- Save v3: `save.loadout[classId][subId] = { super, jump, grenade, class, aspects, fragments }` (`super` and `jump` since v1.8, no version bump); missing means defaults. `sanitizeLoadout` is the single rule for validity (element, class, subclass, level, slots); `getLoadout` / `setLoadout` in `save.js` always go through it, and `activeKit` returns the kit with `resolveKit` applied, so the Player only reads `cls.abilities`, `cls.aspects`, `cls.fragments`.
- Behaviors: `Player` keeps `asp` and `frag` sets and checks them where the effect happens (`buildOnKill`, `buildRegen`, `buildMult`, `detonateGrenade` upgrades, `dodge`, `useClass`). Shared FX live in `abilities.js` (`sunspot`, `companion`, upgrade flags on `pulse`, `storm`, `vortex`, `healburst`, `barricade`).
- A new aspect or fragment: add the data entry, then a check in the Player method where it acts. The subclass screen, the reward track and the tests pick it up from the data.
- Icons: `js/ability-icons.js` draws a frame per slot type around a glyph generated from the id; a test checks they are distinct.

## Weapons and archetypes (`js/frames.js`)
- `ARCHETYPES` (`data.js`) is the weapon family (Auto Rifle, Pulse Rifle...). `FRAMES[family]` holds Destiny's archetypes for it: `stats` multiply the family's base stats; `handling.mult` multiplies handling, `handling.set` replaces it (burst, charge, pellets, `move`, `tracking`, `wave`, `chargeBurst`), `handling.projectile` multiplies projectile values.
- `weaponStats(item)` is the only place stats are computed: family x archetype x rarity (exotics x their own `mods`), plus the heavy-slot bonus. There is no random roll, so every copy of a weapon is identical; only perks roll. `weaponHandling(item)` is what the Player fires with and what the tooltip reads.
- `LEGENDARY_WEAPONS` fixes each named legendary's family, archetype and element. Lower rarities roll an archetype once at drop (`item.frame`). Exotics have no `frame`.
- A new archetype: add a `FRAMES` entry (and its behavior in `Player.fire` / `weaponExplosion` if it needs one); a test keeps each family's damage per second within 15%.
- Elements: `ELEMENTS` carries a `symbol` (SVG) used by `elementIcon` (`icons.js`). `ENERGY` (what weapons roll) includes Stasis and Strand; `SHIELD_ELEMENTS` (enemy shields) stays Light-only.
- Icons: `weaponIcon` renders the viewmodel at a diagonal into a square, cached per family, rarity, element (and exotic name).
- U11 families: `sword` (`mode: 'sword'`), `glaive` (hitscan bolts plus `w.energy`), `trace` (`mode: 'beam'`), `sidearm`. The behavior is in the Arsenal block of `Player` (`updateSword`, `swordSwing`, `guardReduce`, `glaiveMelee`, `fireBeam`/`beamHold`, `rocketRound`, `blightZone`, `plantTurret`); `ARSENAL` (top of `player.js`) holds the exotic numbers. `wGuard` is the weapon guard (the older `guarding` getter is the Sentinel super).
- Ammo slot per frame: `frameSlot(arch, frame)`; a `FRAMES` entry with `slot` and ammo set in `handling.set` (`reserve`, `brick`). `archesForSlot(slot)` and `makeWeapon` only draw named weapons that sit in the asked slot. `ARCHETYPES[x].noPerks` keeps perks that do not fit a family out of its pools.
- Exotic `mods`: dmg, rpm, mag, reload, spread and range multiply the roll; every other key replaces the handling value (reserve, brick, pellets, rocketRound, projectile, fan...). An exotic can also set `slot`.
- Hit perks must go through `Player.lootPerksOnHit`: `applyHit` calls it for bullets, `weaponExplosion` for explosions, and swings and beams use `applyHit`.
- `refreshWeapons` (`save.js`) recomputes derived weapon stats on load so balance changes reach owned weapons.
- Dev check: in the preview console, `(await import('/tools/arsenaltest.js')).run()` fires every new family and exotic at a dummy and reports errors, ammo and damage; `env(make)` gives scripted scenarios.
- Tracking rounds use the `swarm` projectile kind (a cluster of particles that homes on `target`); `Player.seekerSwarm` spawns one.

## Combat rules (`js/combat.js`)
- Pure tuning and rules shared by the game and the tests: super gain, Song of Flame, weapon tier scaling (`weaponTierMult`), primary boost, ability power, ADS spread (`spreadFor`), chain targets, Storm Grenade, stagger thresholds (`staggerFor`), damage-number drift.
- `dealDamage` applies weapon tier scaling to `weapon` and `perk` sources and decides stagger on the owner's side.

## Former traits and shared ability effects (`js/subclass.js` numbers, `player.js` behavior)
- Since v1.8.2 there are no subclass traits: each former trait is an aspect (`pyre`, `amplitude`, `resolve`, `chainofwoe`, `abyssal`, `crackling`, `bloom`, `unlimitedpower`, `giftsun`; tuning in `ASPECT_TUNE`) and each subclass's `defaults.aspects` equips its own. Hit effects go through `Player.traitHitOpts`, called from `dealDamage` for this player's own grenade and melee hits only (never `raw` relayed hits or jolt chains). Kill effects are in `Player.traitOnKill`. Grenade, powered melee and class ability use call `Player.abilityAspects` (Defender's Resolve). Gift of the Sun's Firesprites (`Player.firesprite`, from `buildOnKill` on Solar ability kills) are local tickers tracked in `Player.spriteTk`; the cap filters that list against `G.tickers` because a mission reset drops tickers without calling `dispose`.
- Class abilities can carry `sub` to limit them to one subclass (Phoenix Dive, Dawnblade); `classAbilitiesFor(classId, subId)` and `sanitizeLoadout` respect it. Phoenix Dive runs through `useClass` like the others (`Player.phoenixDive`, landing burst `Player.phoenixBurst`). Icarus Dash keeps its charges in `Player.icarus` and is triggered by Shift while airborne. Bloom's drain is one ticker per enemy (`Player.bloom`) that detonates if the enemy dies while unstable.
- Rift and barricade lifetimes are `CLASS_FX_LIFE` (combat.js); the caster gets a `riftup` / `barricadeup` status for the timer.
- Hits on a weakened enemy pass `weak` to `ui.hitmarker` and `ui.damageNumber` (yellow).
- Sunspots (`castFx('sunspot')`) burn enemies inside on the caster's screen (`SUNSPOT`); Hammer of Sol impacts and Sol Invictus both make them.
- Healing Grenade orb (`healburst`): replayed on every screen; each player picks it up once on their own screen (`HEAL_ORB`). The thrown hammer explodes after `HAMMER_FUSE.fuse` seconds on the caster's screen (the blast syncs as an explosion).

## Ready Up (`js/net.js`)
- The host owns `net.ready` (member ids) and sends it in the `lobby` message. Members send `{ t: 'ready', on }`. `readyState(members, ready, sel)` is the rule: a pick and every current member ready. The last ready calls `net.onAllReady(sel)`, which launches through the existing `launchFireteam` / `launchActivity`. Readiness resets on a new pick (`setSelection`) or a roster change.

## Feed vs buff HUD (`ui.feed`, `js/status.js`)
- The top-right feed is for drops and notices only (items, level up, Underpowered, arena moving, co-op notices, reinforcements, ammo). An effect with a duration goes on the status registry only. A one-off proc (White Nail, Skullfort, hammer recovered...) is a `STATUS` entry with `t: 1.5`.

## Colliders that Guardians pass
- A collider with `pass: true` (barricades) blocks enemies (`pushOutCircle`) and enemy shots (`pointInColliders`), but `moveBody` skips it and player projectiles use `pointInColliders(p, 0, true)`. Enemy cover search skips it.

## Zones and waves (`combat.js` `waveStep`)
- Missions and activities ask `waveStep(alive, waveIdx, waveCount, isBoss)` each check: it spawns the next wave at 2 or fewer alive and only clears when every wave has spawned and none are alive, never on the check that spawned a wave.

## Update Log / Roadmap (`js/releases.js`)
- `RELEASES` holds shipped updates only, newest first. The title card shows `titleRelease()`, the newest major update (x.y); hotfixes (x.y.z) only add an Update Log entry and need no `art`. `ROADMAP` holds curated teasers with a status from `ROADMAP_STATUSES` and no dates. The title screen renders both; adding an entry needs no UI change. Tests check ordering, statuses and the absence of dates.

## Loot 2.0 (v2.0)
- `js/loot-ui.js` holds the Inspect and Exotic Collection screens.
- `js/frames.js` holds `NAMED_WEAPONS`, `perkPoolFor` and `rollPerks`.
- `js/data.js` holds `PERK_COLUMNS`, `PERK_SLOTS` and `perkColumn`.
- `js/progression.js` holds `RARITY_GATE`, `canUseRarity`, `capRarity`, `maxRarityIndex` and `convertXp`.
- `js/save.js` has `enforceGates` and `canEquipLevel`. Save version is 8.

## Audio (`js/audio.js`, `js/music.js`) (v2.2)
- `js/audio.js` is synthesis only. `SHOT_RECIPES` (per archetype), `ELEMENT_TINT`, `ABILITY_RECIPES` and `FACTION_SOUND` are data; new weapons, elements and factions plug into them. Group buses (weapons 22, abilities 14, enemies 8, ui 10 voice caps) feed a shared room reverb and a compressor limiter. `spatial()` gives stereo pan and distance falloff from the camera.
- `sfx` takes an optional world position and element or faction: `sfx.shot(arch, at, el)`, `enemyShot(at, faction)`, `enemyDie`, `step` (heavy units at scale 1.35 or more), `explosion(r, at, el)`, `sword(kind)`, `reload(arch)`. Calls are safe before audio starts.
- `js/music.js` has four sections (explore, tense, combat, boss) chosen by the pure `musicSectionFor(prev, nearest, bossDist)` with hysteresis: combat enters under 35 m and stays under 50 m; tense enters under 70 m and stays under 95 m; boss enters under 70 m and stays under 85 m. A motif variant plays every 8 bars. `stinger(kind)` covers start, clear, boss and complete. Layers only schedule while audible. Music routes through the ducking gain `musicDest`, which `duck()` drives.
- `setEffectsVolume` drives `settings.effectsVolume` (pause menu, default 1, read with `??`, so no save version change).
- Co-op: teammates' gunfire is placed in the world and paced by archetype rpm (capped at 600).

## Enemy AI systems (v2.3, `js/colliders.js`, `js/nav.js`, `js/ai.js`)
- `js/colliders.js` holds the collider math with no rendering dependency (`moveBody`, `pushOutCircle`, `pointInColliders`, `footprintHit`, `orientedCollider`); `js/physics.js` re-exports it and adds `hasLOS`. A collider is `{ min, max }` (the world-axis bounding box, still used by every broad-phase user) plus an optional `rot` for a box yawed about Y. In a level kit use `K.obox(x, z, w, h, d, ry)` or `K.ocollider(...)`; `K.mesh` on a box with only a yaw and `collide: true` gets one automatically.
- `js/nav.js` builds `G.nav` per level (`buildNav`, in `startMission` and the arena swap). A cell is -1 (blocked or off the map) or its standable height. Colliders up to `NAV.ledgeMax` (2.2 m) are surfaces, taller ones are walls, overhead ones are ignored. `findPath` (A*, string-pulled, partial path when the goal is sealed off), `lineClear`, `floodReach`, `ledgeSpots` (`from` is the floor point a unit hops up from). Path requests are capped per frame by `G.navBudget`.
- `js/ai.js` is pure rules: leash (`LEASH`, `leashTarget`, `pastLeash`, `insideLeash`), cover (`COVER`, `coverAllowed`), close-range melee (`CLOSE_MELEE`), suicide blast (`SUICIDE`, `blastDamage`). New enemy types plug in through `ENEMY_TYPES` flags: `closeMelee: true`, `suicide: true`.
- `Enemy.steer` moves straight when the grid line is clear, otherwise follows a path; `updatePost` picks a ledge; `closeMeleeStep`, `suicideStep` and `detonate` are the new attacks; `flush` drives a unit out of cover (called from `explode`, suppression and the flank check). Enemy `pos.y` follows the nav height (it is no longer always 0). The co-op snapshot entry carries `y` and a flag byte (1 swing, 2 fuse lit).
- Dev: `/gamerule NavDebug true` draws the grid, paths and leash (`js/navdebug.js`); `tools/navtest.js` in the console runs `testNav(li, mi, seconds)`.

## Tiers, shields, grenades and the ammo meter (v2.4, `js/tiers.js`)
- `js/tiers.js` is pure data and rules with no rendering dependency, covered by tests in `tools/tests.js`. `TIERS` defines minor (red bar, base health) and major (orange bar, more health, damage and size, more XP); both keep the same abilities. `majorChance` and `rollTier` decide the tier (captains and heavies are majors most often). `FIRETEAM_SCALE` holds the count, health, damage and boss multipliers per fireteam size.
- `SHIELD` gives elemental shields per faction (captains on every faction); a burst of the matching element breaks one and hurts only enemies nearby. `GRENADE` lets grunt-type units throw grenades that hurt Guardians only. `FACTION_PROFILES` is the faction behavior data (Fallen strafe and short bursts, Hive cover use and rushing Cursed Thralls, Cabal long volleys and jetpacks). `JET` drives the Cabal Centurion (crouch, rise, hover, land, rocket leap), `ENRAGE` the Hive heavy and Ogre below 30% health, `SUICIDE_BLAST` the blast damage (capped so it is never a one-shot), and `BOSS_PHASE` the boss hold and push cycle.
- `AMMO_METER` is a hidden per-player meter that kills fill (by tier, and more for bosses); a full meter drops a special or heavy brick on the next kill. Ammo Finder mods fill it faster. It replaces the random ammo drops.
- `Enemy` (`js/enemies.js`) holds `tier`, its faction profile, `jetStep` and `jetPose`, `enrageStep`, `escortStep`, `grenadeStep` and the boss phase state. Co-op: the spawn message carries the tier, snapshot flag bits 4 (enraged) and 8 (Centurion airborne), and the `gr` message sends enemy grenades (each member simulates and damages itself, like enemy shots).

## Factions and enemy skills (v2.5, `js/factions.js`, `js/enemy-skills.js`)
- `js/factions.js` is pure data and rules, covered by tests in `tools/tests.js`: `FACTIONS`, `UNITS` (the Taken and Scorn unit ids, each with a `base` class), `ROSTER`, `composeWave`, `MISSION_FACTIONS`, `MISSION_TASTE`, `zonePlan`, `activityFaction`, `SKILL` and helpers. `registerUnits` adds every unit to `ENEMY_TYPES`. `ACTIVITY_OWN` makes every activity wave on a destination one faction (Tangled Shore: Scorn). `FACTION_HOME` and `enemyColors(faction, loc, bossModel)` give one look per faction: Fallen, Hive and Red Legion use their home colours on every destination, the Loyalist Cabal keeps its destination colours, Taken, Scorn and Vex use `FACTIONS`, and bosses with their own model keep the destination's colours. An unknown faction throws.
- `js/enemy-skills.js` runs skills on top of the shared AI (blink, ward, clone, allyShield, summon, frontGuard, revive, totem, totemAura, snipe) through the hooks `skillInit`, `skillUpdate`, `skillIncoming`, `skillHit` and `skillOnDeath`. Skills run on the co-op leader only.
- `js/models-taken.js` and `js/models-scorn.js` hold the unit models; `js/models-vex.js` holds the Vex models (bronze and black, red eye). `wisps()` in `js/models-taken.js` gives the Taken black flames, seeded per unit.
- Boss models (v5.4): `js/boss-kit.js` `grow()` builds most bosses from their faction's own unit (height scaled to the old boss, crit meshes capped to the old crit volume). Faction boss files are `js/bosses-fallen.js`, `js/bosses-scorn.js`, `js/bosses-hive.js`, `js/bosses-cabal.js`, `js/bosses-taken.js` and `js/bosses-vex.js`. The guard test in `tools/tests.js` checks them against `tools/boss-baselines.json`.
- `snipe` (Vex Hobgoblin, Taken Vandal, Taken Hobgoblin): numbers in `SKILL.snipe` and `def.snipe`, pure helpers `snipePhase` and `snipeHits` in `js/factions.js`. `drawAim` and `hideAim` in `js/enemy-skills.js` draw the aim line from the muzzle; ordinary fire is off for snipers. Co-op snapshot flag 16 shows the aim line on fireteam members' copies (`remoteAim` in `js/enemies.js`).
- Dev: `sh tools/unitshot.sh <out.png> <unit,unit,...> [location] [crit]` renders a headless line-up of units (front, three-quarters, side); `crit=1` tints precision meshes magenta.
- `spawnUnit(z, type, pos, o)` in `js/game.js` is the one way units spawn (waves, boss adds, clones, revivals, summons). `withFactions` swaps a zone plan's opening and reinforcement groups for another faction's roster.
- An `Enemy` has `cls` (its base class, used for cover, stagger, XP, drops and close melee) and an optional `faction`. Units with `noDrops` (clones, revived units, totems, summons) give no XP or drops. Rank and file (Wraith, Stalker, Raider) revive once after 4 to 6 s unless burning when they died, capped at 6 revivals per zone; a zone does not clear while a body is rising.
- Co-op: `TYPES` has the unit ids appended (earlier indices unchanged); the spawn message carries `fc` (boss faction) and `nd`.
- Glaive: the `glaive` archetype's `bolt` (`js/data.js`) sets speed, size and life; the player fires a `glaivebolt` projectile (`js/player.js`) that stops on the first enemy.
- Approximation: the Taken Captain's Darkness orb is a grenade (`GRENADE.taken` in `js/tiers.js`) with the shared grenade numbers, so it does not blind.

## The campaign: story, objectives, doors, lights (v2.6, `js/story.js`, `js/objectives.js`, `js/world.js`)
- `story.js` is the script: `MISSIONS[id] = { lines, obj }`. A line is `{ at, who, text }` with `at` = `start`, `z<i>` (zone i activates), `c<i>` (zone i cleared), `boss`, `end`. `obj` maps a non-boss zone index to an objective spec. `CHAPTERS` (title, locked text) and `UNLOCKS` (lines when a destination's last boss falls) are keyed by destination. `game.js say(at)` plays lines on the host and solo; `{t:'say'}` carries them to fireteam members; `ui.say` queues them on the `#subtitle` bar.
- `objectives.js` is pure rules (`makeObjective`, `tickObjective`, `wantsReinforcement`, `objectiveText`, `objectiveTarget`): hold, activate (hold E), retrieve (E), destroy (`obj_node` units, `UNITS.obj_node` with `objective: true`), survive. `game.js placeObjective` builds meshes and targets when the zone activates; a zone clears when its waves AND its objective are done. Members send their E state as `{t:'ih', on}`; the host snapshot carries `ms.ob` (`objSnapshot`) and members draw the markers (`syncObjMarkers`).
- Doors: `K.door(x, z, w, h, axis, { zone, id })` in the level kit is a collider until `level.openDoors(zoneIdx)` (called by `openZoneDoors` on zone clear, and for members from the snapshot). The nav grid is rebuilt when a door opens. Wave arenas (Horde/Endless) open every door on load.
- Lights: `K.light` has no cap. Each light is a glow bulb; `level.updateLights(playerPos)` lends the 6 nearest a real PointLight each frame.
- The campaign is the flat list `ALL_MISSIONS` (22 missions, `g = li * 3 + mi`; the Leviathan is `li` 7 with one mission, so the index still matches). Order and Light are in `LOCATIONS` in `data.js`. Save v9 resets every pre-v9 save (`loadSave`, backup under `afterlight_backup_v8`) and `cleared` is per Guardian (`switchCharacter` stashes it with the gear). `SAVE_RULES.resetBelow` lets tests exercise the older migrations.
- Traversal rule for level builders: plain ground jump only (gravity 24, jump 8.2: apex 1.4 m, about 4.2 m of travel); required gaps at most 3 m and rises at most 1 m, stairs for more.
- Item lock: `item.locked` (middle click, `toggleLock`); `addItem` overflow and `dismantleItem` skip locked items.

## The Last City: Tower, quests, Postmaster (v2.7)
- Files: `js/quests.js` (pure quest and Tower-stop logic; `s.quests` is per Guardian, swapped in `save.js`), `js/tower.js` (hub shell, NPCs, range dummies), `js/tower-ui.js` (Postmaster, Exotic Kiosk, Quest Kiosk, range HUD), `js/level-tower.js` and `js/tower-data.js` (pure data, imported by unit tests), `js/models-npc.js` (low-poly NPCs).
- Save v10 adds `postmaster` and `quests`. `isUnlocked` also asks `actOpen`.

## Deep Halls: Tower rebuild, depth, boss locks (v3.0)
- `js/level-tower.js` lays the Tower out from five polygons (`WATCH`, `HALL`, `NORTH`, `CORRIDOR`, `HANGAR`, plus `RANGE`), clockwise `[x, z]`. `floorPoly` paves a polygon; `wallsAround(K, pts, base, perEdge)` walls it with `owall` (oriented walls with gaps, lintels, ribs and a `y` lift). A shared edge is drawn once: the neighbour's wall takes `gaps` over it. Paving tops are `FL` (0.02) over the flat ground (-0.08); stacked layers use higher `lift` values. Reference images and notes are in `docs/reference/`.
- Text signs are gone. `symbol(K, x, y, z, kind)` puts a map-style diamond sprite over a person or stall (`shield`, `cube`, `bullet`, `x`, `burst`, `hex`); `stall(..., label)` takes a symbol kind. Only the Range's distance markers still use `sign`.
- The Hall is sunken: raised boxes (`T` = 1.4 m) form the balcony, galleries and north ledge, flights of steps go down, a half-barrel roof sits on ribs, and rails sit on the raised level (`rail(..., y)`). The Postmaster booth is an octagon of `obox` walls with a service window; Kadi's `TOWER_SPOTS` entry has her own talk radius `r`.
- Depth: the renderer uses `logarithmicDepthBuffer` (main.js), because near 0.04 and far 900 leave a 24-bit buffer too little precision for coplanar faces at range. The sun's shadow box moves in whole shadow texels (`snapSun` in game.js).
- Boss locks: `makeKit` gives each door whose `zone` is `bossIdx - 1` a `lock = bossIdx`. `syncBossLocks` (game.js, every frame in a mission) asks `level.syncLocks(want, points)` to seal those doors while the boss zone is `active` and every living player is inside its `room`, and to open them when that stops being true; a door never closes on someone standing in it. `openDoors` skips a held door. It runs from zone state, so fireteam members need no extra message. A level can opt out with `lockIn: false`.

## Open Frontier: patrol zones, beacons, Sparrow (v3.3, `js/patrol.js`, `js/patrol-data.js`, `js/patrol-earth.js`, `js/sparrow.js`)
- `patrol-data.js` is pure data, testable without THREE: `PATROL_TUNE`, `SPARROW`, `BEACON_TEXT`, `EVENT_SPECS` and `PATROL_DATA` per map (beacons, events, camps, NPC meetings).
- A patrol runs as a mission-shaped shell (`G.mission.patrol`), like the Tower. It has no timer, no end and cannot fail. `updateMission` (game.js) routes `M.patrol` to `updatePatrol`; `cleanupMission` calls `leavePatrol`.
- `patrol-earth.js` builds the Earth map from the `level-earth.js` helpers, now exported for reuse. `world.js` map overrides: `colors`, `fog`, `merge` (`mergeDecor` folds decor into chunked meshes, only for maps that set `merge`) and `level.patrol`.
- `sparrow.js` holds the Ghost view, the Sparrow controller and models. `player.js` hooks: Tab ghost view, riding, a patrol death wakes the Guardian at the landing, revive text. `characters.js` has a `ride` pose. The Director's Patrol button (`ui.js`) launches for the fireteam when the host presses it.
- Quests: `quests.js` `PATROL_MEETINGS`, `offerPatrolQuests`, `patrolMeetingsFor`, `metPatrolMeeting`, the `place: 'patrol:<dest>'` hook; talk lines in `story.js` `PATROL_TALKS`. No save change (existing quest state, SAVE_VERSION stays 10).
- Co-op: `launchPatrol` (`coop.js`), a `ptr` reward message, snapshot field `ms.pt` (beacon states, event marker), mount state in player state (`mt`, `mh`, `gm`); remote avatars ride a Sparrow. Not yet play-tested with two clients.
- Dev helper: `tools/patrolboot.js` (`boot(li)`, `check()` for reachability, `__go`, `__quiet`).

## Patrol wave 2: Moon and Mars (v3.4, `js/patrol-kit.js`, `js/patrol-moon.js`, `js/patrol-mars.js`)
- `patrol-kit.js` holds the shared patrol helpers (`road`, `torch`, `firePit`, `lantern`, `hall`, desks, consoles, shelves) that every patrol map uses.
- `patrol-moon.js` and `patrol-mars.js` build their maps from `MOON_KIT` (`level-moon.js`) and `MARS_KIT` (`level-mars.js`). `world.js` `LEVEL_SETS` merges the patrol maps (`m_patrol`, `r_patrol`) with the destination sets, so `colors`, `fog`, `merge` and `patrol` overrides apply by map id.
- `patrol-data.js` `FACTION_KITS` maps a faction to its camp kit (fallen = scrappers in Earth colours, hive = hollow in Moon colours). Camps and beacons take `f` to name one; a beacon target spawns with that faction.
- Events: `station_defense` (Fallen, Moon), `cabal_drop` and `harvester_down` (Mars). Patrol objective text is per destination.
- NPCs: Eris Morn (Moon, "What the Dark Gave") and Ana Bray (Mars, "Beneath the Sand"), box-built in `models-npc.js`; talks in `story.js` `PATROL_TALKS`, meetings in `quests.js` `PATROL_MEETINGS`. No save change.

## Patrol wave 3: Titan (v3.5, `js/patrol-titan.js`)
- `patrol-titan.js` builds `t_patrol` from `TITAN_KIT` (`level-titan.js`). Deck rectangles and the descent ramp are data in `patrol-data.js` (`TITAN`, `TITAN_DECKS`, `TITAN_RAMP`): every deck is a plateau at `TITAN.deck` (20), the water line is `TITAN.sea` (9.2).
- The sea: a tall invisible collider over every non-deck cell (nobody can fall in) and railings on deck edges. The world's ocean plane is moved to the water line by the map option `seaY` (`world.js`), so rig legs stand in it; there are no sea slabs and no distant skyline.
- `hideCliffs` (`world.js` `buildGround`): faces steeper than the given level are not drawn, so decks hang on legs instead of sitting on terrain skirts.
- The Sunken Gallery's floor is at ground 0, under the water line: an inside-out teal box (`water`) shows sea past the windows.
- Events `rig_breach` and `brood_hatch` (Hive). NPC Sloane ("Arcology Watch"). No save change.
- Terrain rule (`terrain.js`): ground never dips below 0, because the nav grid reserves negative heights for blocked cells. Sunken areas are made by raising the surroundings. A ramp must end beyond where a carved plateau starts, or the plateau edge makes a step.
- Grounding (H17): flat strips on terrain (roads, cracks, painted lines) go through `laid()` in `patrol-kit.js` (3 m pieces pitched to the ground, halved where it bends); `K.box` at y 0 skirts down to the lowest ground under its footprint (yawed footprint for `K.obox`); `K.stairs` steps reach the ground downhill. Check a map with `sh tools/maptest.sh <loc> 0,1,2,p` (floats line, `tools/floatcheck.js`); mark a piece that hangs on purpose with `userData.floatOk = true`.
- Collision (H17): `sh tools/maptest.sh` prints a collision line per map (`tools/collidecheck.js`: missing, diagonal, oversize, invisible); `DETAIL=40` lists findings with the map line that built them (`globalThis.__traceBuild`). A yawed or tilted `K.mesh` with `collide` gets an oriented collider turned with it; `K.obox` and `K.rock` colliders follow their skirt and yaw. Mark walk-through pieces (foliage, cloth, decals, out-of-reach scenery) with `userData.noCollide = true`. Patrol zones in maptest also run the reachability check (`tools/patrolboot.js` check()). Enemy spawns go through `spawnClear()` in `game.js` (walkable ground-level nav cell, body clear at two heights).
- Lighting rule: lamp posts only along roads in human areas; fires, torches and lanterns in Fallen and Scorn camps; glowing crystals near the Hive; Cabal architecture carries its own fixtures.

## Patrol wave 6: Dreaming City and patrol-wide rules (v3.9, `js/patrol-dreaming.js`)
- `patrol-dreaming.js` builds the Dreaming City patrol map. Its events and beacons are data in `patrol-data.js`.
- Event `hold` option (`EVENT_SPECS`, e.g. `blind_well`): `{ x, z, r, need, drain, text }` is a plate. Guardians stand in the light ring (radius `r`, centre `x`, `z`) to charge it. The charge reaches `need` seconds, drains at `drain` per second while nobody is in the ring, and the event completes only when it is charged. `patrol.js` draws the ring and brightens it as it charges.
- Patrol notice: `PATROL_TUNE.notice` (60 m) and `PATROL_TUNE.provoke` (8 s). `startPatrol` (`patrol.js`) sets `G.mission.notice` and `G.mission.provoke`. `dealDamage` (`game.js`) sets `e.provokedBy` (`'local'` or the hitting player's id) and `e.provokedT`. `pickTarget` (`coop.js`) accepts a player who is provoked from any range, or otherwise within range through `withinNotice` (`ai.js`). `enemies.js` walks a unit back to its camp when it sees nobody.
- No save change.

## Darkness: Stasis and Strand (v4.5, `js/darkness-rules.js`, `js/darkness.js`)
- Data: the six Darkness subclasses live in `CLASSES` (`data.js`, `unlockLevel: 28`); their grenades, aspects (4 each), fragments (8 per element) and original second supers are in `subclass.js` like the Light ones (`DARK_ASPECT_TUNE` holds aspect numbers; fragment numbers are in `FRAGMENT_TUNE`). Super durations, armor (`BURST_SUPERS` / `ROAM_ARMOR`) and `SUPER_TUNE` are in `combat.js`. Third-person props and poses are in `characters.js` (`setProp`, `SUPER_POSES`).
- Rules (pure, tested): `darkness-rules.js` holds `STASIS`, `STRAND`, `DARK_GRENADE`, `chill` (slow stacks, five freeze, bosses cap at `bossSlowCap`), `canFreeze` / `canSuspend` (never bosses or exotic-mission bosses), `shatters` (every damaging hit except a Stasis slow or freeze), `shatterBlast`, `playerChill`, `breakFree`, `darkWielder`.
- Enemy side: `dealDamage` calls `darkHit(e, o, dmg)` after the shared debuffs (shatter first, then `slowAdd`, `freeze`, `suspend`; hit options carry them) and `darkUnravel` on the owner after the hit (like jolt). `unravel` and `sever` are plain `DEBUFFS`. `Enemy.update` calls `darkHold` (crystal shell, threads, suspend lift `darkLift`; a held owner enemy skips its AI). `Enemy.dmgMult` is a getter over `baseDmgMult` that applies sever. Co-op: `frozen`, `suspend`, `unravel`, `sever` are appended to `DEBUFF_BITS`; member hits relay `sa`/`fz`/`ss`/`un`/`sv`; the leader runs shatter blasts and unravel threads.
- Darkness Captains: `darkEnemyInit` reads the shield element (Fallen Captains can roll Stasis, Cabal Centurions Strand, `tiers.js SHIELD`); `darkEnemyStep` throws `Enemy.throwGrenade(P, el)`; the grenade carries `el` over the network and `darkGrenadeBoom` chills (Stasis field too) or suspends the local player. Player debuffs `chilled`, `frozen`, `suspended` are on `STATUS`; `Player.darkHeld` holds the player while frozen or suspended (Space presses break a freeze).
- World objects: crystals and tangles are `castFx('crystal' | 'tangle')`; only the caster's copy is a hit target (`darkTargets` in `getHitTargets`, shot through `userData.mechShot`) and `explode` calls `darkSplash`. A break sends `darkbreak`. `resetDark` clears them when a level loads.
- Player side: `installDarkness(Player)` mixes the methods into `Player.prototype` (it throws if a name already exists). `player.js` calls them at single points marked U22: `darkHeld`, `darkTick`, `darkSpeed`, `darkReload`, `darkSpread`, `darkRegen`, `darkResist`, `darkWeaponMult`, `darkDeal` / `darkWeaponHit`, `darkOnKill`, `darkGrenadeUse` / `darkOnGrenade`, `isDarkGrenade` / `darkGrenade`, `isDarkMelee` / `darkMelee`, `darkBasicMelee` (Diamond Lance), `darkOnClass`, `updateDarkSuper` (roaming supers per click; burst supers cast once after 0.35 s, thrown ones lob onto `aimPoint`). Effects every screen sees go through `castFx`; `abilityFx` hands unknown kinds to `darkFx`.
- A new Darkness ability: add its data entry, then a branch in the matching `darkness.js` method. The subclass screen, reward track, icons (`ability-icons.js` re-salts a colliding glyph in registry order) and tests pick it up from the data.

## Known limitations
- The in-mission HUD is built for keyboard and mouse. Under about 500 px wide the ability block overlaps the weapon list and vitals (true since v1.0).
- Companions (Child of the Old Gods, Arc Soul) follow the caster on every screen (ability fx carry the caster's id); only the caster's copy deals damage. Jolt arcs are drawn on every screen; jolt damage is dealt by the enemy's owner.
- Co-op sync: the host snapshot (15/s) carries each enemy's debuff bitmask and stagger time; members refresh debuffs for 0.3 s per snapshot. Zone, area-cleared and boss banners go out as `bn` messages.
- Sentinel Shield guard (v1.8.1): `S.guard` follows right-click; `takeDamage` cuts `SENTINEL_GUARD.cut` and counts `guardHits`. The character's `update` pose takes `guard` (blends to `GUARD_POSE`) and `blockHit()` flashes the shield. Each player's state packet carries `gd` and `gh`; a remote avatar flashes when `gh` goes up.
- HUD scale reaches 200%. At 200% on a 1280×720 screen the ability block and weapon list grow large enough to crowd the center of the screen.
- Celestial Nighthawk's 2.5× (4× for Golden Gun) applies to the first super hit while the super is active. Nova Bomb's projectile can land after the 0.8 s super ends, losing the 4× (unchanged from v1.1).
- `afterlight.html` (an older single-file entry) is stale and not maintained. `index.html` is the game.
- After a deploy, a browser can briefly pair a cached `index.html` with new modules. `tools/stamp_version.py` cache-busts every release; run it before each push.
- No current level has ramps or stairs, so units reach ledges only by hopping (up to 1.6 m). Dynamic colliders (Guardian barricades) are not on the nav grid; units path into them and are pushed out. Fireteam members see the leader's close-range swing as a raised arm and the suicide fuse as a blink, not the full animation.

## Mission Blitz and armor bands (`js/blitz.js`, U28)
- `js/blitz.js` is pure rules: `blitzUnlocked` (account-wide), `pickMissions(seed)` (5 different missions from every campaign mission, `mulberry32`), run state (`newRun`, `runAt`, `clearStep`, `failRun`, `recordRun`), `BLITZ_TIER` (Legendary with `floor: false`, `lethal: true`; its id stays `legendary`), `blitzPools` and `blitzLegendaries`. `tierEnemyLight` accepts a tier object as well as an id.
- `startMission(li, mi, tier, blitz)` takes the run; `M.blitz`, `M.lethal`. `finishMission` shows the Blitz card (`ui.showBlitzCard`) or, after mission 5, pays the reward (`finishBlitzStep`: `queueBlitzMenu` plus legendary drops). A death goes through `missionFailed` and `ui.showBlitzFailed`.
- Co-op: the host picks the seed and sends `{ t: 'start', bz: { s: seed, n: step } }` (`coop.launchBlitz`) for mission 1 and for every next mission; members rebuild the run with `runAt`. Any death ends the run via the existing lethal wipe path. A member on the Blitz card is released by `end` and `hostgone`.
- The reward menu is the U20b menu with `REWARD_MENUS.blitz` (`keepAny: 1`), stored in `pendingMenus`; `rollBlitzMenu` / `queueBlitzMenu` in `js/rewards.js`.
- Armor bands: `armorBand(s)` (`js/campaign.js`, per Guardian from `tierCleared`) and `ARMOR_BANDS` / `armorTotal` (`js/armor.js`). `makeArmor` and `rollItem` take a trailing `band`; every drop site passes `armorBand(G.save)` (or the save in use). Callers that omit it get the Base band.
- Activities screen: `OPS_NODES` in `js/ui.js`, selection state `actNode`; a fireteam selection of `li: -4` is Mission Blitz.

## Crucible PvP (v4.9, U25, `js/pvp.js`, `js/crucible-net.js`, `js/crucible-loot.js`)
- One switch: the activity's `pvp: true` flag (`mission.pvp`). Only Crucible sets it, so campaign, strikes, Blitz, dungeons and co-op cannot hurt a teammate. PvE numbers are untouched.
- `js/pvp.js` holds the PvP rules: health 100 plus `shieldMax(resilience)`, no Light and no `weaponTierMult`, one-hit rules (sniper headshot, shotgun inside a set range, fusion with the full volley inside a set range), and map ammo crates.
- `js/crucible-net.js`: networked PvP on the existing star topology. `pp` (own state, 20 Hz), host `cs` snapshot (15 Hz), `pvh` shooter-resolved hit that the host relays to the victim, `pvd` death report, `pvk` kill, `pve` end, `pvl` leave, `pvc` crate request. The host owns AI Guardians, zones, score, spawns and the clock. Lobby of up to 12.
- Duel auto-assigns sides (first Blue, second Red). A human who leaves removes their body; in Duel the other Duelist wins.
- Rewards: `js/crucible-loot.js` is its own pool (item flag `crucible`), kept out of `LEGENDARY_WEAPONS` and `SET_IDS`. `makeCrucibleDrop` gives a weapon or armor piece at even odds, handed out only by `endMatch` in a finished Crucible match.
- Headless check: `sh tools/cruciblecheck.sh` (control and duel).
- AI kits (U29): `js/pvp.js` `rollKit` picks each AI Guardian's kit per match, from the `BOT_SUPERS`, `BOT_GRENADES`, `BOT_CLASS` and `BOT_ABILITY` tables. `js/guardian-ai.js` runs them (`fightAt`, `useClass`, `startSuper`/`superStep`). Their effects go through `abilities.js` `npcFx`, which shows visuals and team buffs on every screen; the host deals the PvP damage.
- Team effects (U29): `castFx` stamps `o.team` in PvP. Rift and well use `teamOk` and `alliedBots` (`Guardian.allyBuff`). Barricades carry `box.team` and `mesh.userData.barricade`; `moveBody(..., stepUp, team)` treats a pass collider of the other team as solid. `G.pvpWalls` joins `getHitTargets` in PvP, and player hitscan and AI shots skip their own team's wall.
- `sh tools/cruciblecheck.sh` (U29) also reports kit use and checks the rift and barricade team rules.
- Crucible set bonus (H50): `SETS.crucible` in `js/style.js` is Spoils of War (3 of 4 pieces). `Player.spoilsOfWar()` in `js/player.js` runs on each kill from the `localKill` hook in `js/crucible.js`; it restores `SET_TUNE.spoilsShield` of max shield and applies the `spoils` status (`js/status.js`, `SET_TUNE.spoilsT` seconds), which scales class ability recharge by `SET_TUNE.spoilsRegen`.

## Roguelike runs (v5.1, U24, `js/boons.js`, `js/boon-run.js`, `js/deathcam.js`)
- `js/boons.js` is pure rules with no rendering dependency, covered by tests in `tools/tests.js`: `BOONS` (80: 34 common, 30 rare, 16 exotic), `BOON_EVERY`, `rollOffers` (weapon swaps via `WEAPON_OFFER_CHANCE`), stacking (`addBoon`, `boonTotals`), `HORDE_SCALE` and `ENDLESS_SCALE` through `waveScale`, and the fair-spawn rules (`SPAWN_RULES`, `enemySpotOk`, `playerSpotOk`, `pickFairSpot`).
- `js/boon-run.js` wires them in: `startBoonRun` and `endBoonRun` (run state lives on `mission.boonRun` and resets each run), `takeOption`, and the stat hooks (`applyBoonStats`, `outgoing`, `afterHit`, `incoming`, `onKillBoons`, `onGrenade`). `HORDE_KIT` is the start kit: a random legendary primary, special and heavy (any archetype of each slot), since v5.4.1.
- Boon rebuild (v6.4, U39), split by job: `js/proc.js` holds the pure proc rules and numbers (`FX`, `RELIC`, `CAPS`, `BOLTS`; lightning arcs boons may draw at once are capped by `BOLTS.max`). `js/boon-fx.js` holds the common-boon triggers. `js/boon-relics.js` holds the rare and exotic triggers. `js/boon-allies.js` holds the turret, drones, blades, shades and the fireteam snapshot (5 Hz visual snapshot, fx `bn`; damage is decided on the owner's machine).
- Boon test: `tools/boontest.js` is a live trigger test of all 80 boons. Run it with `sh tools/playcheck.sh boons`.
- Roguelike is the `roguelike: true` flag on an activity in `data.js`: `horde_rogue` (Roguelike Horde) and `endless_rogue` (Roguelike Endless). Classic `horde` and `endless` have no flag and are unchanged.
- Sealed boss rooms: `sealArena` in `js/game.js` runs when the activity is roguelike. Enemies appear inside the room and keep the fair-spawn distances.
- The wave curve comes from `waveScale` in `game.js`: `ENDLESS_SCALE` for infinite waves, `HORDE_SCALE` otherwise.
- `js/deathcam.js` holds `DEATH_CAM` (3 s body in every mode, 1.5 s in the Crucible) and the pure phase and orbit math (`deathPhase`, `orbitStep`, `pushIn`).
- Orb budget and rarity (v6.3, U38): `ORB_BUDGET` and `orbBudget` (2 a round for waves 1-3, then 3), `RARE_DROP` (since v6.4: half of all rounds hold one blue rare orb, whatever their size), `STACK_CAP` and the per-boon `max` (`boonMax`). `BOW_SHARE` was removed in v6.5.
- Save: no change. Boons and weapon swaps are run-only; caches pay real items through the normal loot path.

## Mobile (v5.2, U26, `js/mobile.js`, `js/touch-controls.js`)
- `js/mobile.js` holds phone detection, the `MOBILE_TUNING` table (enemy strafe x0.6 with longer intervals, enemy hit boxes x1.35, fewer particles; damage unchanged), the floating-stick and layout math, and the settings block.
- `js/touch-controls.js` builds the touch controls (floating move stick, drag to look, Fire, Aim, Jump, Reload, Super, Use, Pause), the layout editor (move and resize), and the taps on the grenade, melee and class HUD tiles and the weapon rows.
- Desktop is unchanged: no touch UI and no mobile tuning unless `?mobile` is set. Mobile mode is on by default for phones.
- Save: one additive `settings.mobile` block. No reset.
- Installed web app: `viewport-fit=cover`, Apple web app meta, landscape manifest, Add to Home Screen hint, screen wake lock, pause on app switch, service worker cache v2 (`sw.js`).
- Phone pixel ratio is capped at 2.0, with cheaper shadows.

## Dropships (v5.7, U32; indoor arrivals v5.9, U34, `js/dropship-plan.js`, `js/dropship-models.js`, `js/dropships.js`)
- `js/dropship-plan.js` is pure logic with no game imports: the `ARRIVAL` table (Cabal, Fallen and Hive arrive by ship; Vex, Taken and Scorn teleport in), `groupDrops`, `skyClear` (the open-sky collider column test), `shipTimeline`, `shipPos`, `segDist` (distance between two flight segments), `pickRoute` (picks in and out headings clear of other ships' flight lines, so ships never fly into each other), and the setting (localStorage key `afterlight.dropships`).
- `js/dropship-models.js` builds the three ship models (Cabal, Fallen, Hive; `buildShip`) and the teleport gates (`buildGate`) for the Vex, the Taken and the Scorn (a purple and blue mist, no ship). It has no game imports.
- `js/dropships.js` runs the arrivals: `launchDrops`, `updateDropships`, `resetDropships`, `showRemoteShip`.
- Hooks: `spawnUnit` takes a `defer` option in `game.js`; `spawnWave` and the patrol `spawnEventPush` call `launchDrops`. Enemy `defer` skips the spawn FX and hides the model until landing.
- Co-op: message `ship` (`k` kind, `n` count, `f` from, `h` hover, `o` out, `y` heading), sent by `announceDrop` in `coop.js`.
- Visual check: `tools/dropshot.html` and `tools/dropshot.js` line up the ships and gates.
- Indoor arrivals (U34, H44, H46): `indoorKindOf` gives each faction its indoor kind: Fallen (scrappers) transmat in at floor level with an Arc energy column and crackling bolts (H46; the vent art in `js/dropship-models.js` is unused), Hive (hollow) out of a floor crack. `INDOOR` in `js/dropship-plan.js` maps scrappers to `transmat` and hollow to `crack`. Cabal have no indoor kind and keep the old spawn indoors. H44 and H46: `roofRay` in `js/dropships.js` raycasts visible scene geometry over the drop point, ignoring hits under `ROOF_MIN` (2.6 m), skipping effects (`depthWrite` false) but counting glass; world matrices are updated before the check. `roofOpen` needs a clear centre and at most 2 of 8 points on a 10 m ring covered. `ARRIVAL_ZONE` in `js/dropship-plan.js` overrides indoor or sky per `${location id}:${zone name}`; `arrivalSite()` is exported from `js/dropships.js`, and `tools/arrivalaudit.html` (`?loc=earth`) lists open-sky counts per zone. `INDOOR_T.fallMax` is 14 m. `indoorTimeline` runs the 1.5 s warning and the 2.5 s cap (`INDOOR_T`). `headroom`, `bodyClear` and `pickArrivalPoint` keep units out of walls and fall back to the old spawn. Levels may list `arrivalPoints` (optional). `fallMax` is 4 m. Sky-blocked teleport gates still fall back to the old spawn; bosses are unchanged.
- `js/dropship-models.js` `buildIndoorProp` builds the pod, vent and crack props. `js/dropships.js` `launchIndoor`, `stepIndoor` and `indoorStats` run them.
- Sound (`js/audio.js`): `shipIn`, `shipHover`, `shipOut` and `dropLand` for dropships; `gateCharge` and `gateOpen` for teleport gates; `arrivalWarn` and `arrivalOut` for indoor arrivals.
- Co-op: remote players see units land but not the pod, vent or crack props. Ship sound plays for them; co-op was not checked for the indoor sounds.
- Save: none. Setting only.

## Cutscenes, voice, ambiance and the Sound tab (v5.8, U33, `js/cutscene.js`, `js/cutscene-sets.js`, `js/cutscene-scenes.js`, `js/voice.js`, `js/voice-data.js`, `js/ambiance.js`)
- `js/cutscene.js` is the engine. `js/cutscene-sets.js` holds the sets and `js/cutscene-scenes.js` the seven scenes. Each scene plays every time its story moment comes up. Skippable with Space, Enter, Esc or click; a Skip cutscenes setting turns them all off, and in a fireteam the leader's setting rules.
- `js/voice.js` plays NPC lines from `js/voice-data.js` (175 lines, audio in `assets/voice`). Per-speaker filters are baked by `tools/bake_voices.py`: Ghost, Kadi, Rasputin and Cayde (robotic), Riven (ethereal), Psion Herald (chorus), Zavala and Calus (pitched down), and a comms filter for transmissions. Gap: 31 patrol-conversation lines and 8 Ghost Tower prompts have no audio (ids 255 to 293, `docs/U33_VOICE_SCRIPT_3.md`); subtitles still show.
- `js/music.js` was rewritten in phases: it rests in silence while exploring and always plays in danger. The Audio section above describes the earlier music.
- `js/ambiance.js` holds the ambient bed for each destination, including the Tower and Orbit.
- Settings: the pause menu Sound tab has separate Master Volume, Music, Ambiance, NPC Voice and Effects sliders.
- Save: additive `G.save.cutscenes` only, no save version bump.

## Seasonal Artifacts, Concussed and Loadouts (v6.0, U35, `js/artifact.js`, `js/artifact-fx.js`, `js/artifact-models.js`, `js/artifact-ui.js`, `js/loadouts.js`, `js/gpu-free.js`)
- `js/artifact.js` is the data and rules: `ARTIFACTS` (three artifacts, each with 25 mods), `GATES` (columns open at 0, 1, 4, 7 and 10 picks), `MAX_PICKS` (12), `COL5_MAX` (2), `togglePick`, `pickError`, `openColumns`, `newArtifactState`.
- `js/artifact-fx.js` (`ArtFx`) holds the runtime hooks into the player and `dealDamage` in `game.js`. Concussed uses `CONCUSS` in `js/combat.js` (grunt and rusher 1.5 s, captain 1.2 s, heavy 0.9 s, boss 0.35 s, 4 s cooldown per enemy).
- `js/artifact-models.js` (`buildArtifactModel`) builds the turning models. `js/artifact-ui.js` renders the Artifact and Loadouts views on the Character screen (`renderArtifactView`, `renderLoadoutsView`).
- Artifacts are inactive in PvP.
- `js/loadouts.js`: 10 per Guardian (`MAX_LOADOUTS`), each holding gear, mods, subclass setup and artifact picks (`captureLoadout`, `saveLoadout`, `recallLoadout`). Recall is refused in PvP and in missions skips the artifact part.
- Save v16 (additive): per Guardian `artifacts: { active, picks }` and `loadouts`. No other save change.
- `js/gpu-free.js` (`disposeObject`, `freeScene`) frees geometry and materials on teardown. Materials from `mat()` (marked `userData.cached`) are skipped, since they are shared. Measured with `perfbench` memory mode: crystals, zones and chalices stopped leaking (per repeat: crystals +5 to 0, zones +2 to 0, chalices +4 to 0).
- Keybinds: `sanitizeBinds` in `js/keybinds.js` reports duplicate keys it cleared on load, and Controls flags actions with no key.

## The Anarchy Protocol, Anarchy launcher and thrown assist (v6.1, U36, `js/anarchy-rules.js`, `js/anarchy.js`, `js/anarchy-mission-rules.js`, `js/anarchy-props.js`, `js/anarchy-driver.js`, `js/level-anarchy.js`, `js/thrown-assist.js`)
- `js/exotic-missions.js` dispatches to a driver when the registry entry has `driver`. The Anarchy Protocol uses this path.
- `js/anarchy-rules.js` and `js/anarchy-mission-rules.js` hold the rules data. `js/anarchy.js` is the Anarchy grenade launcher: spikes stick to the ground, walls and enemies, and two or more nearby spikes link into an arc damage field that follows a spiked enemy.
- `js/anarchy-props.js` builds the mission props: Capacitor Pylons, Mag-Lifts and Overload Zones. `js/anarchy-driver.js` runs the mission and `js/level-anarchy.js` holds its level.
- `js/thrown-assist.js` bends thrown Hammer and Knife Trick toward targets near the crosshair. PvE only.

## Combat Bows (v6.2, U37, `js/bows.js`, `js/bow-rules.js`)
- `js/bows.js` holds the draw, the arrow in flight and the bow perks. Its methods are mixed into `Player`. `sweepArrow` checks an arrow's path against enemies.
- `js/bow-rules.js` holds the pure draw and exotic rules (no Three.js), so `tools/tests.js` can check them. Frame numbers live in `data.js` ARCHETYPES and `frames.js` FRAMES.
- Bow sights are `BOW_SIGHTS` in `js/sights.js`: one per frame and per exotic.

## Ascendant (v6.5, U40, `js/boon-text.js`, `js/shade-model.js`)
- `js/boon-text.js` generates boon card text and numbers from the constants in `js/proc.js` and `js/boons.js`. Stat lines show a running total from base 100%. The totals panel is on the pick screen and in the pause menu.
- `js/shade-model.js` builds the Echo of Oryx shade: merged shared geometry per material and moving part, with hover and sway animation.
- Wave factions: `activityRoster`, `baseActivityWave` and `fitWave` in `js/factions.js` give every faction one unit budget (within 0.88 to 1.15 of base HP). Activity-only arenas are `WAVE_ARENAS` in `js/data.js`. `ts2` and `r2` are out of the activity pool (the campaign keeps them).
- Legendary auto-dismantle is `settings.autoDismantle.legendary` (exotics are never filtered).
- `tools/playcheck.sh` takes `SEED=` and runs plain horde, reporting arenas and ground engrams.
