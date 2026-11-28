# U35 mod map: what the code has vs. what the artifacts need

Checked 2026-11-28 against `js/data.js` (ARCHETYPES), `js/status.js`, `js/subclass.js`, `js/player.js`.

## Weapon types
| Mod needs | In code | Result |
|---|---|---|
| Hand Cannon, SMG, Auto Rifle, Scout, Sniper, Fusion, Rocket, Grenade Launcher, Sidearm, Machine Gun | `hand`, `smg`, `auto`, `scout`, `sniper`, `fusion`, `rocket`, `glauncher`, `sidearm`, `mg` | Real. |
| **Bow** | **No `bow` archetype exists.** | **Stand-in:** every "Bow" mod applies to Scout Rifles and Pulse Rifles' precision-style kin: Scout Rifle for Gate Lord's Eye and Acolyte's Staff, Sidearm for Queensfoil. Mod names keep "Arrowheads" only where the effect is a status on hit; the text says Scout Rifle. A real Bow is its own update. |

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
Bow mods (all three artifacts), Origin Specialization I and II, Concussive Hand Cannon and Concussive Melee (use the new Concussed), Disrupting Rounds/Arrowheads/Grenades (use Weaken), Diviner's Discount (cheaper orb mods become faster orb generation: mods cost no energy here).
