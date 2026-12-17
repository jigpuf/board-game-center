// Generated from board-game-center/games/catan/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const catanManual = {
    title: 'Catan',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Reach 10 victory points on your own turn.'] },
        { id: 'setup', heading: 'Setup', body: ['Two to four players use the same rules. The island, numbers, and harbors are dealt at random, keeping 6s and 8s apart when the layout allows. Place a settlement and a road in snake order. Only the second settlement pays starting resources.'] },
        { id: 'turn', heading: 'A turn', body: ['Roll both dice. A number pays every settlement on that hex one card and every city two, unless the robber is there or the bank cannot cover the whole payout. Then build, buy, and trade. End the turn when you are finished.'] },
        { id: 'robber', heading: 'The robber', body: ['A seven makes anyone with more than seven cards discard half, rounded down. Move the robber to a new hex and steal one random card from a player on it.'] },
        { id: 'build', heading: 'Building', body: ['Roads cost lumber and brick. Settlements cost lumber, brick, wool, and grain, must sit on your road, and stay two intersections from any building. Cities cost two grain and three ore and return the settlement to your supply.'] },
        { id: 'cards', heading: 'Development cards', body: ['The deck is 14 knights, 5 victory points, 2 road building, 2 year of plenty, and 2 monopoly. You cannot play a card on the turn you bought it, and only one non-point card per turn. Victory points stay hidden and count at once. A knight may be played before you roll.'] },
        { id: 'trade', heading: 'Trade and awards', body: ['Trade 4:1 with the bank, 3:1 at a general harbor, or 2:1 at a matching harbor. Players may trade resources on the builder’s turn. Longest road of at least 5 and largest army of at least 3 are worth 2 each.'] },
        { id: 'controls', heading: 'Controls', body: ['Hands stay behind the pass screen. Tap the board to place the piece you selected. Restart deals a new island.'] },
    ],
};
