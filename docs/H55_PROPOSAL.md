# H55 "Level cleanup" proposal (v6.5.3), awaiting approval

**Objective:** remove things in campaign levels that look misplaced, and make solid-looking rocks solid.

## Audit findings (2026-12-08, 22 campaign missions)

1. **Floating orbs.** Every `K.light` draws a bare 0.3 m glowing ball in mid-air (`js/world.js:523`). 373 across the campaign, 60 on the Leviathan alone.
2. **Crota bridge.** Moon "Chamber of Night", Hive Tunnels (the room before the boss): a raised bridge on two stairs crosses the middle of the hall (`js/level-moon.js`, `K.platform(-30, -265, 5, 22, 3.6, ...)`). Assumed to be the one Bryce means, not Deathsinger's Ward in "Crota's End".
3. **Detached antenna dishes (Moon).** The dish is a sphere cap placed by the sphere's centre, so it hangs about 2.4 m off its mast (`js/level-moon.js:155`, `:162`, `:266` has the same shape, not yet viewed).
4. **Rocks and spikes with no collision.** Boulders on Earth, Moon, Mars and Tangled; bone cones in "Chamber of Night"; some domes. You can walk and shoot through them.
5. **Posts on nothing:** 2 in the third Dreaming City mission (`sh tools/maptest.sh dc 2`).

Looked at and kept as intentional: Tangled Shore asteroids, Io Taken blight, Dreaming City crystals, Io flying ships and towers, Titan cranes.

## Scope

1. Stop drawing bare bulbs in missions; the light itself stays. Where a room reads as unlit-from-nowhere, add a small fixture touching a wall, floor or ceiling.
2. Remove the Hive Tunnels bridge, its stairs, rails and spikes. Keep the two wall galleries.
3. Seat the dishes on their masts.
4. Add colliders to boulders and large props a player can reach.
5. Fix the two Dreaming City posts.
6. Walk every campaign zone with screenshots and fix anything else of the same kinds; anything that is a design change gets asked about first.

**Excluded:** patrol zones, dungeons, exotic missions, Crucible, the Tower (not audited), new art, layout redesigns.

**Dependencies:** none. No save changes.

## Risks

- Hive Tunnels loses height and cover; spawns and fight pacing there need a check.
- New colliders change nav and spawn spots; rerun the spawn audit.
- Dungeons and exotic missions share `K.light`; the bulb change must not touch them unless Bryce wants it.

## Test plan

`run_tests.sh`; `spawnaudit.sh` and `maptest.sh` on all locations; `collidecheck` before and after; `playcheck.sh` on touched missions; before/after screenshots of the bridge, dishes and two rooms without bulbs.

## Acceptance

No bare floating bulbs in campaign missions; no bridge in Hive Tunnels; dishes touch their masts; reachable boulders block movement and shots; spawn audit no worse than v6.5.2.
