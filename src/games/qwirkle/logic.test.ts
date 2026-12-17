import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../../../board-game-center/lib/random.ts'
import {
  createQwirkle,
  exchangeTiles,
  groupSize,
  openingPlayer,
  playTiles,
  type QwirkleState,
  type Tile,
} from '../../../board-game-center/games/qwirkle/logic.ts'

function tile(id: number, color: Tile['color'], shape: Tile['shape']): Tile {
  return { id, color, shape }
}

function hand(state: QwirkleState, tiles: Tile[], player = 0): QwirkleState {
  const next = structuredClone(state)
  next.racks[player] = tiles
  next.current = player
  next.viewer = player
  next.phase = 'play'
  next.grid = {}
  next.scores = next.scores.map(() => 0)
  next.bag = [tile(90, 'purple', 'star8')]
  return next
}

describe('qwirkle', () => {
  it('deals 108 tiles, six each, and starts with the biggest group', () => {
    const state = createQwirkle(['Ada', 'Bea', 'Cam'], mulberry32(1))
    const dealt = [...state.bag, ...state.racks.flat()]
    expect(dealt).toHaveLength(108)
    expect(new Set(dealt.map((item) => item.id)).size).toBe(108)
    expect(state.racks.every((rack) => rack.length === 6)).toBe(true)
    expect(state.current).toBe(openingPlayer(state.racks))
    const racks = [
      [tile(1, 'red', 'circle'), tile(2, 'blue', 'square')],
      [tile(3, 'green', 'star4'), tile(4, 'green', 'circle'), tile(5, 'green', 'diamond'), tile(6, 'green', 'square')],
    ]
    expect(groupSize(racks[0]!)).toBe(1)
    expect(groupSize(racks[1]!)).toBe(4)
    expect(openingPlayer(racks)).toBe(1)
    expect(openingPlayer([racks[1]!, racks[1]!])).toBe(0)
  })

  it('scores a shared line, both directions, and 12 for a Qwirkle', () => {
    let state = hand(createQwirkle(['Ada', 'Bea'], mulberry32(2)), [
      tile(1, 'red', 'circle'),
      tile(2, 'red', 'square'),
      tile(3, 'red', 'diamond'),
      tile(4, 'blue', 'circle'),
    ])
    const first = playTiles(state, [
      { x: 0, y: 0, tileId: 1 },
      { x: 1, y: 0, tileId: 2 },
      { x: 2, y: 0, tileId: 3 },
    ])
    expect(first.ok).toBe(true)
    if (first.ok === false) return
    expect(first.state.scores[0]).toBe(3)
    state = first.state
    state.current = 0
    state.viewer = 0
    state.racks[0] = [tile(4, 'blue', 'circle'), tile(5, 'red', 'clover')]
    const cross = playTiles(state, [{ x: 0, y: 1, tileId: 4 }])
    expect(cross.ok).toBe(true)
    if (cross.ok === false) return
    expect(cross.state.scores[0]).toBe(3 + 2)
    const blocked = playTiles(state, [
      { x: 3, y: 0, tileId: 5 },
      { x: 3, y: 1, tileId: 4 },
    ])
    expect(blocked.ok).toBe(false)
    const same = playTiles(state, [{ x: 3, y: 0, tileId: 5 }, { x: 4, y: 3, tileId: 4 }])
    expect(same.ok).toBe(false)
    const line = hand(createQwirkle(['Ada', 'Bea'], mulberry32(3)), [
      tile(1, 'red', 'circle'), tile(2, 'red', 'square'), tile(3, 'red', 'diamond'),
      tile(4, 'red', 'clover'), tile(5, 'red', 'star4'), tile(6, 'red', 'star8'),
    ])
    const qwirkle = playTiles(line, [0, 1, 2, 3, 4, 5].map((x, index) => ({ x, y: 0, tileId: index + 1 })))
    expect(qwirkle.ok).toBe(true)
    if (qwirkle.ok === false) return
    expect(qwirkle.state.scores[0]).toBe(12)
    qwirkle.state.racks[0] = [tile(7, 'red', 'circle')]
    qwirkle.state.current = 0
    qwirkle.state.bag = [tile(8, 'blue', 'square')]
    const seventh = playTiles(qwirkle.state, [{ x: 6, y: 0, tileId: 7 }])
    expect(seventh.ok).toBe(false)
  })

  it('must touch the grid after the opening and can trade only when the bag can pay', () => {
    const state = hand(createQwirkle(['Ada', 'Bea'], mulberry32(4)), [tile(1, 'red', 'circle'), tile(2, 'blue', 'square')])
    state.grid['0,0'] = tile(9, 'green', 'diamond')
    const island = playTiles(state, [{ x: 2, y: 2, tileId: 1 }])
    expect(island.ok).toBe(false)
    const touch = playTiles(state, [{ x: 1, y: 0, tileId: 2 }])
    expect(touch.ok).toBe(false)
    const linked = playTiles(state, [{ x: 0, y: 1, tileId: 1 }])
    expect(linked.ok).toBe(false)
    state.racks[0] = [tile(1, 'green', 'circle')]
    const ok = playTiles(state, [{ x: 0, y: 1, tileId: 1 }])
    expect(ok.ok).toBe(true)
    const trading = createQwirkle(['Ada', 'Bea'], mulberry32(5))
    const ids = trading.racks[trading.current]!.slice(0, 2).map((item) => item.id)
    const swapped = exchangeTiles(trading, ids, mulberry32(6))
    expect(swapped.ok).toBe(true)
    if (swapped.ok === false) return
    expect(swapped.state.racks[trading.current]).toHaveLength(6)
    swapped.state.bag = swapped.state.bag.slice(0, 1)
    swapped.state.current = swapped.state.viewer
    const short = exchangeTiles(swapped.state, [swapped.state.racks[swapped.state.current]![0]!.id, swapped.state.racks[swapped.state.current]![1]!.id], mulberry32(7))
    expect(short.ok).toBe(false)
  })

  it('awards 6 and ends when the bag is empty and a rack is emptied', () => {
    const state = hand(createQwirkle(['Ada', 'Bea'], mulberry32(8)), [tile(1, 'red', 'circle'), tile(2, 'red', 'square')])
    state.bag = []
    const played = playTiles(state, [
      { x: 0, y: 0, tileId: 1 },
      { x: 1, y: 0, tileId: 2 },
    ])
    expect(played.ok).toBe(true)
    if (played.ok === false) return
    expect(played.state.phase).toBe('over')
    expect(played.state.scores[0]).toBe(2 + 6)
    expect(played.state.winners).toEqual([0])
    const refill = hand(createQwirkle(['Ada', 'Bea'], mulberry32(9)), [tile(1, 'blue', 'star4')])
    refill.bag = [tile(3, 'yellow', 'clover')]
    const drawn = playTiles(refill, [{ x: 0, y: 0, tileId: 1 }])
    expect(drawn.ok).toBe(true)
    if (drawn.ok === false) return
    expect(drawn.state.phase).toBe('play')
    expect(drawn.state.racks[0]).toHaveLength(1)
    expect(drawn.state.bag).toHaveLength(0)
  })
})
