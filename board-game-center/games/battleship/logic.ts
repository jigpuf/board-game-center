import { type Rng } from '../../lib/random'

export const SHIPS = [
  { id: 'carrier', name: 'carrier', length: 5 },
  { id: 'battleship', name: 'battleship', length: 4 },
  { id: 'cruiser', name: 'cruiser', length: 3 },
  { id: 'submarine', name: 'submarine', length: 3 },
  { id: 'destroyer', name: 'destroyer', length: 2 },
] as const

export type ShipId = (typeof SHIPS)[number]['id']
export type Direction = 'h' | 'v'
export type Shot = 'unknown' | 'miss' | 'hit' | 'sunk'

export interface FleetShip {
  id: ShipId
  cells: { row: number; col: number }[]
  hits: number
}

export interface BattlePlayer {
  name: string
  ships: FleetShip[]
  queue: ShipId[]
  direction: Direction
  received: boolean[][]
}

export interface BattleshipState {
  players: [BattlePlayer, BattlePlayer]
  mode: 'hot' | 'cpu'
  current: number
  viewer: number
  phase: 'place' | 'battle' | 'result' | 'over'
  result: string | null
  winner: number | null
  serial: number
  notice: string
}

export type Action = { ok: true; state: BattleshipState } | { ok: false; reason: string }

export function createBattleship(names: [string, string], mode: 'hot' | 'cpu' = 'hot', rng: Rng = Math.random): BattleshipState {
  const players: [BattlePlayer, BattlePlayer] = [makePlayer(names[0], 1), makePlayer(names[1], 2)]
  const state: BattleshipState = {
    players,
    mode,
    current: 0,
    viewer: 0,
    phase: 'place',
    result: null,
    winner: null,
    serial: 1,
    notice: `${players[0].name} places the carrier.`,
  }
  if (mode === 'cpu') return mustOk(randomPlacement(state, 1, rng))
  return state
}

export function shipCells(row: number, col: number, length: number, direction: Direction): { row: number; col: number }[] | null {
  const cells = Array.from({ length }, (_, index) => ({
    row: direction === 'v' ? row + index : row,
    col: direction === 'h' ? col + index : col,
  }))
  if (cells.some((cell) => cell.row < 0 || cell.col < 0 || cell.row > 9 || cell.col > 9)) return null
  return cells
}

export function rotateShip(state: BattleshipState): Action {
  if (state.phase !== 'place' || state.viewer !== state.current) return fail('Rotate while you are placing a ship.')
  const next = clone(state)
  const player = next.players[next.current]!
  player.direction = player.direction === 'h' ? 'v' : 'h'
  return succeed(next)
}

export function placeShip(state: BattleshipState, row: number, col: number): Action {
  if (state.phase !== 'place') return fail('The fleets are already set.')
  const player = state.players[state.current]!
  const spec = SHIPS.find((item) => item.id === player.queue[0])
  if (!spec) return fail('That fleet is complete.')
  const cells = shipCells(row, col, spec.length, player.direction)
  if (!cells) return fail('That ship would leave the grid.')
  if (cells.some((cell) => occupied(player, cell.row, cell.col))) return fail('Ships cannot overlap.')
  const next = clone(state)
  const actor = next.players[next.current]!
  actor.ships = [...actor.ships, { id: spec.id, cells, hits: 0 }]
  actor.queue = actor.queue.slice(1)
  if (actor.queue.length > 0) {
    next.notice = `${actor.name} places the ${shipName(actor.queue[0]!)}.`
    return succeed(next)
  }
  return succeed(advancePlacement(next))
}

export function randomPlacement(state: BattleshipState, player = state.current, rng: Rng = Math.random): Action {
  if (state.phase !== 'place') return fail('The fleets are already set.')
  const next = clone(state)
  const actor = next.players[player]!
  const placed = [...actor.ships]
  for (const id of actor.queue) {
    const spec = SHIPS.find((item) => item.id === id)!
    const spot = findSpot(placed, spec.length, rng)
    if (!spot) return fail('There is no room left for that fleet.')
    placed.push({ id, cells: spot, hits: 0 })
  }
  actor.ships = placed
  actor.queue = []
  if (player !== next.current) return succeed(next)
  return succeed(advancePlacement(next))
}

export function fireAt(state: BattleshipState, row: number, col: number): Action {
  if (state.phase !== 'battle') return fail('Fire during the battle.')
  if (row < 0 || col < 0 || row > 9 || col > 9) return fail('That shot leaves the grid.')
  const defenderIndex = state.current === 0 ? 1 : 0
  if (state.players[defenderIndex]!.received[row]![col]) return fail('You already fired at that square.')
  const next = clone(state)
  const defender = next.players[defenderIndex]!
  defender.received[row]![col] = true
  const ship = defender.ships.find((item) => item.cells.some((cell) => cell.row === row && cell.col === col))
  let message = 'Miss.'
  if (ship) {
    ship.hits = ship.cells.filter((cell) => defender.received[cell.row]![cell.col]).length
    if (ship.hits >= ship.cells.length) message = `You sank my ${shipName(ship.id)}.`
    else message = 'Hit.'
  }
  next.result = message
  next.notice = message
  if (defender.ships.every((item) => item.hits >= item.cells.length)) {
    next.phase = 'over'
    next.winner = next.current
    next.notice = `${next.players[next.current]!.name} sinks the fleet.`
    return succeed(next)
  }
  next.phase = 'result'
  return succeed(next)
}

export function continueBattle(state: BattleshipState, rng: Rng = Math.random): Action {
  if (state.phase === 'over') return fail('The battle is over.')
  if (state.phase !== 'result') return fail('Fire a shot first.')
  const next = clone(state)
  if (next.mode === 'cpu' && next.current === 0 && next.result && !next.result.startsWith('Computer')) {
    const knowledge = trackingGrid(next, 0)
    const shot = chooseComputerShot(knowledge, rng)
    next.current = 1
    next.phase = 'battle'
    const fired = fireAt(next, shot.row, shot.col)
    if (!fired.ok) return fired
    const after = fired.state
    const text = after.result ?? 'Miss.'
    after.notice = `Computer at ${columnName(shot.col)}${shot.row + 1}: ${text}`
    after.result = after.notice
    if (after.phase === 'over') {
      after.winner = 1
      after.notice = 'The computer sinks your fleet.'
      return succeed(after)
    }
    after.phase = 'result'
    after.current = 0
    after.viewer = 0
    return succeed(after)
  }
  if (next.mode === 'cpu') {
    next.phase = 'battle'
    next.result = null
    next.current = 0
    next.notice = `${next.players[0]!.name} takes a shot.`
    return succeed(next)
  }
  next.current = next.current === 0 ? 1 : 0
  next.phase = 'battle'
  next.result = null
  handoff(next, next.current)
  next.notice = `${next.players[next.current]!.name} takes a shot.`
  return succeed(next)
}

export function chooseComputerShot(grid: Shot[][], rng: Rng): { row: number; col: number } {
  const hits = cells(grid, 'hit')
  const extensions = lineExtensions(hits, grid)
  if (extensions.length > 0) return pick(extensions, rng)
  const neighbors = unique(hits.flatMap((hit) => orthogonal(hit)).filter((cell) => grid[cell.row]![cell.col] === 'unknown'))
  if (neighbors.length > 0) return pick(neighbors, rng)
  const unknown = cells(grid, 'unknown')
  const parity = unknown.filter((cell) => (cell.row + cell.col) % 2 === 0)
  return pick(parity.length > 0 ? parity : unknown, rng)
}

export function trackingGrid(state: BattleshipState, defender: number): Shot[][] {
  const player = state.players[defender]!
  const sunk = new Set(player.ships.filter((ship) => ship.hits >= ship.cells.length).flatMap((ship) => ship.cells.map((cell) => `${cell.row},${cell.col}`)))
  const hit = new Set(player.ships.filter((ship) => ship.hits < ship.cells.length).flatMap((ship) => ship.cells.filter((cell) => player.received[cell.row]![cell.col]).map((cell) => `${cell.row},${cell.col}`)))
  return player.received.map((row, rowIndex) =>
    row.map((shot, colIndex) => {
      if (!shot) return 'unknown'
      const key = `${rowIndex},${colIndex}`
      if (sunk.has(key)) return 'sunk'
      if (hit.has(key)) return 'hit'
      return 'miss'
    }),
  )
}

export function shotsOf(state: BattleshipState, shooter: number): Shot[][] {
  return trackingGrid(state, shooter === 0 ? 1 : 0)
}

export function columnName(col: number): string {
  return 'ABCDEFGHIJ'[col] ?? '?'
}

export function shipName(id: ShipId): string {
  return SHIPS.find((item) => item.id === id)!.name
}

export function statusText(state: BattleshipState): string {
  if (state.phase === 'over') return `${state.players[state.winner ?? 0]!.name} wins`
  if (state.phase === 'place') return `${state.players[state.current]!.name} places ships`
  if (state.phase === 'result') return 'Shot result'
  return `${state.players[state.viewer]!.name} fires`
}

function advancePlacement(state: BattleshipState): BattleshipState {
  if (state.mode === 'hot' && state.current === 0) {
    state.current = 1
    handoff(state, 1)
    state.notice = `${state.players[1]!.name} places the carrier.`
    return state
  }
  state.phase = 'battle'
  state.current = 0
  handoff(state, 0)
  state.notice = `${state.players[0]!.name} fires first.`
  return state
}

function occupied(player: BattlePlayer, row: number, col: number): boolean {
  return player.ships.some((ship) => ship.cells.some((cell) => cell.row === row && cell.col === col))
}

function findSpot(ships: FleetShip[], length: number, rng: Rng): { row: number; col: number }[] | null {
  const options: { row: number; col: number }[][] = []
  for (const direction of ['h', 'v'] as const) {
    for (let row = 0; row < 10; row += 1) {
      for (let col = 0; col < 10; col += 1) {
        const cellsForShip = shipCells(row, col, length, direction)
        if (!cellsForShip) continue
        if (cellsForShip.some((cell) => ships.some((ship) => ship.cells.some((taken) => taken.row === cell.row && taken.col === cell.col)))) continue
        options.push(cellsForShip)
      }
    }
  }
  if (options.length === 0) return null
  return options[Math.floor(rng() * options.length)]!
}

function lineExtensions(hits: { row: number; col: number }[], grid: Shot[][]): { row: number; col: number }[] {
  const extra: { row: number; col: number }[] = []
  for (let i = 0; i < hits.length; i += 1) {
    for (let j = i + 1; j < hits.length; j += 1) {
      const a = hits[i]!
      const b = hits[j]!
      if (a.row === b.row) {
        const cols = hits.filter((hit) => hit.row === a.row).map((hit) => hit.col)
        pushEnd(extra, grid, a.row, Math.min(...cols) - 1, true)
        pushEnd(extra, grid, a.row, Math.max(...cols) + 1, true)
      }
      if (a.col === b.col) {
        const rows = hits.filter((hit) => hit.col === a.col).map((hit) => hit.row)
        pushEnd(extra, grid, Math.min(...rows) - 1, a.col, false)
        pushEnd(extra, grid, Math.max(...rows) + 1, a.col, false)
      }
    }
  }
  return unique(extra)
}

function pushEnd(bucket: { row: number; col: number }[], grid: Shot[][], row: number, col: number, horizontal: boolean) {
  void horizontal
  if (row < 0 || col < 0 || row > 9 || col > 9) return
  if (grid[row]![col] === 'unknown') bucket.push({ row, col })
}

function orthogonal(cell: { row: number; col: number }): { row: number; col: number }[] {
  return [
    { row: cell.row - 1, col: cell.col },
    { row: cell.row + 1, col: cell.col },
    { row: cell.row, col: cell.col - 1 },
    { row: cell.row, col: cell.col + 1 },
  ].filter((item) => item.row >= 0 && item.col >= 0 && item.row <= 9 && item.col <= 9)
}

function cells(grid: Shot[][], kind: Shot): { row: number; col: number }[] {
  const found: { row: number; col: number }[] = []
  for (let row = 0; row < 10; row += 1) {
    for (let col = 0; col < 10; col += 1) if (grid[row]![col] === kind) found.push({ row, col })
  }
  return found
}

function unique(list: { row: number; col: number }[]): { row: number; col: number }[] {
  const seen = new Set<string>()
  return list.filter((cell) => {
    const key = `${cell.row},${cell.col}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function pick<T>(list: T[], rng: Rng): T {
  return list[Math.floor(rng() * list.length)]!
}

function makePlayer(name: string, index: number): BattlePlayer {
  return {
    name: name.trim() || `Player ${index}`,
    ships: [],
    queue: SHIPS.map((ship) => ship.id),
    direction: 'h',
    received: Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => false)),
  }
}

function handoff(state: BattleshipState, viewer: number) {
  if (state.viewer === viewer) return
  state.viewer = viewer
  state.serial += 1
}

function mustOk(result: Action): BattleshipState {
  if (result.ok === false) throw new Error(result.reason)
  return result.state
}

function fail(reason: string): Action {
  return { ok: false, reason }
}

function succeed(state: BattleshipState): Action {
  return { ok: true, state }
}

function clone(state: BattleshipState): BattleshipState {
  return structuredClone(state)
}
