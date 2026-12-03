# Bows: research notes for the U37 proposal (2026-12-03)

Requested by Bryce: bows with Lightweight, Precision and Heavyweight archetypes, new D2-like usable sights, artifacts reworked for bows, exotics Leviathan's Breath (its own heavy archetype: slow draw, big damage), Trinity Ghoul (catalyst baked in, a different catalyst later), Le Monarque, Hierarchy of Needs. Research first, then report.

Confidence: [S] = from a web source below. [K] = model's general D2 knowledge, not confirmed by any source fetched. [P] = proposed for Afterlight.

## How bows work
- [S] Draw time (ms) replaces fire rate. Range 540 to 900 ms; Leviathan's Breath is listed at 1328.
- [S] Early release is allowed: less damage, slower arrow, strong arc.
- [S] A full draw holds briefly, then the grip gives out and the arrow fires. Reload cancels the draw.
- [S] Role between scout and sniper: low zoom, primary ammo, slow fire. More Stability = longer hold.
- [S, old community test] Small forgiveness window just under listed draw time still counts as a full "perfect" draw, which is quiet.
- [K] Arrows are fast projectiles with slight drop; precision hits matter a lot; after firing the next arrow is nocked automatically (reload stat = nock speed); hip fire is usable.

## Frames
- [S] Lightweight: faster draw, move faster, better handling and stability, less damage. Precision: longer draw, more damage and accuracy.
- [S] No source showed a legendary "Heavyweight" bow frame.
- [P] Starting values: Lightweight 0.55 s draw, Precision 0.68 s, Heavyweight 0.85 s (primary, hardest hit, steeper arc, flinch), Leviathan 1.33 s (heavy slot).

## Sights (no source described them)
- [K] D2 bows have no scope choice. ADS brings the bow up beside the view with a small sight on the riser; reticle brackets/chevrons close toward the centre as the draw fills, snap closed at full draw, then spread and shake as the hold fails.
- [P] New sight family, per frame: Lightweight "Ring" (open circle, centre dot, closing arcs); Precision "Pin" (stacked pins with drop marks, closing chevrons); Heavyweight "Gate" (square window, side brackets). Exotics: Leviathan harpoon yoke with heavy brackets; Trinity three-prong fork showing spread, glows when Lightning Rod is ready; Le Monarque winged crescent that turns green in the poison window; Hierarchy Warmind hex sight with ring charge pips.
- All sights: 3D on the bow model, clear centre, draw state readable, hold-fail shake.

## Exotics
| Bow | Slot / element | Draw (sources) | Impact |
|---|---|---|---|
| Leviathan's Breath | Heavy, Void | 1328 ms | 60 |
| Trinity Ghoul | Energy, Arc | 720 or 800 ms (conflict) | 80 |
| Le Monarque | Energy, Void | 684 ms | 76 |
| Hierarchy of Needs | Energy, Solar [K for slot] | 756 or 828 ms (conflict) | 92 |

- Leviathan's Breath [S]: Big-Game Hunter, heavy bolt that staggers unshielded enemies (anti-Champion text: drop it, no Champions). Leviathan's Sigh: full draw releases a concussive knockback blast. Catalyst: +5 reserve, Archer's Tempo (faster draw after a precision hit).
- Trinity Ghoul [S]: Split Electron, arrow splits on release; ADS and full draw tighten spread. Lightning Rod, precision kill makes the next shot chain lightning (search summary: 8 m, 194 damage per target, shot splits into three). Catalyst Forked Lightning: any Arc final blow also arms it. Bryce: bake this in.
- Le Monarque [S]: Poison Arrows, release quickly after full draw = poison arrow; precision hits spread poison nearby (one wiki adds a stun on precision hit). Snapshot Sights. Catalyst Unrelenting: rapid kills start health regen.
- Hierarchy of Needs [S]: Guidance Ring charges from precision hits and final blows; at full charge a fully drawn hip-fire shot places a ring. Arrows through it become seekers with damage rising over distance. Older version: 6 charges, about 12 s. Later (Edge of Fate, per search summary): any hit charges, 3 charges, 20 s. Catalyst: ring or seeker hits speed draw and nock.

## Code touch points (from a read-only scout pass; nothing edited)
- `js/data.js:50` ARCHETYPES, `:262` EXOTIC_WEAPONS; `js/frames.js` FRAMES, `weaponStats` (:477).
- `js/player.js:627-639` fire modes; `charge` mode is the nearest hook; no draw/release mode exists. Player projectiles near `:869`, co-op `js/coop.js:575`, `js/game.js:1226`.
- `js/sights.js` (SIGHTS, SIGHT_POOLS), reticles in `style.css`; `js/models.js:298/355` view models (icons render from them).
- `js/audio.js:210` SHOT_RECIPES; `js/pvp.js:29` PVP_WEAPONS (throws if missing), `:95` SPAWN_AMMO; `js/crucible-loot.js:12`.
- `js/artifact.js` + `docs/U35_MOD_MAP.md`: Bow mods currently stand in on Scout Rifle (Eye, Staff) and Sidearm (Queensfoil). Also review shared precision lists: s_origin, s_origin2, s_semi, s_ranger, c_rays.
- Tests: `tools/tests.js:152`, `:287`; `tools/arsenaltest.js`. Heavy bow also needs touch controls and keybind (hold, release, cancel) checks.

## Decisions (Bryce, 2026-12-03)
1. Heavyweight is its own legendary primary frame, separate from Leviathan's Breath's archetype.
2. Hierarchy of Needs uses the newer ring rules: any hit charges, 3 charges, 20 s ring.
3. Holding a draw too long auto-fires, as in D2.
4. All four exotics drop from the normal random exotic pool.

## Sources
- https://www.destinypedia.com/Bow
- https://d2.destinygamewiki.com/wiki/Combat_Bow
- https://d2.destinygamewiki.com/wiki/Draw_Time
- https://www.destinypedia.com/Leviathan%27s_Breath
- https://d2.destinygamewiki.com/wiki/Leviathan%27s_Breath
- https://destinypedia.com/Trinity_Ghoul
- https://www.destinypedia.com/Le_Monarque
- https://d2.destinygamewiki.com/wiki/Le_Monarque
- https://www.destinypedia.com/Hierarchy_of_Needs
- https://gamestoday.info/ps4/destiny-2/a-bow-guide-for-all-levels/
