# Overhaul Roadmap (internal)

The living plan. The audit snapshot that produced it is `archive/OVERHAUL_AUDIT.md`. The player-facing roadmap is `js/releases.js` and is deliberately curated, not a copy of this.
Every update needs Bryce's explicit approval before work starts.

Older shipped rows are in `archive/ROADMAP_SHIPPED.md`. Keep only the three newest shipped rows here; move older ones there at each release.

| # | Version | Public name | Contents | Depends on | Status |
|---|---|---|---|---|---|
| H47 | v6.1.1 | **Hotfix** | Anarchy Protocol polish. Valk-9 no longer has a faction shield on top of his health, so gate damage lands on his health; gate windows last 14 s. Gates are Polarity, Surge and Meltdown, one rule each; a shorted shield flashes and the objective line names the rule. Anarchy field damage and direct hits retuned; every field tick Jolts bosses, majors and minibosses. New unique Valk-9 model. Cabal-base scenery (draw calls up about 16 to 24 percent). Untested: co-op, a full 20-minute run, real meta-loadout damage against a gate. Code: `js/anarchy-driver.js`, `js/anarchy-mission-rules.js`, `js/anarchy-props.js`, `js/anarchy-rules.js`, `js/anarchy.js`, `js/bosses-cabal.js`, `js/enemies.js`, `js/exotic-rules.js`, `js/game.js`, `js/level-anarchy.js`, `tools/boss-baselines.json`, `tools/tests.js`. | None | Released |
| U36 | v6.1 | **Anarchy** | New exotic mission, The Anarchy Protocol (Mars, Cabal), unlocks at level 30 like The Whisper. Twenty minutes, restricted respawns, final chest. Mechanics: Capacitor Pylons (shoot to charge; several must be charged at once), Mag-Lifts (live pads hurl you to the next platform), Overload Zones (floor tiles telegraph, then detonate). Boss: Valk-9, Legion Engineer, three damage gates; charging two pylons together shorts his shield and opens a damage window. New exotic Heavy Arc grenade launcher, Anarchy, only from this mission: spikes stick to the ground, walls and enemies; two or more nearby spikes link into an arc damage field that follows a spiked enemy. Thrown Hammer and Knife Trick bend toward targets near the crosshair (PvE only); the knife is easier to hit and to crit. Not built: secret chest on the second traversal. Untested: co-op, full clear. Code: `js/anarchy-rules.js`, `js/anarchy.js`, `js/anarchy-mission-rules.js`, `js/anarchy-props.js`, `js/anarchy-driver.js`, `js/level-anarchy.js`, `js/thrown-assist.js`. | None | Released |
| U35 | v6.0 | **Artifacts and Loadouts** | Three Seasonal Artifacts, all unlocked from the start: Gate Lord's Eye, Acolyte's Staff and Queensfoil Censer. Each has 25 mods in 5 columns, gated at 0, 1, 4, 7 and 10 picks (max 12 picks, max 2 in column 5). No bonus Light, no armor energy, inactive in PvP. Picks are saved per Guardian (save v16, additive). Concussed: some mods stagger enemies longer than a normal flinch, with a 4 s cooldown per enemy. Loadouts: 10 per Guardian (gear, mods, subclass setup and artifact picks), refused in PvP. Controls reports cleared duplicate keys. Memory leak sweep (`js/gpu-free.js`). Code: `js/artifact.js`, `js/artifact-fx.js`, `js/artifact-models.js`, `js/artifact-ui.js`, `js/loadouts.js`. | None | Released |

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
