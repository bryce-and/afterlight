# U39 "Relics" (v6.4): boon rework, Gate B proposal

**Status: approved by Bryce (2026-12-04), including all allies and trade-off pacts; the current boon list is replaced.** H52 (rare orbs in half of all waves, at most two enemy grenades at once, landed-grenade icon, commit cc8e9bb) is folded into U39: no separate v6.3.2 release. The v6.4 Update Log entry must list those three changes.

## Objective
Every boon does something you can see or play around. Today there are 103 boons; most of the 57 commons are flat damage %, charge speed, defense or ammo bonuses.

## Borrowed from Risk of Rain 2
- Items have a trigger and a visible result (on hit, on kill, on being hit, standing still, moving, on a timer).
- Chance-on-hit procs that set each other off, limited by a per-hit "proc coefficient".
- Stacking suits the item: more damage, more targets, more radius, or a chance that approaches but never reaches 100%.
- Things that fight for you, trade-off items, and a few items that multiply other items.

## Roster: about 80 boons (34 common, 30 rare, 16 exotic), no two with the same trigger and result
**Common (examples of all 34)**
- On hit (chance): Sticky Charge (stuck bomb, delayed blast); Ricochet Shard (seeking dagger that bleeds); Tremor Round (small shockwave that staggers); Hunter's Mark (marked target takes more).
- On kill: Gas Leak (corpse ignites the area); Ember Wisp (delayed solar pillar); Light Mote (pick up for health); War Banner (every 25 kills plants a buff zone); Harvest (chance of a grenade charge).
- Defense: Evasive Weave (chance to ignore a hit, hyperbolic); Retort (being hit fires seekers); Plating (flat cut per hit); Last Breath (barrier when badly hurt, then recharges).
- Movement: Strider (extra jump); Slingshot (sprint-jump leaps forward); Rooted Grove (stand still for a healing circle); Tailwind (faster out of combat); Comet Landing (long fall slams the ground).
- Openers and rhythm: Firework Cache (opening an orb launches rockets); First Strike (first hit on an enemy always crits); Fresh Mag (first rounds after a reload explode); Overflow (full health healing becomes shield).
- Plain stats: **8 at most** (damage, precision, reload, health, shield, speed, charge rate, reserves).

**Rare (30):** keep the good ones (Arc Conductor, Crown Detonation, Cryo, Burning, Toxic, Static, Multishot, Blast Rounds, Beacon). Add: Seeker Pod (chance of a homing missile); Sentry Frame (a turret deploys each wave and inherits your on-kill boons); Ghost Swarm (drones orbit and shoot); Orbit Blades; Frost Nova on kill; Wake of Fire (burning sprint trail); Aftershock (ability casts fire sparks); Bandolier (ammo pickups refill abilities); Contagion (damage-over-time spreads on death); Giant's Fall (huge hits on healthy bosses).

**Exotic (16):** keep Phoenix Rite, Dying Star, Stormcaller's Crown, Reaper's Verdict, Hydra's Maw, Pantheon. Add: Fortune of the Nine (every chance roll gets a second try); Echo of Oryx (killed elites rise to fight for you); Singularity (kills sometimes pull enemies in); Meteor Rain; Mirror Guardian (your abilities cast twice, weaker); Glass Pact (double damage, half health); Gambler's Pact (half cooldowns, one ability charge locked out per wave).

## Scope
- New pure rules module `js/proc.js`: triggers, chance and stacking formulas, proc coefficients, chain depth.
- Missing hooks to add: chance-on-hit, taking damage, jump, landing, standing still, ability cast, super cast, ammo pickup, delayed effects, ground zones from kills.
- New entities: seekers, turret, drones, pickups, temporary ally.
- Rewrite the boon table and descriptions; rework offers, icons and the held-boons list as needed; update `/give` and tests.

## Proc rules
- Coefficient set per weapon so fast guns and slow guns proc about equally often per second.
- Procs may trigger other procs with a lower coefficient, at most 2 links deep. Damage-over-time never procs.
- Hard caps on live projectiles, zones and allies.

## Exclusions
Money, chests, printers, scrappers, active equipment items, corrupted variants, new orb drop rates, anything outside the Roguelike modes. No save changes (boons are run-only).

## Dependencies and risks
- **Performance:** proc chains in 100-enemy waves. Caps, pooling, and a before/after frame-time run in `perfbench`.
- **Balance:** removing flat damage changes run strength; tune against bot clear times.
- **Co-op:** turrets, drones and zones must look right for others without desync. Highest-risk area.
- **Size:** two build sessions: (1) proc system, hooks, commons; (2) rares, exotics, allies, UI. One release.

## Test plan
Unit tests for every boon's trigger and stacking, chain depth and caps. `playcheck horde_rogue 12` and `endless_rogue 12`, before and after, plus a run holding every boon. Preview check of new visuals and offer screen. `?localtest` two-tab check of allies and zones.

## Acceptance
- At most 8 plain-stat boons; no two boons share trigger and result.
- Every boon works in a test and its text matches its behavior.
- No console errors; wave 12 bot clear times within 20% of v6.3.2; no frame-time regression over 15% with a full inventory.

## Decisions
1. Replace the current list.
2. Include trade-off pact boons.
3. Include all allies: Sentry Frame turret, Ghost Swarm drones, Echo of Oryx risen elites.
4. Added during build: `/effect` boons last until the game is closed or reloaded (never in the Crucible). List it in the v6.4 Update Log.
