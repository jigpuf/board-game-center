import type { Manual } from '../../manual'

export const sevenWondersManual: Manual = {
  title: '7 Wonders',
  sections: [
    { id: 'goal', heading: 'Goal', body: ['Finish three ages with the highest score. If scores tie, the larger treasury wins.'] },
    { id: 'setup', heading: 'Setup', body: ['Three to seven players. Each city starts with 3 coins and one wonder board, side A or B, dealt at random. Seats you leave unnamed are played by the table. Each age deals 7 cards a player. Age III also mixes in two guilds more than the number of players. Cards marked for larger tables are left out of smaller games.'] },
    { id: 'turn', heading: 'A turn', body: ['Everyone chooses at once, but this screen asks one city at a time and hides the other hands. Build the card, tuck it under the next wonder stage, or discard it for 3 coins. When every city has chosen, the choices happen together. Hands then pass left in Ages I and III and right in Age II. The last card of each hand is discarded.'] },
    { id: 'pay', heading: 'Paying', body: ['Brown and gray cards, and the wonder’s own resource, can be used once each time you pay. An either-or card covers only one of its resources. Missing resources can be bought from a neighbor for 2 coins, or 1 if a Dawn Market, Dusk Market, Goods Bazaar, or Timber Gate discount applies. A chain from a card you already built is free. Timber Gate’s free build, once a side has it, waives one card’s cost once per age.'] },
    { id: 'war', heading: 'Conflicts', body: ['At the end of each age, compare shields with each neighbor. A win scores 1, then 3, then 5. A loss is always −1. A tie is nothing.'] },
    { id: 'wonders', heading: 'Wonder effects', body: ['Quarry Crown scores victory points. Harbor Shield adds shields. Glass Atelier and some stages let you produce a resource of your choice. Script Hall pays coins. Clay Spire can grant a wild science symbol, and side B may play the seventh card of an age. Loom Port builds a card from the discard for free. Timber Gate side A builds one card free once an age. Timber Gate side B copies the best neighboring guild at the end.'] },
    { id: 'score', heading: 'Scoring', body: ['Add military points, 1 point per 3 coins, wonder points, blue civilian cards, yellow commercial cards, guilds, and science. Each science symbol scores its count squared, plus 7 for every set of compass, gear, and tablet. Wild science symbols are assigned to the highest total.'] },
    { id: 'controls', heading: 'Controls', body: ['Pass the device before a hand is shown. Playable cards are highlighted. Build shows the cheapest neighbor purchase when a trade is required. Wonder and Discard are on each card. The end table breaks the score into military, coins, wonders, civilian, commercial, guilds, and science.'] },
  ],
}
