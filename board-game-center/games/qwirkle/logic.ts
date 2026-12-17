import { shuffle, type Rng } from '../../lib/random'

export const SHAPES = ['circle', 'square', 'diamond', 'clover', 'star4', 'star8'] as const
export const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const
export type Shape = (typeof SHAPES)[number]
export type QwirkleColor = (typeof COLORS)[number]
export type Tile = { id: number; shape: Shape; color: QwirkleColor }

/** Tile inks. Yellow is lemon and orange is a deep red-orange so they stay apart on the dark tile; red is crimson. */
export const TILE_INK: Record<QwirkleColor, string> = {
  red: '#C8102E',
  orange: '#F2611D',
  yellow: '#FFE135',
  green: '#3DDC6A',
  blue: '#7EB6FF',
  purple: '#A855F7',
}
export type Placement = { x: number; y: number; tileId: number }
export type QwirkleResult = { ok: true; state: QwirkleState } | { ok: false; reason: string }
export type Preview = { ok: true; points: number; qwirkles: number } | { ok: false; reason: string }

export type QwirkleState = {
  names: string[]
  pawn: string[]
  grid: Record<string, Tile>
  racks: Tile[][]
  bag: Tile[]
  scores: number[]
  current: number
  viewer: number
  phase: 'play' | 'over'
  winners: number[]
  serial: number
  log: string[]
  lastPlay: string
}

const PAWNS = ['#e4b15a', '#d64545', '#3d8a4a', '#3d6fbf']

export function groupSize(tiles: readonly Tile[]): number {
  let best = 0
  for (const color of COLORS) best = Math.max(best, tiles.filter((tile) => tile.color === color).length)
  for (const shape of SHAPES) best = Math.max(best, tiles.filter((tile) => tile.shape === shape).length)
  return best
}

export function openingPlayer(racks: readonly (readonly Tile[])[]): number {
  let best = -1
  let player = 0
  racks.forEach((rack, index) => {
    const size = groupSize(rack)
    if (size > best) {
      best = size
      player = index
    }
  })
  return player
}

export function createQwirkle(names: string[], rng: Rng = Math.random): QwirkleState {
  const clean = names.map((name) => name.trim()).filter(Boolean)
  if (clean.length < 2 || clean.length > 4) throw new Error('Qwirkle needs 2 to 4 players.')
  const tiles: Tile[] = []
  let id = 0
  for (const color of COLORS) {
    for (const shape of SHAPES) {
      for (let copy = 0; copy < 3; copy++) tiles.push({ id: id++, shape, color })
    }
  }
  const bag = shuffle(tiles, rng)
  const racks = clean.map(() => bag.splice(0, 6))
  const starter = openingPlayer(racks)
  return {
    names: clean,
    pawn: clean.map((_, index) => PAWNS[index]!),
    grid: {},
    racks,
    bag,
    scores: clean.map(() => 0),
    current: starter,
    viewer: starter,
    phase: 'play',
    winners: [],
    serial: 0,
    log: [`${clean[starter]} starts.`],
    lastPlay: '',
  }
}

export function previewPlay(state: QwirkleState, placements: Placement[]): Preview {
  return assess(state, placements)
}

export function legalSquares(state: QwirkleState, placements: Placement[], tile: Tile): { x: number; y: number }[] {
  const occupied = new Set<string>(Object.keys(state.grid))
  for (const placement of placements) occupied.add(key(placement.x, placement.y))
  const seeds = occupied.size === 0 ? [{ x: 0, y: 0 }] : [...occupied].flatMap((cell) => neighbors(cell))
  const seen = new Set<string>()
  const open: { x: number; y: number }[] = []
  for (const spot of seeds) {
    const id = key(spot.x, spot.y)
    if (occupied.has(id) || seen.has(id)) continue
    seen.add(id)
    const preview = assess(state, [...placements, { x: spot.x, y: spot.y, tileId: tile.id }])
    if (preview.ok) open.push(spot)
  }
  return open
}

export function playTiles(state: QwirkleState, placements: Placement[]): QwirkleResult {
  const preview = assess(state, placements)
  if (preview.ok === false) return preview
  const next = structuredClone(state)
  const rack = next.racks[next.current]!
  for (const placement of placements) {
    const index = rack.findIndex((tile) => tile.id === placement.tileId)
    const tile = rack.splice(index, 1)[0]!
    next.grid[key(placement.x, placement.y)] = tile
  }
  next.scores[next.current] = (next.scores[next.current] ?? 0) + preview.points
  while (rack.length < 6 && next.bag.length > 0) rack.push(next.bag.pop()!)
  const qwirkle = preview.qwirkles > 0 ? `, ${preview.qwirkles} Qwirkle` : ''
  next.lastPlay = `${next.names[next.current]} scores ${preview.points}${qwirkle}`
  next.log = [...next.log, next.lastPlay].slice(-8)
  if (rack.length === 0 && next.bag.length === 0) {
    next.scores[next.current] = (next.scores[next.current] ?? 0) + 6
    next.lastPlay = `${next.names[next.current]} empties the rack and scores 6 more.`
    next.log = [...next.log, next.lastPlay].slice(-8)
    return { ok: true, state: finish(next) }
  }
  advance(next)
  return { ok: true, state: next }
}

export function exchangeTiles(state: QwirkleState, tileIds: number[], rng: Rng = Math.random): QwirkleResult {
  if (state.phase !== 'play') return { ok: false, reason: 'The game is over.' }
  if (tileIds.length === 0) return { ok: false, reason: 'Choose at least one tile to trade.' }
  if (new Set(tileIds).size !== tileIds.length) return { ok: false, reason: 'Each tile can be traded once.' }
  const rack = state.racks[state.current]!
  if (tileIds.some((id) => !rack.some((tile) => tile.id === id))) return { ok: false, reason: 'Those tiles are not on your rack.' }
  if (state.bag.length < tileIds.length) return { ok: false, reason: 'The bag does not have enough tiles for that trade.' }
  const next = structuredClone(state)
  const mine = next.racks[next.current]!
  const returned: Tile[] = []
  for (const id of tileIds) returned.push(mine.splice(mine.findIndex((tile) => tile.id === id), 1)[0]!)
  next.bag.push(...returned)
  next.bag = shuffle(next.bag, rng)
  for (let i = 0; i < returned.length; i++) mine.push(next.bag.pop()!)
  next.lastPlay = `${next.names[next.current]} trades ${returned.length}`
  next.log = [...next.log, next.lastPlay].slice(-8)
  advance(next)
  return { ok: true, state: next }
}

export function statusText(state: QwirkleState): string {
  if (state.phase === 'over') {
    const names = state.winners.map((index) => state.names[index]).join(' and ')
    return state.winners.length > 1 ? `${names} tie` : `${names} wins`
  }
  return `${state.names[state.current]} to play`
}

function assess(state: QwirkleState, placements: Placement[]): Preview {
  if (state.phase !== 'play') return { ok: false, reason: 'The game is over.' }
  if (placements.length === 0) return { ok: false, reason: 'Place at least one tile.' }
  const rack = state.racks[state.current]!
  const used = new Set<number>()
  const rows = new Set<number>()
  const cols = new Set<number>()
  for (const placement of placements) {
    if (used.has(placement.tileId)) return { ok: false, reason: 'That tile was used twice.' }
    used.add(placement.tileId)
    if (!rack.some((tile) => tile.id === placement.tileId)) return { ok: false, reason: 'That tile is not on your rack.' }
    if (state.grid[key(placement.x, placement.y)]) return { ok: false, reason: 'That square is taken.' }
    if (placements.some((other) => other !== placement && other.x === placement.x && other.y === placement.y)) return { ok: false, reason: 'Two tiles cannot share a square.' }
    rows.add(placement.y)
    cols.add(placement.x)
  }
  if (rows.size > 1 && cols.size > 1) return { ok: false, reason: 'Tiles must sit in one row or one column.' }
  const horizontal = rows.size === 1
  const grid = { ...state.grid }
  for (const placement of placements) grid[key(placement.x, placement.y)] = rack.find((tile) => tile.id === placement.tileId)!
  const anchor = placements[0]!
  const span = horizontal ? expand(grid, anchor.x, anchor.y, 1, 0) : expand(grid, anchor.x, anchor.y, 0, 1)
  const along = horizontal ? placements.map((placement) => placement.x) : placements.map((placement) => placement.y)
  const min = Math.min(...along)
  const max = Math.max(...along)
  for (let cursor = min; cursor <= max; cursor++) {
    const id = horizontal ? key(cursor, anchor.y) : key(anchor.x, cursor)
    if (!grid[id]) return { ok: false, reason: 'Leave no gaps in the line.' }
  }
  if (!placements.every((placement) => span.some((cell) => cell === key(placement.x, placement.y)))) return { ok: false, reason: 'Tiles must form one line.' }
  const boardWasEmpty = Object.keys(state.grid).length === 0
  if (!boardWasEmpty && !placements.some((placement) => touchesOld(state.grid, placement.x, placement.y))) {
    return { ok: false, reason: 'The line must touch a tile already on the board.' }
  }
  const lines = collectLines(grid, placements)
  for (const line of lines) {
    if (line.length > 6) return { ok: false, reason: 'A line cannot be longer than 6.' }
    if (!compatible(line.map((cell) => grid[cell]!))) return { ok: false, reason: 'A line must share one color or one shape, with no repeats.' }
  }
  let points = 0
  let qwirkles = 0
  if (lines.length === 0) points = placements.length
  for (const line of lines) {
    if (line.length === 6) {
      points += 12
      qwirkles += 1
    } else points += line.length
  }
  return { ok: true, points, qwirkles }
}

function compatible(tiles: Tile[]): boolean {
  if (tiles.length <= 1) return true
  const sameColor = tiles.every((tile) => tile.color === tiles[0]!.color)
  const sameShape = tiles.every((tile) => tile.shape === tiles[0]!.shape)
  if (sameColor === sameShape) return false
  const marks = new Set(tiles.map((tile) => (sameColor ? tile.shape : tile.color)))
  return marks.size === tiles.length
}

function collectLines(grid: Record<string, Tile>, placements: Placement[]): string[][] {
  const seen = new Set<string>()
  const lines: string[][] = []
  for (const placement of placements) {
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
      const line = expand(grid, placement.x, placement.y, dx, dy)
      if (line.length < 2) continue
      const mark = `${line[0]}:${dx}`
      if (seen.has(mark)) continue
      seen.add(mark)
      lines.push(line)
    }
  }
  return lines
}

function expand(grid: Record<string, Tile>, x: number, y: number, dx: number, dy: number): string[] {
  let cx = x
  let cy = y
  while (grid[key(cx - dx, cy - dy)]) {
    cx -= dx
    cy -= dy
  }
  const cells: string[] = []
  while (grid[key(cx, cy)]) {
    cells.push(key(cx, cy))
    cx += dx
    cy += dy
  }
  return cells
}

function touchesOld(grid: Record<string, Tile>, x: number, y: number): boolean {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => Boolean(grid[key(x + dx!, y + dy!)]))
}

function neighbors(cell: string): { x: number; y: number }[] {
  const [x, y] = cell.split(',').map(Number)
  return [
    { x: x! + 1, y: y! },
    { x: x! - 1, y: y! },
    { x: x!, y: y! + 1 },
    { x: x!, y: y! - 1 },
  ]
}

function finish(state: QwirkleState): QwirkleState {
  const best = Math.max(...state.scores)
  state.winners = state.scores.map((score, index) => (score === best ? index : -1)).filter((index) => index >= 0)
  state.phase = 'over'
  state.serial += 1
  return state
}

function advance(state: QwirkleState) {
  state.current = (state.current + 1) % state.names.length
  state.viewer = state.current
  state.serial += 1
}

function key(x: number, y: number): string {
  return `${x},${y}`
}
