// Generated from board-game-center/games/seven-wonders/wonders.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const WONDERS = [
    {
        id: 'quarry-crown',
        name: 'Quarry Crown',
        resource: 'stone',
        sides: [
            { side: 'A', stages: [
                    { cost: ['stone', 'stone'], effect: 'vp3' },
                    { cost: ['wood', 'wood', 'wood'], effect: 'vp5' },
                    { cost: ['stone', 'stone', 'stone', 'stone'], effect: 'vp7' },
                ] },
            { side: 'B', stages: [
                    { cost: ['wood', 'wood'], effect: 'vp3' },
                    { cost: ['stone', 'stone', 'stone'], effect: 'vp5' },
                    { cost: ['clay', 'clay', 'clay'], effect: 'vp5' },
                    { cost: ['stone', 'stone', 'stone', 'stone'], effect: 'vp7' },
                ] },
        ],
    },
    {
        id: 'harbor-shield',
        name: 'Harbor Shield',
        resource: 'ore',
        sides: [
            { side: 'A', stages: [
                    { cost: ['wood', 'wood'], effect: 'shield' },
                    { cost: ['clay', 'clay', 'clay'], effect: 'shield' },
                    { cost: ['ore', 'ore', 'ore', 'ore'], effect: 'shield-vp' },
                ] },
            { side: 'B', stages: [
                    { cost: ['stone', 'stone', 'stone'], effect: 'coins4vp3' },
                    { cost: ['ore', 'ore', 'ore', 'ore'], effect: 'shield-vp' },
                ] },
        ],
    },
    {
        id: 'glass-atelier',
        name: 'Glass Atelier',
        resource: 'glass',
        sides: [
            { side: 'A', stages: [
                    { cost: ['stone', 'stone'], effect: 'vp3' },
                    { cost: ['ore', 'ore'], effect: 'raw-choice' },
                    { cost: ['glass', 'glass'], effect: 'vp7' },
                ] },
            { side: 'B', stages: [
                    { cost: ['clay', 'clay'], effect: 'goods-choice' },
                    { cost: ['wood', 'wood'], effect: 'raw-choice' },
                    { cost: ['stone', 'stone', 'stone'], effect: 'vp7' },
                ] },
        ],
    },
    {
        id: 'script-hall',
        name: 'Script Hall',
        resource: 'paper',
        sides: [
            { side: 'A', stages: [
                    { cost: ['stone', 'stone'], effect: 'vp3' },
                    { cost: ['wood', 'wood'], effect: 'coins9' },
                    { cost: ['paper', 'paper'], effect: 'vp7' },
                ] },
            { side: 'B', stages: [
                    { cost: ['stone', 'stone'], effect: 'coins4vp2' },
                    { cost: ['wood', 'wood'], effect: 'coins4vp3' },
                    { cost: ['paper', 'loom', 'glass'], effect: 'coins4vp5' },
                ] },
        ],
    },
    {
        id: 'clay-spire',
        name: 'Clay Spire',
        resource: 'clay',
        sides: [
            { side: 'A', stages: [
                    { cost: ['clay', 'clay'], effect: 'vp3' },
                    { cost: ['wood', 'wood', 'wood'], effect: 'science' },
                    { cost: ['clay', 'clay', 'clay', 'clay'], effect: 'vp7' },
                ] },
            { side: 'B', stages: [
                    { cost: ['clay', 'loom'], effect: 'vp3' },
                    { cost: ['wood', 'wood', 'wood'], effect: 'play-seventh' },
                    { cost: ['clay', 'clay', 'clay', 'clay'], effect: 'science' },
                ] },
        ],
    },
    {
        id: 'loom-port',
        name: 'Loom Port',
        resource: 'loom',
        sides: [
            { side: 'A', stages: [
                    { cost: ['clay', 'clay'], effect: 'vp3' },
                    { cost: ['ore', 'ore', 'ore'], effect: 'from-discard' },
                    { cost: ['loom', 'loom'], effect: 'vp7' },
                ] },
            { side: 'B', stages: [
                    { cost: ['ore', 'ore'], effect: 'from-discard' },
                    { cost: ['clay', 'clay', 'clay'], effect: 'from-discard' },
                    { cost: ['glass', 'paper', 'loom'], effect: 'from-discard' },
                ] },
        ],
    },
    {
        id: 'timber-gate',
        name: 'Timber Gate',
        resource: 'wood',
        sides: [
            { side: 'A', stages: [
                    { cost: ['wood', 'wood'], effect: 'vp3' },
                    { cost: ['stone', 'stone'], effect: 'free-build' },
                    { cost: ['ore', 'ore'], effect: 'vp7' },
                ] },
            { side: 'B', stages: [
                    { cost: ['wood', 'wood'], effect: 'both-raw-posts' },
                    { cost: ['stone', 'stone'], effect: 'vp5' },
                    { cost: ['ore', 'ore', 'clay', 'clay'], effect: 'copy-guild' },
                ] },
        ],
    },
];
