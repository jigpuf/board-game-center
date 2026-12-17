import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../../../board-game-center/lib/random.ts'
import {
  classicMap,
  continentBonus,
  generateMap,
  neighborsOf,
  SIZE_COUNT,
  type MapData,
} from '../../../board-game-center/games/risk/map.ts'
import {
  attack,
  autoResolve,
  beginAttack,
  compareDice,
  createRisk,
  endTurn,
  fortify,
  isSet,
  occupy,
  placeArmy,
  reinforcement,
  startingArmies,
  tradeCards,
  tradeValue,
  type RiskState,
} from '../../../board-game-center/games/risk/logic.ts'

function connected(map: MapData): boolean {
  const seen = new Set<string>([map.territories[0]!.id])
  const queue = [map.territories[0]!.id]
  while (queue.length > 0) {
    const current = queue.pop()!
    for (const next of neighborsOf(map, current)) {
      if (seen.has(next)) continue
      seen.add(next)
      queue.push(next)
    }
  }
  return seen.size === map.territories.length
}

function contiguous(map: MapData): boolean {
  return map.continents.every((continent) => {
    const members = map.territories.filter((territory) => territory.continent === continent.id).map((territory) => territory.id)
    if (members.length === 0) return false
    const seen = new Set<string>([members[0]!])
    const queue = [members[0]!]
    while (queue.length > 0) {
      const current = queue.pop()!
      for (const next of neighborsOf(map, current, 'land')) {
        if (!members.includes(next) || seen.has(next)) continue
        seen.add(next)
        queue.push(next)
      }
    }
    return seen.size === members.length
  })
}

describe('risk maps', () => {
  it('keeps the classic continents contiguous and on the standard borders', () => {
    expect(classicMap.territories).toHaveLength(42)
    expect(classicMap.continents.find((continent) => continent.id === 'as')!.bonus).toBe(7)
    expect(classicMap.continents.find((continent) => continent.id === 'na')!.bonus).toBe(5)
    expect(neighborsOf(classicMap, 'alaska').sort()).toEqual(['alberta', 'kamchatka', 'northwest'])
    expect(neighborsOf(classicMap, 'japan').sort()).toEqual(['kamchatka', 'mongolia'])
    expect(neighborsOf(classicMap, 'ukraine').sort()).toEqual(['afghanistan', 'middleeast', 'northern', 'scandinavia', 'southern', 'ural'])
    expect(connected(classicMap)).toBe(true)
    expect(contiguous(classicMap)).toBe(true)
    expect(classicMap.territories.every((territory) => territory.d.startsWith('M') && territory.name.length > 0)).toBe(true)
  })

  it('builds a connected seeded map and repeats it from the same seed', () => {
    for (const size of ['small', 'medium', 'large'] as const) {
      const map = generateMap(7, size, 4)
      expect(map.territories, size).toHaveLength(SIZE_COUNT[size])
      expect(map.continents.length).toBeGreaterThanOrEqual(3)
      expect(connected(map)).toBe(true)
      expect(contiguous(map)).toBe(true)
      expect(new Set(map.territories.map((territory) => territory.name)).size).toBe(map.territories.length)
      for (const continent of map.continents) {
        const members = map.territories.filter((territory) => territory.continent === continent.id).length
        const borders = map.links.filter((link) => {
          const left = map.territories.find((territory) => territory.id === link.a)!.continent === continent.id
          const right = map.territories.find((territory) => territory.id === link.b)!.continent === continent.id
          return left !== right
        }).length
        expect(continent.bonus).toBe(continentBonus(members, borders))
      }
    }
    const again = generateMap(7, 'medium', 4)
    const other = generateMap(8, 'medium', 4)
    expect(again.territories.map((territory) => territory.name)).toEqual(generateMap(7, 'medium', 4).territories.map((territory) => territory.name))
    expect(again.links).toEqual(generateMap(7, 'medium', 4).links)
    expect(again.territories.map((territory) => territory.name)).not.toEqual(other.territories.map((territory) => territory.name))
  })

  it('scales a continent bonus with size and borders', () => {
    expect(continentBonus(12, 8)).toBe(Math.max(2, Math.round(12 * 0.5 + 8 * 0.25)))
    expect(continentBonus(1, 0)).toBe(2)
    expect(tradeValue(0)).toBe(4)
    expect(tradeValue(5)).toBe(15)
    expect(tradeValue(6)).toBe(20)
    expect(tradeValue(7)).toBe(25)
  })
})

describe('risk rules', () => {
  it('deals the standard armies and lets the defender win ties', () => {
    expect(startingArmies(3)).toBe(35)
    expect(startingArmies(6)).toBe(20)
    expect(startingArmies(2)).toBe(40)
    const state = createRisk(['Ada', 'Bea', 'Cam'], classicMap, mulberry32(1))
    const total = Object.values(state.armies).reduce((sum, value) => sum + value, 0) + state.reserve.reduce((sum, value) => sum + value, 0)
    expect(total).toBe(35 * 3)
    expect(state.neutral).toBeNull()
    const pair = createRisk(['Ada', 'Bea'], classicMap, mulberry32(2))
    expect(pair.names).toEqual(['Ada', 'Bea', 'Neutral'])
    expect(pair.neutral).toBe(2)
    expect(compareDice([6, 5], [6, 5])).toEqual({ attackerLosses: 2, defenderLosses: 0 })
    expect(compareDice([6, 4, 1], [5, 1])).toEqual({ attackerLosses: 0, defenderLosses: 2 })
  })

  it('reinforces from territories and continents, then attacks and fortifies', () => {
    let state = battle(['Ada', 'Bea', 'Cam'])
    state.owner = Object.fromEntries(classicMap.territories.map((territory) => [territory.id, territory.continent === 'sa' ? 0 : 1]))
    state.owner.venezuela = 0
    state.owner.peru = 0
    state.owner.brazil = 0
    state.owner.argentina = 0
    for (const territory of classicMap.territories) state.armies[territory.id] = state.owner[territory.id] === 0 ? 1 : 1
    state.armies.brazil = 8
    state.armies.nafrica = 1
    state.phase = 'reinforce'
    state.current = 0
    state.toPlace = 0
    expect(reinforcement(state, 0)).toBe(Math.max(3, Math.floor(4 / 3)) + 2)
    state.cards[0] = [
      { id: 'a', kind: 'infantry', territoryId: 'brazil' },
      { id: 'b', kind: 'infantry', territoryId: null },
      { id: 'c', kind: 'infantry', territoryId: 'peru' },
    ]
    const traded = tradeCards(state, ['a', 'b', 'c'])
    expect(traded.ok).toBe(true)
    if (traded.ok === false) return
    expect(traded.state.toPlace).toBe(4)
    expect(traded.state.armies.brazil).toBe(10)
    expect(isSet(traded.state.cards[0]!)).toBe(false)
    const ready = placeUntilDone(traded.state)
    const started = beginAttack(ready)
    expect(started.ok).toBe(true)
    if (started.ok === false) return
    const faces = [6, 6, 6, 1].map((face) => (face - 0.5) / 6)
    let roll = 0
    const fought = attack(started.state, 'brazil', 'nafrica', () => faces[roll++] ?? 0.99)
    expect(fought.ok).toBe(true)
    if (fought.ok === false) return
    expect(fought.state.phase).toBe('occupy')
    expect(fought.state.owner.nafrica).toBe(0)
    const moved = occupy(fought.state, fought.state.occupy!.min)
    expect(moved.ok).toBe(true)
    if (moved.ok === false) return
    const fort = fortify({ ...moved.state, phase: 'fortify' }, 'venezuela', 'argentina', 1)
    expect(fort.ok).toBe(false)
    moved.state.armies.venezuela = 3
    const across = fortify({ ...moved.state, phase: 'fortify' }, 'venezuela', 'argentina', 2)
    expect(across.ok).toBe(true)
    const blocked = fortify({ ...moved.state, phase: 'fortify' }, 'brazil', 'greenland', 1)
    expect(blocked.ok).toBe(false)
  })

  it('resolves a fight, takes cards from an eliminated player, and wins the map', () => {
    const state = battle(['Ada', 'Bea'])
    state.names = ['Ada', 'Bea']
    state.neutral = null
    state.colors = state.colors.slice(0, 2)
    for (const territory of classicMap.territories) {
      state.owner[territory.id] = territory.id === 'argentina' ? 1 : 0
      state.armies[territory.id] = territory.id === 'brazil' ? 12 : 1
    }
    state.armies.argentina = 2
    state.cards[1] = [{ id: 'spoiled', kind: 'cavalry', territoryId: 'argentina' }]
    state.phase = 'attack'
    state.current = 0
    let roll = 0
    const resolved = autoResolve(state, 'brazil', 'argentina', () => {
      const face = roll % 5 < 3 ? 6 : 1
      roll += 1
      return (face - 0.5) / 6
    })
    expect(resolved.ok).toBe(true)
    if (resolved.ok === false) return
    expect(resolved.state.owner.argentina).toBe(0)
    expect(resolved.state.cards[0]!.some((card) => card.id === 'spoiled')).toBe(true)
    expect(resolved.state.phase).toBe('over')
    expect(resolved.state.winners).toEqual([0])
    expect(endTurn({ ...state, phase: 'occupy' }).ok).toBe(false)
  })
})

function battle(names: string[]): RiskState {
  const state = createRisk(names, classicMap, mulberry32(4))
  state.phase = 'attack'
  state.toPlace = 0
  state.tradeLimit = 99
  state.reserve = state.reserve.map(() => 0)
  return state
}

function placeUntilDone(state: RiskState): RiskState {
  let current = state
  let guard = 0
  while (current.toPlace > 0 && guard < 40) {
    const result = placeArmy(current, 'brazil')
    if (result.ok === false) throw new Error(result.reason)
    current = result.state
    guard += 1
  }
  return current
}
