// Builds public/puzzles.json from tools/cases.mjs.
//
//   node tools/generate.mjs
//
// For each case: partition an N×N grid into rooms, place N people so each row
// and column holds one person and the victim shares a room with exactly one
// suspect, scatter furniture, then collect every true clue and remove clues
// (most "obvious" first) while the puzzle keeps exactly one solution.
// Output is deterministic: each case uses its index as the random seed.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CASES, MORE_CASES, EXTRA_CASES, TUTORIAL, SETTINGS, NAMES } from './cases.mjs';
import { deduce } from './deduce.mjs';
import { OBJECTS, neighbors, solve, clueText, unaryHolds, evalClue, murderRule } from '../public/js/logic.js';

const BLOCKING = ['table', 'plant', 'shelf'];
const SITTING = ['chair', 'chair', 'rug', 'bed'];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
function shuffle(r, a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function partition(N, k, r) {
  for (;;) {
    const g = new Array(N * N).fill(-1);
    const size = new Array(k).fill(1);
    shuffle(r, [...g.keys()]).slice(0, k).forEach((cell, i) => (g[cell] = i));
    for (let left = N * N - k; left > 0; left--) {
      const cand = [];
      for (let i = 0; i < N * N; i++)
        if (g[i] === -1) for (const j of neighbors(N, i)) if (g[j] !== -1) cand.push([i, g[j]]);
      const w = cand.map(([, room]) => 1 / size[room] ** 1.6);
      let t = r() * w.reduce((s, x) => s + x, 0), idx = 0;
      while (idx < cand.length - 1 && t > w[idx]) t -= w[idx++];
      const [cell, room] = cand[idx];
      g[cell] = room;
      size[room]++;
    }
    if (size.every((s) => s >= 2)) return g;
  }
}

function candidateClues(puz, sol, r) {
  const N = puz.size, R = puz.grid, out = [];
  const k = puz.rooms.length;
  for (let p = 0; p < N; p++) {
    const cell = sol[p];
    out.push({ t: 'room', p, r: R[cell] });
    for (const room of shuffle(r, [...Array(k).keys()]).filter((x) => x !== R[cell]).slice(0, 2))
      out.push({ t: 'notroom', p, r: room });
    if (puz.objects[cell]) out.push({ t: 'on', p, o: puz.objects[cell] });
    for (const o of BLOCKING) if (unaryHolds({ t: 'near', o }, puz, cell)) out.push({ t: 'near', p, o });
    out.push({ t: 'row', p, n: Math.floor(cell / N) });
    out.push({ t: 'col', p, n: cell % N });
    if (unaryHolds({ t: 'edge' }, puz, cell)) out.push({ t: 'edge', p });
    if (evalClue({ t: 'alone', p }, puz, sol)) out.push({ t: 'alone', p });
  }
  for (let a = 0; a < N; a++)
    for (let b = a + 1; b < N; b++) {
      const [x, y] = r() < 0.5 ? [a, b] : [b, a];
      for (const t of ['same', 'diff', 'diag']) if (evalClue({ t, a: x, b: y }, puz, sol)) out.push({ t, a: x, b: y });
      if (r() < 0.5) {
        const left = sol[x] % N < sol[y] % N ? [x, y] : [y, x];
        out.push({ t: 'left', a: left[0], b: left[1] });
      }
      if (r() < 0.5) {
        const up = sol[x] < sol[y] ? [x, y] : [y, x];
        out.push({ t: 'above', a: up[0], b: up[1] });
      }
    }
  for (let room = 0; room < k; room++) {
    const n = sol.filter((c) => R[c] === room).length;
    if (n === 0) out.push({ t: 'empty', r: room });
    else if (n >= 2) out.push({ t: 'count', r: room, n });
  }
  // No statement may give the murderer away. The victim's room holds exactly
  // one other person, so "X and the victim were in the same room", "the
  // murderer was in <the crime scene>" or a head-count of the crime scene
  // would name the killer outright.
  const v = puz.people.findIndex((x) => x.victim);
  const scene = R[sol[v]];
  const killer = sol.findIndex((c, p) => p !== v && R[c] === scene);
  return out.filter((c) => !(
    (c.t === 'same' && (c.a === v || c.b === v)) ||
    (c.t === 'room' && c.p === killer && c.r === scene) ||
    (c.t === 'count' && c.r === scene)
  ));
}

// Higher = more "obvious" = removed first, so it only survives when needed.
const DULLNESS = { row: 9, col: 9, room: 6, notroom: 5, left: 4, above: 4, diff: 3, edge: 3 };

// Remove clues while the case stays solvable by deduction at `level`.
function minimise(puz, pool, r, level) {
  const ok = (cl) => deduce(puz, cl, level).ok;
  if (!ok(pool)) return null;
  const order = pool
    .map((c) => ({ c, s: (DULLNESS[c.t] ?? 2) + r() * 3 }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
  const keep = new Set(pool);
  for (const c of order) {
    keep.delete(c);
    if (!ok([...keep])) keep.add(c);
  }
  const final = [...keep];
  if (solve(puz, final).count !== 1) throw new Error('deduction disagrees with solver');
  return final;
}

function pickNames(r, count, avoid) {
  const used = new Set([avoid[0]]);
  const out = [];
  for (const n of shuffle(r, NAMES)) {
    if (used.has(n[0])) continue;
    used.add(n[0]);
    out.push(n);
    if (out.length === count) return out;
  }
  throw new Error('not enough names');
}

const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

function build(spec, index) {
  const r = rng(hash(spec.title));
  const N = spec.size, k = spec.rooms;
  const victimInitial = spec.victim.split(' ').pop()[0];
  for (let attempt = 0; attempt < 400; attempt++) {
    const grid = partition(N, k, r);
    const perm = shuffle(r, [...Array(N).keys()]);
    const sol = shuffle(r, perm.map((c, row) => row * N + c)); // person -> cell
    const people = [
      { name: spec.victim, initial: victimInitial, victim: true },
      ...pickNames(r, N - 1, [victimInitial]).map((name) => ({ name, initial: name[0] })),
    ];
    const puz = { size: N, grid, objects: new Array(N * N).fill(null), people };
    if (murderRule(puz, sol) !== true) continue;

    const occupied = new Set(sol);
    for (let i = 0; i < N * N; i++) {
      if (!occupied.has(i) && r() < 0.34) puz.objects[i] = pick(r, BLOCKING);
      else if (r() < (occupied.has(i) ? 0.5 : 0.18)) puz.objects[i] = pick(r, SITTING);
    }
    // every room needs at least one free cell
    if ([...Array(k).keys()].some((room) => grid.every((g, i) => g !== room || OBJECTS[puz.objects[i]]?.blocks))) continue;

    puz.rooms = shuffle(r, SETTINGS[spec.setting]).slice(0, k);
    const level = N >= 7 ? 2 : 1;
    const clues = minimise(puz, candidateClues(puz, sol, r), r, level);
    if (!clues) continue;
    if (clues.length > N + 3 || clues.length < N - 2) continue; // try another layout

    const murderer = people.findIndex((_, p) => !people[p].victim && grid[sol[p]] === grid[sol[0]]);
    return {
      id: index + 1,
      title: spec.title,
      intro: spec.intro,
      setting: spec.setting,
      size: N,
      rooms: puz.rooms,
      grid,
      objects: puz.objects,
      people,
      clues: shuffle(r, clues),
      solution: sol,
      murderer,
      level,
    };
  }
  throw new Error(`could not build case ${index + 1}: ${spec.title}`);
}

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
const all = [...CASES, ...MORE_CASES, ...EXTRA_CASES].sort((a, b) => a.size - b.size);
for (const [i, spec] of all.entries()) {
  const t0 = Date.now();
  const li = legacy.indexOf(spec);
  const p = { key: slug(spec.title), ...(li >= 0 ? { legacyId: li + 1 } : {}), ...build(spec, i) };
  out.push(p);
  console.log(`#${p.id} ${p.title} (${p.size}×${p.size}, ${p.clues.length} clues, ${Date.now() - t0} ms)`);
  if (process.argv.includes('-v')) for (const c of p.clues) console.log('   - ' + clueText(c, p));
}
const file = fileURLToPath(new URL('../public/puzzles.json', import.meta.url));
writeFileSync(file, JSON.stringify(out));
console.log(`wrote ${out.length} cases to public/puzzles.json`);
