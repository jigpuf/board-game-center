import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../../../board-game-center/lib/random.ts'
import {
  createScrabble,
  exchangeTiles,
  letterPoints,
  passTurn,
  playTiles,
  premiumAt,
  rackPoints,
  type Dictionary,
  type ScrabbleState,
  type Tile,
} from '../../../board-game-center/games/scrabble/logic.ts'

const dict: Dictionary = {
  has: (word) => ['CAT', 'HAT', 'AT', 'HA', 'TESTING', 'DOG', 'DO', 'GO'].includes(word),
}

function tile(id: number, letter: string): Tile {
  return { id, letter, points: letterPoints(letter) }
}

function openBoard(letters: string[]): ScrabbleState {
  const state = createScrabble(['Ada', 'Bea'], mulberry32(1))
  state.board = Array.from({ length: 15 }, () => Array(15).fill(null))
  state.racks[0] = letters.map((letter, index) => tile(index + 1, letter))
  state.scores = [0, 0]
  state.scoreless = 0
  state.phase = 'play'
  state.current = 0
  state.bag = []
  return state
}

describe('scrabble', () => {
  it('deals seven tiles to each player from a 100-tile bag', () => {
    const state = createScrabble(['Ada', 'Bea', 'Cam'], mulberry32(2))
    expect(state.racks).toHaveLength(3)
    expect(state.racks.every((rack) => rack.length === 7)).toBe(true)
    const ids = [...state.bag, ...state.racks.flat()].map((item) => item.id)
    expect(new Set(ids).size).toBe(100)
    expect(state.bag.filter((item) => item.letter === '').length + state.racks.flat().filter((item) => item.letter === '').length).toBe(2)
    expect(premiumAt(7, 7)).toBe('dw')
    expect(premiumAt(0, 0)).toBe('tw')
    expect(premiumAt(0, 3)).toBe('dl')
    expect(premiumAt(1, 5)).toBe('tl')
  })

  it('requires a straight connected word through the center, then scores premiums once', () => {
    const start = openBoard(['C', 'A', 'T', 'H'])
    const gap = playTiles(start, [
      { row: 7, col: 5, tileId: 1 },
      { row: 7, col: 7, tileId: 2 },
      { row: 7, col: 8, tileId: 3 },
    ], dict)
    expect(gap.ok).toBe(false)
    const missed = playTiles(start, [
      { row: 6, col: 6, tileId: 1 },
      { row: 6, col: 7, tileId: 2 },
      { row: 6, col: 8, tileId: 3 },
    ], dict)
    expect(missed.ok).toBe(false)
    const played = playTiles(start, [
      { row: 7, col: 6, tileId: 1 },
      { row: 7, col: 7, tileId: 2 },
      { row: 7, col: 8, tileId: 3 },
    ], dict)
    expect(played.ok).toBe(true)
    if (played.ok === false) return
    expect(played.state.scores[0]).toBe((letterPoints('C') + letterPoints('A') + letterPoints('T')) * 2)
    expect(played.state.current).toBe(1)
    const again = played.state
    again.racks[1] = [tile(20, 'H')]
    again.bag = [tile(21, 'E')]
    again.current = 1
    again.viewer = 1
    const cross = playTiles(again, [{ row: 6, col: 7, tileId: 20 }], dict)
    expect(cross.ok).toBe(true)
    if (cross.ok === false) return
    expect(cross.state.scores[1]).toBe(letterPoints('H') + letterPoints('A'))
  })

  it('rejects an unknown word and awards 50 for using all seven', () => {
    const start = openBoard(['C', 'A', 'X'])
    const bad = playTiles(start, [
      { row: 7, col: 6, tileId: 1 },
      { row: 7, col: 7, tileId: 2 },
      { row: 7, col: 8, tileId: 3 },
    ], dict)
    expect(bad).toMatchObject({ ok: false })
    expect(start.scores[0]).toBe(0)
    const bingo = openBoard(['T', 'E', 'S', 'T', 'I', 'N', 'G'])
    bingo.racks[1] = []
    bingo.bag = [tile(50, 'E')]
    const played = playTiles(bingo, [
      [4, 1], [5, 2], [6, 3], [7, 4], [8, 5], [9, 6], [10, 7],
    ].map(([col, tileId]) => ({ row: 7, col: col!, tileId: tileId! })), dict)
    expect(played.ok).toBe(true)
    if (played.ok === false) return
    const letters = ['T', 'E', 'S', 'T', 'I', 'N', 'G'].reduce((sum, letter) => sum + letterPoints(letter), 0)
    expect(played.state.scores[0]).toBe(letters * 2 + 50)
  })

  it('exchanges only when seven tiles remain, and six scoreless turns end the game', () => {
    const state = createScrabble(['Ada', 'Bea'], mulberry32(3))
    const ids = state.racks[0]!.slice(0, 2).map((item) => item.id)
    const exchanged = exchangeTiles(state, ids, mulberry32(4))
    expect(exchanged.ok).toBe(true)
    if (exchanged.ok === false) return
    expect(exchanged.state.racks[0]).toHaveLength(7)
    expect(exchanged.state.bag).toHaveLength(state.bag.length)
    exchanged.state.bag = exchanged.state.bag.slice(0, 6)
    const blocked = exchangeTiles(exchanged.state, [exchanged.state.racks[1]![0]!.id], mulberry32(5))
    expect(blocked.ok).toBe(false)
    let passing = openBoard(['A'])
    passing.racks[1] = [tile(9, 'A')]
    for (let turn = 0; turn < 5; turn++) {
      const result = passTurn(passing)
      expect(result.ok).toBe(true)
      if (result.ok === false) return
      passing = result.state
    }
    const before = rackPoints(passing.racks[0]!)
    const closed = passTurn(passing)
    expect(closed.ok).toBe(true)
    if (closed.ok === false) return
    expect(closed.state.phase).toBe('over')
    expect(closed.state.scores[0]).toBe(-before)
  })

  it('adds every leftover rack to the player who goes out', () => {
    const state = openBoard(['A', 'T'])
    state.racks[1] = [tile(8, 'D'), tile(9, 'Q')]
    state.board[7]![7] = { letter: 'C', points: letterPoints('C'), blank: false }
    state.bag = []
    const played = playTiles(state, [
      { row: 7, col: 8, tileId: 1 },
      { row: 7, col: 9, tileId: 2 },
    ], dict)
    expect(played.ok).toBe(true)
    if (played.ok === false) return
    const gained = letterPoints('D') + letterPoints('Q')
    expect(played.state.phase).toBe('over')
    expect(played.state.scores[0]).toBe(letterPoints('C') + letterPoints('A') + letterPoints('T') + gained)
    expect(played.state.scores[1]).toBe(-gained)
    expect(played.state.winners).toEqual([0])
  })
})
