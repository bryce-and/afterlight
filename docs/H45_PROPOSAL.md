# H45 "Code Audit" (v5.9.2 hotfix): Gate B proposal

Status: approved 2026-11-27 and built on `update/h45-code-audit`. Not released yet; see "Build results" at the end.

## Objective
Fix the real bugs found by a full-code audit (2026-11-27), so saves stay safe, missions can't soft-lock and long sessions don't decay. Then fix anything those fixes break. Hotfix rules: no artwork, title card untouched, one Update Log entry.

## How the audit ran
Six Sonnet reviewers read all 142 modules by area (core/player, save/loot/UI, enemies/bosses, abilities/story/audio, net/co-op/Crucible/service worker, dungeons/patrols/levels). They raised about 80 candidates. I checked each high and medium one against the code. The baseline is green: 495/495 unit tests pass, the import/export graph is clean, and the playcheck clears every zone on mission 0 of all 8 locations with 0 page errors (TIME CAPs only on the known tough zones).

## Scope A: confirmed in code (fix)
| # | Where | Bug | Fix |
|---|---|---|---|
| A1 | `js/tower.js:48` | A `// H25` comment in the middle of a line swallows `lives, bossModel, kills, crits, deaths, loot` on the Tower mission. Kills and deaths go NaN, and `grantItem` would throw there. | Move the comment off the line. |
| A2 | `js/save.js:233-296` | `loadSave` returns null on a corrupt save, a newer-version save, a bad shape or a migration throw. The title then offers class select, and `createSave` overwrites the real save with no backup. | Copy the raw string to a `afterlight_backup_failed` key before returning null. |
| A3 | `js/save.js:288` | `writeSave` swallows quota or blocked-storage errors (console only). The player loses progress silently. | Return false and show one "Progress could not be saved" notice. |
| A4 | `js/net.js:172-177`, `js/ui.js:705` | `hello` from a joiner is trusted: `power` goes into the fireteam HTML unescaped (HTML injection to every member), and the cap is only checked on `open`, so a rejected 4th player becomes a ghost member and resets everyone's ready. | Coerce `power`/`level` to numbers and cap the `name` length. Ignore `hello` from a connection that isn't in `net.conns`, and `esc()` the power. |
| A5 | `js/game.js:1376` `loadArena` | A Horde or Endless arena swap never frees the old level (geometry, textures, the 2048 shadow map) and never resets darkness crystals/tangles. GPU memory grows every swap. | After removing the camera, call `freeScene(old)` and `resetDark()`, as `cleanupMission` does. Clear `remoteShield`. |
| A6 | `js/player.js:203` | `refreshArmor` (run when the in-mission Character screen closes) updates `statBase` but not the live stats. Armor and mod changes do nothing until an armor-charge change. | Call `this.applyStats()` at the end. |
| A7 | `js/cutscene-sets.js:347` | Crota's death cutscene dims `emissiveIntensity` on materials that come from the shared `mat()` cache. Hive glows stay dark until reload. | Restore the saved `userData.ei` when the cutscene ends. |
| A8 | `js/audio.js:126-146` | The noise buffer is 1 s and starts at a random offset up to 0.5 s, without looping. Noise layers longer than about 0.5 s (ship in/out/hover, boss intro, pod warning) cut out early. | `src.loop = true`. |
| A9 | `js/music.js:344` | The 1.2 s delayed `fadeIn` is never cancelled. A quick second `playMusic` or a `stopMusic` is undone, and the wrong theme plays. | Keep the timer handle and clear it in `playMusic`/`stopMusic`. |
| A10 | `js/dungeon.js:805` | The dungeon damage guard log is module-level and is never cleared, but `G.time` restarts at 0 each run. Stale entries can zero incoming damage at the start of the next run. | Reset `_guard.log` in `buildDungeon`. |
| A11 | `js/dungeon-b.js:72`, `js/dungeon-c.js:71` | On a wipe, members keep ghost chalices in the Gardens, Underbelly, Gauntlet and Throne (the host never sends `cupgone` on reset). Gardens howl text and eye stay up after a reset. | Remove chalices in `onResetB`/`onResetC`, and clear `howlEnd`/`howlK` on reset. |
| A12 | `js/patrol.js:179` | Ambient camps only wake from the host's distance. A member who roams ahead finds empty camps. | Wake when any player is in range (`playersNear`). |
| A13 | `js/game.js:777`, `js/exotic-missions.js:492` | Reward items are granted on 0.3 to 2 s timers, but the clear is saved at once. Leaving in that window loses the items (including first-clear and tier exotics). | Grant any still-pending rewards in mission cleanup. |
| A14 | `js/ui.js:1656` callers | Abandoning a mission doesn't clear subtitles or stop the voice, so a comms line keeps talking over Orbit. | Call `clearSubtitles()` in `cleanupMission`. |
| A15 | `sw.js:23` | CDN responses (fonts, PeerJS) are cache-first and opaque, and the cache name is never bumped. One failed fetch is cached forever (multiplayer or fonts broken on that device). Old `?v=` files pile up. | Stale-while-revalidate for CDN, so a bad copy heals on the next load. Prune same-path entries with an older `?v=`. |
| A16 | `afterlight.html` | A stale copy from U31: the title screen throws (`#t-update` missing), and nothing links to it. | Replace with a redirect to `index.html` (old bookmarks keep working). |
| A17 | `js/save.js:411` | `switchCharacter` defaults `dungeons` to `newExoticMissions()` (the wrong shape). | Use `newDungeons()`. |
| A18 | `js/dungeon.js:575` | `s.shaders.owned.push` has no guard (line 570 has one). A save without `shaders` throws and loses the clear. | `(s.shaders ||= { owned: [] })`. |
| A19 | `js/ui.js:1730-1741` | If a dungeon or exotic launch fails, the pointer stays locked over Orbit. | `unlockPointer()` in the catch. |

## Scope B: likely (reproduce first, fix only if it reproduces)
B1 Enemies knocked into the Whisper abyss (`voidBelow`) are only killed by `patrol.js updateFalls`, so the zone may never clear. B2 `nav.js`: a unit with no path repaths every frame and eats the shared nav budget. B3 `mods-ui.js:126`: the Escape listener leaks if the Mods overlay is torn down without `close()`, after which Escape is dead. B4 `net.js:255`: Leave Fireteam shows a false "leader disconnected". B5 `rewards-ui.js:99`: replacing an open reward menu leaves the first caller waiting forever. B6 `dropships.js`: a discarded unit stays `alive` in its zone list. B7 Unknown perk or mod ids in an old save crash tooltips (`ui.js:1104`, `armor.js:180`).

## Exclusions
These need a design call, not a hotfix: cross-tab save locking, refreshing other Guardians' gear on balance changes, Exotic Kiosk duplicates across Guardians, exotic armor swaps mid-mission (`this.exo`), collision sub-stepping, the damage-tick quantisation in Stormtrance and Chaos Reach (balance), and keybind conflict resolution. Also excluded: small one-off GPU leaks (Calus death sparks, chalice meshes, darkness objects, ability zones, Inspect renderers). I'd batch those later with a memory benchmark (`tools/perfbench.js`) rather than guess. No balance, content or save-format changes.

## Risks
- A5 frees the old scene: the weapon models on the camera must be removed first (`cleanupMission` already relies on this order). A Horde playcheck covers it.
- A13 flushing rewards could double-grant. Mark each reward as granted and skip it in the flush.
- A15 changes the service worker: test that an offline reload still works in the preview.
- "Fixes from the fixes": anything a test or playcheck turns up after A and B lands is fixed in the same branch and listed in the report.

## Test plan
New unit tests in `tools/tests.js`: loadSave backup on corrupt, newer and migration-throw saves; the hitGuard log reset; the pending-reward flush without a double grant. Then `sh tools/run_tests.sh`. A playcheck on all 8 locations compared with today's baseline, plus `horde_rogue 12` and `endless_rogue 12` (arena swaps), and a Tower visit. A preview check: fireteam panel, Crota cutscene then a Hive mission, an offline reload. A co-op check only if you ask.

## Acceptance criteria
Every A item is fixed with evidence. Each B item is either reproduced and fixed or reported as not reproducing. Unit tests pass, the playcheck is no worse than the baseline with 0 page errors, and it ships as v5.9.2 with an Update Log entry.

## Build results (2026-11-27)
- **Fixed:** A1 to A17 and A19. A18 needs no change: every save has `shaders` (`createSave` sets it, and so does the v6 migration).
- **Fixes the fixes needed:**
  - A1 made the Tower's `lives` really 0, which would have let an all-down Tower fireteam "wipe". The Tower is now exempt from the wipe rule, as patrols are (`js/coop.js`).
  - A13 found the same lost-reward timer in `js/dungeon.js` (two places). All five sites now go through `grantLater` with `laterOnce`/`flushOnce` (`js/util.js`).
  - A10 is also guarded in `hitGuard` (`t <= now`).
  - A4 also makes `dropMember` run once per member.
- **Scope B:**
  - **B2 fixed:** a unit with no path, or at the end of a partial path, waits out `pathT` instead of searching every frame (`js/enemies.js` `pathMiss`). On Titan and Io, its clear times are equal or better than without it.
  - **B3 fixed:** the Mods Escape listener drops itself once its screen is gone, and `ui.js` checks `modsScreen?.isConnected`. Repro: in a mission, open Mods, then Back to the fight, then Escape drew Orbit over the game.
  - **B4 fixed:** `leaveFireteam` sets solo before `destroy()`. Repro in `?localtest`.
  - **B1 not reproduced:** a Thrall dropped into the Whisper abyss climbs back onto a foothold.
  - **B5 not reproduced:** the boon menu has an open guard and a forced close, and reward menus are awaited in sequence.
  - **B6 not reproduced:** `resetDropships` only runs at mission end or a level swap, when the zone lists are replaced.
  - **B7 not reproduced:** no mod or perk id has been removed, so no save holds one.
- **Audible change:** long sound effects (ship in/out/hover, boss intro, pod warning) now play their full noise layer (A8).
