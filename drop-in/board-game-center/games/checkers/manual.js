// Generated from board-game-center/games/checkers/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const checkersManual = {
    title: 'Checkers',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Take all of the opponent’s pieces, or leave them with no legal move.'] },
        { id: 'setup', heading: 'Setup', body: ['American checkers on the dark squares. Black moves first. Men move one square diagonally forward.'] },
        {
            id: 'turn',
            heading: 'A turn',
            body: [
                'Tap a piece, then a highlighted square, or drag a piece that has a legal move. A tap does not start a drag.',
                'Forced jumps starts off, so any of your pieces with a legal move can be played, even when a capture is also on the board.',
                'Turn Forced jumps on for tournament American checkers. Pieces that must jump get a gold ring, and the status line says Jump required. You may choose any capturing piece. The longest chain is not required.',
            ],
        },
        {
            id: 'jumps',
            heading: 'Double jumps',
            body: [
                'After a jump, if that same piece can jump again, it stays highlighted and the next landing squares are marked. The banner says to tap a highlighted square to keep jumping.',
                'With Forced jumps off, End turn stops the chain after the jump you already took. With Forced jumps on, you finish every jump that piece still has.',
                'A man that reaches the far rank becomes a king and the turn ends, even in the middle of a chain.',
            ],
        },
        { id: 'kings', heading: 'Kings', body: ['A man that reaches the far rank becomes a king and the turn ends, even in the middle of a jump. Kings move one square diagonally in any direction. They do not fly.'] },
        { id: 'end', heading: 'How it ends', body: ['You lose when you have no pieces or no legal move. Restart deals the same opening.'] },
        { id: 'controls', heading: 'Controls', body: ['Legal destinations are highlighted. A selected piece stays selected until you move it or tap it again.'] },
    ],
};
