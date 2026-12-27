import { describe, expect, it } from 'vitest'
import {
  ANIMATION_TIME_SCALE,
  EXPLOSION_TIME_SCALE,
  FRAME_MS,
  FULL_SPEED_TRAIL_STEPS_PER_FRAME,
  explosionDurationMs,
  lerpTerrain,
  sampleTrail,
  smokeUntil,
  TERRAIN_MORPH_MS,
  terrainChanged,
  terrainEase,
  trailPlaybackMs,
  trailProgressPerMs,
} from '../../../board-game-center/games/tank-artillery/animation'
import { carve, generateTerrain, resolveVolley, splashDamage, tankHeight, WEAPONS, type Tank } from '../../../board-game-center/games/tank-artillery/logic'

function tanks(): Tank[] {
  return [
    { x: 20, hp: 100, score: 0, shots: ['single'], color: '#e4b15a', name: 'Ada' },
    { x: 80, hp: 100, score: 0, shots: ['single'], color: '#d64545', name: 'Bea' },
  ]
}

describe('tank artillery', () => {
  it('lists a distinct arsenal and builds hills', () => {
    expect(WEAPONS.length).toBeGreaterThanOrEqual(11)
    expect(new Set(WEAPONS.map((weapon) => weapon.id)).size).toBe(WEAPONS.length)
    const hills = generateTerrain(60, () => 0.4)
    expect(hills).toHaveLength(60)
    expect(Math.max(...hills) - Math.min(...hills)).toBeGreaterThan(0)
  })

  it('lets wind push a shell and carves or piles the ground', () => {
    const flat = Array.from({ length: 120 }, () => 50)
    const calm = resolveVolley(flat, tanks(), 0, 80, 32, 0, 'single')
    const blown = resolveVolley(flat, tanks(), 0, 80, 32, 8, 'single')
    expect(blown.blasts[0]!.x).toBeGreaterThan(calm.blasts[0]!.x)
    const crater = carve(flat, 40, 50, 10, false)
    expect(crater[40]!).toBeLessThan(50)
    const mound = carve(flat, 40, 40, 10, true)
    expect(mound[40]!).toBeGreaterThan(40)
    expect(tankHeight(crater, 40)).toBeLessThan(tankHeight(flat, 40))
  })

  it('scores splash by distance and gives weapons different blasts', () => {
    const hits = splashDamage(tanks(), 20, 50, 10, 40)
    expect(hits.find((hit) => hit.player === 0)!.amount).toBeGreaterThan(0)
    expect(hits.some((hit) => hit.player === 1)).toBe(false)
    const flat = Array.from({ length: 120 }, () => 50)
    const single = resolveVolley(flat, tanks(), 0, 70, 50, 0, 'single')
    const nuke = resolveVolley(flat, tanks(), 0, 70, 50, 0, 'nuke')
    const dirt = resolveVolley(flat, tanks(), 0, 70, 50, 0, 'dirt')
    expect(nuke.blasts[0]!.radius).toBeGreaterThan(single.blasts[0]!.radius)
    expect(dirt.terrain[Math.round(dirt.blasts[0]!.x)]!).toBeGreaterThan(single.terrain[Math.round(single.blasts[0]!.x)]!)
    expect(resolveVolley(flat, tanks(), 0, 70, 50, 0, 'spread').paths.length).toBe(3)
  })

  it('plays flight at 12.5% speed without changing volley results', () => {
    expect(ANIMATION_TIME_SCALE).toBe(0.125)
    expect(EXPLOSION_TIME_SCALE).toBeGreaterThanOrEqual(0.2)
    expect(EXPLOSION_TIME_SCALE).toBeLessThanOrEqual(0.25)
    expect(trailProgressPerMs()).toBeCloseTo((FULL_SPEED_TRAIL_STEPS_PER_FRAME / FRAME_MS) * 0.125)
    expect(trailPlaybackMs(101)).toBeCloseTo(trailPlaybackMs(101, 1) / 0.125)
    expect(explosionDurationMs()).toBeCloseTo(explosionDurationMs(1) / EXPLOSION_TIME_SCALE)

    const trail = [
      { x: 0, y: 10 },
      { x: 10, y: 20 },
      { x: 20, y: 10 },
    ]
    expect(sampleTrail(trail, 0.5)).toEqual({ x: 5, y: 15 })
    expect(smokeUntil(trail, 0.5).at(-1)).toEqual({ x: 5, y: 15 })

    const flat = Array.from({ length: 120 }, () => 50)
    const first = resolveVolley(flat, tanks(), 0, 70, 50, 3, 'bouncer')
    const second = resolveVolley(flat, tanks(), 0, 70, 50, 3, 'bouncer')
    expect(second).toEqual(first)
    expect(first.blasts[0]).toBeTruthy()
  })

  it('eases crater and dirt heightmaps without delaying simulation', () => {
    expect(TERRAIN_MORPH_MS).toBeGreaterThanOrEqual(650)
    expect(TERRAIN_MORPH_MS).toBeLessThanOrEqual(850)
    expect(terrainEase(0)).toBe(0)
    expect(terrainEase(1)).toBe(1)
    expect(terrainEase(0.5)).toBeCloseTo(0.5)

    const before = [50, 50, 50, 50]
    const crater = [50, 30, 20, 50]
    const mound = [50, 62, 70, 50]
    expect(lerpTerrain(before, crater, 0)).toEqual(before)
    expect(lerpTerrain(before, crater, 1)).toEqual(crater)
    expect(lerpTerrain(before, mound, 1)).toEqual(mound)
    const midCrater = lerpTerrain(before, crater, 0.5)
    expect(midCrater[2]!).toBeLessThan(50)
    expect(midCrater[2]!).toBeGreaterThan(20)
    const midMound = lerpTerrain(before, mound, 0.5)
    expect(midMound[2]!).toBeGreaterThan(50)
    expect(midMound[2]!).toBeLessThan(70)
    expect(terrainChanged(before, crater)).toBe(true)
    expect(terrainChanged(before, before)).toBe(false)
  })
})