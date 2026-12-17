// Generated from board-game-center/games/scrabble/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const scrabbleManual = {
    title: 'Scrabble',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Finish with the highest score.'] },
        { id: 'setup', heading: 'Setup', body: ['Two to four players. The bag has the standard 100 tiles, including two blanks. Each player draws seven. Words are checked against the public-domain ENABLE list, which loads when you open the game.'] },
        { id: 'turn', heading: 'A turn', body: ['Place one or more tiles in a single row or column with no gaps. The first word must cover the center star. Later words must touch a tile already on the board. Then play the word, exchange tiles, or pass.'] },
        { id: 'score', heading: 'Scoring', body: ['Score every word you make. Letter and word premiums count only on tiles you just placed. A blank scores zero and stands for the letter you choose. Using all seven tiles scores 50 extra.'] },
        { id: 'exchange', heading: 'Exchange and passing', body: ['You may exchange tiles only when the bag still holds at least seven. Six scoreless turns in a row end the game.'] },
        { id: 'end', heading: 'How it ends', body: ['The game also ends when the bag is empty and a player uses their last tile. Everyone subtracts the tiles left on their rack. The player who went out adds those points.'] },
        { id: 'controls', heading: 'Controls', body: ['Pass the device before a rack is shown. Tap a tile, then a square, or drag it. Recall or tap a placed tile to take it back before you confirm. Shuffle reorders the rack.'] },
    ],
};
