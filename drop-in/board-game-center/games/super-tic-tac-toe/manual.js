// Generated from board-game-center/games/super-tic-tac-toe/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const superTicTacToeManual = {
    title: 'Super Tic Tac Toe',
    sections: [
        {
            id: 'goal',
            heading: 'Goal',
            body: ['Win three mini-boards in a row on the big grid. Each mini-board is its own game of Tic Tac Toe.'],
        },
        {
            id: 'setup',
            heading: 'Setup',
            body: [
                'Nine mini-boards sit in a 3×3 layout. X starts and may play any empty square. You can pass the screen, or let the computer play O.',
            ],
        },
        {
            id: 'turn',
            heading: 'A turn',
            body: [
                'The square you claim sends the other player to the matching mini-board. Play in the top-right square, and they must play in the top-right mini-board.',
                'If that mini-board is already won or drawn, they get a free move in any open mini-board. A won or drawn board is closed.',
            ],
        },
        {
            id: 'end',
            heading: 'How it ends',
            body: [
                'Three of your marks in a mini-board claim that square on the big grid. Three claimed boards in a row, column, or diagonal win the game.',
                'If every mini-board is finished and nobody has three claimed boards in a line, the game is a draw.',
            ],
        },
        {
            id: 'controls',
            heading: 'Controls',
            body: [
                'The glowing board is the one you must play, unless every open board is glowing for a free move. The last mark has a brass ring. Undo takes back a turn. Restart clears the grid.',
            ],
        },
    ],
};
