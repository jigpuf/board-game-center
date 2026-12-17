// Generated from board-game-center/games/qwirkle/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const qwirkleManual = {
    title: 'Qwirkle',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Finish with the highest score.'] },
        { id: 'setup', heading: 'Setup', body: ['Two to four players. The bag holds 108 tiles: six shapes in six colors, three of each. The colors are crimson red, deep red-orange, bright lemon yellow, green, light blue, and violet. Yellow is light and slightly green; orange is darker and redder, so the two do not blend on the dark tile. Everyone draws six. The largest group of one color or one shape starts. If several racks tie, the earlier seat starts.'] },
        { id: 'turn', heading: 'A turn', body: ['Play one or more tiles in a single row or column, or trade. Played tiles must share one color and use different shapes, or share one shape and use different colors. No repeats. A line cannot grow past six. After the opening play, the line must touch a tile already on the board.'] },
        { id: 'score', heading: 'Scoring', body: ['Each line you make or extend scores one point per tile in it, counting tiles already there. A tile that joins two lines scores both. A finished line of six is a Qwirkle and scores 12 instead of 6.'] },
        { id: 'trade', heading: 'Trading', body: ['You may trade any number of tiles when the bag has enough to replace them. The traded tiles go back into the bag.'] },
        { id: 'end', heading: 'How it ends', body: ['When the bag is empty, the first player to play their last tile scores 6 more and the game ends at once.'] },
        { id: 'controls', heading: 'Controls', body: ['Pass the device before a rack is shown. Tap a tile to see legal squares, then tap a highlighted square, or drag the tile. Tap a placed tile to take it back. Undo all clears the turn. Play confirms the score. The board shrinks to fit as it grows.'] },
    ],
};
