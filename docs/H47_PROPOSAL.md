# H47 v6.1.1 "Anarchy Protocol polish": proposal (APPROVED by Bryce, 2026-11-28, with the boss redesign, Anarchy changes and the unique Valk-9 model)

Hotfix after v6.1. No title artwork. Update Log entry only.

## 1. Boss takes almost no damage (reproduced)
Valk-9 spawns with the faction's normal shield (10,248 on top of 35,526 health, measured in the preview). Damage hits the shield first, and the shield is not a damage gate, so a 12 s window mostly strips shield and moves the health bar little. The Whisper boss zeroes its shield (`b.maxShield = 1; b.shield = 0`, shield mesh hidden); I missed that in `spawnValk` (`js/anarchy-driver.js`).
Fix: same treatment for Valk-9. Then each gate is about 11.8k health in 12 s; check against the playcheck-style boss measure (`tools/bossmeasure.js`) and widen the window if a meta loadout cannot make a gate.

## 2. "The mechanic doesn't work well" (not yet diagnosed)
Likely suspects, to confirm before changing anything: pylon hit area and shot registration on the 4 corner pylons, the 10 s charge being too short to charge two far-apart pylons while adds and zones pressure you, no clear "shield down / shield up" feedback on the boss, and the 0.6 s hold. Bryce: please say what you saw (pylons not registering shots? two pylons not lasting long enough? no idea what to do?).
Planned, pending that answer: shield-state ring and sound on Valk-9, pylon charge time longer in the boss room, pylons nearer together, a clear banner and objective line for each step.

### Boss redesign (Bryce, 2026-11-28: "boring and not nuanced"; chose a different mechanic per gate)
Replaces "charge two pylons together". Pylons keep the shootable node; each gets a polarity colour (blue or orange, alternating).
- **Gate 1, Polarity:** the shield shorts only when one blue and one orange pylon are charged together. Two of the same colour overload: both blast (damage near them), discharge, and Valk-9 sends adds. The blast is the wrong-answer feedback.
- **Gate 2, Surge:** an arc visibly circles the four pylons (about 4 s a lap). A shot on the pylon the surge is passing "catches" it and holds the charge 14 s; an off-beat shot holds it only 4 s. Polarity still applies, so you catch an opposite pair.
- **Gate 3, Meltdown:** both rules, Overload Zones lit under two of the pylons (so you are punished for standing at them, not for shooting from range), and Valk-9's reactor core is exposed during the window for 2x damage on precision hits.
- Shield-up and shield-down are shown on the boss (ring and sound), and the objective line names the current rule. Window and numbers are tuned with `tools/bossmeasure.js` so a meta loadout can make each gate.
- New pure rules (tested): polarity pairing, overload, surge catch timing, graded charge hold. Runtime in `js/anarchy-driver.js`, rules in `js/anarchy-mission-rules.js`, pylon colours in `js/anarchy-props.js`.

## 2b. Anarchy: more damage, and Jolt on tough targets (Bryce, 2026-11-28)
- Anarchy deals more damage. Today the field does 0.5x the weapon's damage stat per second and 0.75x on bosses (`ANARCHY` in `js/anarchy-rules.js`). Proposed: field 0.8x, and bosses and majors take full or better (bossMult 1.25), so it stays a damage-over-time weapon but is worth carrying. A direct hit's impact 0.25x to 0.4x. Tuned by feel, with a quick `tools/bossmeasure.js` run to compare against the current Heavy launchers.
- Every field tick on a boss, major (captain or heavy) or miniboss applies Arc Jolt (the existing `jolt` option on `dealDamage`, as Arc melees use), refreshed each tick, so a link they stand in keeps them Jolted. Jolt's chain damage to nearby enemies comes from the existing Jolt rules, nothing new.
- Test: unit test that tough targets get Jolt and small enemies do not; numbers table stays one place.

## 2c. A unique Valk-9 model (Bryce, 2026-11-28)
Valk-9 stops borrowing the `bracus` Phalanx model and gets his own entry in `CABAL_BOSSES` (`js/bosses-cabal.js`, key `valk9`, set as `boss.model` in `js/exotic-rules.js`). Look: a hulking Legion Engineer in a powered exo-frame, taller than a Colossus, with a glowing arc reactor on his back that cables run to (it is the weak spot during the window and pulses with the shield state), twin arc-coil shoulders, a welding-visor helm with a single red lens, a gauntlet bolt-launcher arm, hazard-striped plating and a gold Legion crest. The shield-up ring and the reactor glow are part of the model so the mechanic reads at range. Built in the same low-poly style as the other Cabal bosses; check it with `tools/unitshot.sh` and the preview browser (front, side and back, at both close and far range).

## 3. Scenery: make it feel like a Cabal base
All in `js/level-anarchy.js`, decor only (no new collision except deliberate low cover): sloped bulwark plates, Legion banners, hazard lanes and glowing wall seams, blast doors at the gates, drop pods and dropship hulls, crates and drums, gun emplacements, arc transformers and cables feeding the pylons, gantries and catwalks, glass booths, distant Cabal structures and spotlights in the span voids, red dust and embers, a bigger dais and reactor core behind Valk-9 that pulses with pylon charge. Keep frame rate: merged static meshes, capped lights, cover must not block nav.

## Test plan
`sh tools/run_tests.sh`; new unit test that Valk-9's shield is zero and gates still floor correctly; preview-browser screenshots of every segment; measure boss gate times. Co-op still unchecked.

## Acceptance
A meta loadout takes a gate down inside one window; the player can tell when the shield is up or down; each segment reads as a Cabal base.

## Build notes (build session, 2026-11-28, branch `hotfix/6.1.1-anarchy-polish`)
- Built all of the above. Shield zeroed in `spawnValk` (checked in the preview: 1000 damage now takes 1,904 health, shield 0). Gate windows are 14 s (the Whisper's are 12 s on the same boss health and `g`), so each gate is easier than a shipped exotic boss; no DPS bot exists for exotic missions, so this is reasoned, not measured.
- Boss: Polarity, Surge, Meltdown in `js/anarchy-mission-rules.js` (pure, tested) and `js/anarchy-driver.js`. Pylons reordered into loop order so the Surge orb circles 1 to 4; the Foundry's tiles now sit under pylons 2 and 4 and light only in Meltdown. Overload (same colour) blasts, discharges and sends adds. Shield bubble, break flash and orb are in `js/anarchy-props.js`.
- Meltdown core bonus: `e.precBonus` (2x) applies to any precision hit on Valk-9 in that window (his head and reactor are both precision spots), one line in `dealDamage`.
- Anarchy: field 0.8x (was 0.5x), boss/major 1.25x (was 0.75x), impact 0.4x (was 0.25x); Jolt on every tick for bosses, majors (captain, heavy, major tier) and minibosses. Verified in the preview: the boss carried Jolt while immune. `isTough` is the one place that defines "tough".
- Valk-9: `valk9` in `js/bosses-cabal.js` (3.3 m unit, about 8.6 m on the field), baseline recorded in `tools/boss-baselines.json`. His reactor core sits on a frame over his head so it shows from the front (a back-mounted core would face away from every player).
- Scenery: halls, blast doors, booths, drop pods, spans' towers and dropships, a two-tier dais with a reactor scaffold, embers. All decor, merged; draw calls rose from 456 to 529 in the yard and 256 to 317 on the spans (preview `renderer.info`), triangles about 16k to 38k.
- Not checked: co-op (snapshot fields `hd` and the gate mirror are wired, untested); a full 20-minute run; the real DPS of a meta loadout against a gate; the Meltdown tiles hurting a player in the preview. The Update Log entry and release records are for the release session.
- Preview note: the preview browser caches ES modules, so reload the page after code changes.
