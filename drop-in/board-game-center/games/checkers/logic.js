// Generated from board-game-center/games/checkers/logic.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export function opponent(color) {
    return color === 'black' ? 'red' : 'black';
}
export function colorName(color) {
    return color === 'black' ? 'Black' : 'Red';
}
function emptyBoard() {
    return Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
}
export function createCheckers() {
    const board = emptyBoard();
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if ((r + c) % 2 === 0)
                continue;
            if (r <= 2)
                board[r][c] = { color: 'black', king: false };
            else if (r >= 5)
                board[r][c] = { color: 'red', king: false };
        }
    }
    return { board, turn: 'black', status: 'playing', winner: null, continuation: null, forcedJumps: false };
}
const GLYPHS = {
    '.': null,
    b: { color: 'black', king: false },
    B: { color: 'black', king: true },
    r: { color: 'red', king: false },
    R: { color: 'red', king: true },
};
export function fromDiagram(rows, turn, forcedJumps = false) {
    if (rows.length !== 8)
        throw new Error('A checkers diagram needs 8 rows.');
    const board = rows.map((row, r) => {
        const cells = row.replaceAll(/\s/g, '');
        if (cells.length !== 8)
            throw new Error(`Row ${r} should have 8 squares.`);
        return [...cells].map((glyph, c) => {
            if (!(glyph in GLYPHS))
                throw new Error(`Unknown glyph "${glyph}".`);
            const piece = GLYPHS[glyph];
            if (piece && (r + c) % 2 === 0) {
                throw new Error(`Piece on a light square at ${r},${c}.`);
            }
            return piece ? { ...piece } : null;
        });
    });
    return settle({ board, turn, status: 'playing', winner: null, continuation: null, forcedJumps });
}
function inside(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
}
function directions(piece) {
    if (piece.king)
        return [[1, -1], [1, 1], [-1, -1], [-1, 1]];
    return piece.color === 'black' ? [[1, -1], [1, 1]] : [[-1, -1], [-1, 1]];
}
function jumpsFrom(board, r, c) {
    const piece = board[r]?.[c];
    if (!piece)
        return [];
    const moves = [];
    for (const [dr, dc] of directions(piece)) {
        const mr = r + dr;
        const mc = c + dc;
        const lr = r + dr * 2;
        const lc = c + dc * 2;
        if (!inside(lr, lc) || !inside(mr, mc))
            continue;
        const mid = board[mr][mc];
        if (mid && mid.color !== piece.color && !board[lr][lc]) {
            moves.push({ from: { r, c }, to: { r: lr, c: lc }, captured: { r: mr, c: mc } });
        }
    }
    return moves;
}
function quietFrom(board, r, c) {
    const piece = board[r]?.[c];
    if (!piece)
        return [];
    const moves = [];
    for (const [dr, dc] of directions(piece)) {
        const nr = r + dr;
        const nc = c + dc;
        if (inside(nr, nc) && !board[nr][nc]) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: null });
        }
    }
    return moves;
}
function generate(state) {
    if (state.continuation) {
        return jumpsFrom(state.board, state.continuation.r, state.continuation.c);
    }
    const captures = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = state.board[r][c];
            if (piece?.color === state.turn)
                captures.push(...jumpsFrom(state.board, r, c));
        }
    }
    const quiet = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = state.board[r][c];
            if (piece?.color === state.turn)
                quiet.push(...quietFrom(state.board, r, c));
        }
    }
    if (state.forcedJumps && captures.length > 0)
        return captures;
    return [...captures, ...quiet];
}
function countPieces(board, color) {
    let total = 0;
    for (const row of board) {
        for (const piece of row)
            if (piece?.color === color)
                total += 1;
    }
    return total;
}
function settle(state) {
    if (state.continuation)
        return state;
    const foe = opponent(state.turn);
    if (countPieces(state.board, foe) === 0) {
        return { ...state, status: 'win', winner: state.turn };
    }
    if (generate(state).length === 0) {
        return { ...state, status: 'win', winner: foe };
    }
    return state;
}
export function legalMoves(state) {
    if (state.status !== 'playing')
        return [];
    return generate(state);
}
function sameCoord(a, b) {
    if (!a || !b)
        return a === b;
    return a.r === b.r && a.c === b.c;
}
function sameMove(a, b) {
    return sameCoord(a.from, b.from) && sameCoord(a.to, b.to) && sameCoord(a.captured, b.captured);
}
function cloneBoard(board) {
    return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)));
}
export function applyMove(state, move) {
    const match = legalMoves(state).find((candidate) => sameMove(candidate, move));
    if (!match)
        return state;
    const board = cloneBoard(state.board);
    const piece = board[match.from.r][match.from.c];
    if (!piece)
        return state;
    board[match.from.r][match.from.c] = null;
    if (match.captured)
        board[match.captured.r][match.captured.c] = null;
    let promoted = false;
    const landed = { ...piece };
    if (!landed.king) {
        const kingRow = landed.color === 'black' ? 7 : 0;
        if (match.to.r === kingRow) {
            landed.king = true;
            promoted = true;
        }
    }
    board[match.to.r][match.to.c] = landed;
    if (match.captured && !promoted) {
        const more = jumpsFrom(board, match.to.r, match.to.c);
        if (more.length > 0) {
            return {
                board,
                turn: state.turn,
                status: 'playing',
                winner: null,
                continuation: { r: match.to.r, c: match.to.c },
                forcedJumps: state.forcedJumps,
            };
        }
    }
    return settle({
        board,
        turn: opponent(state.turn),
        status: 'playing',
        winner: null,
        continuation: null,
        forcedJumps: state.forcedJumps,
    });
}
export function endContinuation(state) {
    if (!state.continuation || state.forcedJumps || state.status !== 'playing')
        return state;
    return settle({
        ...state,
        turn: opponent(state.turn),
        continuation: null,
    });
}
export function pieceCounts(state) {
    return {
        black: countPieces(state.board, 'black'),
        red: countPieces(state.board, 'red'),
    };
}
