// Generated from board-game-center/games/connect4/logic.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const COLS = 7;
export const ROWS = 6;
export function createConnect4() {
    return {
        columns: Array.from({ length: COLS }, () => []),
        turn: 'red',
        status: 'playing',
        winner: null,
        winning: null,
        last: null,
    };
}
export function opponent(disc) {
    return disc === 'red' ? 'yellow' : 'red';
}
export function legalColumns(state) {
    if (state.status !== 'playing')
        return [];
    const open = [];
    for (let c = 0; c < COLS; c++) {
        if (state.columns[c].length < ROWS)
            open.push(c);
    }
    return open;
}
function lineThrough(columns, c, r, dc, dr, disc) {
    const cells = [{ c, r }];
    for (const sign of [1, -1]) {
        let cc = c + dc * sign;
        let rr = r + dr * sign;
        while (cc >= 0 &&
            cc < COLS &&
            rr >= 0 &&
            rr < columns[cc].length &&
            columns[cc][rr] === disc) {
            cells.push({ c: cc, r: rr });
            cc += dc * sign;
            rr += dr * sign;
        }
    }
    return cells;
}
function winningCells(columns, c, r, disc) {
    const directions = [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
    ];
    for (const [dc, dr] of directions) {
        const cells = lineThrough(columns, c, r, dc, dr, disc);
        if (cells.length >= 4)
            return cells;
    }
    return null;
}
export function dropDisc(state, column) {
    if (!legalColumns(state).includes(column))
        return state;
    const columns = state.columns.map((stack) => stack.slice());
    columns[column].push(state.turn);
    const row = columns[column].length - 1;
    const winning = winningCells(columns, column, row, state.turn);
    if (winning) {
        return {
            columns,
            turn: state.turn,
            status: 'win',
            winner: state.turn,
            winning,
            last: { c: column, r: row },
        };
    }
    if (columns.every((stack) => stack.length === ROWS)) {
        return {
            columns,
            turn: state.turn,
            status: 'draw',
            winner: null,
            winning: null,
            last: { c: column, r: row },
        };
    }
    return {
        columns,
        turn: opponent(state.turn),
        status: 'playing',
        winner: null,
        winning: null,
        last: { c: column, r: row },
    };
}
export function cellAt(state, c, r) {
    return state.columns[c]?.[r] ?? null;
}
