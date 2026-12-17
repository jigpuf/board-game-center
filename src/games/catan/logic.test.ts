import { describe, expect, it } from 'vitest'
import { mulberry32, type Rng } from '../../../board-game-center/lib/random.ts'
import {
  acceptTrade,
  bankRate,
  bankTrade,
  buildCity,
  buildRoad,
  buildSettlement,
  buyDevelopment,
  createCatan,
  declineTrade,
  discardResources,
  endTurn,
  legalCityVertices,
  legalRoadEdges,
  legalSettlementVertices,
  legalSetupRoads,
  legalSetupSettlements,
  longestRoadLength,
  moveRobber,
  offerTrade,
  pile,
  pileTotal,
  placeFreeRoad,
  placeSetupRoad,
  placeSetupSettlement,
  playKnight,
  playMonopoly,
  playRoadBuilding,
  playYearOfPlenty,
  robberVictims,
  rollDice,
  totalScore,
  type CatanState,
  type Resource,
} from '../../../board-game-center/games/catan/logic.ts'

function dice(first: number, second: number, extra = 0.1): Rng {
  const values = [(first - 0.5) / 6, (second - 0.5) / 6, extra]
  let index = 0
  return () => values[index++] ?? extra
}

function must<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  expect(result.ok).toBe(true)
  if (!result.ok) throw new Error('expected a legal action')
  return result as Extract<T, { ok: true }>
}

function finishSetup(state: CatanState): CatanState {
  let current = state
  while (current.phase === 'setup-settlement' || current.phase === 'setup-road') {
    if (current.phase === 'setup-settlement') {
      const vertex = legalSetupSettlements(current)[0]
      expect(vertex).toBeTypeOf('number')
      current = must(placeSetupSettlement(current, vertex!)).state
    } else {
      const edge = legalSetupRoads(current)[0]
      expect(edge).toBeTypeOf('number')
      current = must(placeSetupRoad(current, edge!)).state
    }
  }
  return current
}

describe('catan', () => {
  it('builds an island with tokens, a desert robber, and nine harbors', () => {
    const state = createCatan(['Ada', 'Bea', 'Cal'], mulberry32(3))
    expect(state.board.hexes).toHaveLength(19)
    expect(state.board.vertices).toHaveLength(54)
    expect(state.board.edges).toHaveLength(72)
    const terrains = state.board.hexes.map((hex) => hex.terrain)
    expect(terrains.filter((terrain) => terrain === 'lumber')).toHaveLength(4)
    expect(terrains.filter((terrain) => terrain === 'brick')).toHaveLength(3)
    expect(terrains.filter((terrain) => terrain === 'wool')).toHaveLength(4)
    expect(terrains.filter((terrain) => terrain === 'grain')).toHaveLength(4)
    expect(terrains.filter((terrain) => terrain === 'ore')).toHaveLength(3)
    expect(terrains.filter((terrain) => terrain === 'desert')).toHaveLength(1)
    const numbers = state.board.hexes.flatMap((hex) => (hex.number === null ? [] : [hex.number]))
    expect(numbers).toHaveLength(18)
    expect(numbers.filter((number) => number === 6 || number === 8)).toHaveLength(4)
    const desert = state.board.hexes.find((hex) => hex.terrain === 'desert')!
    expect(desert.number).toBeNull()
    expect(state.robber).toBe(desert.id)
    expect(state.board.harbors).toHaveLength(9)
    expect(new Set(state.board.harbors.map((harbor) => harbor.edgeId)).size).toBe(9)
    expect(state.board.harbors.filter((harbor) => harbor.kind === '3:1')).toHaveLength(4)
    for (const resource of ['lumber', 'brick', 'wool', 'grain', 'ore'] as const) {
      expect(state.board.harbors.filter((harbor) => harbor.kind === resource)).toHaveLength(1)
    }
    const reds = state.board.hexes.filter((hex) => hex.number === 6 || hex.number === 8)
    for (const hex of reds) {
      for (const other of reds) {
        if (other.id === hex.id) continue
        const distance = (Math.abs(hex.q - other.q) + Math.abs(hex.r - other.r) + Math.abs(hex.q + hex.r - other.q - other.r)) / 2
        expect(distance).toBeGreaterThan(1)
      }
    }
  })

  it('places in snake order and pays the second settlement only', () => {
    let state = createCatan(['Ada', 'Bea', 'Cal'], mulberry32(5))
    expect(state.setupOrder).toEqual([0, 1, 2, 2, 1, 0])
    const granted: number[] = []
    let firstVertex: number | null = null
    while (state.phase === 'setup-settlement' || state.phase === 'setup-road') {
      if (state.phase === 'setup-settlement') {
        const player = state.current
        const before = pileTotal(state.players[player]!.resources)
        const vertex = legalSetupSettlements(state)[0]!
        if (firstVertex === null) firstVertex = vertex
        state = must(placeSetupSettlement(state, vertex)).state
        granted.push(pileTotal(state.players[player]!.resources) - before)
      } else {
        state = must(placeSetupRoad(state, legalSetupRoads(state)[0]!)).state
        if (state.setupStep === 1 && firstVertex !== null) {
          const blocked = state.board.vertices[firstVertex]!.neighborIds[0]!
          expect(legalSetupSettlements(state)).not.toContain(blocked)
          expect(placeSetupSettlement(state, blocked).ok).toBe(false)
        }
      }
    }
    expect(granted.slice(0, 3).every((amount) => amount === 0)).toBe(true)
    expect(granted.slice(3).some((amount) => amount > 0)).toBe(true)
    expect(state.phase).toBe('roll')
    expect(state.current).toBe(0)
    expect(pileTotal(state.bank)).toBeLessThan(95)
  })

  it('produces for settlements and cities, skips the robber, and withholds a short bank', () => {
    let state = finishSetup(createCatan(['Ada', 'Bea', 'Cal'], mulberry32(8)))
    const building = state.buildings.findIndex((item) => item?.kind === 'settlement')
    const hex = state.board.hexes.find((item) => item.number && item.vertexIds.includes(building) && item.terrain !== 'desert')!
    state = structuredClone(state)
    state.buildings[building] = { player: 0, kind: 'city' }
    state.robber = state.board.hexes.find((item) => item.id !== hex.id)!.id
    const before = state.players[0]!.resources[hex.terrain as Resource]
    state = must(rollDice(state, dice(Math.ceil(hex.number! / 2), hex.number! - Math.ceil(hex.number! / 2)))).state
    expect(state.players[0]!.resources[hex.terrain as Resource]).toBeGreaterThan(before)

    state = structuredClone(state)
    state.phase = 'roll'
    state.dice = null
    state.bank[hex.terrain as Resource] = 0
    const stalled = state.players[0]!.resources[hex.terrain as Resource]
    state = must(rollDice(state, dice(Math.ceil(hex.number! / 2), hex.number! - Math.ceil(hex.number! / 2)))).state
    expect(state.players[0]!.resources[hex.terrain as Resource]).toBe(stalled)
  })

  it('discards half rounded down on a 7, then steals from the chosen neighbor', () => {
    let state = finishSetup(createCatan(['Ada', 'Bea', 'Cal'], mulberry32(9)))
    state = structuredClone(state)
    state.players[0]!.resources = pile({ lumber: 8 })
    state.players[1]!.resources = pile({ brick: 1 })
    state = must(rollDice(state, dice(3, 4))).state
    expect(state.phase).toBe('discard')
    expect(state.discardQueue[0]).toEqual({ player: 0, need: 4 })
    expect(discardResources(state, pile({ lumber: 3 })).ok).toBe(false)
    state = must(discardResources(state, pile({ lumber: 4 }))).state
    expect(pileTotal(state.players[0]!.resources)).toBe(4)
    expect(state.phase).toBe('robber')
    const hex = state.board.hexes.find((item) => robberVictims(state, item.id).includes(1) && item.id !== state.robber)!
    const before = pileTotal(state.players[0]!.resources)
    state = must(moveRobber(state, hex.id, 1, () => 0)).state
    expect(pileTotal(state.players[1]!.resources)).toBe(0)
    expect(pileTotal(state.players[0]!.resources)).toBe(before + 1)
    expect(state.phase).toBe('action')
  })

  it('charges building costs, returns a settlement when a city is built, and blocks a broken road', () => {
    let state = finishSetup(createCatan(['Ada', 'Bea', 'Cal'], mulberry32(11)))
    state = structuredClone(state)
    state.phase = 'action'
    state.players[0]!.resources = pile({ lumber: 4, brick: 4, wool: 2, grain: 4, ore: 6 })
    const road = legalRoadEdges(state)[0]
    expect(road).toBeTypeOf('number')
    const broke = structuredClone(state)
    broke.players[0]!.resources = pile()
    expect(buildRoad(broke, road!).ok).toBe(false)
    state = must(buildRoad(state, road!)).state
    expect(state.players[0]!.resources.lumber).toBe(3)
    const settlement = legalSettlementVertices(state)[0]
    if (settlement !== undefined) {
      state = must(buildSettlement(state, settlement)).state
      expect(state.players[0]!.settlementsLeft).toBe(2)
    }
    const owned = state.buildings.findIndex((item) => item?.player === 0 && item.kind === 'settlement')
    state.players[0]!.resources = pile({ grain: 2, ore: 3 })
    state = must(buildCity(state, owned)).state
    expect(state.buildings[owned]?.kind).toBe('city')
    expect(state.players[0]!.settlementsLeft).toBe((settlement !== undefined ? 2 : 3) + 1 - 0)
    expect(legalCityVertices({ ...state, phase: 'action' })).not.toContain(owned)

    const line = connectedEdges(state, 5)
    const blocked = structuredClone(state)
    blocked.roads = blocked.roads.map(() => null)
    blocked.buildings = blocked.buildings.map(() => null)
    for (const edgeId of line) blocked.roads[edgeId] = 0
    const left = state.board.edges[line[2]!]!.vertexIds
    const right = state.board.edges[line[3]!]!.vertexIds
    const middle = left.find((vertex) => right.includes(vertex))!
    expect(longestRoadLength(blocked, 0)).toBeGreaterThanOrEqual(5)
    blocked.buildings[middle] = { player: 1, kind: 'settlement' }
    expect(longestRoadLength(blocked, 0)).toBeLessThan(5)
  })

  it('holds development cards until the next turn and resolves knights, plenty, monopoly, and road building', () => {
    let state = finishSetup(createCatan(['Ada', 'Bea', 'Cal'], mulberry32(13)))
    state = structuredClone(state)
    state.players[0]!.resources = pile({ wool: 3, grain: 3, ore: 3, lumber: 2, brick: 2 })
    state = must(rollDice(state, dice(1, 2))).state
    state = must(buyDevelopment(state)).state
    const bought = state.players[0]!.devCards[0]!
    expect(playKnight(state, bought.id).ok).toBe(false)
    state = must(endTurn(state)).state
    state = must(rollDice(state, dice(1, 2))).state
    state = must(endTurn(state)).state
    state = must(rollDice(state, dice(1, 2))).state
    state = must(endTurn(state)).state
    expect(state.current).toBe(0)
    const card = state.players[0]!.devCards[0]!
    state.players[0]!.devCards = [{ ...card, kind: 'knight' }]
    state = must(playKnight(state, card.id)).state
    expect(state.phase).toBe('robber')
    expect(state.players[0]!.knightsPlayed).toBe(1)

    state.phase = 'action'
    state.devPlayed = false
    state.players[0]!.devCards = [{ id: 50, kind: 'year-of-plenty', boughtThisTurn: false }]
    state.bank = pile({ lumber: 2, brick: 2, wool: 2, grain: 2, ore: 2 })
    state.players[0]!.resources = pile()
    state = must(playYearOfPlenty(state, 50, 'ore', 'ore')).state
    expect(state.players[0]!.resources.ore).toBe(2)

    state.devPlayed = false
    state.players[0]!.devCards = [{ id: 51, kind: 'monopoly', boughtThisTurn: false }]
    state.players[1]!.resources = pile({ wool: 2 })
    state.players[2]!.resources = pile({ wool: 1 })
    state = must(playMonopoly(state, 51, 'wool')).state
    expect(state.players[0]!.resources.wool).toBe(3)
    expect(state.players[1]!.resources.wool).toBe(0)

    state.devPlayed = false
    state.players[0]!.devCards = [{ id: 52, kind: 'road-building', boughtThisTurn: false }]
    state.players[0]!.resources = pile()
    state = must(playRoadBuilding(state, 52)).state
    if (state.phase === 'free-roads') {
      const edge = state.board.edges.findIndex((edge, index) => state.roads[index] === null && edge.vertexIds.some((vertex) => state.board.vertices[vertex]!.edgeIds.some((id) => state.roads[id] === 0)))
      expect(edge).toBeGreaterThanOrEqual(0)
      state = must(placeFreeRoad(state, edge)).state
      expect(state.players[0]!.resources.lumber).toBe(0)
    }
  })

  it('trades at harbor rates and between players, and wins on your own turn at 10', () => {
    let state = finishSetup(createCatan(['Ada', 'Bea', 'Cal'], mulberry32(15)))
    state = structuredClone(state)
    state.phase = 'action'
    expect(bankRate(state, 0, 'lumber')).toBe(4)
    const harbor = state.board.harbors.find((item) => item.kind === 'lumber')!
    state.buildings[harbor.vertexIds[0]] = { player: 0, kind: 'settlement' }
    expect(bankRate(state, 0, 'lumber')).toBe(2)
    expect(bankRate(state, 0, 'ore')).toBe(4)
    state.players[0]!.resources = pile({ lumber: 2 })
    state.bank.brick = 5
    state = must(bankTrade(state, 'lumber', 'brick')).state
    expect(state.players[0]!.resources.brick).toBe(1)
    expect(bankTrade(state, 'lumber', 'brick').ok).toBe(false)

    state.players[0]!.resources = pile({ lumber: 2 })
    state.players[1]!.resources = pile({ ore: 1 })
    state = must(offerTrade(state, 1, pile({ lumber: 2 }), pile({ ore: 1 }))).state
    expect(state.viewer).toBe(1)
    expect(declineTrade(state).ok).toBe(true)
    state = must(offerTrade(must(declineTrade(state)).state, 1, pile({ lumber: 2 }), pile({ ore: 1 }))).state
    state = must(acceptTrade(state)).state
    expect(state.players[0]!.resources.ore).toBe(1)
    expect(state.players[1]!.resources.lumber).toBe(2)
    expect(offerTrade(state, 1, pile(), pile({ ore: 1 })).ok).toBe(false)

    state.players[1]!.devCards = Array.from({ length: 8 }, (_, id) => ({ id, kind: 'victory-point' as const, boughtThisTurn: false }))
    state = must(endTurn(state)).state
    expect(state.winner).toBe(1)
    expect(state.phase).toBe('over')
    expect(totalScore(state, 1)).toBeGreaterThanOrEqual(10)
  })
})

function connectedEdges(state: CatanState, count: number): number[] {
  const walk = (vertexId: number, usedEdges: Set<number>, usedVertices: Set<number>, path: number[]): number[] | null => {
    if (path.length === count) return [...path]
    for (const edgeId of state.board.vertices[vertexId]!.edgeIds) {
      if (usedEdges.has(edgeId)) continue
      const edge = state.board.edges[edgeId]!
      const next = edge.vertexIds[0] === vertexId ? edge.vertexIds[1] : edge.vertexIds[0]
      if (usedVertices.has(next)) continue
      usedEdges.add(edgeId)
      usedVertices.add(next)
      path.push(edgeId)
      const found = walk(next, usedEdges, usedVertices, path)
      if (found) return found
      path.pop()
      usedVertices.delete(next)
      usedEdges.delete(edgeId)
    }
    return null
  }
  for (const vertex of state.board.vertices) {
    const found = walk(vertex.id, new Set(), new Set([vertex.id]), [])
    if (found) return found
  }
  throw new Error('expected a road path')
}
