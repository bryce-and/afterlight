# H57 proposal: Seasonal events framework, first event "Christmas" (Gate B)

**Status: shelved (2026-12-28).** Not approved, not built. Kept for later.

**Objective.** A reusable seasonal-event system, with Christmas as the first event: snow falling on every map, snow that builds up on the ground, and a Santa hat on every enemy. One flag turns it on and off, so it can be switched on temporarily and brought back each year.

**Scope**
- `js/seasons.js` (new): data-driven event table (`id`, label, date window, `weather`, `enemyHat`). One active-event lookup. Override via a settings toggle and a dev command (`?season=christmas`, `season off`). Default mode "Auto" uses the date window (Dec 1 to Jan 2), so the event ends by itself.
- Snow fall: one pooled `THREE.Points` layer that follows the camera on every campaign map, patrol, tower, dungeon, raid, Crucible and Blitz map. Cheap, capped particle count, lower on mobile, turned off indoors, ignores the sky pass.
- Snow on the ground: a white dusting on the terrain and large flat surfaces. Plan: a snow tint on terrain vertex colours that deepens over time, plus a thin snow cap on level props. Indoor floors get none. **Open question below.**
- Santa hats: a shared low-poly hat (red cone, white trim and pom-pom) added in `buildModel` (`js/enemies.js`), placed at the head, scaled per enemy size. Bosses and big units get a bigger hat. Models without a clear head (turrets, Shriekers, objects) get none. Hats are cosmetic: no hitbox, no gameplay change.
- Update Log entry (`js/releases.js`), roadmap and docs, no title-screen artwork (hotfix-style).

**Exclusions.** No new gameplay, loot, missions or music. No gifts or Christmas weapons. No save changes (the toggle is a setting). Players' hats are left out unless you want them.

**Dependencies.** None. Reads the existing renderer, camera and enemy model code.

**Risks.** Frame cost of snow on weaker machines (mitigated by a particle cap and a Low graphics level). Ground accumulation on very large terrains. Hat placement across many enemy models (each faction has its own model file). Co-op: the event must be a local visual setting, never gameplay state, so it can't desync.

**Test plan.** `sh tools/run_tests.sh`. `sh tools/playcheck.sh` on one mission per destination with the event on and off, no console errors. Preview browser check of snow fall, ground build-up and hats on a few maps and enemy factions. Compare frame time with the event on and off, and say what wasn't checked.

**Acceptance.** Event on: snow falls on every map, ground whitens, every hat-capable enemy wears a hat. Event off: nothing changes from v6.5.3. Auto mode turns itself off after the window. 564 of 564 unit tests still pass.

**Questions for you**
1. Several updates this session? (Affects handoff and artwork.)
2. Ground snow: a visual-only dusting (my plan) or a heavier look where snow piles up on ledges and rooftops?
3. Auto by date, always on until you remove it, or a player toggle in settings? (My plan: Auto plus a toggle.)
4. Hats on the player, allies and NPCs too, or enemies only?
