// Builds public/puzzles.json from tools/cases.mjs.
//
//   node tools/generate.mjs        (-v also prints every case's statements)
//
// Also updates public/daily.json, the daily case schedule (see below).
//
// The generator itself is public/js/builder.js, shared with the app.

import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CASES, MORE_CASES, EXTRA_CASES, THEMED_CASES, BIG_CASES, TUTORIAL } from './cases.mjs';
import { build } from '../public/js/builder.js';
import { solve, clueText, evalClue, murderRule } from '../public/js/logic.js';

function tutorial() {
  const t = { id: 0, tutorial: true, ...TUTORIAL };
  if (solve(t, t.clues).count !== 1) throw new Error('tutorial is not unique');
  if (t.clues.some((c) => !evalClue(c, t, t.solution)) || murderRule(t, t.solution) !== true) throw new Error('tutorial solution is wrong');
  t.murderer = t.people.findIndex((p, i) => !p.victim && t.grid[t.solution[i]] === t.grid[t.solution[0]]);
  return t;
}

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Case numbers before EXTRA_CASES existed, so the app can carry old progress over.
const legacy = [...CASES, ...MORE_CASES].sort((a, b) => a.size - b.size);
const out = [{ key: 'tutorial', ...tutorial() }];
const all = [...CASES, ...MORE_CASES, ...EXTRA_CASES, ...THEMED_CASES, ...BIG_CASES].sort((a, b) => a.size - b.size);
for (const [i, spec] of all.entries()) {
  const t0 = Date.now();
  const li = legacy.indexOf(spec);
  const p = { key: slug(spec.title), ...(li >= 0 ? { legacyId: li + 1 } : {}), ...build(spec, i) };
  out.push(p);
  console.log(`#${p.id} ${p.title} (${p.size}×${p.size}, ${p.clues.length} clues, ${Date.now() - t0} ms)`);
  if (process.argv.includes('-v')) for (const c of p.clues) console.log('   - ' + clueText(c, p));
}
const keys = out.map((p) => p.key);
const dup = keys.find((k, i) => keys.indexOf(k) !== i);
if (dup) throw new Error(`two cases share the title/key "${dup}": progress is saved by key, so titles must be unique`);
const file = fileURLToPath(new URL('../public/puzzles.json', import.meta.url));
writeFileSync(file, JSON.stringify(out));
console.log(`wrote ${out.length} cases to public/puzzles.json`);

// ── daily schedule ──────────────────────────────────────────────────
// public/daily.json maps a date to the case whose story that day uses. Days up
// to tomorrow are kept as they are: someone may already have played them.
// Every case that has never had a day is then given the next free upcoming
// day of its board size, newest cases first, so cases added to the case files
// show up on the coming dates. Dates without a case get a random pick in the
// app. A scheduled day takes its board size from its case; WEEKDAY_SIZE says
// which weekday new cases (and random picks) of each size go on.
const DAILY_START = '2026-12-01';
const WEEKDAY_SIZE = [10, 4, 5, 6, 7, 8, 9]; // Sunday … Saturday: harder through the week
const dailyFile = fileURLToPath(new URL('../public/daily.json', import.meta.url));
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const now = new Date();
const horizon = iso(addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), 1));
const old = existsSync(dailyFile) ? JSON.parse(readFileSync(dailyFile, 'utf8')).days : {};
const days = {};
for (const [date, key] of Object.entries(old)) if (date <= horizon) days[date] = key;
const byKey = new Map(out.map((p) => [p.key, p]));
for (const [date, key] of Object.entries(days)) {
  const p = byKey.get(key);
  if (!p) throw new Error(`daily.json: ${date} uses "${key}", which is not a case any more`);
}
const featured = new Set(Object.values(days));
// newest first: later in the case lists = added later
const queue = all.map((spec) => byKey.get(slug(spec.title)))
  .filter((p) => !featured.has(p.key) && WEEKDAY_SIZE.includes(p.size));
const source = [...CASES, ...MORE_CASES, ...EXTRA_CASES, ...THEMED_CASES, ...BIG_CASES].map((spec) => slug(spec.title));
queue.sort((a, b) => source.indexOf(b.key) - source.indexOf(a.key));
const cursor = new Map(); // size -> last date tried
// new assignments start tomorrow (dates already kept are skipped below)
const tomorrow = addDays(parse(horizon), 0);
const first = iso(tomorrow) > DAILY_START ? tomorrow : parse(DAILY_START);
for (const p of queue) {
  let d = cursor.get(p.size) || first;
  while (WEEKDAY_SIZE[d.getDay()] !== p.size || days[iso(d)]) d = addDays(d, 1);
  days[iso(d)] = p.key;
  cursor.set(p.size, addDays(d, 1));
}
const sorted = Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(dailyFile, JSON.stringify({ start: DAILY_START, weekdaySize: WEEKDAY_SIZE, days: sorted }, null, 1) + '\n');
const lastDay = Object.keys(sorted).at(-1);
console.log(`daily.json: ${Object.keys(sorted).length} days scheduled, up to ${lastDay}; after that, random picks`);

// ── daily boards ────────────────────────────────────────────────────
// Every scheduled day's board is built here into public/days.json, so phones
// don't have to build a 10×10 case (which can take many seconds). The build is
// deterministic, so a day already in the file is reused when its case hasn't
// changed. Random-pick days past the schedule are built in the browser.
const daysFile = fileURLToPath(new URL('../public/days.json', import.meta.url));
const oldBoards = existsSync(daysFile) ? JSON.parse(readFileSync(daysFile, 'utf8')) : {};
const boards = {};
let built = 0;
for (const [date, key] of Object.entries(sorted)) {
  const seed = `daily ${date} ${key}`;
  if (oldBoards[date]?.seed === seed && oldBoards[date].title === byKey.get(key).title) { boards[date] = oldBoards[date]; continue; }
  const b = byKey.get(key);
  const spec = { title: b.title, intro: b.intro, setting: b.setting, size: b.size, rooms: b.rooms.length, victim: b.people.find((x) => x.victim).name };
  const t0 = Date.now();
  boards[date] = { seed, ...build(spec, 0, seed) };
  built++;
  if (b.size >= 9) console.log(`  day ${date}: ${b.title} (${b.size}×${b.size}) built in ${Date.now() - t0} ms`);
}
writeFileSync(daysFile, JSON.stringify(boards));
console.log(`days.json: ${Object.keys(boards).length} daily boards (${built} newly built)`);
