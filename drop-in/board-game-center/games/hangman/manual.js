// Generated from board-game-center/games/hangman/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const hangmanManual = {
    title: 'Hangman',
    sections: [
        {
            id: 'goal',
            heading: 'Goal',
            body: ['Guess the hidden word or short phrase before the figure on the gallows is complete. Six wrong letters end the round.'],
        },
        {
            id: 'setup',
            heading: 'Setup',
            body: [
                'Solo: pick Animals, Places, Food, Science, Everyday, or Random. The word is chosen on this device. Nothing is fetched from the network.',
                'Two players: Player 1 types a secret word or phrase and an optional hint. The letters stay masked. After the handoff, Player 2 guesses.',
                'Spaces in a phrase are shown from the start. Punctuation is dropped.',
            ],
        },
        {
            id: 'turn',
            heading: 'A turn',
            body: [
                'Tap a letter, or type it on a keyboard. Each letter can be used only once.',
                'A correct letter fills every matching blank. A wrong letter adds one part to the figure: head, body, left arm, right arm, left leg, then right leg.',
                'The wrong-guess counter shows how many misses remain out of six.',
            ],
        },
        {
            id: 'end',
            heading: 'How it ends',
            body: ['Solve the word to win. Six misses reveals the secret and ends the round. Play Again starts a fresh word in the same mode.'],
        },
        {
            id: 'controls',
            heading: 'Controls',
            body: ['The on-screen keys are large enough for a finger. A physical keyboard types the same letters. How to play opens this manual.'],
        },
    ],
};
