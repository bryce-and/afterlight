// U35: the Character screen's Artifact and Loadouts views, plus the Gear / Artifact / Loadouts strip. DOM only; the rules live in artifact.js and loadouts.js.
import { G } from './state.js';
import * as THREE from 'three';
import { ELEMENTS, WEAPON_SLOTS } from './data.js';
import { buildArtifactModel } from './artifact-models.js';
import { disposeObject } from './gpu-free.js';
import { elementIcon } from './icons.js';
import { esc } from './util.js';
import { sfx } from './audio.js';
import { writeSave, getItem } from './save.js';
import { superDef } from './subclass.js';
import { ARTIFACTS, ARTIFACT_IDS, GATES, MAX_PICKS, COL5_MAX, picksOf, pickError, unpickError, togglePick, setActive, resetPicks, openColumns } from './artifact.js';
import { MAX_LOADOUTS, NAME_MAX, saveLoadout, renameLoadout, deleteLoadout, recallLoadout, loadoutElement } from './loadouts.js';

const VIEWS = [['gear', 'Gear'], ['artifact', 'Artifact'], ['loadouts', 'Loadouts']];
let selArt = null; // the artifact whose grid is on screen (the active one by default)
let selMod = null; // the mod whose text is showing
let loNotes = null; // the notes from the last recall: { name, notes }
let loArmed = null; // a loadout slot waiting for its delete confirm

/** True in a mission that is not the Tower: artifacts and subclass swaps wait for Orbit or the Tower. */
const inMission = () => !!(G.invOpen && G.mission && !G.mission.tower);
const inPvp = () => !!G.mission?.pvp;

export function viewStrip(view) {
  return `<nav class="cs-views" aria-label="Character views">${VIEWS.map(([id, nm]) => `<button class="cs-view${view === id ? ' on' : ''}" data-view="${id}">${nm}</button>`).join('')}</nav>`;
}
export function wireStrip(main, setView) {
  main.querySelectorAll('.cs-view').forEach((b) => b.addEventListener('click', () => { if (b.dataset.view === 'gear' && main.querySelector('.cs-view.on')?.dataset.view === 'gear') return; sfx.ui(); if (b.dataset.view !== 'artifact') stopPreview(); setView(b.dataset.view); }));
}

// ---------- Artifact ----------
const KIND_GLYPH = { loader: '↻', reserve: '▤', target: '◎', dmg: '✦', hit: '✹', kill: '☠', gren: '●', melee: '✊', orbpick: '◉', blast: '✸', foe: '⚔', resist: '⬢' };
const modGlyph = (m) => KIND_GLYPH[m.fx[0].k] || '✦';

// One small WebGL preview, reused: the model turns slowly; it frees itself when its canvas leaves the page.
let pv = null;
function mountPreview(host, aid) {
  if (!pv) {
    const rr = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    rr.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x303040, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(2, 3, 4); scene.add(key);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 30); cam.position.set(0, 0.1, 5.2);
    pv = { rr, scene, cam, spin: new THREE.Group(), model: null, id: null, raf: 0, t0: performance.now() };
    scene.add(pv.spin);
    const frame = (now) => {
      if (!pv.rr.domElement.isConnected) { stopPreview(); return; }
      const t = (now - pv.t0) / 1000;
      pv.spin.rotation.y = t * 0.6;
      pv.model?.userData.tick?.(t);
      const h = pv.rr.domElement.parentElement;
      if (h && (pv.w !== h.clientWidth || pv.h !== h.clientHeight)) { pv.w = h.clientWidth; pv.h = h.clientHeight; pv.rr.setSize(pv.w, pv.h); pv.cam.aspect = pv.w / Math.max(1, pv.h); pv.cam.updateProjectionMatrix(); }
      pv.rr.render(pv.scene, pv.cam);
      pv.raf = requestAnimationFrame(frame);
    };
    pv.raf = requestAnimationFrame(frame);
  }
  if (pv.id !== aid) {
    if (pv.model) { pv.spin.remove(pv.model); disposeObject(pv.model); }
    pv.model = buildArtifactModel(aid); pv.id = aid; pv.spin.add(pv.model);
  }
  host.appendChild(pv.rr.domElement);
  pv.w = 0; // resize on the next frame
}
export function stopPreview() {
  if (!pv) return;
  cancelAnimationFrame(pv.raf);
  if (pv.model) disposeObject(pv.model);
  pv.rr.dispose(); pv.rr.domElement.remove();
  pv = null;
}

export function renderArtifactView(main, rerender) {
  const s = G.save, st = s.artifacts;
  const lock = inPvp() ? 'PvP: off' : inMission() ? 'Orbit or Tower only' : '';
  const aid = selArt && ARTIFACTS[selArt] ? selArt : st.active || ARTIFACT_IDS[0];
  selArt = aid;
  const A = ARTIFACTS[aid], ids = picksOf(st, aid), el = ELEMENTS[A.element];
  const open = openColumns(ids.length), col5 = ids.filter((id) => A.mods[id].col === 5).length;
  const tabs = ARTIFACT_IDS.map((id) => {
    const a = ARTIFACTS[id];
    return `<button class="art-tab${id === aid ? ' sel' : ''}${st.active === id ? ' live' : ''}" data-art="${id}" style="--ac:${ELEMENTS[a.element].color}" title="${esc(a.name)}">${elementIcon(a.element)}<span>${esc(a.name)}</span></button>`;
  }).join('');
  const cols = [1, 2, 3, 4, 5].map((c) => {
    const mods = A.order.filter((id) => A.mods[id].col === c);
    return `<div class="art-col${c > open ? ' shut' : ''}"><div class="art-colh"><b>${c}</b><span>${c === 5 ? `${col5}/${COL5_MAX}` : c > open ? `${GATES[c - 1]}` : ''}</span></div>${mods.map((id) => {
      const m = A.mods[id], on = ids.includes(id), why = on ? unpickError(aid, ids, id) : pickError(aid, ids, id);
      return `<button class="art-mod${on ? ' on' : why ? ' no' : ''}${selMod === id ? ' cur' : ''}" data-mod="${id}" ${lock ? 'disabled' : ''}><i>${modGlyph(m)}</i><span>${esc(m.name)}</span></button>`;
    }).join('')}</div>`;
  }).join('');
  const cur = selMod && A.mods[selMod] ? A.mods[selMod] : null;
  const curWhy = cur ? (ids.includes(cur.id) ? unpickError(aid, ids, cur.id) : pickError(aid, ids, cur.id)) : '';
  main.innerHTML = `<div class="cs-pane">${viewStrip('artifact')}
    <div class="art-wrap" style="--ac:${el.color}">
      <aside class="art-side">
        <div class="art-view" id="art-view"></div>
        <div class="art-name">${esc(A.name)}</div>
        <div class="art-pips" aria-label="${ids.length} of ${MAX_PICKS} picks">${Array.from({ length: MAX_PICKS }, (_, i) => `<i class="${i < ids.length ? 'on' : ''}"></i>`).join('')}</div>
        <div class="art-acts"><button class="btn${st.active === aid ? '' : ' primary'}" id="art-set" ${lock || st.active === aid ? 'disabled' : ''}>${st.active === aid ? 'Active' : 'Activate'}</button><button class="btn" id="art-reset" ${lock || !ids.length ? 'disabled' : ''}>Reset</button></div>
        ${lock ? `<div class="art-lock">${esc(lock)}</div>` : ''}
      </aside>
      <section class="art-main">
        <div class="art-tabs">${tabs}</div>
        <div class="art-grid">${cols}</div>
        <div class="art-detail">${cur ? `<b>${esc(cur.name)}</b><span>${esc(cur.desc)}</span>${curWhy && !ids.includes(cur.id) ? `<em>${esc(curWhy)}</em>` : ''}` : '<span class="dim">Tap a mod</span>'}</div>
      </section>
    </div></div>`;
  mountPreview(main.querySelector('#art-view'), aid);
  main.querySelectorAll('.art-tab').forEach((b) => b.addEventListener('click', () => { sfx.ui(); selArt = b.dataset.art; selMod = null; rerender(); }));
  main.querySelectorAll('.art-mod').forEach((b) => {
    const id = b.dataset.mod;
    b.addEventListener('pointerenter', () => { if (selMod !== id) { selMod = id; const d = main.querySelector('.art-detail'), m = A.mods[id]; d.innerHTML = `<b>${esc(m.name)}</b><span>${esc(m.desc)}</span>`; } });
    b.addEventListener('click', () => { selMod = id; const err = togglePick(st, aid, id); sfx.ui(); if (!err) writeSave(s); rerender(); });
  });
  main.querySelector('#art-set')?.addEventListener('click', () => { if (!setActive(st, aid)) { sfx.ui(); writeSave(s); rerender(); } });
  main.querySelector('#art-reset')?.addEventListener('click', () => { resetPicks(st, aid); sfx.ui(); writeSave(s); rerender(); });
}

// ---------- Loadouts ----------
export function renderLoadoutsView(main, rerender) {
  stopPreview();
  const s = G.save, list = s.loadouts || [];
  const lock = inPvp();
  const rows = list.map((lo, i) => {
    const el = ELEMENTS[loadoutElement(s, lo)] || ELEMENTS.kinetic;
    const art = lo.artifact ? ARTIFACTS[lo.artifact.id] : null;
    let sup = ''; try { sup = superDef(s.classId, lo.sub, lo.config?.super)?.name || ''; } catch { /* unknown super: show none */ }
    const guns = WEAPON_SLOTS.map((sl) => { const it = lo.gear?.[sl] ? getItem(s, lo.gear[sl]) : null; return it ? esc(it.name) : '<i>empty</i>'; }).join(' · ');
    return `<div class="lo-row" style="--lc:${el.color}" data-i="${i}">
      <span class="lo-ico">${elementIcon(el.id)}</span>
      <span class="lo-info"><span class="lo-top"><b>${esc(lo.name)}</b>${art ? `<small style="color:${ELEMENTS[art.element].color}">${elementIcon(art.element)}${lo.artifact.picks.length}</small>` : ''}</span><span class="lo-gear"><span style="color:${el.color}">${esc(sup || 'No Super')}</span> · ${guns}</span></span>
      <span class="lo-btns">
        <button class="btn primary" data-act="recall" ${lock ? 'disabled' : ''}>Equip</button>
        <button class="btn" data-act="save" ${lock ? 'disabled' : ''} title="Overwrite with what you wear now">Save</button>
        <button class="btn" data-act="rename" title="Rename" aria-label="Rename">✎</button>
        <button class="btn danger" data-act="delete" title="Delete" aria-label="Delete">${loArmed === i ? 'Sure?' : '✕'}</button>
      </span></div>`;
  }).join('');
  const notes = loNotes && loNotes.notes.length ? `<div class="lo-notes" role="status"><ul>${loNotes.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : '';
  main.innerHTML = `<div class="cs-pane">${viewStrip('loadouts')}
    <div class="lo-wrap">
      <div class="lo-new"><input id="lo-name" maxlength="${NAME_MAX}" placeholder="New loadout name" aria-label="Loadout name" autocomplete="off"><button class="btn primary" id="lo-add" ${list.length >= MAX_LOADOUTS || lock ? 'disabled' : ''}>Save current</button><span class="lo-count">${list.length}/${MAX_LOADOUTS}</span></div>
      ${notes}
      <div class="lo-list">${rows}</div>
    </div></div>`;
  const say = (err) => { if (err) loNotes = { name: '', notes: [err] }; };
  main.querySelector('#lo-add')?.addEventListener('click', () => { sfx.ui(); loNotes = null; say(saveLoadout(s, null, main.querySelector('#lo-name').value)); rerender(); });
  main.querySelector('#lo-name')?.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') main.querySelector('#lo-add')?.click(); });
  main.querySelectorAll('.lo-row .btn').forEach((b) => b.addEventListener('click', () => {
    const i = +b.closest('.lo-row').dataset.i, act = b.dataset.act;
    sfx.ui(); loNotes = null;
    if (act === 'delete') { if (loArmed !== i) { loArmed = i; rerender(); return; } loArmed = null; say(deleteLoadout(s, i)); rerender(); return; }
    loArmed = null;
    if (act === 'save') say(saveLoadout(s, i, ''));
    else if (act === 'rename') { const nm = window.prompt('Loadout name', s.loadouts[i].name); if (nm != null) say(renameLoadout(s, i, nm)); }
    else if (act === 'recall') { const r = recallLoadout(s, i, { inMission: inMission(), pvp: inPvp() }); loNotes = r.error ? { name: '', notes: [r.error] } : { name: '', notes: r.notes }; }
    rerender();
  }));
}
