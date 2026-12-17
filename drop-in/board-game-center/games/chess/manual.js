// Generated from board-game-center/games/chess/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const chessManual = {
    title: 'Chess',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Checkmate the opposing king.'] },
        { id: 'setup', heading: 'Setup', body: ['Standard opening. White moves first. All usual piece moves apply.'] },
        { id: 'turn', heading: 'A turn', body: ['Tap a piece, then a legal square. Castling, en passant, and promotion are allowed when the position permits them. If you promote, choose the piece yourself.'] },
        { id: 'check', heading: 'Check', body: ['You must get out of check. A move that leaves your own king in check is refused.'] },
        { id: 'end', heading: 'How it ends', body: ['Checkmate wins. Stalemate, threefold repetition, the fifty-move rule, and insufficient material draw the game.'] },
        { id: 'controls', heading: 'Controls', body: ['The score sheet lists the moves. Restart returns to the opening. The rules here are the full game as enforced by the board.'] },
    ],
};
