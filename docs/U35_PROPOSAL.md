# U35 "Artifacts and Loadouts" (v6.0): Gate B proposal

Status: approved by Bryce 2026-11-28. Not built yet. Third draft, adds Loadouts. It covers the idea list's items 6, 10 and 12, plus Bryce's changes: no bonus Light, three swappable artifacts, mods already unlocked, columns gated left to right, and at most 2 picks in column 5.

## Objective
Add three swappable Seasonal Artifacts, Destiny 2 style. Each leans into certain subclasses and weapon types, and their mods are copied from real D2 artifacts. In the same update, fix the GPU leaks H45 left out (measured first) and stop saved keybinds from being silently dropped.

## Scope
**1. Seasonal Artifacts (major feature)**
- **Access:** all three artifacts are unlocked from the start, with no level needed. Every mod in every artifact is available too.
- **The grid:** each artifact has 25 mods in 5 columns of 5. You pick up to 12.
- **Column gates:** columns open left to right as you pick, at 0, 1, 4, 7 and 10 picks, as on the D2 Gate Lord's Eye. Column 5, the strongest, takes at most 2 picks. Later columns hold stronger mods.
- **Swapping:** one artifact is active per Guardian. Swap it on the Character screen's new "Artifact" tab, in Orbit or the Tower, not mid-mission. Each artifact remembers its own picks, so swapping back restores them. "Reset" clears one artifact's picks.
- **No Light:** artifacts give no bonus Light. Mods cost no armor energy and are always on while picked.
- **Hooks:** effects plug into the existing mod path (`modCounts`, `js/armor.js:200`) and the subclass and status systems.
- **Data:** each artifact is one data entry in a new `js/artifact.js`, so adding a fourth is a data change.
- **No PvP:** artifacts do nothing in any player-vs-player mode (the Crucible and anything built on `js/pvp.js`). They switch off when the match loads, and the Artifact tab shows "Inactive in PvP".
- **Save:** picks are saved per Guardian. An additive migration from v15 to v16 gives each Guardian `artifacts: { active: null, picks: {} }` and `loadouts: []` (see part 2). Old saves load unchanged.

**The three artifacts** (names and most mods copied from D2; ✱ marks an Afterlight stand-in for a D2 mod that needs Champions, Glimmer or a missing system)

| Column | **Gate Lord's Eye** (Season of the Undying): Arc and Void; Hand Cannon, SMG, Auto Rifle, Bow, Fusion | **Acolyte's Staff** (Season of the Witch): Strand and elemental orbs; Bow, Scout, Sniper | **Queensfoil Censer** (Season of the Wish): Solar, Stasis and Strand; Rocket and Grenade Launchers |
|---|---|---|---|
| 1 | Loaders for Hand Cannon ✱, SMG ✱, Auto Rifle ✱, Bow ✱ and Fusion ✱ (D2's column 1 was Glimmer farming) | Reserves or targeting for Bow ✱, Scout ✱, Sniper ✱, Auto Rifle ✱ and Machine Gun ✱ | Reserves or targeting for Rocket ✱, Grenade Launcher ✱, Sidearm ✱, Hand Cannon ✱ and Bow ✱ |
| 2 | Shield-piercing rounds: AR and SMG ✱, Hand Cannon ✱; Disrupting Rounds ✱ (sustained fire weakens); Disrupting Arrowheads ✱; Concussive Hand Cannon ✱ (Concussed) | Arc/Strand, Solar/Strand and Void/Strand Siphon combos; Diviner's Discount ✱ (cheaper orb mods); Origin Specialization ✱ | Flame, Fibre, and Freeze; Kindling Trigger; Blast Radius; From Whence You Came (Taken and Scorn); Origin Specialization ✱ |
| 3 | Enhanced Loaders for the same five types (stronger column 1) | Thanatotic Tangles; Elemental Orbs: Void, Arc and Solar; Origin Specialization II ✱ | Flint Striker; Torch; Heart of the Flame; Wished Into Being; Origin Specialization II ✱ |
| 4 | Breach Refractor; Ballistic Combo; Disrupting Grenades ✱ (Void grenades weaken); Disruptor Spike; Concussive Melee ✱ (Arc melee Concusses) | Elemental Fury (vs bosses); Communal Pickups; Refreshing Pickups; Semi-Auto Striker; Machine Gun Reserves ✱ | Unravelling Orbs; Pillar of Ice; Revitalizing Blast (vs bosses); Dragon's Bite; Rocket Reserves ✱ |
| 5 (pick 2) | Heavy Finisher; Oppressive Darkness; Arc Battery; Thunder Coil; From the Depths | Monochromatic Maestro; Rapid-Fire Ranger; Elemental Embrace; Elemental Munitions; Frenzied Stacks | Horde Shuttle; Hail the Storm; Rays of Precision; Solo Operative; Argent Ordinance |

- **No Champions:** Afterlight stays without Champions. D2's anti-Champion mods are renamed and turned into general combat perks that work on every enemy: break shields, weaken or stagger. No mod names, needs or mentions Champions, and no enemy becomes immune without one.
- **Concussed (new, longer flinch):** both Concussive mods use a special flinch, separate from the normal one (0.15 to 0.35 s, `js/combat.js:143`).
  - **Length:** grunts and rushers 1.5 s, captains 1.2 s, heavies 0.9 s. Bosses get only the normal maximum flinch (0.35 s), so no boss can be stun-locked.
  - **While Concussed:** the enemy can't move, shoot or use skills. It plays a dazed sway with Arc sparks over its head.
  - **Cooldown:** each enemy can be Concussed once every 4 s.
  - **Exact numbers:** set in the playcheck.
- **Origin Specialization:** if the build finds no origin traits in the game, these become a weapon-type damage mod.
- **Checks at the build's start:**
  - Every weapon type, status (Radiant, Scorch, Jolt, Volatile, Unravel, Suspend, Freeze, Weaken) and Threadling a mod needs is mapped against the code.
  - Any mod that would need a new system is listed and swapped for a stand-in before tuning, not built silently.

**2. Loadouts (new Character screen tab)**
- **The tab:** the Character screen gets a "Loadouts" tab with 10 slots per Guardian.
- **Saving:** "Save current" stores what you're wearing now. You name it (up to 20 characters), and each loadout shows an icon taken from its Super's element.
- **What a loadout holds:**
  - the 3 weapons (Primary, Special, Heavy) and 5 armor pieces, by item id
  - each armor piece's mods (they live on the item, `item.mods`)
  - the subclass, Super, abilities, aspects and fragments (today's per-subclass `s.loadout` config)
  - the active artifact and its 12 picks, as a snapshot. On recall, that artifact becomes active with exactly those picks. This overwrites the artifact's current picks on that Guardian, so other loadouts can use the same artifact with different picks.
- **Recall:**
  - Pulls items from the inventory or vault and swaps the old ones out.
  - If an item is gone (dismantled, on another Guardian or in the Postmaster), that slot is skipped and a notice lists what was missing. Nothing fails silently, and nothing else changes.
  - A mod that doesn't fit any more (energy or slot) is left off and listed in the same notice.
- **Managing slots:** rename, overwrite ("Save current" over a slot) and delete, with a confirm on delete.
- **Where it works:** in Orbit and the Tower, and on the in-mission Character screen. In a mission, the artifact part is skipped, since artifacts don't swap mid-mission. It doesn't work in PvP matches.
- **Naming:** saved sets are `s.loadouts`. The existing `s.loadout` (per-subclass ability config) keeps its name and shape.

**3. GPU leak sweep (measured)**
- **Measure:** `tools/perfbench.js` gets a memory mode that reports `renderer.info.memory` before and after N repeats of an action.
- **Fix:**
  - Calus death sparks (`js/bosses.js:184`)
  - dungeon chalices (`js/dungeon-mech.js:259`, `:164`)
  - darkness objects (`js/darkness.js:291`, `:210`)
  - ability zones (`js/abilities.js:85` onward)
  - the Inspect screen's materials and textures (`js/loot-ui.js:95`)
- **How:** a shared `disposeObject()` in `js/gpu-free.js` that skips cached `mat()` materials.

**4. Keybind cleanup**
- **Load:** on load, `sanitizeBinds` (`js/keybinds.js:74`) silently unbinds the later of two actions that share a key. It will report what it cleared.
- **Controls screen:** it will flag actions left with no key. (The swap prompt for binding a used key already exists.)
- **Reproduce first:** keys sticking while Cmd is held on macOS. Fix only if it reproduces.

## Exclusions
- Champions, bonus Light, and artifact XP or ranks.
- Seasonal story, vendors and bounties.
- Swapping artifacts mid-mission.
- Cross-tab save lock.

## Dependencies
H45 (v5.9.2) is released first. U35 branches from `main`.

## Risks
- **Balance:**
  - Twelve free mods is a large power jump. Column 5 picks are the riskiest: Solo Operative, Argent Ordinance and Frenzied Stacks.
  - Tune against the playcheck and Legendary Blitz, and keep each column 5 mod at about +15 to 25% in its niche.
- **Element checks (Bryce, 2026-11-28):** a mod that D2 gates on "while in an Arc subclass" reads "while an Arc Super is equipped" here, and checks the element of the equipped Super. This also settles Prismatic: it counts as the element of whichever Super it has equipped.
- **Co-op:** effects stay with the member who picked them. Communal Pickups needs the host to know the pickup came from an ally.
- **Leak fixes:** disposing a shared material breaks other meshes. The helper skips the `mat()` cache, and a Crota-style check confirms it.
- **Loadouts:** item ids must stay stable through infusion, Postmaster moves and character switches. A test covers each.
- **Size:** 75 mods is the bulk of the build. I'd build them in three chunks, one per artifact, in a single build session.

## Test plan
- **Unit tests:**
  - column gates (0, 1, 4, 7, 10)
  - the 12-pick and 2-in-column-5 limits
  - per-artifact picks surviving a swap
  - Reset
  - mods off in every PvP mode
  - Concussed length by enemy class and its 4 s cooldown
  - the v15 to v16 migration
  - each mod's effect hook firing
  - `sanitizeBinds` reporting what it cleared
  - `disposeObject` skipping cached materials
- **Runs:**
  - `sh tools/run_tests.sh`
  - a playcheck on 3 locations with each artifact active
  - `horde_rogue 12`
  - perfbench memory before and after for each leak site
- **Loadout tests:** save, name and recall (including the artifact and its exact picks); a missing item; a mod that no longer fits; recall in a mission skipping the artifact; and recall refused in PvP.
- **Preview:** the Artifact and Loadouts tabs (gates, the column 5 cap, swap, save and recall) at 1280×720 and phone width, the Controls flags and the title screen.

## Acceptance criteria
- All three artifacts can be swapped, and the gates and caps hold.
- A named loadout recalls the exact gear, mods and subclass, and reports anything it couldn't restore.
- Every mod has a working, tested effect.
- Each leak site returns to its baseline memory count.
- A duplicated saved keybind is reported.
- All tests pass with no playcheck errors.
- It ships as v6.0 with artwork and an Update Log entry.

## Open questions for Bryce
None. Bryce settled them on 2026-11-28: artifacts unlocked from the start, and picks saved per Guardian.
