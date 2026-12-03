# U35 mod map: what the code has vs. what the artifacts need

Checked 2026-11-28 against `js/data.js` (ARCHETYPES), `js/status.js`, `js/subclass.js`, `js/player.js`.

## Weapon types
| Mod needs | In code | Result |
|---|---|---|
| Hand Cannon, SMG, Auto Rifle, Scout, Sniper, Fusion, Rocket, Grenade Launcher, Sidearm, Machine Gun | `hand`, `smg`, `auto`, `scout`, `sniper`, `fusion`, `rocket`, `glauncher`, `sidearm`, `mg` | Real. |
| Bow | `bow`, plus Leviathan's Breath's `leviathan` family (U37) | Real since U37. `e_ld_scout`, `e_arrow`, `e_ld2_scout` (Eye), `s_tg_scout` (Staff) and `c_tg_side` (Censer) target bows again; ids unchanged so saved picks carry over. Bows are also on the `s_origin`, `s_origin2`, `s_semi`, `s_ranger` and `c_rays` lists. `c_tg_scout` stays Scout Rifle Targeting. |

## Statuses and systems
| Needs | In code | Result |
|---|---|---|
| Radiant, Volatile, Suspend, Unravel, Jolt, Scorch, Freeze, Weaken, Sever, Slow | all in `js/status.js` / `js/combat.js` / `js/subclass.js` | Real. (Volatile is a weapon perk and status; the artifact mods use the Void-weapon "volatile" burst, not the perk.) |
| Threadlings | `js/combat.js`, `js/subclass.js` | Real. |
| Orbs of Power / elemental pickups | `js/armor.js` ORB, `js/abilities.js` | Real. |
| Concussed | none | **New:** a flinch variant added in `js/combat.js` (see proposal). |
| Origin traits | none | **Stand-in:** Origin Specialization becomes a weapon-type damage mod, as the proposal allows. |
| Glimmer-farming column 1 (D2) | none | Already replaced by loaders/reserves in the proposal. |
| Champions | none, by rule | Already replaced by break-shield / weaken / stagger perks. |

## Open stand-in list (everything marked ✱ in the proposal)
Origin Specialization I and II, Concussive Hand Cannon and Concussive Melee (use the new Concussed), Disrupting Rounds/Arrowheads/Grenades (use Weaken), Diviner's Discount (cheaper orb mods become faster orb generation: mods cost no energy here).
