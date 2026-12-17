// Generated from board-game-center/games/connect4/ai.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { COLS, dropDisc, legalColumns, ROWS } from './logic';
const DEPTH = 5;
function order(columns) {
    return [...columns].sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));
}
function windowScore(count, empty, mine) {
    if (count === 0 || empty + count < 4)
        return 0;
    const magnitude = count === 3 ? 80 : count === 2 ? 12 : 2;
    return mine ? magnitude : -magnitude;
}
function heuristic(state, ai) {
    let score = 0;
    const center = state.columns[3] ?? [];
    for (const disc of center) {
        if (disc === ai)
            score += 4;
        else if (disc)
            score -= 4;
    }
    const at = (c, r) => state.columns[c]?.[r] ?? null;
    const windows = [];
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (c + 3 < COLS)
                windows.push([[c, r], [c + 1, r], [c + 2, r], [c + 3, r]]);
            if (r + 3 < ROWS)
                windows.push([[c, r], [c, r + 1], [c, r + 2], [c, r + 3]]);
            if (c + 3 < COLS && r + 3 < ROWS) {
                windows.push([[c, r], [c + 1, r + 1], [c + 2, r + 2], [c + 3, r + 3]]);
            }
            if (c + 3 < COLS && r - 3 >= 0) {
                windows.push([[c, r], [c + 1, r - 1], [c + 2, r - 2], [c + 3, r - 3]]);
            }
        }
    }
    for (const window of windows) {
        let mine = 0;
        let theirs = 0;
        let empty = 0;
        for (const [c, r] of window) {
            const disc = at(c, r);
            if (disc === ai)
                mine += 1;
            else if (disc)
                theirs += 1;
            else
                empty += 1;
        }
        if (mine && !theirs)
            score += windowScore(mine, empty, true);
        else if (theirs && !mine)
            score += windowScore(theirs, empty, false);
    }
    return score;
}
function alphabeta(state, depth, alpha, beta, ai) {
    if (state.status === 'win') {
        const magnitude = 10000 + depth;
        return state.winner === ai ? magnitude : -magnitude;
    }
    if (state.status === 'draw')
        return 0;
    if (depth === 0)
        return heuristic(state, ai);
    const columns = order(legalColumns(state));
    if (state.turn === ai) {
        let value = -Infinity;
        for (const column of columns) {
            value = Math.max(value, alphabeta(dropDisc(state, column), depth - 1, alpha, beta, ai));
            alpha = Math.max(alpha, value);
            if (alpha >= beta)
                break;
        }
        return value;
    }
    let value = Infinity;
    for (const column of columns) {
        value = Math.min(value, alphabeta(dropDisc(state, column), depth - 1, alpha, beta, ai));
        beta = Math.min(beta, value);
        if (alpha >= beta)
            break;
    }
    return value;
}
export function bestMove(state) {
    if (state.status !== 'playing')
        return null;
    const ai = state.turn;
    let best = -Infinity;
    let chosen = null;
    for (const column of order(legalColumns(state))) {
        const value = alphabeta(dropDisc(state, column), DEPTH - 1, -Infinity, Infinity, ai);
        if (value > best) {
            best = value;
            chosen = column;
        }
    }
    return chosen;
}
