// Generated from board-game-center/games/labyrinth/logic.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { shuffle } from '../../lib/random';
export const TREASURES = [
    'crown', 'ring', 'skull', 'key', 'book', 'gem', 'sword', 'shield',
    'map', 'coin', 'lamp', 'potion', 'helm', 'chalice', 'scroll', 'owl',
    'spider', 'dragon', 'rose', 'moon', 'star', 'leaf', 'anvil', 'candle',
];
const COLORS = ['#e4b15a', '#d64545', '#3d8a4a', '#3d6fbf'];
const N = 1;
const E = 2;
const S = 4;
const W = 8;
export const GATES = [1, 3, 5].flatMap((index) => [
    { axis: 'row', index, from: 'start' },
    { axis: 'row', index, from: 'end' },
    { axis: 'col', index, from: 'start' },
    { axis: 'col', index, from: 'end' },
]);
const FIXED = {
    '0,0': { openings: E | S, home: 0 },
    '0,2': { openings: E | S | W },
    '0,4': { openings: E | S | W },
    '0,6': { openings: S | W, home: 1 },
    '2,0': { openings: N | E | S },
    '2,2': { openings: N | E | S },
    '2,4': { openings: E | S | W },
    '2,6': { openings: N | S | W },
    '4,0': { openings: N | E | S },
    '4,2': { openings: N | E | W },
    '4,4': { openings: E | S | W },
    '4,6': { openings: N | S | W },
    '6,0': { openings: N | E, home: 2 },
    '6,2': { openings: N | E | W },
    '6,4': { openings: N | E | W },
    '6,6': { openings: N | W, home: 3 },
};
export function createLabyrinth(names, rng = Math.random) {
    if (names.length < 2 || names.length > 4)
        throw new Error('Labyrinth seats 2 to 4 players.');
    let nextId = 1;
    const fixedTreasures = shuffle(TREASURES.slice(0, 12), rng);
    const looseTreasures = shuffle(TREASURES.slice(12), rng);
    const loose = [];
    for (let index = 0; index < 13; index += 1)
        loose.push(tile(nextId++, rotate(N | S, Math.floor(rng() * 4)), null, false));
    for (let index = 0; index < 15; index += 1) {
        loose.push(tile(nextId++, rotate(N | E, Math.floor(rng() * 4)), index < 6 ? looseTreasures.pop() : null, false));
    }
    for (let index = 0; index < 6; index += 1)
        loose.push(tile(nextId++, rotate(N | E | S, Math.floor(rng() * 4)), looseTreasures.pop(), false));
    const shuffled = shuffle(loose, rng);
    const spare = shuffled.pop();
    const board = Array.from({ length: 7 }, () => Array.from({ length: 7 }, () => spare));
    let cursor = 0;
    let treasureCursor = 0;
    for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 7; col += 1) {
            if (row % 2 === 0 && col % 2 === 0) {
                const spec = FIXED[`${row},${col}`];
                const treasure = spec.home === undefined ? fixedTreasures[treasureCursor++] : null;
                board[row][col] = tile(nextId++, spec.openings, treasure, true);
            }
            else {
                board[row][col] = shuffled[cursor++];
            }
        }
    }
    const homes = [
        { row: 0, col: 0 },
        { row: 0, col: 6 },
        { row: 6, col: 0 },
        { row: 6, col: 6 },
    ];
    const deck = shuffle([...TREASURES], rng);
    const share = TREASURES.length / names.length;
    const players = names.map((name, index) => ({
        name: name.trim() || `Player ${index + 1}`,
        color: COLORS[index],
        row: homes[index].row,
        col: homes[index].col,
        home: homes[index],
        deck: deck.slice(index * share, (index + 1) * share),
        found: [],
    }));
    return {
        board,
        spare,
        players,
        current: 0,
        viewer: 0,
        phase: 'insert',
        blocked: null,
        lastSlide: null,
        slideTick: 0,
        winner: null,
        serial: 1,
        notice: `${players[0].name} slides a tile.`,
    };
}
export function rotateSpare(state) {
    if (state.phase !== 'insert')
        return fail('Rotate the spare tile before you slide it in.');
    const next = clone(state);
    next.spare = { ...next.spare, openings: rotate(next.spare.openings, 1) };
    return succeed(next);
}
export function insertTile(state, gate) {
    if (state.phase !== 'insert')
        return fail('Slide the spare tile in at the start of your turn.');
    if (!GATES.some((item) => sameGate(item, gate)))
        return fail('Slide into an odd row or column.');
    if (state.blocked && sameGate(state.blocked, gate))
        return fail('You cannot immediately push the maze back.');
    const next = clone(state);
    const line = gate.axis === 'row' ? next.board[gate.index].map((item) => item) : next.board.map((row) => row[gate.index]);
    const inserted = gate.from === 'start' ? [next.spare, ...line.slice(0, 6)] : [...line.slice(1), next.spare];
    const fallen = gate.from === 'start' ? line[6] : line[0];
    if (gate.axis === 'row')
        next.board[gate.index] = inserted;
    else
        inserted.forEach((item, row) => (next.board[row][gate.index] = item));
    next.spare = fallen;
    for (const player of next.players) {
        if (gate.axis === 'row' && player.row === gate.index)
            player.col = shiftIndex(player.col, gate.from);
        if (gate.axis === 'col' && player.col === gate.index)
            player.row = shiftIndex(player.row, gate.from);
    }
    next.blocked = { ...gate, from: gate.from === 'start' ? 'end' : 'start' };
    next.lastSlide = gate;
    next.slideTick += 1;
    next.phase = 'move';
    next.notice = `${next.players[next.current].name} can walk the maze.`;
    return succeed(next);
}
export function reachable(state, player = state.current) {
    const start = state.players[player];
    const seen = new Set([`${start.row},${start.col}`]);
    const cells = [{ row: start.row, col: start.col }];
    const queue = [{ row: start.row, col: start.col }];
    const steps = [
        { dr: -1, dc: 0, from: N, to: S },
        { dr: 1, dc: 0, from: S, to: N },
        { dr: 0, dc: 1, from: E, to: W },
        { dr: 0, dc: -1, from: W, to: E },
    ];
    while (queue.length > 0) {
        const cell = queue.shift();
        for (const step of steps) {
            const row = cell.row + step.dr;
            const col = cell.col + step.dc;
            if (row < 0 || col < 0 || row > 6 || col > 6)
                continue;
            const key = `${row},${col}`;
            if (seen.has(key))
                continue;
            const here = state.board[cell.row][cell.col];
            const there = state.board[row][col];
            if ((here.openings & step.from) === 0 || (there.openings & step.to) === 0)
                continue;
            seen.add(key);
            cells.push({ row, col });
            queue.push({ row, col });
        }
    }
    return cells;
}
export function movePlayer(state, row, col) {
    if (state.phase !== 'move')
        return fail('Slide a tile in before you move.');
    if (!reachable(state).some((cell) => cell.row === row && cell.col === col))
        return fail('That tile is not connected to you.');
    const next = clone(state);
    const player = next.players[next.current];
    player.row = row;
    player.col = col;
    const treasure = next.board[row][col].treasure;
    if (treasure && player.deck[0] === treasure) {
        player.found = [...player.found, treasure];
        player.deck = player.deck.slice(1);
        next.notice = `${player.name} finds the ${treasureLabel(treasure)}.`;
    }
    if (player.deck.length === 0 && player.row === player.home.row && player.col === player.home.col) {
        next.phase = 'over';
        next.winner = next.current;
        next.notice = `${player.name} returns home and wins.`;
        return succeed(next);
    }
    next.current = (next.current + 1) % next.players.length;
    next.phase = 'insert';
    next.lastSlide = null;
    handoff(next, next.current);
    if (!next.notice.startsWith(player.name + ' finds'))
        next.notice = `${next.players[next.current].name} slides a tile.`;
    return succeed(next);
}
export function currentTarget(state, player = state.current) {
    const person = state.players[player];
    return person.deck[0] ?? 'home';
}
export function treasureLabel(treasure) {
    if (treasure === 'home')
        return 'Home';
    return treasure[0].toUpperCase() + treasure.slice(1);
}
export function statusText(state) {
    if (state.phase === 'over')
        return `${state.players[state.winner ?? 0].name} wins`;
    const name = state.players[state.viewer].name;
    return state.phase === 'insert' ? `${name} slides a tile` : `${name} walks`;
}
export function sameGate(a, b) {
    return a.axis === b.axis && a.index === b.index && a.from === b.from;
}
function shiftIndex(index, from) {
    if (from === 'start')
        return index === 6 ? 0 : index + 1;
    return index === 0 ? 6 : index - 1;
}
function rotate(openings, turns) {
    let next = openings;
    for (let turn = 0; turn < turns; turn += 1) {
        const n = next & N;
        const e = next & E;
        const s = next & S;
        const w = next & W;
        next = (n ? E : 0) | (e ? S : 0) | (s ? W : 0) | (w ? N : 0);
    }
    return next;
}
function tile(id, openings, treasure, fixed) {
    return { id, openings, treasure, fixed };
}
function handoff(state, viewer) {
    if (state.viewer === viewer)
        return;
    state.viewer = viewer;
    state.serial += 1;
}
function fail(reason) {
    return { ok: false, reason };
}
function succeed(state) {
    return { ok: true, state };
}
function clone(state) {
    return structuredClone(state);
}
