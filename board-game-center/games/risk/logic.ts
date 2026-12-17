import { mulberry32, rollDie, shuffle, type Rng } from '../../lib/random'
import { neighborsOf, type MapData } from './map'

export type CardKind = 'infantry' | 'cavalry' | 'artillery' | 'wild'
export type Card = { id: string; kind: CardKind; territoryId: string | null }
export type Phase = 'setup' | 'reinforce' | 'attack' | 'occupy' | 'fortify' | 'over'
export type RiskResult = { ok: true; state: RiskState } | { ok: false; reason: string }

export type RiskState = {
  map: MapData
  names: string[]
  colors: string[]
  neutral: number | null
  owner: Record<string, number>
  armies: Record<string, number>
  reserve: number[]
  cards: Card[][]
  deck: Card[]
  discard: Card[]
  tradeCount: number
  tradeLimit: number
  current: number
  viewer: number
  phase: Phase
  toPlace: number
  conquered: boolean
  midTurn: boolean
  resume: Phase | null
  occupy: { from: string; to: string; min: number; max: number } | null
  lastRoll: { attack: number[]; defense: number[] } | null
  winners: number[]
  log: string[]
  serial: number
}

const PLAYER_COLORS = ['#d64545', '#3d6fbf', '#3d8a4a', '#e4b15a', '#9a4d9a', '#e0943a']
const TRADE_VALUES = [4, 6, 8, 10, 12, 15]

export function startingArmies(players: number): number {
  if (players <= 2) return 40
  if (players === 3) return 35
  if (players === 4) return 30
  if (players === 5) return 25
  return 20
}

export function tradeValue(index: number): number {
  if (index < TRADE_VALUES.length) return TRADE_VALUES[index]!
  return 15 + (index - (TRADE_VALUES.length - 1)) * 5
}

export function compareDice(attack: number[], defense: number[]): { attackerLosses: number; defenderLosses: number } {
  const left = [...attack].sort((a, b) => b - a)
  const right = [...defense].sort((a, b) => b - a)
  let attackerLosses = 0
  let defenderLosses = 0
  for (let index = 0; index < Math.min(left.length, right.length); index++) {
    if (left[index]! > right[index]!) defenderLosses += 1
    else attackerLosses += 1
  }
  return { attackerLosses, defenderLosses }
}

export function isSet(cards: Card[]): boolean {
  if (cards.length !== 3) return false
  const options = cards.map((card) => (card.kind === 'wild' ? ['infantry', 'cavalry', 'artillery'] : [card.kind]))
  for (const a of options[0]!) {
    for (const b of options[1]!) {
      for (const c of options[2]!) {
        const kinds = new Set([a, b, c])
        if (kinds.size === 1 || kinds.size === 3) return true
      }
    }
  }
  return false
}

export function createRisk(names: string[], map: MapData, rng: Rng = Math.random): RiskState {
  const clean = names.map((name) => name.trim()).filter(Boolean)
  if (clean.length < 2 || clean.length > 6) throw new Error('Risk needs 2 to 6 players.')
  const neutral = clean.length === 2
  const playing = neutral ? [...clean, 'Neutral'] : clean
  const budget = startingArmies(clean.length)
  const order = shuffle(map.territories.map((territory) => territory.id), rng)
  const owner: Record<string, number> = {}
  const armies: Record<string, number> = {}
  order.forEach((id, index) => {
    owner[id] = index % playing.length
    armies[id] = 1
  })
  const reserve = playing.map((_, index) => budget - order.filter((__, territory) => territory % playing.length === index).length)
  if (neutral) {
    const owned = order.filter((_, index) => index % playing.length === 2)
    let extra = reserve[2] ?? 0
    reserve[2] = 0
    let cursor = 0
    while (extra > 0 && owned.length > 0) {
      const id = owned[cursor % owned.length]!
      armies[id] = (armies[id] ?? 0) + 1
      extra -= 1
      cursor += 1
    }
  }
  const kinds: CardKind[] = ['infantry', 'cavalry', 'artillery']
  const deck = shuffle(
    [
      ...map.territories.map((territory, index) => ({ id: `card-${territory.id}`, kind: kinds[index % 3]!, territoryId: territory.id })),
      { id: 'wild-1', kind: 'wild' as const, territoryId: null },
      { id: 'wild-2', kind: 'wild' as const, territoryId: null },
    ],
    rng,
  )
  const state: RiskState = {
    map,
    names: playing,
    colors: playing.map((_, index) => (neutral && index === 2 ? '#8a8d96' : PLAYER_COLORS[index]!)),
    neutral: neutral ? 2 : null,
    owner,
    armies,
    reserve,
    cards: playing.map(() => []),
    deck,
    discard: [],
    tradeCount: 0,
    tradeLimit: 99,
    current: firstWithReserve(reserve, neutral ? 2 : null),
    viewer: 0,
    phase: reserve.some((value, index) => value > 0 && index !== (neutral ? 2 : -1)) ? 'setup' : 'reinforce',
    toPlace: 0,
    conquered: false,
    midTurn: false,
    resume: null,
    occupy: null,
    lastRoll: null,
    winners: [],
    log: ['Territories are dealt. Place the rest of your armies.'],
    serial: 0,
  }
  state.viewer = state.current
  if (state.phase === 'reinforce') openTurn(state, nextAlive(state, 0))
  return state
}

export function placeArmy(state: RiskState, territoryId: string): RiskResult {
  if (state.phase !== 'setup' && state.phase !== 'reinforce' && state.toPlace <= 0) return { ok: false, reason: 'You cannot place armies now.' }
  if (state.owner[territoryId] !== state.current) return { ok: false, reason: 'Place armies on your own territory.' }
  if (state.phase !== 'setup' && state.cards[state.current]!.length >= state.tradeLimit) return { ok: false, reason: 'Trade a set before placing armies.' }
  const next = structuredClone(state)
  if (next.phase === 'setup') {
    if ((next.reserve[next.current] ?? 0) <= 0) return { ok: false, reason: 'You have no armies left to place.' }
    next.armies[territoryId] = (next.armies[territoryId] ?? 0) + 1
    next.reserve[next.current] = (next.reserve[next.current] ?? 0) - 1
    const following = nextWithReserve(next)
    if (following === null) openTurn(next, nextAlive(next, 0))
    else if (following !== next.current) {
      next.current = following
      next.viewer = following
      next.serial += 1
    }
    return { ok: true, state: next }
  }
  if (next.toPlace <= 0) return { ok: false, reason: 'Every reinforcement has been placed.' }
  next.armies[territoryId] = (next.armies[territoryId] ?? 0) + 1
  next.toPlace -= 1
  if (next.toPlace === 0 && next.midTurn && next.resume) {
    next.phase = next.resume
    next.midTurn = false
    next.resume = null
  }
  return { ok: true, state: next }
}

export function tradeCards(state: RiskState, cardIds: string[]): RiskResult {
  if (state.phase !== 'reinforce' && state.phase !== 'attack' && state.phase !== 'occupy') return { ok: false, reason: 'You can trade at the start of a turn, or just after taking a hand of 6 or more.' }
  const hand = state.cards[state.current]!
  const chosen = cardIds.map((id) => hand.find((card) => card.id === id))
  if (chosen.some((card) => !card)) return { ok: false, reason: 'Those cards are not in your hand.' }
  const cards = chosen as Card[]
  if (!isSet(cards)) return { ok: false, reason: 'A set is three of a kind, or one of each. A wild fills either.' }
  const next = structuredClone(state)
  const mine = next.cards[next.current]!
  for (const id of cardIds) {
    const index = mine.findIndex((card) => card.id === id)
    next.discard.push(mine.splice(index, 1)[0]!)
  }
  const gained = tradeValue(next.tradeCount)
  next.tradeCount += 1
  next.toPlace += gained
  if (next.phase === 'attack' || next.phase === 'occupy') {
    next.resume = next.phase
    next.phase = 'reinforce'
    next.midTurn = true
  }
  for (const card of cards) {
    if (!card.territoryId) continue
    if (next.owner[card.territoryId] !== next.current) continue
    next.armies[card.territoryId] = (next.armies[card.territoryId] ?? 0) + 2
  }
  if (mine.length < next.tradeLimit) next.tradeLimit = 99
  next.log = [...next.log, `${next.names[next.current]} trades a set for ${gained}.`].slice(-8)
  return { ok: true, state: next }
}

export function beginAttack(state: RiskState): RiskResult {
  if (state.phase !== 'reinforce') return { ok: false, reason: 'Finish reinforcements first.' }
  if (state.toPlace > 0) return { ok: false, reason: 'Place every reinforcement before attacking.' }
  if (state.cards[state.current]!.length >= state.tradeLimit) return { ok: false, reason: 'Trade a set before attacking.' }
  const next = structuredClone(state)
  next.phase = 'attack'
  return { ok: true, state: next }
}

export function attack(state: RiskState, from: string, to: string, rng: Rng = Math.random, attackerDice?: number, defenderDice?: number): RiskResult {
  if (state.phase !== 'attack') return { ok: false, reason: 'You are not attacking.' }
  if (state.toPlace > 0) return { ok: false, reason: 'Place the armies from your trade first.' }
  if (state.cards[state.current]!.length >= state.tradeLimit) return { ok: false, reason: 'Trade a set before you attack again.' }
  if (state.owner[from] !== state.current) return { ok: false, reason: 'Attack from a territory you hold.' }
  if (state.owner[to] === state.current) return { ok: false, reason: 'That territory is already yours.' }
  if (!neighborsOf(state.map, from).includes(to)) return { ok: false, reason: 'Those territories do not border each other.' }
  const available = (state.armies[from] ?? 0) - 1
  if (available < 1) return { ok: false, reason: 'Leave one army behind. You need at least two to attack.' }
  const attackCount = clamp(attackerDice ?? Math.min(3, available), 1, Math.min(3, available))
  const defenseAvailable = state.armies[to] ?? 0
  const defenseCount = clamp(defenderDice ?? Math.min(2, defenseAvailable), 1, Math.min(2, defenseAvailable))
  const attackRoll = Array.from({ length: attackCount }, () => rollDie(rng))
  const defenseRoll = Array.from({ length: defenseCount }, () => rollDie(rng))
  const losses = compareDice(attackRoll, defenseRoll)
  const next = structuredClone(state)
  next.armies[from] = (next.armies[from] ?? 0) - losses.attackerLosses
  next.armies[to] = (next.armies[to] ?? 0) - losses.defenderLosses
  next.lastRoll = { attack: attackRoll, defense: defenseRoll }
  if ((next.armies[to] ?? 0) <= 0) {
    const defender = state.owner[to]!
    next.owner[to] = next.current
    next.armies[to] = 0
    const movedMin = attackCount - losses.attackerLosses
    const movedMax = (next.armies[from] ?? 0) - 1
    next.occupy = { from, to, min: Math.min(movedMin, movedMax), max: movedMax }
    next.phase = 'occupy'
    next.conquered = true
    next.log = [...next.log, `${next.names[next.current]} takes ${territoryName(next, to)} (${show(attackRoll)} vs ${show(defenseRoll)}).`].slice(-8)
    if (!ownsAny(next, defender)) {
      next.cards[next.current]!.push(...next.cards[defender]!)
      next.cards[defender] = []
      next.log = [...next.log, `${next.names[defender]} is eliminated.`].slice(-8)
      if (next.cards[next.current]!.length >= 6) next.tradeLimit = 6
    }
    if (ownsAll(next, next.current)) {
      const move = next.occupy?.min ?? 1
      next.armies[from] = (next.armies[from] ?? 0) - move
      next.armies[to] = move
      next.occupy = null
      return { ok: true, state: crown(next) }
    }
    return { ok: true, state: next }
  }
  next.log = [...next.log, `${territoryName(next, from)} vs ${territoryName(next, to)}: ${show(attackRoll)} / ${show(defenseRoll)}.`].slice(-8)
  return { ok: true, state: next }
}

export function autoResolve(state: RiskState, from: string, to: string, rng: Rng = Math.random): RiskResult {
  let current = state
  for (let step = 0; step < 80; step++) {
    if (current.phase !== 'attack') return { ok: true, state: current }
    if ((current.armies[from] ?? 0) < 2 || current.owner[to] === current.current) return { ok: true, state: current }
    const result = attack(current, from, to, rng)
    if (result.ok === false) return result
    current = result.state
    if (current.phase !== 'attack') return { ok: true, state: current }
  }
  return { ok: true, state: current }
}

export function occupy(state: RiskState, count: number): RiskResult {
  if (state.phase !== 'occupy' || !state.occupy) return { ok: false, reason: 'There is no territory to occupy.' }
  if (state.toPlace > 0) return { ok: false, reason: 'Place the armies from your trade first.' }
  if (state.cards[state.current]!.length >= state.tradeLimit) return { ok: false, reason: 'Trade a set before moving in.' }
  const move = Math.floor(count)
  if (move < state.occupy.min || move > state.occupy.max) return { ok: false, reason: `Move ${state.occupy.min} to ${state.occupy.max} armies in.` }
  const next = structuredClone(state)
  const pending = next.occupy!
  next.armies[pending.from] = (next.armies[pending.from] ?? 0) - move
  next.armies[pending.to] = move
  next.occupy = null
  next.phase = 'attack'
  return { ok: true, state: next }
}

export function beginFortify(state: RiskState): RiskResult {
  if (state.phase !== 'attack') return { ok: false, reason: 'Finish the attack first.' }
  const next = structuredClone(state)
  next.phase = 'fortify'
  return { ok: true, state: next }
}

export function fortify(state: RiskState, from: string, to: string, count: number): RiskResult {
  if (state.phase !== 'fortify') return { ok: false, reason: 'You can fortify once, after attacking.' }
  if (from === to) return { ok: false, reason: 'Choose two different territories.' }
  if (state.owner[from] !== state.current || state.owner[to] !== state.current) return { ok: false, reason: 'Fortify between territories you hold.' }
  if (!connected(state, from, to, state.current)) return { ok: false, reason: 'Those territories are not connected through your own lands.' }
  const move = Math.floor(count)
  if (move < 1 || move > (state.armies[from] ?? 0) - 1) return { ok: false, reason: 'Leave at least one army behind.' }
  const next = structuredClone(state)
  next.armies[from] = (next.armies[from] ?? 0) - move
  next.armies[to] = (next.armies[to] ?? 0) + move
  next.log = [...next.log, `${next.names[next.current]} fortifies ${territoryName(next, to)} with ${move}.`].slice(-8)
  return { ok: true, state: closeTurn(next) }
}

export function endTurn(state: RiskState): RiskResult {
  if (state.phase !== 'fortify' && state.phase !== 'attack') return { ok: false, reason: 'You cannot end the turn yet.' }
  if (state.phase === 'attack' && state.toPlace > 0) return { ok: false, reason: 'Place your reinforcements first.' }
  return { ok: true, state: closeTurn(structuredClone(state)) }
}

export function statusText(state: RiskState): string {
  if (state.phase === 'over') {
    const names = state.winners.map((index) => state.names[index]).join(' and ')
    return state.winners.length > 1 ? `${names} tie` : `${names} rules the map`
  }
  if (state.phase === 'setup') return `${state.names[state.current]} places an army`
  if (state.phase === 'reinforce') return `${state.names[state.current]} reinforces (${state.toPlace} left)`
  if (state.phase === 'occupy') return `${state.names[state.current]} occupies`
  if (state.phase === 'fortify') return `${state.names[state.current]} may fortify`
  return `${state.names[state.current]} attacks`
}

export function reinforcement(state: RiskState, player: number): number {
  const owned = state.map.territories.filter((territory) => state.owner[territory.id] === player)
  let armies = Math.max(3, Math.floor(owned.length / 3))
  for (const continent of state.map.continents) {
    const members = state.map.territories.filter((territory) => territory.continent === continent.id)
    if (members.length > 0 && members.every((territory) => state.owner[territory.id] === player)) armies += continent.bonus
  }
  return armies
}

function openTurn(state: RiskState, player: number) {
  state.current = player
  state.viewer = player
  state.phase = 'reinforce'
  state.toPlace = reinforcement(state, player)
  state.conquered = false
  state.occupy = null
  state.lastRoll = null
  state.midTurn = false
  state.resume = null
  state.tradeLimit = state.cards[player]!.length >= 5 ? 5 : 99
  state.serial += 1
  state.log = [...state.log, `${state.names[player]} receives ${state.toPlace}.`].slice(-8)
}

function closeTurn(state: RiskState): RiskState {
  if (state.conquered) drawCard(state)
  openTurn(state, nextAlive(state, (state.current + 1) % state.names.length))
  return state
}

function nextAlive(state: RiskState, start: number): number {
  for (let step = 0; step < state.names.length; step++) {
    const player = (start + step) % state.names.length
    if (player === state.neutral) continue
    if (ownsAny(state, player)) return player
  }
  return start
}

function drawCard(state: RiskState) {
  if (state.deck.length === 0) {
    state.deck = shuffle(state.discard, mulberry32(state.serial + 17))
    state.discard = []
  }
  const card = state.deck.pop()
  if (!card) return
  state.cards[state.current]!.push(card)
}

function firstWithReserve(reserve: number[], neutral: number | null): number {
  const found = reserve.findIndex((value, index) => value > 0 && index !== neutral)
  return found < 0 ? 0 : found
}

function nextWithReserve(state: RiskState): number | null {
  for (let step = 1; step <= state.names.length; step++) {
    const player = (state.current + step) % state.names.length
    if ((state.reserve[player] ?? 0) > 0) return player
  }
  return null
}

function ownsAny(state: RiskState, player: number): boolean {
  return state.map.territories.some((territory) => state.owner[territory.id] === player)
}

function ownsAll(state: RiskState, player: number): boolean {
  return state.map.territories.every((territory) => state.owner[territory.id] === player)
}

function connected(state: RiskState, from: string, to: string, player: number): boolean {
  const seen = new Set<string>([from])
  const queue = [from]
  while (queue.length > 0) {
    const current = queue.pop()!
    if (current === to) return true
    for (const next of neighborsOf(state.map, current)) {
      if (seen.has(next) || state.owner[next] !== player) continue
      seen.add(next)
      queue.push(next)
    }
  }
  return false
}

function crown(state: RiskState): RiskState {
  state.phase = 'over'
  state.winners = [state.current]
  state.occupy = null
  state.log = [...state.log, `${state.names[state.current]} conquers the map.`].slice(-8)
  state.serial += 1
  return state
}

function territoryName(state: RiskState, id: string): string {
  return state.map.territories.find((territory) => territory.id === id)?.name ?? id
}

function show(dice: number[]): string {
  return dice.slice().sort((a, b) => b - a).join('-')
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.floor(value)))
}
