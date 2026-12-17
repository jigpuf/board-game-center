export type Edge = 'F' | 'R' | 'C'

export type TileTemplate = {
  key: string
  edges: [Edge, Edge, Edge, Edge]
  cities: number[][]
  roads: number[][]
  monastery: boolean
  pennant: number
  count: number
  start?: boolean
}

export type OrientedTile = {
  key: string
  edges: [Edge, Edge, Edge, Edge]
  cities: number[][]
  roads: number[][]
  monastery: boolean
  pennant: number
  rotation: number
}

const city = (edges: [Edge, Edge, Edge, Edge], cities: number[][], extra: Partial<TileTemplate> = {}): TileTemplate => ({
  key: extra.key ?? '',
  edges,
  cities,
  roads: extra.roads ?? [],
  monastery: false,
  pennant: extra.pennant ?? -1,
  count: extra.count ?? 1,
  start: extra.start,
})

export const TEMPLATES: TileTemplate[] = [
  { key: 'cloister', edges: ['F', 'F', 'F', 'F'], cities: [], roads: [], monastery: true, pennant: -1, count: 4 },
  { key: 'cloister-road', edges: ['R', 'F', 'F', 'F'], cities: [], roads: [[0]], monastery: true, pennant: -1, count: 2 },
  { key: 'road-straight', edges: ['R', 'F', 'R', 'F'], cities: [], roads: [[0, 2]], monastery: false, pennant: -1, count: 8 },
  { key: 'road-curve', edges: ['R', 'R', 'F', 'F'], cities: [], roads: [[0, 1]], monastery: false, pennant: -1, count: 9 },
  { key: 'road-tee', edges: ['R', 'R', 'R', 'F'], cities: [], roads: [[0, 1, 2]], monastery: false, pennant: -1, count: 4 },
  { key: 'road-cross', edges: ['R', 'R', 'R', 'R'], cities: [], roads: [[0, 1, 2, 3]], monastery: false, pennant: -1, count: 1 },
  city(['C', 'F', 'F', 'F'], [[0]], { key: 'city-cap', count: 5 }),
  city(['C', 'F', 'R', 'F'], [[0]], { key: 'city-road', roads: [[2]], count: 4, start: true }),
  city(['C', 'R', 'R', 'F'], [[0]], { key: 'city-curve', roads: [[1, 2]], count: 3 }),
  city(['C', 'F', 'R', 'R'], [[0]], { key: 'city-curve-mirror', roads: [[2, 3]], count: 3 }),
  city(['C', 'R', 'R', 'R'], [[0]], { key: 'city-tee', roads: [[1, 2, 3]], count: 3 }),
  city(['C', 'C', 'F', 'F'], [[0], [1]], { key: 'cities-corner', count: 2 }),
  city(['C', 'F', 'C', 'F'], [[0], [2]], { key: 'cities-opposite', count: 3 }),
  city(['C', 'C', 'F', 'F'], [[0, 1]], { key: 'city-corner', count: 3 }),
  city(['C', 'C', 'F', 'F'], [[0, 1]], { key: 'city-corner-pennant', pennant: 0, count: 2 }),
  city(['C', 'C', 'R', 'R'], [[0, 1]], { key: 'city-corner-road', roads: [[2, 3]], count: 3 }),
  city(['C', 'C', 'R', 'R'], [[0, 1]], { key: 'city-corner-road-pennant', roads: [[2, 3]], pennant: 0, count: 2 }),
  city(['C', 'F', 'C', 'F'], [[0, 2]], { key: 'city-tunnel', count: 1 }),
  city(['C', 'F', 'C', 'F'], [[0, 2]], { key: 'city-tunnel-pennant', pennant: 0, count: 2 }),
  city(['C', 'C', 'C', 'F'], [[0, 1, 2]], { key: 'city-three', count: 3 }),
  city(['C', 'C', 'C', 'F'], [[0, 1, 2]], { key: 'city-three-pennant', pennant: 0, count: 1 }),
  city(['C', 'C', 'C', 'R'], [[0, 1, 2]], { key: 'city-three-road', roads: [[3]], count: 1 }),
  city(['C', 'C', 'C', 'R'], [[0, 1, 2]], { key: 'city-three-road-pennant', roads: [[3]], pennant: 0, count: 2 }),
  city(['C', 'C', 'C', 'C'], [[0, 1, 2, 3]], { key: 'city-full', pennant: 0, count: 1 }),
]

export function tileCount(): number {
  return TEMPLATES.reduce((sum, tile) => sum + tile.count, 0)
}

export function rotateTile(tile: OrientedTile | TileTemplate, turns: number): OrientedTile {
  const turn = ((turns % 4) + 4) % 4
  const edges: Edge[] = ['F', 'F', 'F', 'F']
  for (let edge = 0; edge < 4; edge += 1) edges[(edge + turn) % 4] = tile.edges[edge]!
  const spin = (group: number[]) => group.map((edge) => (edge + turn) % 4).sort((a, b) => a - b)
  return {
    key: tile.key,
    edges: edges as [Edge, Edge, Edge, Edge],
    cities: tile.cities.map(spin),
    roads: tile.roads.map(spin),
    monastery: tile.monastery,
    pennant: tile.pennant,
    rotation: ((tile as OrientedTile).rotation ?? 0) + turn,
  }
}

export function freshDeck(rng: () => number = Math.random): { start: OrientedTile; draw: OrientedTile[] } {
  const bag: OrientedTile[] = []
  for (const template of TEMPLATES) {
    for (let copy = 0; copy < template.count; copy += 1) {
      bag.push(rotateTile({ ...template, rotation: 0 }, 0))
    }
  }
  const startIndex = bag.findIndex((tile) => tile.key === 'city-road')
  const start = bag.splice(startIndex, 1)[0]!
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const swap = bag[i]!
    bag[i] = bag[j]!
    bag[j] = swap
  }
  return { start, draw: bag }
}
