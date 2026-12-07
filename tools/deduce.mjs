// A "human-style" solver: candidate elimination with the kind of reasoning a
// player does on paper. Used by the generator to make sure every case can be
// solved by deduction instead of guessing.
//
// level 1: direct eliminations (clues, rows/columns, rooms, pairs)
// level 2: + one-step "what if": put X on a cell, eliminate, and if that
//          leads to a contradiction, X can't be there.

import { UNARY, isBlocked, unaryHolds, evalClue, victimIndex } from '../public/js/logic.js';

const PAIR = new Set(['same', 'diff', 'left', 'above', 'diag']);

export function deduce(puz, clues, level = 1) {
  const N = puz.size, R = puz.grid;
  const D = [];
  for (let p = 0; p < N; p++) {
    const s = new Set();
    for (let i = 0; i < N * N; i++) {
      if (isBlocked(puz, i)) continue;
      if (clues.some((c) => c.t === 'empty' && R[i] === c.r)) continue;
      if (clues.every((c) => !(UNARY.has(c.t) && c.p === p) || unaryHolds(c, puz, i))) s.add(i);
    }
    D.push(s);
  }
  if (!propagate(puz, clues, D)) return { ok: false, contradiction: true };
  if (level >= 2) {
    let changed = true;
    while (changed && !solved(D)) {
      changed = false;
      for (let p = 0; p < N; p++) {
        for (const x of [...D[p]]) {
          if (D[p].size === 1) break;
          const T = D.map((s) => new Set(s));
          T[p] = new Set([x]);
          if (!propagate(puz, clues, T)) {
            D[p].delete(x);
            changed = true;
            if (!propagate(puz, clues, D)) return { ok: false, contradiction: true };
          }
        }
      }
    }
  }
  return { ok: solved(D), domains: D };
}

const solved = (D) => D.every((s) => s.size === 1);

// Returns false on contradiction. Mutates D.
function propagate(puz, clues, D) {
  const N = puz.size, R = puz.grid;
  const rowOf = (x) => Math.floor(x / N), colOf = (x) => x % N;
  const v = victimIndex(puz);
  const roomsOf = (p) => new Set([...D[p]].map((x) => R[x]));
  const fixedRoom = (p) => { const s = roomsOf(p); return s.size === 1 ? [...s][0] : -1; };
  const restrict = (p, pred) => {
    let ch = false;
    for (const x of [...D[p]]) if (!pred(x)) { D[p].delete(x); ch = true; }
    return ch;
  };

  for (let guard = 0; guard < 500; guard++) {
    let ch = false;
    if (D.some((s) => s.size === 0)) return false;

    // rows / columns: a person locked to one row/col claims it
    for (let p = 0; p < N; p++) {
      for (const f of [rowOf, colOf]) {
        const lines = new Set([...D[p]].map(f));
        if (lines.size === 1) {
          const line = [...lines][0];
          for (let q = 0; q < N; q++) if (q !== p && restrict(q, (x) => f(x) !== line)) ch = true;
        }
      }
    }
    // a row/col only one person can reach belongs to that person
    for (const f of [rowOf, colOf]) {
      for (let line = 0; line < N; line++) {
        const who = [];
        for (let p = 0; p < N; p++) if ([...D[p]].some((x) => f(x) === line)) who.push(p);
        if (who.length === 0) return false;
        if (who.length === 1 && restrict(who[0], (x) => f(x) === line)) ch = true;
      }
    }
    // pairs of people: keep cells that have a compatible partner cell
    for (const c of clues) {
      if (!PAIR.has(c.t)) continue;
      for (const [me, other] of [[c.a, c.b], [c.b, c.a]]) {
        const at = new Array(N).fill(-1);
        if (restrict(me, (x) => [...D[other]].some((y) => {
          if (rowOf(x) === rowOf(y) || colOf(x) === colOf(y)) return false;
          at[me] = x; at[other] = y;
          return evalClue(c, puz, at);
        }))) ch = true;
      }
    }
    // room head-counts: alone / count / murder rule
    const roomRules = [];
    for (const c of clues) {
      if (c.t === 'count') roomRules.push({ room: c.r, n: c.n });
      if (c.t === 'alone') { const r = fixedRoom(c.p); if (r >= 0) roomRules.push({ room: r, n: 1 }); }
    }
    { const r = fixedRoom(v); if (r >= 0) roomRules.push({ room: r, n: 2 }); }
    for (const { room, n } of roomRules) {
      const must = [], may = [];
      for (let p = 0; p < N; p++) {
        const rs = roomsOf(p);
        if (rs.has(room)) may.push(p);
        if (rs.size === 1 && rs.has(room)) must.push(p);
      }
      if (must.length > n || may.length < n) return false;
      if (must.length === n) for (const p of may) if (!must.includes(p) && restrict(p, (x) => R[x] !== room)) ch = true;
      if (may.length === n) for (const p of may) if (restrict(p, (x) => R[x] === room)) ch = true;
    }
    // "alone": can't stand in a room someone else is certainly in
    for (const c of clues) {
      if (c.t !== 'alone') continue;
      const taken = new Set();
      for (let q = 0; q < N; q++) if (q !== c.p) { const r = fixedRoom(q); if (r >= 0) taken.add(r); }
      if (restrict(c.p, (x) => !taken.has(R[x]))) ch = true;
    }
    // victim: their room needs exactly one other person who could be there,
    // and not two people already certainly there
    {
      const certain = new Map(), possible = new Map();
      for (let q = 0; q < N; q++) {
        if (q === v) continue;
        const rs = roomsOf(q);
        for (const r of rs) possible.set(r, (possible.get(r) ?? 0) + 1);
        if (rs.size === 1) { const r = [...rs][0]; certain.set(r, (certain.get(r) ?? 0) + 1); }
      }
      if (restrict(v, (x) => (possible.get(R[x]) ?? 0) >= 1 && (certain.get(R[x]) ?? 0) <= 1)) ch = true;
    }
    if (D.some((s) => s.size === 0)) return false;
    if (!ch) return true;
  }
  return true;
}
