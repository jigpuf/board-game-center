import { mulberry32, type Rng } from '../../lib/random'
import { labelOf, ringPath } from './geometry'
import { CLASSIC_RINGS, WORLD_VIEW } from './world'

export type MapSize = 'small' | 'medium' | 'large'
export type Territory = { id: string; name: string; continent: string; d: string; label: [number, number]; ring: [number, number][] }
export type Continent = { id: string; name: string; bonus: number; color: string }
export type Link = { a: string; b: string; sea: boolean }
export type MapData = {
  kind: 'classic' | 'random'
  name: string
  seed: number | null
  size: MapSize | null
  viewBox: [number, number]
  territories: Territory[]
  continents: Continent[]
  links: Link[]
  drawStyle: 'blobs' | 'landmass'
}

export const SIZE_COUNT: Record<MapSize, number> = { small: 24, medium: 42, large: 60 }
const COLORS = ['#3d6fbf', '#3d8a4a', '#e4b15a', '#d4a017', '#d64545', '#9a4d9a', '#4c8dff', '#c45a6a']

export function continentBonus(territoryCount: number, externalBorders: number): number {
  return Math.max(2, Math.round(territoryCount * 0.5 + externalBorders * 0.25))
}

export function neighborsOf(map: MapData, id: string, kind: 'any' | 'land' = 'any'): string[] {
  const names: string[] = []
  for (const link of map.links) {
    if (kind === 'land' && link.sea) continue
    if (link.a === id) names.push(link.b)
    else if (link.b === id) names.push(link.a)
  }
  return names
}

export function generateMap(seed: number, size: MapSize, continentCount: number): MapData {
  const count = SIZE_COUNT[size]
  const continents = Math.min(Math.max(3, continentCount), Math.min(8, Math.floor(count / 3)))
  const rng = mulberry32(seed >>> 0)
  const shares = Array.from({ length: continents }, () => Math.floor(count / continents))
  const extra = count - shares.reduce((sum, value) => sum + value, 0)
  for (let i = 0; i < extra; i++) shares[i] = (shares[i] ?? 0) + 1
  const centers = Array.from({ length: continents }, (_, index) => {
    const angle = (index / continents) * Math.PI * 2 + rng() * 0.35
    const orbit = 0.26 + rng() * 0.08
    return { x: 0.5 + Math.cos(angle) * orbit, y: 0.48 + Math.sin(angle) * orbit * 0.78, radius: 0.11 + rng() * 0.045 }
  })
  const sites: { x: number; y: number; continent: number }[] = []
  for (let continent = 0; continent < continents; continent++) {
    const center = centers[continent]!
    for (let n = 0; n < (shares[continent] ?? 0); n++) {
      const angle = rng() * Math.PI * 2
      const distance = Math.sqrt(rng()) * center.radius * 0.92
      sites.push({ x: center.x + Math.cos(angle) * distance, y: center.y + Math.sin(angle) * distance, continent })
    }
  }
  const width = 240
  const height = 150
  let grid = paint(sites, centers, width, height, seed)
  for (let attempt = 0; attempt < 6; attempt++) {
    const tally = tallyPixels(grid, sites.length)
    const empty = tally.findIndex((pixels) => pixels === 0)
    if (empty < 0) break
    const site = sites[empty]!
    const center = centers[site.continent]!
    site.x += (center.x - site.x) * 0.45
    site.y += (center.y - site.y) * 0.45
    grid = paint(sites, centers, width, height, seed)
  }
  grantStrays(grid, sites, width, height)
  bridgeContinents(grid, sites, width, height)
  const land = landLinks(grid, sites.length, width, height)
  ensureComponents(land, sites)
  const sea = seaLanes(sites, centers, rng).filter(([a, b]) => !land.has(a < b ? `${a}|${b}` : `${b}|${a}`))
  const used = new Set<string>()
  const territoryNames = sites.map(() => fantasyName(rng, used))
  const continentNames = centers.map((_, index) => continentName(rng, index, used))
  const links: Link[] = [
    ...[...land].map((key) => {
      const [a, b] = key.split('|')
      return { a: `t${a}`, b: `t${b}`, sea: false }
    }),
    ...sea.map(([a, b]) => ({ a: `t${a}`, b: `t${b}`, sea: true })),
  ]
  const territories: Territory[] = sites.map((site, index) => {
    const loop = traceTerritory(grid, index, width, height)
    const label = centroid(grid, index, width, height)
    const ring = scaleRing(loop, width, height)
    return {
      id: `t${index}`,
      name: territoryNames[index]!,
      continent: `c${site.continent}`,
      d: ringPath(ring),
      label,
      ring,
    }
  })
  const continentList: Continent[] = centers.map((_, index) => {
    const members = sites.filter((site) => site.continent === index).length
    const borders = links.filter((link) => {
      const a = sites[Number(link.a.slice(1))]!.continent === index
      const b = sites[Number(link.b.slice(1))]!.continent === index
      return a !== b
    }).length
    return { id: `c${index}`, name: continentNames[index]!, bonus: continentBonus(members, borders), color: COLORS[index % COLORS.length]! }
  })
  return {
    kind: 'random',
    name: 'Random map',
    seed: seed >>> 0,
    size,
    viewBox: [1000, 640],
    territories,
    continents: continentList,
    links,
    drawStyle: 'landmass',
  }
}

const CLASSIC_PLACES: [string, string, string, number, number][] = [
  ['alaska', 'Alaska', 'na', 80, 80],
  ['northwest', 'Northwest Territory', 'na', 175, 68],
  ['greenland', 'Greenland', 'na', 275, 72],
  ['alberta', 'Alberta', 'na', 105, 155],
  ['ontario', 'Ontario', 'na', 195, 150],
  ['quebec', 'Quebec', 'na', 285, 155],
  ['westernus', 'Western United States', 'na', 120, 230],
  ['easternus', 'Eastern United States', 'na', 215, 230],
  ['central', 'Central America', 'na', 185, 305],
  ['venezuela', 'Venezuela', 'sa', 185, 390],
  ['peru', 'Peru', 'sa', 130, 465],
  ['brazil', 'Brazil', 'sa', 235, 455],
  ['argentina', 'Argentina', 'sa', 175, 545],
  ['iceland', 'Iceland', 'eu', 390, 70],
  ['britain', 'Great Britain', 'eu', 455, 120],
  ['scandinavia', 'Scandinavia', 'eu', 545, 68],
  ['westerneu', 'Western Europe', 'eu', 420, 205],
  ['northern', 'Northern Europe', 'eu', 510, 170],
  ['southern', 'Southern Europe', 'eu', 475, 255],
  ['ukraine', 'Ukraine', 'eu', 600, 185],
  ['nafrica', 'North Africa', 'af', 415, 360],
  ['egypt', 'Egypt', 'af', 530, 335],
  ['eastafrica', 'East Africa', 'af', 555, 425],
  ['congo', 'Congo', 'af', 445, 450],
  ['safrica', 'South Africa', 'af', 490, 530],
  ['madagascar', 'Madagascar', 'af', 590, 515],
  ['ural', 'Ural', 'as', 700, 105],
  ['siberia', 'Siberia', 'as', 810, 75],
  ['yakutsk', 'Yakutsk', 'as', 920, 65],
  ['kamchatka', 'Kamchatka', 'as', 1025, 105],
  ['irkutsk', 'Irkutsk', 'as', 880, 160],
  ['mongolia', 'Mongolia', 'as', 780, 185],
  ['japan', 'Japan', 'as', 990, 200],
  ['afghanistan', 'Afghanistan', 'as', 700, 230],
  ['china', 'China', 'as', 820, 250],
  ['middleeast', 'Middle East', 'as', 620, 285],
  ['india', 'India', 'as', 750, 315],
  ['siam', 'Siam', 'as', 860, 340],
  ['indonesia', 'Indonesia', 'au', 910, 430],
  ['newguinea', 'New Guinea', 'au', 1020, 410],
  ['waustralia', 'Western Australia', 'au', 890, 515],
  ['eaustralia', 'Eastern Australia', 'au', 1005, 500],
]

const CLASSIC_LINKS: [string, string][] = [
  ['alaska', 'northwest'], ['alaska', 'alberta'], ['alaska', 'kamchatka'],
  ['northwest', 'greenland'], ['northwest', 'alberta'], ['northwest', 'ontario'],
  ['greenland', 'ontario'], ['greenland', 'quebec'], ['greenland', 'iceland'],
  ['alberta', 'ontario'], ['alberta', 'westernus'],
  ['ontario', 'quebec'], ['ontario', 'westernus'], ['ontario', 'easternus'],
  ['quebec', 'easternus'],
  ['westernus', 'easternus'], ['westernus', 'central'], ['easternus', 'central'],
  ['central', 'venezuela'],
  ['venezuela', 'peru'], ['venezuela', 'brazil'], ['peru', 'brazil'], ['peru', 'argentina'],
  ['brazil', 'argentina'], ['brazil', 'nafrica'],
  ['iceland', 'britain'], ['iceland', 'scandinavia'],
  ['britain', 'scandinavia'], ['britain', 'northern'], ['britain', 'westerneu'],
  ['scandinavia', 'northern'], ['scandinavia', 'ukraine'],
  ['ukraine', 'northern'], ['ukraine', 'southern'], ['ukraine', 'ural'], ['ukraine', 'afghanistan'], ['ukraine', 'middleeast'],
  ['northern', 'westerneu'], ['northern', 'southern'],
  ['southern', 'westerneu'], ['southern', 'egypt'], ['southern', 'nafrica'], ['southern', 'middleeast'],
  ['westerneu', 'nafrica'],
  ['nafrica', 'egypt'], ['nafrica', 'eastafrica'], ['nafrica', 'congo'],
  ['egypt', 'eastafrica'], ['egypt', 'middleeast'],
  ['eastafrica', 'congo'], ['eastafrica', 'safrica'], ['eastafrica', 'madagascar'], ['eastafrica', 'middleeast'],
  ['congo', 'safrica'], ['safrica', 'madagascar'],
  ['ural', 'siberia'], ['ural', 'china'], ['ural', 'afghanistan'],
  ['siberia', 'yakutsk'], ['siberia', 'irkutsk'], ['siberia', 'mongolia'], ['siberia', 'china'],
  ['yakutsk', 'kamchatka'], ['yakutsk', 'irkutsk'],
  ['kamchatka', 'irkutsk'], ['kamchatka', 'mongolia'], ['kamchatka', 'japan'],
  ['irkutsk', 'mongolia'], ['mongolia', 'japan'], ['mongolia', 'china'],
  ['afghanistan', 'china'], ['afghanistan', 'india'], ['afghanistan', 'middleeast'],
  ['china', 'india'], ['china', 'siam'], ['middleeast', 'india'], ['india', 'siam'], ['siam', 'indonesia'],
  ['indonesia', 'newguinea'], ['indonesia', 'waustralia'],
  ['newguinea', 'waustralia'], ['newguinea', 'eaustralia'], ['waustralia', 'eaustralia'],
]

const CLASSIC_CONTINENTS: [string, string, string, number][] = [
  ['na', 'North America', '#3d6fbf', 5],
  ['sa', 'South America', '#3d8a4a', 2],
  ['eu', 'Europe', '#e4b15a', 5],
  ['af', 'Africa', '#d4a017', 3],
  ['as', 'Asia', '#d64545', 7],
  ['au', 'Australia', '#9a4d9a', 2],
]

export const classicMap: MapData = {
  kind: 'classic',
  name: 'Classic World',
  seed: null,
  size: null,
  viewBox: WORLD_VIEW,
  territories: CLASSIC_PLACES.map(([id, name, continent]) => {
    const ring = CLASSIC_RINGS[id]
    if (!ring) throw new Error(`Missing outline for ${id}`)
    return { id, name, continent, d: ringPath(ring), label: labelOf(ring), ring }
  }),
  continents: CLASSIC_CONTINENTS.map(([id, name, color, bonus]) => ({ id, name, color, bonus })),
  links: CLASSIC_LINKS.map(([a, b]) => ({
    a,
    b,
    sea: CLASSIC_PLACES.find((place) => place[0] === a)![2] !== CLASSIC_PLACES.find((place) => place[0] === b)![2],
  })),
  drawStyle: 'landmass',
}

function noise(x: number, y: number, seed: number): number {
  const value = Math.sin(x * 12.9898 + y * 78.233 + seed * 0.017) * 43758.5453
  return value - Math.floor(value)
}

function paint(
  sites: { x: number; y: number; continent: number }[],
  centers: { x: number; y: number; radius: number }[],
  width: number,
  height: number,
  seed: number,
): Int16Array {
  const grid = new Int16Array(width * height)
  grid.fill(-1)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = x / (width - 1)
      const ny = y / (height - 1)
      let continent = -1
      let nearest = Infinity
      for (let index = 0; index < centers.length; index++) {
        const center = centers[index]!
        const distance = Math.hypot(nx - center.x, ny - center.y)
        const limit = center.radius * (0.9 + noise(x, y, seed) * 0.38)
        if (distance < limit && distance < nearest) {
          nearest = distance
          continent = index
        }
      }
      if (continent < 0) continue
      let site = -1
      let best = Infinity
      for (let index = 0; index < sites.length; index++) {
        const candidate = sites[index]!
        if (candidate.continent !== continent) continue
        const distance = (nx - candidate.x) ** 2 + (ny - candidate.y) ** 2
        if (distance < best) {
          best = distance
          site = index
        }
      }
      grid[y * width + x] = site
    }
  }
  return grid
}

function tallyPixels(grid: Int16Array, count: number): number[] {
  const tally = Array.from({ length: count }, () => 0)
  for (const value of grid) if (value >= 0) tally[value] = (tally[value] ?? 0) + 1
  return tally
}

function grantStrays(grid: Int16Array, sites: { x: number; y: number; continent: number }[], width: number, height: number) {
  const tally = tallyPixels(grid, sites.length)
  for (let index = 0; index < sites.length; index++) {
    if ((tally[index] ?? 0) > 0) continue
    const site = sites[index]!
    let best = -1
    let distance = Infinity
    for (let pixel = 0; pixel < grid.length; pixel++) {
      if (grid[pixel]! < 0) continue
      if (sites[grid[pixel]!]!.continent !== site.continent) continue
      const x = pixel % width
      const y = Math.floor(pixel / width)
      const delta = (x / width - site.x) ** 2 + (y / height - site.y) ** 2
      if (delta < distance) {
        distance = delta
        best = pixel
      }
    }
    if (best >= 0) grid[best] = index
  }
}

function bridgeContinents(grid: Int16Array, sites: { continent: number }[], width: number, height: number) {
  const continents = new Set(sites.map((site) => site.continent))
  for (const continent of continents) {
    const members = sites.map((site, index) => (site.continent === continent ? index : -1)).filter((index) => index >= 0)
    const components = componentsOf(members, landLinks(grid, sites.length, width, height))
    while (components.length > 1) {
      const extra = components.pop()!
      const anchor = components[0]!
      const from = pixelOf(grid, extra[0]!, width)
      const to = pixelOf(grid, anchor[0]!, width)
      if (from && to) stamp(grid, from, to, extra[0]!, width)
      components[0] = anchor.concat(extra)
    }
  }
}

function componentsOf(members: number[], links: Set<string>): number[][] {
  const unused = new Set(members)
  const groups: number[][] = []
  for (const start of members) {
    if (!unused.has(start)) continue
    const group: number[] = []
    const queue = [start]
    unused.delete(start)
    while (queue.length > 0) {
      const current = queue.pop()!
      group.push(current)
      for (const other of members) {
        if (!unused.has(other)) continue
        const key = current < other ? `${current}|${other}` : `${other}|${current}`
        if (!links.has(key)) continue
        unused.delete(other)
        queue.push(other)
      }
    }
    groups.push(group)
  }
  return groups
}

function pixelOf(grid: Int16Array, id: number, width: number): [number, number] | null {
  for (let index = 0; index < grid.length; index++) {
    if (grid[index] === id) return [index % width, Math.floor(index / width)]
  }
  return null
}

function stamp(grid: Int16Array, from: [number, number], to: [number, number], id: number, width: number) {
  let x = from[0]
  let y = from[1]
  const dx = Math.abs(to[0] - x)
  const dy = Math.abs(to[1] - y)
  const sx = x < to[0] ? 1 : -1
  const sy = y < to[1] ? 1 : -1
  let error = dx - dy
  while (x !== to[0] || y !== to[1]) {
    const pixel = y * width + x
    if (grid[pixel] === -1) grid[pixel] = id
    const doubled = 2 * error
    if (doubled > -dy) {
      error -= dy
      x += sx
    }
    if (doubled < dx) {
      error += dx
      y += sy
    }
  }
}

function ensureComponents(links: Set<string>, sites: { continent: number }[]) {
  for (const continent of new Set(sites.map((site) => site.continent))) {
    const members = sites.flatMap((site, index) => (site.continent === continent ? [index] : []))
    for (let guard = 0; guard < members.length; guard++) {
      const groups = componentsOf(members, links)
      if (groups.length <= 1) break
      const a = groups[0]![0]!
      const b = groups[1]![0]!
      links.add(a < b ? `${a}|${b}` : `${b}|${a}`)
    }
  }
}

function landLinks(grid: Int16Array, count: number, width: number, height: number): Set<string> {
  const links = new Set<string>()
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const id = grid[y * width + x]!
      if (id < 0) continue
      for (const [nx, ny] of [[x + 1, y], [x, y + 1]] as const) {
        if (nx >= width || ny >= height) continue
        const other = grid[ny * width + nx]!
        if (other < 0 || other === id || other >= count) continue
        links.add(id < other ? `${id}|${other}` : `${other}|${id}`)
      }
    }
  }
  return links
}

function seaLanes(sites: { x: number; y: number; continent: number }[], centers: { x: number; y: number }[], rng: Rng): [number, number][] {
  const continents = centers.length
  const pairs: [number, number, number][] = []
  for (let a = 0; a < continents; a++) {
    for (let b = a + 1; b < continents; b++) {
      pairs.push([a, b, Math.hypot(centers[a]!.x - centers[b]!.x, centers[a]!.y - centers[b]!.y)])
    }
  }
  pairs.sort((left, right) => left[2] - right[2])
  const parent = centers.map((_, index) => index)
  const find = (id: number): number => (parent[id] === id ? id : (parent[id] = find(parent[id]!)))
  const chosen: [number, number][] = []
  for (const [a, b] of pairs) {
    const ra = find(a)
    const rb = find(b)
    if (ra === rb) continue
    parent[ra] = rb
    chosen.push([a, b])
  }
  if (continents >= 4 && rng() < 0.75 && pairs.length > chosen.length) {
    const extra = pairs.find(([a, b]) => !chosen.some(([left, right]) => left === a && right === b))
    if (extra) chosen.push([extra[0], extra[1]])
  }
  return chosen.map(([a, b]) => closestSites(sites, a, b))
}

function closestSites(sites: { x: number; y: number; continent: number }[], a: number, b: number): [number, number] {
  let best: [number, number] = [0, 1]
  let distance = Infinity
  for (let left = 0; left < sites.length; left++) {
    if (sites[left]!.continent !== a) continue
    for (let right = 0; right < sites.length; right++) {
      if (sites[right]!.continent !== b) continue
      const delta = (sites[left]!.x - sites[right]!.x) ** 2 + (sites[left]!.y - sites[right]!.y) ** 2
      if (delta < distance) {
        distance = delta
        best = [left, right]
      }
    }
  }
  return best
}

function centroid(grid: Int16Array, id: number, width: number, height: number): [number, number] {
  let x = 0
  let y = 0
  let count = 0
  for (let index = 0; index < grid.length; index++) {
    if (grid[index] !== id) continue
    x += index % width
    y += Math.floor(index / width)
    count += 1
  }
  if (count === 0) return [500, 320]
  return [((x / count) / width) * 1000, ((y / count) / height) * 640]
}

function traceTerritory(grid: Int16Array, id: number, width: number, height: number): [number, number][] {
  const edges = new Map<string, string[]>()
  const add = (x1: number, y1: number, x2: number, y2: number) => {
    const key = `${x1},${y1}`
    const list = edges.get(key)
    if (list) list.push(`${x2},${y2}`)
    else edges.set(key, [`${x2},${y2}`])
  }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? -1 : grid[y * width + x]!)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (at(x, y) !== id) continue
      if (at(x, y - 1) !== id) add(x, y, x + 1, y)
      if (at(x + 1, y) !== id) add(x + 1, y, x + 1, y + 1)
      if (at(x, y + 1) !== id) add(x + 1, y + 1, x, y + 1)
      if (at(x - 1, y) !== id) add(x, y + 1, x, y)
    }
  }
  if (edges.size === 0) return hull(grid, id, width)
  const start = [...edges.keys()].sort()[0]!
  const points: [number, number][] = []
  let cursor = start
  for (let step = 0; step <= edges.size + 2; step++) {
    const [x, y] = cursor.split(',').map(Number)
    points.push([x!, y!])
    const nexts = edges.get(cursor)
    if (!nexts || nexts.length === 0) return hull(grid, id, width)
    const next = nexts.pop()!
    if (next === start) return smoothLoop(simplify(points))
    cursor = next
  }
  return hull(grid, id, width)
}

function hull(grid: Int16Array, id: number, width: number): [number, number][] {
  const points: [number, number][] = []
  for (let index = 0; index < grid.length; index++) {
    if (grid[index] === id) points.push([index % width, Math.floor(index / width)])
  }
  if (points.length === 0) return [[0, 0], [1, 0], [1, 1]]
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: [number, number][] = []
  for (const point of points) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, point) <= 0) lower.pop()
    lower.push(point)
  }
  const upper: [number, number][] = []
  for (let index = points.length - 1; index >= 0; index--) {
    const point = points[index]!
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, point) <= 0) upper.pop()
    upper.push(point)
  }
  lower.pop()
  upper.pop()
  return smoothLoop(lower.concat(upper))
}

function smoothLoop(points: [number, number][]): [number, number][] {
  if (points.length < 3) return points
  let current = points.filter((_, index) => index % 3 === 0)
  if (current.length < 3) current = points
  for (let pass = 0; pass < 2; pass++) {
    const next: [number, number][] = []
    for (let index = 0; index < current.length; index++) {
      const start = current[index]!
      const end = current[(index + 1) % current.length]!
      next.push([start[0] * 0.75 + end[0] * 0.25, start[1] * 0.75 + end[1] * 0.25])
      next.push([start[0] * 0.25 + end[0] * 0.75, start[1] * 0.25 + end[1] * 0.75])
    }
    current = next
  }
  return current
}

function simplify(points: [number, number][]): [number, number][] {
  if (points.length < 4) return points
  const kept: [number, number][] = []
  for (let index = 0; index < points.length; index++) {
    const previous = points[(index - 1 + points.length) % points.length]!
    const current = points[index]!
    const next = points[(index + 1) % points.length]!
    const cross = (current[0] - previous[0]) * (next[1] - previous[1]) - (current[1] - previous[1]) * (next[0] - previous[0])
    if (cross !== 0) kept.push(current)
  }
  return kept.length >= 3 ? kept : points
}

function scaleRing(points: [number, number][], width: number, height: number): [number, number][] {
  return points.map(([x, y]) => [Math.round((x / width) * 1000 * 10) / 10, Math.round((y / height) * 640 * 10) / 10])
}

const STARTS = ['ash', 'bel', 'cor', 'dun', 'elv', 'fae', 'gar', 'hal', 'isk', 'jor', 'kae', 'lor', 'mor', 'nor', 'ost', 'pel', 'qua', 'ryn', 'sar', 'tor', 'ulm', 'vel', 'wyr', 'zan']
const ENDS = ['dor', 'mir', 'wek', 'os', 'und', 'eth', 'ara', 'ion', 'il', 'en', 'or', 'is', 'a', 'um']
const PREFIXES = ['Amber', 'Silver', 'Iron', 'Verdant', 'Crimson', 'Azure', 'Golden', 'Storm', 'Pale', 'Wild']
const SUFFIXES = ['Reach', 'March', 'Crown', 'Isles', 'Basin', 'Wilds', 'Expanse', 'Shore']

function fantasyName(rng: Rng, used: Set<string>): string {
  for (let attempt = 0; attempt < 40; attempt++) {
    const name = cap(STARTS[Math.floor(rng() * STARTS.length)]!) + ENDS[Math.floor(rng() * ENDS.length)]!
    if (!used.has(name)) {
      used.add(name)
      return name
    }
  }
  const fallback = `Land ${used.size + 1}`
  used.add(fallback)
  return fallback
}

function continentName(rng: Rng, index: number, used: Set<string>): string {
  const name = `${PREFIXES[(index + Math.floor(rng() * PREFIXES.length)) % PREFIXES.length]} ${SUFFIXES[Math.floor(rng() * SUFFIXES.length)]}`
  if (!used.has(name)) {
    used.add(name)
    return name
  }
  return `${name} ${index + 1}`
}

function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
