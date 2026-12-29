# Overhaul Roadmap (internal)

The living plan. The audit snapshot that produced it is `archive/OVERHAUL_AUDIT.md`. The player-facing roadmap is `js/releases.js` and is deliberately curated, not a copy of this.
Every update needs Bryce's explicit approval before work starts.

Older shipped rows are in `archive/ROADMAP_SHIPPED.md`. Keep only the three newest shipped rows here; move older ones there at each release.

| # | Version | Public name | Contents | Depends on | Status |
|---|---|---|---|---|---|
| U41 | v6.6 | **Hands On** | Controller support (standard mapping, Xbox first) in any browser that supports one. New modules `js/gamepad.js` (pure: dead zone, curve, LB/RB super chord, labels, focus choice) and `js/gamepad-controls.js` (polling, writes the canonical `G.input`, menu highlight navigation over any clickable element, button guide, settings). `keybinds.setPromptLabels` swaps prompt names. New `settings.pad` (additive, no reset). Layout: LS move, RS look, LS click sprint, A jump, X reload (hold to interact), Y swap, LT aim, RT fire, LB grenade, RB melee, RS charged melee, LB+RB super, D-pad down class ability, right Transcendence, up Ghost, left Orbit (held), View character, Menu pause. Menus: A select, B back, X inspect, Y lock, hold RT dismantle, LT+A infuse, LB/RB tabs. Decided: Xbox first, all browsers not only Mac and iPad, H57 Christmas event shelved (`docs/DECISIONS.md`). Excluded: rebinding, rumble, PlayStation names, gyro, controller text entry. Item tooltips still say Click and Right-click. Verified: 569 of 569 unit tests; `sh tools/playcheck.sh` earth mission, 0 clean; simulated pad in the preview browser (title to mission, combat basics, pause, character). Untested: real controller, real iPad, grenade, melee, super, Sparrow and Crucible live, Windows, Linux, Firefox, co-op. | None | Released |
| H56 | v6.5.3 | **Hotfix** | Interior lighting: mission interiors are brighter but still moody. Soft fill light when indoors and the darkest wall paint lifted, tuned per destination. Light fittings suit each destination (strip lamps, Hive crystals, Cabal lamps, Vex rings, fire bowls, Awoken lanterns, gold braziers) instead of bare glowing bulbs; fittings mount only on real walls or ceilings, never as floor posts. Campaign maps only. Decided: medium, moodier lighting over bright (`docs/DECISIONS.md`). Verified: 564 of 564 unit tests; bot playchecks of some Moon, Tangled and Dreaming City missions with no page errors. Untested: hand play, co-op, every mission viewed, frame cost against the previous build. | None | Released |
| H55 | v6.5.3 | **Hotfix** | Level cleanup: no bare light bulbs, the stray bridge in the Moon's Hive Tunnels and the floating wall over a causeway in Titan's first mission removed, Moon antenna dishes seated on their mounts. Verified with H56: 564 of 564 unit tests. | None | Released |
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
