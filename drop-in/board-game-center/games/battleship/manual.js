// Generated from board-game-center/games/battleship/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const battleshipManual = {
    title: 'Battleship',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Sink every opposing ship.'] },
        { id: 'setup', heading: 'Setup', body: ['Each fleet has a carrier of 5, a battleship of 4, a cruiser of 3, a submarine of 3, and a destroyer of 2 on a 10 by 10 grid. Ships sit horizontal or vertical. They may touch, but they cannot overlap or leave the grid.'] },
        { id: 'turn', heading: 'A turn', body: ['Fire at one cell. You are told miss, hit, or which ship just sank. Then pass the device. Against the computer, you fire first. The computer hunts around a hit, extending a line of hits, until that ship sinks.'] },
        { id: 'hidden', heading: 'What stays hidden', body: ['Each player sees their own fleet and a tracking grid of their shots. The opponent’s ships stay hidden until they are sunk. There is no pass screen against the computer.'] },
        { id: 'controls', heading: 'Controls', body: ['Rotate a ship, tap to place it, or place the rest at random. Tap the tracking grid to fire. Continue hands the device over after the result.'] },
    ],
};
