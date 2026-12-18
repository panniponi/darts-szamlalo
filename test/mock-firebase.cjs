// Ál-Firebase a teszthez: névtelen belépés + Realtime Database REST és élő (SSE) figyelés.
// Indítás: node test/mock-firebase.cjs 8790
const http = require('http');
const port = Number(process.argv[2] || 8790);
let db = {};
let n = 0;
const watchers = new Set();
const keys = (p) => p.split('/').filter(Boolean);
const getAt = (p) => keys(p).reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), db) ?? null;
function clean(v) {
  if (v === null || typeof v !== 'object') return v;
  const out = Array.isArray(v) ? [] : {};
  for (const [k, x] of Object.entries(v)) { const c = clean(x); if (c !== null && c !== undefined && !(typeof c === 'object' && !Object.keys(c).length)) out[k] = c; }
  return Array.isArray(v) ? out.filter((x) => x !== undefined) : out;
}
function setAt(p, v) {
  const ks = keys(p);
  if (!ks.length) { db = clean(v) || {}; return; }
  let o = db;
  for (const k of ks.slice(0, -1)) { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; o = o[k]; }
  const c = clean(v);
  if (c === null || c === undefined || (typeof c === 'object' && !Object.keys(c).length)) delete o[ks.at(-1)]; else o[ks.at(-1)] = c;
}
function notify() { for (const w of watchers) w.send(); }
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PUT,PATCH,POST,DELETE,OPTIONS', 'Access-Control-Allow-Headers': '*' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const json = (code, v) => { res.writeHead(code, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify(v)); };
    if (u.pathname.endsWith('accounts:signUp')) { n++; return json(200, { localId: `uid${n}`, idToken: `tok${n}`, refreshToken: `ref${n}`, expiresIn: '3600' }); }
    if (u.pathname.endsWith('/token')) { const r = new URLSearchParams(body).get('refresh_token') || ''; const id = r.replace('ref', ''); return json(200, { user_id: `uid${id}`, id_token: `tok${id}`, refresh_token: r, expires_in: '3600' }); }
    if (!u.pathname.endsWith('.json')) return json(404, {});
    if (!u.searchParams.get('auth')) return json(401, { error: 'auth' });
    const p = u.pathname.slice(0, -5);
    if (req.method === 'GET' && (req.headers.accept || '').includes('text/event-stream')) {
      res.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      let last = null;
      const w = { send() { const s = JSON.stringify(getAt(p)); if (s === last) return; last = s; res.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: getAt(p) })}\n\n`); } };
      watchers.add(w); w.send();
      res.on('close', () => watchers.delete(w));
      return;
    }
    if (req.method === 'GET') return json(200, getAt(p));
    const v = body ? JSON.parse(body) : null;
    if (req.method === 'PUT') setAt(p, v);
    else if (req.method === 'PATCH') for (const [k, x] of Object.entries(v || {})) setAt(`${p}/${k}`, x);
    else if (req.method === 'DELETE') setAt(p, null);
    notify();
    json(200, v);
  });
}).listen(port, () => console.log('mock firebase', port));
