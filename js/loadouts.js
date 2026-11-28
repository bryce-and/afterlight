// U35 Loadouts: ten named sets per Guardian. A loadout holds the three weapons and the armor (by item id), each armor piece's mods,
// the subclass with its Super, abilities, aspects and fragments, and the active artifact with its picks.
// Recall pulls items from the inventory or vault, and says plainly what it could not restore. Pure save logic: no DOM, no Three.js.
import { WEAPON_SLOTS, ARMOR_SLOTS, CLASSES } from './data.js';
import { getItem, getEquipped, equipItem, fromVault, playerLevel, subclassFor, isSubclassUnlocked, setLoadout, getLoadout, writeSave } from './save.js';
import { blankMods, setMod } from './armor.js';
import { superDef } from './subclass.js';
import { ARTIFACTS, picksOf, picksValid, newArtifactState, sanitizeArtifacts } from './artifact.js';

export const MAX_LOADOUTS = 10;
export const NAME_MAX = 20;
const GEAR_SLOTS = [...WEAPON_SLOTS, ...ARMOR_SLOTS];

export const cleanName = (n) => String(n ?? '').replace(/[<>]/g, '').trim().slice(0, NAME_MAX);

/** What the Guardian is wearing and running right now, as a loadout (without a name). */
export function captureLoadout(s) {
  const gear = {}, mods = {};
  for (const sl of GEAR_SLOTS) {
    const it = getEquipped(s, sl);
    if (!it) continue;
    gear[sl] = it.id;
    if (it.kind === 'armor') mods[it.id] = [...(it.mods || blankMods())];
  }
  const sub = subclassFor(s, s.classId);
  const config = { ...getLoadout(s, s.classId, sub) };
  const art = s.artifacts || newArtifactState();
  return { gear, mods, sub, config, artifact: art.active ? { id: art.active, picks: [...picksOf(art, art.active)] } : null };
}

/** The element of the loadout's Super, for its icon. */
export function loadoutElement(s, lo) {
  try { return superDef(s.classId, lo.sub, lo.config?.super)?.element || CLASSES[s.classId].subclasses[lo.sub]?.element || 'kinetic'; } catch { return 'kinetic'; }
}

/** Save the current setup into slot `idx` (overwrites it; keeps its name unless a name is given), or into a new slot when idx is null. Returns an error string or null. */
export function saveLoadout(s, idx, name) {
  s.loadouts = s.loadouts || [];
  const cap = captureLoadout(s);
  if (idx == null) {
    if (s.loadouts.length >= MAX_LOADOUTS) return `You can keep ${MAX_LOADOUTS} loadouts. Delete one first.`;
    const nm = cleanName(name);
    if (!nm) return 'Give the loadout a name.';
    s.loadouts.push({ name: nm, ...cap });
  } else {
    const cur = s.loadouts[idx];
    if (!cur) return 'No such loadout.';
    s.loadouts[idx] = { ...cap, name: cleanName(name) || cur.name };
  }
  writeSave(s);
  return null;
}
export function renameLoadout(s, idx, name) {
  const nm = cleanName(name);
  if (!s.loadouts?.[idx]) return 'No such loadout.';
  if (!nm) return 'Give the loadout a name.';
  s.loadouts[idx].name = nm;
  writeSave(s);
  return null;
}
export function deleteLoadout(s, idx) {
  if (!s.loadouts?.[idx]) return 'No such loadout.';
  s.loadouts.splice(idx, 1);
  writeSave(s);
  return null;
}

/**
 * Put a loadout on. opts: { inMission } skips the artifact (artifacts swap in Orbit and the Tower only); { pvp } refuses.
 * Returns { error } when refused, else { notes: [what could not be restored] }. Nothing fails silently: each skipped piece is listed.
 */
export function recallLoadout(s, idx, opts = {}) {
  const lo = s.loadouts?.[idx];
  if (!lo) return { error: 'No such loadout.' };
  if (opts.pvp) return { error: 'Loadouts cannot be changed in a Crucible match.' };
  const notes = [];
  const lvl = playerLevel(s);
  // 1. subclass and abilities first (the Super decides nothing about gear)
  if (lo.sub) {
    if (CLASSES[s.classId].subclasses[lo.sub] && isSubclassUnlocked(s, s.classId, lo.sub)) {
      if (!opts.inMission || subclassFor(s, s.classId) === lo.sub) {
        s.subclass = { ...(s.subclass || {}), [s.classId]: lo.sub };
        const next = setLoadout(s, s.classId, lo.sub, lo.config || {});
        const want = lo.config || {};
        if (['super', 'grenade', 'class', 'melee', 'jump'].some((k) => want[k] != null && next[k] !== want[k]) || (want.aspects || []).some((a) => !next.aspects.includes(a)) || (want.fragments || []).some((f) => !next.fragments.includes(f))) notes.push('Some abilities, aspects or fragments are no longer available and were replaced.');
      } else notes.push('The subclass was not changed in a mission.');
    } else notes.push('Its subclass is locked, so the subclass was not changed.');
  }
  // 2. gear: find each item, take it out of the vault if needed. Non-exotics first, so a swapped-out exotic frees the exotic limit.
  const order = Object.entries(lo.gear || {}).sort((a, b) => ((getItemAny(s, a[1])?.rarity === 'exotic') ? 1 : 0) - ((getItemAny(s, b[1])?.rarity === 'exotic') ? 1 : 0));
  for (const [sl, id] of order) {
    let it = getItem(s, id);
    if (!it && s.vault.some((x) => x.id === id)) {
      const err = fromVault(s, id);
      if (err) { notes.push(`${nameOf(s, id, sl)}: ${err}`); continue; }
      it = getItem(s, id);
    }
    if (!it) { notes.push(`${sl[0].toUpperCase() + sl.slice(1)}: the item is gone (dismantled, on another Guardian or in the Postmaster), so it was skipped.`); continue; }
    if (s.equipped[sl] === id) continue;
    const err = equipItem(s, id);
    if (err) notes.push(`${it.name}: ${typeof err === 'string' ? err : `only one exotic at a time (${err.name} is worn)`}`);
  }
  // 3. mods on each armor piece that is now worn
  for (const [id, snap] of Object.entries(lo.mods || {})) {
    const it = getItem(s, id);
    if (!it || s.equipped[it.slot] !== id) continue;
    it.mods = blankMods();
    snap.forEach((mod, i) => { if (mod) { const err = setMod(it, i, mod, lvl); if (err) notes.push(`${it.name}: a mod was left off (${err.toLowerCase()})`); } });
  }
  // 4. artifact: swap and restore its picks (not in a mission)
  if (lo.artifact) {
    if (opts.inMission) notes.push('The artifact was not changed in a mission.');
    else if (!ARTIFACTS[lo.artifact.id]) notes.push('That artifact no longer exists.');
    else {
      const st = s.artifacts = sanitizeArtifacts(s.artifacts);
      st.active = lo.artifact.id;
      const picks = (lo.artifact.picks || []).filter((p) => ARTIFACTS[lo.artifact.id].mods[p]);
      st.picks[lo.artifact.id] = picksValid(lo.artifact.id, picks) ? picks : [];
      if (!picksValid(lo.artifact.id, picks)) notes.push('Its artifact picks no longer fit the gates, so they were cleared.');
    }
  } else if (!opts.inMission) { s.artifacts = sanitizeArtifacts(s.artifacts); s.artifacts.active = null; }
  writeSave(s);
  return { notes };
}
const getItemAny = (s, id) => getItem(s, id) || s.vault.find((x) => x.id === id);
const nameOf = (s, id, sl) => getItemAny(s, id)?.name || sl;
