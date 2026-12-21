// Közös statisztika csapatkóddal: a játékosok és a befejezett meccsek a Firebase-ben, teams/KÓD alatt.
// Minden telefon a saját adatait tölti fel, és lehúzza a többiekét. Azonosító szerint fésülünk össze,
// így ugyanaz a meccs (pl. online meccs két telefonról) csak egyszer kerül be.
// Törlésnél és összevonásnál "sírkövet" hagyunk ({ deleted, mergedInto? }), hogy a többi telefon is értesüljön.
//
// teams/KÓD = { created, players: { id: { name, pron?, updated } | { deleted, mergedInto? } },
//               history: { meccsId: bejegyzés | { deleted } } }

import * as online from './online.js';
import { store } from './storage.js';

let applying = false; // a lehúzott adatok mentése ne kerüljön vissza a feltöltési sorba
let flushTimer = null;
let syncing = null;
let listener = () => {};
export const status = { state: 'idle', at: null, error: '' };

export const code = () => store.team()?.code || '';
export const pretty = (c) => (c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c);
export const normalize = (raw) => String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
export function onStatus(f) { listener = f; }
function setStatus(state, error = '') {
  status.state = state; status.error = error;
  if (state === 'ok') status.at = new Date();
  listener();
}

const cleanPlayer = (p) => ({ name: p.name, ...(p.pron ? { pron: p.pron } : {}), updated: Date.now() });

function enqueue(path, value) {
  if (!code()) return;
  const q = store.teamQueue();
  q[path] = value;
  store.setTeamQueue(q);
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => flush().catch(() => {}), 800);
}

// A helyi változások automatikusan a feltöltési sorba kerülnek
store.onChange((kind, d) => {
  if (applying || !code()) return;
  for (const x of d.upserts) {
    if (kind === 'players') enqueue(`players/${x.id}`, cleanPlayer(x));
    else enqueue(`history/${x.id}`, x);
  }
  for (const id of d.removed) enqueue(`${kind}/${id}`, { deleted: Date.now() });
});

export async function flush() {
  const c = code();
  const q = store.teamQueue();
  const keys = Object.keys(q);
  if (!c || !keys.length) return;
  try {
    // Egy kérésben, több helyre (a Firebase "multi-path update")
    for (let i = 0; i < keys.length; i += 200) {
      const part = Object.fromEntries(keys.slice(i, i + 200).map((k) => [k, q[k]]));
      await online.patch(`teams/${c}`, part);
    }
    const now = store.teamQueue();
    for (const k of keys) if (JSON.stringify(now[k]) === JSON.stringify(q[k])) delete now[k];
    store.setTeamQueue(now);
  } catch (err) {
    setStatus('offline', err.message);
    throw err;
  }
}

// Teljes szinkron: feltöltés, lehúzás, összefésülés, a hiányzók feltöltése. Igazat ad, ha helyben változott valami.
export function sync() {
  if (!code()) return Promise.resolve(false);
  if (!syncing) syncing = doSync().finally(() => { syncing = null; });
  return syncing;
}

async function doSync() {
  const c = code();
  setStatus('syncing');
  try {
    await flush();
    const remote = await online.get(`teams/${c}`);
    if (!remote) { setStatus('error', 'Nincs ilyen csapat (vagy törölték).'); return false; }
    const changed = apply(remote);
    await flush();
    setStatus('ok');
    return changed;
  } catch (err) {
    setStatus('offline', /fetch|network|load failed/i.test(err.message) ? 'Nincs internetkapcsolat.' : err.message);
    return false;
  }
}

function apply(remote) {
  const rp = remote.players || {};
  const rh = remote.history || {};
  // Összevonások: régi id -> új id (láncban is)
  const merged = {};
  for (const [id, p] of Object.entries(rp)) if (p?.mergedInto) merged[id] = p.mergedInto;
  const resolve = (id) => { let x = id; for (let i = 0; i < 10 && merged[x]; i++) x = merged[x]; return x; };

  const lp = store.players();
  const lh = store.history();
  const beforeP = JSON.stringify(lp);
  const beforeH = JSON.stringify(lh);
  const queued = store.teamQueue();

  // Játékosok
  const players = new Map();
  for (const p of lp) {
    const r = rp[p.id];
    if (r?.deleted && !queued[`players/${p.id}`]) continue; // máshol törölték / összevonták
    players.set(p.id, p);
  }
  for (const [id, r] of Object.entries(rp)) {
    if (!r || r.deleted || !r.name) continue;
    if (queued[`players/${id}`]) continue; // a helyi, még fel nem töltött módosítás az erősebb
    players.set(id, { id, name: r.name, ...(r.pron ? { pron: r.pron } : {}) });
  }
  const toUpload = [];
  for (const p of players.values()) if (!rp[p.id]) toUpload.push([`players/${p.id}`, cleanPlayer(p)]);

  // Meccsek: az összevont játékosok azonosítóit átírjuk
  const remap = (h) => {
    if (!Object.keys(merged).length) return h;
    const ids = h.players.map(resolve);
    const results = {};
    for (const [k, v] of Object.entries(h.results || {})) results[resolve(k)] = v;
    return { ...h, players: ids, winner: h.winner ? resolve(h.winner) : h.winner, results };
  };
  const history = new Map();
  for (const h of lh) {
    const r = rh[h.id];
    if (r?.deleted && !queued[`history/${h.id}`]) continue;
    history.set(h.id, remap(h));
  }
  for (const [id, r] of Object.entries(rh)) {
    if (!r || r.deleted || !Array.isArray(r.players)) continue;
    if (queued[`history/${id}`]) continue;
    history.set(id, remap({ ...r, id }));
  }
  for (const h of history.values()) {
    const r = rh[h.id];
    // Ami még nincs fent, vagy fent még a régi (összevonás előtti) azonosítók vannak benne
    if (!r || (!r.deleted && JSON.stringify(r.players) !== JSON.stringify(h.players))) toUpload.push([`history/${h.id}`, h]);
  }

  const newP = [...players.values()];
  const newH = [...history.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  applying = true;
  try {
    store.setPlayers(newP, true);
    store.setHistory(newH, true);
  } finally { applying = false; }
  for (const [k, v] of toUpload) enqueue(k, v);
  return JSON.stringify(newP) !== beforeP || JSON.stringify(newH) !== beforeH;
}

// Új csapat: véletlen 8 jelű kód
export async function create() {
  const c = online.newCode() + online.newCode().slice(0, 3);
  await online.put(`teams/${c}/created`, Date.now());
  store.setTeam({ code: c });
  store.setTeamQueue({});
  await uploadAll();
  return sync();
}

export async function join(raw) {
  const c = normalize(raw);
  if (c.length < 6) throw new Error('Írd be a teljes csapatkódot.');
  const created = await online.get(`teams/${c}/created`);
  if (!created) throw new Error('Nincs ilyen csapatkód. Ellenőrizd, hogy jól írtad-e be.');
  store.setTeam({ code: c });
  store.setTeamQueue({});
  return sync();
}

export function leave() {
  store.setTeam(null);
  store.setTeamQueue({});
  setStatus('idle');
}

// Csatlakozáskor minden helyi adat felmegy (a sync a hiányzókat tölti fel)
async function uploadAll() {
  for (const p of store.players()) enqueue(`players/${p.id}`, cleanPlayer(p));
  for (const h of store.history()) enqueue(`history/${h.id}`, h);
}

// Két játékos összevonása: a "from" meccsei a "to"-hoz kerülnek, a "from" eltűnik (mindenkinél)
export function merge(fromId, toId) {
  const rewrite = (id) => (id === fromId ? toId : id);
  const history = store.history().map((h) => {
    if (!h.players.includes(fromId)) return h;
    const results = {};
    for (const [k, v] of Object.entries(h.results || {})) results[rewrite(k)] = v;
    return { ...h, players: h.players.map(rewrite), winner: rewrite(h.winner), results };
  });
  store.setHistory(history);
  store.setPlayers(store.players().filter((p) => p.id !== fromId));
  enqueue(`players/${fromId}`, { deleted: Date.now(), mergedInto: toId });
}
