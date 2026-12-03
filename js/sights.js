// U31: weapon sights. Hand cannons, shotguns and sidearms roll a sight; every other weapon uses its iron sights (fusions included).
// A sight changes how fast you aim down (`ads`), a little of the zoom (`zoom`), and the reticle drawn while aimed (`ret`, styled in style.css).
export const SIGHTS = {
  iron: { id: 'iron', name: 'Iron Sights', desc: 'The weapon\'s own sights.', ads: 1, zoom: 1, ret: null },
  reddot: { id: 'reddot', name: 'Red Dot', desc: 'A small red dot. Aim down sights 20% faster.', ads: 1.2, zoom: 1, ret: 'reddot' },
  holo: { id: 'holo', name: 'Holographic Ring', desc: 'A ring and dot. A little more zoom.', ads: 1, zoom: 1.12, ret: 'holo' },
  reflex: { id: 'reflex', name: 'Micro Reflex', desc: 'A tiny bright chevron. Aim down sights 10% faster with a touch more zoom.', ads: 1.1, zoom: 1.06, ret: 'reflex' },
};
/** U37: Combat Bow sights are part of the bow: one per frame and per exotic (drawn on the riser, with a draw readout styled `bow-<id>`). */
export const BOW_SIGHTS = {
  ring: { id: 'ring', name: 'Ring Sight', desc: 'An open circle and a centre dot.', ads: 1.1, zoom: 1, ret: 'bow-ring' },
  pin: { id: 'pin', name: 'Pin Sight', desc: 'Stacked pins that mark the arrow\'s drop.', ads: 1, zoom: 1.05, ret: 'bow-pin' },
  gate: { id: 'gate', name: 'Gate Sight', desc: 'A square window with side brackets.', ads: 0.95, zoom: 1, ret: 'bow-gate' },
  yoke: { id: 'yoke', name: 'Harpoon Yoke', desc: 'Two barbed prongs and heavy brackets.', ads: 0.9, zoom: 1, ret: 'bow-yoke' },
  fork: { id: 'fork', name: 'Trident Fork', desc: 'Three prongs that show the split. Glows when Lightning Rod is armed.', ads: 1, zoom: 1, ret: 'bow-fork' },
  crescent: { id: 'crescent', name: 'Winged Crescent', desc: 'Turns green while a release would loose a poison arrow.', ads: 1, zoom: 1.05, ret: 'bow-crescent' },
  hex: { id: 'hex', name: 'Warmind Hex', desc: 'A hexagon with the Guidance Ring charges.', ads: 1, zoom: 1.05, ret: 'bow-hex' },
};
const BOW_EXOTIC_SIGHT = { "Leviathan's Breath": 'yoke', 'Trinity Ghoul': 'fork', 'Le Monarque': 'crescent', 'Hierarchy of Needs': 'hex' };
const bowSight = (item) => BOW_SIGHTS[BOW_EXOTIC_SIGHT[item.name] || (item.frame === 'lightweight' ? 'ring' : item.frame === 'heavyweight' ? 'gate' : 'pin')];
/** Families that roll a sight, and the sights each can roll (weights repeat an id). */
export const SIGHT_POOLS = {
  hand: ['reddot', 'reddot', 'holo', 'reflex'], // the old floating-dot sights are gone from these models, so every one rolls a real sight
  shotgun: ['reddot', 'reddot', 'holo', 'reflex'],
  sidearm: ['reddot', 'reddot', 'holo', 'reflex'],
  forerunner: ['reddot', 'holo'],
};
const stable = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
/** The sight a weapon uses. A hand cannon, shotgun or sidearm saved before the old sights were removed (no `sight`) gets one of the new sights, always the same one for that weapon. Exotics with their own model keep it. */
export function sightFor(item) {
  if (item?.arch === 'bow' || item?.arch === 'leviathan') return bowSight(item);
  if (item?.sight && SIGHTS[item.sight] && item.sight !== 'iron') return SIGHTS[item.sight];
  const pool = SIGHT_POOLS[item?.arch];
  if (pool && (!item.look?.model || item.arch === 'forerunner')) return SIGHTS[pool[stable(item.id || item.name) % pool.length]];
  return SIGHTS.iron;
}
export const rollSight = (arch, rnd = Math.random) => { const p = SIGHT_POOLS[arch]; return p ? p[Math.floor(rnd() * p.length)] : 'iron'; };
