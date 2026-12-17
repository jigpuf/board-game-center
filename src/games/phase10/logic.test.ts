import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../../../board-game-center/lib/random.ts'
import {
  cardPoints,
  collectCards,
  createDeck,
  createPhase10,
  dealNextHand,
  discardCard,
  drawFromDeck,
  drawFromDiscard,
  explainLay,
  handPoints,
  hitChoices,
  layPhase,
  PHASES,
  phaseDetail,
  playHit,
  replaceWildCard,
  type Card,
  type Phase10State,
  type Suit,
} from '../../../board-game-center/games/phase10/logic.ts'

function deal(seed = 1, names = ['Ada', 'Bea']) {
  return createPhase10(names, mulberry32(seed))
}

function grab(state: Phase10State, predicate: (card: Card) => boolean): Card {
  const piles = [state.draw, state.discard, ...state.players.map((person) => person.hand)]
  for (const pile of piles) {
    const index = pile.findIndex(predicate)
    if (index >= 0) return pile.splice(index, 1)[0]!
  }
  throw new Error('card not found')
}

function number(state: Phase10State, suit: Suit, value: number) {
  return grab(state, (card) => card.type === 'number' && card.suit === suit && card.value === value)
}

function wild(state: Phase10State) {
  return grab(state, (card) => card.type === 'wild')
}

function skip(state: Phase10State) {
  return grab(state, (card) => card.type === 'skip')
}

function give(state: Phase10State, playerIndex: number, cards: Card[]) {
  const keep = new Set(cards.map((card) => card.id))
  const displaced = state.players[playerIndex]!.hand.filter((card) => !keep.has(card.id))
  state.draw.push(...displaced)
  state.players[playerIndex]!.hand = cards
}

function ready(state: Phase10State, playerIndex: number, cards: Card[]): Phase10State {
  give(state, playerIndex, cards)
  state.current = playerIndex
  state.stage = 'play'
  state.match = 'play'
  return state
}

describe('phase 10', () => {
  it('builds a 108-card deck and deals 10 to each player', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(108)
    expect(new Set(deck.map((card) => card.id)).size).toBe(108)
    expect(deck.filter((card) => card.type === 'number')).toHaveLength(96)
    expect(deck.filter((card) => card.type === 'wild')).toHaveLength(8)
    expect(deck.filter((card) => card.type === 'skip')).toHaveLength(4)

    const two = deal(3)
    expect(two.players.every((person) => person.hand.length === 10)).toBe(true)
    expect(two.discard).toHaveLength(1)
    expect(collectCards(two)).toHaveLength(108)

    const four = createPhase10(['A', 'B', 'C', 'D'], mulberry32(9))
    expect(four.players).toHaveLength(4)
    expect(collectCards(four)).toHaveLength(108)
    expect(four.stage).toBe('draw')
  })

  it('lists the ten phases in order', () => {
    expect(PHASES).toHaveLength(10)
    expect(phaseDetail(0)).toBe('set of 3 + set of 3')
    expect(phaseDetail(1)).toBe('set of 3 + run of 4')
    expect(phaseDetail(2)).toBe('set of 4 + run of 4')
    expect(phaseDetail(3)).toBe('run of 7')
    expect(phaseDetail(4)).toBe('run of 8')
    expect(phaseDetail(5)).toBe('run of 9')
    expect(phaseDetail(6)).toBe('set of 4 + set of 4')
    expect(phaseDetail(7)).toBe('7 of one color')
    expect(phaseDetail(8)).toBe('set of 5 + set of 2')
    expect(phaseDetail(9)).toBe('set of 5 + set of 3')
  })

  it('scores number cards, skips, and wilds', () => {
    const state = deal()
    expect(cardPoints(number(state, 'red', 9))).toBe(5)
    expect(cardPoints(number(state, 'blue', 10))).toBe(10)
    expect(cardPoints(number(state, 'green', 12))).toBe(10)
    expect(cardPoints(skip(state))).toBe(15)
    expect(cardPoints(wild(state))).toBe(25)
  })

  it('validates sets, runs, and skips', () => {
    const state = deal(8)
    const set = [number(state, 'red', 7), number(state, 'blue', 7), wild(state)]
    const run = [number(state, 'yellow', 3), wild(state), number(state, 'yellow', 5), number(state, 'yellow', 6)]
    const skipped = skip(state)
    const offNumber = number(state, 'green', 8)
    ready(state, 0, [...set, ...run, skipped, offNumber])
    state.players[0]!.phase = 1
    expect(
      explainLay(state, [{ cardIds: set.map((card) => card.id) }, { cardIds: run.map((card) => card.id) }]),
    ).toBeNull()
    expect(
      explainLay(state, [
        { cardIds: set.map((card) => card.id) },
        { cardIds: [run[0]!.id, run[2]!.id, run[3]!.id, skipped.id] },
      ]),
    ).toMatch(/skip/i)
    expect(
      explainLay(state, [
        { cardIds: [set[0]!.id, offNumber.id, set[2]!.id] },
        { cardIds: run.map((card) => card.id) },
      ]),
    ).toMatch(/set/i)
  })

  it('lays a phase, then allows hits and wild swaps only after that', () => {
    const state = deal(11)
    const set = [number(state, 'red', 4), number(state, 'yellow', 4), number(state, 'green', 4)]
    const run = [number(state, 'blue', 9), number(state, 'blue', 10), number(state, 'blue', 11), wild(state)]
    const extra = number(state, 'blue', 8)
    const replacement = number(state, 'blue', 12)
    ready(state, 0, [...set, ...run, extra, replacement])
    state.players[0]!.phase = 1
    expect(hitChoices(state, extra.id)).toEqual([])
    const before = structuredClone(state)
    const laid = layPhase(state, [
      { cardIds: set.map((card) => card.id) },
      { cardIds: run.map((card) => card.id) },
    ])
    expect(before.players[0]!.hand).toHaveLength(9)
    expect(laid.players[0]!.laidThisHand).toBe(true)
    expect(laid.players[0]!.hand.map((card) => card.id).sort()).toEqual([extra.id, replacement.id].sort())
    expect(layPhase(laid, [{ cardIds: [] }, { cardIds: [] }])).toBe(laid)

    const runGroup = laid.players[0]!.groups.find((group) => group.kind === 'run')!
    expect(hitChoices(laid, extra.id).find((choice) => choice.groupId === runGroup.id)?.runEnds).toEqual(['low'])
    const hit = playHit(laid, extra.id, runGroup.id, 'low')
    expect(hit.players[0]!.groups.find((group) => group.id === runGroup.id)?.cards[0]?.card.id).toBe(extra.id)

    const wildId = runGroup.cards.find((placed) => placed.card.type === 'wild')!.card.id
    const swapped = replaceWildCard(hit, replacement.id, runGroup.id, wildId)
    expect(swapped.players[0]!.hand.some((card) => card.id === wildId)).toBe(true)
    expect(swapped.players[0]!.hand.some((card) => card.id === replacement.id)).toBe(false)
  })

  it('does not draw a skip, skips the next player, and lets two players swing back', () => {
    const state = deal(2, ['Ada', 'Bea', 'Cam'])
    const top = skip(state)
    state.discard.push(top)
    state.stage = 'draw'
    expect(drawFromDiscard(state)).toBe(state)
    const drawn = drawFromDeck(state, mulberry32(1))
    expect(drawn.stage).toBe('play')
    expect(drawn.discard.at(-1)?.type).toBe('skip')

    const skipping = deal(6, ['Ada', 'Bea'])
    const skipCard = skip(skipping)
    const keeper = number(skipping, 'red', 1)
    ready(skipping, 0, [skipCard, keeper])
    const skipped = discardCard(skipping, skipCard.id)
    expect(skipped.current).toBe(0)
    expect(skipped.stage).toBe('draw')
    expect(skipped.notice).toMatch(/Bea/)
    expect(drawFromDiscard(skipped)).toBe(skipped)

    const trio = deal(7, ['Ada', 'Bea', 'Cam'])
    const skipTrio = skip(trio)
    ready(trio, 0, [skipTrio, number(trio, 'red', 2)])
    const after = discardCard(trio, skipTrio.id)
    expect(after.current).toBe(2)
  })

  it('ends the hand when a player goes out, advances only completed phases, and deals again', () => {
    const state = deal(5, ['Ada', 'Bea'])
    state.players[0]!.score = 10
    state.players[1]!.score = 20
    const ada = [
      number(state, 'red', 1),
      number(state, 'yellow', 1),
      number(state, 'blue', 1),
      number(state, 'red', 2),
      number(state, 'yellow', 2),
      number(state, 'blue', 2),
    ]
    const bea = [number(state, 'green', 12), skip(state), wild(state)]
    ready(state, 0, ada)
    give(state, 1, bea)
    const laid = layPhase(state, [
      { cardIds: ada.slice(0, 3).map((card) => card.id) },
      { cardIds: ada.slice(3).map((card) => card.id) },
    ])
    expect(laid.match).toBe('handEnd')
    expect(laid.wentOut).toBe(0)
    expect(laid.players[0]).toMatchObject({ phase: 1, score: 10, hand: [] })
    expect(laid.players[1]).toMatchObject({ phase: 0, score: 20 + handPoints(bea) })
    expect(laid.summary?.rows[1]?.advanced).toBe(false)

    const next = dealNextHand(laid, mulberry32(4))
    expect(next.match).toBe('play')
    expect(next.hand).toBe(2)
    expect(next.current).toBe(1)
    expect(next.players[0]!.phase).toBe(1)
    expect(collectCards(next)).toHaveLength(108)
    expect(dealNextHand(next)).toBe(next)
  })

  it('crowns the low score when more than one player completes phase 10', () => {
    const clean = deal(13)
    clean.players[0]!.phase = 9
    clean.players[1]!.phase = 9
    clean.players[0]!.score = 40
    clean.players[1]!.score = 0
    const fives = [
      number(clean, 'red', 8),
      number(clean, 'yellow', 8),
      number(clean, 'blue', 8),
      number(clean, 'green', 8),
      wild(clean),
    ]
    const threes = [number(clean, 'red', 2), number(clean, 'blue', 2), number(clean, 'green', 2)]
    ready(clean, 0, [...fives, ...threes])
    clean.players[1]!.laidThisHand = true
    clean.players[1]!.hand = [wild(clean)]
    const over = layPhase(clean, [
      { cardIds: fives.map((card) => card.id) },
      { cardIds: threes.map((card) => card.id) },
    ])
    expect(over.match).toBe('gameEnd')
    expect(over.winners).toEqual([1])
    expect(over.players[1]!.score).toBe(25)
  })

  it('recycles the discard pile without drawing away its top card', () => {
    const state = deal(15)
    const top = state.discard.at(-1)!
    const buried = state.draw.splice(0, state.draw.length)
    state.discard = [...buried, top]
    state.draw = []
    const drawn = drawFromDeck(state, () => 0)
    expect(drawn.stage).toBe('play')
    expect(drawn.discard.at(-1)?.id).toBe(top.id)
    expect(drawn.players[0]!.hand).toHaveLength(11)
    expect(collectCards(drawn)).toHaveLength(108)
  })

  it('refuses a phase before the draw', () => {
    const state = deal()
    expect(explainLay(state, [{ cardIds: [] }, { cardIds: [] }])).toMatch(/draw/i)
    expect(discardCard(state, state.players[0]!.hand[0]!.id)).toBe(state)
  })
})
