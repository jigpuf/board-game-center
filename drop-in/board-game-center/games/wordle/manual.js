// Generated from board-game-center/games/wordle/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const wordleManual = {
    title: 'Wordle',
    sections: [
        {
            id: 'goal',
            heading: 'Goal',
            body: ['Find the secret five-letter word in six guesses. The dictionary lives on this device.'],
        },
        {
            id: 'setup',
            heading: 'Setup',
            body: [
                'Daily uses one word for the local calendar date. Unlimited draws a new common word whenever you ask. Two players: Player 1 types a five-letter secret from the word list, then hands the device to Player 2.',
                'Hard Mode makes every later guess keep green letters in place and include every yellow letter.',
            ],
        },
        {
            id: 'turn',
            heading: 'A turn',
            body: [
                'Type with the on-screen keys or a physical keyboard. Enter submits. Backspace deletes.',
                'Green means the letter is in the word and in that spot. Yellow means it is in the word in another spot. Gray means it is not in the word, or the extra copies are already accounted for.',
                'If the answer has one A, a second A in the guess stays gray. Greens are marked before yellows.',
                'A guess must be five letters and in the word list. The keyboard keeps the strongest mark for each letter: green beats yellow, and yellow beats gray.',
            ],
        },
        {
            id: 'end',
            heading: 'How it ends',
            body: ['You win by finding the word in six guesses or fewer. After six misses the secret is revealed.'],
        },
        {
            id: 'controls',
            heading: 'Controls',
            body: ['Letter keys, Enter, and Backspace work on screen and on a physical keyboard. How to play opens this manual.'],
        },
    ],
};
