// Online játék: Firebase Realtime Database a REST + Server-Sent Events felületén, külső könyvtár nélkül.
// A belépés névtelen (anonymous): a telefon kap egy azonosítót, ezt a localStorage őrzi.
// A Firebase webes beállítása nem titkos; a hozzáférést az adatbázis szabályai védik.

const DEFAULT = {
  apiKey: 'AIzaSyBTH3duqH49WvKA0hKKvfMxGtXH-YRGggs',
  databaseURL: 'https://darts-szamlalo-default-rtdb.europe-west1.firebasedatabase.app',
  authURL: 'https://identitytoolkit.googleapis.com/v1',
  tokenURL: 'https://securetoken.googleapis.com/v1',
};
// Tesztben felülírható (ál-szerverrel)
const CFG = { ...DEFAULT, ...(globalThis.DARTS_FIREBASE || {}) };
const AUTH_KEY = 'darts.online.auth';

let auth = null; // { uid, idToken, refreshToken, exp }
let pendingAuth = null;

function loadAuth() {
  if (auth) return;
  try { auth = JSON.parse(localStorage.getItem(AUTH_KEY)) || null; } catch { auth = null; }
}
function saveAuth() {
  try { localStorage.setItem(AUTH_KEY, JSON.stringify(auth)); } catch { /* privát mód */ }
}

async function postJSON(url, body, form = false) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
    body: form ? new URLSearchParams(body).toString() : JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error?.message || `HTTP ${r.status}`);
  return data;
}

async function freshToken() {
  loadAuth();
  if (auth?.refreshToken) {
    try {
      const d = await postJSON(`${CFG.tokenURL}/token?key=${CFG.apiKey}`, { grant_type: 'refresh_token', refresh_token: auth.refreshToken }, true);
      auth = { uid: d.user_id, idToken: d.id_token, refreshToken: d.refresh_token, exp: Date.now() + Number(d.expires_in) * 1000 };
      saveAuth();
      return auth.idToken;
    } catch { auth = null; }
  }
  const d = await postJSON(`${CFG.authURL}/accounts:signUp?key=${CFG.apiKey}`, { returnSecureToken: true });
  auth = { uid: d.localId, idToken: d.idToken, refreshToken: d.refreshToken, exp: Date.now() + Number(d.expiresIn) * 1000 };
  saveAuth();
  return auth.idToken;
}

export async function token(force = false) {
  loadAuth();
  if (!force && auth && auth.exp > Date.now() + 60_000) return auth.idToken;
  if (!pendingAuth) pendingAuth = freshToken().finally(() => { pendingAuth = null; });
  return pendingAuth;
}

export async function myUid() { await token(); return auth.uid; }

const url = (path, t) => `${CFG.databaseURL}/${path}.json?auth=${encodeURIComponent(t)}`;

async function req(method, path, body) {
  let t = await token();
  const send = () => fetch(url(path, t), { method, body: body === undefined ? undefined : JSON.stringify(body) });
  let r = await send();
  if (r.status === 401) { t = await token(true); r = await send(); }
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'Nincs hozzáférés.' : `Hiba (${r.status})`);
  return r.json();
}

export const get = (path) => req('GET', path);
export const put = (path, v) => req('PUT', path, v);
export const patch = (path, v) => req('PATCH', path, v);

// Egy ág élő figyelése. onChange(adat) minden változáskor; onStatus('online' | 'offline').
export function watch(path, onChange, onStatus) {
  let es = null;
  let closed = false;
  let data = null;
  let retry = null;

  const setAt = (root, p, value, merge) => {
    const keys = p.split('/').filter(Boolean);
    if (!keys.length) return merge && root && typeof root === 'object' ? { ...root, ...value } : value;
    const copy = root && typeof root === 'object' ? (Array.isArray(root) ? root.slice() : { ...root }) : {};
    const [k, ...rest] = keys;
    copy[k] = setAt(copy[k], rest.join('/'), value, merge);
    if (copy[k] === null || copy[k] === undefined) delete copy[k];
    return copy;
  };

  const reopen = (ms) => { clearTimeout(retry); retry = setTimeout(open, ms); };

  async function open() {
    if (closed) return;
    es?.close();
    let t;
    try { t = await token(); } catch { onStatus?.('offline'); reopen(4000); return; }
    if (closed) return;
    es = new EventSource(url(path, t));
    const apply = (e, merge) => {
      try {
        const m = JSON.parse(e.data);
        data = setAt(data, m.path, m.data, merge);
        onChange(data);
      } catch { /* hibás üzenet */ }
    };
    es.addEventListener('put', (e) => apply(e, false));
    es.addEventListener('patch', (e) => apply(e, true));
    es.addEventListener('auth_revoked', () => { es.close(); token(true).then(() => reopen(100), () => reopen(4000)); });
    es.addEventListener('cancel', () => { es.close(); onStatus?.('offline'); reopen(4000); });
    es.onopen = () => onStatus?.('online');
    es.onerror = () => {
      onStatus?.('offline');
      // Ha a böngésző feladta (pl. lejárt belépés), mi nyitjuk újra friss belépéssel
      if (es.readyState === 2) token(true).then(() => reopen(1500), () => reopen(4000));
    };
  }

  open();
  // Telefon felébresztésekor azonnal újracsatlakozunk
  const wake = () => { if (document.visibilityState === 'visible' && es?.readyState !== 1) reopen(50); };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  return () => {
    closed = true;
    clearTimeout(retry);
    es?.close();
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('online', wake);
  };
}

// Rövid, könnyen diktálható meccskód (nincs benne 0/O, 1/I/L)
export function newCode() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  const rnd = crypto.getRandomValues(new Uint32Array(5));
  for (const n of rnd) s += abc[n % abc.length];
  return s;
}
