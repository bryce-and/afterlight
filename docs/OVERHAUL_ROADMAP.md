# Overhaul Roadmap (internal)

The living plan. The audit snapshot that produced it is `archive/OVERHAUL_AUDIT.md`. The player-facing roadmap is `js/releases.js` and is deliberately curated, not a copy of this.
Every update needs Bryce's explicit approval before work starts.

Older shipped rows are in `archive/ROADMAP_SHIPPED.md`. Keep only the three newest shipped rows here; move older ones there at each release.

| # | Version | Public name | Contents | Depends on | Status |
|---|---|---|---|---|---|
| U35 | v6.0 | **Artifacts and Loadouts** | Three Seasonal Artifacts, all unlocked from the start: Gate Lord's Eye, Acolyte's Staff and Queensfoil Censer. Each has 25 mods in 5 columns, gated at 0, 1, 4, 7 and 10 picks (max 12 picks, max 2 in column 5). No bonus Light, no armor energy, inactive in PvP. Picks are saved per Guardian (save v16, additive). Concussed: some mods stagger enemies longer than a normal flinch, with a 4 s cooldown per enemy. Loadouts: 10 per Guardian (gear, mods, subclass setup and artifact picks), refused in PvP. Controls reports cleared duplicate keys. Memory leak sweep (`js/gpu-free.js`). Code: `js/artifact.js`, `js/artifact-fx.js`, `js/artifact-models.js`, `js/artifact-ui.js`, `js/loadouts.js`. | None | Released |
| H45 | v5.9.2 | **Hotfix** | "Code Audit": fixes from a full-code audit. Saves: a corrupt or newer save is backed up to `afterlight_backup_failed` before it can be overwritten, and a failed write shows one "Progress could not be saved" notice (`js/save.js`). Fireteam: `hello` is coerced and capped, a rejected fourth player no longer ghosts, `power` is escaped, Leave Fireteam sets solo first (`js/net.js`, `js/ui.js`, `js/coop.js`). Tower lives and the Tower wipe exemption (`js/tower.js`, `js/coop.js`). Horde and Endless arena swaps free the old scene and reset darkness (`js/game.js`). Character-screen armor and mod changes apply at once (`js/player.js`). Rewards go through `grantLater`/`laterOnce`/`flushOnce` in `js/util.js` and are flushed on cleanup (`js/game.js`, `js/exotic-missions.js`, `js/dungeon.js`). Crota's cutscene restores the Hive glows (`js/cutscene-sets.js`). Long sound effects loop their noise (`js/audio.js`). The music fade timer is cancelled on change (`js/music.js`). Dungeon guard log resets per run, and chalices and howl state clear on wipe (`js/dungeon*.js`). Camps wake for any member (`js/patrol.js`). Pathless enemies wait `pathT` (`js/enemies.js`). Mods Escape listener and subtitle clear fixes (`js/mods-ui.js`, `js/ui.js`). CDN responses are stale-while-revalidate and old `?v=` entries are pruned (`sw.js`). `afterlight.html` redirects to `index.html`. No balance, content or save-format changes. | None | Released |
| H44 | v5.9.1 | **Hotfix** | Dropships and indoor arrivals no longer clip through ceilings. Rooms with a solid or glass roof overhead (including ceilings that are only visual) use indoor arrivals instead of a ship. Cabal arrive on the floor with the grow-in indoors; only the Fallen (ceiling vent) and the Hive (floor crack, Ogres included) keep special indoor arrivals. Roof check in `js/dropships.js` (`roofHeight`, `roofRay`); indoor kinds in `js/dropship-plan.js` (`INDOOR`). Dev tool: `tools/arrivalshow.html`. | None | Released |


## Release checklist

1. Work on `update/<n>-<slug>`. Keep the diff to the approved scope.
2. Run `sh tools/run_tests.sh` (headless `tools/tests.html`): all tests pass.
3. Co-op connection check: two `?localtest` tabs connect, launch together and see each other (a full co-op QA run only when Bryce asks).
4. Play-check: `sh tools/playcheck.sh <location> <missions>` on every touched mission (meta loadout by default, no errors, every zone clears). Use the preview browser only for touched screens and visual changes.
5. Save check: a pre-update save loads correctly (or, for a reset, is backed up), and a new save starts correctly.
6. **Title screen:** open the Update Log (the new entry is on top, with version, name, date and notes) and the Roadmap (the shipped update is removed, the remaining teasers are accurate and undated). Back and Esc return to the title. Check at 1280×720 and at phone width.
7. Update `js/releases.js`, `OVERHAUL_STATUS.md` (move rows that reach "Complete and published" to `archive/STATUS_SHIPPED.md`), this table, `DECISIONS.md` and the README. The `docs-keeper` agent (Haiku) can do this from a finished summary.
8. Run `sh tools/release.sh prep X.Y` (checks the Update Log entry, runs the tests, stamps the version), then review the full diff and commit code and docs.
9. Run `sh tools/release.sh ship X.Y`: fast-forwards `main`, pushes, tags `vX.Y`, creates the GitHub release from the Update Log entry, and waits until GitHub Pages serves the new stamp.
