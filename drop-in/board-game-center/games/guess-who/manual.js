// Generated from board-game-center/games/guess-who/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const guessWhoManual = {
    title: 'Guess Who',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Name the opponent’s secret face. A wrong guess loses at once.'] },
        { id: 'setup', heading: 'Setup', body: ['Two players share one grid of 24 original faces. Each picks a secret. The same face may be picked twice. Skin tone is drawn on the faces and is not one of the questions.'] },
        { id: 'turn', heading: 'A turn', body: ['Ask one yes-or-no question from the fixed list. The answer is taken from the opponent’s secret. Flip faces on your own board, then end the turn or name a face.'] },
        { id: 'guess', heading: 'Guessing', body: ['You may guess without asking a question. The right face wins. The wrong face loses immediately.'] },
        { id: 'controls', heading: 'Controls', body: ['Pass the device before a secret or a board is shown. Tap a face to flip it. Use Aim a guess, tap a face, then confirm. Restart picks new secrets.'] },
    ],
};
