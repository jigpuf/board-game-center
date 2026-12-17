// Generated from board-game-center/games/backgammon/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const backgammonManual = {
    title: 'Backgammon',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Bear all fifteen of your checkers off the board first.'] },
        { id: 'setup', heading: 'Setup', body: ['Each player rolls one die. The higher die moves first and plays both opening numbers. Ties are rolled again. White moves from point 24 toward 1. Black moves from point 1 toward 24.'] },
        { id: 'turn', heading: 'A turn', body: ['Roll two dice and move checkers by those numbers. Doubles are played four times. A point with two or more opposing checkers is blocked. A single checker is a blot and is sent to the bar when hit.'] },
        { id: 'rules', heading: 'Must-use rules', body: ['Checkers on the bar must enter before any other move. Play both dice whenever you can. If only one number can be played, you must play the larger one.'] },
        { id: 'bear', heading: 'Bearing off', body: ['Bear off only after all fifteen checkers are in your home. If the opponent has borne none off, it is a gammon. If they still have a checker on the bar or in your home, it is a backgammon.'] },
        { id: 'controls', heading: 'Controls', body: ['Tap a checker, then a highlighted point. The bar and the bear-off tray are tappable when they are legal.'] },
    ],
};
