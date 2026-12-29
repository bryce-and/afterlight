# U41 proposal: Controller support (Gate B)

**Objective.** Play all of Afterlight with a game controller in any browser that supports one (Xbox controller first, including Mac and iPad): combat, movement and menus. Today there is no gamepad code at all.

**Scope**
- `js/gamepad.js` (new): polls the browser Gamepad API each frame and writes the same `G.input` keys and mouse fields that keyboard and touch already use, so weapons, abilities, Sparrow and co-op need no changes. Enabled wherever the browser exposes a standard-mapping controller. Plug in or unplug any time.
- Default layout, following Destiny 2: left stick move, right stick look, LS click sprint, A jump, B menu back, X reload, hold X interact, Y swap weapon, LT aim, RT fire, RB melee, LB grenade, RS click charged melee, D-pad for class ability, Transcendence and Sparrow, LB+RB super, View character, Menu pause.
- Look: dead zones, response curve, separate horizontal and vertical sensitivity, invert Y, ADS scaling. Light PvE aim assist (slowdown over enemies, shared with the touch version). None in Crucible.
- Menus: D-pad or stick moves a highlight across buttons and tiles, A selects, B goes back, shoulders switch tabs, right stick scrolls. Item tooltips follow the highlight. Cutscenes skip with A or Menu.
- Prompts: "[E]" style hints become Xbox button names while the pad is the last input used, and switch back on keyboard, mouse or touch.
- iPad: on-screen touch controls hide while the pad is in use and return on touch. No pointer lock needed. Mac: no mouse capture needed to play with a pad.
- Settings: a Controller section (sensitivity, invert, aim assist, dead zone). Saved as new settings with defaults.
- Update Log, Roadmap, docs, README, title-screen card and artwork (v6.6).

**Exclusions.** Button rebinding, rumble, PlayStation button names, gyro, controller text entry (the co-op join code still uses a keyboard or the iPad keyboard), non-standard controller mappings, layout editor.

**Dependencies.** None. No new libraries.

**Risks**
- Menu navigation is the largest and most fragile part: many screens built from HTML strings, plus hover and right-click actions (inspect, lock) that need their own buttons.
- iPad Safari only reports a controller after a button press, and may not treat that press as permission to start audio. A first screen tap may be needed. Unverified.
- Browsers and operating systems can number buttons differently. Only the standard mapping is supported; Windows, Linux and Firefox will be untested.
- Additive save settings only; old saves load unchanged.

**Test plan.** `sh tools/run_tests.sh` with new unit tests for dead zone, curve and button mapping. `sh tools/playcheck.sh` on one mission. Preview browser: a simulated gamepad drives menus, a mission start and combat. A simulated pad does not prove real hardware, so Bryce checks a real Xbox controller on Mac and iPad before release.

**Acceptance.** With only a controller: get from the title screen into a mission, fight, use every ability, swap and reload, ride the Sparrow, open the character screen, equip an item, pause and quit. Keyboard, mouse and touch behave as before. All unit tests pass.

**Decided (2026-12-28).** Xbox controller. This is the only update this session, so it gets the title artwork. All browsers with controller support, not only Mac and iPad. The H57 Christmas event is shelved.
