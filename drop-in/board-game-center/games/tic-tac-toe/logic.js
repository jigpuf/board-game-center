// Generated from board-game-center/games/tic-tac-toe/logic.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
const LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
];
export function createTicTacToe() {
    return {
        board: Array.from({ length: 9 }, () => null),
        turn: 'X',
        status: 'playing',
        winner: null,
        line: null,
    };
}
export function legalMoves(state) {
    if (state.status !== 'playing')
        return [];
    return state.board.flatMap((cell, index) => (cell === null ? [index] : []));
}
export function opponent(mark) {
    return mark === 'X' ? 'O' : 'X';
}
function winningLine(board, mark) {
    for (const line of LINES) {
        if (line.every((index) => board[index] === mark))
            return [...line];
    }
    return null;
}
export function applyMove(state, index) {
    if (!legalMoves(state).includes(index))
        return state;
    const board = state.board.slice();
    board[index] = state.turn;
    const line = winningLine(board, state.turn);
    if (line) {
        return {
            board,
            turn: state.turn,
            status: 'win',
            winner: state.turn,
            line,
        };
    }
    if (board.every((cell) => cell !== null)) {
        return { board, turn: state.turn, status: 'draw', winner: null, line: null };
    }
    return {
        board,
        turn: opponent(state.turn),
        status: 'playing',
        winner: null,
        line: null,
    };
}
