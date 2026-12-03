# U38: Roguelike boon balance (built 2026-12-03, not released)
Bryce asked for this and said to go with whatever design was needed, so it was built without a separate Gate B stop. Version and name are not chosen yet.

## Shipped on `update/38-boon-balance`
- Common orbs: 2 a round for waves 1-3, then 3 for good, whatever the enemy count or fireteam size (`ORB_BUDGET`). Beacon: +1, single use.
- Rare orbs (blue): 0.8% per kill (x2.5 for elites), at most 1 a round (`RARE_DROP`). Each orb is personal, as before.
- 16 rare boons: the elemental rounds, Blast, Ricochet, Arc Conductor, Crown Detonation, Multishot, Beacon, plus new Apex Predator, Vampire's Edge, Ammo Foundry, Chain Reaction. Burning 12% to 18%, Toxic 8% to 12%.
- 27 more common boons (57 common, 79 in all): weapon, range, airborne and magazine damage, ability and super damage, precision and melee kill rewards, reserve ammo, recharge, movement and mixed boons.
- 14 more rare boons (30 rare): trade-offs and mixes, plus new effects: weapon kills that explode (Volatile Rounds), precision hits that weaken (Shatterpoint), full reload on kill (Auto-Loader), melee shockwave, ability-kill cooldown refund.
- 10 more exotic boons (16 exotic, 103 in all), including instant kills below 12% health (Reaper's Verdict, never bosses or shielded enemies), a timed solar nova (Dying Star) and timed lightning (Stormcaller's Crown).
- Multishot is still capped at 4 stacks in total, so Multishot picks on top of two Hydra's Maws add nothing.
- Weapon swaps: bows come up far more (`BOW_SHARE` 0.2 draws from bows alone) and every pool holds a legendary bow. All four exotic bows are in the exotic draw.
- Weapon swaps also offer the Crucible and dungeon legendaries (one of each in every pool) and the mission and dungeon exotics (Blight Edge, Anarchy, Sovereign's Gaze). Run only; nothing is granted to the save.
- Stack caps: common 5 (`STACK_CAP`), rare 1-4, exotic 1-3. Boss orbs unchanged.
- A suicide unit's own blast no longer uses up an orb.

## Checks
- 545 of 545 unit tests. Play-check Roguelike Horde 12 waves: 36 orbs (main: 41), no errors. Endless 8 waves: no errors.
- Rare orb menu checked in the preview.

- After the added rares and exotics: 546 of 546 unit tests; all-boons Horde 4 waves ok; Horde 10 waves ok (30 orbs, no errors); exotic boss menu checked in the preview.

## Not checked
- The new rare and exotic effects are not measured one by one in play (nova, lightning, instant kill, explosions); the all-boons run only shows they run without errors. Their strength is untuned.
- After adding the common boons, 2 of 9 bot runs reported PROBLEM: one all-boons wave 1 time cap (a grunt left at 4 m, kit Subtle Calamity, Twin Gravity, Cataclysmic) and one 10-wave run with no time cap (sealed-room leak or unfair spawn; the line was not captured). Neither repeated; cause unknown.
- The new common boons have rule tests only; their in-game hooks (ability damage, kill rewards, reserve ammo) were exercised by the all-boons runs but not measured.
- Waves 13+ in a real run, co-op, a rare orb picked up in live play by hand.
- Enemy scaling is unchanged although late runs now hold far fewer boons. Tune `HORDE_SCALE.hpPerWave` if late waves drag.

## Left for the release session
Version and name, `js/releases.js`, roadmap, status, decisions, ARCHITECTURE boon notes, co-op check question, `release.sh`.
