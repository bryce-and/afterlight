# U38: Roguelike boon balance (built 2026-12-03, not released)
Bryce asked for this and said to go with whatever design was needed, so it was built without a separate Gate B stop. Version and name are not chosen yet.

## Shipped on `update/38-boon-balance`
- Common orbs: 2 a round for waves 1-3, then 3 for good, whatever the enemy count or fireteam size (`ORB_BUDGET`). Beacon: +1, single use.
- Rare orbs (blue): 0.8% per kill (x2.5 for elites), at most 1 a round (`RARE_DROP`). Each orb is personal, as before.
- 16 rare boons: the elemental rounds, Blast, Ricochet, Arc Conductor, Crown Detonation, Multishot, Beacon, plus new Apex Predator, Vampire's Edge, Ammo Foundry, Chain Reaction. Burning 12% to 18%, Toxic 8% to 12%.
- 27 more common boons (57 common, 79 in all): weapon, range, airborne and magazine damage, ability and super damage, precision and melee kill rewards, reserve ammo, recharge, movement and mixed boons.
- Stack caps: common 5 (`STACK_CAP`), rare 1-4, exotic 3 (unchanged). Boss orbs unchanged.
- A suicide unit's own blast no longer uses up an orb.

## Checks
- 545 of 545 unit tests. Play-check Roguelike Horde 12 waves: 36 orbs (main: 41), no errors. Endless 8 waves: no errors.
- Rare orb menu checked in the preview.

## Not checked
- After adding the common boons, 2 of 9 bot runs reported PROBLEM: one all-boons wave 1 time cap (a grunt left at 4 m, kit Subtle Calamity, Twin Gravity, Cataclysmic) and one 10-wave run with no time cap (sealed-room leak or unfair spawn; the line was not captured). Neither repeated; cause unknown.
- The new common boons have rule tests only; their in-game hooks (ability damage, kill rewards, reserve ammo) were exercised by the all-boons runs but not measured.
- Waves 13+ in a real run, co-op, a rare orb picked up in live play by hand.
- Enemy scaling is unchanged although late runs now hold far fewer boons. Tune `HORDE_SCALE.hpPerWave` if late waves drag.

## Left for the release session
Version and name, `js/releases.js`, roadmap, status, decisions, ARCHITECTURE boon notes, co-op check question, `release.sh`.
