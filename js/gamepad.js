// U41 "Controller": pure logic for gamepad play (no DOM, so tools/tests.js can exercise it).
// Standard mapping only (the Xbox layout). js/gamepad-controls.js does the polling and menus.

export const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

export const PAD_RANGE = { sens: [0.3, 3], deadzone: [0.05, 0.35] };
export const defaultPadSettings = () => ({ sensX: 1, sensY: 1, invertY: false, aimAssist: true, deadzone: 0.14 });
const num = (v, [lo, hi], d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
/** Cleans settings.pad from a save: unknown fields dropped, bad numbers fall back. */
export function sanitizePad(raw) {
  const d = defaultPadSettings();
  if (!raw || typeof raw !== 'object') return d;
  return {
    sensX: num(raw.sensX, PAD_RANGE.sens, d.sensX), sensY: num(raw.sensY, PAD_RANGE.sens, d.sensY),
    invertY: raw.invertY === true, aimAssist: raw.aimAssist !== false, deadzone: num(raw.deadzone, PAD_RANGE.deadzone, d.deadzone),
  };
}

/** Radial dead zone, rescaled so movement starts at 0 just outside it. Returns { x, y, m }. */
export function stick(x, y, dead = 0.14) {
  const m = Math.hypot(x, y);
  if (!(m > dead)) return { x: 0, y: 0, m: 0 };
  const k = Math.min(1, (m - dead) / (1 - dead));
  return { x: (x / m) * k, y: (y / m) * k, m: k };
}

/** Full-deflection turn speed in radians per second at sensitivity 1. */
export const TURN = { x: 3.4, y: 2.2, curve: 1.8 };
/** Turn angles (radians) for one frame of right-stick input. The curve keeps small movements precise. */
export function lookRate(v, cfg, dt, slow = 1) {
  if (!v.m) return { yaw: 0, pitch: 0 };
  const k = Math.pow(v.m, TURN.curve) / v.m * dt * slow;
  return { yaw: v.x * k * TURN.x * cfg.sensX, pitch: v.y * k * TURN.y * cfg.sensY * (cfg.invertY ? -1 : 1) };
}

/** Grenade (LB) and melee (RB) wait this long for the other one, because both together are the Super. */
export const COMBO_MS = 90;
/**
 * The LB / RB / Super chord. Call once a frame with the two buttons; returns the action that fires now:
 * 'grenade', 'melee', 'super' or null. `st` is kept between calls (start with {}).
 */
export function chord(st, lb, rb, now) {
  const lbDown = lb && !st.lb, rbDown = rb && !st.rb;
  st.lb = lb; st.rb = rb;
  if (lbDown && !st.wait) st.wait = { which: 'grenade', t: now };
  else if (rbDown && !st.wait) st.wait = { which: 'melee', t: now };
  const w = st.wait;
  if (!w) return null;
  const partner = w.which === 'grenade' ? rb : lb;
  if (partner) { st.wait = null; return 'super'; }
  const released = w.which === 'grenade' ? !lb : !rb;
  if (released || now - w.t >= COMBO_MS) { st.wait = null; return w.which; }
  return null;
}

/** Button names shown in prompts while a controller is in use. */
export const PAD_LABELS = {
  jump: 'A', sprint: 'LS', fire: 'RT', ads: 'LT', reload: 'X', nextWeapon: 'Y', grenade: 'LB', melee: 'RB', charged: 'RS',
  super: 'LB+RB', interact: 'X', classAbility: 'D-pad ↓', transcend: 'D-pad →', ghost: 'D-pad ↑', orbit: 'D-pad ←', character: 'View',
};

/** The controls list for the pause menu. */
export const PAD_CONTROLS = [
  ['Left stick', 'Move'], ['Right stick', 'Look'], ['LS', 'Sprint'], ['A', 'Jump / class jump'], ['RT', 'Fire'], ['LT', 'Aim down sights'],
  ['X', 'Reload / interact (hold)'], ['Y', 'Switch weapon'], ['LB', 'Grenade'], ['RB', 'Melee'], ['RS', 'Charged melee ability'],
  ['LB+RB', 'Super'], ['D-pad ↓', 'Class ability'], ['D-pad →', 'Transcendence'], ['D-pad ↑', 'Ghost (then hold X: vehicle)'],
  ['D-pad ←', 'Go to Orbit (Ghost out, hold)'], ['View', 'Character'], ['Menu', 'Pause'],
];

/** Index of the best rect to move to from `from` in direction (dx, dy), or -1. Rects are { x, y } centres. */
export function nextFocus(from, rects, dx, dy) {
  let best = -1, score = Infinity;
  for (let i = 0; i < rects.length; i++) {
    const ox = rects[i].x - from.x, oy = rects[i].y - from.y;
    const along = ox * dx + oy * dy, across = Math.abs(ox * dy - oy * dx);
    if (along <= 2) continue;
    const s = along + across * 2.5;
    if (s < score) { score = s; best = i; }
  }
  return best;
}
