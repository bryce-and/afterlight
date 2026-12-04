import { G } from './state.js';

// Co-op networking over WebRTC (PeerJS, free public signalling server).
// Star topology: the fireteam leader ("host") runs the mission simulation;
// members send their state, hits and effects to the host, which relays.

const PEER_URL = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const PREFIX = 'afterlight-ft1-';
export const MAX_FIRETEAM = 3;
export const MAX_CRUCIBLE = 12; // U25: a Crucible lobby (the PvE fireteam cap stays MAX_FIRETEAM)
/** The team a joining member goes to: the smaller one (blue on a tie). */
export const balanceTeam = (members) => (members.filter((m) => m.team === 'red').length < members.filter((m) => m.team !== 'red').length ? 'red' : 'blue');
/** The lobby size for a selection: the Crucible pick (li -5) opens up to MAX_CRUCIBLE, everything else is a 3-player fireteam. */
export const capFor = (sel) => (sel?.li === -5 ? MAX_CRUCIBLE : MAX_FIRETEAM);

export const net = {
  role: 'solo', // solo | host | client
  peer: null,
  conns: new Map(), // host: peerId -> DataConnection
  hostConn: null, // client: connection to the host
  myId: null,
  code: null,
  members: [], // [{ id, name, cls, power, level }]
  cap: MAX_FIRETEAM, // how many may be in the lobby: the host's selection decides (capFor)
  sel: null, // host's selected mission { li, mi }
  ready: [], // member ids that readied up for the selected mission (host decides, members mirror)
  onAllReady: null, // host UI hook: every member is ready, launch the selection
  status: '',
  handlers: {},
  duplicates: [], // message types registered more than once (tools/tests.js requires none)
  onLobby: null, // UI hook
  get active() { return this.role !== 'solo'; },
  get isHost() { return this.role === 'host'; },
  get isClient() { return this.role === 'client'; },
  count() { return this.active ? Math.max(1, this.members.length) : 1; },
  on(type, fn) {
    if (this.handlers[type]) { this.duplicates.push(type); console.error(`net.on('${type}') registered twice: the later handler replaces the earlier one`); } // H49: a shared type silently broke the Crucible snapshot
    this.handlers[type] = fn;
  },
};

// ?localtest: connect tabs of the same browser through a BroadcastChannel
// instead of WebRTC, so co-op can be tested on one computer.
const LOCAL_TEST = new URLSearchParams(location.search).has('localtest');

class LocalConn {
  constructor(owner, remoteId) { this.owner = owner; this.peer = remoteId; this.open = false; this.h = {}; }
  on(ev, fn) { (this.h[ev] ??= []).push(fn); }
  emit(ev, ...a) { for (const fn of this.h[ev] || []) fn(...a); }
  send(data) { if (this.open) this.owner.post({ to: this.peer, k: 'data', p: data }); }
  close() { if (!this.open) return; this.owner.post({ to: this.peer, k: 'close' }); this.closed(); }
  opened() { this.open = true; this.emit('open'); }
  closed() { if (!this.open) return; this.open = false; this.owner.conns.delete(this.peer); this.emit('close'); }
}

class LocalPeer {
  constructor(id) {
    this.id = id || `local-${Math.random().toString(36).slice(2, 10)}`;
    this.h = {}; this.conns = new Map(); this.open = true; this.destroyed = false;
    this.bc = new BroadcastChannel('afterlight-localtest');
    this.bc.onmessage = (ev) => this.rx(ev.data);
    setTimeout(() => this.emit('open', this.id), 0);
  }
  on(ev, fn) { (this.h[ev] ??= []).push(fn); }
  emit(ev, ...a) { for (const fn of this.h[ev] || []) fn(...a); }
  post(m) { if (!this.destroyed) this.bc.postMessage({ ...m, from: this.id }); }
  connect(id) {
    const c = new LocalConn(this, id);
    this.conns.set(id, c);
    this.post({ to: id, k: 'connect' });
    setTimeout(() => { if (!c.open) this.emit('error', Object.assign(new Error('not found'), { type: 'peer-unavailable' })); }, 3000);
    return c;
  }
  rx(m) {
    if (m.to !== this.id || this.destroyed) return;
    if (m.k === 'connect') {
      const c = new LocalConn(this, m.from);
      this.conns.set(m.from, c);
      this.emit('connection', c);
      this.post({ to: m.from, k: 'accept' });
      setTimeout(() => c.opened(), 0);
    } else if (m.k === 'accept') this.conns.get(m.from)?.opened();
    else if (m.k === 'data') this.conns.get(m.from)?.emit('data', m.p);
    else if (m.k === 'close') this.conns.get(m.from)?.closed();
  }
  reconnect() {}
  destroy() { for (const c of [...this.conns.values()]) c.close(); this.destroyed = true; this.open = false; this.bc.close(); }
}

function loadPeer() {
  if (LOCAL_TEST || window.Peer) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = PEER_URL;
    s.onload = () => res();
    s.onerror = () => rej(new Error('Could not load the multiplayer library. Check your internet connection.'));
    document.head.appendChild(s);
  });
}

const turnedAway = new WeakSet(); // H45: connections refused because the fireteam was full

function makeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}

function openPeer(id) {
  return new Promise((res, rej) => {
    const Ctor = LOCAL_TEST ? LocalPeer : window.Peer;
    const peer = LOCAL_TEST ? new Ctor(id) : id ? new Ctor(id, { debug: 1 }) : new Ctor({ debug: 1 });
    const fail = (err) => { peer.destroy(); rej(err); };
    const t = setTimeout(() => fail(new Error('The matchmaking server did not answer. Try again in a moment.')), 12000);
    peer.on('open', (pid) => { clearTimeout(t); res(peer); });
    peer.on('error', (err) => { clearTimeout(t); fail(err); });
  });
}

const lobbyMsg = () => ({ t: 'lobby', members: net.members, sel: net.sel, ready: net.ready });
function lobbyChanged() {
  if (net.isHost) broadcast(lobbyMsg());
  net.onLobby?.();
}

/** Ready Up rule: launch only with a selection and every current member ready. */
export function readyState(members, ready, sel) {
  const ids = members.map((m) => m.id);
  const count = ids.filter((id) => ready.includes(id)).length;
  return { count, total: ids.length, all: !!sel && ids.length > 0 && count === ids.length };
}

/** Host: a member (or the host) readied up or cancelled. The last one to ready launches the selection. */
function hostSetReady(id, on) {
  if (!net.sel || !net.members.some((m) => m.id === id)) return;
  net.ready = on ? [...new Set([...net.ready, id])] : net.ready.filter((x) => x !== id);
  const st = readyState(net.members, net.ready, net.sel);
  if (st.all) {
    const sel = net.sel;
    net.ready = [];
    lobbyChanged();
    net.onAllReady?.(sel);
    return;
  }
  lobbyChanged();
}

/** Ready Up (or cancel) for the leader's selected mission or activity. */
export function setReady(on) {
  if (net.isHost) hostSetReady(net.myId, on);
  else if (net.isClient) send({ t: 'ready', on: !!on });
}

function dispatch(msg, fromId) {
  const h = net.handlers[msg.t];
  if (h) h(msg, fromId);
}

// ---------------------------------------------------------------------------
// Host
// ---------------------------------------------------------------------------
export async function createFireteam(profile) {
  await loadPeer();
  let peer = null;
  for (let tries = 0; tries < 4 && !peer; tries++) {
    const code = makeCode();
    try { peer = await openPeer(PREFIX + code); net.code = code; }
    catch (e) { if (e.type !== 'unavailable-id') throw e; }
  }
  if (!peer) throw new Error('Could not reserve a fireteam code. Try again.');
  net.peer = peer;
  net.role = 'host';
  net.myId = peer.id;
  net.members = [{ id: peer.id, ...profile, leader: true, team: 'blue' }];
  net.cap = MAX_FIRETEAM;
  net.status = '';
  peer.on('connection', (conn) => {
    conn.on('open', () => {
      if (net.members.length >= net.cap) { turnedAway.add(conn); conn.send({ t: 'full', cap: net.cap }); setTimeout(() => conn.close(), 300); return; }
      net.conns.set(conn.peer, conn);
    });
    conn.on('data', (msg) => {
      if (msg.t === 'hello') {
        if (turnedAway.has(conn)) return; // H45: a connection turned away as full never joins the roster (it used to become a ghost member)
        const num = (v) => (Number.isFinite(+v) ? Math.round(+v) : 0); // H45: a peer's fields are data, never markup
        if (!net.members.some((m) => m.id === conn.peer)) net.members.push({ id: conn.peer, name: String(msg.name ?? 'Guardian').slice(0, 24), cls: String(msg.cls ?? ''), power: num(msg.power), level: num(msg.level), dun: Array.isArray(msg.dun) ? msg.dun.map(String) : [], bz: !!msg.bz, team: balanceTeam(net.members) }); // team: U25 Crucible; dun: U23 unlocked dungeons
        net.ready = []; // the roster changed: everyone readies again
        lobbyChanged();
        dispatch({ t: 'joined', id: conn.peer }, conn.peer);
        return;
      }
      if (msg.t === 'ready') { hostSetReady(conn.peer, msg.on); return; }
      if (msg.t === 'team') { hostSetTeam(conn.peer, msg.team); return; }
      dispatch(msg, conn.peer);
    });
    conn.on('close', () => { if (!turnedAway.has(conn)) dropMember(conn.peer); });
    conn.on('error', () => { if (!turnedAway.has(conn)) dropMember(conn.peer); });
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { console.warn('Peer reconnect failed', e); } });
  lobbyChanged();
  return net.code;
}

function dropMember(id) {
  net.conns.delete(id);
  const m = net.members.find((x) => x.id === id);
  if (!m) return; // H45: a conn that errors and then closes drops once, not twice (a second 'left' and ready reset)
  net.members = net.members.filter((x) => x.id !== id);
  net.ready = []; // the roster changed: everyone readies again
  dispatch({ t: 'left', id, name: m?.name }, id);
  lobbyChanged();
}

/** Host: a member (or the host) picked a Crucible team. */
function hostSetTeam(id, team) {
  const m = net.members.find((x) => x.id === id);
  if (!m || (team !== 'blue' && team !== 'red') || m.team === team) return;
  m.team = team;
  lobbyChanged();
}
/** Pick your Crucible team (Control; Duel assigns its own sides). */
export function setTeam(team) {
  if (net.isHost) hostSetTeam(net.myId, team);
  else if (net.isClient) send({ t: 'team', team });
}

export function setSelection(li, mi) {
  if (net.sel?.li !== li || net.sel?.mi !== mi) net.ready = []; // a new pick: everyone readies again
  net.sel = { li, mi };
  if (net.isHost) net.cap = capFor(net.sel);
  if (net.isHost) broadcast(lobbyMsg());
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------
export async function joinFireteam(code, profile) {
  code = code.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) throw new Error('Fireteam codes are 6 letters or numbers.');
  await loadPeer();
  const peer = await openPeer(null);
  const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
  await new Promise((res, rej) => {
    // the server knows the code but the direct link never opened: usually a strict network/firewall
    const t = setTimeout(() => rej(new Error(`Found fireteam ${code}, but couldn't connect to it directly. Some school, work, or mobile networks block this; try another network.`)), 12000);
    conn.on('open', () => { clearTimeout(t); res(); });
    peer.on('error', (e) => { clearTimeout(t); rej(e.type === 'peer-unavailable' ? new Error(`No fireteam found with code ${code}.`) : e); });
  }).catch((e) => { peer.destroy(); throw e; });
  net.peer = peer;
  net.hostConn = conn;
  net.role = 'client';
  net.myId = peer.id;
  net.code = code;
  net.status = '';
  conn.on('data', (msg) => {
    if (msg.t === 'lobby') { net.members = msg.members; net.sel = msg.sel; net.ready = msg.ready || []; net.onLobby?.(); return; }
    if (msg.t === 'full') { leaveFireteam(`That lobby is full (${msg.cap || MAX_FIRETEAM} players).`); return; }
    dispatch(msg, conn.peer);
  });
  conn.on('close', () => { if (net.isClient) { dispatch({ t: 'hostgone' }); leaveFireteam('The fireteam leader disconnected.'); } });
  conn.send({ t: 'hello', ...profile });
  return code;
}

export function leaveFireteam(reason = '') {
  const wasActive = net.active, peer = net.peer;
  // H45: solo first, then destroy: destroying closes the host link, and a close seen while still a member read as "the leader disconnected"
  Object.assign(net, { role: 'solo', peer: null, hostConn: null, myId: null, code: null, members: [], sel: null, ready: [], cap: MAX_FIRETEAM, status: reason });
  net.conns = new Map();
  try { peer?.destroy(); } catch (e) { console.warn(e); }
  if (wasActive) dispatch({ t: 'disbanded', reason });
  net.onLobby?.();
}

// ---------------------------------------------------------------------------
// Sending
// ---------------------------------------------------------------------------
function safeSend(conn, msg) {
  try { if (conn?.open) conn.send(msg); } catch (e) { console.warn('send failed', e); }
}
/** Host: to every member. Client: to the host. */
export function send(msg) {
  if (net.isHost) broadcast(msg);
  else if (net.isClient) safeSend(net.hostConn, msg);
}
export function broadcast(msg, exceptId = null) {
  for (const [id, c] of net.conns) if (id !== exceptId) safeSend(c, msg);
}
export function sendTo(id, msg) {
  if (net.isHost) safeSend(net.conns.get(id), msg);
}
