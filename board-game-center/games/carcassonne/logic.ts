import { freshDeck, rotateTile, type OrientedTile } from './tiles'

export type MeepleSpot = { kind: 'city' | 'road' | 'monastery'; index: number }

export type Placed = {
  x: number
  y: number
  tile: OrientedTile
  meeple: { player: number; spot: MeepleSpot } | null
}

export type Player = { name: string; color: string; meeples: number; score: number }

export type CarcassonneState = {
  placed: Record<string, Placed>
  deck: OrientedTile[]
  current: OrientedTile | null
  players: Player[]
  turn: number
  phase: 'place' | 'meeple' | 'over'
  pending: { x: number; y: number } | null
  note: string
}

const COLORS = ['#e4b15a', '#d64545', '#8fd0cb', '#3d8a4a', '#a855f7']
const LINK = [
  { dx: 0, dy: -1, edge: 2 },
  { dx: 1, dy: 0, edge: 3 },
  { dx: 0, dy: 1, edge: 0 },
  { dx: -1, dy: 0, edge: 1 },
]

export function cellKey(x: number, y: number): string {
  return `${x},${y}`
}

export function createCarcassonne(names: string[], rng: () => number = Math.random): CarcassonneState {
  if (names.length < 2 || names.length > 5) throw new Error('Carcassonne seats 2 to 5 players.')
  const { start, draw } = freshDeck(rng)
  const placed: Record<string, Placed> = {
    [cellKey(0, 0)]: { x: 0, y: 0, tile: start, meeple: null },
  }
  const players = names.map((name, index) => ({
    name: name.trim() || `Player ${index + 1}`,
    color: COLORS[index]!,
    meeples: 7,
    score: 0,
  }))
  return drawNext({ placed, deck: draw, current: null, players, turn: 0, phase: 'place', pending: null, note: 'The start tile is down.' })
}

export function canPlace(placed: Record<string, Placed>, x: number, y: number, tile: OrientedTile): boolean {
  if (placed[cellKey(x, y)]) return false
  let touching = false
  for (let edge = 0; edge < 4; edge += 1) {
    const link = LINK[edge]!
    const neighbor = placed[cellKey(x + link.dx, y + link.dy)]
    if (!neighbor) continue
    touching = true
    if (tile.edges[edge] !== neighbor.tile.edges[link.edge]) return false
  }
  return touching
}

export function legalCells(placed: Record<string, Placed>, tile: OrientedTile): { x: number; y: number }[] {
  const spots = new Map<string, { x: number; y: number }>()
  for (const item of Object.values(placed)) {
    for (const link of LINK) {
      const x = item.x + link.dx
      const y = item.y + link.dy
      if (!placed[cellKey(x, y)]) spots.set(cellKey(x, y), { x, y })
    }
  }
  return [...spots.values()].filter((spot) => canPlace(placed, spot.x, spot.y, tile))
}

export function anyRotationFits(placed: Record<string, Placed>, tile: OrientedTile): boolean {
  return [0, 1, 2, 3].some((turn) => legalCells(placed, rotateTile(tile, turn)).length > 0)
}

export function rotateCurrent(state: CarcassonneState): CarcassonneState {
  if (state.phase !== 'place' || !state.current) return state
  return { ...state, current: rotateTile(state.current, 1) }
}

type Node = { x: number; y: number; index: number }

function trace(placed: Record<string, Placed>, x: number, y: number, kind: 'city' | 'road', index: number) {
  const seen = new Set<string>()
  const nodes: Node[] = []
  const meeples: { player: number }[] = []
  let open = 0
  let pennants = 0
  const visit = (cx: number, cy: number, groupIndex: number) => {
    const id = `${cx},${cy},${groupIndex}`
    if (seen.has(id)) return
    seen.add(id)
    nodes.push({ x: cx, y: cy, index: groupIndex })
    const placedTile = placed[cellKey(cx, cy)]!
    const groups = kind === 'city' ? placedTile.tile.cities : placedTile.tile.roads
    const group = groups[groupIndex] ?? []
    if (kind === 'city' && placedTile.tile.pennant === groupIndex) pennants += 1
    if (placedTile.meeple && placedTile.meeple.spot.kind === kind && placedTile.meeple.spot.index === groupIndex) {
      meeples.push({ player: placedTile.meeple.player })
    }
    for (const edge of group) {
      const link = LINK[edge]!
      const neighbor = placed[cellKey(cx + link.dx, cy + link.dy)]
      if (!neighbor) {
        open += 1
        continue
      }
      const neighborGroups = kind === 'city' ? neighbor.tile.cities : neighbor.tile.roads
      const next = neighborGroups.findIndex((item) => item.includes(link.edge))
      if (next < 0) open += 1
      else visit(neighbor.x, neighbor.y, next)
    }
  }
  visit(x, y, index)
  return { nodes, open, meeples, pennants, tiles: new Set(nodes.map((node) => cellKey(node.x, node.y))) }
}

export function featurePoints(kind: 'city' | 'road' | 'monastery', tiles: number, pennants: number, complete: boolean): number {
  if (kind === 'road') return tiles
  if (kind === 'monastery') return complete ? 9 : 1 + tiles
  return (complete ? 2 : 1) * tiles + (complete ? 2 : 1) * pennants
}

function monasteryTiles(placed: Record<string, Placed>, x: number, y: number): number {
  let filled = 0
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue
      if (placed[cellKey(x + dx, y + dy)]) filled += 1
    }
  }
  return filled
}

function award(players: Player[], meeples: { player: number }[], points: number): Player[] {
  if (meeples.length === 0 || points === 0) {
    return players.map((player, index) => ({
      ...player,
      meeples: player.meeples + meeples.filter((item) => item.player === index).length,
    }))
  }
  const counts = meeples.reduce<Record<number, number>>((bag, item) => {
    bag[item.player] = (bag[item.player] ?? 0) + 1
    return bag
  }, {})
  const best = Math.max(...Object.values(counts))
  return players.map((player, index) => ({
    ...player,
    score: player.score + (counts[index] === best ? points : 0),
    meeples: player.meeples + (counts[index] ?? 0),
  }))
}

function clearMeeples(placed: Record<string, Placed>, nodes: { x: number; y: number; kind: MeepleSpot['kind']; index: number }[]): Record<string, Placed> {
  const next = { ...placed }
  for (const node of nodes) {
    const key = cellKey(node.x, node.y)
    const tile = next[key]
    if (!tile?.meeple) continue
    if (tile.meeple.spot.kind === node.kind && tile.meeple.spot.index === node.index) next[key] = { ...tile, meeple: null }
  }
  return next
}

function scoreCompleted(state: CarcassonneState, origin: { x: number; y: number }): CarcassonneState {
  let placed = state.placed
  let players = state.players
  const scored = new Set<string>()
  const tile = placed[cellKey(origin.x, origin.y)]!.tile
  const jobs: { kind: 'city' | 'road'; index: number }[] = [
    ...tile.cities.map((_, index) => ({ kind: 'city' as const, index })),
    ...tile.roads.map((_, index) => ({ kind: 'road' as const, index })),
  ]
  for (const job of jobs) {
    const found = trace(placed, origin.x, origin.y, job.kind, job.index)
    const id = found.nodes.map((node) => `${node.x},${node.y},${job.kind},${node.index}`).sort().join('|')
    if (scored.has(id) || found.open > 0) continue
    scored.add(id)
    const points = featurePoints(job.kind, found.tiles.size, found.pennants, true)
    players = award(players, found.meeples, points)
    placed = clearMeeples(placed, found.nodes.map((node) => ({ ...node, kind: job.kind })))
  }
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const x = origin.x + dx
      const y = origin.y + dy
      const cloister = placed[cellKey(x, y)]
      if (!cloister?.tile.monastery || !cloister.meeple || cloister.meeple.spot.kind !== 'monastery') continue
      if (monasteryTiles(placed, x, y) < 8) continue
      players = award(players, [{ player: cloister.meeple.player }], 9)
      placed = { ...placed, [cellKey(x, y)]: { ...cloister, meeple: null } }
    }
  }
  return { ...state, placed, players }
}

function drawNext(state: CarcassonneState): CarcassonneState {
  const deck = [...state.deck]
  while (deck.length) {
    const tile = deck.pop()!
    if (anyRotationFits(state.placed, tile)) {
      return { ...state, deck, current: tile, phase: 'place', pending: null, note: `${state.players[state.turn]!.name} places a tile.` }
    }
  }
  return finalScore({ ...state, deck, current: null, phase: 'over', pending: null })
}

function finalScore(state: CarcassonneState): CarcassonneState {
  let players = state.players
  const seen = new Set<string>()
  for (const tile of Object.values(state.placed)) {
    if (!tile.meeple) continue
    const spot = tile.meeple.spot
    if (spot.kind === 'monastery') {
      const around = monasteryTiles(state.placed, tile.x, tile.y)
      players = award(players, [{ player: tile.meeple.player }], featurePoints('monastery', around, 0, false))
      continue
    }
    const found = trace(state.placed, tile.x, tile.y, spot.kind, spot.index)
    const id = found.nodes.map((node) => `${node.x},${node.y},${spot.kind},${node.index}`).sort().join('|')
    if (seen.has(id)) continue
    seen.add(id)
    const points = featurePoints(spot.kind, found.tiles.size, found.pennants, false)
    players = award(players, found.meeples, points)
  }
  const winner = players.reduce((best, player) => (player.score > best.score ? player : best), players[0]!)
  return { ...state, players, phase: 'over', note: `${winner.name} leads with ${winner.score}.` }
}

export function placeTile(state: CarcassonneState, x: number, y: number): CarcassonneState {
  if (state.phase !== 'place' || !state.current || !canPlace(state.placed, x, y, state.current)) return state
  const placed = {
    ...state.placed,
    [cellKey(x, y)]: { x, y, tile: state.current, meeple: null },
  }
  const next = { ...state, placed, pending: { x, y }, current: null }
  if (legalMeeples(next).length === 0 || next.players[next.turn]!.meeples === 0) return advance(scoreCompleted(next, { x, y }))
  return { ...next, phase: 'meeple', note: 'Place a meeple, or skip.' }
}

export function legalMeeples(state: CarcassonneState): MeepleSpot[] {
  if (!state.pending) return []
  const tile = state.placed[cellKey(state.pending.x, state.pending.y)]
  if (!tile) return []
  const spots: MeepleSpot[] = []
  tile.tile.cities.forEach((_, index) => {
    const found = trace(state.placed, tile.x, tile.y, 'city', index)
    if (found.meeples.length === 0) spots.push({ kind: 'city', index })
  })
  tile.tile.roads.forEach((_, index) => {
    const found = trace(state.placed, tile.x, tile.y, 'road', index)
    if (found.meeples.length === 0) spots.push({ kind: 'road', index })
  })
  if (tile.tile.monastery) spots.push({ kind: 'monastery', index: 0 })
  return spots
}

export function deployMeeple(state: CarcassonneState, spot: MeepleSpot | null): CarcassonneState {
  if (state.phase !== 'meeple' || !state.pending) return state
  let placed = state.placed
  let players = state.players
  if (spot) {
    const allowed = legalMeeples(state).some((item) => item.kind === spot.kind && item.index === spot.index)
    if (!allowed || players[state.turn]!.meeples <= 0) return state
    const key = cellKey(state.pending.x, state.pending.y)
    placed = { ...placed, [key]: { ...placed[key]!, meeple: { player: state.turn, spot } } }
    players = players.map((player, index) => (index === state.turn ? { ...player, meeples: player.meeples - 1 } : player))
  }
  return advance(scoreCompleted({ ...state, placed, players }, state.pending))
}

function advance(state: CarcassonneState): CarcassonneState {
  const turn = (state.turn + 1) % state.players.length
  return drawNext({ ...state, turn, pending: null })
}

export function followerLabel(spot: MeepleSpot): string {
  if (spot.kind === 'monastery') return 'Cloister'
  if (spot.kind === 'city') return 'City'
  return 'Road'
}
