import { describe, expect, it } from 'vitest'
import { canPlace, cellKey, createCarcassonne, deployMeeple, featurePoints, legalMeeples, placeTile, type CarcassonneState } from '../../../board-game-center/games/carcassonne/logic'
import { freshDeck, rotateTile, TEMPLATES, tileCount, type OrientedTile } from '../../../board-game-center/games/carcassonne/tiles'

function oriented(key: string, turns = 0): OrientedTile {
  const template = TEMPLATES.find((tile) => tile.key === key)!
  return rotateTile({ ...template, rotation: 0 }, turns)
}

describe('carcassonne tiles', () => {
  it('ships the 72-tile base deck and rotates edges', () => {
    expect(tileCount()).toBe(72)
    expect(freshDeck(() => 0).draw).toHaveLength(71)
    expect(createCarcassonne(['Ada', 'Bea'], () => 0).current).toBeTruthy()
    const curve = oriented('road-curve')
    const turned = rotateTile(curve, 1)
    expect(turned.edges[1]).toBe(curve.edges[0])
    let back = curve
    for (let turn = 0; turn < 4; turn += 1) back = rotateTile(back, 1)
    expect(back.edges).toEqual(curve.edges)
  })

  it('rejects a mismatched edge and scores a closed city', () => {
    const start = oriented('city-road')
    const placed = { [cellKey(0, 0)]: { x: 0, y: 0, tile: start, meeple: null } }
    expect(canPlace(placed, 0, -1, oriented('city-cap'))).toBe(false)
    const cap = oriented('city-cap', 2)
    expect(canPlace(placed, 0, -1, cap)).toBe(true)
    const game = createCarcassonne(['Ada', 'Bea'], () => 0)
    const dealing: CarcassonneState = { ...game, current: cap, phase: 'place' }
    const laid = placeTile(dealing, 0, -1)
    expect(laid.phase).toBe('meeple')
    const scored = deployMeeple(laid, { kind: 'city', index: 0 })
    expect(scored.players[0]!.score).toBe(featurePoints('city', 2, 0, true))
    expect(scored.players[0]!.meeples).toBe(7)
  })

  it('blocks a meeple on a claimed feature and scores pennants and cloisters', () => {
    expect(featurePoints('city', 3, 1, true)).toBe(8)
    expect(featurePoints('city', 3, 1, false)).toBe(4)
    expect(featurePoints('road', 5, 0, false)).toBe(5)
    expect(featurePoints('monastery', 8, 0, true)).toBe(9)
    expect(featurePoints('monastery', 3, 0, false)).toBe(4)
    const start = oriented('city-road')
    const cap = oriented('city-cap', 2)
    const state: CarcassonneState = {
      placed: {
        [cellKey(0, 0)]: { x: 0, y: 0, tile: start, meeple: { player: 0, spot: { kind: 'city', index: 0 } } },
        [cellKey(0, -1)]: { x: 0, y: -1, tile: cap, meeple: null },
      },
      deck: [],
      current: null,
      players: [
        { name: 'Ada', color: '#e4b15a', meeples: 6, score: 0 },
        { name: 'Bea', color: '#d64545', meeples: 7, score: 0 },
      ],
      turn: 1,
      phase: 'meeple',
      pending: { x: 0, y: -1 },
      note: '',
    }
    expect(legalMeeples(state).some((spot) => spot.kind === 'city')).toBe(false)
  })
})
