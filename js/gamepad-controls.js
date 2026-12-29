// U41 "Controller": polls the Gamepad API once a frame. In play it writes the same canonical inputs the keyboard and
// touch controls do (G.input.*), so gameplay code is untouched. In menus it moves a highlight over whatever is clickable.
import { G } from './state.js';
import { writeSave } from './save.js';
import { initAudio } from './audio.js';
import { skipCutscene } from './cutscene.js';
import { setPromptLabels } from './keybinds.js';
import { crosshairOnEnemy } from './touch-controls.js';
import { AIM_ASSIST_SLOW } from './mobile.js';
import { BTN, PAD_LABELS, PAD_RANGE, sanitizePad, stick, lookRate, chord, nextFocus } from './gamepad.js';

const inp = G.input;
let cb = { pause: () => {}, character: () => {}, resume: () => {} };
let active = false;              // the pad is the last input used
let prev = [];                   // button states last frame
let focus = null;                // the highlighted menu element
const combo = {};
const keys = {};                 // canonical keys this pad is holding
let sprint = false, xAt = 0, navAt = 0, scrollBox = null, fDown = false, wasMenu = true, lookFor = 0;

/** True while the controller is the input in use. */
export const padActive = () => active;

function setActive(on) {
  if (on === active) return;
  active = on;
  document.documentElement.classList.toggle('pad', on);
  setPromptLabels(on ? PAD_LABELS : null);
  hudKeys(on);
  if (!on) legend('');
  if (!on) { release(); setFocus(null); }
}

// the key letters printed on the HUD ability tiles and super bar
const HUD_KEYS = { '.ab[data-ab="grenade"] kbd': 'grenade', '.ab[data-ab="melee"] kbd': 'charged', '.ab[data-ab="class"] kbd': 'classAbility', '#super .super-top kbd': 'super', '#prism-key': 'transcend' };
function hudKeys(on) {
  for (const [sel, id] of Object.entries(HUD_KEYS)) {
    const e = document.querySelector(sel);
    if (!e) continue;
    if (on) { e.dataset.kb ??= e.textContent; e.textContent = PAD_LABELS[id]; } else if (e.dataset.kb != null) { e.textContent = e.dataset.kb; delete e.dataset.kb; }
  }
}
// the button guide along the bottom of menus
function legend(text) {
  let e = document.getElementById('pad-legend');
  if (!e) { if (!text) return; e = document.createElement('div'); e.id = 'pad-legend'; document.body.appendChild(e); }
  if (e.textContent !== text) e.textContent = text;
  e.classList.toggle('hidden', !text);
}

const cfg = () => {
  const s = G.save?.settings;
  if (!s) return sanitizePad(null);
  if (!s.pad) s.pad = sanitizePad(null);
  return s.pad;
};

// ---------------- canonical input drive ----------------
// Only changes are written, so a key held on the keyboard is never cleared by an idle pad.
function key(code, down) {
  if (!!keys[code] === down) return;
  keys[code] = down;
  if (down) inp.pressed[code] = true;
  inp.keys[code] = down;
}
const tap = (code) => { inp.pressed[code] = true; };
function mouse(side, down) {
  const k = 'mouse:' + side;
  if (!!keys[k] === down) return;
  keys[k] = down;
  inp.mouse[side] = down;
  if (down) inp.mouse[side + 'Pressed'] = true;
}
function release() {
  for (const k of Object.keys(keys)) {
    if (!keys[k]) continue;
    if (k.startsWith('mouse:')) mouse(k.slice(6), false); else key(k, false);
  }
  sprint = false; xAt = 0; combo.wait = null;
  if (fDown) { sendKey('keyup', 'KeyF'); fDown = false; }
}

// ---------------- gameplay ----------------
const promptUp = () => { const e = document.getElementById('prompt'); return !!e && !e.classList.contains('hidden'); };

function play(pad, held, down, dt, now) {
  const c = cfg();
  const move = stick(pad.axes[0] || 0, pad.axes[1] || 0, c.deadzone);
  key('KeyW', move.y < -0.3); key('KeyS', move.y > 0.3); key('KeyA', move.x < -0.3); key('KeyD', move.x > 0.3);
  if (down[BTN.LS]) sprint = !sprint;
  if (move.y > -0.3) sprint = false;
  key('ShiftLeft', sprint);

  const look = stick(pad.axes[2] || 0, pad.axes[3] || 0, c.deadzone);
  if (look.m) {
    const slow = c.aimAssist && !G.mission?.pvp && crosshairOnEnemy() ? AIM_ASSIST_SLOW : 1;
    const a = lookRate(look, c, dt, slow);
    const unit = G.player?.sens || 0.0022; // the player turns mouse counts into radians with this
    inp.mouse.dx += a.yaw / unit;
    inp.mouse.dy += a.pitch / unit;
  }

  key('Space', held[BTN.A]);
  mouse('left', held[BTN.RT]);
  mouse('right', held[BTN.LT]);

  // X: reload on press. With something to interact with it also interacts at once; otherwise hold it (vehicle).
  if (down[BTN.X]) { tap('KeyR'); xAt = now; }
  if (held[BTN.X]) { if (xAt && (promptUp() || now - xAt > 300)) key('KeyE', true); } else { key('KeyE', false); xAt = 0; }

  if (down[BTN.Y]) inp.mouse.wheel += 1;
  const act = chord(combo, held[BTN.LB], held[BTN.RB], now);
  if (act) tap(act === 'grenade' ? 'KeyQ' : act === 'melee' ? 'KeyB' : 'KeyF');
  if (down[BTN.RS]) tap('KeyV');
  if (down[BTN.DOWN]) tap('KeyC');
  if (down[BTN.RIGHT]) tap('KeyZ');
  if (down[BTN.UP]) tap('Tab');
  key('KeyO', held[BTN.LEFT]);

  if (down[BTN.MENU]) cb.pause();
  else if (down[BTN.VIEW]) cb.character();
}

// ---------------- menus ----------------
function sendKey(type, code, extra = {}) {
  const k = code === 'KeyF' ? 'f' : code;
  document.body.dispatchEvent(new KeyboardEvent(type, { code, key: k, bubbles: true, cancelable: true, ...extra }));
}
const shown = (e) => {
  const r = e.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return false;
  return e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : getComputedStyle(e).visibility !== 'hidden';
};
const scroller = (e) => {
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(s.overflowY)) return p;
  }
  return null;
};
const onTop = (e) => {
  const r = e.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!hit && (e === hit || e.contains(hit));
};
/** Everything clickable that the player can reach: buttons, inputs, and anything with a pointer cursor, not under an overlay. */
export function focusables() {
  const out = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('#touch, .t-install, #pad-legend')) continue;
    const control = /^(BUTTON|INPUT|SELECT|TEXTAREA|A|SUMMARY)$/.test(e.tagName) || e.hasAttribute('data-id');
    if (!control) {
      if (getComputedStyle(e).cursor !== 'pointer') continue;
      if (e.parentElement && getComputedStyle(e.parentElement).cursor === 'pointer') continue; // the outer element is the target
    }
    if (e.disabled || !shown(e)) continue;
    if (e.tagName !== 'INPUT' && e.closest('button') && e.closest('button') !== e) continue;
    if (onTop(e)) { out.push(e); continue; }
    const box = scroller(e); // scrolled out of view inside a list that is itself on top: still reachable
    if (!box) continue;
    const r = e.getBoundingClientRect(), b = box.getBoundingClientRect();
    const cy = r.top + r.height / 2;
    if ((cy < b.top || cy > b.bottom || cy < 0 || cy > innerHeight)) {
      const hit = document.elementFromPoint(b.left + b.width / 2, Math.min(innerHeight - 2, Math.max(1, b.top + b.height / 2)));
      if (hit && box.contains(hit)) out.push(e);
    }
  }
  return out;
}
const centre = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const hover = (e, type) => e.dispatchEvent(new MouseEvent(type, { bubbles: true, ...(() => { const c = centre(e); return { clientX: c.x, clientY: c.y }; })() }));

function setFocus(e) {
  if (focus && focus !== e) focus.classList.remove('pad-focus');
  focus = e;
  if (!e) return;
  e.classList.add('pad-focus');
  e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  scrollBox = scroller(e) || scrollBox;
  hover(e, 'mouseover'); // item tooltips follow the highlight
}

// a new screen starts on its main button, else the first thing that is not the header or tab bar
const firstPick = (list) => list.find((e) => e.classList.contains('primary')) || list.find((e) => !e.matches('.tab, .brand')) || list[0] || null;

function step(dx, dy) {
  const list = focusables();
  if (!list.length) return setFocus(null);
  if (!focus || !list.includes(focus)) return setFocus(firstPick(list));
  if (focus.type === 'range' && dx) {
    focus.value = +focus.value + dx * (+focus.step || 1);
    focus.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (focus.tagName === 'SELECT' && dx) {
    focus.selectedIndex = Math.min(focus.options.length - 1, Math.max(0, focus.selectedIndex + dx));
    focus.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  const others = list.filter((e) => e !== focus);
  const i = nextFocus(centre(focus), others.map(centre), dx, dy);
  if (i >= 0) setFocus(others[i]);
}

const ensure = () => { if (!focus?.isConnected || !shown(focus)) { setFocus(firstPick(focusables())); return false; } return true; };

function mouseAt(type, button, extra = {}) {
  const c = centre(focus);
  focus.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button, clientX: c.x, clientY: c.y, ...extra }));
}

function back() {
  const b = focusables().find((e) => e.tagName === 'BUTTON' && /^\s*(‹|←)?\s*(back|close|done|cancel|not now)\b/i.test(e.textContent));
  if (b) b.click();
  else { sendKey('keydown', 'Escape', { key: 'Escape' }); sendKey('keyup', 'Escape', { key: 'Escape' }); }
  setFocus(null);
}

function switchTab(dir) {
  const tabs = focusables().filter((e) => e.matches('.tab, [role="tab"], .tabs > *, [class*="tab-btn"]'));
  if (tabs.length < 2) return;
  const i = tabs.findIndex((t) => t.classList.contains('on') || t.classList.contains('active'));
  tabs[(Math.max(0, i) + dir + tabs.length) % tabs.length].click();
  setFocus(null);
}

function menu(pad, held, down, now) {
  // keep something highlighted as screens change (looked for a few times a second only while nothing is)
  if ((!focus?.isConnected || !shown(focus)) && now >= lookFor) { lookFor = now + 300; setFocus(firstPick(focusables())); }
  // directions: D-pad or left stick, repeating while held
  const s = stick(pad.axes[0] || 0, pad.axes[1] || 0, 0.5);
  let dx = held[BTN.LEFT] ? -1 : held[BTN.RIGHT] ? 1 : 0, dy = held[BTN.UP] ? -1 : held[BTN.DOWN] ? 1 : 0;
  if (!dx && !dy && s.m) { if (Math.abs(s.x) > Math.abs(s.y)) dx = Math.sign(s.x); else dy = Math.sign(s.y); }
  if (!dx && !dy) navAt = 0;
  else if (now >= navAt) { navAt = now + (navAt ? 120 : 350); step(dx, dy); }

  const scroll = stick(0, pad.axes[3] || 0, 0.2);
  if (scroll.m) {
    const box = scrollBox?.isConnected && shown(scrollBox) ? scrollBox : focusables().map(scroller).find(Boolean);
    if (box) box.scrollTop += scroll.y * 18;
  }

  legend('A Select  ·  B Back  ·  LB RB Tabs' + (focus?.matches?.('.tile[data-id]') ? '  ·  X Inspect  ·  Y Lock  ·  Hold RT Dismantle  ·  LT+A Infuse' : ''));

  if (down[BTN.A] && ensure()) {
    if (focus.matches('input[type="text"], input:not([type]), textarea')) focus.focus();
    else if (held[BTN.LT]) mouseAt('click', 0, { shiftKey: true }); // infuse
    else focus.click();
  }
  if (down[BTN.B]) back();
  if (down[BTN.X] && ensure()) mouseAt('contextmenu', 2); // inspect
  if (down[BTN.Y] && ensure()) mouseAt('auxclick', 1); // lock
  const rt = !!held[BTN.RT];
  if (rt !== fDown) { // hold RT: dismantle the highlighted item (LT+RT marks it), same as F
    fDown = rt;
    sendKey(rt ? 'keydown' : 'keyup', 'KeyF', { shiftKey: rt && !!held[BTN.LT] });
  }
  if (down[BTN.LB]) switchTab(-1);
  if (down[BTN.RB]) switchTab(1);
  if (down[BTN.MENU] && (G.state === 'paused' || G.mpMenu)) cb.resume();
  else if (down[BTN.VIEW] && G.invOpen) cb.character();
}

// ---------------- the frame ----------------
const inPlay = () => G.state === 'playing' && !G.invOpen && !G.mpMenu && !G.boonMenu && !G.bindCapture;

function findPad() {
  let pads;
  try { pads = navigator.getGamepads?.(); } catch { return null; }
  if (!pads) return null;
  for (const p of pads) if (p && p.connected !== false && p.mapping === 'standard') return p;
  return null;
}

/** Called once a frame by main.js, before the game update reads the inputs. */
export function pollPad(dt) {
  const pad = findPad();
  if (!pad) { if (active) setActive(false); prev = []; return; }
  const held = pad.buttons.map((b) => b.pressed || b.value > 0.35);
  const down = held.map((h, i) => h && !prev[i]);
  prev = held;
  if (!active) {
    if (!down.some(Boolean) && !pad.axes.some((a) => Math.abs(a) > 0.5)) return;
    setActive(true);
    initAudio();
  } else if (down.some(Boolean)) initAudio();

  const now = performance.now();
  if (G.state === 'cutscene') { release(); setFocus(null); legend(''); if (down[BTN.A] || down[BTN.MENU]) skipCutscene(); return; }
  const isMenu = !inPlay();
  if (isMenu !== wasMenu) {
    // switching between play and menus lets go of everything, and a button still held must not act on the other side
    release(); setFocus(null); legend(''); wasMenu = isMenu;
    return;
  }
  if (isMenu) menu(pad, held, down, now); else play(pad, held, down, dt, now);
}

/** `callbacks`: { pause(), character(), resume() }. */
export function initPad(callbacks) {
  cb = { ...cb, ...callbacks };
  const other = (e) => { if (e.isTrusted) setActive(false); };
  for (const t of ['keydown', 'mousedown', 'touchstart']) addEventListener(t, other, { capture: true, passive: true });
  addEventListener('mousemove', (e) => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) setActive(false); }, { passive: true });
  addEventListener('blur', release);
}

// ---------------- settings (pause menu) ----------------
export function padSettingsHtml() {
  const c = cfg();
  const range = (id, label, v, [lo, hi], st) => `<label>${label} <span id="v-${id}">${v.toFixed(2)}</span><input type="range" id="s-${id}" min="${lo}" max="${hi}" step="${st}" value="${v}"></label>`;
  return `<details class="pad-settings"${active ? ' open' : ''}><summary>Controller</summary><div class="settings">
    ${range('padx', 'Look sensitivity, horizontal', c.sensX, PAD_RANGE.sens, 0.1)}
    ${range('pady', 'Look sensitivity, vertical', c.sensY, PAD_RANGE.sens, 0.1)}
    ${range('paddz', 'Stick dead zone', c.deadzone, PAD_RANGE.deadzone, 0.01)}
    <label class="toggle-row">Invert vertical look<input type="checkbox" id="s-padinv" ${c.invertY ? 'checked' : ''}></label>
    <label class="toggle-row">Aim assist <span class="hint">Slows the look over an enemy. Off in Crucible</span><input type="checkbox" id="s-padaim" ${c.aimAssist ? 'checked' : ''}></label>
  </div></details>`;
}
export function bindPadSettings(root) {
  const c = cfg();
  const range = (id, k) => root.querySelector('#s-' + id)?.addEventListener('input', (e) => { c[k] = +e.target.value; root.querySelector('#v-' + id).textContent = c[k].toFixed(2); writeSave(G.save); });
  const check = (id, k) => root.querySelector('#s-' + id)?.addEventListener('change', (e) => { c[k] = e.target.checked; writeSave(G.save); });
  range('padx', 'sensX'); range('pady', 'sensY'); range('paddz', 'deadzone');
  check('padinv', 'invertY'); check('padaim', 'aimAssist');
}
