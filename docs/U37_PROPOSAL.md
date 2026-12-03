# U37 "Bows" (v6.2): Gate B proposal (v2, APPROVED 2026-12-03)

Source: `docs/reference/BOWS_RESEARCH.md` (commit it with this proposal). Afterlight has no bow today (`js/artifact.js:14`, `docs/U35_MOD_MAP.md:9`).

## Objective
Add Combat Bows that play like Destiny 2: hold to draw, release to fire, perfect draw, hold that gives out, arrows as projectiles. Ship three legendary frames, four exotics, their own sights, and move the artifact "Bow" mods from their Scout/Sidearm stand-ins onto real bows.

## Scope
1. **Draw mode** (new `mode: 'draw'` in `js/player.js` next to `charge`, ~:627). Hold fire draws; release fires. Early release: damage and arrow speed scale down, arc steepens. Full draw opens a small perfect window (counts as full, quiet). After the hold time the draw fails and **auto-fires** (decided), with shake and spread. Reload cancels the draw; reload stat = nock speed. ADS slows the draw slightly and tightens spread; hip fire works. Arrows use the existing player projectile path (`js/game.js` ~1226) with drop, precision hits, and co-op sync (`js/coop.js` ~575). Touch: hold the fire button; keybinds need no new action.
2. **Legendary frames** (archetypes in `js/data.js:50`, frames in `js/frames.js`), primary slot, first-pass numbers tuned by feel and kept in one table:
   - Lightweight: 0.55 s draw, faster move and handling, lowest damage.
   - Precision: 0.68 s draw, higher damage and accuracy.
   - Heavyweight (decided: its own frame): 0.85 s draw, hardest hit, steeper arc, more flinch.
   Two named legendary bows per frame (6 total, decided) with a bow perk pool through `perkPoolFor` (Archer's Tempo, Explosive Head, Successful Warm-Up style perks reused or added as plain data).
3. **Exotics**, all in the normal random exotic pool (decided), all D2 names:
   - **Leviathan's Breath** (heavy, Void, its own heavy archetype, 1.33 s draw): heavy bolt that staggers unshielded enemies (no Champion text), full-draw concussive knockback blast, catalyst baked in (+5 reserves, faster draw after a precision hit).
   - **Trinity Ghoul** (primary, Arc): arrow splits in three, ADS and full draw tighten the spread; Lightning Rod: a precision kill arms the next shot to chain lightning (about 8 m). Catalyst baked in: any Arc final blow also arms it. A different catalyst is out of scope (later).
   - **Le Monarque** (primary, Void): release in the window right after full draw for a poison arrow; precision hits spread poison nearby. Catalyst: rapid kills start health regen.
   - **Hierarchy of Needs** (primary, Solar): newer ring rules (decided): any hit charges, 3 charges, then a fully drawn hip-fire shot places a Guidance Ring for 20 s; arrows through it become seekers with damage rising over distance. Catalyst: ring or seeker hits speed draw and nock.
4. **Sights** (`js/sights.js`, `style.css`, view models in `js/models.js`): a new bow sight family on the riser, readable draw state (brackets close as the draw fills, snap at full, shake as the hold fails). Ring (Lightweight), Pin (Precision), Gate (Heavyweight), plus one per exotic: harpoon yoke (Leviathan), three-prong fork that glows when Lightning Rod is armed (Trinity), winged crescent that turns green in the poison window (Le Monarque), Warmind hex with ring charge pips (Hierarchy). Bow and exotic view models and icons.
5. **Artifact rework** (`js/artifact.js`, `docs/U35_MOD_MAP.md`): Bow mods target the new `bow` types again (Disrupting Arrowheads, the Bow loaders/targeting/reserves on all three artifacts, Queensfoil's bow mod off Sidearm). Add bows to the shared precision lists (s_origin, s_origin2, s_semi, s_ranger, c_rays). Scouts and Sidearms lose only the stand-in mods; their own mods stay.
6. **Crucible** (decided: bows are in and balanced within the sandbox now): PvP numbers for every bow archetype in `js/pvp.js:29` (it throws if one is missing). Target for every legendary frame and the three primary exotics: two fully drawn arrows kill a Guardian at base health if at least one is a headshot; two body shots do not. Frames differ by draw time, not by that kill rule. Leviathan counts as heavy ammo; a fully drawn Leviathan's Breath arrow kills a Guardian at base health in one hit, body or head (decided). Bows join Crucible loot (`js/crucible-loot.js`).
6b. **Play-check bot** (decided: in this update): `tools/playcheck.sh` learns to hold and release a draw (full draw, no over-hold) so it can clear zones with a bow equipped.
7. Audio recipes for draw, release, perfect draw and hold fail (`js/audio.js:210`). Update Log, roadmap, title artwork (major update).

## Exclusions
Champions and anti-Champion perks; a second Trinity catalyst; bow-specific subclass aspects or armor exotics (for example Wild Hunt, Oathkeeper); exotic missions for bows; changes to existing weapons beyond the artifact lists.

## Dependencies
U35 artifacts and mod map (shipped), U25 Crucible numbers (shipped). No save changes beyond new items; old saves keep their weapons and artifact picks (mod ids unchanged, only targets change). Confirm with `scout` at build.

## Risks
- Draw mode touches the weapon loop every weapon uses: keep it a separate branch so other modes are untouched.
- Trinity splits and Hierarchy seekers multiply projectiles: cap per shot, host-authoritative in co-op.
- Bows are slower than scouts in PvE; numbers may need a pass after Bryce plays.
- Arrow speed, drop and precision tuning sourced only roughly ([S]/[K] in the research); first pass is by feel.
- PvP balance of one-draw headshots (TTK-first rule): Lightweight should not out-TTK hand cannons.

## Test plan
- Unit tests (`tools/tests.js`): draw timing (early, full, perfect window, auto-fire on over-hold, reload cancel), damage scaling, frame stats, each exotic rule (Lightning Rod arming, poison window, Hierarchy charges 3 and 20 s ring, seeker damage over distance, Leviathan knockback), artifact mods apply to bows and not to scouts, every bow has PvP numbers, exotics in the random pool. `tools/arsenaltest.js` covers the new archetypes.
- PvP unit test: for each bow, head + body kills, body + body does not, at full draw against base health; one full-draw Leviathan body hit kills.
- `sh tools/run_tests.sh`; `sh tools/playcheck.sh` on one campaign mission with a bow in the meta loadout (bot uses the new draw behavior), compared with the same run on a scout rifle.
- Preview browser: each sight and draw state, view models, icons, touch hold, title screen. Co-op check offered at the end.

## Acceptance criteria
- Every legendary bow (3 frames, named drops) and the 4 exotics drop, equip and fire with draw, perfect draw and over-hold auto-fire.
- Each exotic's perk works as written above; Leviathan sits in the heavy slot.
- Every bow shows its own sight with readable draw state.
- Artifact Bow mods name and affect bows; no scout or sidearm stand-in remains in `U35_MOD_MAP.md`.
- Crucible starts with bows equipped and no errors; head + body kills, body + body does not.
- The play-check bot clears a campaign mission with a bow and reports no errors. All unit tests pass; playcheck has no console errors.

## Decisions (Bryce, 2026-12-03)
1. Two named legendary bows per frame.
2. Elements and slots as written (Trinity Arc, Le Monarque Void, Hierarchy Solar, all primary; Leviathan heavy Void).
3. Build the play-check bot draw behavior in this update.
4. Bows are in the Crucible, balanced within the sandbox: two arrows kill if at least one is a headshot.
5. Leviathan's Breath one-shots in the Crucible at full draw.
6. Proposal v2 approved.
Still open: whether several updates are chained this session (title art only for the last).
