import { OBJECTS, objectInfo, colName, isBlocked, clueParts, evalClue, murderRule, victimIndex } from './logic.js';
import { THEMES, SETTING_ICON, roomColor, hashStr } from './themes.js';
import { build } from './builder.js';
import { art } from './art.js';
import { avatar } from './avatars.js';

const KEY = 'alibi:v2';
const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

const LEVELS = [
  [4, 'Rookie'],
  [5, 'Detective'],
  [6, 'Inspector'],
  [7, 'Chief Inspector'],
  [8, 'Master Sleuth'],
  [9, 'Superintendent'],
  [10, 'Commissioner'],
];

let PUZZLES = [];
// daily.html is the second entry point: a new case every day.
const DAILY = document.body.dataset.mode === 'daily';
let G = null; // current game
let installPrompt = null;

// ── storage ──────────────────────────────────────────────────────────
const fresh = () => ({ ver: 3, cases: {}, settings: {} });
let store = (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { return fresh(); }
})();
store.settings ||= {};
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode */ }
}
// Progress used to be keyed by case number; numbers shift when cases are
// added, so it is now keyed by a slug of the title. Move old entries over once.
function migrate() {
  if (store.ver >= 3) return;
  const old = store.cases, cases = {};
  for (const p of PUZZLES) {
    const k = p.tutorial ? 0 : p.legacyId;
    if (k != null && old[k]) cases[p.key] = old[k];
  }
  store.cases = cases;
  store.ver = 3;
  save();
}
function progressFor(puz) {
  let p = store.cases[puz.key];
  if (!p || !Array.isArray(p.at) || p.at.length !== puz.size) {
    p = store.cases[puz.key] = {
      at: new Array(puz.size).fill(-1), marks: [], done: [], locked: [],
      solved: false, time: 0, hints: 0, step: 0,
    };
  }
  return p;
}
const isSolved = (puz) => !!store.cases[puz.key]?.solved;
// Unlocking: the tutorial comes first. Inside a difficulty level, cases open
// one after another. A level's first case opens once half of the level
// before it is solved.
const levelLabel = (n) => LEVELS.find(([m]) => m === n)?.[1] || `${n}×${n}`;
const levelCases = (n) => PUZZLES.filter((p) => !p.tutorial && p.size === n);
function prevLevel(n) {
  const sizes = [...new Set(PUZZLES.filter((p) => !p.tutorial).map((p) => p.size))].sort((a, b) => a - b);
  return sizes[sizes.indexOf(n) - 1];
}
// How many more cases of the previous level must be solved to open level n.
function levelShortfall(n) {
  const prev = prevLevel(n);
  if (prev == null) return 0;
  const list = levelCases(prev);
  return Math.max(0, Math.ceil(list.length / 2) - list.filter(isSolved).length);
}
function lockReason(puz) {
  if (puz.tutorial) return null;
  const tut = PUZZLES.find((p) => p.tutorial);
  if (tut && !isSolved(tut)) return 'Finish the tutorial first.';
  const short = levelShortfall(puz.size);
  if (short) return `Solve ${short} more ${levelLabel(prevLevel(puz.size))} case${short > 1 ? 's' : ''} to open ${levelLabel(puz.size)}.`;
  const list = levelCases(puz.size);
  const before = list.slice(0, list.indexOf(puz)).find((p) => !isSolved(p));
  return before ? `Solve ${caseLabel(before)} first.` : null;
}
const isUnlocked = (puz) => !lockReason(puz);
const nextCase = (after) => {
  const open = PUZZLES.filter((p) => isUnlocked(p) && !isSolved(p));
  return (after && open.find((p) => p.size === after.size)) || open[0];
};

// ── helpers ──────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
let toastTimer;
function toast(msg, ms = 2800) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}
const token = (puz, p, extra = '') =>
  `<span class="token ${puz.people[p].victim ? 'victim' : ''} ${extra}" style="--pc:var(--p${p})" title="${esc(puz.people[p].name)}">${avatar(puz.people[p])}</span>`;
const caseLabel = (puz) => (puz.tutorial ? 'Tutorial' : puz.daily ? `Daily · ${fmtDay(puz.daily.date)}` : `Case ${puz.id}`);

// ── routing ──────────────────────────────────────────────────────────
function route() {
  stopTimer();
  closeModal();
  if (DAILY) return routeDaily();
  const m = location.hash.match(/^#\/case\/(\d+)/);
  const puz = m && PUZZLES.find((p) => p.id === +m[1]);
  if (puz && !isUnlocked(puz)) {
    toast(`That case is still locked. ${lockReason(puz)}`, 4000);
    history.replaceState(null, '', '#/');
    renderHome();
  } else if (puz) openCase(puz);
  else renderHome();
  window.scrollTo(0, 0);
}

// ── home ─────────────────────────────────────────────────────────────
function dailyTeaser() {
  const n = todayIndex();
  if (n < 0) return '';
  const d = dayInfo(n);
  const done = daySolved(n);
  return `<a class="daily-teaser" href="daily.html${done ? '' : `#/day/${d.iso}`}">
    <span class="daily-cal" aria-hidden="true"><small>${fmtDay(d.date, { month: 'short' })}</small>${d.date.getDate()}</span>
    <span><span class="eyebrow">Daily case</span><b>${esc(d.base.title)}</b><span class="muted"> · ${d.size}×${d.size}${done ? ' · ✓ solved' : ''}</span></span>
    <span class="daily-go">${done ? 'All days' : 'Play'} →</span>
  </a>`;
}

function renderHome() {
  G = null;
  const real = PUZZLES.filter((p) => !p.tutorial);
  const solved = real.filter(isSolved).length;
  const next = nextCase();
  const card = (p) => {
    const pr = store.cases[p.key];
    const open = isUnlocked(p);
    const started = open && pr && !pr.solved && (pr.at.some((x) => x >= 0) || pr.marks.length);
    const status = pr?.solved ? `✓ Solved · ${fmt(pr.time)}`
      : !open ? 'Locked'
      : started ? 'In progress'
      : p === next ? 'Up next' : `${p.size}×${p.size}`;
    const cls = ['case-card', pr?.solved && 'solved', started && 'started', !open && 'locked', p === next && 'next'].filter(Boolean).join(' ');
    const inner = `
      <span class="case-num">${p.tutorial ? '★' : String(p.id).padStart(2, '0')}</span>
      <span class="case-title">${esc(p.title.replace(/^Tutorial: /, ''))}</span>
      <span class="case-status">${status}</span>
      <span class="case-icon" aria-hidden="true">${open ? SETTING_ICON[p.setting] || '🔎' : '🔒'}</span>`;
    return open
      ? `<a class="${cls}" href="#/case/${p.id}">${inner}</a>`
      : `<div class="${cls}" aria-disabled="true">${inner}</div>`;
  };
  const tut = PUZZLES.filter((p) => p.tutorial);
  app.innerHTML = `
    <header class="top">
      <div class="brand">
        <img src="icons/icon.svg" alt="" class="logo" width="44" height="44">
        <div><h1>Alibi</h1><p class="tagline">Logic mysteries</p></div>
      </div>
      <div class="top-actions">
        <button class="btn ghost" data-act="install" id="installBtn" ${installPrompt ? '' : 'hidden'}>Install</button>
        <button class="btn ghost" data-act="help">How to play</button>
      </div>
    </header>
    <main class="home">
      <section class="progress-card">
        <div>
          <div class="eyebrow">Case files</div>
          <div class="progress-num"><strong>${solved}</strong> of ${real.length} solved</div>
        </div>
        <div class="bar"><span style="width:${(100 * solved) / Math.max(1, real.length)}%"></span></div>
        ${next ? `<a class="btn primary" href="#/case/${next.id}">${next.tutorial ? 'Start tutorial' : `Continue: ${caseLabel(next)}`} →</a>` : '<span class="all-done">🏆 Every case closed!</span>'}
      </section>
      ${dailyTeaser()}
      ${tut.length ? `<section class="group"><h2>Start here</h2><div class="cards">${tut.map(card).join('')}</div></section>` : ''}
      ${LEVELS.map(([n, label]) => {
        const list = real.filter((p) => p.size === n);
        if (!list.length) return '';
        const done = list.filter(isSolved).length;
        const short = levelShortfall(n);
        return `<section class="group ${short ? 'level-locked' : ''}">
          <h2>${label} <span class="muted">${n}×${n} · ${done}/${list.length}</span></h2>
          ${short ? `<p class="level-gate">🔒 Solve ${short} more ${levelLabel(prevLevel(n))} case${short > 1 ? 's' : ''} to open this level.</p>` : ''}
          <div class="cards">${list.map(card).join('')}</div>
        </section>`;
      }).join('')}
      <footer class="foot">
        <p class="muted">Cases in a level unlock one at a time. A new level opens when half of the level before it is solved. Progress is saved on this device.</p>
        <button class="btn ghost danger" data-act="reset-all">Reset all progress</button>
      </footer>
    </main>`;
}

// ── daily cases ──────────────────────────────────────────────────────
// Day 0 is 1 December 2026; a day opens at local midnight and board size
// follows the day of the week. public/daily.json (kept by tools/generate.mjs)
// says which case's story each date uses; newly added cases are scheduled on
// the coming dates there. A date it doesn't cover gets a random case of the
// right size, picked from the date so every player gets the same one. Either
// way the day builds a new floor plan, cast and statements from a seed that
// includes the date.
const DAILY_START = new Date(2026, 11, 1);
let WEEKDAY_SIZE = [8, 4, 5, 5, 6, 6, 7]; // Sunday … Saturday (daily.json can override)
let SCHEDULE = {}; // date -> case key
const DAY_MS = 864e5;
const pad2 = (n) => String(n).padStart(2, '0');
const dayDate = (n) => new Date(DAILY_START.getFullYear(), DAILY_START.getMonth(), DAILY_START.getDate() + n);
const isoDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fmtDay = (d, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => d.toLocaleDateString(undefined, opts);
function todayIndex() {
  const t = new Date();
  return Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - DAILY_START) / DAY_MS);
}
function dayIndexOf(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d) - DAILY_START) / DAY_MS);
}
// What day n holds, without building the case.
function dayInfo(n) {
  const date = dayDate(n), iso = isoDate(date);
  // a scheduled day takes its size from its case; a random pick from the weekday
  let base = PUZZLES.find((p) => p.key === SCHEDULE[iso]);
  const random = !base;
  const size = random ? WEEKDAY_SIZE[date.getDay()] : base.size;
  if (random) {
    const pool = PUZZLES.filter((p) => !p.tutorial && p.size === size);
    base = pool[hashStr('random day ' + iso) % pool.length];
  }
  return { n, date, iso, size, base, random, key: `daily:${iso}` };
}
// Scheduled days come pre-built in days.json (loaded on first use); other days
// are built in a worker so the page doesn't freeze on a big board.
const dayCache = new Map();
let boardsReq = null;
const loadBoards = () => (boardsReq ||= fetch('days.json').then((r) => r.json()).catch(() => ({})));
function buildInWorker(spec, seed) {
  return new Promise((resolve, reject) => {
    let w;
    try { w = new Worker('js/build-worker.js', { type: 'module' }); } catch { return resolve(build(spec, 0, seed)); }
    w.onmessage = (e) => { w.terminate(); e.data.error ? reject(new Error(e.data.error)) : resolve(e.data.puz); };
    w.onerror = () => { w.terminate(); resolve(build(spec, 0, seed)); }; // no module workers: build here
    w.postMessage({ spec, seed });
  });
}
async function dailyPuzzle(n) {
  if (!dayCache.has(n)) {
    const d = dayInfo(n), b = d.base;
    const seed = `daily ${d.iso} ${b.key}`;
    const ready = (await loadBoards())[d.iso];
    let puz;
    if (ready?.seed === seed) puz = ready;
    else {
      const spec = { title: b.title, intro: b.intro, setting: b.setting, size: b.size, rooms: b.rooms.length, victim: b.people.find((p) => p.victim).name };
      puz = await buildInWorker(spec, seed);
    }
    dayCache.set(n, { ...puz, id: d.iso, key: d.key, daily: d });
  }
  return dayCache.get(n);
}
const daySolved = (n) => !!store.cases[dayInfo(n).key]?.solved;
// Days solved in a row, ending today (or yesterday while today is still open).
function streak() {
  let n = todayIndex();
  if (!daySolved(n)) n--;
  let k = 0;
  while (n >= 0 && daySolved(n)) { k++; n--; }
  return k;
}

function routeDaily() {
  const m = location.hash.match(/^#\/day\/(\d{4}-\d\d-\d\d)/);
  const n = m ? dayIndexOf(m[1]) : null;
  if (n === null) renderDaily();
  else if (n < 0 || n > todayIndex()) {
    toast(n < 0 ? 'The daily cases start on ' + fmtDay(DAILY_START) + '.' : `That case opens on ${fmtDay(dayDate(n), { weekday: 'long', day: 'numeric', month: 'long' })}.`, 3500);
    history.replaceState(null, '', '#/');
    renderDaily();
  } else {
    const big = dayInfo(n).size >= 9;
    app.innerHTML = `<p class="loading">Preparing the case file…${big ? '<br><span class="muted">Big floor plans can take a few seconds.</span>' : ''}</p>`;
    dailyPuzzle(n)
      .then((puz) => { if (location.hash === m[0]) openCase(puz); })
      .catch(() => { app.innerHTML = '<p class="loading">Couldn’t prepare this case. <a href="#/">Back to the days</a></p>'; });
  }
  window.scrollTo(0, 0);
}

function renderDaily() {
  G = null;
  const today = todayIndex();
  const t = dayInfo(Math.max(0, today));
  const started = today >= 0;
  const card = (n) => {
    const d = dayInfo(n);
    const pr = store.cases[d.key];
    const open = n <= today;
    const busy = open && pr && !pr.solved && (pr.at.some((x) => x >= 0) || pr.marks.length);
    const status = pr?.solved ? `✓ Solved · ${fmt(pr.time)}`
      : busy ? 'In progress' : `${d.size}×${d.size}${d.random ? ' · 🎲 Random pick' : ''}`;
    const cls = ['case-card', 'day-card', pr?.solved && 'solved', busy && 'started', !open && 'locked', n === today && 'next'].filter(Boolean).join(' ');
    const inner = `
      <span class="case-num day-num"><small>${fmtDay(d.date, { weekday: 'short' })}</small>${d.date.getDate()}</span>
      <span class="case-title">${esc(d.base.title)}</span>
      <span class="case-status">${fmtDay(d.date, { month: 'short', day: 'numeric' })} · ${status}</span>
      <span class="case-icon" aria-hidden="true">${open ? SETTING_ICON[d.base.setting] || '🔎' : '🔒'}</span>`;
    return open ? `<a class="${cls}" href="#/day/${d.iso}">${inner}</a>` : `<div class="${cls}" aria-disabled="true">${inner}</div>`;
  };
  const range = (a, b, step = 1) => { const out = []; for (let n = a; step > 0 ? n <= b : n >= b; n += step) out.push(n); return out; };
  const upcoming = range(Math.max(0, today + 1), today + 6);
  const earlier = range(today - 1, 0, -1);
  const solvedDays = range(0, today).filter(daySolved).length;
  const s = streak();
  const todayDone = started && daySolved(today);
  app.innerHTML = `
    <header class="top">
      <div class="brand">
        <img src="icons/icon.svg" alt="" class="logo" width="44" height="44">
        <div><h1>Alibi Daily</h1><p class="tagline">A new mystery every day</p></div>
      </div>
      <div class="top-actions">
        <a class="btn ghost" href="./">All cases</a>
        <button class="btn ghost" data-act="help">How to play</button>
      </div>
    </header>
    <main class="home">
      <section class="progress-card daily-card">
        <div>
          <div class="eyebrow">${started ? `Today · ${fmtDay(t.date, { weekday: 'long', day: 'numeric', month: 'long' })}` : `Starts ${fmtDay(DAILY_START, { weekday: 'long', day: 'numeric', month: 'long' })}`}</div>
          <div class="progress-num"><strong>${esc(t.base.title)}</strong> <span class="muted">${t.size}×${t.size}</span></div>
        </div>
        <div class="daily-stats">
          <span><strong>${s}</strong> day streak${s ? ' 🔥' : ''}</span>
          <span><strong>${solvedDays}</strong> of ${Math.max(0, today + 1)} days solved</span>
        </div>
        ${started ? `<a class="btn primary" href="#/day/${t.iso}">${todayDone ? 'See today’s case ✓' : 'Play today’s case →'}</a>` : ''}
      </section>
      ${started ? `<section class="group"><h2>Today</h2><div class="cards">${card(today)}</div></section>` : ''}
      <section class="group"><h2>Coming up <span class="muted">each opens at midnight</span></h2><div class="cards">${upcoming.map(card).join('')}</div></section>
      ${earlier.length ? `<section class="group"><h2>Earlier days <span class="muted">${earlier.filter(daySolved).length}/${earlier.length}</span></h2><div class="cards">${earlier.map(card).join('')}</div></section>` : ''}
      <footer class="foot">
        <p class="muted">Every day opens a new case at midnight, and past days stay open. Boards grow through the week, from 4×4 on Monday to 10×10 on Sunday.</p>
      </footer>
    </main>`;
}

// ── game ─────────────────────────────────────────────────────────────
function openCase(puz) {
  const prog = progressFor(puz);
  if (prog.solved) {
    prog.at = puz.solution.slice(); // always show the resolved case
    prog.marks = [];
  }
  G = { puz, prog, sel: null, undo: [], checked: false, roomHi: -1, flash: -1 };
  const N = puz.size;
  app.innerHTML = `
    <header class="top game-top">
      <a class="btn icon" href="#/" aria-label="All cases">←</a>
      <div class="titles">
        <div class="eyebrow">${caseLabel(puz)} · ${N}×${N}</div>
        <h1>${esc(puz.title.replace(/^Tutorial: /, ''))}</h1>
      </div>
      <div class="timer" id="timer" aria-label="Time">${fmt(prog.time)}</div>
    </header>
    <main class="game ${prog.solved ? 'is-solved' : ''} ${puz.tutorial ? 'is-tutorial' : ''}">
      <section class="play">
        <p class="intro">${esc(puz.intro)}</p>
        <div id="banner"></div>
        <div id="coach"></div>
        <div class="board-wrap ${themeClass(puz)}" style="--n:${N}"><div class="board" id="board" style="--n:${N}"></div></div>
        <div class="tray" id="tray" aria-label="People"></div>
        <div class="toolbar" id="toolbar">
          <button class="btn" data-act="undo">↶ Undo</button>
          <button class="btn" data-act="check">Check</button>
          <button class="btn" data-act="hint">Hint</button>
          <button class="btn" data-act="reset">Restart</button>
        </div>
        <button class="btn primary submit" id="submit" data-act="submit">Submit solution</button>
        <div class="options" id="options">
          <label class="switch"><input type="checkbox" id="autoX" ${store.settings.autoX ? 'checked' : ''}> Mark × on squares ruled out by row/column</label>
        </div>
      </section>
      <aside class="notes">
        <h2>Statements</h2>
        <ol class="clues" id="clues"></ol>
        <details class="rules" ${puz.tutorial ? 'open' : ''}>
          <summary>Rules</summary>
          ${rulesHtml(puz)}
        </details>
      </aside>
    </main>`;
  draw();
  if (!prog.solved) startTimer();
}

function draw() {
  drawBoard();
  drawTray();
  drawClues();
  drawBanner();
  drawCoach();
  document.getElementById('toolbar').hidden = G.prog.solved || !!G.puz.tutorial;
  document.getElementById('options').hidden = G.prog.solved;
  const sub = document.getElementById('submit');
  const left = G.prog.at.filter((x) => x < 0).length;
  sub.hidden = G.prog.solved || (!!G.puz.tutorial && !!tutorialStep()?.expect);
  sub.classList.toggle('ready', left === 0);
  sub.textContent = left ? `Submit solution · ${left} to place` : 'Submit solution';
}

function isLastStep() {
  return G.puz.tutorial && G.prog.step === G.puz.steps.length - 1;
}
function tutorialStep() {
  const { puz, prog } = G;
  return puz.tutorial && !prog.solved ? puz.steps[prog.step] : null;
}

// The furniture drawing for a square: isometric SVG (emoji as a fallback).
function objHtml(info) {
  const svg = art(info.skin);
  if (svg) return `<span class="obj art" aria-hidden="true">${svg}</span>`;
  return info.icon ? `<span class="obj" aria-hidden="true">${info.icon}</span>` : '';
}

function drawBoard() {
  const { puz, prog } = G;
  const N = puz.size, at = prog.at, step = tutorialStep();
  const who = new Map(at.map((c, p) => [c, p]).filter(([c]) => c >= 0));
  const rowCount = new Array(N).fill(0), colCount = new Array(N).fill(0);
  at.forEach((c) => { if (c >= 0) { rowCount[Math.floor(c / N)]++; colCount[c % N]++; } });
  const labelled = new Set();
  let html = '<div class="lab corner"></div>';
  for (let c = 0; c < N; c++) html += `<div class="lab">${colName(c)}</div>`;
  for (let r = 0; r < N; r++) {
    html += `<div class="lab">${r + 1}</div>`;
    for (let c = 0; c < N; c++) {
      const i = r * N + c, room = puz.grid[i], obj = puz.objects[i];
      const walls = [];
      if (r === 0 || puz.grid[i - N] !== room) walls.push('inset 0 var(--wall-w) 0 var(--wall)');
      if (r === N - 1 || puz.grid[i + N] !== room) walls.push('inset 0 calc(-1 * var(--wall-w)) 0 var(--wall)');
      if (c === 0 || puz.grid[i - 1] !== room) walls.push('inset var(--wall-w) 0 0 var(--wall)');
      if (c === N - 1 || puz.grid[i + 1] !== room) walls.push('inset calc(-1 * var(--wall-w)) 0 0 var(--wall)');
      const p = who.get(i);
      const info = obj && objectInfo(puz, obj);
      const cls = ['cell'];
      if (obj) cls.push('o-' + info.skin);
      if (isBlocked(puz, i)) cls.push('blocked');
      if (p !== undefined) cls.push('occ');
      if (p !== undefined && (rowCount[r] > 1 || colCount[c] > 1)) cls.push('conflict');
      if (!prog.solved && p === undefined && (rowCount[r] || colCount[c]) && !isBlocked(puz, i)) cls.push('lined');
      if (G.roomHi === room) cls.push('hl');
      if (prog.solved && room === puz.grid[puz.solution[victimIndex(puz)]]) cls.push('crime');
      if (G.flash === i) cls.push('flash');
      if (step?.expect && step.expect.cell === i && G.sel === step.expect.p) cls.push('target');
      let inner = '';
      if (!labelled.has(room)) {
        labelled.add(room);
        let run = 1;
        while (c + run < N && puz.grid[i + run] === room) run++;
        inner += `<span class="room-label" style="--run:${run}">${esc(puz.rooms[room])}</span>`;
      }
      if (obj) inner += objHtml(info);
      if (obj) inner += `<span class="obj-tip ${c === 0 ? 'at-left' : c === N - 1 ? 'at-right' : ''}" aria-hidden="true"><b>${info.label}</b> · ${info.blocks ? 'nobody can stand here' : 'someone can stand here'}</span>`;
      if (p !== undefined) {
        const extra = [
          G.sel === p && 'sel',
          prog.locked.includes(p) && !prog.solved && 'locked',
          prog.solved && p === puz.murderer && 'culprit',
        ].filter(Boolean).join(' ');
        inner += token(puz, p, extra);
      } else if (prog.marks.includes(i)) {
        inner += '<span class="mark" aria-hidden="true">×</span>';
      } else if (store.settings.autoX && !prog.solved && !isBlocked(puz, i) && (rowCount[r] || colCount[c])) {
        inner += '<span class="mark auto" aria-hidden="true">×</span>';
      }
      const label = `${puz.rooms[room]}, ${colName(c)}${r + 1}${obj ? ', ' + info.label : ''}${p !== undefined ? ', ' + puz.people[p].name : ''}`;
      html += `<button class="${cls.join(' ')}" data-i="${i}" style="--room:${roomColor(puz, room)};box-shadow:${walls.join(',') || 'none'}" aria-label="${esc(label)}">${inner}</button>`;
    }
  }
  document.getElementById('board').innerHTML = html;
}

function drawTray() {
  const { puz, prog } = G;
  const step = tutorialStep();
  document.getElementById('tray').innerHTML = puz.people.map((person, p) => {
    const placed = prog.at[p] >= 0;
    const target = step?.expect?.p === p && G.sel !== p && prog.at[p] !== step.expect.cell;
    const role = person.victim ? '<span class="vtag">victim</span>'
      : prog.solved && p === puz.murderer ? '<span class="vtag">murderer</span>' : '';
    return `<button class="chip ${placed && !prog.solved ? 'placed' : ''} ${G.sel === p ? 'sel' : ''} ${target ? 'target' : ''}" data-p="${p}" aria-pressed="${G.sel === p}" ${prog.solved ? 'disabled' : ''}>
      ${token(puz, p)}<span class="chip-name">${esc(person.name)}</span>${role}
    </button>`;
  }).join('');
}

function drawClues() {
  const { puz, prog } = G;
  document.getElementById('clues').innerHTML = puz.clues.map((c, i) => {
    const bad = G.checked && evalClue(c, puz, prog.at) === false;
    const parts = clueParts(c, puz).map((x) => {
      if (typeof x === 'string') return esc(x);
      if ('p' in x) return `<b class="who" style="--pc:var(--p${x.p})"><span class="mini ${puz.people[x.p].victim ? 'victim' : ''}">${avatar(puz.people[x.p])}</span>${esc(puz.people[x.p].name)}</b>`;
      return `<span class="room-ref" data-room="${x.room}" style="--room:var(--room-${x.room % 8})">${esc(puz.rooms[x.room])}</span>`;
    }).join('');
    return `<li class="${prog.done.includes(i) && !prog.solved ? 'done' : ''} ${bad ? 'bad' : ''}" data-clue="${i}">${parts}</li>`;
  }).join('');
}

function drawBanner() {
  const { puz, prog } = G;
  const el = document.getElementById('banner');
  if (!prog.solved) { el.innerHTML = ''; return; }
  const m = puz.murderer, v = victimIndex(puz);
  el.innerHTML = `<div class="banner">
    ${token(puz, m, 'culprit')}
    <div><div class="eyebrow">Case closed · ${fmt(prog.time)}${prog.hints ? ` · ${prog.hints} hint${prog.hints > 1 ? 's' : ''}` : ''}</div>
    <b>${esc(puz.people[m].name)}</b> was alone with ${esc(puz.people[v].name)} in the ${esc(puz.rooms[puz.grid[puz.solution[v]]])}.</div>
  </div>`;
}

function drawCoach() {
  const el = document.getElementById('coach');
  const step = tutorialStep();
  if (!step) { el.innerHTML = ''; return; }
  const { puz, prog } = G;
  el.innerHTML = `<div class="coach">
    <div class="eyebrow">Step ${prog.step + 1} of ${puz.steps.length}</div>
    <p>${esc(step.text)}</p>
    ${step.expect || isLastStep() ? '' : '<button class="btn primary" data-act="next">Next →</button>'}
  </div>`;
}

function snapshot() {
  G.undo.push(JSON.stringify({ at: G.prog.at, marks: G.prog.marks }));
  if (G.undo.length > 200) G.undo.shift();
}
function changed() {
  G.checked = false;
  save();
  draw();
}

function onCell(i) {
  const { puz, prog } = G;
  if (prog.solved) return toast('This case is closed.');
  const occupant = prog.at.indexOf(i);
  const q = occupant >= 0 ? occupant : null;
  const step = tutorialStep();
  if (G.sel !== null) {
    const p = G.sel;
    if (step) {
      if (!step.expect) return toast(isLastStep() ? 'Tap Submit solution below the board.' : 'Read the note above the board, then tap Next.');
      if (p !== step.expect.p || i !== step.expect.cell) {
        return toast(p !== step.expect.p
          ? `Not yet. This step is about ${puz.people[step.expect.p].name}.`
          : 'Not quite. Read the note above the board again.');
      }
    }
    if (q === p) { // put back in the tray
      snapshot();
      prog.at[p] = -1;
      G.sel = null;
      return changed();
    }
    if (isBlocked(puz, i)) return toast(`Nobody can stand on ${objectInfo(puz, puz.objects[i]).near}.`);
    if (q !== null && prog.locked.includes(q)) return toast(`${puz.people[q].name} is confirmed here.`);
    snapshot();
    if (q !== null) prog.at[q] = -1;
    prog.at[p] = i;
    prog.marks = prog.marks.filter((m) => m !== i);
    G.sel = null;
    if (step) prog.step++;
    changed();
    afterMove();
    return;
  }
  if (q !== null) {
    if (step) return;
    if (prog.locked.includes(q)) return toast(`${puz.people[q].name} is confirmed here.`);
    G.sel = q;
    return draw();
  }
  if (isBlocked(puz, i)) return;
  if (step?.expect) return toast(`Tap ${puz.people[step.expect.p].name} below the board first.`);
  snapshot();
  const k = prog.marks.indexOf(i);
  if (k >= 0) prog.marks.splice(k, 1); else prog.marks.push(i);
  changed();
}

function onChip(p) {
  const { puz, prog } = G;
  if (prog.solved) return;
  if (prog.locked.includes(p)) return toast(`${puz.people[p].name} is confirmed in place.`);
  const step = tutorialStep();
  if (step && !step.expect) return toast(isLastStep() ? 'Tap Submit solution below the board.' : 'Read the note above the board, then tap Next.');
  if (step && step.expect.p !== p) return toast(`This step is about ${puz.people[step.expect.p].name}.`);
  G.sel = G.sel === p ? null : p;
  draw();
}

function afterMove() {
  if (G.prog.at.some((x) => x < 0) || G.puz.tutorial) return;
  toast('Everyone is placed. Tap Submit when you’re sure.');
}

function submit() {
  const { puz, prog } = G;
  if (prog.solved) return;
  const left = prog.at.filter((x) => x < 0).length;
  if (left) return toast(`Place everyone first: ${left} ${left > 1 ? 'people are' : 'person is'} still off the board.`);
  if (prog.at.every((x, p) => x === puz.solution[p])) return win();
  prog.wrong = (prog.wrong || 0) + 1;
  save();
  const right = prog.at.filter((x, p) => x === puz.solution[p]).length;
  const N = puz.size;
  showModal(`
    <div class="win fail">
      <div class="stamp">Not quite</div>
      <h2>That’s not what happened.</h2>
      <p>${right} of ${N} people are in the right place. Something in your reconstruction doesn’t match the evidence.</p>
      <p class="muted">Use <b>Check</b> to see which statements or rules your board breaks, or <b>Hint</b> to confirm one person.</p>
      <div class="modal-actions">
        <button class="btn" data-act="check-close">Check my board</button>
        <button class="btn primary" data-act="close">Keep investigating</button>
      </div>
    </div>`);
}

function ruleProblems() {
  const { puz, prog } = G;
  const N = puz.size, out = [];
  const rows = new Set(), cols = new Set();
  let dup = false;
  prog.at.forEach((c) => {
    if (c < 0) return;
    if (rows.has(Math.floor(c / N)) || cols.has(c % N)) dup = true;
    rows.add(Math.floor(c / N));
    cols.add(c % N);
  });
  if (dup) out.push('two people share a row or column');
  if (murderRule(puz, prog.at) === false) {
    out.push(prog.at.every((x) => x >= 0)
      ? 'the victim must share their room with exactly one other person'
      : 'too many people are in the victim’s room');
  }
  return out;
}

function check(auto = false) {
  const { puz, prog } = G;
  G.checked = true;
  drawClues();
  const bad = puz.clues.filter((c) => evalClue(c, puz, prog.at) === false).length;
  const issues = [];
  if (bad) issues.push(`${bad} statement${bad > 1 ? 's' : ''} contradicted`);
  issues.push(...ruleProblems());
  if (issues.length) toast(`${auto ? 'Something doesn’t add up: ' : ''}${issues.join('; ')}.`, 4000);
  else if (!auto) toast('No contradictions so far.');
  if (bad) document.querySelector('.clues li.bad')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function hint() {
  const { puz, prog } = G;
  if (prog.solved) return;
  const sol = puz.solution;
  let cands = prog.at.map((x, p) => p).filter((p) => prog.at[p] >= 0 && prog.at[p] !== sol[p]);
  if (!cands.length) cands = prog.at.map((x, p) => p).filter((p) => prog.at[p] !== sol[p]);
  if (!cands.length) return;
  const p = cands[Math.floor(Math.random() * cands.length)];
  snapshot();
  const q = prog.at.indexOf(sol[p]);
  if (q >= 0) prog.at[q] = -1;
  prog.at[p] = sol[p];
  prog.marks = prog.marks.filter((m) => m !== sol[p]);
  prog.locked.push(p);
  prog.hints++;
  G.sel = null;
  G.flash = sol[p];
  changed();
  G.flash = -1;
  toast(`Hint: ${puz.people[p].name} was here.`);
  afterMove();
}

function win() {
  const { puz, prog } = G;
  const wasOpen = new Set(PUZZLES.filter(isUnlocked));
  prog.solved = true;
  G.sel = null;
  save();
  stopTimer();
  openCase(puz); // re-render as a closed case
  const m = puz.murderer, v = victimIndex(puz);
  const room = puz.rooms[puz.grid[puz.solution[v]]];
  const next = puz.daily ? null : nextCase(puz);
  const opened = puz.daily ? [] : PUZZLES.filter((p) => isUnlocked(p) && !wasOpen.has(p));
  const unlockText = puz.daily ? dailyWinText() : opened.map((p) => {
    const first = levelCases(p.size)[0] === p && levelCases(puz.size)[0] !== p && p.size !== puz.size;
    return `<p class="unlock">🔓 ${first ? `${levelLabel(p.size)} level open: ` : ''}${caseLabel(p)} unlocked</p>`;
  }).join('');
  const nextDay = puz.daily ? openDays().find((n) => !daySolved(n)) : undefined;
  const nextBtn = next ? `<a class="btn primary" href="#/case/${next.id}">${caseLabel(next)} →</a>`
    : nextDay !== undefined ? `<a class="btn primary" href="#/day/${dayInfo(nextDay).iso}">${fmtDay(dayDate(nextDay))} →</a>` : '';
  showModal(`
    <div class="win">
      <div class="stamp">${puz.tutorial ? 'Training complete' : 'Case closed'}</div>
      <div class="culprit-row">${token(puz, m, 'big culprit')}<span class="vs">with</span>${token(puz, v, 'big')}</div>
      <h2>${esc(puz.people[m].name)} did it.</h2>
      <p>${esc(puz.people[m].name)} was the only person in the ${esc(room)} with ${esc(puz.people[v].name)}.</p>
      ${puz.tutorial
        ? '<p>That is the whole game. Real cases have bigger floor plans, more people and trickier statements. Tap a square to mark it with × when you rule it out, and use <b>Check</b> if you get stuck.</p>'
        : `<p class="muted">Solved in ${fmt(prog.time)}${prog.hints ? ` · ${prog.hints} hint${prog.hints > 1 ? 's' : ''}` : ' · no hints'}</p>`}
      ${unlockText}
      ${!puz.daily && PUZZLES.every(isSolved) ? '<p class="unlock">🏆 You’ve closed every case!</p>' : ''}
      <div class="modal-actions">
        <a class="btn" href="#/">${puz.daily ? 'All days' : 'All cases'}</a>
        ${nextBtn}
      </div>
    </div>`);
}

// Open days, newest first.
const openDays = () => Array.from({ length: Math.max(0, todayIndex() + 1) }, (_, i) => todayIndex() - i);
function dailyWinText() {
  const s = streak();
  const left = openDays().filter((n) => !daySolved(n)).length;
  return (s > 1 ? `<p class="unlock">🔥 ${s}-day streak</p>` : '')
    + `<p class="muted">${left ? `${left} earlier day${left > 1 ? 's are' : ' is'} still unsolved. ` : ''}Tomorrow’s case opens at midnight.</p>`;
}

function restart() {
  if (!confirm('Restart this case? Your placements, marks and time are cleared.')) return;
  delete store.cases[G.puz.key];
  save();
  openCase(G.puz);
}

function resetAll() {
  if (!confirm('Reset all progress? Every solved case, time and hint is wiped, and the cases lock again. This can’t be undone.')) return;
  store = { ...fresh(), settings: store.settings }; // keep display preferences
  save();
  renderHome();
  toast('All progress reset.');
}

function undo() {
  if (G.prog.solved) return;
  const s = G.undo.pop();
  if (!s) return toast('Nothing to undo.');
  Object.assign(G.prog, JSON.parse(s));
  G.sel = null;
  changed();
}

// ── timer ────────────────────────────────────────────────────────────
let timerId = null;
function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    if (!G || G.prog.solved || document.visibilityState !== 'visible') return;
    G.prog.time++;
    const el = document.getElementById('timer');
    if (el) el.textContent = fmt(G.prog.time);
    if (G.prog.time % 5 === 0) save();
  }, 1000);
}
function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
}

// ── modals ───────────────────────────────────────────────────────────
function showModal(html) {
  closeModal();
  const el = document.createElement('div');
  el.className = 'modal';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><button class="btn icon close" data-act="close" aria-label="Close">✕</button>${html}</div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el) closeModal(); });
}
function closeModal() {
  document.querySelector('.modal')?.remove();
}

const themeClass = (puz) => {
  const t = THEMES[puz.setting] || {};
  return `floor-${t.floor || 'wood'} around-${t.around || 'none'}`;
};
// Object names as this case shows them (or the defaults outside a case).
function objNames(puz) {
  const at = (o) => (puz ? objectInfo(puz, o) : { ...OBJECTS[o], skin: o });
  return { block: ['table', 'plant', 'shelf'].map(at), free: ['chair', 'bed', 'rug'].map(at) };
}
const plural = (label) => (/s$/.test(label) ? label : /ch$|sh$/.test(label) ? label + 'es' : label + 's');
function rulesHtml(puz) {
  const { block, free } = objNames(puz);
  const lc = (o) => o.label.toLowerCase();
  return `<ol class="rule-list">
    <li>Every <b>row</b> and every <b>column</b> holds exactly one person.</li>
    <li>Nobody stands on a <b>${lc(block[0])}</b>, <b>${lc(block[1])}</b> or <b>${lc(block[2])}</b>. ${free.map((o, i) => (i ? plural(lc(o)) : plural(o.label))).join(', ').replace(/, ([^,]*)$/, ' and $1')} are fine.</li>
    <li>The <b>murderer</b> is the only person who was in the same room as the victim.</li>
  </ol>
  <ul class="terms">
    <li><b>Next to</b> means sharing a side with the object.</li>
    <li><b>Diagonally next to</b> means the squares touch at a corner.</li>
    <li><b>Above</b> / <b>left of</b> means any row higher / any column further left.</li>
    <li><b>Outer wall</b> means a square on the edge of the floor plan.</li>
  </ul>`;
}

function showHelp() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
  showModal(`
    <h2>How to play</h2>
    <p>Someone has been murdered. Use the witness statements to work out where everyone was standing. Once you know that, you know who did it.</p>
    ${rulesHtml(G?.puz)}
    <h3>Controls</h3>
    <ul class="terms">
      <li>Tap a <b>person</b>, then a <b>square</b> to place them.</li>
      <li>Tap a placed person to pick them up; tap their square again to send them back.</li>
      <li>Tap an empty square to mark it with <b>×</b>.</li>
      <li>Tap a statement to cross it off; tap a <span class="room-ref static">room name</span> to highlight that room.</li>
    </ul>
    <h3>Floor plan</h3>
    <div class="legend">
      ${(({ block, free }) => [...free, ...block].map((o) => `<span><i class="lg o-${o.skin}">${objHtml(o)}</i>${o.label}</span>`).join(''))(objNames(G?.puz))}
    </div>
    <h3>Cases</h3>
    <p>Start with the tutorial. Inside a level, each case unlocks when you solve the one before it. A new level opens once half of the level before it is solved. The <b>Daily case</b> page has a new case every day.</p>
    ${ios ? '<p class="tip">📲 To install: tap <b>Share</b>, then <b>Add to Home Screen</b>.</p>' : ''}
    <div class="modal-actions"><button class="btn primary" data-act="close">Got it</button></div>`);
}

// ── events ───────────────────────────────────────────────────────────
document.addEventListener('click', async (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act) {
    if (act === 'close') return closeModal();
    if (act === 'help') return showHelp();
    if (act === 'reset-all') return resetAll();
    if (act === 'install' && installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      document.getElementById('installBtn')?.setAttribute('hidden', '');
      return;
    }
    if (!G) return;
    if (act === 'undo') return undo();
    if (act === 'check') return check();
    if (act === 'submit') return submit();
    if (act === 'check-close') { closeModal(); return check(); }
    if (act === 'hint') return hint();
    if (act === 'reset') return restart();
    if (act === 'next') { G.prog.step++; save(); return draw(); }
    return;
  }
  if (!G) return;
  const ref = e.target.closest('.room-ref[data-room]');
  if (ref) {
    const r = +ref.dataset.room;
    G.roomHi = G.roomHi === r ? -1 : r;
    drawBoard();
    return;
  }
  const cell = e.target.closest('.cell[data-i]');
  if (cell) return onCell(+cell.dataset.i);
  const chip = e.target.closest('.chip[data-p]');
  if (chip) return onChip(+chip.dataset.p);
  const clue = e.target.closest('[data-clue]');
  if (clue && !G.prog.solved) {
    const i = +clue.dataset.clue, d = G.prog.done, k = d.indexOf(i);
    if (k >= 0) d.splice(k, 1); else d.push(i);
    save();
    drawClues();
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'autoX') {
    store.settings.autoX = e.target.checked;
    save();
    if (G) drawBoard();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (document.querySelector('.modal')) return closeModal();
    if (G && G.sel !== null) { G.sel = null; draw(); }
  }
  if (G && (e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  document.getElementById('installBtn')?.removeAttribute('hidden');
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ── boot ─────────────────────────────────────────────────────────────
Promise.all([
  fetch('puzzles.json').then((r) => r.json()),
  // without the schedule every day is a random pick, so it's not fatal
  fetch('daily.json').then((r) => r.json()).catch(() => ({})),
])
  .then(([data, daily]) => {
    PUZZLES = data;
    SCHEDULE = daily.days || {};
    if (daily.weekdaySize?.length === 7) WEEKDAY_SIZE = daily.weekdaySize;
    migrate();
    window.addEventListener('hashchange', route);
    route();
  })
  .catch(() => {
    app.innerHTML = '<p class="loading">Couldn’t load the case files. Check your connection and reload.</p>';
  });
