# Decision Log

Decisions through 2026-11-09 are in `archive/DECISIONS_TO_2026-11-09.md`; grep it when touching an older system.

| Date | Decision | By |
|---|---|---|
| 2026-11-10 | H23 was requested as an update-sized change; Bryce chose to ship it as a hotfix (no title art). | Bryce |
| 2026-11-10 | Freeze threshold is 4 Stasis slow stacks (was 5), and slow lasts 6s (was 4s). Boss slow cap is 3. | Bryce |
| 2026-11-10 | Only Broodweaver threadlings perch on the player (Destiny 2 Warlock trait). Perched threadlings are cleared on a new map. | Claude |
| 2026-11-10 | Weapon hits never add slow to a frozen target, so the hit shatters it. | Claude |
| 2026-11-10 | Stasis and Strand named weapons always carry one Darkness perk in their Effect column. This changed the pools of those weapons only; existing items keep their rolls. | Claude |
| 2026-11-10 | Roll Tracker drop sources come only from real loot code paths; no destination-specific weapon drops exist. | Claude |
| 2026-11-10 | H24 perched threadlings release on any direct hit dealt by the caster (`DR.releasesPerch` in `js/darkness-rules.js`, called from `dealDamage` in `js/game.js`). Excluded: companion hits, jolted chain hits, perk source, raw or zero damage, teammates' relayed hits. Released threadlings target the enemy hit first, with no range limit around the caster. | Claude |
| 2026-11-10 | H24 perched look tuned in `STRAND.threadling`: scale 1.6, perchScale 0.6, perchY 0.3, perchR 0.7. | Claude |
| 2026-11-10 | H24 reproduced in the preview: casting Rift did not release perched threadlings, and its 3 Weaver's Call threadlings spawned at chest height where perched ones sat. Fix: spawn them at the feet. | Claude |
| 2026-11-10 | H24 Penumbral Blast and Winter's Wrath shard direct hits carry the existing `freeze` hit option; bosses are immune through `canFreeze`. | Claude |
| 2026-11-10 | H24 Iceflare Bolts are hitscan with a line-of-sight check (`hasLOS`), still 2 bolts, same damage and slow. | Claude |
| 2026-11-10 | H24 Diamond Lance in hand: `Player.holdingLance` joins `thirdPerson`, `tpsProp 'lance'` (new prop in `js/characters.js`), and left-click throws via `darkBasicMelee` using `aimForward`. | Claude |
| 2026-11-10 | H24 new helper `floorBelow(x, z, fromY)` in `js/colliders.js`: highest of terrain and solid collider tops under a point. Used by barricades (cast point), `raiseCrystal` and Stasis grenade effects. Cause of "stuck in the ground": these were all placed at y = 0. | Claude |
| 2026-11-10 | H24 Glacial Quake: each light slam raises `SUPER_TUNE.glacialquake.crystals` (4) crystals in a small cluster (the tuning existed but only one was raised); during the super, any of your crystals within `walkR` 1.1 m of you shatters (walking or sprinting, no aspect needed). Bryce asked for this mid-hotfix. | Claude |
| 2026-11-10 | H25 Avalanche joins `SLAM_SUPERS` (js/combat.js) and reuses the Well/Ward hop, dive and cast-on-landing flow (`Player.castSlamSuper` calls `darkBurst` for it). Per-super leap tuning in `SUPER_TUNE.avalanche`: hop 13, hopT 0.42, slamMax 3 (Well and Ward keep `SUPER_HOVER`). It stays in `BURST_SUPERS` for its 85% burst armor but no longer hovers. | Claude |
| 2026-11-10 | H25 The Tower in a fireteam (lifts the U16 v2.7 block recorded 2026-10-21): `coop.launchTower` broadcasts a `start` message with `tower: 1`; `startTower` calls `onMissionStart` and sets fireteam, coop and remote from net; `leaveTower` calls `onAbandon` in co-op (leader: `end` for everyone; member: `leave` alone). Only the leader can launch it, like every other activity; members' Tower buttons are disabled with "The leader takes the fireteam to the Tower". Tower NPCs, kiosks, Postmaster and range dummies stay local to each player. | Claude |
| 2026-11-10 | H25 verified with a two-tab `?localtest` co-op check: launch, both see each other, member leaves alone, leader leaving returns both to Orbit. | Claude |
| 2026-11-10 | H26 Darkness exotics are data in `EXOTIC_ARMOR_PERKS` with a `sub` field (the Darkness subclass they work with) and tuning in `DARK_EXO` (js/darkness-rules.js). Each effect checks the equipped subclass, so a piece does nothing on a Light subclass. | Claude |
| 2026-11-10 | H26 Drop gate: `exoticArmorLevel(classId, name)` returns the subclass unlock level (28); `exoticArmorFor(classId, level)` and `rollItem(..., level)` leave them out below it. Random drops, activity rewards, tier exotics, level rewards, reward menus and the Exotic Kiosk all pass the player's level. The Collections view still lists them. | Claude |
| 2026-11-10 | H26 Effects: Hoarfrost-Z raises 5 crystals (size 1.15, 1.1 m apart) instead of the barricade and keeps the reload; Abeyant Leap class cooldown x0.7 and Drengr's Lash reach x1.5; Renewal Grasps Duskfield radius x1.5 and a 0.7 damage-taken multiplier for any Guardian inside (relayed with the duskfield fx, so teammates get it on their machines); Cyrtarachne's Facade Woven Mail 6s on grapple; Osmiomancy Gloves reuse the Starfire Protocol banked second charge for Coldsnap and refund 20% grenade energy on a hit (at most once a second); Swarmers +1 threadling per weave and threadling life x1.5. | Claude |
| 2026-11-10 | H26 Each class now has 10 exotic armor pieces (the slot lists hold 2 or 3). | Claude |
| 2026-11-12 | Exotic missions, dungeons and raids follow `docs/ENDGAME_RULES.md`. | Bryce |
| 2026-11-12 | Traversal gaps are measured against every class jump and glide at Mobility 50 (typical full legendary set), not 100 and not exotics; Blink and Strand grapple are exempt. | Bryce |
| 2026-11-12 | Enemies never walk off ledges by themselves; players can still knock them off. | Bryce |
| 2026-11-12 | Raid and dungeon bosses use DPS windows, not damage gates; their final bosses have a DPS-phase enrage and a final stand. Exotic missions need neither. | Bryce |
| 2026-11-12 | Lethal wrong answers are allowed as a design option, not required; The Whisper has none. | Bryce |
| 2026-11-12 | The Whisper's hidden cache drops a legendary every run it is opened (no save change). | Bryce |
| 2026-11-12 | H27 rebinds remap at the input source (js/main.js) onto the canonical codes gameplay reads (KeyQ, mouse:left, wheel:1 and so on), so gameplay, co-op relays and prompts did not change. | Claude |
| 2026-11-12 | H27 Esc, Ctrl and Cmd (and CapsLock, ContextMenu) can never be bound: Esc is Pause; Ctrl/Cmd combine with movement keys into browser shortcuts the page cannot block (Ctrl+W). On a Mac, Ctrl+click counts as the right button. | Claude |
| 2026-11-12 | H27 Magic Mouse / trackpad preset: ADS on X and secondary click, melee on G, Next weapon on T plus wheel, scroll guard on (40 px step, 220 ms quiet). | Claude |
| 2026-11-12 | H27 Three named custom keybind slots; GitHub Issues is the contact in the Terms. | Bryce |
| 2026-11-12 | H27 Terms & Privacy agreement is versioned on its own localStorage key (not the save) so it applies before a Guardian exists and survives a reset; bumping TERMS_VERSION asks everyone again. | Claude |
| 2026-11-12 | H27 docs/reference/ (183 Destiny screenshots) untracked and gitignored so GitHub Pages stops serving them; local copies kept; purging old history (force-push) not approved. | Bryce |
| 2026-11-12 | H27 also ships the Light-flow changes (engram rate, cache Light, lowest slot, weapon infusion) that were in progress on the same branch. | Bryce |
| 2026-11-15 | U23 chunk C: The Gauntlet's stairs rise 0.82 m a step (9.02 m a row) so no class jump climbs a row even from 2.2 m cover. The first layout (0.65 m a step) failed `checkShadowRoute`. | Claude (U23) |
| 2026-11-15 | U23 chunk C: Calus is a new original model `emperorCalus`. The older `calus` model stays for the campaign. | Claude (U23) |
| 2026-11-15 | U23 chunk C: The Mindscape is entered through Calus's Gaze (Favored players only; unFavored it burns). The Thought Lanterns reuse the offering rule (`offer()`), shot instead of stood on. | Claude (U23) |
| 2026-11-15 | U23 chunk C: Solo tuning is a dungeon guard. A single hit at most 40% of health plus shield solo (fireteam 55%); all damage inside 0.5 s at most 65% (fireteam 85%). Solo adds deal 0.72 damage; solo bosses carry 0.55 health. Per-boss hpMult: Vhorrak 1.3, Kathrax 1.6, Calus 1.35. | Claude (U23) |
| 2026-11-15 | U23 chunk C: Hand cannons recoil up and right (adaptive 20 degrees, aggressive 23, precision straight up), the gun model kicks with it, and the iron sights are replaced by a floating glow dot. | Bryce (U23) |
| 2026-11-15 | U23 chunk C: Perf uses per-map opt-in merge options (`mergeCell`, `mergeMin`, `mergeStatic`); collider meshes stay hidden in the scene for raycasts. | Claude (U23) |
| 2026-11-15 | U23 chunk C: The in-game Roadmap is empty after v4.7 and shows "No new transmissions yet" until Bryce curates the next teaser. | Claude (U23) |
| 2026-11-16 | H28: H28 v4.7.1 includes the GPU leak fixes alongside the freeze fix. | Bryce (H28) |
| 2026-11-16 | H28: Non-finite input to `rayGround`, `hasLOS` or `lineClear` returns at once (no ground, no sight, not clear) and logs one `console.error` per call site. A unit that goes NaN is not removed; the root cause is fixed instead. | Claude (H28) |
| 2026-11-16 | H28: GPU freeing covers geometries, textures and light shadow maps only. Materials stay, since they share shader programs and freeing the last user would cost a recompile hitch. A freed geometry or texture that is used again is re-uploaded. | Claude (H28) |
| 2026-11-16 | U28 Mission Blitz (v4.8): five different missions from the whole campaign, seeded by the host; Legendary numbers (+25 Light, density 1.25) but no Light floor (enemy Light is always combat Light + 25); lethal, any death ends the run; no saving or resuming runs. Opens account-wide after a Legendary campaign clear on any Guardian, or `ultimateAll`. | Bryce |
| 2026-11-16 | Mission Blitz reward: an exotic pick menu of every exotic not found (random-roll pools only; class armor), or 3 exotic armor pieces when all are found; one pick. Solo gets the exotic only, 2 players add 1 legendary each, 3 add 2. Every player gets their own loot. Per Guardian `s.blitz = { clears, best }` (best = missions cleared in one run, 5 = a clear), default on read, no save version bump. | Bryce |
| 2026-11-16 | Armor stat bands by the highest campaign tier this Guardian has fully cleared (not account-wide): Base band until Legendary is cleared (legendary 45-55, exotic 48-58), Legendary band until Ultimate is cleared (56-62, 59-65), then Ultimate (63-70, 66-73). Common, uncommon and rare keep their totals. Owned armor is not changed. | Bryce |
| 2026-11-16 | The Activities screen becomes ops nodes: Vanguard Ops (Mission Blitz, Horde, Endless) and Endgame Ops (Exotic Missions, Dungeons); the list is data (`OPS_NODES` in `js/ui.js`) so Crucible Ops can be added later. | Bryce |
| 2026-11-16 | Implementation choices (Claude, U28): a Blitz mission keeps tier id `legendary` and counts as a Legendary clear (`recordClear`); its own config `BLITZ_TIER` (floor false, lethal true) is passed to `startMission`; any unlock menu a Blitz clear opens is queued and shows in Orbit. | Claude (U28) |
| 2026-11-16 | U25 Crucible (v4.9): Duel uses the same special-ammo rules and map ammo crates as Control, and supers stay on and charge as usual. This replaces the earlier "no special crates, no supers". | Bryce |
| 2026-11-16 | U25 Crucible (v4.9): no Light floor change. Light is off in the Crucible: health 100 plus the existing armor shield, no weapon tier multiplier, no player damage multiplier. Exotics use their frame's PvP numbers. | Claude (U25) |
| 2026-11-16 | U25 Crucible (v4.9): AI Guardians do not jump or swap weapons yet (not done, not cheap). They keep one weapon (primary plus optional special) and have no class abilities or super. | Claude (U25) |
| 2026-11-16 | U25 Crucible (v4.9): hits are resolved by the shooter's client and relayed by the host (the same trust model as PvE hits). Lag can show hits around corners; accepted for friends, not solved. | Claude (U25) |
| 2026-11-16 | U25 Crucible (v4.9) names: Randy's Throwing Knife (scout) and Riptide (fusion) replace Mindbender's Ambition and Loaded Question, which already exist as ordinary legendaries. Randy's Throwing Knife was removed from the world pool. Bryce to confirm both names. | Claude (U25) |
| 2026-11-16 | U25 Crucible armor (v4.9): Phoenix Strife (Titan), Ankaa Seeker (Hunter) and Wing Discipline (Warlock) are Destiny Crucible armor names. The class pairing is unverified; Bryce to confirm or rename. | Claude (U25) |
| 2026-11-16 | U29 was built and shipped in one session without a Gate B proposal: Bryce asked for it to be developed, implemented and pushed while he was away, with a review to read afterwards. | Bryce |
| 2026-11-16 | AI Guardian kits are random per match and fixed for every life (not per life), so players can learn each opponent; heavy weapons start empty and fill only from the heavy crate. | Claude (from Bryce's request) |
| 2026-11-17 | Both classic and roguelike variants are kept: classic Horde (`horde`) and Endless (`endless`) are unchanged, and Roguelike Horde (`horde_rogue`) and Roguelike Endless (`endless_rogue`) sit beside them. The two roguelike modes share one roguelike gate (`act.roguelike`). | Bryce |
| 2026-11-17 | Boons and weapon swaps last only for the run; caches still pay real items into the inventory. | Claude (U24) |
| 2026-11-17 | Roguelike boss rooms are sealed for the whole run (the doors close and the room is walled in). | Claude (U24) |
| 2026-11-17 | Fair spawns: enemies spawn at least 15 m from living players (suicide units included); players respawn 15 m from suicide units and 8 m from other enemies. | Claude (U24) |
| 2026-11-17 | ENDLESS_SCALE has no cap on health, damage or boss health (only the enemy count is capped, at 3.5x). | Claude (U24) |
| 2026-11-17 | Death camera (every mode): about 3 s on the body from behind, 1.5 s in the Crucible (its 4 s respawn), then an orbitable Ghost. | Claude (U24) |
| 2026-11-17 | Mobile HUD tiles are the ability and weapon buttons: tapping the grenade, melee and class tiles uses them, and tapping a weapon row swaps to it. | Claude (U26) |
| 2026-11-17 | No crouch or slide button on mobile, because the game has no crouch or slide. | Claude (U26) |
| 2026-11-17 | The melee tile fires the V ability, so plain punch (B) has no touch button. | Claude (U26) |
| 2026-11-17 | Phone pixel ratio is capped at 2.0, with cheaper shadows on phones. | Claude (U26) |
| 2026-11-17 | H31: On phones, Aim toggles by default (tap AIM to zoom in, tap again to zoom out). Players who already set this option keep their choice; the Aim button toggle setting turns it off to hold instead. | Bryce (H31) |
| 2026-11-17 | U27 Prismatic (v5.3): Prismatic unlocks with the Legendary campaign clear (account-wide, same rule as Mission Blitz), not a Guardian level. | Bryce (U27) |
| 2026-11-17 | U27 Prismatic (v5.3): class items count toward Light. | Bryce (U27) |
| 2026-11-17 | U27 Prismatic (v5.3): Transcendence has its own button, X (Z in the trackpad preset, where X is Aim). | Bryce (U27) |
| 2026-11-17 | U27 Prismatic (v5.3): exotic class items are guaranteed one at unlock plus exotic drops; always an option in the Mission Blitz and every Horde mode exotic pick menu; never offered before Prismatic is unlocked. | Bryce (U27) |
| 2026-11-17 | H32: Bryce chose to make the boss model redesign (all 25 bosses in js/bosses.js) its own update with a Gate B proposal, not part of H32. | Bryce (H32) |
| 2026-11-17 | H32: Each gun's color scheme is a hash of its item name. | Claude (H32) |
| 2026-11-17 | H32: Gun sights are chosen per archetype and frame, from per-family lists. | Claude (H32) |
| 2026-11-17 | H33: The Strand grapple pull accelerates you toward a midair pivot (up to 26 m/s) and keeps your swing; a surface hit lifts you off the floor so the pull does not drag you along it. | Claude (H33) |
| 2026-11-17 | U29 boss models: every boss is a faction unit grown with `js/boss-kit.js` `grow()` (height scaled to the old boss, crit meshes capped to the old crit volume), except Aurix, Mindbender, Fanatic (glaive in hand), Psion Flayers and Vex Mind, which are built from scratch. Taken bosses are black and white. Leviathan bosses (Calus, Vhorrak, Kathrax) and the old unused Calus builder are untouched. Stats, AI, arenas, hit heights and hooks are unchanged. Guard test in `tools/tests.js` against `tools/boss-baselines.json`: height within ±5%, footprint +70% (z reach +120%), top 0.75x to 1.3x, crit volume at most old x1.1, merged draw meshes at most 60 (80 for Flayers), muzzle inside the model. Faction files: `js/bosses-{fallen,scorn,hive,cabal,taken,vex}.js`. | Claude (U29) |
| 2026-11-17 | H35: Broodweaver perched threadlings: the exact reported cause was not reproduced. Fix: when your hit kills the enemy and nothing else is near the corpse, perched threadlings still go after enemies near you (`releasePerched` in `js/darkness.js`). | Claude (H35) |
| 2026-11-17 | H36: Roguelike boss health uses the boss curve alone and is lowered again: Horde +2% per wave capped at x1.6 (was +10%, cap x6), Endless +3% per wave uncapped (was 12%) (`HORDE_SCALE`, `ENDLESS_SCALE` in `js/boons.js`). | Claude (H36) |
| 2026-11-17 | H36: A boon pick comes after every wave in Roguelike Horde and Endless (`BOON_EVERY` 1), never after the last wave (was after wave 1, then every 3). | Claude (H36) |
| 2026-11-17 | H36: The test assertion that bosses grow at least as fast as hp was dropped, because `bossHp` is now the sole boss curve. | Claude (H36) |
| 2026-11-17 | H37: Spawns and caches stay inside a room's round wall. A zone may carry `round: {x, z, r}`; `findSpawn`, `chestSpot` and `hordeRespawnSpot` check it (`inRoundRoom` in `js/game.js`), not the room rectangle. | Claude (H37) |
| 2026-11-17 | H37: Horde caches use `chestSpot` (open floor, not inside a wall or the dais). | Claude (H37) |
| 2026-11-17 | H37: Roguelike weapon offers: a weapon swap is 40% of options (was 25%), and 40% of those are exotic (was 10%) (`WEAPON_OFFER_CHANCE`, `EXOTIC_SHARE` in `js/boons.js`). | Claude (H37) |
| 2026-11-17 | H37: Roguelike boon pick: hovering or focusing a weapon card shows its full roll (stats, archetype, perks) before you pick it, with no comparison to your own gear (`tipHTML` side `boon` in `js/ui.js`). | Claude (H37) |
| 2026-11-17 | H38: Taking a weapon swap from the Roguelike boon pick refreshes the HUD weapon list at once: `showBoonMenu` in `js/game.js` calls `ui.renderWeaponRows`. | Claude (H38) |
| 2026-11-18 | H39: Roguelike weapon offers: a weapon swap is 25% of options again (`WEAPON_OFFER_CHANCE` in `js/boons.js`; H37 raised it to 40% by mistake). The exotic share of weapon options stays at 40% (`EXOTIC_SHARE`, was 10% before H37). | Claude (H39) |
| 2026-11-18 | H30: Mars ramps: the boss-gate ramp (Sunken Plaza, The Buried City) and the palace ramp (Dust Palace) in `js/level-mars.js` used absolute heights, while `vbox()` measures from the ground under the box (U16e terrain lift), so they sat 2.1 m and 2.8 m too high. Slab and rail y values are now offsets from the ground (gate: slab 0.1, rails 0.4; palace: slab 0.05, rails 0.2), keeping paving tops near +0.2 and +0.15 so they meet the plaza (+0.18) and courtyard (+0.14) floors. No shared-code change in `js/world.js`; Boarding Ramp was already correct. Remote shield: regression tests only (`tools/tests.js`). | Claude (H30) |
| 2026-11-20 | U30: Co-op uses personal boon orbs plus stasis (the opener cannot be hurt or targeted, 12 s limit, the orb stays) instead of a global freeze. A global freeze would stall the party and need a new pause message. | Claude (U30) |
| 2026-11-20 | U30: Boon orbs persist on the ground until picked up or the run ends. | Claude (U30) |
| 2026-11-20 | U30: Roguelike drops are 2 to 5 boon orbs a round, with no rarity tiers. Elites and bosses are likelier to leave more. | Claude (U30) |
| 2026-11-20 | U30: Extra Multishot bullets deal half damage. | Claude (U30) |
| 2026-11-20 | U31: The % recharge exotics keep their percent and raise it. | Claude (U31) |
| 2026-11-20 | U31: Boon drops are a percentage that rises with the wave, replacing the fixed 2 to 5 orbs a round. | Claude (U31) |
| 2026-11-20 | U31: Crucible burst supers one-shot in the 75% core, edge hits use the 0.85 pool (`superDamage` in `js/pvp.js`). Well of Radiance (`superSoft`) is exempt and bot supers are unchanged. | Claude (U31) |
| 2026-11-20 | U31: Multishot extra bullets apply to primary weapons only. | Claude (U31) |
| 2026-11-20 | U31: Dead Messenger uses `mag: 0.25`, because numeric `mods` multiply the archetype stat (`STAT_KEYS`). | Claude (U31) |
| 2026-11-20 | U31: Arbalest moves to the special slot with `mods` damage 0.62. | Claude (U31) |
| 2026-11-20 | U31: Fusion rifles use normal sights; linear fusion zoom is 1.5 with less shake. | Claude (U31) |
| 2026-11-20 | U31: Phoenix Rite gets a grace period. The root cause is not confirmed. | Claude (U31) |
| 2026-11-20 | H30b: The weapon swap is a 4th guaranteed card on boon orbs. Boss orb ids end in 99. Scaled boon values were chosen by feel, not tuned with play data. Co-op and stasis with boss orbs are untested. | Claude (H30b) |
| 2026-11-20 | H30c: Postmaster dismantle uses a toggle button plus Shift+click, the same glimmer value as inventory dismantle, refuses locked items, and asks to confirm exotics. The H30b unit tests were appended after the test runner and never ran; they now sit above it, and 472 of 472 pass (H30b boon rules verified). | Claude (H30c) |
| 2026-11-20 | H30d: Mass dismantle. Marks live only on the open Character screen and are not saved. With any item marked, holding F dismantles the marked set instead of the hovered item. One save write per batch (dismantleMany). Exotics marked on purpose are dismantled without a confirm. | Claude (H30d) |
| 2026-11-20 | U32: enemy units drop to the ground (no beam-down), and the ship's departure is visible. Applies to missions, Horde and Endless and public events, outdoors only; indoors is a future update. Vex and Taken teleport in through gates instead of using ships. Camps and beacons keep their placed enemies. Suicide units, bosses, boss adds, clones and dungeon spawns keep the instant spawn. | Bryce |
| 2026-11-21 | U32: units are created hidden and kept out of `G.enemies` until they land, so they cannot be targeted and do nothing in the air, but they stay in `zone.enemies` so wave counting treats them as alive. The host registers them for co-op at landing. | Claude (U32) |
| 2026-11-21 | U32: the open-sky check is a collider column test: the centre column from 3 m up to 18 m, plus four points 3 m out at hover height 9 m and up. If the check fails, the unit gets the old instant spawn. | Claude (U32) |
| 2026-11-21 | U32: ships per wave are capped at 3 per faction pool (four factions can need four). The setting "Dropship entrances" is stored in localStorage key `afterlight.dropships`, on by default. | Claude (U32) |
| 2026-11-21 | H31: ship models follow the reference art (Skiff, Tombship, Harvester). Scorn teleport in through a purple and blue mist, no ship. Ships must never fly into each other. Design: hover spots DROP.hoverSep 30 m apart and 20 m (DROP.shipClear) from every other ship's flight line; pickRoute chooses in/out headings clear of other lines; extra ships fly 8 m higher each; no room means the old instant spawn; dev helper dropshipPositions(). | Bryce (H31) |
| 2026-11-21 | U34: indoor kind per faction. Cabal arrive by drop pod, Fallen through a ceiling vent, Hive out of a floor crack. Vex, Taken and Scorn keep their gates; bosses are unchanged. | Claude (U34) |
| 2026-11-21 | U34: indoor arrivals telegraph for 1.5 s, and the last unit of a wave is always out within 2.5 s. | Claude (U34) |
| 2026-11-21 | H44: the Cabal keep the old spawn indoors (they appear on the floor with the grow-in), per Bryce. This corrects the U34 row that gave them drop pods. | Claude (H44) |
| 2026-11-21 | H44: ceilings and glass count as roof. A room with a solid or glass roof overhead (including a ceiling that is only visual) uses indoor arrivals instead of a ship. | Claude (H44) |
| 2026-11-21 | H44: indoor kinds are only the Fallen (through a ceiling vent) and the Hive (out of a floor crack, Ogres included). | Claude (H44) |
| 2026-11-21 | U34: fallMax is 4 m. | Claude (U34) |
| 2026-11-21 | U34: sky-blocked teleport gates (Vex, Taken, Scorn) still fall back to the old spawn. | Claude (U34) |
| 2026-11-21 | U34: level `arrivalPoints` is optional. | Claude (U34) |
| 2026-11-28 | H45: the Tower is exempt from the wipe rule, as patrols are, because its lives are now really 0 (H45 fix A1). | Claude (H45) |
| 2026-11-28 | H45: mission rewards are granted through `grantLater`, `laterOnce` and `flushOnce` (`js/util.js`), and mission cleanup flushes any still pending, so leaving early keeps them. | Claude (H45) |
| 2026-11-28 | H45 exclusions left for later: cross-tab save locking, refreshing other Guardians' gear on balance changes, Exotic Kiosk duplicates across Guardians, exotic armor swaps mid-mission, collision sub-stepping, the Stormtrance and Chaos Reach damage-tick quantisation, keybind conflict resolution, and small one-off GPU leaks (to batch with `tools/perfbench.js`). | Claude (H45) |
| 2026-11-28 | U35: there are no Bows yet, so Bow mods work on Scout Rifles (Pulse Rifles on the Acolyte's Staff). | Claude (U35) |
| 2026-11-28 | U35: Origin Specialization is a weapon-type damage mod. | Claude (U35) |
| 2026-11-28 | U35: Communal Pickups refills reserves; there is no ally sharing yet. | Claude (U35) |
| 2026-11-28 | U35: no Champions in the artifacts or their mods. | Claude (U35) |
| 2026-11-28 | H46: Fallen indoor arrivals transmat in at floor level with an Arc energy column and crackling bolts, instead of dropping from a ceiling vent. The vent art stays in `js/dropship-models.js`, unused. | Claude (H46) |
| 2026-11-28 | H46: `INDOOR` in `js/dropship-plan.js` maps scrappers to `transmat` and hollow to `crack`. | Claude (H46) |
| 2026-11-28 | H46: roof hits under 2.6 m (`ROOF_MIN`) are ignored. `roofOpen` needs a clear centre and at most 2 of 8 points on a 10 m ring covered. | Claude (H46) |
| 2026-11-28 | H46: `ARRIVAL_ZONE` in `js/dropship-plan.js` overrides indoor or sky per `${location id}:${zone name}`. | Claude (H46) |
| 2026-11-28 | H46: Artifact kill effects can carry a `give` field, which refills that ammo slot whatever weapon made the kill (Elemental Embrace and Elemental Munitions). | Claude (H46) |
| 2026-11-28 | H46: Artifact column 5 mods are much stronger (for example From the Depths heals 25%, Hail the Storm does 150 damage in 9 m, Solo Operative gives +50% damage and 25% less damage taken). The `a_stack` status (Frenzied Stacks) lasts 8 s with a maximum of 8 stacks. | Claude (H46) |
| 2026-11-28 | U36: Anarchy numbers are tuned by feel as a damage-over-time weapon. | Claude (U36) |
| 2026-11-28 | U36: The Anarchy Protocol unlocks at the same level as The Whisper (level 30). | Claude (U36) |
| 2026-11-28 | U36: Hammer and knife tracking (thrown Hammer, Knife Trick) is PvE only. | Claude (U36) |
| 2026-11-28 | U36: Anarchy is mission-only (The Anarchy Protocol), not a general drop. | Claude (U36) |
| 2026-11-28 | H47: Valk-9 has no faction shield, so damage lands on his health. Gate windows last 14 s (Whisper's are 12 s). | Claude (H47) |
| 2026-11-28 | H47: Valk-9's gates are Polarity, Surge and Meltdown, one rule per gate. Meltdown uses both rules, and precision hits on Valk-9 do double. | Claude (H47) |
| 2026-11-28 | H47: Anarchy field damage is 0.5x to 0.8x weapon damage per second, boss and major multiplier 0.75x to 1.25x, direct hit 0.25x to 0.4x. Every field tick Jolts bosses, majors and minibosses, not small enemies. | Claude (H47) |
| 2026-11-28 | H47: The Anarchy Protocol uses Cabal-base scenery, and the reactor core pulses with pylon charge. | Claude (H47) |
| 2026-11-28 | H48: Bryce chose to rework the exotics freely, not exactly as the original notes. Verity's Brow is Overcharge: any kill (weapon, grenade, melee or ability) adds a stack, up to 5 for 10 s; each stack gives +10% ability damage and +10% faster ability recharge; full stacks reload every weapon and give a 60 point overshield. It replaces Triple Threat. Tuning is in `EXO31.verity` in `js/exotic-armor-u31.js`. | Bryce |
| 2026-11-28 | H48: Crown of Tempests gives grenades 75% faster recharge. The Arc Conductor chain is unchanged. Tuning is in `EXO31.crown` in `js/exotic-armor-u31.js`. | Bryce |
| 2026-11-28 | H48: The "Surge" ability uptime idea was not built, because no ability named Surge exists. Surge in the code means armor-charge mods. | Claude (H48) |
| 2026-11-28 | H48: Enemy spawns never land outside walkable cells. `standAt` in `js/dropships.js` places dropship and portal landings on bridges and ledges, spawn fallbacks never use a point inside a wall, `snapSpawn` in `js/game.js` snaps any bad spawn to the nearest walkable cell, and `sealedPocket` in `js/game.js` keeps units out of the sealed Titan Arcology stairwell. | Claude (H48) |
| 2026-11-28 | H48: `tools/spawnaudit.sh <location>` is the headless spawn audit. | Claude (H48) |
| 2026-11-28 | H48: Storm Grenade's cloud and lightning follow the height the grenade landed at. Incandescent and Destabilizing Rounds show kill visuals only (fire flare and ring, void pulse and wreaths); they change no damage. | Claude (H48) |
| 2026-11-29 | H49: `net.on` in `js/net.js` logs a console error if a message type is registered twice, so a clash cannot go unnoticed again. Message types must be unique across modules. Cutscene sync uses type `cut` (it used `cs`, which clashed with the Crucible snapshot). | Claude (H49) |
| 2026-11-29 | H50: Bryce chose the Crucible set bonus Spoils of War from three options. It is mod-sized so it does not distort PvP; PvP has no Light, so the bonus is the only stat effect. It replaces Battle Scars, which had no bonus. | Bryce |
| 2026-11-29 | H50: Spoils of War (3 of 4 pieces): every kill restores 10% of max shield and gives the `spoils` status for 4 s, which makes class ability recharge 15% faster. Tuning is `SET_TUNE` (`spoilsShield`, `spoilsT`, `spoilsRegen`) in `js/style.js`; the effect is `Player.spoilsOfWar()` in `js/player.js`, hooked from `localKill` in `js/crucible.js`. It works on mission enemy kills and Crucible player and AI Guardian kills. | Claude (H50) |
| 2026-12-03 | U37: arrow speeds are 100 to 165 m/s so arrows are visible in flight. | Claude (U37) |
| 2026-12-03 | U37: the c_tg_scout artifact mod stays a Scout Rifle mod. | Claude (U37) |
| 2026-12-03 | U37: `docs/reference/BOWS_RESEARCH.md` is force-added to git although `docs/reference/` is gitignored (text only). | Claude (U37) |
| 2026-12-03 | U37: AI Guardians do not use bows. | Claude (U37) |
| 2026-12-03 | U37: the Le Monarque void cloud, the Trinity Ghoul surface shock and the Hierarchy of Needs seeker bursts are off in Crucible. | Claude (U37) |
| 2026-12-03 | U38: Roguelike orb drops use a flat budget (`ORB_BUDGET`: 2 a round for waves 1-3, then 3, whatever the enemy count or fireteam size) instead of a share of the enemies. Beacon adds 1. | Claude (U38) |
| 2026-12-03 | U38: Boons have three tiers, common, rare and exotic. Rare boons come from blue rare orbs (`RARE_DROP`: low chance per kill, higher for elites, at most one a round). The elemental rounds, Ricochet, Arc Conductor, Crown Detonation, Multishot and Beacon come only from rare orbs. | Claude (U38) |
| 2026-12-03 | U38: Boons have stack caps: common 5 (`STACK_CAP`), rare 1 to 4, exotic 2 or 3 (a `max` on each row). | Claude (U38) |
| 2026-12-03 | U38: Weapon swaps also offer the Crucible and dungeon legendaries and the mission and dungeon exotics. They are for the run only and grant nothing to the save. | Claude (U38) |
| 2026-12-03 | U38: Enemy scaling (`HORDE_SCALE`, `ENDLESS_SCALE`) is unchanged even though late runs hold far fewer boons. Tune `HORDE_SCALE.hpPerWave` if late waves drag. | Claude (U38) |
| 2026-12-04 | H51: Dropships use their own net message type `ship`. They had shared `ds` with the dungeon snapshot, so the dropship handler replaced the dungeon one and fireteam members stopped getting dungeon updates. `net.duplicates` records double registrations and a unit test requires none. | Claude (H51) |
| 2026-12-04 | U39: The whole boon list is replaced: 80 boons (34 common, 30 rare, 16 exotic), allies and the two trade-off pacts included (Glass Pact, Gambler's Pact). | Bryce |
| 2026-12-04 | H52 (rare orbs in half of all waves, at most two enemy grenades at once, landed-grenade icon) is folded into v6.4: no separate v6.3.2. | Bryce |
| 2026-12-04 | `/effect` boons last until the game is closed or reloaded (never in the Crucible). | Bryce |
| 2026-12-04 | U39: Boon allies (turret, drones, blades, shades, fireteam snapshot) sync to teammates as a 5 Hz visual snapshot (fx `bn`). Damage is decided on the owner's machine. | Claude (U39) |
| 2026-12-05 | U40: Boon numbers come from constants (`js/proc.js`, `js/boons.js`). Card text is generated from them by `js/boon-text.js`, and boon totals use real math over boons only (base 100%). | Claude (U40) |
| 2026-12-05 | U40: Wave factions are matched on units and HP, not damage: one unit budget for every faction (`fitWave` in `js/factions.js`, within 0.88 to 1.15 of base HP, equal units). | Claude (U40) |
| 2026-12-07 | H53: Campaign arrivals (dropship, drop pod, vent, riders, authored indoor points) must pass `walkJoined` (`js/dropship-plan.js`), a short walking path, not just walkability. `findSpawn` (`js/game.js`) prefers spots that are visibly clear (`js/spawn-clear.js`) and walk-connected to the centre, falling back to the old behaviour. | Claude (H53) |
| 2026-12-08 | H54: Units that never move (`stationaryUnit` in `js/dropship-plan.js`) always arrive by a teleport gate, whatever their faction. New Hive (green) and Cabal (orange) gate colours in `js/dropship-models.js`; they still use the Vex gate sound. | Claude (H54) |
| 2026-12-08 | H56: Interior lighting is medium and moodier, not bright: soft fill light indoors and the darkest wall paint lifted, tuned per destination. | Bryce (H56) |
| 2026-12-08 | H56: Light fittings mount only on real walls or ceilings, never as floor posts. | Claude (H56) |
| 2026-12-08 | H56: The interior lighting change applies to campaign maps only. | Claude (H56) |
| 2026-12-28 | U41: Controller support is Xbox standard mapping first, in every browser that supports a controller, not only Mac and iPad. | Bryce (U41) |
| 2026-12-28 | U41: Controller exclusions: no rebinding, no rumble, no PlayStation button names, no gyro, no controller text entry. | Bryce (U41) |
| 2026-12-28 | H57: The Christmas event is shelved and not built. | Bryce (U41) |
