// Generated from board-game-center/games/phase10/manual.ts. Edit that file, then run node scripts/build-cra-dropin.mjs.
export const phase10Manual = {
    title: 'Phase 10',
    sections: [
        { id: 'goal', heading: 'Goal', body: ['Finish all ten phases. If several players finish Phase 10 on the same hand, the lowest score wins. An exact tie is shared.'] },
        { id: 'setup', heading: 'Setup', body: ['Two to four players. The deck has 108 cards. Deal ten each. Hands stay hidden behind the pass screen.'] },
        { id: 'turn', heading: 'A turn', body: ['Draw one card, optionally lay your whole phase, hit laid phases, then discard. You can hit only after you have laid yours, including your own phase.'] },
        { id: 'phases', heading: 'The phases', body: ['In order: two sets of 3; set of 3 plus run of 4; set of 4 plus run of 4; run of 7; run of 8; run of 9; two sets of 4; seven of one color; set of 5 plus set of 2; set of 5 plus set of 3. A set is one number. A run is consecutive numbers of one color and does not wrap.'] },
        { id: 'cards', heading: 'Special cards', body: ['Wilds fill a set or a run. A natural card can replace a wild, and the wild returns to your hand. Skip cannot be drawn from the discard or laid in a phase. Discarding a skip skips the next player. With two players, you go again.'] },
        { id: 'score', heading: 'Scoring', body: ['The hand ends when a player plays their last card. Leftover cards score against you: 1–9 are 5, 10–12 are 10, Skip is 15, Wild is 25. Only players who laid their phase advance. The deck is reshuffled when it runs out.'] },
        { id: 'controls', heading: 'Controls', body: ['Pass the device before a hand is shown. Tap cards to select them, then lay, hit, or discard. Restart deals a new hand.'] },
    ],
};
