# U36 "Anarchy" (v6.1): Gate B proposal (DRAFT v2, awaiting approval)

New exotic mission that rewards **Anarchy**, an exotic that does not exist in the game today (no match in `js/`). Follows `docs/ENDGAME_RULES.md`. Exotic missions need no enrage or final stand.

## Anarchy (the weapon: must feel like Destiny 2)
Heavy, Arc grenade launcher, mission-only entry (`mission: 'anarchy'`, never random), like Blight Edge. Behavior per Bryce:
- Fires **spikes** (not explosive grenades). A spike sticks to whatever it lands on: ground, walls, ceilings, or an enemy (it rides the enemy as it moves).
- When **2 or more spikes are near each other**, they connect with arc bolts and create a **damage field** between them. Anything inside or crossing the field takes Arc damage over time.
- Spikes stuck to enemies count: a spike on an enemy and one on the ground (or another enemy) link, and the field moves with the enemy.
- More spikes extend the web (each spike links to its nearby neighbors). Spikes expire after a duration; a link drops when a spike expires or its host dies.
- D2 context (from sources, not exact): 6-round magazine, ~150 RPM, damage over time is its strength. Perks from D2: Quick Launch, High-Velocity Rounds, Moving Target, Composite Stock.
- **Numbers still to source** (link range, field damage per tick, spike life, max spikes, boss damage, ammo reserve): light.gg was blocked. I will take them from Bryce, a Chrome read of light.gg, or tune by feel against D2 videos. Nothing is invented as "exact" without a source. Everything lives in one data table so it is tunable.
- Engine fit: new `arch` in `js/data.js`; spike and link logic in a new `js/anarchy.js` (host owns spike state, members send fire and see snapshots); reuses effects for arc lines.

## The mission: "The Anarchy Protocol" (Mars, Cabal)
Built on `js/exotic-missions.js` / `js/exotic-rules.js`, layout `js/level-anarchy.js`, 5 segments (encounter, traversal, encounter, traversal, boss), 20:00 timer, checkpoints, restricted respawns, final chest, secret chest on traversal 2.
Mission mechanics are new and not reused from The Whisper (conduits, eyes, phase blocks, blights, glyph boards, pistons):
1. **Capacitor Pylons:** Cabal pylons power doors, lifts and the boss shield only while charged by something standing in a live arc link (the mission's own pylon pairs, not your weapon). Break the link and they drop.
2. **Mag-Lift traversal:** timed magnetic rails carry you across gaps jumping cannot cross, with telegraphs and a safe window. Enemies stand along the route; no off-ledge walking, leap links declared.
3. **Overload Zones:** floor tiles that charge from enemies standing on them and detonate at full charge; wrong play is readable and lethal.
4. **Boss: Legion Engineer "Valk-9" (Colossus frame):** 3 damage gates, shown as bar segments. Each gate opens when his shield is shorted at two pylons.
The mission does not lend you Anarchy; you earn it at the end.

## Added scope (Bryce, 2026-11-28, approved): Throwing Hammer and Hunter Knife Trick assist
- **Throwing Hammer** (`hammerthrow`, `js/player.js` ~2618) and **Knife Trick** (`knife`, `js/player.js` ~2601): a little tracking, so they curve toward targets near the crosshair.
- Projectiles already support `tracking` and `target` in `updateProjectiles` (`js/game.js` ~1177), but the current `tracking` picks the nearest enemy in a wide cone. Add a gentle, crosshair-biased option (narrow cone, modest turn rate, range cap) so it assists aim without feeling like a seeker. Knife steers toward the target's upper body so criticals land more often.
- **Knife easier to hit:** larger hit size, and a slightly lower gravity arc. Precision hit stays double damage (`knifeHit`, `js/player.js` ~2856); the head/upper-body check is widened so near-misses of the head still crit.
- Hammer keeps its behavior (lands, can be picked up, explodes if left); only the in-flight steering changes.
- Numbers go in the data table and are tuned by feel. PvE only (confirmed by Bryce): Crucible keeps today's behavior (the knife one-shot rule in `js/pvp.js` is untouched).
- Tests: unit test for the assist steering (turns toward a near target, ignores ones outside the cone, never reverses), knife crit-zone test; playcheck confirms no errors.

## Scope / exclusions
In: mission entry, layout, mechanics above, Anarchy weapon + model + icon, mission card, tests, Update Log and roadmap. Out: new subclass or armor, raids and dungeons, Champions, Whisper rework. Save: only the new mission record (older saves migrate as `exotic-rules.js` already does).

## Dependencies and risks
Needs U21 framework and U35 (shipped); Cabal and Colossus models in `models-cabal.js`/`bosses-cabal.js` (confirm with `scout` at build).
- Spike web performance and net sync: cap spikes per player, link checks at 10 Hz, host authoritative.
- Spikes on moving enemies need stable attach and cleanup on death.
- Damage-field balance in PvE and keeping it out of Crucible (separate PvP numbers, per the Crucible rule).
- Mag-Lift fairness at Mobility 50 (check with `js/jump-reach.js`).

## Test plan
Unit tests: spike attach, link rules (2+ nearby, enemy-ground link, expiry), field damage ticks, pylon rules, mag-lift timing, layout contract, reward plan, save migration. `sh tools/run_tests.sh`; `sh tools/playcheck.sh mars anarchy` with a meta loadout. Preview check of spike and arc visuals and the mission card. Co-op check offered at the end.

## Acceptance criteria
- Anarchy's spikes stick to ground, walls and enemies; 2+ nearby spikes connect and form a damage field; enemy-to-ground links work; the field follows moving hosts.
- Mission launches from Endgame Ops and runs the full structure; all puzzle interactions show right or wrong clearly; boss bar has 3 segments.
- Anarchy drops only from this mission, in the Heavy slot. Tests pass, no console errors in playcheck.

## Decisions (Bryce, 2026-11-28): APPROVED
1. Proposal v2 approved.
2. Anarchy numbers: tune by feel (it is a damage-over-time weapon); keep them in one data table.
3. Unlock level: same as The Whisper (30).
Still open: whether Bryce is chaining several updates this session (title art only for the last).

## Build notes (build session, 2026-11-28)
- Built on `update/36-anarchy`. New files: `js/anarchy-rules.js`, `js/anarchy.js` (Anarchy spikes), `js/anarchy-mission-rules.js`, `js/anarchy-props.js`, `js/anarchy-driver.js`, `js/level-anarchy.js`, `js/thrown-assist.js`. `/anarchymission [yard|span1|relay|span2|foundry]` dev command.
- Not built: the secret chest on the second traversal (the Whisper-only secret-eye system does not fit these segments). Say so in the release notes or add it in a hotfix.
- `tools/playcheck.sh` plays campaign missions only; it cannot run exotic missions, so it was not run for this update. The mission was checked in the preview browser instead (segments, pylon solve, Mag-Lift launch and landing, boss gate and shield, spikes linking, death restart).
- Anarchy numbers (link range 10 m, field 0.5x damage stat per second, 20 s life, 8 spikes) are first-pass, tuned by feel; Bryce to playtest.
- Not checked: co-op (snapshots and member shots are wired but untested), a full 20-minute clear, Crucible (assist is PvE only by `G.mission?.pvp`).
