// Generated from board-game-center/games/carcassonne/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const carcassonneManual = {
    title: 'Carcassonne',
    sections: [
        {
            id: 'goal',
            heading: 'Goal',
            body: ['Lay the 72 tiles of the base game and finish with the most points. Two to five players share one screen. Fields are drawn, but farmers are not used at this table.'],
        },
        {
            id: 'setup',
            heading: 'Setup',
            body: [
                'The start tile, a city edge with a road running into it, sits in the middle. Everyone else draws from the remaining 71 tiles. Each player has 7 meeples, shown as a colored dot.',
                'Nothing is loaded from the network.',
            ],
        },
        {
            id: 'turn',
            heading: 'A turn',
            body: [
                'Rotate the drawn tile with the Rotate button, or tap the tile. Gold squares are the only legal places: every edge must meet the same kind of edge, and the tile has to touch a tile already on the table.',
                'After it lands, you may set one meeple on a road, a city, or a cloister on that tile, or skip. You cannot place a meeple on a feature that already connects to a meeple.',
                'A tile that fits nowhere is discarded and the next tile is drawn.',
            ],
        },
        {
            id: 'score',
            heading: 'Scoring',
            body: [
                'A finished road scores 1 point per tile and the meeples come home. A road is finished when it has no open end.',
                'A finished city scores 2 points per tile plus 2 per pennant. An unfinished city at the end scores 1 per tile plus 1 per pennant.',
                'A cloister scores 9 when all eight surrounding squares are filled. At the end it scores 1 plus 1 for each of those squares that was filled.',
                'Unfinished roads still score 1 per tile at the end. If several players have the same number of meeples on a feature, each of them scores the full amount.',
                'Farmers are not scored. The manual would give them 3 points per finished city touching the field; this table leaves that out so the count stays on roads, cities, and cloisters.',
            ],
        },
    ],
};
