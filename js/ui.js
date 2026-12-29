import { BOW, forkAngle } from './bow-rules.js';
import * as THREE from 'three';
import { DARK_ELEMENTS, DARK_UNLOCK } from './darkness-rules.js';
import { G, lockPointer, unlockPointer } from './state.js';
import { scrambleName } from './light.js';
import { SPEAKERS, CHAPTERS, linesFor, lineDuration } from './story.js';
import { LOCATIONS, CLASSES, RARITIES, ELEMENTS, ARCHETYPES, PERKS, EXOTIC_PERKS, SLOTS, WEAPON_SLOTS, ARMOR_SLOTS, SLOT_NAMES, AMMO, rarityIndex, classKit, ACTIVITIES, EXOTIC_ARMOR_PERKS, slotName } from './data.js';
import { MODS, MODS_LEVEL, modsUnlockedAt, STAT_KEYS, STATS, activeMods, energyCap, energyUsed, usesCharge } from './armor.js';
import { openMods } from './mods-ui.js';
import { viewStrip, wireStrip, renderArtifactView, renderLoadoutsView } from './artifact-ui.js';
import { getLoadout, setLoadout, wornAppearance, applyShader, switchCharacter, charPower, playedClasses, usableBy, subclassFor } from './save.js';
import { GRENADES, CLASS_ABILITIES, ASPECTS, FRAGMENTS, ASPECT_SLOTS, FRAGMENT_CAP, JUMPS, grenadesFor, grenadesForSub, meleesFor, meleeDef, abilityElement, aspectElement, classAbilitiesFor, aspectsFor, fragmentsFor, aspectLevel, fragmentLevel, fragmentSlots, buildUnlocksAt, supersFor, superDef, superLevel, jumpsFor } from './subclass.js';
import { abilityIcon, emptySlotIcon } from './ability-icons.js';
import { spiritEntries } from './exotic-class-items.js';
import { activeKit, playerPower, getEquipped, getItem, equipItem, dismantleItem, dismantleMany, infuseInfo, infuseItem, isEquipped, isUnlocked, createSave, writeSave, resetSave, VAULT_CAP, toVault, fromVault, playerLevel, isSubclassUnlocked, rewardState, claimLevelReward, takeLegacyNotice, takeCampaignNotice, takeLoadFailNotice, saveHooks, toggleLock, setOverload } from './save.js';
import { CAMPAIGN_TIERS, tierOf, tierPower, tierEnemyLight, tierClears, selectedTier, unlockedTiers, overloadUnlocked, overloadOn, OVERLOAD_NAME, ULTIMATE_HINT, PRISMATIC_LOCKED_HINT } from './campaign.js';
import { skipAvailableFor } from './rewards.js';
import { runUnlocks, openPendingMenus, openSkipConfirm, openRewardMenu } from './rewards-ui.js';
import { LEVEL_CAP, levelInfo, rewardAt, subclassLevel, subclassesUnlockedAt, RARITY_GATE, canUseRarity, LEVEL_TOO_LOW } from './progression.js';
import { openInspect, openCollection, lootScreenOpen } from './loot-ui.js';
import { RELEASES, ROADMAP, titleRelease } from './releases.js';
import { dismantleValue } from './loot.js';
import { weaponIcon, weaponSilhouette, elementIcon, armorIcon, subclassIcon, factionIcon, FACTION_NAMES, setArmorIconContext } from './icons.js';
import { SETS, SET_PIECES, SHADERS, SHADER_IDS, setCounts, shaderFor } from './style.js';
import { frameDef, weaponHandling } from './frames.js';
import { SIGHTS, sightFor } from './sights.js';
import { CRUCIBLE_MODES, CONTROL, DUEL, SPAWN_AMMO, launchCheck } from './pvp.js';
import { startMission, startActivity, newSeed, retryMission, abandonMission, getHitTargets, combatLight } from './game.js';
import { dmgDrift, HUD_SCALE, ABILITY_CD } from './combat.js';
import { initAudio, setVolume, setEffectsVolume, setAmbianceVolume, setVoiceVolume, sfx } from './audio.js';
import { playMusic, setMusicVolume } from './music.js';
import { playVoice, preloadVoice, stopVoice } from './voice.js'; // U33: NPC voices play with their subtitle
import { esc, clamp } from './util.js';
import { net, createFireteam, joinFireteam, leaveFireteam, setSelection, setReady, setTeam, readyState, MAX_FIRETEAM, MAX_CRUCIBLE } from './net.js';
import { profile, launchFireteam, launchActivity, launchPatrol, launchExotic, launchTower, launchDungeon, launchBlitz, launchCrucible } from './coop.js';
import { dueStop, towerLockReason, questList, abandonQuest, talkTo } from './quests.js';
import { playCutscene, DEBRIEFS } from './cutscene.js';
import { startTower } from './tower.js';
/** H25: the Tower, solo or (leader only) with the whole fireteam. */
function goTower() {
  initAudio();
  const due = !net.active && dueStop(G.save), scene = due && DEBRIEFS[due.id];
  if (scene && playCutscene(scene, () => { for (const n of due.npcs) talkTo(G.save, n); writeSave(G.save); showOrbit(); })) return; // U33: the Vanguard debrief is a cutscene
  lockPointer(); if (net.active) launchTower(); else startTower();
}
import { TOWER_LOC } from './level-tower.js';
import { startPatrol } from './patrol.js';
import { startExotic } from './exotic-missions.js';
import { startDungeon } from './dungeon.js';
import { dungeonList, dungeonDef, dungeonUnlocked, dungeonLockText, dungeonRecord } from './dungeon-rules.js';
import { renderRollTracker } from './rolltracker.js';
import { controlsList, keyName, syncLive, liveKeybinds } from './keybinds.js';
import { padActive, padSettingsHtml, bindPadSettings } from './gamepad-controls.js';
import { PAD_CONTROLS } from './gamepad.js';
import { openControls } from './keybinds-ui.js';
import { isMobile } from './mobile.js';
import { dropshipsOn, setDropshipsOn } from './dropships.js';
import { settingsHtml as touchSettingsHtml, bindSettings as bindTouchSettings } from './touch-controls.js';
import { openTerms, termsAccepted } from './terms.js';
import { exoticList, exoticDef, exoticUnlocked, exoticLockText, exoticRecord, clock } from './exotic-rules.js';
import { blitzUnlocked, blitzRecord, BLITZ_LOCKED_HINT, BLITZ_LENGTH, runLabel, runMission, blitzLegendaries } from './blitz.js';
import { hordeRun } from './boon-run.js';
import { totalsHtml } from './rewards-ui.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SCREENS = ['title', 'classes', 'orbit', 'pause', 'complete', 'failed'];
const _p = new THREE.Vector3();

function showOnly(...ids) {
  G.invOpen = false; $('#orbit').classList.remove('in-mission'); // a mission that ends under the in-mission Character screen closes it
  for (const id of SCREENS) $('#' + id).classList.toggle('hidden', !ids.includes(id));
  $('#hud').classList.toggle('hidden', !ids.includes('hud'));
}

export function initUI() {
  net.onLobby = () => { if (G.state === 'orbit') renderOrbit(); };
  // Ready Up: the last member to ready launches the leader's pick for the whole fireteam
  net.onAllReady = (sel) => {
    if (G.state !== 'orbit') return;
    initAudio();
    if (sel.li !== -5 && net.members.length > MAX_FIRETEAM) { orbitNotice(`A fireteam is ${MAX_FIRETEAM} players. Pick a Crucible mode for this lobby, or send some players back.`); return; }
    if (sel.li === -5) { // U25: the Crucible
      const mode = CRUCIBLE_MODES[sel.mi], chk = launchCheck(net.members, mode.id);
      if (!chk.ok) { orbitNotice(chk.why); return; }
      launchCrucible(mode.id);
    } else if (sel.li === -4) { launchBlitz(); } else if (sel.li === -3) startDungeonFromUi(dungeonList()[sel.mi].id); else if (sel.li === -2) startExoticFromUi(exoticList()[sel.mi].id); else if (sel.li === -1) launchActivity(ACTIVITIES[sel.mi].id); else launchFireteam(sel.li, sel.mi);
    lockPointer(); // works when the leader's own click was the last ready; otherwise the next click captures the mouse
  };
  $('#title').addEventListener('click', () => {
    if (!termsAccepted()) { openTerms({ required: true }); return; } // H27: nothing starts before the agreement
    initAudio();
    sfx.ui();
    if (G.save) showCharacterSelect(); else showClassSelect();
  });
  // Update Log / Roadmap: clicks inside them must not start the game
  for (const el of [$('#t-links'), $('#t-panel'), $('#t-notice')]) el.addEventListener('click', (e) => e.stopPropagation());
  $('#t-log').addEventListener('click', () => { sfx.ui(); openTitlePanel('log'); });
  $('#t-road').addEventListener('click', () => { sfx.ui(); openTitlePanel('roadmap'); });
  $('#t-terms').addEventListener('click', () => { sfx.ui(); openTerms({ required: !termsAccepted() }); });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && G.state === 'title') closeTitlePanel(); });
}

function openTitlePanel(kind) {
  const p = $('#t-panel');
  const log = kind === 'log';
  const body = log
    ? RELEASES.map((r) => `
      <article class="tp-entry" style="--ac:${r.accent}">
        <div class="tp-glyph">${r.glyph}</div>
        <div><div class="tp-meta">Version ${esc(r.version)}  ·  ${esc(r.date)}</div><h2>${esc(r.name)}</h2><p>${esc(r.summary)}</p>
        <ul>${r.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>
      </article>`).join('')
    : !ROADMAP.length ? '<p class="tp-empty">No new transmissions yet. Keep watching the sky, Guardian.</p>' : ROADMAP.map((r) => `
      <article class="tp-entry" style="--ac:${r.accent}">
        <div class="tp-glyph">${r.glyph}</div>
        <div><div class="tp-meta"><span class="tp-status">${esc(r.status)}</span></div><h2>${esc(r.name)}</h2><p>${esc(r.teaser)}</p>
        <div class="tp-themes">${r.themes.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>
      </article>`).join('');
  p.innerHTML = `
    <div class="tp-head"><div><div class="eyebrow">Afterlight</div><h1 class="screen-title">${log ? 'Update Log' : 'Roadmap'}</h1>
      <p class="desc">${log ? 'Everything that has arrived so far.' : 'A glimpse of what lies ahead. Nothing here is final.'}</p></div>
      <button class="btn" id="tp-back">Back</button></div>
    <div class="tp-list">${body}</div>`;
  p.classList.remove('hidden');
  $('#title .title-wrap').classList.add('hidden');
  $('#tp-back').addEventListener('click', () => { sfx.ui(); closeTitlePanel(); });
}

function closeTitlePanel() {
  $('#t-panel').classList.add('hidden');
  $('#title .title-wrap').classList.remove('hidden');
}

// ---------------------------------------------------------------------------
// Title & class select
// ---------------------------------------------------------------------------
export function showTitle() {
  G.state = 'title';
  showOnly('title');
  G.menu.setMode('planet');
  G.menu.setLocation(LOCATIONS[0]);
  G.menu.setOffset(4.4);
  $('#title .t-hint').textContent = G.save ? 'Click to continue' : 'Click to begin';
  // the current major update: its artwork, name and version (hotfixes leave the card alone)
  const cur = titleRelease();
  $('#t-update').innerHTML = `<div class="tu-art">${cur.art || ''}</div><div class="tu-info"><span>Version ${esc(cur.version)}</span><b class="${cur.name.split(' ').some((w) => w.length > 8) ? 'long' : ''}" style="color:${cur.accent}">${esc(cur.name)}</b></div>`;
  closeTitlePanel();
  if (takeLoadFailNotice()) { // H45: the save could not be read; it is backed up (save.js FAILED_BACKUP_KEY), never overwritten
    const n = $('#t-notice');
    n.textContent = 'Your save could not be loaded, so it has been backed up and kept safe. Starting a new Guardian will not erase it. If this is unexpected, reload the page before you continue.';
    n.classList.remove('hidden');
  } else if (takeCampaignNotice()) {
    const n = $('#t-notice');
    n.textContent = "The Ghost's Story begins. Every Guardian starts the new campaign from the Cosmodrome. Your old save is backed up and your settings carry over.";
    n.classList.remove('hidden');
  } else if (takeLegacyNotice()) {
    const n = $('#t-notice');
    n.textContent = 'Afterlight has been reborn. Every Guardian begins anew in First Light. Your settings carry over.';
    n.classList.remove('hidden');
  }
}

export function showClassSelect(fromOrbit = false) {
  G.state = 'classes';
  showOnly('classes');
  G.menu.setMode('planet');
  G.menu.setOffset(0);
  const el = $('#classes');
  el.innerHTML = `
    <div class="cls-wrap">
      <div class="eyebrow">${fromOrbit ? 'Change class (gear is shared)' : 'Choose your class'}</div>
      <h1 class="screen-title">Who will you be?</h1>
      <div class="cls-grid">
        ${Object.values(CLASSES).map((c) => `
          <button class="cls-card" data-cls="${c.id}" style="--cc:${c.color}">
            <div class="cls-el">${Object.values(c.subclasses).map((sc) => `<span style="color:${sc.color}">${sc.name}</span>`).join('  ·  ')}</div>
            <div class="cls-name">${c.name}</div>
            <ul class="cls-abs">
              ${Object.values(c.subclasses).map((sc) => `<li><b style="color:${sc.color}">${sc.name} (${ELEMENTS[sc.element].name})${sc.unlockLevel ? `<em class="cls-lock">Level ${sc.unlockLevel}</em>` : ''}</b><span>${sc.tagline} Super: ${sc.abilities.super.name}.</span></li>`).join('')}
              <li><b>${c.jumpName}</b><span>Movement ability</span></li>
            </ul>
            <div class="cls-pick">Select</div>
          </button>`).join('')}
      </div>
      ${fromOrbit ? '<button class="btn ghost" id="cls-back">Back</button>' : ''}
    </div>`;
  $$('.cls-card', el).forEach((b) => b.addEventListener('click', () => {
    sfx.ui();
    if (G.save) switchCharacter(G.save, b.dataset.cls);
    else G.save = createSave(b.dataset.cls);
    showOrbit();
  }));
  $('#cls-back', el)?.addEventListener('click', () => showOrbit());
}

/** Character select: one Guardian per class. Played ones show their Light; the others start fresh with their own armor. */
export function showCharacterSelect(fromOrbit = false) {
  const s = G.save;
  G.state = 'classes';
  showOnly('classes');
  G.menu.setMode('planet');
  G.menu.setOffset(0);
  const played = playedClasses(s), lvl = playerLevel(s);
  const skipBtn = (c) => (skipAvailableFor(s, c.id) ? `<button class="btn chs-skip" data-skip="${c.id}" title="Skip the base campaign">Skip Campaign</button>` : '');
  const card = (c) => `<div class="chs-item">${card0(c)}${skipBtn(c)}</div>`;
  const card0 = (c) => {
    if (!played.includes(c.id)) {
      return `<button class="chs-card new" data-cls="${c.id}" style="--cc:${c.color}">
        <div class="chs-emblem">+</div>
        <div class="chs-info"><b>${c.name}</b><span>New Guardian  ·  starts with a fresh kit</span></div>
        <div class="chs-pow"><small>Create</small></div></button>`;
    }
    const sc = c.subclasses[subclassFor(s, c.id)];
    return `<button class="chs-card${c.id === s.classId ? ' cur' : ''}" data-cls="${c.id}" style="--cc:${sc.color}">
      <div class="chs-emblem">${subclassIcon(sc.color)}</div>
      <div class="chs-info"><b>${c.name}</b><span>${sc.name}  ·  ${ELEMENTS[sc.element].name}</span></div>
      <div class="chs-pow"><span>◆ ${charPower(s, c.id)}</span><small>Level ${lvl}</small></div></button>`;
  };
  $('#classes').innerHTML = `
    <div class="chs-wrap">
      <div class="eyebrow">Afterlight</div>
      <h1 class="screen-title">Choose your Guardian</h1>
      <div class="chs-list">${Object.values(CLASSES).map(card).join('')}</div>
      <p class="desc chs-note">Your level, glimmer, shaders and the vault are shared. Each Guardian has its own gear and Light: move items between them through the vault. Armor belongs to one class.</p>
      ${fromOrbit ? '<button class="btn ghost" id="chs-back">Back</button>' : ''}
    </div>`;
  $$('.chs-card').forEach((b) => b.addEventListener('click', () => {
    sfx.ui();
    switchCharacter(s, b.dataset.cls);
    flySlot = null; vaultOpen = false;
    showOrbit();
  }));
  $$('.chs-skip').forEach((b) => b.addEventListener('click', () => { sfx.ui(); openSkipConfirm(s, b.dataset.skip); }));
  $('#chs-back')?.addEventListener('click', () => { sfx.ui(); showOrbit(); });
}

// ---------------------------------------------------------------------------
// Orbit (director / inventory / character)
// ---------------------------------------------------------------------------
let actNode = null, selBlitz = false; // U28: the Activities screen's ops node in view (null = the node screen) and whether Mission Blitz is the picked entry
let orbitTab = 'director', selLoc = null, selMission = null, selAct = 0, selExo = null, selDun = null; // selDun: a dungeon id (U23) // selExo: an exotic mission id picked in the Activities tab (U21)

export function showOrbit(tab) {
  G.state = 'orbit';
  if (tab) orbitTab = tab;
  if (!['director', 'quests', 'activities', 'level', 'rolls'].includes(orbitTab)) orbitTab = 'character';
  showOnly('orbit');
  setVolume(G.save.settings.volume);
  setMusicVolume(G.save.settings.musicVolume ?? 0.5);
  setEffectsVolume(G.save.settings.effectsVolume ?? 1);
  setAmbianceVolume(G.save.settings.ambianceVolume ?? 1);
  setVoiceVolume(G.save.settings.voiceVolume ?? 1);
  playMusic('orbit');
  if (selLoc === null) {
    let last = 0;
    LOCATIONS.forEach((l, li) => { if (isUnlocked(G.save, li, 0)) last = li; });
    selLoc = last;
  }
  renderOrbit();
  openPendingMenus(G.save); // U20b: an unclaimed Legendary/Ultimate reward menu reopens here
}

function renderOrbit() {
  if (G.invOpen) { renderCharOverlay(); return; } // the in-mission Character screen re-renders through the same handlers
  const s = G.save;
  const cls = activeKit(s);
  const newCount = s.inventory.filter((i) => i.isNew).length;
  let readyRewards = 0;
  for (let L = 1; L <= LEVEL_CAP; L++) if (rewardState(s, L) === 'ready') readyRewards++;
  $('#orbit').innerHTML = `
    <header class="topbar">
      <button class="brand" id="brand" title="Back to the title screen">AFTERLIGHT</button>
      <nav class="tabs">
        ${['director', 'quests', 'activities', 'character', 'level', 'rolls'].map((t) => `<button class="tab ${orbitTab === t ? 'on' : ''}" data-tab="${t}">${t[0].toUpperCase() + t.slice(1)}${t === 'quests' && dueStop(s) ? '<span class="badge">!</span>' : ''}${t === 'character' && newCount ? `<span class="badge">${newCount}</span>` : ''}${t === 'level' && readyRewards ? `<span class="badge">${readyRewards}</span>` : ''}</button>`).join('')}
      </nav>
      <button class="btn tower-btn${dueStop(s) ? ' due' : ''}" id="go-tower" title="${net.isClient ? 'The leader takes the fireteam to the Tower' : net.active ? 'Take the fireteam to the Tower' : 'Land at the Tower'}" ${net.isClient ? 'disabled' : ''}>The Tower</button>
      <button class="btn install-app hidden" id="install-app" title="Install Afterlight as an app">Install App</button>
      <div class="pstats">
        <span class="cls-chip" style="--cc:${cls.color}">${cls.name}</span>
        <span class="lvl-chip" title="Guardian level">Lv ${playerLevel(s)}</span>
        <span class="power" title="Light">◆ ${playerPower(s)}</span>
        <span class="glimmer" title="Glimmer">⬡ ${s.glimmer.toLocaleString()}</span>
      </div>
    </header>
    <main id="orbit-main" class="tab-${orbitTab}"></main>`;
  $$('.tab').forEach((b) => b.addEventListener('click', () => { sfx.ui(); orbitTab = b.dataset.tab; renderOrbit(); }));
  $('#brand').addEventListener('click', () => {
    if (net.active && !confirm('Return to the title screen? You will leave your fireteam.')) return;
    sfx.ui();
    if (net.active) leaveFireteam();
    showTitle();
  });
  $('#go-tower').addEventListener('click', goTower);
  $('#install-app').addEventListener('click', async () => {
    const p = G.installPrompt;
    if (!p) return;
    p.prompt();
    await p.userChoice.catch(() => null);
    G.installPrompt = null;
    refreshInstall();
  });
  refreshInstall();
  const main = $('#orbit-main');
  if (orbitTab === 'director') renderDirector(main);
  else if (orbitTab === 'quests') renderQuests(main);
  else if (orbitTab === 'activities') renderActivities(main);
  else if (orbitTab === 'level') renderLevel(main);
  else if (orbitTab === 'rolls') renderRollTracker(main);
  else renderCharScreen(main);
}

// U16b: the Director is a Destiny 1 style star map. Every destination hangs in view; locked ones are silhouettes.
// Click one to fly to it and see its missions, then Launch. The Tower is a node beside Earth.
let dirFocus = null; // null = the whole map, otherwise a LOCATIONS index or 'tower'
const dirId = (f) => (f === 'tower' ? 'tower' : LOCATIONS[f]?.id);

function lockedHint(s, li) {
  return li === 0 ? 'Locked' : esc(towerLockReason(s, li) || CHAPTERS[LOCATIONS[li].id]?.locked || 'Clear the previous destination to unlock.');
}

/** U20a: the Base / Legendary / Ultimate pick (only unlocked tiers show). A fireteam member sees it, but the leader's pick is what launches. */
function tierRowHTML(s, tier) {
  const open = unlockedTiers(s);
  if (open.length < 2) return '';
  const member = net.isClient;
  return `<div class="tier-row" role="group" aria-label="Campaign">${open.map((id) => `<button class="tier-seg ${id === tier ? 'on' : ''} t-${id}" data-tier="${id}" ${member ? 'disabled' : ''}>${CAMPAIGN_TIERS[id].name}</button>`).join('')}${member ? "<small>The fireteam plays the leader's pick</small>" : ''}${open.includes('ultimate') && !overloadUnlocked(s) ? `<small class="tier-hint">${ULTIMATE_HINT}</small>` : ''}</div>`;
}

function renderDirector(main) {
  const s = G.save;
  const tier = selectedTier(s), T = tierOf(tier), clears = tierClears(s, tier); // U20a: Base / Legendary / Ultimate
  G.menu.setMode('director');
  G.menu.director.setup([...LOCATIONS.map((l, i) => ({ id: l.id, loc: l, locked: !isUnlocked(s, i, 0, tier) })), { id: 'tower', loc: TOWER_LOC, locked: false }]);
  if (dirFocus !== null && dirFocus !== 'tower' && !isUnlocked(s, dirFocus, 0, tier)) dirFocus = null;
  G.menu.director.focus(dirFocus === null ? null : dirId(dirFocus));
  const nodeHTML = [...LOCATIONS.map((l, i) => {
    const un = isUnlocked(s, i, 0, tier), done = l.missions.filter((mm) => clears[mm.id]).length;
    return `<button class="dir-node ${un ? '' : 'locked'} ${dirFocus === i ? 'sel' : ''}" data-node="${i}" data-id="${l.id}" ${un ? '' : 'disabled'} title="${un ? '' : lockedHint(s, i)}">
      <span class="dn-label"><b>${un ? l.planetName : 'Locked'}</b><small>${un ? `${l.name}  ·  ${done}/${l.missions.length}` : lockedHint(s, i)}</small></span></button>`;
  }), `<button class="dir-node tower ${dirFocus === 'tower' ? 'sel' : ''}" data-node="tower" data-id="tower"><span class="dn-label"><b>The Tower</b><small>The Last City${dueStop(s) ? '  ·  Quest waiting' : ''}</small></span></button>`].join('');
  let panel = '';
  if (dirFocus === 'tower') {
    const due = dueStop(s);
    panel = `<section class="dir-panel">
      <button class="btn ghost dir-back" id="dir-back">◀ Star map</button>
      <div class="eyebrow">Earth  ·  The Last City</div>
      <h1 class="screen-title">The Tower</h1>
      <p class="desc">${esc(TOWER_LOC.desc)}</p>
      ${due ? `<div class="tower-due"><b>Quest:</b> ${esc(due.text)}.</div>` : ''}
      <div class="launch-row"><div class="power-cmp">Safe ground</div>
        <button id="launch" class="btn primary" ${net.isClient ? 'disabled title="The leader takes the fireteam to the Tower"' : ''}>Land</button></div>
    </section>`;
  } else if (dirFocus !== null) {
    selLoc = dirFocus;
    const loc = LOCATIONS[selLoc];
    const missions = loc.missions;
    if (selMission === null || !isUnlocked(s, selLoc, selMission, tier)) {
      selMission = missions.findIndex((m, mi) => isUnlocked(s, selLoc, mi, tier) && !clears[m.id]);
      if (selMission < 0) selMission = missions.reduce((acc, m, mi) => (isUnlocked(s, selLoc, mi, tier) ? mi : acc), -1);
    }
    const pp = playerPower(s);
    const m = missions[selMission];
    const diff = m ? pp - m.power : 0;
    if (net.isHost && m && (net.sel?.li !== selLoc || net.sel?.mi !== selMission)) setSelection(selLoc, selMission);
    panel = `<section class="dir-panel">
        <button class="btn ghost dir-back" id="dir-back">◀ Star map</button>
        <div class="eyebrow">${CHAPTERS[loc.id]?.title || loc.planetName}  ·  ${loc.planetName}  ·  ${loc.faction}</div>
        <h1 class="screen-title">${loc.name}</h1>
        <p class="desc">${loc.desc}</p>
        ${dueStop(s) ? `<div class="tower-due"><b>Quest:</b> ${esc(dueStop(s).text)}. <button class="btn" id="due-tower" ${net.isClient ? 'disabled' : ''}>Go to the Tower</button></div>` : ''}
        ${tierRowHTML(s, tier)}
        <div class="missions">
          ${missions.map((mm, mi) => {
            const un = isUnlocked(s, selLoc, mi, tier), cl = clears[mm.id];
            return `<button class="mission ${selMission === mi ? 'sel' : ''} ${un ? '' : 'locked'}" data-m="${mi}" ${un ? '' : 'disabled'}>
              <div class="m-top"><span class="m-name">${mm.name}</span><span class="m-power">◆ ${tierPower(mm.power, tier)}</span></div>
              <div class="m-desc">${un ? mm.desc : mi === 0 ? esc(towerLockReason(s, selLoc) || CHAPTERS[loc.id]?.locked || 'Locked.') : `Clear the previous mission${T.over ? ` in ${T.name}` : ''} to unlock.`}</div>
              ${un && selMission === mi && linesFor(mm.id, 'start')[0] ? `<div class="m-ghost"><b>${esc(SPEAKERS[linesFor(mm.id, 'start')[0].who]?.name || '')}</b>  ${esc(linesFor(mm.id, 'start')[0].text)}</div>` : ''}
              <div class="m-foot">${cl ? '<span class="tag done">Cleared</span>' : un ? '<span class="tag new">New</span>' : '<span class="tag">Locked</span>'}
                <span class="m-boss">Boss: ${mm.boss.name}</span></div>
            </button>`;
          }).join('')}
        </div>
        <div class="launch-row">
          <div class="power-cmp">Your Light <b>◆ ${pp}</b>${m && T.over ? `<span class="warn">Enemies ◆ ${tierEnemyLight(tierPower(m.power, tier), tier, combatLight())} (+${T.over})${T.lethal ? '  ·  No revives' : ''}</span>` : m ? (diff < -4 ? `<span class="warn">Underpowered by ${-diff}</span>` : diff >= 0 ? '<span class="ok">Ready</span>' : '<span class="meh">Slightly under</span>') : ''}</div>
          ${net.active ? `${net.isHost && loc.patrol ? '<button id="launch-patrol" class="btn" title="Take the fireteam on patrol">Patrol</button>' : ''}${readyBarHTML()}` : `${loc.patrol ? '<button id="launch-patrol" class="btn" title="Roam the destination: beacons, public events, a Sparrow">Patrol</button>' : ''}<button id="launch" class="btn primary" ${m ? '' : 'disabled'}>Launch</button>`}
        </div>
      </section>`;
  }
  main.innerHTML = `
    <div class="dir-map ${dirFocus === null ? 'overview' : 'focused'}">
      ${nodeHTML}
      ${panel}
      <details class="dir-ft" ${net.active || net.status ? 'open' : ''}><summary>${net.active ? `Fireteam  ·  ${net.members.length}/${net.cap}` : 'Fireteam'}</summary>${fireteamHTML()}</details>
    </div>`;
  const nodes = $$('.dir-node', main);
  G.menu.director.onFrame((list) => {
    const off = main.getBoundingClientRect(); // the map is drawn full-window, the click targets live under the top bar
    const z = parseFloat(getComputedStyle(main.closest('.screen') || main).zoom) || 1; // phones zoom .screen (--ui-zoom): convert window pixels to the zoomed box's own pixels
    for (const n of list) {
      const el = nodes.find((x) => x.dataset.id === n.id);
      if (!el) continue;
      const d = Math.max(28, n.r * 2);
      el.style.cssText = `left:${(n.x - off.left - d / 2) / z}px;top:${(n.y - off.top - d / 2) / z}px;width:${d / z}px;height:${d / z}px`;
      el.classList.toggle('far', n.x < -d || n.x > innerWidth + d);
      // small bodies carry their name underneath, big ones directly over themselves
      el.classList.toggle('small', d < 110);
    }
  });
  nodes.forEach((b) => b.addEventListener('click', () => {
    sfx.ui();
    dirFocus = b.dataset.node === 'tower' ? 'tower' : +b.dataset.node;
    if (dirFocus !== 'tower') { selLoc = dirFocus; selMission = null; }
    renderOrbit();
  }));
  $('#dir-back', main)?.addEventListener('click', () => { sfx.ui(); dirFocus = null; renderOrbit(); });
  $$('.tier-seg', main).forEach((b) => b.addEventListener('click', () => { sfx.ui(); G.save.tier = b.dataset.tier; writeSave(G.save); selMission = null; renderOrbit(); }));
  $$('.mission', main).forEach((b) => b.addEventListener('click', () => { sfx.ui(); selMission = +b.dataset.m; renderOrbit(); }));
  $('#launch', main)?.addEventListener('click', () => {
    initAudio();
    lockPointer();
    if (dirFocus === 'tower') { if (net.active) launchTower(); else startTower(); } else startMission(selLoc, selMission, tier);
  });
  $('#launch-patrol', main)?.addEventListener('click', () => { initAudio(); lockPointer(); if (net.active) launchPatrol(selLoc); else startPatrol(selLoc); });
  $('#due-tower', main)?.addEventListener('click', goTower);
  wireFireteam(main);
}

addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && G.state === 'orbit' && orbitTab === 'activities' && actNode && !lootScreenOpen?.()) { actNode = null; selExo = selDun = null; selBlitz = false; renderOrbit(); return; }
  if (e.code === 'Escape' && G.state === 'orbit' && orbitTab === 'director' && dirFocus !== null && !lootScreenOpen?.()) { dirFocus = null; renderOrbit(); }
});

// U16: the Quests tab. Quests are per Guardian; the campaign cannot be abandoned (other quests can, and are picked up again at the Quest Kiosk in the Tower).
let selQuest = 'campaign';
function renderQuests(main) {
  const s = G.save, rows = questList(s);
  G.menu.setMode('planet');
  G.menu.setLocation(LOCATIONS[selLoc]);
  G.menu.setOffset(4.4);
  const r = rows.find((x) => x.quest.id === selQuest) || rows[0];
  const NPC = { zavala: 'Zavala', ikora: 'Ikora Rey', cayde: 'Cayde-6' };
  main.innerHTML = `
    <div class="director quests">
      <aside class="loc-list">
        <div class="eyebrow">Quests  ·  ${CLASSES[s.classId].name}</div>
        ${rows.map((x) => `<button class="loc ${x.quest.id === r.quest.id ? 'sel' : ''}" data-q="${x.quest.id}">
          <div class="loc-planet">${x.quest.id === 'campaign' ? 'Campaign' : 'Quest'}${x.state === 'dropped' ? '  ·  at the Quest Kiosk' : x.state === 'done' ? '  ·  complete' : ''}</div>
          <div class="loc-name">${esc(x.quest.name)}</div>
          <div class="loc-prog">${esc(x.step)}</div></button>`).join('')}
      </aside>
      <section class="loc-detail">
        <div class="eyebrow">${r.quest.id === 'campaign' ? 'Campaign' : 'Quest'}  ·  ${CLASSES[s.classId].name}</div>
        <h1 class="screen-title">${esc(r.quest.name)}</h1>
        <p class="desc">${esc(r.quest.desc)}</p>
        <div class="q-step"><div class="eyebrow">Current step</div>
          <div class="q-now">${esc(r.step)}</div>
          ${r.place ? `<div class="q-place">${esc(r.place)}${r.npcs?.length ? '  ·  ' + r.npcs.map((n) => NPC[n]).join(', ') : ''}</div>` : ''}
          ${dueStop(s) && r.quest.id === 'campaign' ? '<button class="btn primary" id="q-tower"' + (net.isClient ? ' disabled' : '') + '>Go to the Tower</button>' : ''}
        </div>
        <div class="eyebrow">Progress</div>
        <ul class="q-log">${r.log.length ? r.log.slice().reverse().map((l) => `<li>${esc(l)}</li>`).join('') : '<li>Nothing yet.</li>'}</ul>
        <div class="q-foot">${r.quest.abandonable ? '<button class="btn danger" id="q-abandon">Abandon (hold)</button>' : '<span class="hint">The campaign cannot be abandoned.</span>'}</div>
      </section>
    </div>`;
  $$('.loc', main).forEach((b) => b.addEventListener('click', () => { sfx.ui(); selQuest = b.dataset.q; renderOrbit(); }));
  $('#q-abandon', main)?.addEventListener('click', () => { if (!confirm(`Abandon ${r.quest.name}? You can pick it up again at the Quest Kiosk in the Tower.`)) return; const e = abandonQuest(s, r.quest.id); if (e) alert(e); else { writeSave(s); renderOrbit(); } });
  $('#q-tower', main)?.addEventListener('click', goTower);
}

/**
 * U28: the Activities screen is a set of ops nodes; each opens its own screen. A later node (Crucible Ops) is one more entry here:
 * give it an `id`, a `name` and a one-line `sub`, then list its rows in renderActivities.
 */
export const OPS_NODES = [
  { id: 'vanguard', name: 'Vanguard Ops', sub: 'Mission Blitz  ·  Horde  ·  Endless', color: '#7fd8ff' },
  { id: 'endgame', name: 'Endgame Ops', sub: 'Exotic Missions  ·  Dungeons', color: '#f0c040' },
  { id: 'crucible', name: 'Crucible Ops', sub: 'Control  ·  Bannerfall', color: '#ff6a5a' }, // U25
];

/** The node screen: one round node per ops group, the Fireteam panel beside them. */
function renderOpsNodes(main) {
  main.innerHTML = `
    <div class="director ops">
      <aside class="loc-list"><div class="eyebrow">Activities</div>${fireteamHTML()}</aside>
      <section class="ops-map">
        <div class="eyebrow">Choose an ops node</div>
        <div class="ops-nodes">${OPS_NODES.map((n) => `<button class="ops-node" data-ops="${n.id}" style="--oc:${n.color}"><span class="on-core"></span><span class="on-label"><b>${esc(n.name)}</b><small>${esc(n.sub)}</small></span></button>`).join('')}</div>
      </section>
    </div>`;
  $$('.ops-node', main).forEach((b) => b.addEventListener('click', () => {
    sfx.ui();
    actNode = b.dataset.ops;
    selExo = selDun = null; selBlitz = false;
    if (actNode === 'vanguard') selBlitz = true; else if (actNode !== 'crucible') selExo = exoticList()[0].id; // each node opens on its first entry
    renderOrbit();
  }));
  wireFireteam(main);
}

let selCr = 0; // the picked Crucible mode (an index into CRUCIBLE_MODES)

/** U25: the Crucible node: Control (6v6) and Duel (1v1) on Bannerfall. Solo or with friends (up to 12): humans fill the teams first, AI Guardians fill the rest. */
function renderCrucibleOps(main) {
  const node = OPS_NODES.find((n) => n.id === 'crucible'), mode = CRUCIBLE_MODES[selCr];
  if (net.isHost && (net.sel?.li !== -5 || net.sel?.mi !== selCr)) setSelection(-5, selCr);
  const lobby = net.active, chk = lobby ? launchCheck(net.members, mode.id) : { ok: true };
  const me = net.members.find((m) => m.id === net.myId);
  const teamRow = lobby && mode.id === 'control' ? `<div class="m-foot"><span class="tag">Your team</span>${['blue', 'red'].map((t) => `<button class="btn ${(me?.team || 'blue') === t ? 'primary' : 'ghost'}" data-team="${t}">${t === 'blue' ? 'Blue' : 'Red'}  ·  ${net.members.filter((m) => (m.team || 'blue') === t).length}/${mode.teamSize}</button>`).join('')}</div>` : '';
  const sideNote = lobby && mode.id === 'duel' ? '<div class="m-foot"><span class="tag">The first Guardian in the lobby is Blue, the second Red</span></div>' : '';
  main.innerHTML = `
    <div class="director">
      <aside class="loc-list">
        <button class="btn ghost dir-back" id="ops-back">‹ Ops</button>
        <div class="eyebrow">${esc(node.name)}</div>
        ${CRUCIBLE_MODES.map((m, i) => `<button class="loc ${i === selCr ? 'sel' : ''}" data-cr="${i}"><div class="loc-planet">${m.teamSize} v ${m.teamSize}  ·  Bannerfall</div><div class="loc-name">${esc(m.name)}</div><div class="loc-prog">${m.teamSize === 1 ? 'Rounds, first to ' + DUEL.toWin : 'With AI Guardians'}</div></button>`).join('')}
        ${fireteamHTML()}
      </aside>
      <section class="loc-detail">
        <div class="eyebrow">Crucible  ·  The Last City</div>
        <h1 class="screen-title">${esc(mode.name)}</h1>
        <p class="desc">${esc(mode.desc)}</p>
        <div class="missions">
          <div class="mission sel"><div class="m-top"><span class="m-name">Bannerfall</span><span class="m-power">${mode.teamSize} v ${mode.teamSize}</span></div>
            <div class="m-desc">${mode.id === 'duel' ? 'Two Guardians start at opposite ends of the map and meet in the middle. A kill wins the round; heavy and special ammo crates still appear.' : 'Three zones: A Assembly Hall in the west, B Courtyard under the big wall, C Depot Bay in the east. Humans fill a team first; AI Guardians fill the rest and fight with the same numbers and ammo rules you do.'}</div>
            <div class="m-foot">${mode.id === 'duel' ? `<span class="tag">First to ${DUEL.toWin} rounds</span>` : `<span class="tag">Kills +1 per zone held</span><span class="tag">First to ${CONTROL.scoreLimit}</span>`}<span class="tag exo">XP and a legendary per match</span></div>${teamRow}${sideNote}</div>
          <div class="mission"><div class="m-top"><span class="m-name">Crucible rules</span></div>
            <div class="m-desc">Your Light does not count here: everyone has 100 health plus the shield your Resilience gives. Weapons use their own PvP numbers; special ammo is scarce (a sniper starts with ${SPAWN_AMMO.sniper}), heavy ammo starts empty and arrives in crates. Only here can Guardians hurt each other.</div></div>
        </div>
        <div class="launch-row">
          <div class="power-cmp">${!chk.ok ? `<span class="warn">${esc(chk.why)}</span>` : lobby ? `<span class="ok">Lobby ${net.members.length}/${MAX_CRUCIBLE}  ·  Light does not matter</span>` : '<span class="ok">Light does not matter</span>'}</div>
          ${lobby ? '' : '<button id="launch" class="btn primary">Launch</button>'}
        </div>
        ${lobby ? readyBarHTML() : ''}
      </section>
    </div>`;
  $('#ops-back', main)?.addEventListener('click', () => { sfx.ui(); actNode = null; renderOrbit(); });
  $$('[data-cr]', main).forEach((b) => b.addEventListener('click', () => { sfx.ui(); selCr = Number(b.dataset.cr); renderOrbit(); }));
  $$('[data-team]', main).forEach((b) => b.addEventListener('click', () => { sfx.ui(); setTeam(b.dataset.team); }));
  $('#launch', main)?.addEventListener('click', () => { initAudio(); lockPointer(); launchCrucible(mode.id); });
  wireFireteam(main);
}

function renderActivities(main) {
  const s = G.save;
  G.menu.setMode('planet');
  G.menu.setLocation(LOCATIONS[selLoc]);
  G.menu.setOffset(4.4);
  if (!actNode) { renderOpsNodes(main); return; }
  if (actNode === 'crucible') { renderCrucibleOps(main); return; } // U25
  // a pick from the other node (or none) never shows here
  if (actNode === 'vanguard') { if (selExo || selDun) { selExo = selDun = null; selBlitz = true; } } else { selBlitz = false; if (!selExo && !selDun) selExo = exoticList()[0].id; }
  const node = OPS_NODES.find((n) => n.id === actNode);
  const a = ACTIVITIES[selAct];
  const exo = selExo ? exoticDef(selExo) : null;
  const level = playerLevel(s);
  const dun = selDun ? dungeonDef(selDun) : null;
  const want = selBlitz ? [-4, 0] : dun ? [-3, dungeonList().findIndex((x) => x.id === dun.id)] : exo ? [-2, exoticList().findIndex((x) => x.id === exo.id)] : [-1, selAct];
  if (net.isHost && (net.sel?.li !== want[0] || net.sel?.mi !== want[1])) setSelection(want[0], want[1]);
  const exoRows = exoticList().map((x) => {
    const rec = exoticRecord(s, x.id), un = exoticUnlocked(level, x);
    return `<button class="loc ${selExo === x.id ? 'sel' : ''}${un ? '' : ' locked'}" data-exo="${x.id}">
            <div class="loc-planet">${un ? 'Exotic mission' : esc(exoticLockText(x))}</div><div class="loc-name">${esc(x.name)}</div>
            <div class="loc-prog">${rec.clears ? `Best ${clock(rec.bestTime)}  ·  ${rec.clears} clear${rec.clears === 1 ? '' : 's'}` : un ? 'Not cleared' : 'Locked'}</div></button>`;
  }).join('');
  const exoDetail = () => {
    const rec = exoticRecord(s, exo.id);
    const under = net.active ? net.members.filter((mm) => !exoticUnlocked(mm.level ?? 0, exo)) : []; // U21: the whole fireteam must meet the level gate
    const un = exoticUnlocked(level, exo) && !under.length;
    return `<section class="loc-detail">
        <div class="eyebrow">Exotic Mission  ·  ${esc(exo.kicker)}</div>
        <h1 class="screen-title">${esc(exo.name)}</h1>
        <p class="desc">${esc(exo.desc)}</p>
        <div class="missions">
          <div class="mission sel"><div class="m-top"><span class="m-name">${rec.clears ? `Best time ${clock(rec.bestTime)}` : 'Not cleared'}</span><span class="m-power">${rec.clears} clear${rec.clears === 1 ? '' : 's'}</span></div>
            <div class="m-desc">${rec.clears ? 'Repeat clears drop two legendary items at your Light.' : `First clear: ${esc(exo.reward)}, an exotic you can only earn here.`} The clock is ${clock(exo.timeLimit)} and never adds time. Enemies are ◆ ${exo.enemyLightOver} above your Light.</div>
            <div class="m-foot"><span class="tag">${clock(exo.timeLimit)} limit</span><span class="tag">Respawns restricted</span><span class="tag exo">${esc(exo.reward)}</span></div></div>
          <div class="mission"><div class="m-top"><span class="m-name">Respawns restricted</span></div>
            <div class="m-desc">Solo: a death or a fall restarts the current segment at its checkpoint, with no revive count. Fireteam: nobody respawns on their own; hold E next to a downed teammate to revive them. If everyone goes down, the segment restarts.</div></div>
        </div>
        <div class="launch-row">
          <div class="power-cmp">Your Light <b>◆ ${playerPower(s)}</b>${un ? '<span class="ok">Unlocked</span>' : `<span class="warn">${esc(exoticLockText(exo))}${under.length ? `: ${esc(under.map((mm) => mm.name).join(', '))}` : ''}</span>`}</div>
          ${!un ? '<button class="btn primary" disabled>Locked</button>' : net.active ? readyBarHTML() : '<button id="launch" class="btn primary">Launch</button>'}
        </div>
      </section>`;
  };
  // U23: dungeons. Unlocked per Guardian by clearing the dungeon's campaign mission (any level); the whole fireteam must have it.
  const dunRows = dungeonList().map((x) => {
    const rec = dungeonRecord(s, x.id), un = dungeonUnlocked(s, x);
    return `<button class="loc ${selDun === x.id ? 'sel' : ''}${un ? '' : ' locked'}" data-dun="${x.id}">
            <div class="loc-planet">${un ? 'Dungeon' : 'Locked'}</div><div class="loc-name">${esc(x.name)}</div>
            <div class="loc-prog">${rec.clears ? `Best ${clock(rec.bestTime)}  ·  ${rec.clears} clear${rec.clears === 1 ? '' : 's'}` : un ? 'Not cleared' : esc(dungeonLockText(x))}</div></button>`;
  }).join('');
  const dunDetail = () => {
    const rec = dungeonRecord(s, dun.id);
    const under = net.active ? net.members.filter((mm) => !(mm.dun || []).includes(dun.id)) : [];
    const un = dungeonUnlocked(s, dun) && !under.length;
    return `<section class="loc-detail">
        <div class="eyebrow">Dungeon  ·  ${esc(dun.kicker)}</div>
        <h1 class="screen-title">${esc(dun.name)}</h1>
        <p class="desc">${esc(dun.desc)}</p>
        <div class="missions">
          <div class="mission sel"><div class="m-top"><span class="m-name">${rec.clears ? `Best time ${clock(rec.bestTime)}` : 'Not cleared'}</span><span class="m-power">${rec.clears} clear${rec.clears === 1 ? '' : 's'}</span></div>
            <div class="m-desc">Every boss leaves an Imperial Chest: one weapon or armor piece from a pool found nowhere else, and a small chance at an exotic. Enemies are ◆ ${dun.enemyLightOver} above your Light. No timer.</div>
            <div class="m-foot"><span class="tag">For 1 to 3 Guardians</span><span class="tag">Respawns restricted</span><span class="tag exo">Exclusive loot</span></div></div>
          <div class="mission"><div class="m-top"><span class="m-name">Imperial Favor</span></div>
            <div class="m-desc">Royal Tasters carry the Emperor's chalice. Take it for Favor: only then do the sigils show themselves, and only then may you make an offering. Three wrong offerings and the Emperor takes your life.</div></div>
          <div class="mission"><div class="m-top"><span class="m-name">Respawns restricted</span></div>
            <div class="m-desc">Solo: a death restarts the encounter. Fireteam: nobody respawns on their own; hold ${esc(keyName('interact'))} next to a downed teammate to revive them. If everyone goes down, the encounter restarts.</div></div>
        </div>
        <div class="launch-row">
          <div class="power-cmp">Your Light <b>◆ ${playerPower(s)}</b>${un ? '<span class="ok">Unlocked</span>' : `<span class="warn">${esc(dungeonLockText(dun))}${under.length ? `: ${esc(under.map((mm) => mm.name).join(', '))}` : ''}</span>`}</div>
          ${!un ? '<button class="btn primary" disabled>Locked</button>' : net.active ? readyBarHTML() : '<button id="launch" class="btn primary">Launch</button>'}
        </div>
      </section>`;
  };
  // U28: Mission Blitz, the opening entry of Vanguard Ops
  const bzOpen = blitzUnlocked(s), bzRec = blitzRecord(s);
  const bzRow = `<button class="loc ${selBlitz ? 'sel' : ''}${bzOpen ? '' : ' locked'}" data-blitz="1">
            <div class="loc-planet">${bzOpen ? `${BLITZ_LENGTH} missions` : 'Locked'}</div><div class="loc-name">Mission Blitz</div>
            <div class="loc-prog">${bzOpen ? (bzRec.clears ? `Best ${bzRec.best} of ${BLITZ_LENGTH}  ·  ${bzRec.clears} clear${bzRec.clears === 1 ? '' : 's'}` : bzRec.best ? `Best ${bzRec.best} of ${BLITZ_LENGTH}` : 'No run yet') : esc(BLITZ_LOCKED_HINT)}</div></button>`;
  const bzDetail = () => {
    const under = net.active ? net.members.filter((mm) => !mm.bz) : []; // the whole fireteam needs it open on their account
    const un = bzOpen && !under.length;
    return `<section class="loc-detail">
        <div class="eyebrow">Vanguard Ops  ·  Mission Blitz</div>
        <h1 class="screen-title">Mission Blitz</h1>
        <p class="desc">Five different campaign missions, back to back, on one life. Clear all five for an exotic of your choice.</p>
        <div class="missions">
          <div class="mission sel"><div class="m-top"><span class="m-name">${bzOpen ? (bzRec.best ? `Best run: ${bzRec.best} of ${BLITZ_LENGTH}` : 'No run yet') : 'Locked'}</span><span class="m-power">${bzRec.clears} clear${bzRec.clears === 1 ? '' : 's'}</span></div>
            <div class="m-desc">Each run draws five missions from the whole campaign, never the same one twice. Every mission starts fresh: full health, ammo and super. Each pays its normal Legendary rewards, and the fifth clear pays the run reward.</div>
            <div class="m-foot"><span class="tag">${BLITZ_LENGTH} missions</span><span class="tag">Legendary difficulty</span><span class="tag exo">Exotic of your choice</span></div></div>
          <div class="mission"><div class="m-top"><span class="m-name">No revives</span></div>
            <div class="m-desc">Enemies stand 25 Light above you, always, even if you are under the mission. Legendary density. Any death, yours or a teammate's, ends the run. Leaving ends it too, and runs cannot be resumed.</div></div>
          <div class="mission"><div class="m-top"><span class="m-name">Run reward</span></div>
            <div class="m-desc">Pick one exotic you have not found yet, weapon or armor. If you have found them all, pick one of three exotic armor pieces. Two Guardians add a legendary drop each, three add two. Everyone gets their own loot.</div></div>
        </div>
        <div class="launch-row">
          <div class="power-cmp">Your Light <b>◆ ${playerPower(s)}</b>${un ? '<span class="ok">Unlocked</span>' : `<span class="warn">${esc(BLITZ_LOCKED_HINT)}${under.length ? `: ${esc(under.map((mm) => mm.name).join(', '))}` : ''}</span>`}</div>
          ${!un ? '<button class="btn primary" disabled>Locked</button>' : net.active ? readyBarHTML() : '<button id="launch" class="btn primary">Launch</button>'}
        </div>
      </section>`;
  };
  const actRows = ACTIVITIES.map((x, i) => `<button class="loc ${!selBlitz && !selExo && !selDun && i === selAct ? 'sel' : ''}" data-act="${i}">
            <div class="loc-planet">${x.waves === Infinity ? 'Endless waves' : `${x.waves} waves`}</div><div class="loc-name">${x.name}</div>
            <div class="loc-prog">${x.waves === Infinity ? (s.records?.[x.id] ? `Best: wave ${s.records[x.id]}` : 'No record yet') : 'Exotic at wave 30'}</div></button>`).join('');
  const rows = actNode === 'vanguard' ? `${bzRow}${actRows}` : `<div class="eyebrow loc-head">Exotic Missions</div>${exoRows}<div class="eyebrow loc-head">Dungeons</div>${dunRows}`;
  main.innerHTML = `
    <div class="director">
      <aside class="loc-list">
        <button class="btn ghost dir-back" id="ops-back">‹ Ops</button>
        <div class="eyebrow">${esc(node.name)}</div>
        ${rows}
        ${fireteamHTML()}
      </aside>
      ${selBlitz ? bzDetail() : dun ? dunDetail() : exo ? exoDetail() : `<section class="loc-detail">
        <div class="eyebrow">Activity  ·  Every destination</div>
        <h1 class="screen-title">${a.name}</h1>
        <p class="desc">${a.desc}</p>
        <div class="missions">
          <div class="mission sel"><div class="m-top"><span class="m-name">How it works</span><span class="m-power">◆ ${playerPower(s)}</span></div>
            <div class="m-desc">Fights take place in the boss arenas of every destination, in a random order. Wave ${a.arenaEvery}, ${a.arenaEvery * 2} and ${a.arenaEvery * 3} bring that arena's boss. Each new arena sends denser waves. Enemies scale to your Light and get tougher every wave.</div>
            <div class="m-foot"><span class="tag">Cache every ${a.chestEvery} waves</span><span class="tag">New arena every ${a.arenaEvery} waves</span>${a.waves === Infinity ? '' : '<span class="tag exo">Guaranteed exotic at the end</span>'}</div></div>
          <div class="mission"><div class="m-top"><span class="m-name">Fireteam lives</span></div>
            <div class="m-desc">Solo: 3 revives. Two players share 3 lives, three players share 5. Hold ${esc(keyName('interact'))} next to a downed teammate to revive them for free; after ${18} seconds a life brings them back. If everyone goes down with no lives left, the run ends.</div></div>
        </div>
        <div class="launch-row">
          <div class="power-cmp">Your Light <b>◆ ${playerPower(s)}</b><span class="ok">Scales to you</span></div>
          ${net.active ? readyBarHTML() : '<button id="launch" class="btn primary">Launch</button>'}
        </div>
      </section>`}
    </div>`;
  $$('.loc', main).forEach((b) => b.addEventListener('click', () => { sfx.ui(); if (b.dataset.blitz) { selBlitz = true; selExo = null; selDun = null; } else if (b.dataset.dun) { selDun = b.dataset.dun; selExo = null; selBlitz = false; } else if (b.dataset.exo) { selExo = b.dataset.exo; selDun = null; selBlitz = false; } else { selExo = null; selDun = null; selBlitz = false; selAct = +b.dataset.act; } renderOrbit(); }));
  $('#ops-back', main)?.addEventListener('click', () => { sfx.ui(); actNode = null; selExo = selDun = null; selBlitz = false; renderOrbit(); });
  $('#launch', main)?.addEventListener('click', () => {
    initAudio();
    if (selBlitz) { lockPointer(); launchBlitz(); return; }
    if (dun) { startDungeonFromUi(dun.id); return; }
    if (exo) { startExoticFromUi(exo.id); return; }
    lockPointer();
    startActivity(a.id, newSeed());
  });
  wireFireteam(main);
}

/** Fireteam launch: one segment per Guardian; when the last one readies up, the leader's pick launches. */
function readyBarHTML() {
  const st = readyState(net.members, net.ready, net.sel);
  const me = net.ready.includes(net.myId);
  const pick = !net.sel ? null : net.sel.li === -5 ? CRUCIBLE_MODES[net.sel.mi] : net.sel.li === -4 ? { name: 'Mission Blitz' } : net.sel.li === -3 ? dungeonList()[net.sel.mi] : net.sel.li === -2 ? exoticList()[net.sel.mi] : net.sel.li === -1 ? ACTIVITIES[net.sel.mi] : LOCATIONS[net.sel.li]?.missions[net.sel.mi];
  return `<div class="ready-bar">
    <div class="rb-head"><span>${pick ? `Ready Up  ·  ${esc(pick.name)}` : 'Waiting for the leader to pick'}</span><b>${st.count}/${st.total}</b></div>
    <div class="rb-segs">${net.members.map((mm) => `<span class="rb-seg${net.ready.includes(mm.id) ? ' on' : ''}" style="--nc:${CLASSES[mm.cls]?.color || '#fff'}"><b>${esc(mm.name)}</b><i>${net.ready.includes(mm.id) ? 'Ready' : 'Not ready'}</i></span>`).join('')}</div>
    <button id="ready" class="btn ${me ? '' : 'primary'}" ${net.sel ? '' : 'disabled'}>${me ? 'Cancel' : 'Ready Up'}</button>
  </div>`;
}

function fireteamHTML() {
  if (!net.active) {
    return `<div class="ft">
      <div class="eyebrow">Fireteam</div>
      <label class="ft-lbl" for="ft-name">Your name</label>
      <input id="ft-name" class="ft-in" maxlength="16" value="${esc(profile().name)}" autocomplete="off">
      <button class="btn" id="ft-create">Create Fireteam</button>
      <div class="ft-join"><input id="ft-code" class="ft-in" maxlength="6" placeholder="CODE" autocomplete="off" spellcheck="false" aria-label="Fireteam code"><button class="btn" id="ft-join">Join</button></div>
      ${net.status ? `<div class="ft-status">${esc(net.status)}</div>` : ''}
      <p class="ft-hint">Co-op for up to ${MAX_FIRETEAM}; the Crucible takes up to ${MAX_CRUCIBLE}. Share your code; every player gets their own loot.</p>
    </div>`;
  }
  const sel = !net.sel ? null : net.sel.li === -5 ? CRUCIBLE_MODES[net.sel.mi] : net.sel.li === -4 ? { name: 'Mission Blitz' } : net.sel.li === -3 ? dungeonList()[net.sel.mi] : net.sel.li === -2 ? exoticList()[net.sel.mi] : net.sel.li === -1 ? ACTIVITIES[net.sel.mi] : LOCATIONS[net.sel.li]?.missions[net.sel.mi];
  return `<div class="ft on">
    <div class="eyebrow">Fireteam  ·  ${net.members.length}/${net.cap}</div>
    <button class="ft-code" id="ft-copy" title="Copy the code">${net.code}<span>Copy</span></button>
    <div class="ft-members">${net.members.map((mm) => `<div class="ft-m"><span class="ft-dot" style="background:${CLASSES[mm.cls]?.color || '#fff'}"></span><b>${esc(mm.name)}</b><span>${CLASSES[mm.cls]?.name || ''}  ◆${esc(String(mm.power))}</span>${mm.leader || net.sel?.li === -5 ? `<i${net.sel?.li === -5 ? ` style="color:${mm.team === 'red' ? '#ff6a5a' : '#6ec8ff'}"` : ''}>${[mm.leader ? 'Leader' : '', net.sel?.li === -5 ? (mm.team === 'red' ? 'Red' : 'Blue') : ''].filter(Boolean).join(' · ')}</i>` : ''}</div>`).join('')}</div>
    ${net.isClient ? `<div class="ft-status">${sel ? `Leader picked: ${esc(sel.name)}` : 'Waiting for the leader to pick a mission'}</div>` : '<div class="ft-status">You lead. Pick a mission; it launches when everyone is ready.</div>'}
    <button class="btn ghost" id="ft-leave">Leave Fireteam</button>
  </div>`;
}

function wireFireteam(main) {
  $('#ready', main)?.addEventListener('click', () => { initAudio(); sfx.ui(); setReady(!net.ready.includes(net.myId)); });
  const nameIn = $('#ft-name', main);
  nameIn?.addEventListener('change', () => { G.save.settings.name = nameIn.value.trim().slice(0, 16) || profile().name; writeSave(G.save); });
  const errText = (e) => (e && e.message) || String(e);
  $('#ft-create', main)?.addEventListener('click', async () => {
    if (nameIn) { G.save.settings.name = nameIn.value.trim().slice(0, 16) || profile().name; writeSave(G.save); }
    net.status = 'Creating fireteam…'; renderOrbit();
    try { await createFireteam(profile()); } catch (e) { console.error(e); net.status = errText(e); }
    renderOrbit();
  });
  $('#ft-join', main)?.addEventListener('click', async () => {
    if (nameIn) { G.save.settings.name = nameIn.value.trim().slice(0, 16) || profile().name; writeSave(G.save); }
    const code = $('#ft-code', main).value;
    net.status = 'Joining…'; renderOrbit();
    try { await joinFireteam(code, profile()); } catch (e) { console.error(e); net.status = errText(e); }
    renderOrbit();
  });
  $('#ft-code', main)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#ft-join', main).click(); });
  $('#ft-copy', main)?.addEventListener('click', (e) => {
    const b = e.currentTarget;
    navigator.clipboard?.writeText(net.code).then(() => { b.querySelector('span').textContent = 'Copied'; }).catch(() => { b.querySelector('span').textContent = 'Select & copy'; });
  });
  $('#ft-leave', main)?.addEventListener('click', () => leaveFireteam());
}

function typeLine(it) {
  if (it.kind === 'weapon') return `${ARCHETYPES[it.arch].name}`;
  return `${it.classId ? `${CLASSES[it.classId].name} ` : ''}${slotName(it.slot, it.classId)}`;
}

export function itemCard(it, { equipped = false, selected = false, compact = false } = {}) {
  const rar = RARITIES[rarityIndex(it.rarity)];
  const el = it.kind === 'weapon' ? ELEMENTS[it.element] : null;
  return `<div class="item r-${it.rarity} ${selected ? 'sel' : ''} ${compact ? 'compact' : ''}" data-id="${it.id}" style="--rc:${rar.color}">
    <div class="it-top">${el ? elementIcon(it.element) : ''}<span class="it-name">${esc(it.name)}</span></div>
    <div class="it-sub">${rar.name} ${typeLine(it)}</div>
    <div class="it-power">◆ ${it.power}${it.kind === 'weapon' ? `<span class="ammo-ico" style="--ac:${AMMO[it.slot].color}" title="${AMMO[it.slot].name} ammo"></span>` : ''}</div>
    ${it.isNew ? '<span class="new-dot">New</span>' : ''}${equipped ? '<span class="eq">Equipped</span>' : ''}
  </div>`;
}

// ---------------------------------------------------------------------------
// Character screen (Destiny-style): model in the middle, weapons left, armour right
// ---------------------------------------------------------------------------
let marked = new Set(); // H30d: item ids marked with Shift+F; holding F then dismantles all of them
let flySlot = null, hoverId = null, dismantle = null, vaultOpen = false, modsScreen = null;

const LOCK_ICON = '<svg class="t-lock" viewBox="0 0 16 16" aria-label="Locked"><path d="M5 7V5a3 3 0 0 1 6 0v2h1.2v7H3.8V7zm1.6 0h2.8V5a1.4 1.4 0 0 0-2.8 0z"/></svg>';

function tileHTML(it, equipped = false) {
  const rar = RARITIES[rarityIndex(it.rarity)];
  const weapon = it.kind === 'weapon';
  const art = weapon ? `<img src="${weaponIcon(it)}" alt="" draggable="false">` : armorIcon(it);
  const other = !weapon && it.classId && it.classId !== G.save.classId;
  const low = !canUseRarity(it.rarity, playerLevel(G.save)); // Loot 2.0: above the player's level
  return `<button class="tile r-${it.rarity}${equipped ? ' equipped' : ''}${marked.has(it.id) ? ' marked' : ''}${other ? ' other-class' : ''}${low ? ' lvl-low' : ''}" data-id="${it.id}" style="--rc:${rar.color}" aria-label="${esc(it.name)}">
    ${art}${other ? `<span class="t-cls">${CLASSES[it.classId].name}</span>` : ''}${low ? `<span class="t-lvl">Lv ${RARITY_GATE[it.rarity]}</span>` : ''}
    ${weapon ? `${elementIcon(it.element, 'el-ico t-el')}<span class="t-ammo ammo-ico" style="--ac:${AMMO[it.slot].color}"></span>` : ''}
    <span class="t-power">${it.power}</span>${it.isNew ? '<i class="t-new"></i>' : ''}${it.locked ? LOCK_ICON : ''}
  </button>`;
}

// ---------------------------------------------------------------------------
// Level: XP progress and the reward track
// ---------------------------------------------------------------------------
function renderLevel(main) {
  const s = G.save;
  G.menu.setMode('planet');
  const info = levelInfo(s.progression.xp);
  const node = (L) => {
    const kind = rewardAt(L), state = rewardState(s, L);
    const subs = subclassesUnlockedAt(L).filter((x) => x.classId === s.classId); // U22: two Darkness subclasses unlock together at 28
    const sub = subs[0];
    const build = buildUnlocksAt(L, s.classId)[0]; // an aspect or fragment that unlocks here
    const reached = info.level >= L;
    let icon = '', label = '';
    if (kind) { const r = RARITIES[rarityIndex(kind)]; icon = `<i class="lt-engram" style="--rc:${r.color}"></i>`; label = r.name; } // the best rarity usable at that level
    else if (sub) { icon = subclassIcon(CLASSES[s.classId].subclasses[sub.subId].color); label = subs.map((x) => x.name).join(' and '); }
    else if (build) {
      const color = build.type === 'fragment' ? ELEMENTS[build.element].color : CLASSES[s.classId].subclasses[build.sub].color;
      icon = abilityIcon(build.type, build.id, color);
      label = `${{ aspect: 'Aspect', fragment: 'Fragment', super: 'Super' }[build.type]}: ${build.name}`;
    }
    const mods = L === MODS_LEVEL ? [] : modsUnlockedAt(L).map((id) => MODS[id]);
    if (L === MODS_LEVEL) { if (!icon) { icon = abilityIcon('fragment', 'mods', '#cdb6ff'); label = 'Armor Mods'; } else label += '<br>+ Armor Mods'; }
    else if (mods.length) { const t = mods.map((m) => m.name).join(', '); if (!icon) { icon = abilityIcon('fragment', mods[0].id, '#cdb6ff'); label = `Mod: ${t}`; } else label += `<br>+ Mod: ${t}`; }
    const unlock = sub || build || mods.length || L === MODS_LEVEL;
    const cls = ['lt-node', reached ? 'reached' : '', L === info.level ? 'current' : '', state ? `r-${state}` : '', kind || unlock ? 'has' : ''].join(' ');
    const action = state === 'ready' ? `<button class="btn primary lt-claim" data-l="${L}">Claim</button>`
      : state === 'claimed' ? '<span class="lt-done">Claimed</span>'
      : unlock && reached ? '<span class="lt-done">Unlocked</span>' : '';
    return `<div class="${cls}"><div class="lt-l">${L}</div><div class="lt-r">${icon}</div><div class="lt-label">${label}</div>${action}</div>`;
  };
  const third = Object.keys(CLASSES[s.classId].subclasses).filter((id) => !DARK_ELEMENTS.includes(CLASSES[s.classId].subclasses[id].element)).map((id) => subclassLevel(s.classId, id)).reduce((a, b) => Math.max(a, b), 1);
  main.innerHTML = `
    <div class="lvl">
      <div class="lvl-head">
        <div><div class="eyebrow">Guardian Level</div><div class="lvl-big">${info.level}<small>/ ${LEVEL_CAP}</small></div></div>
        <div class="lvl-xp">${info.max ? '<b>Max level</b>' : `<div class="xp-track big"><div class="xp-fill" style="width:${((info.into / info.need) * 100).toFixed(1)}%"></div></div>
          <div class="lvl-xp-t">${info.into.toLocaleString()} / ${info.need.toLocaleString()} XP to level ${info.level + 1}</div>`}</div>
        <p class="desc">Earn XP from every kill, mission and cache. An engram every three levels in the best rarity you can use there (Rares from 5, Legendaries from 10), Exotics at 20 and 40, your third subclass at level ${third}, then new supers, its last aspect and new fragments, and your Stasis and Strand subclasses at level ${DARK_UNLOCK}. Item rewards wait here until you claim them.</p>
      </div>
      <div class="lt-track" id="lt-track">${Array.from({ length: LEVEL_CAP }, (_, i) => node(i + 1)).join('')}</div>
    </div>`;
  const track = $('#lt-track', main);
  const cur = track.querySelector('.lt-node.current');
  if (cur) track.scrollLeft = cur.offsetLeft - track.clientWidth / 2 + cur.clientWidth / 2;
  track.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { track.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  $$('.lt-claim', main).forEach((b) => b.addEventListener('click', () => {
    const res = claimLevelReward(s, +b.dataset.l);
    if (res.error) { sfx.denied(); orbitNotice(res.error); return; }
    sfx.engram(rarityIndex(res.item.rarity));
    orbitNotice(`Acquired ${res.item.name}  ·  ${RARITIES[rarityIndex(res.item.rarity)].name}`);
    const left = track.scrollLeft;
    renderOrbit();
    $('#lt-track').scrollLeft = left;
  }));
}

let charView = 'gear'; // U35: Gear (the slots), Artifact, or Loadouts
function setCharView(v) { charView = v; renderCharScreen($('#orbit-main')); }
function renderCharScreen(main) {
  if (charView !== 'gear') {
    G.menu.setMode('character', G.save.classId, activeKit(G.save).element, wornAppearance(G.save));
    (charView === 'artifact' ? renderArtifactView : renderLoadoutsView)(main, () => renderCharScreen(main));
    wireStrip(main, setCharView);
    return;
  }
  const s = G.save;
  const cls = activeKit(s);
  const el = ELEMENTS[cls.element];
  G.menu.setMode('character', s.classId, cls.element, wornAppearance(s));
  const shader = shaderFor(s.shaders, s.classId);
  setArmorIconContext(s.classId, cls.element, shader);
  const worn = ARMOR_SLOTS.map((sl) => getEquipped(s, sl)).filter(Boolean);
  const sets = Object.entries(setCounts(worn)).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2); // set progress worth showing
  const slot = (sl) => {
    const it = getEquipped(s, sl);
    const hasNew = s.inventory.some((i) => i.slot === sl && i.isNew && usableBy(i, s.classId));
    return `<div class="cs-slot" data-slot="${sl}"><div class="cs-label">${slotName(sl, s.classId)}${hasNew ? '<i class="dot"></i>' : ''}</div>${it ? tileHTML(it, true) : '<div class="tile empty"></div>'}</div>`;
  };
  main.innerHTML = `
    <div class="cs">
      ${viewStrip('gear')}
      <div class="cs-head">
        <div class="cs-class" style="color:${cls.color}">${cls.name}</div>
        <div class="cs-sub">${cls.subclass}  ·  ${el.name}</div>
      </div>
      <div class="cs-power"><span class="pw">◆</span>${playerPower(s)}<small>Light</small></div>
      <div class="cs-col left">
        <div class="cs-row">
          <div class="cs-slot" data-slot="shader"><div class="cs-label">Shader</div><button class="tile shader-tile" id="cs-shader" aria-label="Shader: ${shader ? esc(SHADERS[shader].name) : 'none'}" title="${shader ? esc(SHADERS[shader].name) : 'No shader'}">${shaderSwatch(shader)}</button></div>
          <div class="cs-slot"><div class="cs-label">Subclass</div><button class="tile subclass" id="cs-sub" style="--rc:${el.color}" aria-label="Subclass">${subclassIcon(el.color)}</button></div>
        </div>
        ${WEAPON_SLOTS.map(slot).join('')}
      </div>
      <div class="cs-stage" id="cs-stage" title="Drag to rotate"></div>
      <div class="cs-col right">${ARMOR_SLOTS.map(slot).join('')}
        ${sets.length ? `<div class="cs-sets">${sets.map(([id, n]) => `<div class="cs-set${n >= SET_PIECES ? ' on' : ''}" title="${esc(`${SETS[id].bonus.name}: ${SETS[id].bonus.desc}`)}"><b>${SETS[id].name}</b><span>${Math.min(n, 4)} / 4</span></div>`).join('')}</div>` : ''}
      </div>
      <div class="cs-foot">
        <span>⬡ ${s.glimmer.toLocaleString()}</span>
        ${G.invOpen ? '' : '<button class="btn cs-vault-btn cs-switch" id="cs-switch" title="Choose another Guardian">⇄ Characters</button>'}
        <button class="btn cs-vault-btn" id="cs-vault-btn">Vault <small>${s.vault.length} / ${VAULT_CAP}</small></button>
        <button class="btn cs-vault-btn" id="cs-coll-btn" title="Every exotic you have found">Collection</button>
        <span class="cs-auto" title="Weapon and armor drops of these rarities are dismantled into glimmer automatically">Auto-dismantle
          ${['common', 'uncommon', 'rare', 'legendary'].map((r) => `<button class="cs-auto-t ${s.settings.autoDismantle?.[r] ? 'on' : ''}" data-r="${r}" style="--rc:${RARITIES[rarityIndex(r)].color}">${{ common: 'White', uncommon: 'Green', rare: 'Blue', legendary: 'Legendary' }[r]}</button>`).join('')}</span>
        ${overloadUnlocked(s) ? `<button class="cs-overload ${overloadOn(s) ? 'on' : ''}" id="cs-overload" role="switch" aria-checked="${overloadOn(s)}" title="${OVERLOAD_NAME}: equip any number of exotic weapons and armor"><i></i><span>${OVERLOAD_NAME}</span><b>${overloadOn(s) ? 'ON' : 'OFF'}</b></button>` : ''}
        ${G.invOpen ? '' : '<button class="btn danger cs-reset" id="cs-reset">Reset Character</button>'}
        <span class="hint">Click a slot to swap  ·  Hover for details  ·  Right-click a weapon to inspect  ·  Hold <kbd>F</kbd> to dismantle  ·  <kbd>Shift</kbd>+<kbd>F</kbd> to mark items, then hold <kbd>F</kbd> to dismantle every marked one  ·  <kbd>Shift</kbd>+Click to infuse</span>
      </div>
      <button class="cs-mods-arrow" id="cs-mods-btn" title="${playerLevel(s) < MODS_LEVEL ? `Armor stats (mods unlock at level ${MODS_LEVEL})` : 'Armor stats and mods'}"><span>${playerLevel(s) < MODS_LEVEL ? 'Stats' : 'Mods'}</span><i>❯</i></button>
      <div class="cs-fly hidden" id="cs-fly"></div>
      <div class="cs-tip hidden" id="cs-tip"></div>
      <div class="cs-panel hidden" id="cs-panel"></div>
      <div class="cs-vault hidden" id="cs-vault"></div>
    </div>`;

  const root = $('.cs', main);
  root.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-id]');
    if (t) showTip(t); else if (!e.target.closest('#cs-tip')) hideTip();
  });
  root.addEventListener('mouseleave', hideTip);
  root.addEventListener('mousedown', (e) => { if (e.button === 1 && e.target.closest('.tile[data-id]')) e.preventDefault(); }); // no autoscroll on a middle click
  root.addEventListener('auxclick', (e) => { // U15: middle click locks or unlocks a weapon or armor piece
    if (e.button !== 1) return;
    const t = e.target.closest('.tile[data-id]');
    if (!t) return;
    e.preventDefault();
    const now = toggleLock(s, t.dataset.id);
    if (now === null) return;
    sfx.ui();
    t.querySelector('.t-lock')?.remove();
    if (now) t.insertAdjacentHTML('beforeend', LOCK_ICON);
    showTip(t);
  });
  root.addEventListener('contextmenu', (e) => {
    const t = e.target.closest('.tile[data-id]');
    if (!t) return;
    e.preventDefault();
    const it = getItem(s, t.dataset.id) || s.vault.find((i) => i.id === t.dataset.id);
    if (it?.kind === 'weapon') { hideTip(); openInspect(it); }
  });
  root.addEventListener('click', (e) => {
    if (e.target.closest('#cs-vault')) return; // the vault handles its own clicks
    if (e.target.closest('#cs-overload')) { // U20b: the Ultimate reward's switch (the button only exists once it is unlocked)
      const changed = setOverload(s, !overloadOn(s));
      sfx.engram(overloadOn(s) ? 4 : 1);
      if (changed) orbitNotice(`${OVERLOAD_NAME} off: ${changed} extra exotic${changed === 1 ? '' : 's'} unequipped`);
      closeFly(); renderOrbit();
      return;
    }
    const opt = e.target.closest('.sh-opt');
    if (opt) {
      if (opt.classList.contains('locked')) { sfx.denied(); orbitNotice('Shaders drop from mission caches.'); return; }
      const err = applyShader(s, opt.dataset.sh || null);
      if (err) { sfx.denied(); orbitNotice(err); return; }
      sfx.engram(1); flySlot = null; renderOrbit();
      return;
    }
    const t = e.target.closest('.tile');
    if (e.target.closest('#cs-sub')) { if (G.invOpen) { sfx.denied(); orbitNotice('Change your subclass in Orbit.'); return; } openSubclass(); return; }
    if (e.target.closest('#cs-shader')) { toggleFly('shader', e.target.closest('#cs-shader')); return; }
    if (t && t.dataset.id) {
      const it = getItem(s, t.dataset.id);
      if (t.closest('.cs-slot') && !e.shiftKey) { toggleFly(it.slot, t); return; } // U20a, H27: Shift+Click infuses equipped armor and weapons in place
      if (e.shiftKey) { if (infuseItem(s, it.id)) { sfx.engram(3); flySlot = null; renderOrbit(); } else sfx.denied(); return; }
      const blocker = equipItem(s, it.id);
      if (typeof blocker === 'string') { sfx.denied(); orbitNotice(blocker); return; }
      if (blocker) { sfx.denied(); orbitNotice(`Swap out ${blocker.name} first: only one exotic ${blocker.kind === 'weapon' ? 'weapon' : 'armor piece'} at a time.`); return; }
      sfx.engram(1);
      flySlot = null;
      renderOrbit();
      return;
    }
    if (!e.target.closest('#cs-fly') && !e.target.closest('#cs-panel')) closeFly();
  });
  $('#cs-mods-btn', main).addEventListener('click', () => {
    sfx.ui(); closeFly(); closeVault();
    modsScreen = openMods(root, () => { /* stats refresh when the screen closes */ }, () => { modsScreen = null; renderOrbit(); });
  });
  if (s.armorNote) {
    orbitNotice(`Armor 2.0: perks are now mods and armor has six stats.${s.armorNote.dropped ? ` ${s.armorNote.dropped} perk${s.armorNote.dropped > 1 ? 's' : ''} did not fit their piece and were removed (the mods are yours to socket from level ${MODS_LEVEL}).` : ''}`);
    delete s.armorNote; writeSave(s);
  }
  $('#cs-switch', main)?.addEventListener('click', () => { sfx.ui(); closeFly(); closeVault(); showCharacterSelect(true); });
  $('#cs-vault-btn', main).addEventListener('click', () => { sfx.ui(); closeFly(); vaultOpen = true; renderVault(); });
  $('#cs-coll-btn', main).addEventListener('click', () => { closeFly(); closeVault(); openCollection(); });
  $$('.cs-auto-t', main).forEach((b) => b.addEventListener('click', () => {
    const set = (s.settings.autoDismantle = s.settings.autoDismantle || {});
    set[b.dataset.r] = !set[b.dataset.r];
    writeSave(s);
    sfx.ui();
    b.classList.toggle('on', set[b.dataset.r]);
  }));
  $('#cs-reset', main)?.addEventListener('click', (ev) => {
    const b = ev.currentTarget;
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Click again: delete gear and progress'; return; }
    resetSave();
    G.save = null;
    selLoc = null; selMission = null;
    showClassSelect();
  });
  // drag the stage to turn the character
  const stage = $('#cs-stage', main);
  let dragX = null;
  stage.addEventListener('pointerdown', (e) => { dragX = e.clientX; stage.setPointerCapture(e.pointerId); closeFly(); });
  stage.addEventListener('pointermove', (e) => { if (dragX === null) return; G.menu.rotateChar((e.clientX - dragX) * 0.012); dragX = e.clientX; });
  stage.addEventListener('pointerup', () => { dragX = null; });
  if (flySlot) { const anchor = $(`.cs-slot[data-slot="${flySlot}"] .tile`, main); if (anchor) openFly(flySlot, anchor); }
  if (vaultOpen) renderVault();
  wireStrip(main, setCharView);
}

// Vault: click an item to move it between the character and the vault
const SLOT_ORDER = [...WEAPON_SLOTS, ...ARMOR_SLOTS];
const vaultSort = (a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot) || rarityIndex(b.rarity) - rarityIndex(a.rarity) || b.power - a.power;

function renderVault() {
  const s = G.save, v = $('#cs-vault');
  if (!v) return;
  const mine = s.inventory.filter((i) => !isEquipped(s, i)).sort(vaultSort);
  const stored = [...s.vault].sort(vaultSort);
  const grid = (items, empty) => (items.length ? `<div class="vault-grid">${items.map((it) => tileHTML(it)).join('')}</div>` : `<div class="fly-empty">${empty}</div>`);
  v.innerHTML = `
    <div class="vault-head"><div class="sp-title">Vault</div><button class="sp-x" id="vault-close" aria-label="Close vault">✕</button></div>
    <div class="vault-cols">
      <section class="vault-col" data-side="char"><div class="fly-head">Character</div>
        ${grid(mine, 'Nothing unequipped to store. Equipped gear stays on your character.')}</section>
      <section class="vault-col" data-side="vault"><div class="fly-head">Vault<span>${s.vault.length} / ${VAULT_CAP}</span></div>
        ${grid(stored, 'The vault is empty. Click gear on the left to store it here.')}</section>
    </div>
    <div class="vault-hint">Click an item to move it to the other side</div>`;
  v.classList.remove('hidden');
  $('#vault-close', v).addEventListener('click', closeVault);
  $$('.tile[data-id]', v).forEach((t) => t.addEventListener('click', () => {
    const toChar = !!t.closest('[data-side="vault"]');
    const err = toChar ? fromVault(s, t.dataset.id) : toVault(s, t.dataset.id);
    hideTip();
    if (err) { sfx.denied(); orbitNotice(err); return; }
    sfx.engram(1);
    renderOrbit(); // counts in the footer change too; reopens the vault
  }));
}

function closeVault() {
  vaultOpen = false;
  hideTip();
  $('#cs-vault')?.classList.add('hidden');
}

function toggleFly(sl, anchor) {
  sfx.ui();
  if (flySlot === sl) { closeFly(); return; }
  openFly(sl, anchor);
}

function openFly(sl, anchor) {
  const s = G.save;
  flySlot = sl;
  const fly = $('#cs-fly');
  if (sl === 'shader') fly.innerHTML = shaderFlyHTML(s);
  else {
    const items = s.inventory.filter((i) => i.slot === sl && !isEquipped(s, i) && usableBy(i, s.classId))
      .sort((a, b) => b.power - a.power || rarityIndex(b.rarity) - rarityIndex(a.rarity));
    fly.innerHTML = `<div class="fly-head">${slotName(sl, s.classId)}<span>${items.length}</span></div>
      ${items.length ? `<div class="fly-grid">${items.map((it) => tileHTML(it)).join('')}</div>` : '<div class="fly-empty">Nothing else for this slot yet. Engrams drop from enemies and boss caches.</div>'}`;
  }
  fly.classList.remove('hidden');
  const r = anchor.getBoundingClientRect(), host = $('.cs').getBoundingClientRect();
  const left = anchor.closest('.cs-col').classList.contains('left');
  const fw = fly.offsetWidth, fh = fly.offsetHeight;
  let x = left ? r.right + 14 : r.left - fw - 14;
  let y = r.top;
  x = clamp(x, host.left + 8, host.right - fw - 8);
  y = clamp(y, host.top + 8, host.bottom - fh - 8);
  fly.style.left = `${x - host.left}px`;
  fly.style.top = `${y - host.top}px`;
  $$('.cs-slot').forEach((n) => n.classList.toggle('open', n.dataset.slot === sl));
}

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
/** A shader as a swatch: armor, trim and cloth colors. null = the armor's own colors. */
function shaderSwatch(id) {
  if (!id) return '<span class="sh-sw none"><i></i></span>';
  const c = SHADERS[id].colors;
  return `<span class="sh-sw" style="--a:${hex(c.armor)};--t:${hex(c.trim)};--c:${hex(c.cloth)}"><i></i></span>`;
}

function shaderFlyHTML(s) {
  const cur = shaderFor(s.shaders, s.classId), owned = s.shaders.owned;
  const opt = (id) => {
    const have = id === null || owned.includes(id), on = id === cur;
    const name = id ? (have ? SHADERS[id].name : 'Not found yet') : 'Default';
    return `<button class="sh-opt${on ? ' on' : ''}${have ? '' : ' locked'}" data-sh="${id || ''}" title="${esc(name)}">${have ? shaderSwatch(id) : '<span class="sh-sw lock">?</span>'}<small>${esc(name)}</small></button>`;
  };
  return `<div class="fly-head">Shader<span>${owned.length} / ${SHADER_IDS.length}</span></div>
    <div class="sh-grid">${[null, ...SHADER_IDS].map(opt).join('')}</div>
    <div class="fly-note">Recolors all of your ${CLASSES[s.classId].name}'s armor. Shaders drop from mission caches.</div>`;
}

function closeFly() {
  flySlot = null;
  hideTip();
  $('#cs-fly')?.classList.add('hidden');
  $$('.cs-slot').forEach((n) => n.classList.remove('open'));
}

export function tipHTML(it, side) { // U27: the Postmaster (tower-ui.js) shows this tooltip too (side 'postmaster')
  const s = G.save;
  const rar = RARITIES[rarityIndex(it.rarity)];
  const eq = getEquipped(s, it.slot);
  const equipped = eq === it;
  const cmp = side === 'boon' ? null : !equipped && eq ? eq : null; // H37: a boon offer's roll is shown on its own, not against your own gear
  const delta = (a, b, invert = false) => {
    if (!cmp) return '';
    const d = invert ? b - a : a - b;
    if (Math.abs(d) < 0.005) return '';
    return `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${Number.isInteger(d) ? d : d.toFixed(1)}</span>`;
  };
  let body = '';
  if (it.kind === 'weapon') {
    const A = weaponHandling(it), st = it.stats, el = ELEMENTS[it.element], am = AMMO[it.slot], fr = frameDef(it);
    const cs = cmp && cmp.arch === it.arch ? cmp.stats : null;
    const row = (label, v, max, txt, cv, inv) => `<div class="tt-stat"><span>${label}</span><i><em style="width:${clamp((v / max) * 100, 3, 100)}%"></em></i><b>${txt}${cs ? delta(v, cv, inv) : ''}</b></div>`;
    body += `<div class="tt-top"><div class="tt-pow">${it.power}${cmp ? delta(it.power, cmp.power) : ''}</div><div class="tt-tags"><span class="tt-el" style="color:${el.color}">${elementIcon(it.element)}${el.name}</span><span class="ammo-chip" style="--ac:${am.color}"><span class="ammo-ico"></span>${am.name}</span></div></div>`;
    body += '<div class="tt-stats">';
    const B = ARCHETYPES[it.arch], bp = B.pellets || 1, pel = A.pellets || 1; // bars scale to the family, not the archetype
    body += row('Impact', st.dmg * pel, B.dmg * bp * 1.6, Math.round(st.dmg) + (pel > 1 ? `×${pel}` : ''), cs && cs.dmg * (weaponHandling(cmp).pellets || 1));
    body += B.mode === 'draw' ? row('Draw Time', Math.round(A.draw.t * 1000), 1600, `${Math.round(A.draw.t * 1000)} ms`) : row('Rate of Fire', st.rpm, B.rpm * 1.6, `${st.rpm}`, cs && cs.rpm);
    body += row('Magazine', st.mag, B.mag * 1.6, st.mag, cs && cs.mag);
    body += row('Reload', 1 / st.reload, (1 / B.reload) * 1.6, `${st.reload.toFixed(1)}s`, cs && 1 / cs.reload);
    body += row('Range', st.range, B.range * 1.6, `${st.range}m`, cs && cs.range);
    body += '</div>';
    if (fr) body += `<div class="tt-frame"><span>Archetype</span><b>${fr.name}</b><em>${fr.desc}</em></div>`;
    const sg = sightFor(it); if (sg.ret) body += `<div class="tt-frame"><span>Sight</span><b>${sg.name}</b><em>${sg.desc}</em></div>`; // U31
    const perks = [];
    for (const xp of it.exoticPerks || (it.exotic ? [it.exotic] : [])) {
      const d = EXOTIC_PERKS[xp] || PERKS[xp];
      if (d) perks.push(`<div class="tt-perk exo"><i></i><div><b>${d.name}</b><span>${d.desc}</span></div></div>`);
    }
    for (const p of it.perks) perks.push(`<div class="tt-perk"><i></i><div><b>${PERKS[p].name}</b><span>${PERKS[p].desc}</span></div></div>`);
    if (perks.length) body += `<div class="tt-perks">${perks.join('')}</div>`;
    if (it.flavor) body += `<div class="tt-flavor">${esc(it.flavor)}</div>`;
  } else {
    const st = it.stats, c = cmp ? cmp.stats : null;
    body += `<div class="tt-top"><div class="tt-pow">${it.power}${cmp ? delta(it.power, cmp.power) : ''}</div><div class="tt-tags"><span>${slotName(it.slot, it.classId)}</span></div></div><div class="tt-stats">`;
    for (const k of STAT_KEYS) {
      body += `<div class="tt-stat"><span>${STATS[k].name}</span><i><em style="width:${clamp((st[k] / 20) * 100, 3, 100)}%"></em></i><b>${st[k]}${c ? delta(st[k], c[k]) : ''}</b></div>`;
    }
    const sum = (o) => STAT_KEYS.reduce((n, k) => n + (o[k] || 0), 0);
    body += `<div class="tt-stat total"><span>Total</span><i></i><b>${sum(st)}${c ? delta(sum(st), sum(c)) : ''}</b></div></div>`;
    if (it.set && SETS[it.set] && it.rarity !== 'exotic') {
      const set = SETS[it.set], n = setCounts(ARMOR_SLOTS.map((sl) => getEquipped(s, sl)).filter(Boolean))[it.set] || 0;
      body += `<div class="tt-set${n >= SET_PIECES ? ' on' : ''}"><span>${esc(set.name)} set  ·  ${set.dest}  ·  ${Math.min(n, 4)} / 4 equipped</span><b>${esc(set.bonus.name)}</b><em>${esc(set.bonus.desc)}${n >= SET_PIECES ? '' : ` Equip ${SET_PIECES} pieces of this set.`}</em></div>`;
    }
    const spirits = spiritEntries(it); // U27: exotic class item: two Spirit perks, live only on a Prismatic subclass
    if (spirits.length) {
      body += `<div class="tt-perks">${spirits.map((e) => `<div class="tt-perk exo"><i></i><div><b>${esc(e.title)}</b><span>${esc(e.name)}: ${esc(e.desc)}</span></div></div>`).join('')}</div>`;
      body += activeKit(s).prismatic ? '' : '<div class="tt-note warn">Inactive: requires Prismatic. On any other subclass this item gives stats only.</div>';
    }
    const xp = it.rarity === 'exotic' && EXOTIC_ARMOR_PERKS[it.name];
    if (xp) body += `<div class="tt-perks"><div class="tt-perk exo"><i></i><div><b>${xp.name}</b><span>${xp.desc}</span></div></div></div>`;
    const lv = playerLevel(s), live = activeMods(it, lv);
    const socketed = (it.mods || []).filter(Boolean);
    if (socketed.length) body += `<div class="tt-perks">${socketed.map((id) => `<div class="tt-perk${live.includes(id) ? '' : ' idle'}"><i></i><div><b>${MODS[id].name}</b><span>${live.includes(id) ? MODS[id].desc : lv < MODS_LEVEL ? `Unlocks at level ${MODS_LEVEL}.` : 'Not active (locked or over energy).'}</span></div></div>`).join('')}</div>`;
    body += `<div class="tt-note">Mods ${energyUsed(it.mods)} / ${energyCap(it)} energy${lv < MODS_LEVEL ? `  ·  unlock at level ${MODS_LEVEL}` : ''}</div>`;
    if (it.rarity === 'exotic' && !overloadOn(s)) body += '<div class="tt-note">Only one exotic armor piece can be equipped.</div>';
    if (!usableBy(it, s.classId)) body += `<div class="tt-note">Only a ${CLASSES[it.classId].name} can wear this.</div>`;
  }
  if (it.kind === 'weapon' && it.rarity === 'exotic' && !overloadOn(s)) {
    body += '<div class="tt-note">Only one exotic weapon can be equipped.</div>';
  }
  if (side !== 'boon' && !canUseRarity(it.rarity, playerLevel(s))) body += `<div class="tt-note warn">Requires level ${RARITY_GATE[it.rarity]}. ${LEVEL_TOO_LOW}</div>`;
  const inf = infuseInfo(s, it);
  const lockLine = `<span>Middle-click: ${it.locked ? 'Unlock' : 'Lock'}</span>`;
  const foot = side === 'boon' ? ''
    : side === 'postmaster' ? `<div class="tt-foot"><span>Click: Take it</span></div>`
    : side === 'vault' ? `<div class="tt-foot"><span>Click: Move to character</span>${lockLine}</div>`
    : side === 'char' ? `<div class="tt-foot"><span>Click: Move to vault</span>${lockLine}<span>${it.locked ? 'Locked: unlock to dismantle' : `Hold <kbd>F</kbd>: Dismantle (+⬡${dismantleValue(it)})`}</span><i class="tt-hold"><em></em></i></div>`
    : equipped
    ? `<div class="tt-foot">Equipped${lockLine}${inf.possible ? `<span>Shift+Click: Infuse to ◆${inf.target} (⬡${inf.cost})</span>` : ''}</div>`
    : `<div class="tt-foot"><span>Click: Equip</span>${it.kind === 'weapon' ? '<span>Right-click: Inspect</span>' : ''}${lockLine}<span>${it.locked ? 'Locked: unlock to dismantle' : `Hold <kbd>F</kbd>: Dismantle (+⬡${dismantleValue(it)})`}</span>${inf.possible ? `<span>Shift+Click: Infuse to ◆${inf.target} (⬡${inf.cost})</span>` : ''}<i class="tt-hold"><em></em></i></div>`;
  return `<div class="tt-head r-${it.rarity}" style="--rc:${rar.color}"><div class="tt-name">${esc(it.name)}</div><div class="tt-type">${rar.name} ${typeLine(it)}</div></div><div class="tt-body">${body}</div>${foot}`;
}

function showTip(tile) {
  const side = tile.closest('.vault-col')?.dataset.side; // 'char' or 'vault' inside the vault
  const it = side === 'vault' ? G.save.vault.find((i) => i.id === tile.dataset.id) : getItem(G.save, tile.dataset.id);
  if (!it) return;
  hoverId = side === 'vault' ? null : it.id; // vaulted items can't be dismantled from here
  if (it.isNew && !tile.closest('.cs-slot')) { it.isNew = false; writeSave(G.save); tile.querySelector('.t-new')?.remove(); }
  const tip = $('#cs-tip');
  tip.innerHTML = tipHTML(it, side);
  tip.classList.remove('hidden');
  const r = tile.getBoundingClientRect(), host = $('.cs').getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = r.right + 12;
  if (x + tw > host.right - 8) x = r.left - tw - 12;
  const y = clamp(r.top, host.top + 8, host.bottom - th - 8);
  tip.style.left = `${Math.max(host.left + 8, x) - host.left}px`;
  tip.style.top = `${y - host.top}px`;
}

function hideTip() {
  hoverId = null;
  cancelDismantle();
  $('#cs-tip')?.classList.add('hidden');
}

/** H30d: Shift+F on the hovered item marks it for mass dismantle (again to unmark). Equipped and locked items cannot be marked. */
function toggleMark() {
  const it = hoverId && getItem(G.save, hoverId);
  if (!it) return;
  if (isEquipped(G.save, it) || it.locked) { sfx.denied(); feedOrbit(it.locked ? `${it.name} is locked.` : 'Equipped items cannot be marked.'); return; }
  if (marked.has(it.id)) marked.delete(it.id); else marked.add(it.id);
  sfx.ui();
  document.querySelectorAll(`.tile[data-id="${it.id}"]`).forEach((t) => t.classList.toggle('marked', marked.has(it.id)));
  feedOrbit(`${marked.size} marked  ·  hold F to dismantle ${marked.size === 1 ? 'it' : 'them'}`);
}
/** Marks that no longer point at a carried, unlocked, unequipped item are dropped. */
function liveMarks() {
  for (const id of [...marked]) { const it = getItem(G.save, id); if (!it || isEquipped(G.save, it) || it.locked) marked.delete(id); }
  return [...marked];
}
function startMassDismantle() {
  const ids = liveMarks();
  if (!ids.length) return false;
  const t0 = performance.now(), DUR = 1200;
  let bar = document.getElementById('cs-mass');
  if (!bar) { bar = document.createElement('div'); bar.id = 'cs-mass'; bar.className = 'cs-mass'; $('.cs')?.appendChild(bar); }
  bar.innerHTML = `<span>Dismantling ${ids.length} marked item${ids.length === 1 ? '' : 's'}...</span><em></em>`;
  const tick = () => {
    const k = (performance.now() - t0) / DUR;
    const em = bar.querySelector('em'); if (em) em.style.width = `${Math.min(100, k * 100)}%`;
    if (k >= 1) {
      dismantle = null; bar.remove();
      const r = dismantleMany(G.save, ids);
      marked.clear(); hideTip(); sfx.ui(); renderOrbit();
      feedOrbit(`Dismantled ${r.count} item${r.count === 1 ? '' : 's'}  +⬡${r.glimmer}`);
      return;
    }
    dismantle = requestAnimationFrame(tick);
  };
  dismantle = requestAnimationFrame(tick);
  return true;
}

function startDismantle() {
  if (dismantle) return;
  if (marked.size && startMassDismantle()) return; // H30d: with items marked, F dismantles the marked ones
  if (!hoverId) return;
  const it = getItem(G.save, hoverId);
  if (!it || isEquipped(G.save, it)) { sfx.denied(); return; }
  if (it.locked) { sfx.denied(); feedOrbit(`${it.name} is locked. Middle-click it to unlock.`); return; }
  const bar = $('#cs-tip .tt-hold em');
  const t0 = performance.now(), DUR = 900;
  const id = it.id;
  const tick = () => {
    const k = (performance.now() - t0) / DUR;
    if (bar) bar.style.width = `${Math.min(100, k * 100)}%`;
    if (k >= 1) {
      dismantle = null;
      const v = dismantleItem(G.save, id);
      sfx.ui();
      hideTip();
      renderOrbit();
      feedOrbit(`Dismantled ${it.name}  +⬡${v}`);
      return;
    }
    dismantle = requestAnimationFrame(tick);
  };
  dismantle = requestAnimationFrame(tick);
}

function cancelDismantle() {
  if (dismantle) cancelAnimationFrame(dismantle);
  dismantle = null;
  document.getElementById('cs-mass')?.remove();
  const bar = $('#cs-tip .tt-hold em');
  if (bar) bar.style.width = '0%';
}

function feedOrbit(text) {
  const n = document.createElement('div');
  n.className = 'cs-toast';
  n.textContent = text;
  $('.cs')?.appendChild(n);
  setTimeout(() => n.remove(), 2200);
}

// ---------------------------------------------------------------------------
// Subclass screen (D2 style): abilities, aspects and fragments for the active subclass
// ---------------------------------------------------------------------------
let spSlot = null; // the slot whose options are open: 'super' | 'jump' | 'grenade' | 'class' | 'aspect0' | 'frag2' ...

/** Everything the screen can show about one entry: { kind, id, name, desc, meta, color, locked }. */
function spEntry(kind, id, ctx) {
  const { cls, el, L } = ctx;
  if (kind === 'super') { const x = superDef(cls.id, cls.subclassId, id), lv = superLevel(cls.id, cls.subclassId, id); return { kind, id, name: x.name, desc: x.desc, meta: 'Super', color: el.color, locked: L < lv ? lv : 0 }; }
  if (kind === 'jump') { const j = JUMPS[cls.id][id]; return { kind, id, name: j.name, desc: j.desc, meta: j.sub ? `Jump  ·  ${cls.subclass} only` : 'Jump', color: '#e9eef5' }; }
  if (kind === 'grenade') { const g = GRENADES[id]; return { kind, id, name: g.name, desc: g.desc, meta: `Grenade  ·  ${Math.round(g.cd * ABILITY_CD.grenade)}s cooldown`, color: ELEMENTS[g.element]?.color ?? el.color }; }
  if (kind === 'class') { const c = CLASS_ABILITIES[cls.id][id]; return { kind, id, name: c.name, desc: c.desc, meta: `Class ability  ·  ${Math.round(c.cd * ABILITY_CD.class)}s cooldown`, color: '#e9eef5' }; }
  if (kind === 'aspect') { const a = ASPECTS[id], lv = aspectLevel(id); return { kind, id, name: a.name, desc: a.desc, meta: `Aspect  ·  ${a.slots} fragment slot${a.slots > 1 ? 's' : ''}`, color: ELEMENTS[aspectElement(cls.id, id)]?.color ?? el.color, locked: L < lv ? lv : 0 }; }
  if (kind === 'melee') { const m = meleeDef(cls.id, id); return { kind, id, name: m.name, desc: m.desc, meta: `Melee  ·  ${m.cd}s cooldown`, color: ELEMENTS[m.element].color }; }
  if (kind === 'fragment') { const f = FRAGMENTS[id], lv = fragmentLevel(id); return { kind, id, name: f.name, desc: f.desc, meta: `${ELEMENTS[f.element].name} fragment`, color: ELEMENTS[f.element].color, locked: L < lv ? lv : 0 }; }
  throw new Error(`spEntry: unknown kind ${kind}`);
}

function spDetailHTML(e) {
  if (!e) return '<div class="sp-d-empty">Empty slot. Pick an option to equip it.</div>';
  return `<div class="sp-d-ico">${e.icon}</div><div class="eyebrow">${esc(e.meta)}</div><div class="sp-d-name" style="color:${e.color}">${esc(e.name)}</div><p class="sp-d-desc">${esc(e.desc)}</p>${e.locked ? `<div class="sp-d-lock">Unlocks at Guardian level ${e.locked}</div>` : ''}`;
}

/** The subclass panel: pick one of the class's three subclasses, then Modify opens the full Destiny 2 style screen. */
function openSubclass() {
  sfx.ui();
  closeFly();
  const s = G.save, cls = activeKit(s), el = ELEMENTS[cls.element];
  const p = $('#cs-panel');
  p.classList.remove('sp-wide');
  const subs = CLASSES[s.classId].subclasses;
  p.innerHTML = `
    <div class="sp-head" style="--ec:${el.color}"><div><div class="eyebrow">${cls.className}  ·  ${el.name}</div><div class="sp-title">${cls.subclass}</div><div class="sp-tag">${cls.tagline}</div></div><button class="sp-x" id="sp-close" aria-label="Close">✕</button></div>
    <div class="sp-pick sp-pick-col">${Object.entries(subs).map(([id, sc]) => {
      const open = isSubclassUnlocked(s, s.classId, id);
      return `<button class="sp-sub${id === cls.subclassId ? ' on' : ''}${open ? '' : ' locked'}" data-sub="${id}" style="--ec:${sc.color}" ${open ? '' : 'disabled'}><span class="sp-sub-ico">${subclassIcon(open ? sc.color : '#5b6470')}</span><b>${sc.name}</b><span>${open ? ELEMENTS[sc.element].name : sc.prismatic ? 'Locked' : `Unlocks at level ${subclassLevel(s.classId, id)}`}</span></button>`;
    }).join('')}</div>
    ${Object.entries(subs).some(([id, sc]) => sc.prismatic && !isSubclassUnlocked(s, s.classId, id)) ? `<div class="sp-lockhint">${esc(PRISMATIC_LOCKED_HINT)}</div>` : ''}
    <button class="btn primary sp-modify" id="sp-modify" style="--ec:${el.color}">Modify ${esc(cls.subclass)}</button>
    <details class="sp-controls"><summary>All controls</summary>${controlsList(liveBinds()).map(([k, v]) => `<div class="ctl"><kbd>${esc(k)}</kbd><span>${v}</span></div>`).join('')}</details>
    <div class="row-btns"><button class="btn" id="change-class">Change Class</button></div>`;
  p.classList.remove('hidden');
  $$('.sp-sub', p).forEach((b) => b.addEventListener('click', () => {
    s.subclass = { ...(s.subclass || {}), [s.classId]: b.dataset.sub };
    writeSave(s);
    spSlot = null;
    sfx.engram(2);
    renderOrbit();
    openSubclass();
  }));
  $('#sp-modify').addEventListener('click', () => { p.classList.add('hidden'); spSlot = null; openModify(); });
  $('#sp-close').addEventListener('click', () => { spSlot = null; p.classList.add('hidden'); });
  $('#change-class').addEventListener('click', () => showCharacterSelect(true));
}

/** U9: the Modify screen, laid out like Destiny 2's subclass screen (abilities with the super in the middle, aspects, fragments, options and details). */
function openModify() {
  const s = G.save, cls = activeKit(s), el = ELEMENTS[cls.element];
  const L = playerLevel(s), lo = getLoadout(s, s.classId, cls.subclassId), ctx = { cls, el, L };
  let f = $('#sp-full');
  if (!f) { f = document.createElement('div'); f.id = 'sp-full'; f.className = 'sp-full'; $('#orbit').appendChild(f); }
  const slots = fragmentSlots(lo.aspects);
  const ab = cls.abilities;
  const fixed = {
    melee: { kind: 'melee', name: ab.melee.name, desc: ab.melee.desc, meta: `Melee  ·  ${ab.melee.cd}s cooldown`, color: el.color, icon: abilityIcon('melee', ab.melee.id, el.color) },
  };
  const entries = {}; // slot -> entry (with icon)
  const withIcon = (e, frame) => ({ ...e, icon: abilityIcon(frame, e.id, e.color) });
  entries.super = withIcon(spEntry('super', lo.super, ctx), 'super');
  entries.jump = withIcon(spEntry('jump', lo.jump, ctx), 'jump');
  entries.grenade = withIcon(spEntry('grenade', lo.grenade, ctx), 'grenade');
  entries.class = withIcon(spEntry('class', lo.class, ctx), 'class');
  for (let i = 0; i < ASPECT_SLOTS; i++) entries['aspect' + i] = lo.aspects[i] ? withIcon(spEntry('aspect', lo.aspects[i], ctx), 'aspect') : null;
  for (let i = 0; i < FRAGMENT_CAP; i++) entries['frag' + i] = lo.fragments[i] ? withIcon(spEntry('fragment', lo.fragments[i], ctx), 'fragment') : null;

  const slotBtn = (slot, frame, e, label, { ro = false, closed = false, big = false } = {}) => `<button class="sp-slot${big ? ' big' : ''}${spSlot === slot ? ' sel' : ''}${ro ? ' fixed' : ''}${closed ? ' closed' : ''}" data-slot="${slot}" ${closed ? 'disabled' : ''} aria-label="${esc(label)}: ${esc(e?.name ?? 'Empty')}">
      ${e ? e.icon : emptySlotIcon(frame)}<span class="sp-slot-k">${esc(label)}</span><span class="sp-slot-l">${esc(e?.name ?? (closed ? 'Locked' : 'Empty'))}</span></button>`;

  // options for the open slot
  let opts = '', optsTitle = '';
  if (spSlot === 'melee') {
    // one melee per subclass for now: show it as the only (equipped) option
    optsTitle = 'Melee';
    if (meleesFor(s.classId, cls.subclassId).length) {
      opts = meleesFor(s.classId, cls.subclassId).map((id) => { const e = { ...spEntry('melee', id, ctx) }; e.icon = abilityIcon('melee', id, e.color); return `<button class="sp-opt${id === ab.melee.id ? ' on' : ''}" data-opt="${id}" data-kind="melee">${e.icon}<span>${esc(e.name)}</span></button>`; }).join('');
    } else opts = `<button class="sp-opt on" data-opt="${fixed.melee.name}" data-kind="melee" aria-disabled="true">${fixed.melee.icon}<span>${esc(fixed.melee.name)}</span><em>Equipped</em></button><div class="spf-hint">${esc(cls.subclass)} has one melee for now.</div>`;
  } else if (spSlot) {
    const kind = ['super', 'jump', 'grenade', 'class'].includes(spSlot) ? spSlot : spSlot.startsWith('aspect') ? 'aspect' : 'fragment';
    optsTitle = { super: 'Super', jump: 'Jump', grenade: 'Grenade', class: 'Class Ability', aspect: 'Aspect', fragment: 'Fragment' }[kind];
    const frame = kind === 'fragment' ? 'fragment' : kind;
    const ids = kind === 'super' ? supersFor(s.classId, cls.subclassId) : kind === 'jump' ? jumpsFor(s.classId, cls.subclassId) : kind === 'grenade' ? grenadesForSub(s.classId, cls.subclassId) : kind === 'class' ? classAbilitiesFor(s.classId, cls.subclassId) : kind === 'aspect' ? aspectsFor(s.classId, cls.subclassId) : fragmentsFor(cls.element);
    const current = entries[spSlot]?.id;
    const used = new Set(kind === 'aspect' ? lo.aspects : kind === 'fragment' ? lo.fragments : []);
    const removable = kind === 'aspect' || kind === 'fragment';
    opts = ids.map((id) => {
      const e = withIcon(spEntry(kind, id, ctx), frame);
      const elsewhere = used.has(id) && id !== current;
      const dis = e.locked || elsewhere;
      return `<button class="sp-opt${id === current ? ' on' : ''}${dis ? ' locked' : ''}" data-opt="${id}" data-kind="${kind}" ${dis ? 'aria-disabled="true"' : ''}>${e.icon}<span>${esc(e.name)}</span>${e.locked ? `<em>Level ${e.locked}</em>` : elsewhere ? '<em>Equipped</em>' : ''}</button>`;
    }).join('') + (removable && current ? `<button class="sp-opt clear" data-opt="" data-kind="${kind}">${emptySlotIcon(frame)}<span>Remove</span></button>` : '');
  }

  f.style.setProperty('--ec', el.color);
  f.innerHTML = `
    <div class="spf-head">
      <button class="spf-back" id="spf-back" aria-label="Back">‹ Back <kbd>Esc</kbd></button>
      <div class="spf-emblem">${subclassIcon(el.color)}</div>
      <div><div class="eyebrow">${cls.className}  ·  ${el.name}</div><div class="spf-title">${cls.subclass}</div><div class="sp-tag">${cls.tagline}</div></div>
    </div>
    <div class="spf-grid">
      <section class="spf-main">
        <div class="spf-t">Abilities</div>
        <div class="spf-abil">
          ${slotBtn('class', 'class', entries.class, 'Class Ability')}
          ${slotBtn('jump', 'jump', entries.jump, 'Jump')}
          ${slotBtn('super', 'super', entries.super, 'Super', { big: true })}
          ${slotBtn('melee', 'melee', fixed.melee, 'Melee')}
          ${slotBtn('grenade', 'grenade', entries.grenade, 'Grenade')}
        </div>
        <div class="spf-t">Aspects</div>
        <div class="spf-row">${Array.from({ length: ASPECT_SLOTS }, (_, i) => slotBtn('aspect' + i, 'aspect', entries['aspect' + i], 'Aspect')).join('')}</div>
        <div class="spf-t">Fragments <small>${lo.fragments.length} of ${slots} open  ·  aspects open fragment slots</small></div>
        <div class="spf-row">${Array.from({ length: FRAGMENT_CAP }, (_, i) => slotBtn('frag' + i, 'fragment', entries['frag' + i], 'Fragment', { closed: i >= slots })).join('')}</div>
      </section>
      <section class="spf-opts${spSlot ? '' : ' empty'}" aria-label="Options">
        ${spSlot ? `<div class="spf-t">${optsTitle}</div><div class="sp-opts">${opts}</div>` : '<div class="spf-hint">Select a slot to see its options.</div>'}
      </section>
      <aside class="sp-detail" id="sp-detail">${spDetailHTML(spSlot ? entries[spSlot] ?? fixed[spSlot] ?? null : entries.super)}</aside>
    </div>`;
  f.classList.remove('hidden');
  const detail = $('#sp-detail', f);
  const slotEntry = (slot) => entries[slot] ?? fixed[slot] ?? null;
  const show = (e) => { detail.innerHTML = spDetailHTML(e); };
  const restore = () => show(spSlot ? slotEntry(spSlot) : entries.super);
  $$('.sp-slot', f).forEach((b) => {
    const slot = b.dataset.slot;
    b.addEventListener('mouseenter', () => show(slotEntry(slot)));
    b.addEventListener('focus', () => show(slotEntry(slot)));
    b.addEventListener('mouseleave', restore);
    b.addEventListener('click', () => {
      if (b.classList.contains('fixed')) { show(slotEntry(slot)); return; }
      spSlot = spSlot === slot ? null : slot;
      sfx.ui();
      openModify();
    });
  });
  $$('.sp-opt', f).forEach((b) => {
    const kind = b.dataset.kind, id = b.dataset.opt;
    if (kind === 'melee' && b.getAttribute('aria-disabled')) { b.addEventListener('mouseenter', () => show(fixed.melee)); b.addEventListener('click', () => sfx.denied()); return; }
    if (kind === 'melee') {
      const me = { ...spEntry('melee', id, ctx) }; me.icon = abilityIcon('melee', id, me.color);
      b.addEventListener('mouseenter', () => show(me)); b.addEventListener('mouseleave', restore);
      b.addEventListener('click', () => { setLoadout(s, s.classId, cls.subclassId, { melee: id }); sfx.engram(2); renderOrbit(); openModify(); });
      return;
    }
    const entry = id ? { ...spEntry(kind, id, ctx), icon: abilityIcon(kind, id, spEntry(kind, id, ctx).color) } : null;
    if (entry) { b.addEventListener('mouseenter', () => show(entry)); b.addEventListener('focus', () => show(entry)); b.addEventListener('mouseleave', restore); }
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-disabled')) { sfx.denied(); return; }
      const i = +(spSlot.match(/\d+$/)?.[0] ?? 0);
      let patch;
      if (kind === 'grenade' || kind === 'class' || kind === 'super' || kind === 'jump') patch = { [kind]: id };
      else {
        const key = kind === 'aspect' ? 'aspects' : 'fragments';
        const arr = [...lo[key]];
        if (id) arr[i] = id; else arr.splice(i, 1);
        patch = { [key]: arr.filter(Boolean) };
      }
      const before = lo.fragments.length;
      const next = setLoadout(s, s.classId, cls.subclassId, patch);
      if (next.fragments.length < before && kind === 'aspect') orbitNotice('Fewer fragment slots: the last fragments were removed.');
      sfx.engram(2);
      renderOrbit();
      openModify();
    });
  });
  $('#spf-back').addEventListener('click', closeModify);
}

function closeModify() {
  spSlot = null;
  $('#sp-full')?.classList.add('hidden');
}

// Hold F to dismantle, Esc to close flyouts (only on the Character screen)
addEventListener('keydown', (e) => {
  if (!G.invOpen && (G.state !== 'orbit' || orbitTab !== 'character') || lootScreenOpen()) return;
  if (e.code === 'KeyF' && !e.repeat) { if (e.shiftKey) toggleMark(); else startDismantle(); }
  if (e.code === 'Escape' && !G.invOpen) { // in a mission, main.js sends Esc to charEscape()
    if ($('#sp-full') && !$('#sp-full').classList.contains('hidden')) { closeModify(); return; } // Modify screen first, then the rest
    closeFly(); closeVault(); $('#cs-panel')?.classList.add('hidden');
  }
});
addEventListener('keyup', (e) => { if (e.code === 'KeyF') cancelDismantle(); });

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
const hud = {};
const cache = new Map();
function setText(el, key, txt) { if (cache.get(key) !== txt) { cache.set(key, txt); el.textContent = txt; } }
function setStyle(el, key, prop, val) {
  const k = key + prop;
  if (cache.get(k) === val) return;
  cache.set(k, val);
  if (prop.startsWith('--')) el.style.setProperty(prop, val); else el.style[prop] = val;
}
function setClass(el, key, cls, on) { const k = key + cls; if (cache.get(k) !== on) { cache.set(k, on); el.classList.toggle(cls, on); } }

export function enterMission() {
  showOnly('hud');
  applyHudScale();
  cache.clear();
  const P = G.player;
  hud.shield = $('#vitals .shield-fill'); hud.over = $('#vitals .over-fill'); hud.health = $('#vitals .health-fill'); hud.revives = $('#revives');
  hud.objLoc = $('#objective .obj-loc'); hud.objName = $('#objective .obj-name'); hud.objText = $('#objective .obj-text');
  hud.boss = $('#bossbar'); hud.bossName = $('#bossbar .boss-name'); hud.bossHp = $('#bossbar .boss-hp'); hud.bossSh = $('#bossbar .boss-shield');
  hud.wp = $('#waypoint'); hud.wpDist = $('#waypoint .wp-dist');
  hud.cross = $('#crosshair'); hud.vig = $('#vignette'); hud.crit = $('#crit-vignette'); hud.reload = $('#reload-hint');
  hud.xpLvl = $('#xpbar .xp-lvl'); hud.xpFill = $('#xpbar .xp-fill');
  hud.superFill = $('#super .super-fill'); hud.superLbl = $('#super .super-label'); hud.superBox = $('#super');
  hud.plate = $('#eplate'); hud.plateIco = $('#eplate .ep-ico'); hud.plateName = $('#eplate .ep-name'); hud.plateHp = $('#eplate .ep-hp'); hud.plateSh = $('#eplate .ep-shield'); hud.plateDb = $('#eplate .ep-debuffs');
  hud.buffs = { general: $('#buffs-gen'), weapon: $('#buffs-wpn') };
  hud.perch = $('#perch'); hud.perchSlots = $('#perch .pc-slots'); hud.perchN = ''; // H23
  hud.charge = $('#charge'); hud.chargePips = $('#charge .ch-pips'); hud.chargeBar = $('#charge .ch-bar'); hud.chargeN = '';
  for (const box of Object.values(hud.buffs)) box.innerHTML = '';
  buffChips.clear();
  plateE = null; plateHold = 0;
  hud.ab = {};
  const ab = P.cls.abilities;
  for (const k of ['grenade', 'melee', 'class']) {
    const el = $(`.ab[data-ab="${k}"]`);
    el.querySelector('.ab-name').textContent = ab[k].name;
    el.style.setProperty('--ec', ELEMENTS[P.cls.element].color);
    hud.ab[k] = { el, fill: el.querySelector('.ab-fill') };
  }
  hud.superBox.style.setProperty('--ec', ELEMENTS[P.cls.element].color);
  $('#super .super-name').textContent = ab.super.name;
  renderWeaponRows();
  setMissionHeader();
  $('#feed').innerHTML = '';
  $('#nameplates').innerHTML = '';
  $('#roster').classList.add('hidden');
  $('#center-msg').classList.remove('show');
  hideDeath();
  prompt(null);
  setScope(false);
  for (const d of dmgActive) { d.el.style.display = 'none'; dmgPool.push(d.el); }
  dmgActive.length = 0;
}

/** Weapon list in the HUD (rebuilt when weapons are swapped mid-mission). */
export function renderWeaponRows() {
  const P = G.player;
  cache.clear();
  $('#weapons').innerHTML = P.weapons.map((w, i) => {
    const rar = RARITIES[rarityIndex(w.item.rarity)];
    const ammo = AMMO[w.item.slot];
    return `<div class="wrow" data-i="${i}" style="--rc:${rar.color};--ec:${ELEMENTS[w.item.element].color};--ac:${ammo.color}">
      <div class="w-key">${i + 1}</div>${weaponSilhouette(w.item.arch)}
      <div class="w-info"><div class="w-name">${elementIcon(w.item.element)}${esc(w.item.name)}</div><div class="w-type">${ARCHETYPES[w.item.arch].name}</div></div>
      <div class="w-ammo"><span class="ammo-ico" title="${ammo.name} ammo"></span><span class="w-mag"></span><span class="w-res"></span></div>
    </div>`;
  }).join('');
  hud.wrows = $$('#weapons .wrow').map((el) => ({ el, mag: el.querySelector('.w-mag'), res: el.querySelector('.w-res') }));
}

/** Location + mission name in the objective panel (activities refresh it when the arena changes). */
export function setMissionHeader() {
  const M = G.mission;
  hud.objLoc.textContent = `${M.loc.planetName}  ·  ${M.loc.name}`;
  hud.objName.textContent = M.def.name;
}

let cmT = 0, hitT = 0, flashV = 0;
export function updateHUD(dt) {
  const P = G.player, M = G.mission, cam = G.camera;
  updateSubtitle(dt);
  setStyle(hud.shield, 'sh', 'width', `${(P.shield / P.maxShield) * 100}%`);
  setStyle(hud.health, 'hp', 'width', `${(P.health / P.maxHealth) * 100}%`);
  setStyle(hud.over, 'ov', 'width', `${Math.round((P.over / 60) * 100)}%`);
  setClass(hud.health.parentElement, 'hpbar', 'low', P.health < 40);
  setText(hud.revives, 'rev', M.patrol || M.exotic || M.pvp ? '' : M.coop ? `Lives ${Math.max(0, M.lives)}` : `Revives ${Math.max(0, M.revives)}`);
  setText(hud.objText, 'obj', M.objective);
  updateCharge(P);
  updatePerch(P);
  // vignette
  flashV = Math.max(0, flashV - dt * 2.5);
  setStyle(hud.vig, 'vig', 'opacity', Math.min(1, flashV).toFixed(2));
  // critical health: red closes in below 40% health and is strongest near zero
  const frac = P.health / P.maxHealth;
  const crit = P.dead ? 1 : frac < 0.4 ? (0.4 - frac) / 0.4 : 0;
  setStyle(hud.crit, 'crit', '--k', crit.toFixed(2));
  // level and XP
  const li = levelInfo(G.save.progression.xp);
  setText(hud.xpLvl, 'xpl', `Lv ${li.level}`);
  setStyle(hud.xpFill, 'xpf', 'width', li.max ? '100%' : `${((li.into / li.need) * 100).toFixed(1)}%`);
  // abilities
  for (const k of ['grenade', 'melee', 'class']) {
    const a = hud.ab[k];
    const pct = 1 - P.cd[k] / P.cdMax[k];
    setStyle(a.fill, 'ab' + k, 'height', `${Math.round(pct * 100)}%`);
    setClass(a.el, 'ab' + k, 'ready', pct >= 1);
    setClass(a.el, 'hx' + k, 'empowered', P.status.has('heart', k)); // Heart of Inmost Light
    if (k === 'grenade') setClass(a.el, 'gb', 'charge2', P.gBank > 0); // Starfire Protocol
  }
  const S = P.superActive;
  const sp = S ? S.t / S.max : P.superCharge / 100;
  setStyle(hud.superFill, 'sup', 'width', `${(sp * 100).toFixed(1)}%`);
  setClass(hud.superBox, 'sup', 'ready', !S && P.superCharge >= 100);
  setClass(hud.superBox, 'supa', 'active', !!S);
  setText(hud.superLbl, 'supl', S ? (S.type === 'revolver' ? `${S.shots} shots` : 'Active') : P.superCharge >= 100 ? 'Ready' : `${Math.floor(P.superCharge)}%`);
  // weapons
  P.weapons.forEach((w, i) => {
    const r = hud.wrows[i];
    setClass(r.el, 'w' + i, 'active', i === P.cur && !S);
    setText(r.mag, 'wm' + i, String(w.ammo));
    setText(r.res, 'wr' + i, w.A.sword ? '' : w.reserve === Infinity ? '∞' : String(w.reserve));
    setClass(r.el, 'wl' + i, 'low', w.ammo <= Math.ceil(w.mag * 0.25));
    if (w.A.glaive) { // U11: the Glaive's shield energy, and a broken shield
      r.type ??= r.el.querySelector('.w-type');
      setText(r.type, 'wt' + i, `${ARCHETYPES[w.item.arch].name}  ·  ${w.shieldBrk > 0 ? 'Shield broken' : `Energy ${Math.round(w.energy)}%`}`);
    }
  });
  const w = P.weapon;
  const bowW = !S && w.A.mode === 'draw';
  setClass(hud.reload, 'rl', 'show', !S && !bowW && !w.reloading && w.ammo <= Math.ceil(w.mag * 0.25) && w.reserve > 0);
  setText(hud.reload, 'rlt', w.ammo === 0 && w.reserve === 0 ? 'NO AMMO' : `RELOAD [${keyName('reload')}]`);
  // crosshair
  const spread = S ? 0.004 : P.getSpread(w);
  const px = (spread / Math.tan((cam.fov * Math.PI) / 360)) * (innerHeight / 2);
  setStyle(hud.cross, 'chg', '--gap', `${Math.round(5 + px)}px`);
  setClass(hud.cross, 'chads', 'ads', bowW || (P.adsT > 0.5 && !S && !w.A.glaive));
  updateBowSight(P, w, bowW);
  { const sr = $('#sightret'); const k = ''; if (sr && sr.dataset.k !== k) { sr.dataset.k = k; sr.className = k ? `ret-${k}` : 'hidden'; } } // U31: red dot, holo ring or reflex while aimed
  // Glaive shield energy under the crosshair
  hud.gbar ??= $('#glaive-bar');
  const gl = !S && !!w.A.glaive;
  setClass(hud.gbar, 'gb', 'show', gl);
  if (gl) {
    setStyle(hud.gbar, 'gbw', '--e', `${Math.round(w.energy)}%`);
    setStyle(hud.gbar, 'gbc', '--c', w.shieldBrk > 0 ? '#ff5a4a' : `#${ELEMENTS[w.el || w.item.element].hex.toString(16).padStart(6, '0')}`);
    setClass(hud.gbar, 'gbb', 'broken', w.shieldBrk > 0);
  }
  setClass(hud.cross, 'chrl', 'dim', w.reloading || P.switchT > 0);
  // super vignette + screen flash
  const sv = $('#super-vignette');
  setClass(sv, 'sv', 'on', !!S);
  setStyle(sv, 'svc', '--sc', ELEMENTS[P.cls.element].color);
  if (sfT > 0) { sfT = Math.max(0, sfT - dt); $('#screen-flash').style.opacity = (sfStrength * (sfT / sfMax)).toFixed(3); }
  // hitmarker
  hitT -= dt;
  if (hitT <= 0) setClass($('#hitmarker'), 'hm', 'show', false);
  // center message
  if (cmT > 0) { cmT -= dt; if (cmT <= 0) $('#center-msg').classList.remove('show'); }
  // boss bar
  const z = M.zones[M.current];
  const boss = G.enemies.find((e) => e.isBoss && e.alive && e.spawnT >= 1) || null;
  setClass(hud.boss, 'boss', 'hidden', !boss);
  if (boss) {
    setText(hud.bossName, 'bn', M.lightImmune ? scrambleName(boss.name) : boss.name); // U19: immune enemies wear scrambled names
    setStyle(hud.bossHp, 'bh', 'width', `${(boss.hp / boss.maxHp) * 100}%`);
    setStyle(hud.bossSh, 'bs', 'width', `${(boss.shield / boss.maxShield) * 100}%`);
    setStyle(hud.bossSh, 'bsc', 'background', ELEMENTS[boss.shieldEl].color);
  }
  // H22: a boss with damage gates shows its bar split into that many segments (Destiny's divided boss bar)
  const segs = boss ? (boss.hpSegments || (boss.isBoss && M.exotic?.def?.boss?.segments) || 0) : 0;
  if (segs !== hud.bossSegN) {
    hud.bossSegN = segs;
    hud.boss.querySelectorAll('.boss-seg').forEach((d) => d.remove());
    const track = hud.boss.querySelector('.boss-track');
    for (let k = 1; k < segs; k++) { const d = document.createElement('div'); d.className = 'boss-seg'; d.style.left = `${(k / segs) * 100}%`; track.appendChild(d); }
  }
  updateEnemyPlate(dt);
  updateBuffs();
  // waypoint
  const wp = M.waypoint;
  setClass(hud.wp, 'wp', 'hidden', !wp);
  if (wp) {
    _p.set(wp.x, (wp.y || 0) + 2.5, wp.z).project(cam);
    let x = _p.x, y = _p.y;
    const behind = _p.z > 1;
    if (behind) { x = -x; y = -y; }
    const sc = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.85);
    if (behind || sc > 1) { const k = behind ? 1 / Math.max(sc, 1e-3) : 1 / sc; x *= k; y *= k; }
    hud.wp.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(0)}px, ${((-y * 0.5 + 0.5) * innerHeight).toFixed(0)}px)`;
    setText(hud.wpDist, 'wpd', `${Math.round(Math.hypot(wp.x - P.pos.x, wp.z - P.pos.z))}m`);
  }
  updateDamageNumbers(dt);
  updateDamageDirs(dt);
}

export function setScope(on) {
  const el = $('#scope');
  if (el && el.classList.contains('hidden') === on) el.classList.toggle('hidden', !on);
}

// U15: subtitle bar. Lines queue and play one at a time; the Ghost and comms speak here (story.js).
const subQ = [];
let subT = 0;
export function say(who, text, dur = lineDuration(text)) {
  subQ.push({ who, text, dur });
  preloadVoice(who, text); // U33: ready by the time its turn comes
}
export function clearSubtitles() { subQ.length = 0; subT = 0; stopVoice(); const el = $('#subtitle'); if (el) el.classList.add('hidden'); }
function updateSubtitle(dt) {
  const el = $('#subtitle');
  if (!el) return;
  if (subT > 0) { subT -= dt; if (subT <= 0 && !subQ.length) el.classList.add('hidden'); }
  if (subT <= 0 && subQ.length) {
    const l = subQ.shift(), sp = SPEAKERS[l.who] || SPEAKERS.ghost;
    const w = el.querySelector('.st-who');
    w.textContent = sp.name; w.style.color = sp.color;
    el.querySelector('.st-text').textContent = l.text;
    el.classList.remove('hidden');
    subT = l.dur;
    const vd = playVoice(l.who, l.text); // U33: speak it; the subtitle stays up until the voice is done
    if (vd) subT = Math.max(subT, vd + 0.4);
  }
}

export function centerMessage(title, sub = '', dur = 2.5) {
  const el = $('#center-msg');
  el.querySelector('.cm-title').textContent = title;
  el.querySelector('.cm-sub').textContent = sub;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  cmT = dur;
}

export function feed(text, color = '#e9eef5') {
  const el = document.createElement('div');
  el.className = 'feed-item';
  el.style.setProperty('--fc', color);
  el.textContent = text;
  const f = $('#feed');
  f.prepend(el);
  while (f.children.length > 7) f.lastChild.remove();
  setTimeout(() => el.classList.add('out'), 3500);
  setTimeout(() => el.remove(), 4100);
}

export function lootToast(it) {
  const rar = RARITIES[rarityIndex(it.rarity)];
  const el = document.createElement('div');
  el.className = `feed-item loot r-${it.rarity}`;
  el.style.setProperty('--fc', rar.color);
  el.innerHTML = `<div class="l-k">Acquired</div><div class="l-n">${esc(it.name)}</div><div class="l-s">${rar.name} ${typeLine(it)}  ·  ◆ ${it.power}</div>`;
  const f = $('#feed');
  f.prepend(el);
  while (f.children.length > 7) f.lastChild.remove();
  setTimeout(() => el.classList.add('out'), 5000);
  setTimeout(() => el.remove(), 5600);
}

/** The mission-end countdown (seconds left), or null to hide it. */
export function endTimer(sec) {
  const el = $('#end-timer');
  if (sec == null) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); return; }
  const t = `Mission End: Returning to orbit in ${Math.max(0, Math.ceil(sec))} seconds`;
  if (el.textContent !== t) el.textContent = t;
  el.classList.remove('hidden');
}

/** U21: the exotic mission countdown (seconds left), red under a minute, gold when frozen by the boss's death; null hides it. */
export function exoTimer(sec, red = false, frozen = false) {
  const el = $('#exo-timer');
  if (!el) return;
  if (sec == null) { el.classList.add('hidden'); return; }
  const t = clock(sec);
  if (el.textContent !== t) el.textContent = t;
  el.classList.remove('hidden');
  el.classList.toggle('red', red);
  el.classList.toggle('frozen', frozen);
}

/** U23: launches a dungeon from the Activities tab (the fireteam leader's launch also starts the members). */
function startDungeonFromUi(id) {
  lockPointer();
  const p = net.active ? launchDungeon(id) : startDungeon(id);
  p.catch((e) => { console.error(e); unlockPointer(); orbitNotice(`Could not start ${dungeonDef(id).name}: ${e.message}`); }); // H45: unlock, or Orbit's menus stay unclickable
}

/** Launches an exotic mission from the Activities tab (the fireteam leader's launch also starts the members). */
function startExoticFromUi(id) {
  lockPointer();
  const p = net.active ? launchExotic(id) : startExotic(id);
  p.catch((e) => { console.error(e); unlockPointer(); orbitNotice(`Could not start ${exoticDef(id).name}: ${e.message}`); }); // H45: as above
}

export function prompt(text) {
  const el = $('#prompt');
  if (!text) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); return; }
  if (el.textContent !== text) el.textContent = text;
  el.classList.remove('hidden');
}

export function hitmarker(crit, kill, weak = false) {
  const el = $('#hitmarker');
  el.classList.remove('crit', 'kill', 'weak');
  if (crit) el.classList.add('crit');
  if (weak) el.classList.add('weak');
  if (kill) el.classList.add('kill');
  el.classList.add('show');
  cache.set('hmshow', true);
  hitT = kill ? 0.22 : 0.1;
}

let sfT = 0, sfMax = 1, sfStrength = 0;
export function screenFlash(color, strength = 0.4) {
  const el = $('#screen-flash');
  el.style.setProperty('--fc', color);
  sfT = sfMax = 0.35; sfStrength = strength;
}

export function damageFlash() { flashV = Math.min(0.7, flashV + 0.35); }

// damage direction indicators
const dirPool = [];
export function damageDir(from) {
  const P = G.player;
  const ang = Math.atan2(from.x - P.pos.x, from.z - P.pos.z);
  const rel = -(ang - P.yaw) + Math.PI;
  let d = dirPool.find((x) => x.life <= 0);
  if (!d) {
    if (dirPool.length >= 6) d = dirPool[0];
    else { const el = document.createElement('div'); el.className = 'dmg-dir'; $('#dmg-dirs').appendChild(el); d = { el, life: 0 }; dirPool.push(d); }
  }
  d.life = 0.9; d.rel = rel;
}
function updateDamageDirs(dt) {
  for (const d of dirPool) {
    if (d.life <= 0) { d.el.style.opacity = '0'; continue; }
    d.life -= dt;
    d.el.style.opacity = Math.min(1, d.life * 2).toFixed(2);
    d.el.style.transform = `translate(-50%,-50%) rotate(${d.rel}rad) translateY(-150px)`;
  }
}

// floating damage numbers: they pop at the hit, then drift out to the side and ease down
// (alternating sides so a stream of hits fans out instead of stacking)
const dmgPool = [], dmgActive = [];
let dmgSide = 1;
export function damageNumber(enemy, pos, amount, o = {}) {
  let el = dmgPool.pop();
  if (!el) { el = document.createElement('div'); $('#dmg-layer').appendChild(el); }
  el.className = 'dmgnum' + (o.immune ? ' immune' : o.crit ? ' crit' : '') + (o.weak ? ' weak' : '');
  el.style.color = o.shield ? ELEMENTS[o.shield].color : '';
  el.style.display = 'block';
  el.textContent = o.immune ? 'IMMUNE' : Math.max(1, Math.round(amount)); // U19: the immune damage marker
  dmgSide = -dmgSide;
  const p = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.15 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3));
  dmgActive.push({ el, enemy, pos: p, amount, born: G.time, life: 0.8, crit: !!o.crit, side: dmgSide * (0.8 + Math.random() * 0.4) });
  if (dmgActive.length > 70) { const d = dmgActive.shift(); d.el.style.display = 'none'; dmgPool.push(d.el); }
}
function updateDamageNumbers(dt) {
  for (let i = dmgActive.length - 1; i >= 0; i--) {
    const d = dmgActive[i];
    d.life -= dt;
    if (d.life <= 0) { d.el.style.display = 'none'; dmgPool.push(d.el); dmgActive.splice(i, 1); continue; }
    _p.copy(d.pos).project(G.camera);
    if (_p.z > 1) { d.el.style.opacity = '0'; continue; }
    const off = dmgDrift(d.side, 0.8 - d.life);
    const x = (_p.x * 0.5 + 0.5) * innerWidth + off.x, y = (-_p.y * 0.5 + 0.5) * innerHeight + off.y;
    const sc = 0.85 + Math.max(0, d.life - 0.6) * 2.75; // pops in big, then settles
    d.el.style.opacity = Math.min(1, d.life * 3).toFixed(2);
    d.el.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) translate(-50%,-50%) scale(${sc.toFixed(2)})`;
  }
}

// enemy name + health plate above the enemy's head: shown while the crosshair is on it, fades ~1 s after looking away
const aimRay = new THREE.Raycaster(), _aimFwd = new THREE.Vector3();
let plateE = null, plateHold = 0;
const PLATE_HOLD = 1, PLATE_FADE = 0.6;
const PLATE_CENTER = 24 + 5 + 63; // icon + gap + half the bar at 100% HUD scale: the bar, not the icon, sits over the head
function aimedEnemy() {
  const cam = G.camera;
  cam.getWorldDirection(_aimFwd);
  aimRay.set(cam.getWorldPosition(_p), _aimFwd);
  aimRay.far = 120;
  for (const h of aimRay.intersectObjects(getHitTargets(), false)) {
    const e = h.object.userData.enemy;
    if (!e) return null; // a wall or prop is in the way
    if (e.alive) return e.isBoss ? null : e;
  }
  return null;
}
const _head = new THREE.Vector3();
function updateEnemyPlate(dt) {
  const e = G.player.dead ? null : aimedEnemy();
  if (e) {
    if (e !== plateE) {
      const imm = !!G.mission?.lightImmune; // U19: 51+ under-Light, a "?" in place of the faction emblem and a scrambled name
      plateE = e; setText(hud.plateName, 'epn', imm ? scrambleName(e.name) : e.name);
      const fk = imm ? '?' : e.faction;
      if (cache.get('epf') !== fk) { cache.set('epf', fk); hud.plateIco.innerHTML = imm ? '<span class="ep-unknown">?</span>' : e.isGuardian ? '' : factionIcon(e.faction); hud.plateIco.title = imm ? 'Unknown' : e.isGuardian ? 'Guardian' : FACTION_NAMES[e.faction]; }
      setClass(hud.plate, 'epm', 'major', e.tier === 'major'); // orange bar for majors, red for minors (U13b)
    }
    plateHold = PLATE_HOLD;
  } else plateHold = Math.max(0, plateHold - dt);
  const show = !!plateE && plateHold > 0;
  setClass(hud.plate, 'ep', 'hidden', !show);
  if (!show) { plateE = null; return; }
  // track the enemy: just above its head, hidden while it's behind the camera
  _head.copy(plateE.headPos(_head)); _head.y += 0.35 + 0.15 * (plateE.scale ?? plateE.def.scale);
  _head.project(G.camera);
  const behind = _head.z > 1;
  const x = (_head.x * 0.5 + 0.5) * innerWidth, y = (-_head.y * 0.5 + 0.5) * innerHeight;
  const ps = effHudScale(); // the plate follows HUD scale (its CSS sizes use --hud-scale)
  hud.plate.style.transform = `translate(${(x - PLATE_CENTER * ps).toFixed(0)}px, ${y.toFixed(0)}px) translate(0, -100%)`;
  setStyle(hud.plate, 'epo', 'opacity', behind ? '0' : Math.min(1, plateHold / PLATE_FADE).toFixed(2));
  setStyle(hud.plateHp, 'eph', 'width', `${(Math.max(0, plateE.hp) / plateE.maxHp * 100).toFixed(1)}%`);
  const sh = plateE.maxShield ? plateE.shield / plateE.maxShield : 0;
  setStyle(hud.plateSh, 'eps', 'width', `${(sh * 100).toFixed(1)}%`);
  if (sh > 0) setStyle(hud.plateSh, 'epsc', 'background', ELEMENTS[plateE.shieldEl].color);
  // debuffs (js/status.js ENEMY_STATUS)
  const db = plateE.status.list();
  const dbKey = db.map((x) => x.id).join(',');
  if (cache.get('epdb') !== dbKey) { cache.set('epdb', dbKey); hud.plateDb.innerHTML = db.map((x) => `<span class="ep-db" style="--dc:${x.def.color}" title="${x.def.name}">${x.def.glyph}</span>`).join(''); }
}

// buff HUD: the player's status effects (js/status.js); general above the abilities, weapon effects below
const buffChips = new Map();
const SCOPE_LABEL = { grenade: 'Grenade', melee: 'Melee', class: 'Class' };
/** U9: the armor charge counter. Shown while a socketed mod uses armor charge; one pip per stack it can hold. */
/** H23: the Broodweaver's perched threadlings, five slots over the super bar. */
function updatePerch(P) {
  const on = P.cls.subclassId === 'broodweaver';
  setClass(hud.perch, 'pch', 'hidden', !on);
  if (!on) return;
  const n = P.perchN?.() ?? 0, key = String(n);
  if (hud.perchN !== key) { hud.perchN = key; hud.perchSlots.innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); }
}

function updateCharge(P) {
  const on = P.modsOn && usesCharge(P.ap);
  setClass(hud.charge, 'chg', 'hidden', !on);
  if (!on) return;
  const max = P.chargeMax(), n = P.armorCharge, key = `${n}/${max}`;
  if (hud.chargeN !== key) { hud.chargeN = key; hud.chargePips.innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); }
  setClass(hud.charge, 'chge', 'empty', n <= 0);
  setStyle(hud.chargeBar, 'chgb', 'width', n > 0 ? `${Math.round((P.armorChargeT / P.chargeDur()) * 100)}%` : '0%');
}

function updateBuffs() {
  const live = new Set();
  for (const s of G.player.status.list()) {
    const key = s.scope == null ? s.id : `${s.id}@${s.scope}`;
    live.add(key);
    let c = buffChips.get(key);
    if (!c) {
      const el = document.createElement('div');
      el.className = 'buff' + (s.def.exotic ? ' exo' : '');
      el.style.setProperty('--bc', s.def.color);
      const label = s.def.name + (SCOPE_LABEL[s.scope] ? `: ${SCOPE_LABEL[s.scope]}` : '');
      el.innerHTML = `<span class="b-ico">${s.def.glyph}</span><span class="b-name">${esc(label)}</span><span class="b-st"></span><span class="b-t"></span><i class="b-bar"></i>`;
      hud.buffs[s.def.group].appendChild(el);
      c = { el, st: el.querySelector('.b-st'), t: el.querySelector('.b-t'), bar: el.querySelector('.b-bar'), v: {} };
      buffChips.set(key, c);
    }
    const timed = s.t !== Infinity;
    const st = s.stacks > 1 ? `x${s.stacks}` : '';
    const t = timed ? (s.t < 3 ? s.t.toFixed(1) : String(Math.ceil(s.t))) : '';
    const w = timed && s.max > 0 ? `${Math.max(0, (s.t / s.max) * 100).toFixed(0)}%` : '0%';
    if (c.v.st !== st) { c.v.st = st; c.st.textContent = st; }
    if (c.v.t !== t) { c.v.t = t; c.t.textContent = t; }
    if (c.v.w !== w) { c.v.w = w; c.bar.style.width = w; }
  }
  for (const [key, c] of buffChips) if (!live.has(key)) { c.el.remove(); buffChips.delete(key); }
}

// death
export function showDeath(title, sub) {
  const el = $('#death');
  el.classList.remove('hidden');
  el.querySelector('.d-title').textContent = title;
  el.querySelector('.d-sub').textContent = sub;
}
export function updateDeath(text) { const el = $('#death .d-timer'); if (el && el.textContent !== text) el.textContent = text; }
export function hideDeath() { $('#death').classList.add('hidden'); }

export function setLockHint(show) { $('#lock-hint').classList.toggle('hidden', !show || isMobile()); } // U26: a phone has no pointer lock to ask for

// ---------------------------------------------------------------------------
// Pause / complete / failed
// ---------------------------------------------------------------------------
/** H27: redraw the pause menu from a sub-screen (Controls); showPause itself only opens it from play. */
function backToPause() {
  if (G.mpMenu) G.mpMenu = false; else if (G.state === 'paused') G.state = 'playing';
  showPause();
}

export function showPause() {
  if (G.state !== 'playing' || G.mpMenu) return;
  const coop = !!G.mission?.coop;
  if (coop) G.mpMenu = true; else G.state = 'paused';
  unlockPointer();
  const s = G.save.settings;
  const el = $('#pause');
  el.classList.remove('hidden');
  el.innerHTML = `
    <div class="modal">
      <div class="eyebrow">${esc(G.mission.def.name)}</div>
      <h1 class="screen-title">${coop ? 'Menu' : 'Paused'}</h1>
      ${coop ? '<p class="desc">Your fireteam keeps playing while this menu is open.</p>' : ''}
      <nav class="tabs pause-tabs">
        <button class="tab on" data-ptab="game">Game</button>
        <button class="tab" data-ptab="sound">Sound</button>
      </nav>
      ${hordeRun() ? totalsHtml(hordeRun()) : ''}
      <div class="settings" id="ptab-game">
        <label>Mouse sensitivity <span id="v-sens">${s.sens.toFixed(2)}</span><input type="range" id="s-sens" min="0.2" max="3" step="0.05" value="${s.sens}"></label>
        <label>Field of view <span id="v-fov">${s.fov}</span><input type="range" id="s-fov" min="65" max="105" step="1" value="${s.fov}"></label>
        <label class="toggle-row">Full Auto <span class="hint">Hold the trigger on semi-auto weapons (fires at the weapon's own rate)</span><input type="checkbox" id="s-auto" ${s.fullAuto ? 'checked' : ''}></label>
        <label class="toggle-row">Dropship entrances <span class="hint">Reinforcements arrive by ship or gate instead of appearing. Turn off on a slow machine</span><input type="checkbox" id="s-drops" ${dropshipsOn() ? 'checked' : ''}></label>
        <label class="toggle-row">Skip cutscenes <span class="hint">Story scenes play every time you go through the campaign. Turn on to skip them</span><input type="checkbox" id="s-cuts" ${s.skipCutscenes ? 'checked' : ''}></label>
        <label>HUD scale <span id="v-hud">${Math.round((s.hudScale ?? 1) * 100)}%</span><input type="range" id="s-hud" min="${HUD_SCALE.min}" max="${HUD_SCALE.max}" step="${HUD_SCALE.step}" value="${s.hudScale ?? 1}"></label>
      </div>
      <div class="settings hidden" id="ptab-sound">
        <label>Volume <span id="v-vol">${Math.round(s.volume * 100)}%</span><input type="range" id="s-vol" min="0" max="1" step="0.05" value="${s.volume}"></label>
        <label>Music <span id="v-mus">${Math.round((s.musicVolume ?? 0.5) * 100)}%</span><input type="range" id="s-mus" min="0" max="1" step="0.05" value="${s.musicVolume ?? 0.5}"></label>
        <label>Ambiance <span id="v-amb">${Math.round((s.ambianceVolume ?? 1) * 100)}%</span><input type="range" id="s-amb" min="0" max="1" step="0.05" value="${s.ambianceVolume ?? 1}"></label>
        <label>Effects <span id="v-fx">${Math.round((s.effectsVolume ?? 1) * 100)}%</span><input type="range" id="s-fx" min="0" max="1" step="0.05" value="${s.effectsVolume ?? 1}"></label>
        <label>NPC Voice <span id="v-voice">${Math.round((s.voiceVolume ?? 1) * 100)}%</span><input type="range" id="s-voice" min="0" max="1" step="0.05" value="${s.voiceVolume ?? 1}"></label>
      </div>
      ${padSettingsHtml()}
      ${touchSettingsHtml()}
      <div class="row-btns">
        <button class="btn primary" id="p-resume">Resume</button>
        <button class="btn" id="p-controls">Controls</button>
        <button class="btn danger" id="p-abandon">${G.mission.tower ? (coop && net.isHost ? 'Return Fireteam to Orbit' : 'Return to Orbit') : coop ? (net.isHost ? 'End Mission for Fireteam' : 'Leave Mission') : 'Abandon Mission'}</button>
      </div>
      <div class="ctl-grid">${(padActive() ? PAD_CONTROLS : controlsList(liveBinds())).map(([k, v]) => `<div class="ctl"><kbd>${esc(k)}</kbd><span>${v}</span></div>`).join('')}</div>
      <p class="terms-link"><a href="#" id="p-terms">Terms &amp; Privacy</a></p>
    </div>`;
  const P = G.player;
  $('#s-sens').addEventListener('input', (e) => { s.sens = +e.target.value; $('#v-sens').textContent = s.sens.toFixed(2); P.sens = 0.0022 * s.sens; writeSave(G.save); });
  $('#s-fov').addEventListener('input', (e) => { s.fov = +e.target.value; $('#v-fov').textContent = s.fov; P.baseFov = s.fov; writeSave(G.save); });
  $('#s-auto').addEventListener('change', (e) => { s.fullAuto = e.target.checked; writeSave(G.save); });
  $('#s-drops').addEventListener('change', (e) => setDropshipsOn(e.target.checked));
  $('#s-cuts').addEventListener('change', (e) => { s.skipCutscenes = e.target.checked; writeSave(G.save); }); // U33
  $('#s-hud').addEventListener('input', (e) => { s.hudScale = +e.target.value; $('#v-hud').textContent = `${Math.round(s.hudScale * 100)}%`; applyHudScale(); writeSave(G.save); });
  $('#s-mus').addEventListener('input', (e) => { s.musicVolume = +e.target.value; $('#v-mus').textContent = `${Math.round(s.musicVolume * 100)}%`; setMusicVolume(s.musicVolume); writeSave(G.save); });
  $('#s-fx').addEventListener('input', (e) => { s.effectsVolume = +e.target.value; $('#v-fx').textContent = `${Math.round(s.effectsVolume * 100)}%`; setEffectsVolume(s.effectsVolume); writeSave(G.save); });
  $('#s-amb').addEventListener('input', (e) => { s.ambianceVolume = +e.target.value; $('#v-amb').textContent = `${Math.round(s.ambianceVolume * 100)}%`; setAmbianceVolume(s.ambianceVolume); writeSave(G.save); });
  $('#s-voice').addEventListener('input', (e) => { s.voiceVolume = +e.target.value; $('#v-voice').textContent = `${Math.round(s.voiceVolume * 100)}%`; setVoiceVolume(s.voiceVolume); writeSave(G.save); });
  $$('.pause-tabs .tab').forEach((b) => b.addEventListener('click', () => { sfx.ui(); $$('.pause-tabs .tab').forEach((x) => x.classList.toggle('on', x === b)); $('#ptab-game').classList.toggle('hidden', b.dataset.ptab !== 'game'); $('#ptab-sound').classList.toggle('hidden', b.dataset.ptab !== 'sound'); }));
  $('#s-vol').addEventListener('input', (e) => { s.volume = +e.target.value; $('#v-vol').textContent = `${Math.round(s.volume * 100)}%`; setVolume(s.volume); writeSave(G.save); });
  bindTouchSettings(el, backToPause);
  bindPadSettings(el);
  $('#p-resume').addEventListener('click', resumeGame);
  $('#p-controls').addEventListener('click', () => { sfx.ui(); openControls(el, backToPause); }); // H27
  $('#p-terms').addEventListener('click', (e) => { e.preventDefault(); openTerms(); });
  $('#p-abandon').addEventListener('click', () => { el.classList.add('hidden'); G.mpMenu = false; abandonMission(); });
}

/** I from anywhere: Orbit opens the Character tab; a mission or patrol opens it over the paused game (co-op keeps running behind it). */
export function toggleCharacter() {
  if (!G.invOpen && G.mission?.act?.roguelike && G.state !== 'orbit') { centerMessage('Locked', 'No Character screen during a Roguelike run', 1.5); return; } // H35: it would hand back your own loadout
  if (G.invOpen) { if (!modsScreen?.isConnected && !lootScreenOpen()) resumeGame(); return; } // H45: isConnected: a re-render can drop the Mods screen without closing it
  if (G.state === 'orbit') {
    if (orbitTab === 'character' || modsScreen?.isConnected || lootScreenOpen()) return;
    orbitTab = 'character'; flySlot = null; renderOrbit();
    return;
  }
  const pauseUp = !$('#pause').classList.contains('hidden'); // the pause menu itself may be showing
  if (!G.mission || (G.state === 'playing' && G.mpMenu && !pauseUp) || !['playing', 'paused'].includes(G.state)) return; // not while a Tower terminal or the like is up
  if (G.state === 'playing' && !G.mpMenu) { if (G.mission.coop) G.mpMenu = true; else G.state = 'paused'; } // same pause rules as the pause menu
  G.invOpen = true;
  unlockPointer();
  $('#pause').classList.add('hidden');
  $('#hud').classList.add('hidden');
  flySlot = null; vaultOpen = false;
  renderCharOverlay();
}

/** The Orbit Character screen, shown full screen in a mission. main.js renders the menu scene behind it while this is open. */
function renderCharOverlay() {
  const o = $('#orbit');
  o.classList.remove('hidden');
  o.classList.add('in-mission');
  o.innerHTML = `
    <header class="topbar">
      <div class="cm-title">Character</div>
      <div class="cm-sub">${esc(G.mission.def.name)}  ·  ${G.mission.coop ? 'Your fireteam keeps playing' : 'Paused'}</div>
      <button class="btn primary" id="cm-close">Back to the fight <kbd>${esc(keyName('character'))}</kbd></button>
    </header>
    <main id="orbit-main" class="tab-character"></main>`;
  $('#cm-close').addEventListener('click', resumeGame);
  renderCharScreen($('#orbit-main'));
}

/** Close the in-mission Character screen and put whatever changed onto the live player. */
function endCharOverlay() {
  G.invOpen = false;
  flySlot = null; vaultOpen = false; modsScreen = null;
  hideTip();
  const o = $('#orbit');
  o.classList.add('hidden');
  o.classList.remove('in-mission');
  o.innerHTML = '';
  $('#hud').classList.remove('hidden');
  const s = G.save, P = G.player;
  if (!P || !G.mission) return;
  WEAPON_SLOTS.forEach((slot, i) => { // weapons: swap any slot whose item changed (keeps the ammo you carried)
    const it = getEquipped(s, slot), w = P.weapons[i];
    if (it && w && (w.item.id !== it.id || w.item.power !== it.power)) P.swapWeapon(i, it);
  });
  P.refreshArmor(s); // armor, mods and set bonuses
  P.applyStats(); // H45: the new armor's stats take effect now, not at the next armor-charge change
  renderWeaponRows();
}

/** Esc on the in-mission Character screen: close the flyout, vault or panel on top first, then the screen. */
export function charEscape() {
  if ($('#sp-full') && !$('#sp-full').classList.contains('hidden')) { closeModify(); return; }
  if (flySlot || vaultOpen || ($('#cs-panel') && !$('#cs-panel').classList.contains('hidden'))) { closeFly(); closeVault(); $('#cs-panel')?.classList.add('hidden'); return; }
  resumeGame();
}

/** HUD scale setting (70%-200%), applied to every HUD panel and the enemy plate through a CSS variable. */
/** U26: the HUD scale in force. A phone draws the HUD smaller (a 402 point tall screen), on top of the player's own setting. */
const PHONE_HUD = 0.62;
function effHudScale() { return (G.save?.settings.hudScale ?? 1) * (isMobile() ? PHONE_HUD : 1); }
export function applyHudScale() {
  document.documentElement.style.setProperty('--hud-scale', String(effHudScale()));
}

export function resumeGame() {
  if (G.invOpen) endCharOverlay();
  if (G.mpMenu) { G.mpMenu = false; $('#pause').classList.add('hidden'); lockPointer(); return; }
  if (G.state !== 'paused') return;
  $('#pause').classList.add('hidden');
  G.state = 'playing';
  lockPointer();
}

function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function showComplete(M) {
  showOnly('complete');
  const el = $('#complete');
  const loot = M.loot;
  el.innerHTML = `
    <div class="modal wide">
      <div class="eyebrow">${M.loc.name}</div>
      <h1 class="screen-title gold">${M.act ? `${esc(M.act.name)} Complete` : M.def.id === 'lev1' ? 'Campaign Complete' : 'Mission Complete'}</h1>
      <div class="m-name-big">${esc(M.def.name)}${M.firstClear ? '<span class="tag new">First clear</span>' : ''}</div>
      ${M.def.id === 'lev1' ? `<p class="desc campaign-end">The Emperor on the throne was never the Emperor. Somewhere deeper in the Leviathan, the real Calus is still waiting.</p>` : ''}
      <div class="summary">
        <div><b>${fmtTime(G.time * 1000)}</b><span>Time</span></div>
        ${M.act ? `<div><b>${M.wave}</b><span>Waves</span></div>` : ''}
        <div><b>${M.kills}</b><span>Kills</span></div>
        <div><b>${M.crits}</b><span>Precision kills</span></div>
        <div><b>${M.deaths}</b><span>Deaths</span></div>
        <div><b>⬡ ${M.rewardGlimmer ?? 0}</b><span>Glimmer</span></div>
        <div><b>+${(M.xp || 0).toLocaleString()}</b><span>XP</span></div>
        <div><b>${playerLevel(G.save)}</b><span>Level</span></div>
        <div><b>◆ ${playerPower(G.save)}</b><span>Light</span></div>
      </div>
      <div class="eyebrow">Rewards  ·  ${loot.length} item${loot.length === 1 ? '' : 's'}</div>
      <div class="grid rewards">${loot.map((it) => itemCard(it)).join('')}${M.rewardShader ? `<div class="item shader-card" style="--rc:#c9a6ff"><div class="it-top">${shaderSwatch(M.rewardShader)}<span class="it-name">${esc(SHADERS[M.rewardShader].name)}</span></div><div class="it-sub">Shader  ·  apply it on the Character screen</div></div>` : ''}</div>
      <div class="row-btns">
        <button class="btn primary" id="c-orbit">Return to Orbit</button>
        <button class="btn" id="c-inv">View Character</button>
        <button class="btn" id="c-replay">Replay</button>
      </div>
    </div>`;
  if (M.unlocks?.length) { const ev = M.unlocks; M.unlocks = null; runUnlocks(G.save, ev); } // U20b: the unlock animation plays over the summary, then its reward menu
  $('#c-orbit').addEventListener('click', () => abandonMission());
  $('#c-inv').addEventListener('click', () => { orbitTab = 'character'; flySlot = null; abandonMission(); });
  if (M.coop && !net.isHost) $('#c-replay').remove();
  else $('#c-replay').addEventListener('click', () => { lockPointer(); if (net.isHost) { if (M.dungeon) launchDungeon(M.dungeon.id); else if (M.exotic) launchExotic(M.exotic.id); else if (M.act) launchActivity(M.act.id); else launchFireteam(M.li, M.mi); } else retryMission(); });
}

/** U28: the five-step track of a Blitz run (done, current, upcoming) with each mission's name. */
function blitzTrack(run, failed = false) {
  return `<div class="bz-track">${run.missions.map((m, i) => {
    const st = run.done || i < run.step ? 'done' : i === run.step ? (failed ? 'dead' : 'now') : 'next';
    return `<div class="bz-step ${st}"><i>${i + 1}</i><span>${esc(LOCATIONS[m.li].missions[m.mi].name)}</span><small>${esc(LOCATIONS[m.li].name)}</small></div>`;
  }).join('')}</div>`;
}

/**
 * U28: between Blitz missions. The mission's cache has paid; the leader (or a solo player) takes the run to the next one, on a short
 * countdown or a click. Members wait for the leader. Leaving ends the run.
 */
export function showBlitzCard(M, next) {
  showOnly('complete');
  const el = $('#complete');
  const lead = !M.coop || net.isHost;
  const up = runMission(next), upDef = LOCATIONS[up.li].missions[up.mi];
  const done = next.step; // missions cleared
  el.innerHTML = `
    <div class="modal wide bz-card">
      <div class="eyebrow">Mission Blitz  ·  ${done} of ${BLITZ_LENGTH} cleared</div>
      <h1 class="screen-title gold">${esc(runLabel(next))}</h1>
      <div class="m-name-big">Next: ${esc(upDef.name)}<span class="tag new">${esc(LOCATIONS[up.li].name)}</span></div>
      ${blitzTrack(next)}
      <p class="desc">${lead ? 'Full health, ammo and super for the next mission. No revives.' : 'Waiting for the fireteam leader to start the next mission.'}${M.loot.length ? ` Items found in ${esc(M.def.name)}: ${M.loot.length}.` : ''}</p>
      <div class="row-btns">
        ${lead ? `<button class="btn primary" id="bz-next">Next mission<span id="bz-count"></span></button>` : ''}
        <button class="btn" id="bz-leave">Leave Blitz</button>
      </div>
    </div>`;
  $('#bz-leave').addEventListener('click', () => abandonMission());
  if (!lead) return;
  let left = 8, fired = false;
  const go = () => { if (fired || G.mission !== M || G.state !== 'complete') return; fired = true; lockPointer(); launchBlitz(next); };
  $('#bz-next').addEventListener('click', go);
  const tick = () => {
    if (fired || G.mission !== M || G.state !== 'complete') return;
    const c = $('#bz-count');
    if (c) c.textContent = `  ·  ${left}`;
    if (left-- <= 0) { go(); return; }
    setTimeout(tick, 1000);
  };
  tick();
}

/** U28: the fifth mission is cleared. The run reward: the exotic pick menu (also reopens in Orbit if you decide later) and the fireteam's legendaries. */
export function showBlitzDone(M, run) {
  showOnly('complete');
  const el = $('#complete');
  const R = M.blitzReward, rec = blitzRecord(G.save);
  el.innerHTML = `
    <div class="modal wide bz-card">
      <div class="eyebrow">Mission Blitz</div>
      <h1 class="screen-title gold">Mission Blitz Complete</h1>
      <div class="m-name-big">${BLITZ_LENGTH} of ${BLITZ_LENGTH} cleared<span class="tag new">Clear ${rec.clears}</span></div>
      ${blitzTrack(run)}
      <p class="desc">Choose your exotic. ${R.legendaries.length ? `Your fireteam added ${R.legendaries.length} legendary drop${R.legendaries.length === 1 ? '' : 's'}.` : ''}</p>
      ${R.legendaries.length ? `<div class="grid rewards">${R.legendaries.map((it) => itemCard(it)).join('')}</div>` : ''}
      <div class="row-btns">
        <button class="btn primary" id="bz-pick">Choose your exotic</button>
        <button class="btn" id="bz-orbit">Return to Orbit</button>
      </div>
    </div>`;
  const pick = () => { if (G.save.pendingMenus?.includes(R.menu)) openRewardMenu(G.save, R.menu); else $('#bz-pick').disabled = true; };
  $('#bz-pick').addEventListener('click', pick);
  $('#bz-orbit').addEventListener('click', () => abandonMission());
  setTimeout(() => { if (G.mission === M && G.state === 'complete') pick(); }, 700);
}

export function showFailed(M) {
  showOnly('failed');
  if (M.blitz) { showBlitzFailed(M); return; }
  const cleared = M.act ? (M.phase === 'combat' ? M.wave - 1 : M.wave) : 0;
  const el = $('#failed');
  el.innerHTML = `
    <div class="modal">
      <div class="eyebrow">${M.loc.name}</div>
      <h1 class="screen-title red">${M.act ? `${esc(M.act.name)} Over` : 'Mission Failed'}</h1>
      <p class="desc">${M.act ? `You cleared ${cleared} wave${cleared === 1 ? '' : 's'}${M.act.waves === Infinity && cleared > 0 && cleared >= (G.save.records?.[M.act.id] || 0) ? ', a new record' : ''}.` : (M.tier === 'ultimate' ? `Ultimate allows no deaths: ${esc(M.def.name)} starts over.` : `You ran out of ${M.coop ? 'lives' : 'revives'} in ${esc(M.def.name)}.`)} Loot you picked up along the way is yours to keep.</p>
      <div class="summary">${M.act ? `<div><b>${cleared}</b><span>Waves cleared</span></div>` : ''}<div><b>${M.kills}</b><span>Kills</span></div><div><b>${M.loot.length}</b><span>Items found</span></div><div><b>+${(M.xp || 0).toLocaleString()}</b><span>XP</span></div><div><b>◆ ${playerPower(G.save)}</b><span>Light</span></div></div>
      <div class="row-btns">
        <button class="btn primary" id="f-retry">Retry</button>
        <button class="btn" id="f-orbit">Return to Orbit</button>
      </div>
    </div>`;
  if (M.coop && !net.isHost) $('#f-retry').remove();
  else $('#f-retry').addEventListener('click', () => { lockPointer(); if (net.isHost) { if (M.dungeon) launchDungeon(M.dungeon.id); else if (M.exotic) launchExotic(M.exotic.id); else if (M.act) launchActivity(M.act.id); else launchFireteam(M.li, M.mi); } else retryMission(); });
  $('#f-orbit').addEventListener('click', () => abandonMission());
}

/** U28: a death (or a wipe) ended the Blitz run. Everyone in the fireteam lands here; the leader can start a new run. */
function showBlitzFailed(M) {
  const el = $('#failed'), run = M.blitz, rec = blitzRecord(G.save);
  const lead = !M.coop || net.isHost;
  el.innerHTML = `
    <div class="modal wide bz-card">
      <div class="eyebrow">Mission Blitz</div>
      <h1 class="screen-title red">Mission Blitz failed at ${run.step + 1} of ${BLITZ_LENGTH}</h1>
      <p class="desc">There are no revives in a Blitz: one death ends the run. ${run.step ? `You cleared ${run.step} mission${run.step === 1 ? '' : 's'}.` : 'You did not clear a mission.'} Loot you picked up along the way is yours to keep.</p>
      ${blitzTrack(run, true)}
      <div class="summary"><div><b>${run.step}</b><span>Missions cleared</span></div><div><b>${rec.best} of ${BLITZ_LENGTH}</b><span>Best run</span></div><div><b>${M.kills}</b><span>Kills</span></div><div><b>${M.loot.length}</b><span>Items found</span></div></div>
      <div class="row-btns">
        ${lead ? '<button class="btn primary" id="bz-again">New Blitz</button>' : ''}
        <button class="btn" id="bz-orbit">Return to Orbit</button>
      </div>
    </div>`;
  $('#bz-again')?.addEventListener('click', () => { lockPointer(); launchBlitz(); });
  $('#bz-orbit').addEventListener('click', () => abandonMission());
}

// ---------------------------------------------------------------------------
// Co-op HUD bits
// ---------------------------------------------------------------------------
export function makeNameplate(name, color) {
  const el = document.createElement('div');
  el.className = 'nameplate';
  el.style.setProperty('--nc', color);
  el.textContent = name;
  $('#nameplates').appendChild(el);
  return el;
}

export function updateRoster(rows) {
  const el = $('#roster');
  el.classList.toggle('hidden', rows.length < 2);
  el.innerHTML = rows.map((r) => `<div class="ro${r.dead ? ' down' : ''}${r.me ? ' me' : ''}"><span class="ro-dot" style="background:${CLASSES[r.cls]?.color || '#fff'}"></span><span class="ro-n">${esc(r.name)}</span><i><em style="width:${Math.round(clamp(r.h ?? 1, 0, 1) * 100)}%"></em></i></div>`).join('');
}

export function hideOverlays() {
  for (const id of ['pause', 'complete', 'failed']) $('#' + id).classList.add('hidden');
  G.mpMenu = false;
  G.invOpen = false;
}

// H45: a failed save write (storage full or blocked) used to be silent
saveHooks.onWriteFail = () => {
  const msg = 'Progress could not be saved: browser storage is full or blocked.';
  if (G.state === 'playing') feed(msg, '#ff8a6b'); else orbitNotice(msg);
};

export function orbitNotice(text) {
  const n = document.createElement('div');
  n.className = 'orbit-toast';
  n.textContent = text;
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 4500);
}

/** Show the Install App button only when the browser offers installation. */
export function refreshInstall() {
  $('#install-app')?.classList.toggle('hidden', !G.installPrompt);
}

/** H27: the live bind table (the save's, once one is loaded). */
function liveBinds() { syncLive(G.save?.settings.keybinds); return liveKeybinds().binds; }

// U37: the bow sight readout. The brackets close as the draw fills, snap shut at full and shake as the hold gives out.
function updateBowSight(P, w, on) {
  hud.bow ??= $('#bowret');
  const el = hud.bow;
  const key = on ? `${w.sight}` : 'hidden';
  if (el.dataset.k !== key) { el.dataset.k = key; el.className = key; el.dataset.s = ''; }
  if (!on) return;
  const d = Math.min(1, w.draw || 0), left = w.A.draw.hold - (w.hold || 0);
  const state = [
    d >= 1 ? 'full' : d > 0 ? 'drawing' : '',
    d >= 1 && (w.hold || 0) <= BOW.perfect ? 'perfect' : '',
    d >= 1 && left < BOW.warn ? 'failing' : '',
    w.rodArmed ? 'armed' : '',
    w.has('poisonarrow') && d >= BOW.forgive && (w.hold || 0) <= BOW.monarque.window ? 'poison' : '',
    P.ringUp() ? 'ringup' : '',
    P.adsT > 0.5 ? 'aim' : '',
    w.reloading || w.ammo <= 0 ? 'nock' : '',
  ].filter(Boolean).join(' ');
  if (el.dataset.s !== state) { el.dataset.s = state; el.className = `${key} ${state}`; }
  el.style.setProperty('--d', d.toFixed(3));
  el.style.setProperty('--f', `${Math.round(8 + 40 * forkAngle(P.adsT, d) / BOW.trinity.hip)}px`);
  const pips = el.querySelector('.pips');
  const n = w.has('guidancering') ? w.charges || 0 : -1;
  if (pips.dataset.n !== String(n)) { pips.dataset.n = String(n); [...pips.children].forEach((b, i) => { b.className = i < n ? 'on' : ''; }); }
}
