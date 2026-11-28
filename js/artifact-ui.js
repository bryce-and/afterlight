// U35: the Character screen's Artifact and Loadouts views, plus the Gear / Artifact / Loadouts strip. DOM only; the rules live in artifact.js and loadouts.js.
import { G } from './state.js';
import { ELEMENTS, WEAPON_SLOTS } from './data.js';
import { elementIcon } from './icons.js';
import { esc } from './util.js';
import { sfx } from './audio.js';
import { writeSave, getEquipped } from './save.js';
import { ARTIFACTS, ARTIFACT_IDS, GATES, MAX_PICKS, COL5_MAX, picksOf, pickError, unpickError, togglePick, setActive, resetPicks, openColumns } from './artifact.js';
import { MAX_LOADOUTS, NAME_MAX, saveLoadout, renameLoadout, deleteLoadout, recallLoadout, loadoutElement } from './loadouts.js';

const VIEWS = [['gear', 'Gear'], ['artifact', 'Artifact'], ['loadouts', 'Loadouts']];
let selArt = null; // the artifact whose grid is on screen (the active one by default)
let loNotes = null; // the notes from the last recall: { name, notes }
let loArmed = null; // a loadout slot waiting for its delete confirm

/** True in a mission that is not the Tower: artifacts and subclass swaps wait for Orbit or the Tower. */
const inMission = () => !!(G.invOpen && G.mission && !G.mission.tower);
const inPvp = () => !!G.mission?.pvp;

export function viewStrip(view) {
  return `<nav class="cs-views" aria-label="Character views">${VIEWS.map(([id, nm]) => `<button class="cs-view${view === id ? ' on' : ''}" data-view="${id}">${nm}</button>`).join('')}</nav>`;
}
export function wireStrip(main, setView) {
  main.querySelectorAll('.cs-view').forEach((b) => b.addEventListener('click', () => { if (b.dataset.view === 'gear' && main.querySelector('.cs-view.on')?.dataset.view === 'gear') return; sfx.ui(); setView(b.dataset.view); }));
}

// ---------- Artifact ----------
export function renderArtifactView(main, rerender) {
  const s = G.save, st = s.artifacts;
  const lockMsg = inPvp() ? 'Artifacts are inactive in PvP.' : inMission() ? 'Artifacts can be changed in Orbit or the Tower, not in a mission.' : '';
  const aid = selArt && ARTIFACTS[selArt] ? selArt : st.active || ARTIFACT_IDS[0];
  selArt = aid;
  const A = ARTIFACTS[aid], ids = picksOf(st, aid);
  const cards = ARTIFACT_IDS.map((id) => {
    const a = ARTIFACTS[id], n = picksOf(st, id).length, el = ELEMENTS[a.element];
    return `<button class="art-card${id === aid ? ' sel' : ''}${st.active === id ? ' live' : ''}" data-art="${id}" style="--ac:${el.color}">
      <span class="art-ico">${elementIcon(a.element)}</span>
      <span class="art-nm">${esc(a.name)}</span><span class="art-se">${esc(a.season)}</span>
      <span class="art-bl">${esc(a.blurb)}</span>
      <span class="art-st">${st.active === id ? 'Active' : 'Not active'} · ${n}/${MAX_PICKS} picks</span></button>`;
  }).join('');
  const open = openColumns(ids.length), col5 = ids.filter((id) => A.mods[id].col === 5).length;
  const cols = [1, 2, 3, 4, 5].map((c) => {
    const mods = A.order.filter((id) => A.mods[id].col === c);
    const gate = GATES[c - 1];
    const head = `<div class="art-colh${c > open ? ' shut' : ''}"><b>Column ${c}</b><span>${gate === 0 ? 'Open' : c > open ? `Opens at ${gate} picks` : 'Open'}${c === 5 ? ` · ${col5}/${COL5_MAX} picks` : ''}</span></div>`;
    return `<div class="art-col">${head}${mods.map((id) => {
      const m = A.mods[id], on = ids.includes(id), why = on ? unpickError(aid, ids, id) : pickError(aid, ids, id);
      const cls = on ? ' on' : why ? ' no' : '';
      return `<button class="art-mod${cls}" data-mod="${id}" ${lockMsg ? 'disabled' : ''} title="${esc(why || '')}"><b>${esc(m.name)}</b><small>${esc(m.desc)}</small>${on && why ? `<i class="art-why">${esc(why)}</i>` : !on && why ? `<i class="art-why">${esc(why)}</i>` : ''}</button>`;
    }).join('')}</div>`;
  }).join('');
  main.innerHTML = `<div class="cs-pane">${viewStrip('artifact')}
    <div class="art-wrap">
      <div class="art-cards">${cards}</div>
      ${lockMsg ? `<div class="art-lock" role="status">${esc(lockMsg)}</div>` : ''}
      <div class="art-bar"><b>${esc(A.name)}</b><span>${ids.length}/${MAX_PICKS} picks · column 5: ${col5}/${COL5_MAX}</span>
        <span class="art-gap"></span>
        <button class="btn" id="art-set" ${lockMsg || st.active === aid ? 'disabled' : ''}>${st.active === aid ? 'Active' : 'Make active'}</button>
        <button class="btn" id="art-reset" ${lockMsg || !ids.length ? 'disabled' : ''}>Reset</button></div>
      <div class="art-note">No bonus Light, no armor energy. Every mod is unlocked. Columns open left to right as you pick: 1, 4, 7 and 10 picks.</div>
      <div class="art-grid">${cols}</div>
    </div></div>`;
  main.querySelectorAll('.art-card').forEach((b) => b.addEventListener('click', () => { sfx.ui(); selArt = b.dataset.art; rerender(); }));
  main.querySelectorAll('.art-mod').forEach((b) => b.addEventListener('click', () => {
    const err = togglePick(st, aid, b.dataset.mod);
    if (err) { sfx.ui(); return; }
    sfx.ui(); writeSave(s); rerender();
  }));
  main.querySelector('#art-set')?.addEventListener('click', () => { if (!setActive(st, aid)) { sfx.ui(); writeSave(s); rerender(); } });
  main.querySelector('#art-reset')?.addEventListener('click', () => { resetPicks(st, aid); sfx.ui(); writeSave(s); rerender(); });
}

// ---------- Loadouts ----------
export function renderLoadoutsView(main, rerender) {
  const s = G.save, list = s.loadouts || [];
  const lock = inPvp() ? 'Loadouts cannot be changed in a Crucible match.' : '';
  const rows = list.map((lo, i) => {
    const el = ELEMENTS[loadoutElement(s, lo)] || ELEMENTS.kinetic;
    const art = lo.artifact ? `${esc(ARTIFACTS[lo.artifact.id]?.name || 'Artifact')} (${lo.artifact.picks.length})` : 'No artifact';
    const gear = Object.keys(lo.gear || {}).length;
    return `<div class="lo-row" style="--lc:${el.color}" data-i="${i}">
      <span class="lo-ico">${elementIcon(el.id)}</span>
      <span class="lo-info"><b>${esc(lo.name)}</b><small>${esc(el.name)} · ${gear} pieces · ${art}</small></span>
      <span class="lo-btns">
        <button class="btn primary" data-act="recall" ${lock ? 'disabled' : ''}>Recall</button>
        <button class="btn" data-act="save" ${lock ? 'disabled' : ''} title="Overwrite with what you are wearing now">Save current</button>
        <button class="btn" data-act="rename">Rename</button>
        <button class="btn danger" data-act="delete">${loArmed === i ? 'Click again to delete' : 'Delete'}</button>
      </span></div>`;
  }).join('');
  const notes = loNotes ? `<div class="lo-notes" role="status"><b>${esc(loNotes.name)}</b>${loNotes.notes.length ? `<ul>${loNotes.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p>Everything was restored.</p>'}</div>` : '';
  main.innerHTML = `<div class="cs-pane">${viewStrip('loadouts')}
    <div class="lo-wrap">
      ${lock ? `<div class="art-lock" role="status">${esc(lock)}</div>` : ''}
      ${notes}
      <div class="lo-new"><input id="lo-name" maxlength="${NAME_MAX}" placeholder="Name this loadout" aria-label="Loadout name" autocomplete="off"><button class="btn primary" id="lo-add" ${list.length >= MAX_LOADOUTS ? 'disabled' : ''}>Save current</button><span class="lo-count">${list.length}/${MAX_LOADOUTS}</span></div>
      <div class="lo-list">${rows || '<p class="lo-empty">No loadouts yet. Set up your weapons, armor, subclass and artifact, name it above and save it.</p>'}</div>
      <div class="art-note">A loadout keeps your three weapons, five armor pieces and their mods, subclass abilities, and the active artifact with its picks. In a mission the artifact stays as it is.</div>
    </div></div>`;
  const say = (err) => { if (err) { loNotes = { name: 'Could not do that', notes: [err] }; } };
  main.querySelector('#lo-add')?.addEventListener('click', () => { sfx.ui(); loNotes = null; say(saveLoadout(s, null, main.querySelector('#lo-name').value)); rerender(); });
  main.querySelector('#lo-name')?.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') main.querySelector('#lo-add')?.click(); });
  main.querySelectorAll('.lo-row .btn').forEach((b) => b.addEventListener('click', () => {
    const i = +b.closest('.lo-row').dataset.i, act = b.dataset.act;
    sfx.ui(); loNotes = null;
    if (act === 'delete') { if (loArmed !== i) { loArmed = i; rerender(); return; } loArmed = null; say(deleteLoadout(s, i)); rerender(); return; }
    loArmed = null;
    if (act === 'save') say(saveLoadout(s, i, ''));
    else if (act === 'rename') { const nm = window.prompt('Loadout name', s.loadouts[i].name); if (nm != null) say(renameLoadout(s, i, nm)); }
    else if (act === 'recall') { const r = recallLoadout(s, i, { inMission: inMission(), pvp: inPvp() }); loNotes = r.error ? { name: 'Could not recall', notes: [r.error] } : { name: `Recalled ${s.loadouts[i].name}`, notes: r.notes }; }
    rerender();
  }));
}
