import { describe, expect, it } from 'vitest'
import { classicMap, generateMap } from '../../../board-game-center/games/risk/map.ts'
import { curvePoints, drawLinks, segmentHitsRing } from '../../../board-game-center/games/risk/geometry.ts'

function crossings(map: ReturnType<typeof generateMap> | typeof classicMap): string[] {
  const routes = drawLinks(map)
  const problems: string[] = []
  for (const route of routes) {
    if (!route.curve) continue
    const points = curvePoints(route.curve)
    for (let index = 0; index < points.length - 1; index++) {
      for (const territory of map.territories) {
        if (territory.id === route.a || territory.id === route.b) continue
        if (segmentHitsRing(points[index]!, points[index + 1]!, territory.ring)) problems.push(`${route.a}-${route.b} crosses ${territory.id}`)
      }
    }
  }
  return problems
}

describe('risk sea lanes', () => {
  it('curves classic sea lanes through water and marks the Alaska to Kamchatka wrap', () => {
    const routes = drawLinks(classicMap)
    const wrap = routes.find((route) => route.a === 'alaska' && route.b === 'kamchatka')
    expect(wrap?.wrap).toBe(true)
    expect(wrap?.curve).toBeNull()
    expect(wrap?.west?.text).toBe('← Kamchatka')
    expect(wrap?.east?.text).toBe('Alaska →')
    expect(routes.filter((route) => !route.wrap).every((route) => route.curve)).toBe(true)
    expect(routes.some((route) => route.a === 'greenland' && route.b === 'iceland' && route.curve)).toBe(true)
    expect(routes.some((route) => route.a === 'brazil' && route.b === 'nafrica' && route.curve)).toBe(true)
    expect(routes.some((route) => route.a === 'siam' && route.b === 'indonesia' && route.curve)).toBe(true)
    expect(crossings(classicMap)).toEqual([])
  })

  it('curves seeded random sea lanes around other territories', () => {
    for (const seed of [1, 2, 7, 11, 19, 42, 99, 256, 512, 1024]) {
      const map = generateMap(seed, seed % 2 === 0 ? 'large' : 'medium', 4 + (seed % 3))
      const routes = drawLinks(map)
      for (const route of routes) {
        if (route.wrap) {
          expect(route.west?.text.startsWith('←')).toBe(true)
          expect(route.east?.text.endsWith('→')).toBe(true)
        }
      }
      expect(crossings(map), `seed ${seed}`).toEqual([])
    }
  }, 15000)
})
