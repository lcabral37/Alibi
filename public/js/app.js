import { OBJECTS, colName, isBlocked, clueParts, evalClue, murderRule, victimIndex } from './logic.js';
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
];
const SETTING_ICON = {
  manor: '🏰', train: '🚂', museum: '🏛️', lighthouse: '🌊', lodge: '🏔️', theatre: '🎭',
  vineyard: '🍷', station: '🧊', circus: '🎪', casino: '🎰', airship: '🎈', academy: '🎓',
  hotel: '🛎️', liner: '🚢', abbey: '⛪', studio: '🎬',
};

let PUZZLES = [];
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
const caseLabel = (puz) => (puz.tutorial ? 'Tutorial' : `Case ${puz.id}`);

// ── routing ──────────────────────────────────────────────────────────
function route() {
  stopTimer();
  closeModal();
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
        <div class="board-wrap" style="--n:${N}"><div class="board" id="board" style="--n:${N}"></div></div>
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
          ${rulesHtml()}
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
      const cls = ['cell'];
      if (obj) cls.push('o-' + obj);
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
      if (obj && obj !== 'rug') inner += `<span class="obj" aria-hidden="true">${OBJECTS[obj].icon}</span>`;
      if (obj) inner += `<span class="obj-tip" aria-hidden="true"><b>${OBJECTS[obj].label}</b> · ${OBJECTS[obj].blocks ? 'nobody can stand here' : 'someone can stand here'}</span>`;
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
      const label = `${puz.rooms[room]}, ${colName(c)}${r + 1}${obj ? ', ' + OBJECTS[obj].label : ''}${p !== undefined ? ', ' + puz.people[p].name : ''}`;
      html += `<button class="${cls.join(' ')}" data-i="${i}" style="--room:var(--room-${room % 8});box-shadow:${walls.join(',') || 'none'}" aria-label="${esc(label)}">${inner}</button>`;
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
    const parts = clueParts(c).map((x) => {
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
    if (isBlocked(puz, i)) return toast(`Nobody can stand on a ${OBJECTS[puz.objects[i]].label.toLowerCase()}.`);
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
  const next = nextCase(puz);
  const opened = PUZZLES.filter((p) => isUnlocked(p) && !wasOpen.has(p));
  const unlockText = opened.map((p) => {
    const first = levelCases(p.size)[0] === p && levelCases(puz.size)[0] !== p && p.size !== puz.size;
    return `<p class="unlock">🔓 ${first ? `${levelLabel(p.size)} level open: ` : ''}${caseLabel(p)} unlocked</p>`;
  }).join('');
  const nextBtn = next ? `<a class="btn primary" href="#/case/${next.id}">${caseLabel(next)} →</a>` : '';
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
      ${PUZZLES.every(isSolved) ? '<p class="unlock">🏆 You’ve closed every case!</p>' : ''}
      <div class="modal-actions">
        <a class="btn" href="#/">All cases</a>
        ${nextBtn}
      </div>
    </div>`);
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

function rulesHtml() {
  return `<ol class="rule-list">
    <li>Every <b>row</b> and every <b>column</b> holds exactly one person.</li>
    <li>Nobody stands on a <b>table</b>, <b>plant</b> or <b>bookshelf</b>. Chairs, beds and rugs are fine.</li>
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
    ${rulesHtml()}
    <h3>Controls</h3>
    <ul class="terms">
      <li>Tap a <b>person</b>, then a <b>square</b> to place them.</li>
      <li>Tap a placed person to pick them up; tap their square again to send them back.</li>
      <li>Tap an empty square to mark it with <b>×</b>.</li>
      <li>Tap a statement to cross it off; tap a <span class="room-ref static">room name</span> to highlight that room.</li>
    </ul>
    <h3>Floor plan</h3>
    <div class="legend">
      <span><i class="lg o-chair">🪑</i>Chair</span><span><i class="lg o-bed">🛏️</i>Bed</span><span><i class="lg o-rug"></i>Rug</span>
      <span><i class="lg o-table"></i>Table</span><span><i class="lg o-plant">🪴</i>Plant</span><span><i class="lg o-shelf">📚</i>Bookshelf</span>
    </div>
    <h3>Cases</h3>
    <p>Start with the tutorial. Each case unlocks when you solve the one before it.</p>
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
fetch('puzzles.json')
  .then((r) => r.json())
  .then((data) => {
    PUZZLES = data;
    migrate();
    window.addEventListener('hashchange', route);
    route();
  })
  .catch(() => {
    app.innerHTML = '<p class="loading">Couldn’t load the case files. Check your connection and reload.</p>';
  });
