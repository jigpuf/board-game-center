import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../../../board-game-center/lib/random.ts'
import { deckFor, GUILDS, type CardDef } from '../../../board-game-center/games/seven-wonders/cards.ts'
import {
  bestScience,
  canBuild,
  canPay,
  conflicts,
  createSeven,
  sciencePoints,
} from '../../../board-game-center/games/seven-wonders/logic.ts'

function card(partial: Partial<CardDef> & Pick<CardDef, 'id' | 'name'>): CardDef {
  return {
    age: 1,
    kind: 'raw',
    min: 3,
    cost: [],
    coins: 0,
    give: [],
    either: [],
    vp: 0,
    purse: 0,
    shields: 0,
    ...partial,
  }
}

describe('7 wonders', () => {
  it('deals seven cards a player, with guilds only in age III', () => {
    for (const players of [3, 4, 5, 6, 7]) {
      expect(deckFor(1, players)).toHaveLength(players * 7)
      expect(deckFor(2, players)).toHaveLength(players * 7)
      expect(deckFor(3, players).length + players + 2).toBe(players * 7)
    }
    expect(GUILDS.length).toBeGreaterThanOrEqual(9)
    const state = createSeven(['Ada', 'Bea', 'Cam'], [true, true, true], mulberry32(1))
    expect(state.hands.every((hand) => hand.length === 7)).toBe(true)
    expect(state.seats.every((seat) => seat.coins === 3)).toBe(true)
  })

  it('pays with either-or production, neighbor trades, and discounts', () => {
    const state = createSeven(['Ada', 'Bea', 'Cam'], [true, true, true], mulberry32(2))
    for (const seat of state.seats) seat.wonder = { ...seat.wonder, resource: 'glass' }
    state.seats[0]!.built = [card({ id: 'mix', name: 'Mix', either: ['wood', 'clay'] })]
    expect(canPay(state, 0, ['wood'], 0).ok).toBe(true)
    expect(canPay(state, 0, ['wood', 'clay'], 0).ok).toBe(false)
    state.seats[0]!.built = []
    state.seats[1]!.built = [card({ id: 'yard', name: 'Yard', give: ['wood'] })]
    const full = canPay(state, 0, ['wood'], 0)
    expect(full.ok).toBe(true)
    if (full.ok === false) return
    expect(full.payment.coins).toBe(2)
    state.seats[0]!.east = true
    const cheap = canPay(state, 0, ['wood'], 0)
    expect(cheap.ok).toBe(true)
    if (cheap.ok === false) return
    expect(cheap.payment.coins).toBe(1)
    state.seats[0]!.coins = 0
    expect(canPay(state, 0, ['wood'], 0).ok).toBe(false)
  })

  it('builds for free along a chain and scores military and wild science', () => {
    const state = createSeven(['Ada', 'Bea', 'Cam'], [true, true, true], mulberry32(3))
    state.seats[0]!.built = [card({ id: 'bath', name: 'Bath', to: 'baths' })]
    const chained = card({ id: 'span', name: 'Span', from: 'baths', cost: ['stone', 'stone', 'stone'], kind: 'civil', vp: 5 })
    const built = canBuild(state, 0, chained)
    expect(built.ok).toBe(true)
    if (built.ok === false) return
    expect(built.payment.coins).toBe(0)
    state.seats[0]!.shields = 3
    state.seats[1]!.shields = 1
    state.seats[2]!.shields = 4
    state.age = 2
    conflicts(state)
    expect(state.seats[0]!.military).toBe(3 - 1)
    expect(state.seats[0]!.defeats).toBe(1)
    state.seats[0]!.scienceWilds = 1
    state.seats[0]!.built.push(
      card({ id: 'c', name: 'C', kind: 'science', science: 'compass' }),
      card({ id: 'g', name: 'G', kind: 'science', science: 'gear' }),
    )
    expect(sciencePoints(state, 0)).toBe(bestScience([1, 1, 0], 1))
    expect(bestScience([1, 1, 0], 1)).toBe(10)
  })
})
