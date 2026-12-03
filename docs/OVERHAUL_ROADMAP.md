# Overhaul Roadmap (internal)

The living plan. The audit snapshot that produced it is `archive/OVERHAUL_AUDIT.md`. The player-facing roadmap is `js/releases.js` and is deliberately curated, not a copy of this.
Every update needs Bryce's explicit approval before work starts.

Older shipped rows are in `archive/ROADMAP_SHIPPED.md`. Keep only the three newest shipped rows here; move older ones there at each release.

| # | Version | Public name | Contents | Depends on | Status |
|---|---|---|---|---|---|
| U38 | v6.3 | **Boons** | Roguelike boon balance. Horde and Endless orb budget is flat: 2 a round for waves 1-3, then 3, whatever the enemy count or fireteam size; Beacon adds 1. New blue rare orbs (low chance from any kill, higher for elites, at most one a round) now carry the elemental rounds, Ricochet, Arc Conductor, Crown Detonation, Multishot and Beacon; Burning 12% to 18%, Toxic 8% to 12%. 103 boons (57 common, 30 rare, 16 exotic) with stack caps (common 5, rare 1 to 4, exotic 2 or 3). Weapon swaps draw bows far more often and offer Crucible and dungeon legendaries and mission and dungeon exotics (run only). Fixed a suicide enemy's own blast using up an orb. Enemy scaling unchanged. Tuning: `js/boons.js`. Untested: co-op, waves 13+, live strength of the new boon effects. | None | Released |
| U37 | v6.2 | **Bows** | Combat Bows, a new weapon type: hold fire to draw, release to loose. A perfect release is quiet, holding too long auto-fires wide, and an early release falls well short. Reload lets the string down. Arrows are visible projectiles; bows are held at the hip and roll upright to aim, and each frame and exotic has its own sight. Legendary frames Lightweight, Precision and Heavyweight, two named legendaries each; common to rare bows; perks Archer's Tempo, Explosive Head, Successful Warm-Up. Exotics: Leviathan's Breath, Trinity Ghoul, Le Monarque, Hierarchy of Needs. Artifact bow mods work on real bows. Crucible bow Point of the Stag with its own numbers. Homing strengthened in missions (seeking shots, particle swarms, rockets); fixed homing and travelling shots passing through hovering enemies. Tuning: `js/bow-rules.js`, frames in `js/data.js` ARCHETYPES and `js/frames.js` FRAMES, sights in `js/sights.js`. Untested: co-op, touch hold-to-draw, Crucible after the arrow speed and homing changes. | None | Released |
| H50 | v6.1.4 | **Hotfix** | Crucible armor set bonus, Spoils of War (3 of 4 pieces; replaces Battle Scars, which had no bonus). Every kill restores 10% shield and makes the class ability recharge 15% faster for 4 s. Works on mission enemy kills and on Crucible player and AI Guardian kills. Tuning: `SET_TUNE` in `js/style.js` (`spoilsShield`, `spoilsT`, `spoilsRegen`); `Player.spoilsOfWar()` in `js/player.js`; `spoils` status in `js/status.js`; hook in `js/crucible.js` `localKill`. Untested: class ability recharge speed-up over time, a full match wearing the set, co-op. | None | Released |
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
