// Generated from board-game-center/games/minesweeper/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const minesweeperManual = {
    title: 'Minesweeper',
    sections: [
        {
            id: 'goal',
            heading: 'Goal',
            body: ['Open every square that is not a mine. The number on a square is how many mines touch it, including diagonals.'],
        },
        {
            id: 'setup',
            heading: 'Setup',
            body: [
                'Beginner is 9×9 with 10 mines. Intermediate is 16×16 with 40. Expert is 30×16 with 99, and the grid scrolls sideways when the screen is narrow.',
                'The first dig is never a mine. It opens a clear pocket so you have a place to start. Nothing is loaded from the network.',
            ],
        },
        {
            id: 'turn',
            heading: 'A turn',
            body: [
                'Dig mode opens a square. Flag mode marks a square you think is a mine. The Dig / Flag button switches modes, and it is large enough for a finger.',
                'A long press also plants or clears a flag. On a desktop, right-click does the same.',
                'When a revealed number already has that many flags around it, tap the number to chord: every unflagged neighbor opens. A wrong flag here can set off a mine.',
            ],
        },
        {
            id: 'end',
            heading: 'How it ends',
            body: [
                'The counter is mines left minus the flags you have placed. The timer starts on the first dig.',
                'Clear every safe square to win. Dig a mine and the round ends: the mine you hit is marked, and any flag that was not a mine is shown as wrong.',
                'The face button starts the same difficulty again.',
            ],
        },
    ],
};
