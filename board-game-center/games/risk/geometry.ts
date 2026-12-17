import type { Link, MapData, Territory } from './map'

export type SeaCurve = { start: [number, number]; control: [number, number]; end: [number, number] }
export type EdgeMarker = { x: number; y: number; text: string }
export type DrawnLink = {
  a: string
  b: string
  wrap: boolean
  curve: SeaCurve | null
  west: EdgeMarker | null
  east: EdgeMarker | null
}

export function ringPath(ring: [number, number][]): string {
  return `${ring.map((point, index) => `${index === 0 ? 'M' : 'L'}${point[0]} ${point[1]}`).join(' ')} Z`
}

export function labelOf(ring: [number, number][]): [number, number] {
  let best: [number, number] = ring[0] ?? [0, 0]
  let bestClearance = -1
  const [minX, minY, maxX, maxY] = bounds(ring)
  const columns = 10
  const rows = 8
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const point: [number, number] = [
        minX + ((maxX - minX) * col) / columns,
        minY + ((maxY - minY) * row) / rows,
      ]
      if (!pointInRing(point, ring)) continue
      const clearance = distanceToRing(point, ring)
      if (clearance > bestClearance) {
        bestClearance = clearance
        best = point
      }
    }
  }
  return [Math.round(best[0] * 10) / 10, Math.round(best[1] * 10) / 10]
}

export function drawLinks(map: MapData): DrawnLink[] {
  const [width] = map.viewBox
  const rings = new Map(map.territories.map((territory) => [territory.id, territory.ring]))
  const drawn: DrawnLink[] = []
  for (const link of map.links) {
    const ringA = rings.get(link.a)
    const ringB = rings.get(link.b)
    if (!ringA || !ringB) continue
    if (sharesBorder(ringA, ringB, 6)) continue
    if (!link.sea && map.kind === 'random') continue
    if (wrapsAround(link, ringA, ringB, width)) {
      drawn.push(wrapMarkers(link, ringA, ringB, width, map))
      continue
    }
    const blockers = map.territories.filter((territory) => territory.id !== link.a && territory.id !== link.b).map((territory) => territory.ring)
    const curve = seaCurve(ringA, ringB, blockers)
    if (!curve) continue
    drawn.push({ a: link.a, b: link.b, wrap: false, curve, west: null, east: null })
  }
  return drawn
}

export function curvePoints(curve: SeaCurve, steps = 24): [number, number][] {
  const points: [number, number][] = []
  for (let step = 0; step <= steps; step++) points.push(quadratic(curve.start, curve.control, curve.end, step / steps))
  return points
}

function quadratic(start: [number, number], control: [number, number], end: [number, number], t: number): [number, number] {
  const stay = 1 - t
  return [
    stay * stay * start[0] + 2 * stay * t * control[0] + t * t * end[0],
    stay * stay * start[1] + 2 * stay * t * control[1] + t * t * end[1],
  ]
}

function seaCurve(ringA: [number, number][], ringB: [number, number][], blockers: [number, number][][]): SeaCurve | null {
  const pairs = coastPairs(ringA, ringB).slice(0, 10)
  for (const pair of pairs) {
    const curve = bow(pair.start, pair.end, blockers)
    if (curve) return curve
  }
  return null
}

function coastPairs(ringA: [number, number][], ringB: [number, number][]): { start: [number, number]; end: [number, number]; distance: number }[] {
  const pairs: { start: [number, number]; end: [number, number]; distance: number }[] = []
  for (const start of coastSamples(ringA)) {
    for (const end of coastSamples(ringB)) {
      pairs.push({ start, end, distance: (start[0] - end[0]) ** 2 + (start[1] - end[1]) ** 2 })
    }
  }
  pairs.sort((left, right) => left.distance - right.distance)
  return pairs
}

function coastSamples(ring: [number, number][]): [number, number][] {
  const samples: [number, number][] = []
  for (let index = 0; index < ring.length; index++) {
    const start = ring[index]!
    const end = ring[(index + 1) % ring.length]!
    samples.push(start, [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2])
  }
  return samples
}

function bow(start: [number, number], end: [number, number], blockers: [number, number][][]): SeaCurve | null {
  const mid: [number, number] = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  const length = Math.hypot(dx, dy) || 1
  const sideX = -dy / length
  const sideY = dx / length
  const reach = Math.min(72, length * 0.35)
  for (const offset of [reach * 0.22, -reach * 0.22, 0, reach * 0.45, -reach * 0.45, reach, -reach]) {
    const control: [number, number] = [mid[0] + sideX * offset, mid[1] + sideY * offset]
    const curve = { start, control, end }
    if (curveClear(curve, blockers)) return curve
  }
  return null
}

function curveClear(curve: SeaCurve, blockers: [number, number][][]): boolean {
  const points = curvePoints(curve, 20)
  for (let index = 0; index < points.length - 1; index++) {
    for (const ring of blockers) {
      if (segmentHitsRing(points[index]!, points[index + 1]!, ring)) return false
    }
  }
  return true
}

function wrapMarkers(link: Link, ringA: [number, number][], ringB: [number, number][], width: number, map: MapData): DrawnLink {
  const westIsA = bounds(ringA)[0] <= bounds(ringB)[0]
  const westRing = westIsA ? ringA : ringB
  const eastRing = westIsA ? ringB : ringA
  const westId = westIsA ? link.a : link.b
  const eastId = westIsA ? link.b : link.a
  const westPoint = westRing.reduce((best, point) => (point[0] < best[0] ? point : best))
  const eastPoint = eastRing.reduce((best, point) => (point[0] > best[0] ? point : best))
  const name = (id: string) => map.territories.find((territory) => territory.id === id)?.name ?? id
  return {
    a: link.a,
    b: link.b,
    wrap: true,
    curve: null,
    west: { x: 6, y: westPoint[1], text: `← ${name(eastId)}` },
    east: { x: width - 6, y: eastPoint[1], text: `${name(westId)} →` },
  }
}

export function segmentHitsRing(start: [number, number], end: [number, number], ring: [number, number][]): boolean {
  for (let index = 0; index < ring.length; index++) {
    const left = ring[index]!
    const right = ring[(index + 1) % ring.length]!
    if (segmentsCross(start, end, left, right)) return true
  }
  const samples = 7
  for (let step = 1; step < samples; step++) {
    const t = step / samples
    const point: [number, number] = [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t]
    if (pointInRing(point, ring)) return true
  }
  return false
}

export function pointInRing(point: [number, number], ring: [number, number][]): boolean {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const a = ring[index]!
    const b = ring[previous]!
    const crosses = (a[1] > point[1]) !== (b[1] > point[1])
    if (!crosses) continue
    const x = ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
    if (point[0] < x) inside = !inside
  }
  return inside
}

function wrapsAround(link: Link, ringA: [number, number][], ringB: [number, number][], width: number): boolean {
  if (link.a === 'alaska' && link.b === 'kamchatka') return true
  if (link.a === 'kamchatka' && link.b === 'alaska') return true
  const boxA = bounds(ringA)
  const boxB = bounds(ringB)
  const aLeft = boxA[0] < width * 0.14
  const bLeft = boxB[0] < width * 0.14
  const aRight = boxA[2] > width * 0.86
  const bRight = boxB[2] > width * 0.86
  return (aLeft && bRight) || (aRight && bLeft)
}


function sharesBorder(ringA: [number, number][], ringB: [number, number][], slack: number): boolean {
  for (const point of ringA) {
    if (distanceToRing(point, ringB) <= slack) return true
  }
  return false
}

function bounds(ring: [number, number][]): [number, number, number, number] {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of ring) {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }
  return [minX, minY, maxX, maxY]
}

function distanceToRing(point: [number, number], ring: [number, number][]): number {
  let best = Infinity
  for (let index = 0; index < ring.length; index++) {
    const start = ring[index]!
    const end = ring[(index + 1) % ring.length]!
    best = Math.min(best, distanceToSegment(point, start, end))
  }
  return best
}

function distanceToSegment(point: [number, number], start: [number, number], end: [number, number]): number {
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  const length = dx * dx + dy * dy
  if (length === 0) return Math.hypot(point[0] - start[0], point[1] - start[1])
  const t = Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / length))
  return Math.hypot(point[0] - (start[0] + t * dx), point[1] - (start[1] + t * dy))
}

function segmentsCross(a: [number, number], b: [number, number], c: [number, number], d: [number, number]): boolean {
  const orient = (p: [number, number], q: [number, number], r: [number, number]) => {
    const value = (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1])
    if (Math.abs(value) < 0.01) return 0
    return value > 0 ? 1 : -1
  }
  const o1 = orient(a, b, c)
  const o2 = orient(a, b, d)
  const o3 = orient(c, d, a)
  const o4 = orient(c, d, b)
  return o1 !== o2 && o3 !== o4
}

export function territoryById(map: MapData, id: string): Territory {
  const territory = map.territories.find((item) => item.id === id)
  if (!territory) throw new Error(`Missing territory ${id}`)
  return territory
}
