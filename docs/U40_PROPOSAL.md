# U40 (v6.5) "Ascendant": Gate B proposal

Status: approved and shipped as v6.5 (2026-12-05). Branch: `update/40-ascendant`. Major update: new title card, version and artwork; Update Log and Roadmap entries.

## Objective
Deeper, clearer boon runs (more boons, exact numbers) and fairer wave modes (balanced factions, better arenas), plus loot cleanup.

## Scope

### A. Boons
1. **Numbers on every card**, generated from `js/proc.js` / `js/boons.js` constants. Stats read `+20% Grenade Recharge (140%)`: your total from boons after taking the card, base 100%. Trigger boons show chance, damage, radius and cooldown at the stack you would have. Totals use real math (pacts multiply, dodge diminishes); boons only; conditional bonuses listed separately. "Boon totals" panel on the pick screen and pause menu.
2. **Orbit Blades:** 14% max health every 0.5 s (was 7% / 0.6 s); each extra stack adds a blade and +50% damage; boss hit 0.8 / 1.2 / 1.6% (was 0.7%); hits everything within 3.7 m.
3. **24 new boons (80 to 104)**, after Risk of Rain 2's tiers (commons stack linearly, rares chain, exotics change the run, pacts cost something):
   - Common: Close Quarters (+12% damage within 10 m), Long Watch (+12% beyond 25 m), Trigger Discipline (+8% rate of fire), Fleetfoot (+8% move speed), Executioner (+15% below 30% health), Regrowth (0.8% health/s), Thick Hide (6% less damage, diminishing), Second Wind (kills restore 5% shield), Jagged Sights (precision: 15% bleed, 80% of hit), Recycler (8% to return the bullet)
   - Rare: Siphon Scope (precision heals 1.5%, 0.5 s gap), Predator's Focus (precision kills +8% fire rate and reload 5 s, x3), Kinetic Band (every 8 s, 300% blast in 4 m), Death Sentence (+25% vs 2+ statuses), Killing Spree (3 kills in 2 s: +25% damage and speed 6 s), Vanishing Act (below 30%: invisible 4 s, 30 s recharge), Spite Turret (when hit, 8 s mini turret, 20 s recharge), Arc Mines (kills: 15% mine, 20% max health, 4 m)
   - Exotic: Cataclysm Rounds (hits explode, 30% in 3 m), Knife Storm (kills throw 3 homing blades, 8% max health), Warmind's Arsenal (allies deal double), Frozen Moment (every 20 s freeze within 12 m for 3 s, bosses slowed), Worm Pact (+60% damage, kills heal 6%; 4 s without a kill drains 3%/s, never fatal), Ritual Pact (ability damage doubled, weapons -35%)
4. **Echo of Oryx shade look**, from Bryce's two reference images (not committed): wide jagged crown, three pale green eyes, broad shoulders, torn navy robe, two wispy wings, clawed arms, ribbed chest plate, glowing white-teal cracks; about 2.6 m, hovering, dark motes. Stats unchanged.

### B. Loot
5. **Exotic bows:** remove `BOW_SHARE`. Exotic weapon cards that are bows: 27.1% to 8.9%.
6. **Roguelike:** no kill engrams in either mode. Caches, end and Endless exotics, boon orbs, ammo and XP stay.
7. **Legendary** button in the Auto-dismantle row. Off by default; exotics never filtered.

### C. Wave modes
8. **Faction balance.** Audit (solo, non-boss, units at wave 9 / 21, max starting Light): Fallen, Hive, Cabal 19 / 33; Vex 39 / 44; Taken 32 / 35; Scorn 37 / 44. At low Light: Vex 14 / 17, Taken 16 / 20, Scorn 12.5 / 15.5. Cause: those three rosters grow with Light. Measured from real `composeWave` plus a copy of `activityWave`; damage not measured. Fix: same unit budget as base waves at each wave number, heavies and elites capped to match, boss adds included. Target: units within 15%, base HP within 20%.
9. **Dreaming City names** (reproduced: Hive spawn as "Taken Acolyte"): every activity wave there becomes truly Taken, as in the campaign.
10. **Arenas:** drop The Mindbender's Cavern and The Throne Hangar from Horde and Roguelike (campaign keeps them). Add two open-air arenas, at least 70 x 70 m with 3+ approaches: Thieves' Landing square (Scorn) and a Martian ice basin (Cabal).

## Exclusions
No new rarity tier, orb count changes, other boon rebalance, extra ability charges, enemy damage or health retune, campaign or patrol changes. Save: one new `settings.autoDismantle.legendary` key only.

## Dependencies and risks
Rate of fire, move speed and invisibility need new player hooks. 24 more boons dilute offers. Roster trimming reduces variety at high Light. Two new arenas are the largest piece. Co-op needs matching versions (seeded arena order). The legendary filter also dismantles good rolls and cache items.

## Build order
1 Boon numbers and totals. 2 Blades, new boons. 3 Loot items 5-7. 4 Wave budget and names. 5 Arenas. 6 Shade model and title artwork.

## Test plan
`sh tools/run_tests.sh` (counts 44 / 38 / 22, totals math, every card has numbers, wave budget, filter, no `hollow` on Dreaming City, removed arenas never picked); `sh tools/playcheck.sh boons` for all 104; Horde and Roguelike bot runs per faction and on both new arenas; preview checks of cards, totals panel, shade, arenas, title screen, phone width.

## Acceptance
104 boons trigger and show matching numbers; blades at least 2x v6.4 damage in the bot test; factions within the budget targets; zero Roguelike kill engrams; new arenas with no stuck enemies; no console errors.
