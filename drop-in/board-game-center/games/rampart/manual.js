// Generated from board-game-center/games/rampart/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const rampartManual = {
    title: 'Rampart',
    sections: [
        {
            id: 'goal',
            heading: 'Goal',
            body: ['Hold the coast. Keep at least one castle fully walled in when the rebuild clock runs out, and sink the ships that sail in from the ocean.'],
        },
        {
            id: 'setup',
            heading: 'Setup',
            body: [
                'The map is land, a jagged coastline, ocean, and four castles. Choose one castle. It starts with an intact ring of wall.',
                'Place the starting cannons on open land inside that ring. A cannon cannot sit on a wall, a castle, rubble, the ocean, or ground the flood can still reach.',
            ],
        },
        {
            id: 'battle',
            heading: 'Battle',
            body: [
                'Battle is timed. Ships sail in and fire. Their shots blow holes in walls and leave rubble. Red ships fire more often, and a red shot breaks a wall outright.',
                'Tap or click anywhere on the ocean. The nearest reloaded cannon fires along a visible path. A hit explodes. A miss splashes. Each cannon then reloads.',
                'Sinking every ship ends the wave early and scores points. Later waves are faster, bring more ships, and pay more.',
            ],
        },
        {
            id: 'rebuild',
            heading: 'Rebuild',
            body: [
                'A random polyomino wall piece appears. Rotate it with the Rotate button or the R key, then place it with a tap or a drag. Arrow keys nudge the ghost, and Space drops it.',
                'A piece cannot cover a castle, a cannon, the ocean, or a standing wall. It can cover rubble.',
                'Enclosed ground is tinted while you build. The check flood-fills from the ocean and the map edge through every cell that is not a wall. A castle the flood never reaches is enclosed and survives.',
            ],
        },
        {
            id: 'end',
            heading: 'How it ends',
            body: [
                'Each enclosed castle lets you place one cannon before the next battle.',
                'If the rebuild clock hits zero and no castle is enclosed, the coast falls.',
                'Pause freezes the clocks. Restart returns to castle choice.',
            ],
        },
    ],
};
