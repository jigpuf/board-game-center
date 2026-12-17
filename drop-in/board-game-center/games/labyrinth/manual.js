// Generated from board-game-center/games/labyrinth/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const labyrinthManual = {
    title: 'Labyrinth',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Collect every treasure on your card, then return to your colored home corner.'] },
        { id: 'setup', heading: 'Setup', body: ['Two to four players. The maze is 7 by 7. Tiles where both the row and the column are even stay fixed. The other tiles and one spare are shuffled. Treasures are dealt evenly. Each player has a color, shown beside their name.'] },
        { id: 'turn', heading: 'A turn', body: ['Rotate the spare, then push it into an odd row or column. The tile that falls off becomes the next spare. You cannot immediately push back the way the last tile came. A player on the tile that falls off rides around to the new tile. Then walk any distance along open paths, or stay. Other players do not block you.'] },
        { id: 'treasure', heading: 'Treasures', body: ['You collect a treasure only by ending your own move on its picture. Being pushed onto it does not count. The picture is the treasure. Its name is the tooltip and the small text on your target card. After the last treasure, the target becomes your home.'] },
        { id: 'controls', heading: 'Controls', body: ['Pass the device before the target is shown. Arrows push the spare. Reachable tiles are ringed in brass. Your target tile is ringed in tide. Rotate turns the spare. The color dot next to a name matches that player’s pawn.'] },
    ],
};
