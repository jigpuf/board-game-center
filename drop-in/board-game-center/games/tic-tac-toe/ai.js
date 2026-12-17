// Generated from board-game-center/games/tic-tac-toe/ai.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { applyMove, legalMoves } from './logic';
function score(state, ai) {
    if (state.status === 'win')
        return state.winner === ai ? 1 : -1;
    if (state.status === 'draw')
        return 0;
    const maximize = state.turn === ai;
    let best = maximize ? -Infinity : Infinity;
    for (const index of legalMoves(state)) {
        const value = score(applyMove(state, index), ai);
        best = maximize ? Math.max(best, value) : Math.min(best, value);
    }
    return best;
}
export function bestMove(state) {
    if (state.status !== 'playing')
        return null;
    const ai = state.turn;
    let bestScore = -Infinity;
    let chosen = null;
    for (const index of legalMoves(state)) {
        const value = score(applyMove(state, index), ai);
        if (value > bestScore) {
            bestScore = value;
            chosen = index;
        }
    }
    return chosen;
}
