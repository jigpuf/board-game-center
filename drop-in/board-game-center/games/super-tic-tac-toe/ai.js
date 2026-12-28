// Generated from board-game-center/games/super-tic-tac-toe/ai.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { applyMove, legalMoves, LINES, opponent, } from './logic';
const TIME_MS = 90;
const MAX_DEPTH = 7;
class SearchTimeout extends Error {
}
function lineScore(values, mark) {
    const other = opponent(mark);
    let score = 0;
    for (const line of LINES) {
        let mine = 0;
        let theirs = 0;
        let blocked = false;
        for (const index of line) {
            const value = values[index];
            if (value === mark)
                mine += 1;
            else if (value === other)
                theirs += 1;
            else if (value === 'draw')
                blocked = true;
        }
        if (blocked || (mine > 0 && theirs > 0))
            continue;
        if (mine === 2)
            score += 48;
        else if (mine === 1)
            score += 8;
        else if (theirs === 2)
            score -= 54;
        else if (theirs === 1)
            score -= 8;
    }
    return score;
}
function localScore(state, board, mark) {
    const slice = state.cells.slice(board * 9, board * 9 + 9);
    let score = lineScore(slice, mark);
    if (slice[4] === mark)
        score += 6;
    else if (slice[4] === opponent(mark))
        score -= 6;
    return score;
}
function heuristic(state, ai) {
    if (state.status === 'win')
        return state.winner === ai ? 100000 : -100000;
    if (state.status === 'draw')
        return 0;
    let score = lineScore(state.mini, ai) * 18;
    for (let board = 0; board < 9; board += 1) {
        const outcome = state.mini[board];
        if (outcome === ai)
            score += 140;
        else if (outcome === opponent(ai))
            score -= 140;
        else if (outcome === null)
            score += localScore(state, board, ai);
    }
    if (state.mini[4] === ai)
        score += 24;
    else if (state.mini[4] === opponent(ai))
        score -= 24;
    if (state.activeBoard !== null && state.mini[state.activeBoard] === null) {
        score += state.turn === ai ? 10 : -10;
    }
    return score;
}
function movePriority(state, move, ai) {
    const next = applyMove(state, move);
    if (next.status === 'win' && next.winner === ai)
        return 10000;
    if (next.mini[move.board] === ai && state.mini[move.board] === null)
        return 800;
    const reply = legalMoves(next);
    if (reply.some((candidate) => applyMove(next, candidate).status === 'win'))
        return -400;
    let score = 0;
    if (move.cell === 4)
        score += 12;
    if (move.board === 4)
        score += 8;
    if (next.activeBoard === null)
        score += 6;
    if (next.mini[move.cell] === opponent(ai))
        score -= 10;
    return score;
}
function orderedMoves(state, ai) {
    return [...legalMoves(state)].sort((a, b) => movePriority(state, b, ai) - movePriority(state, a, ai));
}
function alphabeta(state, depth, alpha, beta, ai, deadline) {
    if (Date.now() >= deadline)
        throw new SearchTimeout();
    if (state.status !== 'playing' || depth === 0)
        return heuristic(state, ai);
    const moves = orderedMoves(state, ai);
    if (state.turn === ai) {
        let value = -Infinity;
        for (const move of moves) {
            value = Math.max(value, alphabeta(applyMove(state, move), depth - 1, alpha, beta, ai, deadline));
            alpha = Math.max(alpha, value);
            if (alpha >= beta)
                break;
        }
        return value;
    }
    let value = Infinity;
    for (const move of moves) {
        value = Math.min(value, alphabeta(applyMove(state, move), depth - 1, alpha, beta, ai, deadline));
        beta = Math.min(beta, value);
        if (alpha >= beta)
            break;
    }
    return value;
}
function searchDepth(state, depth, ai, deadline) {
    let bestScore = -Infinity;
    let chosen = null;
    for (const move of orderedMoves(state, ai)) {
        const value = alphabeta(applyMove(state, move), depth - 1, -Infinity, Infinity, ai, deadline);
        if (value > bestScore) {
            bestScore = value;
            chosen = move;
        }
    }
    return chosen;
}
export function bestMove(state) {
    if (state.status !== 'playing')
        return null;
    const moves = legalMoves(state);
    if (moves.length === 0)
        return null;
    if (moves.length === 1)
        return moves[0];
    const ai = state.turn;
    const deadline = Date.now() + TIME_MS;
    let chosen = orderedMoves(state, ai)[0] ?? moves[0];
    for (let depth = 1; depth <= MAX_DEPTH; depth += 1) {
        try {
            const next = searchDepth(state, depth, ai, deadline);
            if (next)
                chosen = next;
        }
        catch (error) {
            if (error instanceof SearchTimeout)
                break;
            throw error;
        }
    }
    return chosen;
}
