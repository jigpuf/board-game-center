// Generated from board-game-center/games/tank-artillery/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const tankArtilleryManual = {
    title: 'Tank Artillery',
    sections: [
        {
            id: 'goal',
            heading: 'Goal',
            body: ['Trade artillery across a hill. Points mode scores the damage you deal to the other tank. Knockout mode ends when a tank’s hit points reach zero. Two people can pass the screen, or one person can play the other tank.'],
        },
        {
            id: 'setup',
            heading: 'Setup',
            body: [
                'The hills are new every game. Each tank starts with 100 hit points and a random loadout of 10 shots drawn from the arsenal. Wind is shown as an arrow and a number; it pushes the shell sideways.',
                'Nothing is loaded from the network.',
            ],
        },
        {
            id: 'turn',
            heading: 'A turn',
            body: [
                'Set the angle from 0 (flat right) to 180 (flat left), and the power from 1 to 100. Pick one of the shots you still hold. You may spend up to three steps of fuel to roll the tank along the ridge before you fire.',
                'Fire sends the shell. The trail shows the arc. The blast digs a crater, except Dirt Clod, which piles earth on. A tank drops if the ground under it is blown away.',
                'On a keyboard, left and right change the angle, up and down change the power, A and D move, and Space fires. The sliders and the Fire button are there for a finger.',
            ],
        },
        {
            id: 'weapons',
            heading: 'Weapons',
            body: [
                'Single Shot is the plain shell. Big Shot digs a wider hole. 3-Shot Spread fires a fan. Bouncer skips once. Roller rolls downhill after it lands. Dirt Clod builds ground and barely hurts. Sniper is narrow and hard-hitting. Airburst pops at the top of the arc. Digger tunnels down before it blows. Cluster Bomb splits into five bomblets. Nuke is the wide one.',
                'Damage falls off with distance from the blast. Hitting yourself scores nothing, and it still costs you hit points.',
            ],
        },
        {
            id: 'end',
            heading: 'How it ends',
            body: ['When both loadouts are empty, the higher score wins. In knockout, a tank at 0 hit points loses even if shots remain. The other player’s tank, in a solo game, aims itself with a little error.'],
        },
    ],
};
