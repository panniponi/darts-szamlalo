import {
  replay, canContinue, dartLabel, suggestCheckout, clockTarget, isX01, statGroup,
  cricketTargets, clockTargets, isClockMode, fullboardIndex, fullboardCount, MODE_LABELS, ROUNDS, roundTarget, targetLabel, isRoundMode,
  KILLER_LIVES, CO121_ATTEMPTS, CO121_DARTS,
} from './engine.js';
import { RULES } from './rules.js';
import * as audio from './audio.js';
import * as online from './online.js';
import * as team from './team.js';
import { store, uid } from './storage.js';
import { BOT_LEVELS, botLevel, botDart } from './bot.js';

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Lucide ikonok (1,75 px vonal), a panniponi rendszer szerint emoji helyett.
const ICONS = {
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  sound: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
  mute: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
  back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
  chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  shuffle: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-7.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  names: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  namesOff: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" x2="22" y1="8" y2="13"/><line x1="22" x2="17" y1="8" y2="13"/>',
  pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  merge: '<path d="m8 6 4-4 4 4"/><path d="M12 2v10.3a4 4 0 0 1-1.172 2.872L4 22"/><path d="m20 22-5-5"/>',
  sync: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
};
const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

function brandHeader(who, title, actions) {
  return `<header class="top">
    <img src="icons/jel.svg" alt="panniponi">
    <div><span class="who">${who}</span><b>${title}</b></div>
    <div class="actions">${actions}</div>
  </header>`;
}

const soundBtn = () => `<button class="icon-btn" data-action="toggle-sound" aria-label="${settings.sound ? 'Hang kikapcsolása' : 'Hang bekapcsolása'}">${icon(settings.sound ? 'sound' : 'mute')}</button>`;

const scoresBtn = () => `<button class="icon-btn txt ${settings.sayScores ? '' : 'off'}" data-action="toggle-scores" aria-label="${settings.sayScores ? 'Pontok bemondása kikapcsolása' : 'Pontok bemondása bekapcsolása'}" title="Pontok bemondása">123</button>`;
const targetBtn = () => `<button class="icon-btn slash ${settings.sayTarget ? '' : 'off'}" data-action="toggle-target" aria-label="${settings.sayTarget ? 'Célszám bemondása kikapcsolása' : 'Célszám bemondása bekapcsolása'}" title="Célszám bemondása">${icon('target')}</button>`;
const namesBtn = () => `<button class="icon-btn" data-action="toggle-names" aria-label="${settings.sayNames ? 'Nevek bemondása kikapcsolása' : 'Nevek bemondása bekapcsolása'}" title="Nevek bemondása">${icon(settings.sayNames ? 'names' : 'namesOff')}</button>`;

const settings = Object.assign({ theme: 'panniponi', sound: true, sayNames: true, sayScores: true, sayTarget: true, mode: '501', doubleOut: true, legsPerSet: 1, setsToWin: 1, selected: [] }, store.settings());
audio.setEnabled(settings.sound);
audio.setVoice(settings.voice);
audio.onVoicesChanged(() => { if (state?.screen === 'setup') render(); });

// Kinézet: "panniponi" (alap) vagy "aurora" (Sarki fény)
// aurora = Sarki fény képes háttérrel; aurora-sima = ugyanez kép nélkül (csak fényfoltok)
const THEMES = [['panniponi', 'Panniponi'], ['aurora', 'Sarki fény'], ['aurora-sima', 'Sarki fény (sima)']];
function applyTheme() {
  const t = THEMES.some(([k]) => k === settings.theme) ? settings.theme : 'panniponi';
  const root = document.documentElement;
  const aurora = t.startsWith('aurora');
  if (aurora) root.dataset.theme = 'aurora'; else delete root.dataset.theme;
  if (t === 'aurora') root.dataset.bg = 'image'; else delete root.dataset.bg;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', aurora ? '#050d18' : '#090811');
}
applyTheme();

const state = {
  screen: 'setup',
  game: store.current(), // { id, config, throws, startedAt }
  mult: 1,
  statsTab: 'x01',
  overlayClosed: false,
};

function saveSettings() { store.setSettings(settings); }
function players() { return store.players(); }
const isBot = (id) => String(id).startsWith('bot:');
function botName(id) {
  const [, level, n] = String(id).split(':');
  return `${botLevel(level).label} bot${Number(n) > 1 ? ` ${n}` : ''}`;
}
function playerName(id) { return isBot(id) ? botName(id) : players().find((p) => p.id === id)?.name ?? '?'; }

// ---------- Képernyők ----------

function render() {
  if (state.screen === 'game' && state.game) renderGame();
  else if (state.screen === 'stats') renderStats();
  else if (state.screen === 'online') renderOnline();
  else { state.screen = 'setup'; renderSetup(); }
  scheduleBot();
}

// Ha bot jön, magától dob: a kör első nyila előtt hagyunk időt a bemondásnak.
let botTimer = null;
function scheduleBot() {
  clearTimeout(botTimer);
  botTimer = null;
  const g = state.game;
  if (state.screen !== 'game' || !g) return;
  const { match } = replay(g.config, g.throws);
  if (match.finished) return;
  const p = match.config.players[match.leg.current];
  if (!p.bot) return;
  const delay = match.leg.turn.length ? 1000 : (match.lastTurn?.bust ? 2600 : 2000);
  botTimer = setTimeout(() => {
    botTimer = null;
    if (state.screen !== 'game' || state.game !== g) return;
    const now = replay(g.config, g.throws).match;
    const cur = now.config.players[now.leg.current];
    if (now.finished || !cur.bot) return;
    throwDart({ ...botDart(now, cur.bot), bot: true });
  }, delay);
}

function renderSetup() {
  const all = players();
  const sel = settings.selected.filter((id) => isBot(id) || all.some((p) => p.id === id));
  const selBots = sel.filter(isBot);
  settings.selected = sel;
  const modeBtn = (m) => `<button class="chip ${settings.mode === m ? 'on' : ''}" data-action="mode" data-v="${m}">${MODE_LABELS[m]}</button>`;
  const MODE_GROUPS = [['Klasszikus', ['501', '301', 'cricket', 'clock']], ['Társasági', ['killer', 'shanghai', 'halve', 'highscore', 'golf']], ['Gyakorló', ['fullboard', 'dtclock', 'bob27', 'co121']]];
  const targetModes = ['clock', 'dtclock', 'shanghai', 'halve', 'golf', 'bob27'];
  const stepper = (key, label) => `
    <div class="stepper">
      <span>${label}</span>
      <button class="round" data-action="step" data-k="${key}" data-d="-1" aria-label="kevesebb">−</button>
      <b>${settings[key]}</b>
      <button class="round" data-action="step" data-k="${key}" data-d="1" aria-label="több">+</button>
    </div>`;
  const resume = state.game ? `
    <section class="glass resume">
      <p class="label">${state.game?.online ? `Online meccs · ${esc(state.game.online.code)}` : 'Félbehagyott meccs'}</p>
      <b>${esc(MODE_LABELS[state.game.config.mode])} · ${state.game.config.players.map((p) => esc(p.name)).join(', ')}</b>
      <div class="row" style="margin-top:14px">
        <button class="btn grad" data-action="resume">Folytatás</button>
        ${state.game.online ? '' : `<button class="btn" data-action="handoff">${icon('share')}Másik telefonra</button>`}
        <button class="btn" data-action="discard">Elvetés</button>
      </div>
      ${state.handoff && state.handoff.id === state.game.id ? `
        <div class="handoff">
          <p class="hint">A másik telefonon nyisd meg a linket, vagy ott: Online › Meccs átvétele, és írd be ezt a kódot:</p>
          <div class="code">${esc(state.handoff.code)}</div>
          <div class="row"><button class="btn small" data-action="handoff-share">${icon('share')}Link küldése</button></div>
          <p class="hint">${state.handoff.taken ? 'Átvették – itt elvetheted a meccset.' : 'Ha ott folytatjátok, itt utána nyugodtan elvetheted.'}</p>
        </div>` : ''}
    </section>` : '';

  $app.innerHTML = `
    ${brandHeader('panniponi · mini-app', 'Darts számláló',
      `${soundBtn()}<button class="icon-btn" data-action="stats" aria-label="Statisztika">${icon('chart')}</button>`)}
    <div class="page">
      <span class="pill">Pontszámláló hanggal</span>
      <h1>Te dobsz, <span>én számolok</span></h1>
      ${resume}
      <section class="glass online-entry">
        <div class="row between">
          <div><p class="label" style="margin:0">Online játék</p><p class="hint" style="margin:6px 0 0">Két helyszín, két telefon: mindenki a saját dobását írja be.</p></div>
          <button class="btn small" data-action="online">${icon('globe')}Online</button>
        </div>
      </section>
      <section class="glass">
        <p class="label">Játékosok, dobási sorrendben</p>
        <div class="chips">
          ${all.length ? all.map((p) => {
            const i = sel.indexOf(p.id);
            return `<button class="chip ${i >= 0 ? 'on' : ''}" data-action="pick" data-id="${p.id}">${i >= 0 ? `<i>${i + 1}</i>` : ''}${esc(p.name)}</button>`;
          }).join('') : '<span class="muted small">Még nincs mentett játékos. Írd be az első nevet.</span>'}
          ${selBots.map((id) => `<button class="chip on botchip" data-action="pick" data-id="${id}" aria-label="${esc(botName(id))} eltávolítása"><i>${sel.indexOf(id) + 1}</i>${esc(botName(id))}${icon('x')}</button>`).join('')}
        </div>
        <form class="add-row" data-action="add-player">
          <input id="newName" type="text" placeholder="Új játékos neve" maxlength="20" autocomplete="off" enterkeyhint="done">
          <button class="btn" type="submit">Hozzáad</button>
        </form>
        <div class="suggest" id="suggest"></div>
        <p class="label">Bot hozzáadása</p>
        <div class="bots">${BOT_LEVELS.map((l) => `<button class="btn small" data-action="add-bot" data-v="${l.key}">${icon('plus')}${l.label}</button>`).join('')}</div>
        ${sel.length > 1 ? `<div class="row between order"><span>${sel.map((id) => esc(playerName(id))).join(' → ')}</span><button class="btn small" data-action="shuffle">${icon('shuffle')}Véletlen sorrend</button></div>` : ''}
      </section>

      <section class="glass kek">
        <div class="row between"><p class="label" style="margin:0">Játékmód</p><button class="btn small" data-action="rules">${icon('info')}Szabályok</button></div>
        ${MODE_GROUPS.map(([g, list]) => `<p class="group-label">${g}</p><div class="chips modes">${list.map(modeBtn).join('')}</div>`).join('')}
        <p class="hint rule-short">${RULES[settings.mode]?.short ?? ''}</p>
        ${isX01(settings.mode) ? `
          <p class="label">Kiszálló</p>
          <div class="segs">
            <button class="seg ${!settings.doubleOut ? 'on' : ''}" data-action="out" data-v="0">Sima</button>
            <button class="seg ${settings.doubleOut ? 'on' : ''}" data-action="out" data-v="1">Dupla</button>
          </div>` : ''}
        ${settings.mode === 'cricket' ? `
          <p class="label">Pontozás</p>
          <div class="segs">
            <button class="seg ${!settings.cutthroat ? 'on' : ''}" data-action="cr-cut" data-v="0">Normál</button>
            <button class="seg ${settings.cutthroat ? 'on' : ''}" data-action="cr-cut" data-v="1">Cut-throat</button>
          </div>
          <p class="label">Számok</p>
          <div class="segs">
            <button class="seg ${!settings.cricketRandom ? 'on' : ''}" data-action="cr-rand" data-v="0">15–20</button>
            <button class="seg ${settings.cricketRandom ? 'on' : ''}" data-action="cr-rand" data-v="1">Véletlen</button>
          </div>` : ''}
        ${settings.mode === 'clock' ? `
          <p class="label">Befejezés</p>
          <div class="segs">
            <button class="seg ${!settings.clockBull ? 'on' : ''}" data-action="clock-end" data-v="0">Csak 25</button>
            <button class="seg ${settings.clockBull ? 'on' : ''}" data-action="clock-end" data-v="1">25 és 50</button>
          </div>
          <p class="hint">${settings.clockBull
            ? '1-től 20-ig, utána 25, a végén 50 (Bull). Dupla 1, tripla 2 számot ugrik. A 25 kihagyható (a Bull rögtön jó), az 50 nem.'
            : '1-től 20-ig, a végén 25 (a Bull is jó). Dupla 1, tripla 2 számot ugrik, de a 25-öt mindenképp el kell találni.'}</p>` : ''}
        ${settings.mode === 'fullboard' ? `
          <p class="hint">Minden szám (1–20) szimplája, duplája és triplája, plusz a 25 és a Bull: 62 cél, tetszőleges sorrendben.</p>` : ''}
        ${settings.mode === 'dtclock' ? `
          <p class="label">Mit gyakorolsz?</p>
          <div class="segs">
            <button class="seg ${settings.dtMult !== 3 ? 'on' : ''}" data-action="dt-mult" data-v="2">Duplák</button>
            <button class="seg ${settings.dtMult === 3 ? 'on' : ''}" data-action="dt-mult" data-v="3">Triplák</button>
          </div>
          <p class="hint">${settings.dtMult === 3 ? 'T1-től T20-ig' : 'D1-től D20-ig'} sorban, a végén Bull (50). Csak a soron következő ${settings.dtMult === 3 ? 'tripla' : 'dupla'} számít.</p>` : ''}
        <p class="label">Bemondás</p>
        <button class="switch-row" data-action="toggle-scores" role="switch" aria-checked="${settings.sayScores}">
          <span>Pontok bemondása</span>
          <span class="switch ${settings.sayScores ? 'on' : ''}"></span>
        </button>
        <button class="switch-row" data-action="toggle-names" role="switch" aria-checked="${settings.sayNames}">
          <span>Nevek bemondása</span>
          <span class="switch ${settings.sayNames ? 'on' : ''}"></span>
        </button>
        ${targetModes.includes(settings.mode) ? `<button class="switch-row" data-action="toggle-target" role="switch" aria-checked="${settings.sayTarget}">
          <span>Célszám bemondása</span>
          <span class="switch ${settings.sayTarget ? 'on' : ''}"></span>
        </button>` : ''}
        <p class="hint">Így szól egy kör után: ${settings.sayScores && settings.sayNames ? '„60, Panni jön!”' : settings.sayScores ? '„60”' : settings.sayNames ? '„Panni jön!”' : 'semmit (a „Sok!” és a győzelem megmarad)'}</p>
        <p class="label">Leg / szett · nem kötelező</p>
        ${stepper('legsPerSet', 'Nyert leg egy szetthez')}
        ${stepper('setsToWin', 'Nyert szett a meccshez')}
      </section>

      <section class="glass">
        <p class="label">Kinézet</p>
        <div class="segs wrap">${THEMES.map(([k, l]) => `<button class="seg ${settings.theme === k ? 'on' : ''}" data-action="theme" data-v="${k}">${l}</button>`).join('')}</div>
      </section>

      <button class="btn grad big" data-action="start" ${sel.length ? '' : 'disabled'}>Indulás</button>
    </div>
    ${state.rules ? renderRules(settings.mode) : ''}`;
}

function liveStatLine(match, i) {
  const st = match.stats[i];
  if (isX01(match.config.mode)) return st.darts ? `Átlag ${(st.points / st.darts * 3).toFixed(1)}` : 'Átlag –';
  if (match.config.mode === 'cricket') return st.darts ? `MPR ${(st.marks / st.darts * 3).toFixed(2)}` : 'MPR –';
  return '';
}

function legsBadge(match, i) {
  const c = match.config;
  if (c.legsPerSet === 1 && c.setsToWin === 1) return '';
  const parts = [];
  if (c.setsToWin > 1) parts.push(`S ${match.sets[i]}`);
  if (c.legsPerSet > 1) parts.push(`L ${match.legs[i]}`);
  return `<span class="badge">${parts.join(' · ')}</span>`;
}

// A játékos előző köre a neve alatt: 501/301: a kör pontja (túldobásnál SOK), Cricket és Körbe: a 3 nyíl
function prevTurn(match, i) {
  const lt = match.lastTurns?.[i];
  let v = '–';
  if (lt) {
    const md = match.config.mode;
    if (lt.bust) v = 'SOK';
    else if (isClockMode(md) || md === 'cricket' || md === 'killer' || md === 'fullboard') v = lt.darts.map(dartLabel).join(' ');
    else if (lt.halved) v = 'felezve';
    else if (md === 'golf') v = `${lt.score} ütés`;
    else v = lt.score ?? 0;
  }
  // Cricketben szűk a fejléc: a felirat elmarad, csak a 3 nyíl látszik
  if (match.config.mode === 'cricket') return `<span class="prev" title="Előző kör">${v === '–' ? '–' : `<b>${v}</b>`}</span>`;
  return `<span class="prev">előző: <b>${v}</b></span>`;
}

// Cricket jelek: vastag vonallal rajzolva, hogy messziről is látsszanak (/, X, bekarikázott X)
const mk = (inner) => `<svg class="mk" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const MARK = ['',
  mk('<path d="M6 19 18 5"/>'),
  mk('<path d="M6 6 18 18M18 6 6 18"/>'),
  mk('<circle cx="12" cy="12" r="10"/><path d="M8 8l8 8M16 8l-8 8"/>')];

function renderBoard(match) {
  const c = match.config;
  const leg = match.leg;
  if (c.mode === 'cricket') {
    const n = c.players.length;
    const closedAll = (t) => leg.marks.every((m, i) => match.out[i] || m[t] >= 3);
    return `
      <div class="cricket" style="--cols:${n}">
        <div class="cr-head"></div>
        ${c.players.map((p, i) => `<button class="cr-head ${i === leg.current ? 'cur' : ''} ${match.out[i] || match.done[i] ? 'out' : ''}" data-action="kick" data-i="${i}" aria-label="${esc(p.name)} kiszállítása"><span class="nm">${esc(p.name)}</span>${match.done[i] ? `<span class="place">${match.places.indexOf(i) + 1}. hely</span>` : prevTurn(match, i)}<b>${match.out[i] ? 'ki' : leg.points[i]}</b>${legsBadge(match, i)}</button>`).join('')}
        ${cricketTargets(c).map((t) => `
          <div class="cr-t ${closedAll(t) ? 'dead' : ''}">${t === 25 ? 'Bull' : t}</div>
          ${c.players.map((_, i) => `<div class="cr-m ${leg.marks[i][t] >= 3 ? 'closed' : ''} ${i === leg.current ? 'cur' : ''} ${closedAll(t) || match.out[i] ? 'dead' : ''}">${MARK[leg.marks[i][t]]}</div>`).join('')}
        `).join('')}
        <div class="cr-t"></div>
        ${c.players.map((_, i) => `<div class="cr-foot">${liveStatLine(match, i)}</div>`).join('')}
      </div>`;
  }
  // 3+ játékosnál tömör kártyák (név, előző, átlag balra; pontszám jobbra), 5+ játékosnál 3 oszlopban
  const n = c.players.length;
  const compact = n >= 5 ? 'three' : '';
  return `<div class="cards ${isClockMode(c.mode) && n < 3 ? 'fill' : ''} ${compact}">${c.players.map((p, i) => {
    let big; let sub = liveStatLine(match, i);
    if (isClockMode(c.mode)) {
      const t = clockTarget(match, i);
      big = t === null ? '✓' : c.mode === 'dtclock' ? dtLabel(c, t) : t;
      // Hosszú cél (pl. T11, Bull) kisebb betűvel, hogy a "cél" mellett egy sorban maradjon
      if (String(big).length >= 3) big = `<span class="long">${big}</span>`;
      const total = clockTargets(c).length;
      const done = Math.min(leg.pos[i], total);
      sub = `<span class="bar"><span style="width:${(done / total) * 100}%"></span></span>`;
    } else if (c.mode === 'fullboard') {
      const total = fullboardCount(c);
      const got = leg.hits[i].filter(Boolean).length;
      big = total - got === 0 ? '✓' : `${total - got}<small> hátra</small>`;
      sub = `<span class="bar"><span style="width:${(got / total) * 100}%"></span></span>`;
    } else if (c.mode === 'killer') {
      const num = (c.killerNums || [])[i] ?? i + 1;
      big = `${leg.lives[i]}<small> élet</small>`;
      sub = `saját szám <span class="knum">${num}</span>${leg.killer[i] ? '<span class="ktag">KILLER</span>' : ''}`;
      if (leg.elim[i]) sub = 'kiesett';
    } else if (isRoundMode(c.mode)) {
      big = leg.score[i];
      const R = ROUNDS[c.mode];
      if (leg.turns[i] >= R) sub = `kész · ${R}/${R}`;
      else if (c.mode === 'highscore') sub = `${leg.turns[i] + 1}/${R}. kör`;
      else sub = `cél: ${c.mode === 'bob27' ? 'D' : ''}${targetLabel(roundTarget(match, i))} · ${leg.turns[i] + 1}/${R}`;
      if (leg.elim[i]) sub = 'kiesett';
    } else if (c.mode === 'co121') {
      big = leg.remaining[i];
      sub = `cél ${leg.target[i]} · ${leg.attemptDarts[i]}/${CO121_DARTS} nyíl · siker ${leg.successes[i]} · ${Math.min(leg.attempts[i] + 1, CO121_ATTEMPTS)}/${CO121_ATTEMPTS}`;
    } else big = leg.remaining[i];
    if (match.out[i]) sub = 'kiszállt';
    if (match.done[i]) sub = `<b class="place">${match.places.indexOf(i) + 1}. hely</b>`;
    const dead = match.out[i] || match.done[i] || (leg.elim && leg.elim[i]);
    return `<div class="pcard ${i === leg.current ? 'cur' : ''} ${dead ? 'out' : ''}" data-action="kick" data-i="${i}" role="button" aria-label="${esc(p.name)} kiszállítása">
      <div class="row between"><span class="nm">${esc(p.name)}</span>${legsBadge(match, i)}</div>
      ${prevTurn(match, i)}
      <div class="score">${isClockMode(c.mode) ? '<small>cél</small> ' : ''}${big}</div>
      <div class="sub">${sub}</div>
    </div>`;
  }).join('')}</div>${c.mode === 'fullboard' && !match.finished ? fullboardGrid(match) : ''}`;
}

// Teljes tábla: a soron lévő játékos rácsa – számonként S / D / T, a meglévők kitöltve
function fullboardGrid(match) {
  const c = match.config;
  const leg = match.leg;
  const h = leg.hits[leg.current];
  const cell = (seg) => `<div class="fb-cell ${[1, 2, 3].every((m) => h[fullboardIndex(c, { seg, mult: m })]) ? 'full' : ''}"><b>${seg}</b><span>${['S', 'D', 'T'].map((l, k) => `<i class="${h[fullboardIndex(c, { seg, mult: k + 1 })] ? 'on' : ''}">${l}</i>`).join('')}</span></div>`;
  const bull = c.fbBull ? `<div class="fb-cell ${h[60] && h[61] ? 'full' : ''}"><b>25</b><span><i class="${h[60] ? 'on' : ''}">25</i><i class="${h[61] ? 'on' : ''}">B</i></span></div>` : '';
  return `<div class="fb-grid" aria-label="${esc(c.players[leg.current].name)} meglévő mezői">${Array.from({ length: 20 }, (_, k) => cell(k + 1)).join('')}${bull}</div>`;
}

// Dupla / tripla körbe: a cél felirata (D5, T5, Bull) és kimondva (dupla 5, tripla 5, Bull)
const dtLabel = (c, t) => (t === 50 ? 'Bull' : `${c.dtMult === 3 ? 'T' : 'D'}${t}`);
const dtSpoken = (c, t) => (t === 50 ? 'Bull' : `${c.dtMult === 3 ? 'tripla' : 'dupla'} ${t}`);

// Célszámos játékok (Körbe, Shanghai, Golf, Bob's 27): a számok helyett csak a célszám gombjai
// és az X (a kör maradéka mellé).
function clockPad(target, g, onlyDouble = false, onlyTriple = false) {
  let keys;
  if (target === 50) keys = [['Bull', 25, 2]];
  else if (onlyTriple) keys = [[`T${target}`, target, 3]];
  else if (target === 25) keys = [['25', 25, 1], ['Bull', 25, 2]];
  else if (onlyDouble) keys = [[`D${target}`, target, 2]];
  else keys = [[`${target}`, target, 1], [`D${target}`, target, 2], [`T${target}`, target, 3]];
  return `
    <div class="pad clock" style="--n:${keys.length + 1}">
      ${keys.map(([label, seg, mult]) => `<button class="key target" data-action="cdart" data-seg="${seg}" data-mult="${mult}">${label}</button>`).join('')}
      <button class="key" data-action="rest" aria-label="A kör maradéka mellé, jön a következő">X</button>
    </div>
    <div class="pad bottom clock-bottom">
      <button class="key word undo" data-action="undo" ${g.throws.length ? '' : 'disabled'}>${icon('undo')}Vissza</button>
    </div>`;
}

// Killer: csak a számító duplák. Ha még nem killer: a saját duplája; ha killer: a bent lévő ellenfelek duplái.
function killerPad(match, g) {
  const c = match.config;
  const leg = match.leg;
  const p = leg.current;
  const nums = c.killerNums || c.players.map((_, i) => i + 1);
  let keys;
  if (!leg.killer[p]) keys = [[nums[p], 'saját']];
  else {
    keys = c.players.map((pl, i) => [i, pl]).filter(([i]) => i !== p && !match.out[i] && !leg.elim[i])
      .map(([i, pl]) => [nums[i], pl.name]);
  }
  return `
    <div class="pad clock killer" style="--n:${Math.min(keys.length + 1, 4)}">
      ${keys.map(([num, who]) => `<button class="key target" data-action="cdart" data-seg="${num}" data-mult="2">D${num}<small>${esc(who)}</small></button>`).join('')}
      <button class="key" data-action="rest" aria-label="A kör maradéka mellé, jön a következő">X</button>
    </div>
    <div class="pad bottom clock-bottom">
      <button class="key word undo" data-action="undo" ${g.throws.length ? '' : 'disabled'}>${icon('undo')}Vissza</button>
    </div>`;
}

// Felezős: csak az adott kör céljára számító gombok
function halvePad(t, g) {
  if (typeof t === 'number') return clockPad(t, g);
  if (t === 'B') return clockPad(25, g);
  const mult = t === 'D' ? 2 : 3;
  const pre = t === 'D' ? 'D' : 'T';
  const keys = Array.from({ length: 20 }, (_, i) => [`${pre}${i + 1}`, i + 1, mult]);
  if (t === 'D') keys.push(['Bull', 25, 2]);
  return `
    <div class="pad halve">
      ${keys.map(([label, seg, m]) => `<button class="key target" data-action="cdart" data-seg="${seg}" data-mult="${m}">${label}</button>`).join('')}
      <button class="key" data-action="rest" aria-label="A kör maradéka mellé, jön a következő">X</button>
    </div>
    <div class="pad bottom clock-bottom">
      <button class="key word undo" data-action="undo" ${g.throws.length ? '' : 'disabled'}>${icon('undo')}Vissza</button>
    </div>`;
}

function renderGame() {
  const g = state.game;
  const { match } = replay(g.config, g.throws);
  const c = match.config;
  const leg = match.leg;
  const cur = leg.current;
  const legInfo = (c.legsPerSet > 1 || c.setsToWin > 1) ? ` · ${match.legNo + 1}. leg` : '';
  let legInfoOnline = '';
  let sub = '';
  if (isX01(c.mode)) sub = c.doubleOut ? 'Dupla kiszálló' : 'Sima kiszálló';
  else if (c.mode === 'clock') sub = c.clockBull ? 'Vége: 25 és 50' : 'Vége: 25';
  else if (c.mode === 'fullboard') sub = c.fbBull ? '1–20 · S / D / T · 25 · Bull' : '1–20 · S / D / T';
  else if (c.mode === 'dtclock') sub = `${c.dtMult === 3 ? 'Triplák' : 'Duplák'}${c.clockBull ? ' · végén Bull' : ''}`;
  else if (c.mode === 'cricket') sub = [c.cutthroat ? 'Cut-throat' : '', c.cricketNums ? 'Véletlen számok' : ''].filter(Boolean).join(' · ');
  else if (c.mode === 'killer') sub = `${c.killerLives || KILLER_LIVES} élet`;
  else if (isRoundMode(c.mode)) sub = `${ROUNDS[c.mode]} kör`;
  else if (c.mode === 'co121') sub = `${CO121_ATTEMPTS} × ${CO121_DARTS} nyíl`;

  let hint = '';
  const coMode = isX01(c.mode) || c.mode === 'co121';
  if (coMode && !match.finished) {
    const left = c.mode === 'co121' ? Math.min(3 - leg.turn.length, CO121_DARTS - leg.attemptDarts[cur]) : 3 - leg.turn.length;
    const co = suggestCheckout(leg.remaining[cur], left, c.mode === 'co121' ? true : c.doubleOut);
    if (co) hint = `<span class="co" title="Kiszálló">${co.join(' ')}</span>`;
  }

  // Előző kör: dobásonként és összesen
  // Mindig ott van (üresen is), hogy ne ugráljon a képernyő, amikor megjelenik
  let last = '<div class="lastturn"><span class="lt-label">előző kör</span><span class="lt-name">–</span></div>';
  const lt = match.lastTurn;
  if (lt) {
    let total = '';
    if (lt.bust) total = '<b class="lt-sum bust">SOK</b>';
    else if (lt.halved) total = '<b class="lt-sum">½</b>';
    else if (isX01(c.mode) || c.mode === 'cricket' || isRoundMode(c.mode) || c.mode === 'co121') total = `<b class="lt-sum">${lt.score ?? ''}</b>`;
    else if (c.mode === 'fullboard') total = `<b class="lt-sum">+${lt.score ?? 0}</b>`;
    last = `<div class="lastturn">
      <span class="lt-label">előző kör</span>
      <span class="lt-name">${esc(c.players[lt.player].name)}</span>
      <span class="lt-darts">${lt.darts.map((d) => `<span class="d">${dartLabel(d)}</span>`).join('')}</span>
      ${total}
    </div>`;
  }

  let turnSum = null;
  if (isX01(c.mode) || c.mode === 'co121') turnSum = leg.turnStart - leg.remaining[cur];
  else if (c.mode === 'cricket' || c.mode === 'fullboard' || (isRoundMode(c.mode) && c.mode !== 'golf')) turnSum = leg.turnPoints;
  // Célszámos játékok: a cél a terminálon
  const rt = isRoundMode(c.mode) && c.mode !== 'highscore' && !match.finished ? roundTarget(match, cur) : null;
  const tcDarts = [0, 1, 2].map((k) => `<span class="tcd ${leg.turn[k] ? '' : 'empty'}">${leg.turn[k] ? dartLabel(leg.turn[k]) : ''}</span>`).join('');
  const isCr = c.mode === 'cricket';
  const isClock = isClockMode(c.mode);
  // Online: a másik telefonon lévő játékos dobásánál a billentyűzet zárva
  const waitOnline = !!g.online && cur !== g.online.me;
  const od = state.online?.data;
  const oppLeft = g.online && od?.left && od.left !== state.online?.uid ? c.players[1 - g.online.me]?.name : '';
  if (g.online) legInfoOnline = ` · online ${g.online.code}${state.online?.status === 'offline' ? ' · nincs kapcsolat' : ''}`;
  const target = isClock ? clockTarget(match, cur) : null;
  const tgtPad = isClock || ['shanghai', 'golf', 'bob27'].includes(c.mode);
  const padTarget = isClock ? target : rt;
  const crNums = isCr ? cricketTargets(c).filter((t) => t !== 25).sort((a, b) => a - b) : [];
  const numBtn = (n) => {
    // Teljes tábla: a már mindhárom mezőjében meglévő szám halványabb
    const dim = c.mode === 'fullboard' && [1, 2, 3].every((m) => leg.hits[cur][fullboardIndex(c, { seg: n, mult: m })]);
    return `<button class="key ${dim ? 'dim' : ''}" data-action="dart" data-seg="${n}">${n}</button>`;
  };

  $app.innerHTML = `
    ${brandHeader(`${sub || 'darts'}${legInfo}${legInfoOnline}`, `<button class="title-btn" data-action="rules" aria-label="Szabályok">${esc(MODE_LABELS[c.mode])}${icon('info')}</button>`,
      `${isClock ? targetBtn() : scoresBtn()}${namesBtn()}${soundBtn()}<button class="icon-btn" data-action="quit" aria-label="Kilépés a főmenübe">${icon('x')}</button>`)}
    <div class="game-layout ${c.players.length >= 3 && c.mode !== 'cricket' ? 'many' : ''}">
      <div class="board">${last}${renderBoard(match)}</div>
      <div class="controls ${isCr ? 'cr' : ''} ${(c.players[cur].bot || waitOnline) && !match.finished ? 'busy' : ''}">
        <section class="turncard" aria-live="polite">
          <div class="tc-main">
            <span class="tc-label">${oppLeft ? `${esc(oppLeft)} kilépett` : `${esc(c.players[cur].name)} ${c.players[cur].bot || waitOnline ? 'dob…' : 'dob'}`}</span>
            <div class="tc-darts">${tcDarts}</div>
          </div>
          <div class="term">
            ${turnSum !== null ? `<div class="t-row"><span class="dim">kör</span><span class="sum">${turnSum}</span></div>` : ''}
            ${isClock && !match.finished ? `<div class="t-row"><span class="dim">cél</span><span class="sum">${c.mode === 'dtclock' ? dtLabel(c, clockTarget(match, cur)) : clockTarget(match, cur)}</span></div>` : ''}
            ${rt !== null ? `<div class="t-row"><span class="dim">cél</span><span class="sum ${typeof rt === 'string' ? 'word' : ''}">${c.mode === 'bob27' ? `D${rt}` : targetLabel(rt)}</span></div>` : ''}
            ${coMode ? `<div class="t-row co-row">${hint}</div>` : ''}
          </div>
        </section>
        ${c.mode === 'killer' && !match.finished ? killerPad(match, g) : c.mode === 'halve' && rt !== null ? halvePad(rt, g) : tgtPad && padTarget !== null ? clockPad(padTarget, g, c.mode === 'bob27' || (c.mode === 'dtclock' && c.dtMult !== 3), c.mode === 'dtclock' && c.dtMult === 3) : `
        <div class="pad ${isCr ? 'six' : ''}">
          ${(isCr ? crNums : Array.from({ length: 20 }, (_, i) => i + 1)).map(numBtn).join('')}
        </div>
        <div class="pad bottom">
          <button class="key" data-action="dart" data-seg="25" ${state.mult === 3 ? 'disabled' : ''}>25</button>
          <button class="key" data-action="bull">Bull</button>
          <button class="key" data-action="miss" aria-label="Mellé, 0 pont">0</button>
          ${isCr ? '<button class="key" data-action="rest" aria-label="A kör maradéka mellé, jön a következő">X</button>' : ''}
          <button class="key word undo" data-action="undo" ${g.throws.length ? '' : 'disabled'}>${icon('undo')}Vissza</button>
        </div>
        <div class="mults">
          <button class="mkey ${state.mult === 2 ? 'on' : ''}" data-action="mult" data-v="2">Dupla</button>
          <button class="mkey ${state.mult === 3 ? 'on' : ''}" data-action="mult" data-v="3">Tripla</button>
        </div>`}
      </div>
    </div>
    ${match.finished && !state.overlayClosed ? renderWinOverlay(match) : ''}
    ${state.rules ? renderRules(c.mode) : ''}`;
}

// Szabályok ablak (főmenüben és játék közben is)
function renderRules(mode) {
  const r = RULES[mode];
  if (!r) return '';
  return `
    <div class="overlay" data-action="close-rules">
      <div class="sheet glass rules-sheet" role="dialog" aria-label="Szabályok">
        <h1><span>${esc(MODE_LABELS[mode])}</span></h1>
        <p class="rules-short">${r.short}</p>
        <ul class="rules-list">${r.lines.map((l) => `<li>${l}</li>`).join('')}</ul>
        <button class="btn grad big" data-action="close-rules">Értem</button>
      </div>
    </div>`;
}

function matchSummaryRows(match) {
  const c = match.config;
  return c.players.map((p, i) => {
    const st = match.stats[i];
    let cols;
    if (isX01(c.mode)) cols = [st.darts ? (st.points / st.darts * 3).toFixed(1) : '–', st.highTurn || '–', st.highCheckout || '–'];
    else if (c.mode === 'cricket') cols = [st.darts ? (st.marks / st.darts * 3).toFixed(2) : '–', st.highCricket];
    else if (isRoundMode(c.mode)) cols = [match.leg.score[i]];
    else if (c.mode === 'killer') cols = [match.leg.elim[i] ? 'kiesett' : `${match.leg.lives[i]} élet`];
    else if (c.mode === 'co121') cols = [match.leg.successes[i]];
    else cols = [st.darts];
    const won = match.tie ? match.tie.includes(i) : match.winner === i;
    return `<tr class="${won ? 'win' : ''}"><td>${esc(p.name)}</td>${cols.map((v) => `<td>${v}</td>`).join('')}</tr>`;
  }).join('');
}

function renderWinOverlay(match) {
  const c = match.config;
  let heads = ['Nyíl'];
  if (isX01(c.mode)) heads = ['Átlag', 'Legjobb kör', 'Kiszálló'];
  else if (c.mode === 'cricket') heads = ['MPR', 'Pont'];
  else if (c.mode === 'golf') heads = ['Ütés'];
  else if (isRoundMode(c.mode)) heads = ['Pont'];
  else if (c.mode === 'killer') heads = ['Élet'];
  else if (c.mode === 'co121') heads = ['Kiszálló'];
  const placed = match.places.length > 0;
  const title = match.tie
    ? `Döntetlen: <span>${match.tie.map((i) => esc(c.players[i].name)).join(', ')}</span>`
    : placed ? 'Vége a <span>játéknak</span>'
    : `<span>${esc(c.players[match.winner].name)}</span> nyert!`;
  const ranking = placed ? `<ol class="ranking">${match.places.map((i) => `<li><b>${esc(c.players[i].name)}</b></li>`).join('')}${c.players.map((p, i) => (match.out[i] && !match.places.includes(i) ? `<li class="muted">${esc(p.name)} (kiszállt)</li>` : '')).join('')}</ol>` : '';
  const cont = canContinue(match);
  return `
    <div class="overlay">
      <div class="sheet glass">
        <div class="icon-frame">${icon('trophy')}</div>
        <h1>${title}</h1>
        ${ranking}
        <table class="mini"><tr><th></th>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${matchSummaryRows(match)}</table>
        ${cont ? '<button class="btn grad big" data-action="continue">Folytatás a 2. helyért</button>' : ''}
        <button class="btn ${cont ? '' : 'grad big'}" data-action="rematch">Visszavágó</button>
        <div class="row">
          ${!state.game?.online || lastThrowOwner(state.game) === state.game.online.me ? `<button class="btn" data-action="undo">${icon('undo')}Utolsó dobás vissza</button>` : ''}
          <button class="btn" data-action="home">Főmenü</button>
        </div>
      </div>
    </div>`;
}

// ---------- Statisztika ----------

const SUM_FIELDS = ['darts', 'points', 'turns', 't100', 't140', 't180', 'coAttempts', 'coHits', 'marks', 'legsPlayed', 'legsWon'];
const MAX_FIELDS = ['highTurn', 'highCheckout', 'highCricket'];

function aggregate(playerId, group) {
  const agg = { matches: 0, wins: 0 };
  SUM_FIELDS.concat(MAX_FIELDS).forEach((f) => { agg[f] = 0; });
  for (const h of store.history()) {
    if (statGroup(h.mode) !== group) continue;
    const st = h.results?.[playerId];
    if (!st) continue;
    agg.matches++;
    if (st.won) agg.wins++;
    SUM_FIELDS.forEach((f) => { agg[f] += st[f] || 0; });
    MAX_FIELDS.forEach((f) => { agg[f] = Math.max(agg[f], st[f] || 0); });
  }
  return agg;
}

function renderStats() {
  const tab = state.statsTab;
  const all = players();
  const tile = (label, value) => `<div class="tile"><span>${label}</span><b>${value}</b></div>`;
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');
  const cards = all.map((p, idx) => {
    const a = aggregate(p.id, tab);
    let tiles = [tile('Meccs', `${a.wins}/${a.matches}`), tile('Leg', `${a.legsWon}/${a.legsPlayed}`)];
    if (tab === 'x01') {
      tiles = tiles.concat([
        tile('Átlag (3 nyíl)', a.darts ? (a.points / a.darts * 3).toFixed(1) : '–'),
        tile('Legmagasabb kör', a.highTurn || '–'),
        tile('100+', a.t100), tile('140+', a.t140), tile('180', a.t180),
        tile('Kiszállási arány', pct(a.coHits, a.coAttempts)),
        tile('Legnagyobb kiszálló', a.highCheckout || '–'),
      ]);
    } else if (tab === 'other') {
      // Társasági és gyakorló játékok: játékonként nyert/lejátszott meccs
      tiles = ['killer', 'shanghai', 'halve', 'highscore', 'golf', 'bob27', 'co121', 'dtclock', 'fullboard'].map((md) => {
        let w = 0; let n = 0;
        for (const h of store.history()) { if (h.mode !== md || !h.results?.[p.id]) continue; n++; if (h.results[p.id].won) w++; }
        return tile(MODE_LABELS[md], n ? `${w}/${n}` : '–');
      });
      // Teljes tábla: a legkevesebb nyíl, amivel végigért
      {
        let best = Infinity;
        for (const h of store.history()) { if (h.mode !== 'fullboard' || h.winner !== p.id || !h.results?.[p.id]) continue; best = Math.min(best, h.results[p.id].darts); }
        tiles.push(tile('Teljes tábla legjobb', best < Infinity ? `${best} nyíl` : '–'));
      }
      // Dupla / tripla körbe: találati arány (talált cél / nyíl)
      for (const [mult, label] of [[2, 'Dupla találat'], [3, 'Tripla találat']]) {
        let hits = 0; let darts = 0;
        for (const h of store.history()) { if (h.mode !== 'dtclock' || (h.dtMult || 2) !== mult || !h.results?.[p.id]) continue; hits += h.results[p.id].marks || 0; darts += h.results[p.id].darts || 0; }
        tiles.push(tile(label, darts ? `${Math.round(hits / darts * 100)}%` : '–'));
      }
    } else if (tab === 'cricket') {
      tiles = tiles.concat([
        tile('MPR', a.darts ? (a.marks / a.darts * 3).toFixed(2) : '–'),
        tile('Legtöbb pont (játék végén)', a.matches ? a.highCricket : '–'),
      ]);
    }
    return `<section class="glass ${idx % 2 ? 'kek' : ''}">
      <div class="row between"><h2>${esc(p.name)}</h2><div class="row"><button class="icon-btn" data-action="pron-player" data-id="${p.id}" aria-label="${esc(p.name)} kiejtése">${icon('sound')}</button><button class="icon-btn" data-action="merge-player" data-id="${p.id}" aria-label="${esc(p.name)} összevonása egy másik játékossal">${icon('merge')}</button><button class="icon-btn" data-action="rename-player" data-id="${p.id}" aria-label="${esc(p.name)} átnevezése">${icon('pencil')}</button><button class="icon-btn" data-action="del-player" data-id="${p.id}" aria-label="${esc(p.name)} törlése">${icon('trash')}</button></div></div>
      <div class="tiles">${tiles.join('')}</div>
    </section>`;
  }).join('');

  $app.innerHTML = `
    ${brandHeader('panniponi · darts', 'Statisztika',
      `<button class="icon-btn" data-action="home" aria-label="Vissza">${icon('back')}</button>`)}
    <div class="page">
      <div class="segs">
        ${[['x01', '501 / 301'], ['cricket', 'Cricket'], ['clock', 'Körbe'], ['other', 'Többi']].map(([k, l]) => `<button class="seg ${tab === k ? 'on' : ''}" data-action="stats-tab" data-v="${k}">${l}</button>`).join('')}
      </div>
      ${tab === 'x01' ? '<p class="hint" style="margin:0">Kiszállási arány: sikeres kiszállók / kiszállóra dobott nyilak.</p>' : ''}
      ${cards || '<p class="muted">Még nincs játékos.</p>'}
      ${teamSection()}
      <section class="glass">
        <p class="label">Adatok mentése</p>
        <p class="hint" style="margin:0 0 14px">${team.code() ? 'A közös statisztika a csapatkód alatt mentődik. Fájlba is lementheted, biztonság kedvéért.' : 'A játékosok és a statisztika csak ezen a telefonon, ebben a böngészőben vannak. Időnként mentsd le fájlba.'}</p>
        <div class="row">
          <button class="btn" data-action="export">${icon('download')}Mentés fájlba</button>
          <label class="btn">${icon('upload')}Betöltés fájlból<input type="file" accept="application/json,.json" data-action="import" hidden></label>
        </div>
      </section>
    </div>
    ${state.mergeFrom ? mergeOverlay() : ''}`;
}

// Közös statisztika (csapatkód)
function teamSection() {
  const c = team.code();
  const st = team.status;
  if (!c) {
    return `<section class="glass kek">
      <p class="label">Közös statisztika</p>
      <p class="hint" style="margin-top:0">Csapatkóddal mindenki telefonján ugyanaz a statisztika látszik. A telefonon lévő játékosok és meccsek is felkerülnek.</p>
      <div class="add-row">
        <input id="teamCode" type="text" placeholder="Csapatkód" maxlength="12" autocomplete="off" autocapitalize="characters">
        <button class="btn" data-action="team-join" ${state.teamBusy ? 'disabled' : ''}>Csatlakozás</button>
      </div>
      <button class="btn" data-action="team-create" style="margin-top:12px" ${state.teamBusy ? 'disabled' : ''}>${icon('plus')}Új csapatkód</button>
      ${state.teamError ? `<p class="hint online-err">${esc(state.teamError)}</p>` : ''}
    </section>`;
  }
  const when = st.at ? st.at.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' }) : '';
  const line = st.state === 'syncing' ? 'Szinkronizálás…'
    : st.state === 'ok' ? `Szinkronizálva ${when}`
    : st.state === 'offline' ? `Nincs kapcsolat – a változások később töltődnek fel${st.error ? ` (${st.error})` : ''}`
    : st.state === 'error' ? st.error : '';
  const pending = Object.keys(store.teamQueue()).length;
  return `<section class="glass kek">
    <p class="label">Közös statisztika</p>
    <div class="row between"><b class="team-code">${esc(team.pretty(c))}</b><button class="btn small" data-action="team-share">${icon('share')}Kód küldése</button></div>
    <p class="hint">${esc(line)}${pending ? ` · ${pending} feltöltésre vár` : ''}</p>
    <div class="row">
      <button class="btn small" data-action="team-sync">${icon('sync')}Frissítés</button>
      <button class="btn small" data-action="team-leave">Kilépés a csapatból</button>
    </div>
  </section>`;
}

function mergeOverlay() {
  const all = players();
  const from = all.find((p) => p.id === state.mergeFrom);
  if (!from) return '';
  const count = (id) => store.history().filter((h) => h.players.includes(id)).length;
  return `
    <div class="overlay" data-action="merge-cancel">
      <div class="sheet glass">
        <h1>Összevonás: <span>${esc(from.name)}</span></h1>
        <p class="hint">Kivel ugyanaz az ember? ${esc(from.name)} ${count(from.id)} meccse átkerül hozzá, ${esc(from.name)} pedig eltűnik a listából${team.code() ? ' (mindenkinél)' : ''}.</p>
        <div class="merge-list">${all.filter((p) => p.id !== from.id).map((p) => `<button class="btn" data-action="merge-to" data-id="${p.id}">${esc(p.name)} <span class="muted">· ${count(p.id)} meccs</span></button>`).join('') || '<p class="muted">Nincs másik játékos.</p>'}</div>
        <button class="btn" data-action="merge-cancel">Mégse</button>
      </div>
    </div>`;
}

// Szinkron: indításkor, a statisztika megnyitásakor és amikor visszatérsz az apphoz
team.onStatus(() => { if (state.screen === 'stats') render(); });
function teamSync() {
  if (!team.code()) return;
  team.sync().then((changed) => { if (changed && (state.screen === 'stats' || state.screen === 'setup')) render(); });
}

// ---------- Játék működése ----------

// ---------- Kiejtés ----------
// A magyar hang a dupla mássalhangzót (Panni, Killer) furcsán mondja. A képernyőn a név marad,
// a hang viszont a "Kiejtés" mezőt mondja, ha meg van adva (pl. "Pan-ni"), különben a nevet magát.
// A dupla betűt NEM vonjuk össze: a Pannit két n-nel kell mondani.
const WORD_FIX = [[/killer/gi, 'kil-ler'], [/shanghai/gi, 'Sanghaj']];
function spokenName(p) {
  const saved = p.id ? players().find((x) => x.id === p.id) : null;
  return (saved?.pron || p.pron || '').trim() || p.name;
}
function spoken(text, list = state.game?.config.players || []) {
  let t = text;
  const ps = list.filter((p) => p.name).sort((a, b) => b.name.length - a.name.length);
  if (ps.length) {
    const map = new Map(ps.map((p) => [p.name, spokenName(p)]));
    const rx = new RegExp(`(?<!\\p{L})(${ps.map((p) => p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?!\\p{L})`, 'gu');
    t = t.replace(rx, (n) => map.get(n) ?? n);
  }
  for (const [rx, w] of WORD_FIX) t = t.replace(rx, w);
  return t;
}
// text: szöveg, vagy szövegek és nevetés-jel (audio.LAUGH) listája
function say(text, delay = 0, list) {
  const items = (Array.isArray(text) ? text : [text]).map((t) => (t === audio.LAUGH ? t : spoken(t, list)));
  audio.speakSeq(items, delay);
}

const ORD = ['', 'első', 'második', 'harmadik', 'negyedik', 'ötödik', 'hatodik', 'hetedik', 'nyolcadik', 'kilencedik', 'tizedik'];

function announce(events, match) {
  const c = match.config;
  const names = settings.sayNames;
  const scores = settings.sayScores;
  const name = (i) => c.players[i].name;
  const nextUp = (i) => (names ? ` ${name(i)} jön!` : '');
  // Egy dobás több eseményt is adhat (pl. "20 kiment" + kör vége): egy mondatba fűzzük.
  const parts = [];
  let delay = 0;
  // Nevetés (Panni felvétele) a Sok / kiesés / kiment szám bemondása után, egyszer; győzelemkor a fanfár szól helyette
  const won = events.some((e) => e.type === 'legWon' || e.type === 'matchWon');
  const laugh = () => { if (!won && !parts.includes(audio.LAUGH)) parts.push(audio.LAUGH); };
  for (const ev of events) {
    if (ev.type === 'note') {
      // Killer: "Bence killer lett!", "Panni kiesett!" stb. – mindig szól
      parts.push(ev.text);
      toast(ev.text);
      if (/kiesett/.test(ev.text)) laugh();
    } else if (ev.type === 'closed') {
      const label = ev.target === 25 ? 'Bull' : ev.target;
      parts.push(`${label} kiment!`);
      laugh();
      toast(`${label} kiment`);
    } else if (ev.type === 'turnEnd') {
      if (ev.bust) {
        toast('SOK!', 'bust');
        parts.push('Sok!');
        laugh();
        if (names) parts.push(`${name(ev.next)} jön!`);
      } else if (isRoundMode(c.mode) || c.mode === 'co121') {
        // Körös és gyakorló játékok: a kör eredménye (ha kérted), a kiesés, majd ki jön és mi a cél
        let res = '';
        if (ev.halved) res = 'Felezve!';
        else if (ev.checkout) res = 'Kiszállt!';
        else if (ev.failed) res = 'Nem sikerült.';
        else if (c.mode === 'golf') res = `${ev.score} ütés`;
        else if (c.mode === 'bob27' && ev.score < 0) res = `mínusz ${-ev.score}`;
        else res = `${ev.score}`;
        if (ev.halved) toast('Felezve!');
        const say = [];
        // Kiesésnél először az szól, hogy ki esett ki, utána a nevetés, aztán a többi
        if (ev.elim) { parts.push(`${name(ev.player)} kiesett!`); laugh(); toast(`${name(ev.player)} kiesett`); }
        if (scores || ev.halved || ev.checkout || ev.failed) say.push(res);
        const rt = c.mode !== 'highscore' && c.mode !== 'co121' ? roundTarget(match, ev.next) : null;
        const tgt = settings.sayTarget && rt !== null ? `célszám: ${c.mode === 'bob27' ? `dupla ${rt}` : targetLabel(rt)}` : '';
        if (names) say.push(tgt ? `${name(ev.next)} jön, ${tgt}` : `${name(ev.next)} jön!`);
        else if (tgt) say.push(tgt.charAt(0).toUpperCase() + tgt.slice(1));
        if (say.length) parts.push(say.join(', '));
      } else if (c.mode === 'killer') {
        if (names) parts.push(`${name(ev.next)} jön!`);
      } else if (c.mode === 'fullboard') {
        const sc = scores ? `${ev.score} új` : '';
        if (names) parts.push(sc ? `${sc}, ${name(ev.next)} jön!` : `${name(ev.next)} jön!`);
        else if (sc) parts.push(sc);
      } else if (isClockMode(c.mode)) {
        const t0 = clockTarget(match, ev.next);
        const t = c.mode === 'dtclock' ? dtSpoken(c, t0) : t0;
        const tgt = settings.sayTarget ? `célszám: ${t}` : '';
        if (names) parts.push(tgt ? `${name(ev.next)} jön, ${tgt}` : `${name(ev.next)} jön!`);
        else if (tgt) parts.push(`Célszám: ${t}`);
      } else if (!scores || (c.mode === 'cricket' && ev.score === 0)) {
        // Pont nélkül (kikapcsolva, vagy Cricketben 0): csak a következő játékos, ha kérted
        if (names) parts.push(`${name(ev.next)} jön!`);
      } else {
        // 501/301: a kör eredménye mindig, 0 is; Cricket: ha nem 0
        parts.push(names ? `${ev.score},${nextUp(ev.next)}` : `${ev.score}`);
      }
    } else if (ev.type === 'continue') {
      parts.push(`Folytatjuk a második helyért!${names ? ` ${name(ev.next)} jön.` : ''}`);
    } else if (ev.type === 'placed') {
      audio.fanfare();
      delay = Math.max(delay, audio.FANFARE_MS);
      parts.push(`${name(ev.player)} a ${ORD[ev.place] || `${ev.place}.`}!${names ? ` ${name(ev.next)} jön.` : ''}`);
      toast(`${c.players[ev.player].name}: ${ev.place}. hely`, 'win');
    } else if (ev.type === 'placesDone') {
      audio.fanfare();
      delay = Math.max(delay, audio.FANFARE_MS);
      const k = ev.player === null ? -1 : match.places.indexOf(ev.player);
      const txt = [];
      if (k >= 0) txt.push(`${name(ev.player)} a ${ORD[k + 1] || `${k + 1}.`}`);
      if (ev.last !== null && ev.last !== undefined) txt.push(`${name(ev.last)} a ${ORD[match.places.length] || `${match.places.length}.`}`);
      parts.push(`${txt.join(', ')}${txt.length ? '. ' : ''}Vége a játéknak!`);
    } else if (ev.type === 'removed') {
      toast(`${name(ev.player)} kiszállt`);
      parts.push(`${name(ev.player)} kiszállt.${ev.next !== null ? nextUp(ev.next) : ''}`);
    } else if (ev.type === 'legWon' || ev.type === 'matchWon') {
      audio.fanfare();
      delay = Math.max(delay, audio.FANFARE_MS);
      const pre = scores && typeof ev.score === 'number' && (isX01(c.mode) || (c.mode === 'cricket' && ev.score > 0)) ? `${ev.score}, ` : '';
      const what = ev.setWon ? 'szettet' : 'leget';
      // A győztes nevét kikapcsolt neveknél is bemondjuk; a "ki kezd" csak bekapcsolva szól.
      if (ev.type === 'matchWon' && match.tie) parts.push(`Döntetlen! ${match.tie.map(name).join(' és ')}. Gratulálok!`);
      else if (ev.type === 'matchWon') parts.push(`${ev.shanghai ? 'Shanghai! ' : ''}${pre}${name(ev.player)} nyert! Gratulálok!`);
      else {
        parts.push(`${pre}${name(ev.player)} nyerte a ${what}!${names ? ` ${name(ev.next)} kezd.` : ''}`);
        toast(`${c.players[ev.player].name} nyerte a ${what}!`, 'win');
      }
    }
  }
  if (parts.length) say(parts, delay, c.players);
}

function persistGame() {
  store.setCurrent(state.game);
}

function syncHistory(match) {
  const g = state.game;
  let history = store.history().filter((h) => h.id !== g.id);
  // A győztes a helyezésekért folytatott játék közben is megvan, ezért a meccs addig is mentve marad
  if (match.finished || match.places.length) {
    const results = {};
    match.config.players.forEach((p, i) => { results[p.id] = match.stats[i]; });
    history.push({
      id: g.id, date: new Date().toISOString(), mode: match.config.mode, ...(match.config.dtMult ? { dtMult: match.config.dtMult } : {}),
      players: match.config.players.map((p) => p.id), winner: match.config.players[match.winner].id, results,
      ...(match.places.length ? { places: match.places.map((i) => match.config.players[i].id) } : {}),
    });
  }
  store.setHistory(history);
}

function throwDart(d) {
  const g = state.game;
  const before = replay(g.config, g.throws).match;
  if (before.finished) return;
  if (g.online && before.leg.current !== g.online.me) return;
  g.throws.push(d);
  state.mult = 1;
  const { match, lastEvents } = replay(g.config, g.throws);
  persistGame();
  if (match.finished) { state.overlayClosed = false; syncHistory(match); }
  if (!lastEvents.length) audio.click();
  announce(lastEvents, match);
  render();
  pushPlay();
}

// Győzelem után: a többiek folytatják a 2., 3. … helyért (a dobáslistába kerül, így visszavonható)
function continueGame() {
  const g = state.game;
  if (!canContinue(replay(g.config, g.throws).match)) return;
  g.throws.push({ cont: true });
  state.mult = 1;
  const { match, lastEvents } = replay(g.config, g.throws);
  persistGame();
  announce(lastEvents, match);
  render();
  pushPlay();
}

// X: a kör hátralévő nyilai mellé mennek, és jön a következő játékos
function throwRest() {
  const g = state.game;
  const { match } = replay(g.config, g.throws);
  if (match.finished) return;
  if (g.online && match.leg.current !== g.online.me) return;
  const left = 3 - match.leg.turn.length;
  for (let i = 0; i < left; i++) g.throws.push({ seg: 0, mult: 0, rest: true });
  state.mult = 1;
  const after = replay(g.config, g.throws);
  persistGame();
  if (after.match.finished) { state.overlayClosed = false; syncHistory(after.match); }
  announce(after.lastEvents, after.match);
  render();
  pushPlay();
}

function undo() {
  const g = state.game;
  if (!g.throws.length) return;
  if (g.online && lastThrowOwner(g) !== g.online.me) { toast('Csak a saját dobásodat vonhatod vissza.'); return; }
  const wasFinished = replay(g.config, g.throws).match.finished;
  // A bot dobásait is visszavesszük, egészen az utolsó emberi nyílig (azt is).
  while (g.throws.length && g.throws[g.throws.length - 1].bot) g.throws.pop();
  // Az X egyszerre több nyilat írt be: azokat együtt vesszük vissza.
  if (g.throws.length && g.throws[g.throws.length - 1].rest) {
    while (g.throws.length && g.throws[g.throws.length - 1].rest) g.throws.pop();
  } else if (g.throws.length) g.throws.pop();
  state.mult = 1;
  persistGame();
  if (wasFinished) syncHistory(replay(g.config, g.throws).match);
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  render();
  pushPlay();
}

// Véletlen Cricket: 6 szám úgy, hogy ne legyen köztük két, a táblán egymás melletti (pl. 20 és 1).
// Számsorban szomszédos (pl. 14 és 15) lehet.
const BOARD_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
function neighbours(a, b) {
  const d = Math.abs(BOARD_ORDER.indexOf(a) - BOARD_ORDER.indexOf(b));
  return d === 1 || d === BOARD_ORDER.length - 1;
}
function randomCricketNums(shuffle) {
  for (let tries = 0; tries < 500; tries++) {
    const pick = [];
    for (const n of shuffle(BOARD_ORDER)) {
      if (pick.every((p) => !neighbours(p, n))) pick.push(n);
      if (pick.length === 6) return pick.sort((a, b) => b - a);
    }
  }
  return [20, 18, 16, 14, 12, 10]; // nem fordulhat elő, csak biztonsági tartalék
}

// Meccs-beállítás a főmenü szerint. ps: [{ id, name, bot?, uid?, pron? }]
function buildConfig(ps) {
  const config = {
    mode: settings.mode,
    doubleOut: isX01(settings.mode) ? !!settings.doubleOut : false,
    legsPerSet: settings.legsPerSet,
    setsToWin: settings.setsToWin,
    clockBull: settings.mode === 'clock' ? !!settings.clockBull : settings.mode === 'dtclock' ? true : false,
    ...(settings.mode === 'dtclock' ? { dtMult: settings.dtMult === 3 ? 3 : 2 } : {}),
    ...(settings.mode === 'fullboard' ? { fbBull: true } : {}),
    cutthroat: settings.mode === 'cricket' ? !!settings.cutthroat : false,
    players: ps,
  };
  // Sorsolások a meccs elején (a config része, így a visszajátszás determinisztikus)
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nums20 = Array.from({ length: 20 }, (_, i) => i + 1);
  if (config.mode === 'killer') { config.killerNums = shuffle(nums20).slice(0, config.players.length); config.killerLives = KILLER_LIVES; }
  if (config.mode === 'cricket' && settings.cricketRandom) config.cricketNums = [...randomCricketNums(shuffle), 25];
  return config;
}

function startGame(playerIds) {
  if (state.online) leaveOnline(false);
  const all = players();
  const config = buildConfig(playerIds.map((id) => (isBot(id)
    ? { id, name: botName(id), bot: id.split(':')[1] }
    : { id, name: all.find((p) => p.id === id)?.name ?? '?' })));
  state.game = { id: uid(), config, throws: [], startedAt: new Date().toISOString() };
  state.mult = 1;
  state.overlayClosed = false;
  persistGame();
  state.screen = 'game';
  keepAwake();
  render();
  say(settings.sayNames ? `${config.players[0].name} kezd!` : 'Indulhat a játék!', 0, config.players);
}

let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request('screen'); wakeLock?.addEventListener?.('release', () => { wakeLock = null; }); } catch { /* nem támogatott */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state.screen === 'game') keepAwake(); });

let toastTimer = null;
function toast(text, kind = '') {
  $toast.textContent = text;
  $toast.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $toast.className = 'toast'; }, 1600);
}

// ---------- Események ----------

document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });

$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  audio.unlock();
  const a = el.dataset.action;
  const g = state.game;
  switch (a) {
    case 'dart': {
      const seg = Number(el.dataset.seg);
      const mult = seg === 25 ? Math.min(state.mult, 2) : state.mult;
      throwDart({ seg, mult });
      break;
    }
    case 'bull': throwDart({ seg: 25, mult: 2 }); break;
    case 'miss': throwDart({ seg: 0, mult: 0 }); break;
    case 'cdart': throwDart({ seg: Number(el.dataset.seg), mult: Number(el.dataset.mult) }); break;
    case 'rest': throwRest(); break;
    case 'continue': continueGame(); break;
    case 'theme': settings.theme = el.dataset.v; saveSettings(); applyTheme(); render(); break;
    case 'dt-mult': settings.dtMult = Number(el.dataset.v); saveSettings(); render(); break;
    case 'clock-end': settings.clockBull = el.dataset.v === '1'; saveSettings(); render(); break;
    case 'undo': state.overlayClosed = false; undo(); break;
    case 'mult': state.mult = state.mult === Number(el.dataset.v) ? 1 : Number(el.dataset.v); render(); break;
    case 'mode': settings.mode = el.dataset.v; saveSettings(); render(); break;
    case 'cr-cut': settings.cutthroat = el.dataset.v === '1'; saveSettings(); render(); break;
    case 'cr-rand': settings.cricketRandom = el.dataset.v === '1'; saveSettings(); render(); break;
    case 'rules': state.rules = true; render(); break;
    case 'close-rules': if (e.target === el || el.tagName === 'BUTTON') { state.rules = false; render(); } break;
    case 'out': settings.doubleOut = el.dataset.v === '1'; saveSettings(); render(); break;
    case 'step': {
      const k = el.dataset.k;
      settings[k] = Math.max(1, Math.min(9, settings[k] + Number(el.dataset.d)));
      saveSettings(); render(); break;
    }
    case 'add-bot': {
      const level = el.dataset.v;
      let n = 1;
      while (settings.selected.includes(`bot:${level}:${n}`)) n++;
      settings.selected.push(`bot:${level}:${n}`);
      saveSettings(); render(); break;
    }
    case 'pick': {
      const id = el.dataset.id;
      const i = settings.selected.indexOf(id);
      if (i >= 0) settings.selected.splice(i, 1); else settings.selected.push(id);
      saveSettings(); render(); break;
    }
    case 'kick': {
      if (!g || g.online) break;
      const i = Number(el.dataset.i);
      const m = replay(g.config, g.throws).match;
      if (m.finished || m.out[i]) break;
      if (!confirm(`${m.config.players[i].name} kiszáll a játékból?`)) break;
      g.throws.push({ out: i });
      const after = replay(g.config, g.throws);
      persistGame();
      if (after.match.finished) { state.overlayClosed = false; syncHistory(after.match); }
      announce(after.lastEvents, after.match);
      render();
      break;
    }
    case 'shuffle': {
      const s = settings.selected;
      for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
      saveSettings(); render(); break;
    }
    case 'start':
      if (state.game && !replay(state.game.config, state.game.throws).match.finished
        && !confirm('Van egy befejezetlen meccs. Elveted, és újat indítasz?')) return;
      startGame(settings.selected.slice());
      break;
    case 'resume':
      if (g?.online && !state.online) reconnectOnline();
      state.screen = 'game'; state.overlayClosed = false; keepAwake(); render(); break;
    case 'discard':
      if (g?.online) { if (confirm('Kilépsz az online meccsből? A másik játékos értesítést kap.')) leaveOnline(true); break; }
      if (confirm('Elveted a befejezetlen meccset?')) { state.game = null; store.setCurrent(null); render(); }
      break;
    case 'quit': {
      if (g?.online) {
        const fin = replay(g.config, g.throws).match.finished;
        if (fin || confirm('Kilépsz az online meccsből? A másik játékos értesítést kap.')) leaveOnline(true);
        break;
      }
      const finished = replay(g.config, g.throws).match.finished;
      if (finished || !g.throws.length) { if (!finished) { state.game = null; store.setCurrent(null); } state.screen = 'setup'; render(); break; }
      state.screen = 'setup'; render(); // a meccs megmarad, a főmenüből folytatható
      break;
    }
    case 'home':
      if (g?.online) { leaveOnline(true); break; }
      if (g && replay(g.config, g.throws).match.finished) { state.game = null; store.setCurrent(null); }
      state.screen = 'setup'; render(); break;
    case 'rematch': {
      if (g.online) { onlineRematch(); break; }
      // Visszavágó: ugyanazok a játékosok, a kezdés egyet forog.
      const ids = g.config.players.map((p) => p.id);
      ids.push(ids.shift());
      settings.mode = g.config.mode;
      settings.doubleOut = g.config.doubleOut;
      settings.legsPerSet = g.config.legsPerSet;
      settings.setsToWin = g.config.setsToWin;
      if (g.config.mode === 'dtclock') settings.dtMult = g.config.dtMult; else if (g.config.mode === 'clock') settings.clockBull = !!g.config.clockBull;
      settings.selected = ids.slice();
      saveSettings();
      startGame(ids);
      break;
    }
    case 'toggle-target':
      settings.sayTarget = !settings.sayTarget; saveSettings(); render();
      if (state.screen === 'game') toast(settings.sayTarget ? 'Célszám: be' : 'Célszám: ki');
      break;
    case 'toggle-scores':
      settings.sayScores = !settings.sayScores; saveSettings(); render();
      if (state.screen === 'game') toast(settings.sayScores ? 'Pontok: be' : 'Pontok: ki');
      break;
    case 'toggle-names':
      settings.sayNames = !settings.sayNames; saveSettings(); render();
      if (state.screen === 'game') toast(settings.sayNames ? 'Nevek: be' : 'Nevek: ki');
      break;
    case 'toggle-sound':
      settings.sound = !settings.sound; audio.setEnabled(settings.sound); saveSettings(); render();
      if (settings.sound) say('Hang bekapcsolva.');
      break;
    case 'stats': state.screen = 'stats'; render(); teamSync(); break;
    case 'team-create': case 'team-join': {
      const typed = document.getElementById('teamCode')?.value || '';
      state.teamBusy = true; state.teamError = ''; render();
      const job = a === 'team-create' ? team.create() : team.join(typed);
      job.then(() => { toast(a === 'team-create' ? 'Csapat létrehozva' : 'Csatlakoztál a csapathoz', 'win'); })
        .catch((err) => { state.teamError = onlineErr(err); })
        .finally(() => { state.teamBusy = false; render(); });
      break;
    }
    case 'team-sync': teamSync(); break;
    case 'team-share': {
      const text = `Darts közös statisztika – csapatkód: ${team.pretty(team.code())}\nAz appban: Statisztika › Közös statisztika › Csatlakozás.`;
      (navigator.share ? navigator.share({ title: 'Darts csapatkód', text }) : navigator.clipboard.writeText(text).then(() => toast('Kód vágólapra másolva'))).catch(() => {});
      break;
    }
    case 'team-leave':
      if (confirm('Kilépsz a csapatból? A statisztika ezen a telefonon megmarad, de nem frissül tovább.')) { team.leave(); render(); }
      break;
    case 'merge-player': state.mergeFrom = el.dataset.id; render(); break;
    case 'merge-cancel': if (e.target === el || el.tagName === 'BUTTON') { state.mergeFrom = null; render(); } break;
    case 'merge-to': {
      const from = players().find((p) => p.id === state.mergeFrom);
      const to = players().find((p) => p.id === el.dataset.id);
      if (!from || !to || !confirm(`${from.name} és ${to.name} ugyanaz az ember? ${from.name} meccsei ${to.name} nevén maradnak.`)) break;
      team.merge(from.id, to.id);
      settings.selected = [...new Set(settings.selected.map((x) => (x === from.id ? to.id : x)))];
      if (settings.onlineMe === from.id) settings.onlineMe = to.id;
      saveSettings();
      state.mergeFrom = null;
      toast(`Összevonva: ${to.name}`, 'win');
      render();
      break;
    }
    case 'online': state.screen = 'online'; render(); break;
    case 'online-me': settings.onlineMe = el.dataset.id; saveSettings(); render(); break;
    case 'online-host': onlineHost(); break;
    case 'online-join': onlineJoin(document.getElementById('joinCode')?.value || ''); break;
    case 'online-share': shareOnline(); break;
    case 'handoff': handoffGame(); break;
    case 'handoff-share': shareHandoff(); break;
    case 'take': takeGame(document.getElementById('takeCode')?.value || ''); break;
    case 'online-cancel': leaveOnline(true); state.screen = 'online'; render(); break;
    case 'stats-tab': state.statsTab = el.dataset.v; render(); break;
    case 'pron-player': {
      // Csak a hang mondja másképp; a képernyőn a név nem változik.
      const all = players();
      const p = all.find((x) => x.id === el.dataset.id);
      if (!p) break;
      const input = prompt(`Hogyan mondja a hang? Pl. „Pan-ni”. Üresen: ahogy a név le van írva.`, p.pron || '');
      if (input === null) break;
      const pron = input.trim().replace(/\s+/g, ' ').slice(0, 30);
      if (pron) p.pron = pron; else delete p.pron;
      store.setPlayers(all);
      toast(pron ? `Kiejtés: ${pron}` : 'Kiejtés: a név szerint');
      say(`${p.name} jön!`, 0, [p]);
      break;
    }
    case 'rename-player': {
      // A statisztika a játékos azonosítójához tartozik, nem a nevéhez, ezért átnevezéskor megmarad.
      const id = el.dataset.id;
      const all = players();
      const p = all.find((x) => x.id === id);
      if (!p) break;
      const input = prompt('Új név:', p.name);
      if (input === null) break;
      const name = input.trim().replace(/\s+/g, ' ').slice(0, 20);
      if (!name || name === p.name) break;
      if (all.some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) {
        alert(`Már van ${name} nevű játékos.`);
        break;
      }
      p.name = name;
      store.setPlayers(all);
      // A félbehagyott meccsben is az új név szóljon
      if (state.game) {
        state.game.config.players.forEach((gp) => { if (gp.id === id) gp.name = name; });
        persistGame();
      }
      toast(`Átnevezve: ${name}`);
      render();
      break;
    }
    case 'del-player': {
      const id = el.dataset.id;
      if (!confirm(`Törlöd ${playerName(id)} játékost? A statisztikája is eltűnik a listából${team.code() ? " – a csapatban mindenkinél" : ""}.`)) return;
      store.setPlayers(players().filter((p) => p.id !== id));
      settings.selected = settings.selected.filter((x) => x !== id);
      saveSettings(); render(); break;
    }
    case 'export': {
      const blob = new Blob([JSON.stringify(store.exportAll(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `darts-mentes-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      break;
    }
    default: break;
  }
});

// Gépelés közben a korábban beírt (mentett) nevek felajánlása
const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
$app.addEventListener('input', (e) => {
  if (e.target.id !== 'newName') return;
  const box = document.getElementById('suggest');
  if (!box) return;
  const q = norm(e.target.value.trim());
  if (!q) { box.innerHTML = ''; return; }
  const hits = players()
    .filter((p) => !settings.selected.includes(p.id) && norm(p.name).includes(q))
    .sort((a, b) => norm(a.name).indexOf(q) - norm(b.name).indexOf(q))
    .slice(0, 6);
  box.innerHTML = hits.map((p) => `<button class="chip" data-action="pick" data-id="${p.id}">${icon('plus')}${esc(p.name)}</button>`).join('');
});

$app.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-action="add-player"]');
  if (!form) return;
  e.preventDefault();
  const input = form.querySelector('input');
  const name = input.value.trim().replace(/\s+/g, ' ');
  if (!name) return;
  const all = players();
  let p = all.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!p) { p = { id: uid(), name }; all.push(p); store.setPlayers(all); }
  if (!settings.selected.includes(p.id)) settings.selected.push(p.id);
  saveSettings();
  render();
});

$app.addEventListener('change', async (e) => {
  const input = e.target.closest('[data-action="import"]');
  if (!input || !input.files?.[0]) return;
  try {
    const data = JSON.parse(await input.files[0].text());
    const r = store.importAll(data);
    toast(`Betöltve: ${r.added} új meccs`, 'win');
  } catch (err) {
    alert(`Nem sikerült betölteni: ${err.message}`);
  }
  render();
});

// ---------- Online játék (két telefon, két helyszín) ----------
// A meccs a Firebase-ben: games/KÓD = { host, guest, play: { gameId, config, throws }, left }.
// Mindenki a saját dobását írja be; a teljes dobáslistát küldjük, a másik telefon visszajátssza.

function myOnlinePlayer() { return players().find((p) => p.id === settings.onlineMe) || null; }
const onlineErr = (err) => (/fetch|network|load failed/i.test(err?.message || '') ? 'Nincs internetkapcsolat, vagy nem érhető el a szerver.' : err?.message || 'Ismeretlen hiba.');
const toArr = (x) => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.keys(x).sort((a, b) => a - b).map((k) => x[k]) : []);
const playerOf = (p) => ({ id: p.id, name: p.name, ...(p.pron ? { pron: p.pron } : {}) });

// Ki dobta az utolsó (X-nél: az utolsó csoport) nyilat
function lastThrowOwner(g) {
  let k = g.throws.length;
  if (!k) return null;
  while (k > 1 && g.throws[k - 1].rest && g.throws[k - 2].rest) k--;
  return replay(g.config, g.throws.slice(0, k - 1)).match.leg.current;
}

function renderOnline() {
  const o = state.online || {};
  const me = myOnlinePlayer();
  const humans = players();
  const back = `<button class="icon-btn" data-action="home" aria-label="Vissza">${icon('back')}</button>`;
  const err = o.error ? `<p class="hint online-err">${esc(o.error)}</p>` : '';
  let body = '';
  if (o.code && o.role === 'host' && !state.game?.online) {
    body = `
      <section class="glass online-wait">
        <p class="label">Meccskód</p>
        <div class="code">${esc(o.code)}</div>
        <p class="hint">Küldd el a kódot vagy a linket a másik játékosnak. Amint csatlakozik, indul a meccs, te kezdesz.</p>
        <button class="btn grad big" data-action="online-share">${icon('share')}Link küldése</button>
        <p class="hint">${o.status === 'offline' ? 'Kapcsolódás…' : 'Várakozás a másik játékosra…'}</p>
        <button class="btn" data-action="online-cancel">Mégse</button>
      </section>`;
  } else if (o.code && o.role === 'guest' && !state.game?.online) {
    body = `<section class="glass online-wait"><p class="label">Meccskód</p><div class="code">${esc(o.code)}</div><p class="hint">Csatlakozva, várjuk, hogy induljon a meccs…</p><button class="btn" data-action="online-cancel">Mégse</button></section>`;
  } else {
    const modeInfo = [MODE_LABELS[settings.mode],
      isX01(settings.mode) ? (settings.doubleOut ? 'dupla kiszálló' : 'sima kiszálló') : '',
      settings.mode === 'cricket' && settings.cutthroat ? 'cut-throat' : '',
      settings.mode === 'cricket' && settings.cricketRandom ? 'véletlen számok' : '',
      settings.legsPerSet > 1 || settings.setsToWin > 1 ? `${settings.legsPerSet} leg / ${settings.setsToWin} szett` : ''].filter(Boolean).join(' · ');
    body = `
      <section class="glass">
        <p class="label">Ki vagy te?</p>
        <div class="chips">${humans.length ? humans.map((p) => `<button class="chip ${p.id === settings.onlineMe ? 'on' : ''}" data-action="online-me" data-id="${p.id}">${esc(p.name)}</button>`).join('') : '<span class="muted small">Előbb a főmenüben add hozzá magadat játékosként.</span>'}</div>
      </section>
      <section class="glass kek">
        <p class="label">Új online meccs</p>
        <p class="hint" style="margin-top:0">${esc(modeInfo)} <span class="muted">(a főmenüben állítható)</span></p>
        <button class="btn grad big" data-action="online-host" ${me && !o.busy ? '' : 'disabled'}>Meccs indítása</button>
      </section>
      <section class="glass">
        <p class="label">Meccs átvétele másik telefonról</p>
        <p class="hint" style="margin-top:0">A másik telefonon a félbehagyott meccsnél: „Másik telefonra”. Az ott kapott kóddal itt folytathatod.</p>
        <div class="add-row">
          <input id="takeCode" type="text" placeholder="Átvételi kód" maxlength="8" autocomplete="off" autocapitalize="characters" value="${esc(state.takeCode || '')}">
          <button class="btn" data-action="take" ${o.busy ? 'disabled' : ''}>Átvétel</button>
        </div>
      </section>
      <section class="glass">
        <p class="label">Csatlakozás kóddal</p>
        <div class="add-row">
          <input id="joinCode" type="text" placeholder="pl. K7Q4M" maxlength="8" autocomplete="off" autocapitalize="characters" value="${esc(state.joinCode || '')}">
          <button class="btn" data-action="online-join" ${me && !o.busy ? '' : 'disabled'}>Csatlakozás</button>
        </div>
      </section>`;
  }
  $app.innerHTML = `
    ${brandHeader('panniponi · darts', 'Online játék', back)}
    <div class="page">${err}${body}</div>`;
}

function setOnlineError(msg) { state.online = { error: msg }; render(); }

async function onlineHost() {
  const me = myOnlinePlayer();
  if (!me) return;
  if (state.game && !state.game.online && !replay(state.game.config, state.game.throws).match.finished
    && !confirm('Van egy befejezetlen meccs. Elveted, és online meccset indítasz?')) return;
  state.online = { busy: true }; render();
  try {
    const myId = await online.myUid();
    let code = online.newCode();
    for (let i = 0; i < 5 && await online.get(`games/${code}`); i++) code = online.newCode();
    await online.put(`games/${code}`, { created: Date.now(), host: { uid: myId, ...playerOf(me) } });
    if (state.game && !state.game.online) { state.game = null; store.setCurrent(null); }
    state.online = { code, role: 'host', uid: myId };
    connectOnline();
  } catch (err) { setOnlineError(onlineErr(err)); return; }
  render();
}

async function onlineJoin(raw) {
  const code = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
  state.joinCode = code;
  const me = myOnlinePlayer();
  if (!me) { setOnlineError('Előbb válaszd ki, ki vagy.'); return; }
  if (code.length < 4) { setOnlineError('Írd be a meccskódot.'); return; }
  state.online = { busy: true }; render();
  try {
    const myId = await online.myUid();
    const node = await online.get(`games/${code}`);
    if (!node || !node.host) { setOnlineError('Nincs ilyen meccs. Ellenőrizd a kódot.'); return; }
    if (node.left) { setOnlineError('Ez a meccs már lezárult. Kérj új kódot.'); return; }
    if (node.host.uid === myId) { state.online = { code, role: 'host', uid: myId }; connectOnline(); render(); return; }
    if (node.guest && node.guest.uid !== myId) { setOnlineError('Ebben a meccsben már ketten vannak.'); return; }
    if (state.game && !state.game.online && !replay(state.game.config, state.game.throws).match.finished
      && !confirm('Van egy befejezetlen meccs. Elveted, és csatlakozol?')) { state.online = null; render(); return; }
    await online.patch(`games/${code}`, { guest: { uid: myId, ...playerOf(me) } });
    if (state.game && !state.game.online) { state.game = null; store.setCurrent(null); }
    state.online = { code, role: 'guest', uid: myId };
    state.joinCode = '';
    connectOnline();
  } catch (err) { setOnlineError(onlineErr(err)); return; }
  render();
}

function connectOnline() {
  const o = state.online;
  o.unwatch?.();
  o.unwatch = online.watch(`games/${o.code}`, (data) => onRemote(o, data), (st) => {
    if (state.online !== o || o.status === st) return;
    const was = o.status;
    o.status = st;
    if (st === 'offline' && was === 'online') toast('Nincs kapcsolat – próbálom újra', 'bust');
    if (st === 'online' && was === 'offline') toast('Újra online');
    if (st === 'online' && o.dirty) pushPlay();
    render();
  });
}

// Újratöltés után: a mentett online meccshez visszacsatlakozunk
function reconnectOnline() {
  const g = state.game;
  state.online = { code: g.online.code, role: g.online.role, uid: g.online.uid };
  connectOnline();
}

function onRemote(o, data) {
  if (state.online !== o) return;
  if (!data) return;
  o.data = data;
  // A meccs indítója: ha megjött a másik játékos, indul a meccs
  if (o.role === 'host' && data.guest && !data.play && !o.started) { o.started = true; hostStart(o, data); return; }
  if (data.left && data.left !== o.uid && !o.leftShown) {
    o.leftShown = true;
    const n = (o.role === 'host' ? data.guest : data.host)?.name || 'A másik játékos';
    toast(`${n} kilépett`, 'bust');
    say(`${n} kilépett.`);
    render();
  }
  const play = data.play;
  if (!play?.config) { render(); return; }
  const throws = toArr(play.throws);
  const g = state.game;
  if (!g || !g.online || g.id !== play.gameId) {
    // Első meccs vagy visszavágó
    const config = { ...play.config, players: toArr(play.config.players) };
    const meIdx = config.players.findIndex((p) => p.uid === o.uid);
    if (meIdx < 0) return;
    state.game = { id: play.gameId, config, throws, startedAt: new Date().toISOString(), online: { code: o.code, me: meIdx, role: o.role, uid: o.uid } };
    state.screen = 'game'; state.overlayClosed = false; state.mult = 1;
    persistGame(); keepAwake(); render();
    if (!throws.length) say(settings.sayNames ? `${config.players[0].name} kezd!` : 'Indulhat a játék!', 0, config.players);
    return;
  }
  // A saját feltöltésünk visszhangja: a helyi állapot ennél mindig frissebb vagy ugyanaz
  if (play.by === o.uid) return;
  const remote = JSON.stringify(throws);
  const local = JSON.stringify(g.throws);
  if (remote === local) return;
  const wasFinished = replay(g.config, g.throws).match.finished;
  const grew = throws.length > g.throws.length && JSON.stringify(throws.slice(0, g.throws.length)) === local;
  g.throws = throws;
  persistGame();
  const { match, lastEvents } = replay(g.config, throws);
  if (match.finished || wasFinished) syncHistory(match);
  if (grew) {
    if (match.finished) state.overlayClosed = false;
    if (!lastEvents.length) audio.click();
    announce(lastEvents, match);
  } else if ('speechSynthesis' in window) speechSynthesis.cancel();
  render();
}

function hostStart(o, data) {
  const ps = [data.host, data.guest].map((p) => ({ ...playerOf(p), uid: p.uid }));
  const config = buildConfig(ps);
  state.game = { id: uid(), config, throws: [], startedAt: new Date().toISOString(), online: { code: o.code, me: 0, role: 'host', uid: o.uid } };
  state.screen = 'game'; state.overlayClosed = false; state.mult = 1;
  persistGame(); keepAwake(); render();
  say(settings.sayNames ? `${config.players[0].name} kezd!` : 'Indulhat a játék!', 0, config.players);
  pushPlay();
}

function onlineRematch() {
  const g = state.game;
  const ps = g.config.players.slice();
  ps.push(ps.shift()); // a kezdés egyet forog
  const config = buildConfig(ps);
  // A visszavágó ugyanazokkal a szabályokkal megy, mint az előző meccs
  for (const k of ['mode', 'doubleOut', 'legsPerSet', 'setsToWin', 'clockBull', 'cutthroat', 'dtMult', 'fbBull']) if (g.config[k] !== undefined) config[k] = g.config[k]; else delete config[k];
  if (config.mode === 'cricket' && !g.config.cricketNums) delete config.cricketNums;
  if (config.mode === 'cricket' && g.config.cricketNums && !config.cricketNums) config.cricketNums = [...randomCricketNums((a) => a.slice().sort(() => Math.random() - 0.5)), 25];
  state.game = { id: uid(), config, throws: [], startedAt: new Date().toISOString(), online: { ...g.online, me: config.players.findIndex((p) => p.uid === g.online.uid) } };
  state.overlayClosed = false; state.mult = 1;
  persistGame(); render();
  say(settings.sayNames ? `${config.players[0].name} kezd!` : 'Indulhat a játék!', 0, config.players);
  pushPlay();
}

// A helyi állapot feltöltése. Sorban megy, hiba esetén újrapróbálja; mindig a legfrissebb állapotot küldi.
function pushPlay() {
  const o = state.online;
  const g = state.game;
  if (!o || !g?.online || g.online.code !== o.code) return;
  const body = { gameId: g.id, config: g.config, throws: g.throws.slice(), by: o.uid || g.online.uid };
  o.dirty = true;
  o.latest = body;
  if (o.pushing) return;
  o.pushing = true;
  (async () => {
    for (let i = 0; state.online === o && o.dirty; ) {
      const b = o.latest;
      try {
        await online.put(`games/${o.code}/play`, b);
        if (o.latest === b) o.dirty = false;
        i = 0;
      } catch {
        if (o.status !== 'offline') { o.status = 'offline'; toast('Nincs kapcsolat – próbálom újra', 'bust'); render(); }
        await new Promise((r) => setTimeout(r, Math.min(2000 * ++i, 10000)));
      }
    }
    o.pushing = false;
  })();
}

function leaveOnline(notify) {
  const o = state.online;
  if (o) {
    o.unwatch?.();
    if (notify && o.code && o.uid) online.patch(`games/${o.code}`, { left: o.uid }).catch(() => {});
  }
  state.online = null;
  if (state.game?.online) { state.game = null; store.setCurrent(null); }
  state.screen = 'setup';
  render();
}

async function shareOnline() {
  const o = state.online;
  if (!o?.code) return;
  const link = `${location.origin}${location.pathname}?join=${o.code}`;
  const text = `Darts online meccs – kód: ${o.code}`;
  try {
    if (navigator.share) { await navigator.share({ title: 'Darts', text, url: link }); return; }
  } catch { /* bezárta a megosztást */ }
  try { await navigator.clipboard.writeText(`${text}\n${link}`); toast('Link vágólapra másolva'); } catch { prompt('Másold ki a linket:', link); }
}

// ---------- Meccs átvitele másik telefonra ----------
// A félbehagyott (helyi) meccs a Firebase-be kerül egy rövid kóddal: games/KÓD/handoff = { id, config, throws, startedAt }.
// A másik telefon letölti és ott folytatódik; a játékosok, akik ott még nincsenek, felkerülnek a listára.

async function handoffGame() {
  const g = state.game;
  if (!g || g.online) return;
  try {
    let code = online.newCode();
    for (let i = 0; i < 5 && await online.get(`games/${code}`); i++) code = online.newCode();
    await online.put(`games/${code}`, { created: Date.now(), handoff: { id: g.id, config: g.config, throws: g.throws, startedAt: g.startedAt } });
    state.handoff = { code, id: g.id };
    render();
    // Figyeljük, mikor veszik át (csak kiírjuk; a meccs itt is megmarad)
    const stop = online.watch(`games/${code}/taken`, (v) => { if (v && state.handoff?.code === code) { state.handoff.taken = true; toast('A meccset átvették a másik telefonon', 'win'); render(); stop(); } });
  } catch (err) { toast(onlineErr(err), 'bust'); }
}

async function shareHandoff() {
  const h = state.handoff;
  if (!h) return;
  const link = `${location.origin}${location.pathname}?take=${h.code}`;
  const text = `Darts meccs folytatása – kód: ${h.code}`;
  try { if (navigator.share) { await navigator.share({ title: 'Darts', text, url: link }); return; } } catch { /* bezárta */ }
  try { await navigator.clipboard.writeText(`${text}\n${link}`); toast('Link vágólapra másolva'); } catch { prompt('Másold ki a linket:', link); }
}

async function takeGame(raw) {
  const code = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
  state.takeCode = code;
  if (code.length < 4) { setOnlineError('Írd be az átvételi kódot.'); return; }
  try {
    const node = await online.get(`games/${code}`);
    const h = node?.handoff;
    if (!h?.config) { setOnlineError('Nincs ilyen átvételi kód. Ellenőrizd, hogy jól írtad-e be.'); return; }
    const config = { ...h.config, players: toArr(h.config.players) };
    const throws = toArr(h.throws);
    if (state.game && !replay(state.game.config, state.game.throws).match.finished
      && !confirm('Van egy befejezetlen meccs ezen a telefonon. Elveted, és átveszed a másikat?')) return;
    if (state.online) leaveOnline(false);
    // A játékosok, akik ezen a telefonon még nincsenek, felkerülnek (azonos azonosítóval, hogy a statisztika egyben maradjon)
    const all = players();
    let added = false;
    for (const p of config.players) if (!p.bot && !all.some((x) => x.id === p.id)) { all.push({ id: p.id, name: p.name, ...(p.pron ? { pron: p.pron } : {}) }); added = true; }
    if (added) store.setPlayers(all);
    state.game = { id: h.id, config, throws, startedAt: h.startedAt || new Date().toISOString() };
    state.takeCode = '';
    state.online = null;
    persistGame();
    online.put(`games/${code}/taken`, Date.now()).catch(() => {});
    state.screen = 'game'; state.overlayClosed = false; state.mult = 1;
    keepAwake();
    render();
    const m = replay(config, throws).match;
    toast('Meccs átvéve', 'win');
    say(settings.sayNames && !m.finished ? `Folytatjuk! ${config.players[m.leg.current].name} jön.` : 'Folytatjuk!', 0, config.players);
  } catch (err) { setOnlineError(onlineErr(err)); }
}

// Meghívó link: ?join=KÓD (online meccs), ?take=KÓD (meccs átvétele)
{
  const q = new URLSearchParams(location.search);
  if (q.get('join')) {
    state.joinCode = q.get('join').toUpperCase().replace(/[^A-Z0-9]/g, '');
    state.screen = 'online';
    history.replaceState(null, '', location.pathname);
  } else if (q.get('take')) {
    state.takeCode = q.get('take').toUpperCase().replace(/[^A-Z0-9]/g, '');
    state.screen = 'online';
    history.replaceState(null, '', location.pathname);
  }
}
if (state.game?.online) reconnectOnline();
teamSync();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') teamSync(); });
window.addEventListener('online', () => teamSync());

if (state.game && replay(state.game.config, state.game.throws).match.finished) {
  state.game = null;
  store.setCurrent(null);
}
render();
