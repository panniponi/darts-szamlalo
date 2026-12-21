// Helyi tárolás (a telefon böngészőjében). Minden olvasás/írás védett.

const KEYS = {
  players: 'darts.players',
  history: 'darts.history',
  current: 'darts.current',
  settings: 'darts.settings',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch { /* privát mód, tele tárhely */ }
}

// Változásfigyelő (a közös statisztika szinkronjához): mit tettünk be / írtunk át, és mit töröltünk.
const listeners = [];
function diff(prev, next) {
  const before = new Map(prev.map((x) => [x.id, JSON.stringify(x)]));
  const ids = new Set(next.map((x) => x.id));
  return {
    upserts: next.filter((x) => before.get(x.id) !== JSON.stringify(x)),
    removed: prev.filter((x) => !ids.has(x.id)).map((x) => x.id),
  };
}
function setList(key, kind, v, quiet) {
  const prev = quiet || !listeners.length ? null : read(key, []);
  write(key, v);
  if (prev) { const d = diff(prev, v); if (d.upserts.length || d.removed.length) listeners.forEach((f) => f(kind, d)); }
}

export const store = {
  onChange: (f) => listeners.push(f),
  players: () => read(KEYS.players, []),
  setPlayers: (v, quiet = false) => setList(KEYS.players, 'players', v, quiet),
  history: () => read(KEYS.history, []),
  setHistory: (v, quiet = false) => setList(KEYS.history, 'history', v, quiet),
  team: () => read('darts.team', null),
  setTeam: (v) => write('darts.team', v),
  teamQueue: () => read('darts.team.queue', {}),
  setTeamQueue: (v) => write('darts.team.queue', v),
  current: () => read(KEYS.current, null),
  setCurrent: (v) => write(KEYS.current, v),
  settings: () => read(KEYS.settings, {}),
  setSettings: (v) => write(KEYS.settings, v),

  exportAll() {
    return {
      app: 'darts-szamlalo',
      version: 1,
      exportedAt: new Date().toISOString(),
      players: this.players(),
      history: this.history(),
      settings: this.settings(),
    };
  },

  importAll(data) {
    if (!data || data.app !== 'darts-szamlalo' || !Array.isArray(data.players) || !Array.isArray(data.history)) {
      throw new Error('Ez nem a darts app mentése.');
    }
    // Összefésülés: meglévő játékosok és meccsek megmaradnak, az újak hozzáadódnak.
    const players = this.players();
    const ids = new Set(players.map((p) => p.id));
    for (const p of data.players) if (p && p.id && p.name && !ids.has(p.id)) players.push({ id: p.id, name: p.name, ...(p.pron ? { pron: String(p.pron).slice(0, 30) } : {}) });
    const history = this.history();
    const hids = new Set(history.map((h) => h.id));
    let added = 0;
    for (const h of data.history) if (h && h.id && !hids.has(h.id)) { history.push(h); added++; }
    history.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    this.setPlayers(players);
    this.setHistory(history);
    return { players: players.length, added };
  },
};

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
