import { rollDie, shuffle, type Rng } from '../../lib/random'

export const RESOURCES = ['lumber', 'brick', 'wool', 'grain', 'ore'] as const
export type Resource = (typeof RESOURCES)[number]
export type Terrain = Resource | 'desert'
export type DevKind = 'knight' | 'road-building' | 'year-of-plenty' | 'monopoly' | 'victory-point'
export type HarborKind = '3:1' | Resource
export type Phase =
  | 'setup-settlement'
  | 'setup-road'
  | 'roll'
  | 'discard'
  | 'robber'
  | 'action'
  | 'free-roads'
  | 'over'

export type Pile = Record<Resource, number>

export interface DevCard {
  id: number
  kind: DevKind
  boughtThisTurn: boolean
}

export interface Hex {
  id: number
  q: number
  r: number
  terrain: Terrain
  number: number | null
  vertexIds: number[]
  edgeIds: number[]
  x: number
  y: number
}

export interface Vertex {
  id: number
  x: number
  y: number
  hexIds: number[]
  edgeIds: number[]
  neighborIds: number[]
}

export interface Edge {
  id: number
  vertexIds: [number, number]
  hexIds: number[]
}

export interface Harbor {
  id: number
  edgeId: number
  vertexIds: [number, number]
  kind: HarborKind
  x: number
  y: number
}

export interface Board {
  hexes: Hex[]
  vertices: Vertex[]
  edges: Edge[]
  harbors: Harbor[]
}

export interface Player {
  name: string
  color: string
  colorName: string
  resources: Pile
  devCards: DevCard[]
  knightsPlayed: number
  roadsLeft: number
  settlementsLeft: number
  citiesLeft: number
}

export interface Offer {
  from: number
  to: number
  give: Pile
  want: Pile
}

export interface Building {
  player: number
  kind: 'settlement' | 'city'
}

export interface CatanState {
  board: Board
  players: Player[]
  buildings: (Building | null)[]
  roads: (number | null)[]
  robber: number
  bank: Pile
  deck: DevKind[]
  nextDevId: number
  current: number
  viewer: number
  phase: Phase
  resume: 'roll' | 'action'
  setupOrder: number[]
  setupStep: number
  lastSettlement: number | null
  dice: [number, number] | null
  discardQueue: { player: number; need: number }[]
  freeRoads: number
  devPlayed: boolean
  offer: Offer | null
  longestRoad: number | null
  largestArmy: number | null
  winner: number | null
  serial: number
  notice: string
  log: string[]
}

export type Action = { ok: true; state: CatanState } | { ok: false; reason: string }

const PLAYER_STYLES = [
  { color: '#d64545', colorName: 'Red' },
  { color: '#3d6fbf', colorName: 'Blue' },
  { color: '#f4f0e6', colorName: 'White' },
  { color: '#e0943a', colorName: 'Orange' },
]

const COSTS: Record<'road' | 'settlement' | 'city' | 'dev', Pile> = {
  road: pile({ lumber: 1, brick: 1 }),
  settlement: pile({ lumber: 1, brick: 1, wool: 1, grain: 1 }),
  city: pile({ grain: 2, ore: 3 }),
  dev: pile({ wool: 1, grain: 1, ore: 1 }),
}

export function emptyPile(): Pile {
  return { lumber: 0, brick: 0, wool: 0, grain: 0, ore: 0 }
}

export function pile(partial: Partial<Pile> = {}): Pile {
  return { ...emptyPile(), ...partial }
}

export function pileTotal(value: Pile): number {
  return RESOURCES.reduce((sum, resource) => sum + value[resource], 0)
}

export function resourceLabel(resource: Resource): string {
  if (resource === 'lumber') return 'Lumber'
  if (resource === 'brick') return 'Brick'
  if (resource === 'wool') return 'Wool'
  if (resource === 'grain') return 'Grain'
  return 'Ore'
}

export function devLabel(kind: DevKind): string {
  if (kind === 'knight') return 'Knight'
  if (kind === 'road-building') return 'Road building'
  if (kind === 'year-of-plenty') return 'Year of plenty'
  if (kind === 'monopoly') return 'Monopoly'
  return 'Victory point'
}

export function harborLabel(kind: HarborKind): string {
  return kind === '3:1' ? '3:1' : `2:1 ${resourceLabel(kind)}`
}

function fail(reason: string): Action {
  return { ok: false, reason }
}

function succeed(state: CatanState): Action {
  return { ok: true, state }
}

function clone(state: CatanState): CatanState {
  return structuredClone(state)
}

function pay(have: Pile, cost: Pile): Pile {
  const next = { ...have }
  for (const resource of RESOURCES) next[resource] -= cost[resource]
  return next
}

function gain(have: Pile, extra: Pile): Pile {
  const next = { ...have }
  for (const resource of RESOURCES) next[resource] += extra[resource]
  return next
}

function canAfford(have: Pile, cost: Pile): boolean {
  return RESOURCES.every((resource) => have[resource] >= cost[resource])
}

function pushLog(state: CatanState, message: string) {
  state.log = [...state.log, message].slice(-40)
  state.notice = message
}

function handoff(state: CatanState, viewer: number) {
  if (state.viewer === viewer) return
  state.viewer = viewer
  state.serial += 1
}

export function createCatan(names: string[], rng: Rng = Math.random): CatanState {
  if (names.length < 2 || names.length > 4) throw new Error('Catan seats 2 to 4 players.')
  const board = buildBoard(rng)
  const desert = board.hexes.find((hex) => hex.terrain === 'desert')
  if (!desert) throw new Error('The island needs a desert.')
  const players = names.map((name, index) => ({
    name: name.trim() || `Player ${index + 1}`,
    color: PLAYER_STYLES[index]!.color,
    colorName: PLAYER_STYLES[index]!.colorName,
    resources: emptyPile(),
    devCards: [],
    knightsPlayed: 0,
    roadsLeft: 15,
    settlementsLeft: 5,
    citiesLeft: 4,
  }))
  const order = [
    ...players.map((_, index) => index),
    ...players.map((_, index) => players.length - 1 - index),
  ]
  return {
    board,
    players,
    buildings: board.vertices.map(() => null),
    roads: board.edges.map(() => null),
    robber: desert.id,
    bank: pile({ lumber: 19, brick: 19, wool: 19, grain: 19, ore: 19 }),
    deck: shuffle(
      [
        ...Array.from({ length: 14 }, () => 'knight' as const),
        ...Array.from({ length: 5 }, () => 'victory-point' as const),
        ...Array.from({ length: 2 }, () => 'road-building' as const),
        ...Array.from({ length: 2 }, () => 'year-of-plenty' as const),
        ...Array.from({ length: 2 }, () => 'monopoly' as const),
      ],
      rng,
    ),
    nextDevId: 1,
    current: order[0]!,
    viewer: order[0]!,
    phase: 'setup-settlement',
    resume: 'action',
    setupOrder: order,
    setupStep: 0,
    lastSettlement: null,
    dice: null,
    discardQueue: [],
    freeRoads: 0,
    devPlayed: false,
    offer: null,
    longestRoad: null,
    largestArmy: null,
    winner: null,
    serial: 1,
    notice: `${players[order[0]!]!.name} places the first settlement.`,
    log: ['A new island is on the table.'],
  }
}

export function visibleScore(state: CatanState, player: number): number {
  return buildingPoints(state, player) + awardPoints(state, player)
}

export function totalScore(state: CatanState, player: number): number {
  const cards = state.players[player]!.devCards.filter((card) => card.kind === 'victory-point').length
  return visibleScore(state, player) + cards
}

export function scoreBreakdown(state: CatanState, player: number) {
  let settlements = 0
  let cities = 0
  for (const building of state.buildings) {
    if (building?.player !== player) continue
    if (building.kind === 'city') cities += 1
    else settlements += 1
  }
  return {
    settlements,
    cities,
    longest: state.longestRoad === player,
    army: state.largestArmy === player,
    cards: state.players[player]!.devCards.filter((card) => card.kind === 'victory-point').length,
    total: totalScore(state, player),
  }
}

function buildingPoints(state: CatanState, player: number): number {
  let total = 0
  for (const building of state.buildings) {
    if (building?.player !== player) continue
    total += building.kind === 'city' ? 2 : 1
  }
  return total
}

function awardPoints(state: CatanState, player: number): number {
  return (state.longestRoad === player ? 2 : 0) + (state.largestArmy === player ? 2 : 0)
}

export function statusText(state: CatanState): string {
  if (state.phase === 'over') {
    return state.winner === null ? 'Draw' : `${state.players[state.winner]!.name} wins`
  }
  const name = state.players[state.viewer]!.name
  if (state.phase === 'setup-settlement') return `${name} places a settlement`
  if (state.phase === 'setup-road') return `${name} places a road`
  if (state.phase === 'roll') return `${name} rolls`
  if (state.phase === 'discard') return `${name} discards`
  if (state.phase === 'robber') return `${name} moves the robber`
  if (state.phase === 'free-roads') return `${name} places free roads`
  if (state.offer && state.viewer === state.offer.to) return `${name} considers a trade`
  return `${name} trades and builds`
}

export function legalSetupSettlements(state: CatanState): number[] {
  if (state.phase !== 'setup-settlement') return []
  return settlementSpots(state, state.current, false)
}

export function legalSetupRoads(state: CatanState): number[] {
  if (state.phase !== 'setup-road' || state.lastSettlement === null) return []
  return roadSpots(state, state.current, state.lastSettlement)
}

export function legalRoadEdges(state: CatanState): number[] {
  if (state.phase !== 'action' && state.phase !== 'free-roads') return []
  if (state.phase === 'action' && !canAfford(state.players[state.current]!.resources, COSTS.road)) return []
  if (state.players[state.current]!.roadsLeft <= 0) return []
  return roadSpots(state, state.current, null)
}

export function legalSettlementVertices(state: CatanState): number[] {
  if (state.phase !== 'action') return []
  const player = state.players[state.current]!
  if (player.settlementsLeft <= 0 || !canAfford(player.resources, COSTS.settlement)) return []
  return settlementSpots(state, state.current, true)
}

export function legalCityVertices(state: CatanState): number[] {
  if (state.phase !== 'action') return []
  const player = state.players[state.current]!
  if (player.citiesLeft <= 0 || !canAfford(player.resources, COSTS.city)) return []
  return state.buildings.flatMap((building, vertex) =>
    building?.player === state.current && building.kind === 'settlement' ? [vertex] : [],
  )
}

export function placeSetupSettlement(state: CatanState, vertexId: number): Action {
  if (state.phase !== 'setup-settlement') return fail('Place a settlement when it is time to settle.')
  if (!legalSetupSettlements(state).includes(vertexId)) return fail('That corner is too close to another building.')
  const next = clone(state)
  const player = next.players[next.current]!
  next.buildings[vertexId] = { player: next.current, kind: 'settlement' }
  player.settlementsLeft -= 1
  next.lastSettlement = vertexId
  if (next.setupStep >= next.players.length) grantStartingResources(next, next.current, vertexId)
  next.phase = 'setup-road'
  pushLog(next, `${player.name} settles.`)
  return succeed(next)
}

export function placeSetupRoad(state: CatanState, edgeId: number): Action {
  if (state.phase !== 'setup-road') return fail('Connect a road to the settlement you just placed.')
  if (!legalSetupRoads(state).includes(edgeId)) return fail('The road has to leave the new settlement.')
  const next = clone(state)
  const player = next.players[next.current]!
  next.roads[edgeId] = next.current
  player.roadsLeft -= 1
  next.setupStep += 1
  refreshAwards(next)
  if (next.setupStep >= next.setupOrder.length) {
    next.phase = 'roll'
    next.current = 0
    next.resume = 'action'
    handoff(next, 0)
    pushLog(next, `${next.players[0]!.name} rolls first.`)
    maybeWin(next)
    return succeed(next)
  }
  const upcoming = next.setupOrder[next.setupStep]!
  next.current = upcoming
  next.phase = 'setup-settlement'
  handoff(next, upcoming)
  pushLog(next, `${next.players[upcoming]!.name} places a settlement.`)
  return succeed(next)
}

export function rollDice(state: CatanState, rng: Rng = Math.random): Action {
  if (state.phase !== 'roll') return fail('The dice are rolled at the start of the turn.')
  if (state.winner !== null) return fail('The game is over.')
  const next = clone(state)
  if (maybeWin(next)) return succeed(next)
  const first = rollDie(rng)
  const second = rollDie(rng)
  next.dice = [first, second]
  const sum = first + second
  if (sum === 7) {
    const queue = next.players.flatMap((player, index) => {
      const count = pileTotal(player.resources)
      return count > 7 ? [{ player: index, need: Math.floor(count / 2) }] : []
    })
    pushLog(next, `${next.players[next.current]!.name} rolls 7.`)
    if (queue.length > 0) {
      next.discardQueue = queue
      next.phase = 'discard'
      next.resume = 'action'
      handoff(next, queue[0]!.player)
      return succeed(next)
    }
    next.phase = 'robber'
    next.resume = 'action'
    return succeed(next)
  }
  produce(next, sum)
  next.phase = 'action'
  next.resume = 'action'
  pushLog(next, `${next.players[next.current]!.name} rolls ${sum}.`)
  return succeed(next)
}

export function discardResources(state: CatanState, discarded: Pile): Action {
  if (state.phase !== 'discard' || state.discardQueue.length === 0) return fail('Nobody needs to discard.')
  const head = state.discardQueue[0]!
  if (state.viewer !== head.player) return fail('Wait for the player who must discard.')
  if (pileTotal(discarded) !== head.need) return fail(`Discard exactly ${head.need} cards.`)
  if (RESOURCES.some((resource) => discarded[resource] < 0 || discarded[resource] > state.players[head.player]!.resources[resource])) {
    return fail('Those cards are not in the hand.')
  }
  const next = clone(state)
  next.players[head.player]!.resources = pay(next.players[head.player]!.resources, discarded)
  next.discardQueue = next.discardQueue.slice(1)
  pushLog(next, `${next.players[head.player]!.name} discards ${head.need}.`)
  if (next.discardQueue.length > 0) {
    handoff(next, next.discardQueue[0]!.player)
    return succeed(next)
  }
  next.phase = 'robber'
  handoff(next, next.current)
  return succeed(next)
}

export function robberVictims(state: CatanState, hexId: number): number[] {
  const hex = state.board.hexes[hexId]
  if (!hex) return []
  const found = new Set<number>()
  for (const vertexId of hex.vertexIds) {
    const building = state.buildings[vertexId]
    if (building && building.player !== state.current) found.add(building.player)
  }
  return [...found]
}

export function moveRobber(state: CatanState, hexId: number, victim: number | null, rng: Rng = Math.random): Action {
  if (state.phase !== 'robber') return fail('The robber moves after a 7 or a knight.')
  if (hexId === state.robber) return fail('The robber has to move to a different land.')
  const hex = state.board.hexes[hexId]
  if (!hex) return fail('That land is not on the island.')
  const victims = robberVictims(state, hexId)
  let target = victim
  if (victims.length === 0) target = null
  else if (victims.length === 1 && target === null) target = victims[0]!
  else if (target === null || !victims.includes(target)) return fail('Choose whose card to steal.')
  const next = clone(state)
  next.robber = hexId
  if (target !== null) {
    const stolen = stealOne(next.players[target]!.resources, rng)
    if (stolen) {
      next.players[target]!.resources[stolen] -= 1
      next.players[next.current]!.resources[stolen] += 1
      pushLog(next, `${next.players[next.current]!.name} steals from ${next.players[target]!.name}.`)
    } else {
      pushLog(next, `${next.players[target]!.name} has nothing to steal.`)
    }
  } else {
    pushLog(next, `${next.players[next.current]!.name} moves the robber.`)
  }
  next.phase = next.resume
  if (next.phase === 'roll' || next.phase === 'action') maybeWin(next)
  return succeed(next)
}

export function buildRoad(state: CatanState, edgeId: number): Action {
  if (state.phase !== 'action') return fail('Build after the dice are resolved.')
  if (!legalRoadEdges(state).includes(edgeId)) return fail('That road does not connect to your network.')
  const next = clone(state)
  const player = next.players[next.current]!
  player.resources = pay(player.resources, COSTS.road)
  next.bank = gain(next.bank, COSTS.road)
  next.roads[edgeId] = next.current
  player.roadsLeft -= 1
  refreshAwards(next)
  pushLog(next, `${player.name} builds a road.`)
  maybeWin(next)
  return succeed(next)
}

export function buildSettlement(state: CatanState, vertexId: number): Action {
  if (state.phase !== 'action') return fail('Build after the dice are resolved.')
  if (!legalSettlementVertices(state).includes(vertexId)) return fail('A settlement needs a road and two clear corners around it.')
  const next = clone(state)
  const player = next.players[next.current]!
  player.resources = pay(player.resources, COSTS.settlement)
  next.bank = gain(next.bank, COSTS.settlement)
  next.buildings[vertexId] = { player: next.current, kind: 'settlement' }
  player.settlementsLeft -= 1
  refreshAwards(next)
  pushLog(next, `${player.name} builds a settlement.`)
  maybeWin(next)
  return succeed(next)
}

export function buildCity(state: CatanState, vertexId: number): Action {
  if (state.phase !== 'action') return fail('Build after the dice are resolved.')
  if (!legalCityVertices(state).includes(vertexId)) return fail('Upgrade one of your settlements.')
  const next = clone(state)
  const player = next.players[next.current]!
  player.resources = pay(player.resources, COSTS.city)
  next.bank = gain(next.bank, COSTS.city)
  next.buildings[vertexId] = { player: next.current, kind: 'city' }
  player.settlementsLeft += 1
  player.citiesLeft -= 1
  pushLog(next, `${player.name} builds a city.`)
  maybeWin(next)
  return succeed(next)
}

export function buyDevelopment(state: CatanState): Action {
  if (state.phase !== 'action') return fail('Buy a card after the dice are resolved.')
  const player = state.players[state.current]!
  if (!canAfford(player.resources, COSTS.dev)) return fail('A development card costs wool, grain, and ore.')
  if (state.deck.length === 0) return fail('The development deck is empty.')
  const next = clone(state)
  const buyer = next.players[next.current]!
  buyer.resources = pay(buyer.resources, COSTS.dev)
  next.bank = gain(next.bank, COSTS.dev)
  const kind = next.deck.shift()!
  buyer.devCards = [...buyer.devCards, { id: next.nextDevId, kind, boughtThisTurn: true }]
  next.nextDevId += 1
  pushLog(next, `${buyer.name} buys a development card.`)
  maybeWin(next)
  return succeed(next)
}

export function playableDevCards(state: CatanState): DevCard[] {
  if (state.devPlayed || (state.phase !== 'roll' && state.phase !== 'action')) return []
  return state.players[state.current]!.devCards.filter((card) => !card.boughtThisTurn && card.kind !== 'victory-point')
}

export function playKnight(state: CatanState, cardId: number): Action {
  const card = findPlayable(state, cardId, 'knight')
  if (!card.ok) return card
  const next = card.state
  next.resume = next.phase === 'roll' ? 'roll' : 'action'
  next.phase = 'robber'
  next.players[next.current]!.knightsPlayed += 1
  next.devPlayed = true
  removeDev(next, cardId)
  refreshAwards(next)
  pushLog(next, `${next.players[next.current]!.name} plays a knight.`)
  return succeed(next)
}

export function playYearOfPlenty(state: CatanState, cardId: number, first: Resource, second: Resource): Action {
  const card = findPlayable(state, cardId, 'year-of-plenty')
  if (!card.ok) return card
  const want = pile()
  want[first] += 1
  want[second] += 1
  if (!canAfford(state.bank, want)) return fail('The bank does not have those resources.')
  const next = card.state
  next.bank = pay(next.bank, want)
  next.players[next.current]!.resources = gain(next.players[next.current]!.resources, want)
  next.devPlayed = true
  removeDev(next, cardId)
  pushLog(next, `${next.players[next.current]!.name} takes two from the bank.`)
  maybeWin(next)
  return succeed(next)
}

export function playMonopoly(state: CatanState, cardId: number, resource: Resource): Action {
  const card = findPlayable(state, cardId, 'monopoly')
  if (!card.ok) return card
  const next = card.state
  let taken = 0
  next.players.forEach((player, index) => {
    if (index === next.current) return
    taken += player.resources[resource]
    player.resources[resource] = 0
  })
  next.players[next.current]!.resources[resource] += taken
  next.devPlayed = true
  removeDev(next, cardId)
  pushLog(next, `${next.players[next.current]!.name} monopolizes ${resourceLabel(resource).toLowerCase()}.`)
  return succeed(next)
}

export function playRoadBuilding(state: CatanState, cardId: number): Action {
  const card = findPlayable(state, cardId, 'road-building')
  if (!card.ok) return card
  const next = card.state
  next.devPlayed = true
  removeDev(next, cardId)
  const available = Math.min(2, next.players[next.current]!.roadsLeft)
  next.freeRoads = available
  next.phase = available > 0 && roadSpots(next, next.current, null).length > 0 ? 'free-roads' : 'action'
  if (next.phase === 'action') next.freeRoads = 0
  pushLog(next, `${next.players[next.current]!.name} plays road building.`)
  return succeed(next)
}

export function placeFreeRoad(state: CatanState, edgeId: number): Action {
  if (state.phase !== 'free-roads') return fail('Place the free roads from road building.')
  if (!roadSpots(state, state.current, null).includes(edgeId) || state.players[state.current]!.roadsLeft <= 0) {
    return fail('That free road does not connect.')
  }
  const next = clone(state)
  const player = next.players[next.current]!
  next.roads[edgeId] = next.current
  player.roadsLeft -= 1
  next.freeRoads -= 1
  refreshAwards(next)
  if (next.freeRoads <= 0 || player.roadsLeft <= 0 || roadSpots(next, next.current, null).length === 0) {
    next.freeRoads = 0
    next.phase = 'action'
  }
  pushLog(next, `${player.name} places a free road.`)
  maybeWin(next)
  return succeed(next)
}

export function bankRate(state: CatanState, player: number, resource: Resource): number {
  let rate = 4
  for (const harbor of state.board.harbors) {
    const owns = harbor.vertexIds.some((vertexId) => state.buildings[vertexId]?.player === player)
    if (!owns) continue
    if (harbor.kind === '3:1') rate = Math.min(rate, 3)
    if (harbor.kind === resource) rate = Math.min(rate, 2)
  }
  return rate
}

export function bankTrade(state: CatanState, give: Resource, get: Resource): Action {
  if (state.phase !== 'action') return fail('Trade with the bank after you roll.')
  if (give === get) return fail('Trade for a different resource.')
  const rate = bankRate(state, state.current, give)
  const player = state.players[state.current]!
  if (player.resources[give] < rate) return fail(`That trade needs ${rate} ${resourceLabel(give).toLowerCase()}.`)
  if (state.bank[get] < 1) return fail('The bank is out of that resource.')
  const next = clone(state)
  next.players[next.current]!.resources[give] -= rate
  next.players[next.current]!.resources[get] += 1
  next.bank[give] += rate
  next.bank[get] -= 1
  pushLog(next, `${player.name} trades ${rate}:1 with the bank.`)
  return succeed(next)
}

export function offerTrade(state: CatanState, to: number, give: Pile, want: Pile): Action {
  if (state.phase !== 'action' || state.offer) return fail('Offer a trade on your turn, after the roll.')
  if (to === state.current || to < 0 || to >= state.players.length) return fail('Choose another player.')
  if (pileTotal(give) < 1 || pileTotal(want) < 1) return fail('Both players have to give something.')
  if (RESOURCES.some((resource) => give[resource] > 0 && want[resource] > 0)) return fail('Do not give and receive the same resource.')
  if (!canAfford(state.players[state.current]!.resources, give)) return fail('You do not have those cards.')
  const next = clone(state)
  next.offer = { from: next.current, to, give, want }
  handoff(next, to)
  pushLog(next, `${next.players[next.current]!.name} offers ${next.players[to]!.name} a trade.`)
  return succeed(next)
}

export function acceptTrade(state: CatanState): Action {
  if (!state.offer || state.viewer !== state.offer.to) return fail('That trade is not yours to accept.')
  const offer = state.offer
  if (!canAfford(state.players[offer.to]!.resources, offer.want)) return fail('You do not have the cards they want.')
  if (!canAfford(state.players[offer.from]!.resources, offer.give)) return fail('The offer is no longer covered.')
  const next = clone(state)
  const from = next.players[offer.from]!
  const to = next.players[offer.to]!
  from.resources = pay(from.resources, offer.give)
  from.resources = gain(from.resources, offer.want)
  to.resources = pay(to.resources, offer.want)
  to.resources = gain(to.resources, offer.give)
  next.offer = null
  handoff(next, next.current)
  pushLog(next, `${from.name} and ${to.name} trade.`)
  return succeed(next)
}

export function declineTrade(state: CatanState): Action {
  if (!state.offer || state.viewer !== state.offer.to) return fail('That trade is not yours to decline.')
  const next = clone(state)
  const to = next.players[next.offer!.to]!.name
  next.offer = null
  handoff(next, next.current)
  pushLog(next, `${to} declines the trade.`)
  return succeed(next)
}

export function endTurn(state: CatanState): Action {
  if (state.phase !== 'action' || state.offer) return fail('Finish the roll, the robber, and any open trade first.')
  const next = clone(state)
  if (maybeWin(next)) return succeed(next)
  const finished = next.players[next.current]!.name
  for (const card of next.players[next.current]!.devCards) card.boughtThisTurn = false
  next.current = (next.current + 1) % next.players.length
  next.dice = null
  next.devPlayed = false
  next.freeRoads = 0
  next.phase = 'roll'
  next.resume = 'action'
  handoff(next, next.current)
  pushLog(next, `${finished} ends the turn. ${next.players[next.current]!.name} to play.`)
  maybeWin(next)
  return succeed(next)
}

export function longestRoadLength(state: CatanState, player: number): number {
  const edges = state.board.edges.flatMap((edge) => (state.roads[edge.id] === player ? [edge] : []))
  let best = 0
  const blocked = (vertexId: number) => {
    const building = state.buildings[vertexId]
    return !!building && building.player !== player
  }
  const walk = (vertexId: number, usedEdges: Set<number>, usedVertices: Set<number>): number => {
    let length = 0
    for (const edgeId of state.board.vertices[vertexId]!.edgeIds) {
      if (state.roads[edgeId] !== player || usedEdges.has(edgeId)) continue
      const edge = state.board.edges[edgeId]!
      const nextVertex = edge.vertexIds[0] === vertexId ? edge.vertexIds[1] : edge.vertexIds[0]
      if (blocked(nextVertex)) {
        length = Math.max(length, 1)
        continue
      }
      if (usedVertices.has(nextVertex)) continue
      usedEdges.add(edgeId)
      usedVertices.add(nextVertex)
      length = Math.max(length, 1 + walk(nextVertex, usedEdges, usedVertices))
      usedEdges.delete(edgeId)
      usedVertices.delete(nextVertex)
    }
    return length
  }
  for (const edge of edges) {
    for (const start of edge.vertexIds) {
      if (blocked(start)) continue
      best = Math.max(best, walk(start, new Set(), new Set([start])))
    }
  }
  return edges.length > 0 ? Math.max(best, 1) : 0
}

function settlementSpots(state: CatanState, player: number, needsRoad: boolean): number[] {
  const spots: number[] = []
  for (const vertex of state.board.vertices) {
    if (state.buildings[vertex.id]) continue
    if (vertex.neighborIds.some((neighbor) => state.buildings[neighbor])) continue
    if (needsRoad) {
      const touches = vertex.edgeIds.some((edgeId) => state.roads[edgeId] === player)
      if (!touches) continue
    }
    spots.push(vertex.id)
  }
  return spots
}

function roadSpots(state: CatanState, player: number, anchor: number | null): number[] {
  const spots: number[] = []
  for (const edge of state.board.edges) {
    if (state.roads[edge.id] !== null) continue
    if (anchor !== null && !edge.vertexIds.includes(anchor)) continue
    if (!edge.vertexIds.some((vertexId) => connectedVertex(state, player, vertexId))) continue
    spots.push(edge.id)
  }
  return spots
}

function connectedVertex(state: CatanState, player: number, vertexId: number): boolean {
  const building = state.buildings[vertexId]
  if (building?.player === player) return true
  if (building && building.player !== player) return false
  return state.board.vertices[vertexId]!.edgeIds.some((edgeId) => state.roads[edgeId] === player)
}

function grantStartingResources(state: CatanState, player: number, vertexId: number) {
  const hexIds = state.board.vertices[vertexId]!.hexIds
  for (const hexId of hexIds) {
    const hex = state.board.hexes[hexId]!
    if (hex.terrain === 'desert') continue
    if (state.bank[hex.terrain] <= 0) continue
    state.bank[hex.terrain] -= 1
    state.players[player]!.resources[hex.terrain] += 1
  }
}

function produce(state: CatanState, sum: number) {
  for (const resource of RESOURCES) {
    const payouts: { player: number; amount: number }[] = []
    for (const hex of state.board.hexes) {
      if (hex.number !== sum || hex.id === state.robber || hex.terrain !== resource) continue
      for (const vertexId of hex.vertexIds) {
        const building = state.buildings[vertexId]
        if (!building) continue
        payouts.push({ player: building.player, amount: building.kind === 'city' ? 2 : 1 })
      }
    }
    const demand = payouts.reduce((summed, payout) => summed + payout.amount, 0)
    if (demand === 0) continue
    if (state.bank[resource] < demand) continue
    state.bank[resource] -= demand
    for (const payout of payouts) state.players[payout.player]!.resources[resource] += payout.amount
  }
}

function stealOne(value: Pile, rng: Rng): Resource | null {
  const bag: Resource[] = []
  for (const resource of RESOURCES) {
    for (let count = 0; count < value[resource]; count += 1) bag.push(resource)
  }
  if (bag.length === 0) return null
  return bag[Math.floor(rng() * bag.length)] ?? null
}

function findPlayable(state: CatanState, cardId: number, kind: DevKind): { ok: false; reason: string } | { ok: true; state: CatanState } {
  if (state.phase !== 'roll' && state.phase !== 'action') return fail('Play a development card on your turn, before or after the roll.')
  if (state.devPlayed) return fail('Only one development card each turn.')
  const card = state.players[state.current]!.devCards.find((item) => item.id === cardId)
  if (!card || card.kind !== kind) return fail('That card is not in your hand.')
  if (card.boughtThisTurn) return fail('A card bought this turn waits until the next turn.')
  return { ok: true, state: clone(state) }
}

function removeDev(state: CatanState, cardId: number) {
  const player = state.players[state.current]!
  player.devCards = player.devCards.filter((card) => card.id !== cardId)
}

function maybeWin(state: CatanState): boolean {
  if (state.phase === 'setup-settlement' || state.phase === 'setup-road' || state.phase === 'discard' || state.phase === 'robber') {
    return false
  }
  if (totalScore(state, state.current) < 10) return false
  state.phase = 'over'
  state.winner = state.current
  state.offer = null
  pushLog(state, `${state.players[state.current]!.name} reaches ${totalScore(state, state.current)} and wins.`)
  return true
}

function refreshAwards(state: CatanState) {
  const roadLengths = state.players.map((_, index) => longestRoadLength(state, index))
  state.longestRoad = claimAward(state.longestRoad, roadLengths, 5)
  const armies = state.players.map((player) => player.knightsPlayed)
  state.largestArmy = claimAward(state.largestArmy, armies, 3)
}

function claimAward(holder: number | null, values: number[], minimum: number): number | null {
  const best = Math.max(...values)
  if (holder !== null && values[holder]! >= minimum && values[holder] === best) return holder
  if (best < minimum) return null
  const leaders = values.flatMap((value, index) => (value === best ? [index] : []))
  return leaders.length === 1 ? leaders[0]! : null
}

function buildBoard(rng: Rng): Board {
  const axial: [number, number][] = []
  for (let q = -2; q <= 2; q += 1) {
    for (let r = -2; r <= 2; r += 1) {
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(-q - r)) <= 2) axial.push([q, r])
    }
  }
  const terrains = shuffle(
    [
      ...Array.from({ length: 4 }, () => 'lumber' as const),
      ...Array.from({ length: 3 }, () => 'brick' as const),
      ...Array.from({ length: 4 }, () => 'wool' as const),
      ...Array.from({ length: 4 }, () => 'grain' as const),
      ...Array.from({ length: 3 }, () => 'ore' as const),
      'desert' as const,
    ],
    rng,
  )
  const numbers = placeNumbers(axial, terrains, rng)
  const corners = Array.from({ length: 6 }, (_, index) => {
    const angle = ((60 * index - 30) * Math.PI) / 180
    return [Math.cos(angle), Math.sin(angle)] as const
  })
  const vertexMap = new Map<string, Vertex>()
  const edgeMap = new Map<string, Edge>()
  const hexes: Hex[] = axial.map(([q, r], id) => {
    const x = Math.sqrt(3) * (q + r / 2)
    const y = (3 / 2) * r
    const vertexIds = corners.map(([cx, cy]) => {
      const key = `${Math.round((x + cx) * 1000)},${Math.round((y + cy) * 1000)}`
      let vertex = vertexMap.get(key)
      if (!vertex) {
        vertex = { id: vertexMap.size, x: x + cx, y: y + cy, hexIds: [], edgeIds: [], neighborIds: [] }
        vertexMap.set(key, vertex)
      }
      if (!vertex.hexIds.includes(id)) vertex.hexIds.push(id)
      return vertex.id
    })
    const edgeIds = vertexIds.map((start, index) => {
      const end = vertexIds[(index + 1) % vertexIds.length]!
      const key = [start, end].sort((a, b) => a - b).join('-')
      let edge = edgeMap.get(key)
      if (!edge) {
        edge = { id: edgeMap.size, vertexIds: [start, end], hexIds: [] }
        edgeMap.set(key, edge)
      }
      if (!edge.hexIds.includes(id)) edge.hexIds.push(id)
      return edge.id
    })
    return {
      id,
      q,
      r,
      terrain: terrains[id]!,
      number: numbers[id] ?? null,
      vertexIds,
      edgeIds,
      x,
      y,
    }
  })
  const vertices = [...vertexMap.values()].sort((a, b) => a.id - b.id)
  const edges = [...edgeMap.values()].sort((a, b) => a.id - b.id)
  for (const edge of edges) {
    const [start, end] = edge.vertexIds
    vertices[start]!.edgeIds.push(edge.id)
    vertices[end]!.edgeIds.push(edge.id)
    if (!vertices[start]!.neighborIds.includes(end)) vertices[start]!.neighborIds.push(end)
    if (!vertices[end]!.neighborIds.includes(start)) vertices[end]!.neighborIds.push(start)
  }
  const coastal = edges
    .filter((edge) => edge.hexIds.length === 1)
    .map((edge) => {
      const [start, end] = edge.vertexIds
      const x = (vertices[start]!.x + vertices[end]!.x) / 2
      const y = (vertices[start]!.y + vertices[end]!.y) / 2
      return { edge, angle: Math.atan2(y, x), x, y }
    })
    .sort((a, b) => a.angle - b.angle)
  const harborKinds = shuffle(
    ['3:1', '3:1', '3:1', '3:1', 'lumber', 'brick', 'wool', 'grain', 'ore'] as HarborKind[],
    rng,
  )
  const usedSlots = new Set<number>()
  const harbors: Harbor[] = harborKinds.map((kind, index) => {
    let slotIndex = Math.round((index * coastal.length) / harborKinds.length) % coastal.length
    while (usedSlots.has(slotIndex)) slotIndex = (slotIndex + 1) % coastal.length
    usedSlots.add(slotIndex)
    const slot = coastal[slotIndex]!
    const span = Math.hypot(slot.x, slot.y) || 1
    return {
      id: index,
      edgeId: slot.edge.id,
      vertexIds: slot.edge.vertexIds,
      kind,
      x: (slot.x / span) * (span + 0.55),
      y: (slot.y / span) * (span + 0.55),
    }
  })
  return { hexes, vertices, edges, harbors }
}

function placeNumbers(axial: [number, number][], terrains: Terrain[], rng: Rng): (number | null)[] {
  const tokens = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]
  const land = axial.flatMap((coord, index) => (terrains[index] === 'desert' ? [] : [{ index, q: coord[0], r: coord[1] }]))
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const dealt = shuffle(tokens, rng)
    const numbers = terrains.map((terrain) => (terrain === 'desert' ? null : dealt.pop()!))
    const reds = land.filter((hex) => numbers[hex.index] === 6 || numbers[hex.index] === 8)
    const crowded = reds.some((hex, index) =>
      reds.slice(index + 1).some((other) => hexDistance(hex, other) === 1),
    )
    if (!crowded) return numbers
  }
  const fallback = shuffle(tokens, rng)
  return terrains.map((terrain) => (terrain === 'desert' ? null : fallback.pop()!))
}

function hexDistance(a: { q: number; r: number }, b: { q: number; r: number }): number {
  return (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2
}
