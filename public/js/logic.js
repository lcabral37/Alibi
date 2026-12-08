import { THEMES, SKINS } from './themes.js';

// Shared game logic: used by the app (clue checking, clue text) and by
// tools/generate.mjs (solver + clue text when building puzzles).
//
// Board model
//   puz.size      N — the board is N×N and there are N people (victim + suspects)
//   puz.grid      room index per cell (row-major, length N*N)
//   puz.objects   object key or null per cell
//   puz.people    [{ name, victim? }]
//   at            person index -> cell index, or -1 when not placed
//
// Rules
//   1. Every row and every column holds exactly one person.
//   2. Nobody stands on a blocking object (table, plant, bookshelf).
//   3. The murderer is the only person who was in the same room as the victim.

export const OBJECTS = {
  chair: { blocks: false, icon: '🪑', label: 'Chair', on: 'sitting on a chair' },
  bed: { blocks: false, icon: '🛏️', label: 'Bed', on: 'lying on a bed' },
  rug: { blocks: false, icon: '', label: 'Rug', on: 'standing on a rug' },
  table: { blocks: true, icon: '', label: 'Table', near: 'a table' },
  plant: { blocks: true, icon: '🪴', label: 'Plant', near: 'a potted plant' },
  shelf: { blocks: true, icon: '📚', label: 'Bookshelf', near: 'a bookshelf' },
};

// The object as this case's setting shows it (a palm tree instead of a potted
// plant on the beach). The rules only ever use the base object.
export function objectInfo(puz, o) {
  const skin = THEMES[puz.setting]?.skins?.[o];
  return skin ? { ...OBJECTS[o], ...SKINS[skin], skin } : { ...OBJECTS[o], skin: o };
}

export const UNARY = new Set(['room', 'notroom', 'on', 'near', 'row', 'col', 'edge']);

export const colName = (c) => String.fromCharCode(65 + c);
export const isBlocked = (puz, cell) => !!puz.objects[cell] && OBJECTS[puz.objects[cell]].blocks;

export function neighbors(N, i) {
  const r = Math.floor(i / N), c = i % N, out = [];
  if (r > 0) out.push(i - N);
  if (r < N - 1) out.push(i + N);
  if (c > 0) out.push(i - 1);
  if (c < N - 1) out.push(i + 1);
  return out;
}

export const victimIndex = (puz) => puz.people.findIndex((p) => p.victim);

// Does a single-person clue hold for person standing on `cell`?
export function unaryHolds(c, puz, cell) {
  const N = puz.size, r = Math.floor(cell / N), col = cell % N;
  switch (c.t) {
    case 'room': return puz.grid[cell] === c.r;
    case 'notroom': return puz.grid[cell] !== c.r;
    case 'on': return puz.objects[cell] === c.o;
    case 'near': return neighbors(N, cell).some((n) => puz.objects[n] === c.o);
    case 'row': return r === c.n;
    case 'col': return col === c.n;
    case 'edge': return r === 0 || col === 0 || r === N - 1 || col === N - 1;
  }
  throw new Error('not unary: ' + c.t);
}

// Evaluate a clue against a (possibly partial) placement.
// Returns true (satisfied), false (broken) or null (can't tell yet).
export function evalClue(c, puz, at) {
  const N = puz.size, R = puz.grid;
  const placed = (p) => at[p] >= 0;
  const allPlaced = at.every((x) => x >= 0);
  if (UNARY.has(c.t)) return placed(c.p) ? unaryHolds(c, puz, at[c.p]) : null;
  switch (c.t) {
    case 'same':
    case 'diff':
    case 'left':
    case 'above':
    case 'diag': {
      if (!placed(c.a) || !placed(c.b)) return null;
      const a = at[c.a], b = at[c.b];
      const ar = Math.floor(a / N), ac = a % N, br = Math.floor(b / N), bc = b % N;
      if (c.t === 'same') return R[a] === R[b];
      if (c.t === 'diff') return R[a] !== R[b];
      if (c.t === 'left') return ac < bc;
      if (c.t === 'above') return ar < br;
      return Math.abs(ar - br) === 1 && Math.abs(ac - bc) === 1;
    }
    case 'alone': {
      if (!placed(c.p)) return null;
      const room = R[at[c.p]];
      if (at.some((x, q) => q !== c.p && x >= 0 && R[x] === room)) return false;
      return allPlaced ? true : null;
    }
    case 'empty': {
      if (at.some((x) => x >= 0 && R[x] === c.r)) return false;
      return allPlaced ? true : null;
    }
    case 'count': {
      const n = at.filter((x) => x >= 0 && R[x] === c.r).length;
      if (n > c.n) return false;
      return allPlaced ? n === c.n : null;
    }
  }
  throw new Error('unknown clue: ' + c.t);
}

// Rule 3 against a (possibly partial) placement. true / false / null.
export function murderRule(puz, at) {
  const v = victimIndex(puz);
  if (at[v] < 0) return null;
  const room = puz.grid[at[v]];
  const others = at.filter((x, q) => q !== v && x >= 0 && puz.grid[x] === room).length;
  if (others > 1) return false;
  return at.every((x) => x >= 0) ? others === 1 : null;
}

// Count solutions (stopping at `limit`). Returns { count, solution }.
export function solve(puz, clues, limit = 2) {
  const N = puz.size, cells = N * N;
  const doms = [];
  for (let p = 0; p < N; p++) {
    const mine = clues.filter((c) => UNARY.has(c.t) && c.p === p);
    const d = [];
    for (let i = 0; i < cells; i++) {
      if (isBlocked(puz, i)) continue;
      if (clues.some((c) => c.t === 'empty' && puz.grid[i] === c.r)) continue;
      if (mine.every((c) => unaryHolds(c, puz, i))) d.push(i);
    }
    doms.push(d);
  }
  const order = [...Array(N).keys()].sort((a, b) => doms[a].length - doms[b].length);
  const others = clues.filter((c) => !UNARY.has(c.t));
  const at = new Array(N).fill(-1);
  const rowUsed = new Array(N).fill(false), colUsed = new Array(N).fill(false);
  let count = 0, solution = null;

  const rec = (i) => {
    if (i === N) {
      count++;
      solution = at.slice();
      return count >= limit;
    }
    const p = order[i];
    for (const cell of doms[p]) {
      const r = Math.floor(cell / N), c = cell % N;
      if (rowUsed[r] || colUsed[c]) continue;
      at[p] = cell;
      if (murderRule(puz, at) !== false && others.every((k) => evalClue(k, puz, at) !== false)) {
        rowUsed[r] = colUsed[c] = true;
        const stop = rec(i + 1);
        rowUsed[r] = colUsed[c] = false;
        if (stop) { at[p] = -1; return true; }
      }
      at[p] = -1;
    }
    return false;
  };
  rec(0);
  return { count, solution };
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// Clue as a list of parts: plain strings, { p } for a person, { room } for a room.
export function clueParts(c, puz) {
  const P = (p) => ({ p }), Rm = (room) => ({ room });
  switch (c.t) {
    case 'room': return [P(c.p), ' was in the ', Rm(c.r), '.'];
    case 'notroom': return [P(c.p), ' was not in the ', Rm(c.r), '.'];
    case 'on': return [P(c.p), ` was ${objectInfo(puz, c.o).on}.`];
    case 'near': return [P(c.p), ` was right next to ${objectInfo(puz, c.o).near}.`];
    case 'row': return [P(c.p), ` was somewhere in row ${c.n + 1}.`];
    case 'col': return [P(c.p), ` was somewhere in column ${colName(c.n)}.`];
    case 'edge': return [P(c.p), ' was standing against an outer wall.'];
    case 'same': return [P(c.a), ' and ', P(c.b), ' were in the same room.'];
    case 'diff': return [P(c.a), ' and ', P(c.b), ' were in different rooms.'];
    case 'left': return [P(c.a), ' was somewhere to the left of ', P(c.b), '.'];
    case 'above': return [P(c.a), ' was somewhere above ', P(c.b), '.'];
    case 'diag': return [P(c.a), ' was diagonally next to ', P(c.b), '.'];
    case 'alone': return [P(c.p), ' was alone in their room.'];
    case 'empty': return ['Nobody was in the ', Rm(c.r), '.'];
    case 'count': return [`Exactly ${WORDS[c.n]} people were in the `, Rm(c.r), '.'];
  }
  return ['?'];
}

export function clueText(c, puz) {
  return clueParts(c, puz)
    .map((x) => (typeof x === 'string' ? x : 'p' in x ? puz.people[x.p].name : puz.rooms[x.room]))
    .join('');
}
