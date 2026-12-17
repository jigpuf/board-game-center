// Generated from board-game-center/games/clue/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const clueManual = {
    title: 'Clue',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Name the suspect, weapon, and room in the envelope. If every accusation is wrong, the culprit escapes.'] },
        { id: 'setup', heading: 'Setup', body: ['Three to six players. One suspect, weapon, and room are sealed away. The rest of the cards are dealt, so some players hold one extra card. Tokens start outside the mansion: Scarlet outside the Hall, Mustard east of the Lounge, White east of the Dining Room, Green south of the Ballroom, Peacock west of the Conservatory, and Plum west of the Study. Weapons start in random rooms.'] },
        { id: 'turn', heading: 'A turn', body: ['Roll two dice, or take a secret passage instead of rolling. Move up to that total. You may stop early. Entering a room ends the move, even if steps remain. Then you may suggest, and after that you may accuse or end the turn.'] },
        { id: 'move', heading: 'Movement', body: ['Rooms have every door on this board, and you may leave by any open door. A door with another token standing on it is blocked. Corridor squares hold one token. Rooms hold any number. You cannot re-enter the room you started the turn inside. Walking from one room to another goes out a door, along the corridor, and in another door. Study connects to Kitchen, and Lounge connects to Conservatory. Those passages replace the roll.'] },
        { id: 'suggest', heading: 'Suggestions', body: ['Suggest only in the room you occupy. The named suspect and weapon are moved there. Each other player, clockwise, must show one matching card if they have any. Only you see which card. An eliminated player can still show cards. If a suggestion moved you into a room, you may suggest there at the start of your next turn without moving, or you may leave. You cannot do both.'] },
        { id: 'accuse', heading: 'Accusations', body: ['An accusation can name any room. The right answer wins. A wrong one eliminates you from moving, but you still disprove. The envelope stays hidden until the case ends.'] },
        { id: 'controls', heading: 'Controls', body: ['After a roll, brass squares and rooms are in reach. A tide wash marks a secret-passage room before you roll; tap it to take the passage. The notepad marks cards you hold or have seen. Tap an unknown card to cross it out. Pass the device before cards are shown.'] },
    ],
};
