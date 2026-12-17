import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../../../board-game-center/lib/random.ts'
import {
  TREASURES,
  createLabyrinth,
  currentTarget,
  insertTile,
  movePlayer,
  reachable,
  rotateSpare,
  type LabyrinthState,
} from '../../../board-game-center/games/labyrinth/logic.ts'

function must<T extends { ok: boolean; state?: LabyrinthState }>(result: T): LabyrinthState {
  expect(result.ok).toBe(true)
  if (!result.ok || !result.state) throw new Error('expected a legal action')
  return result.state
}

describe('labyrinth', () => {
  it('keeps the fixed tiles and deals the treasures evenly', () => {
    const state = createLabyrinth(['Ada', 'Bea', 'Cal'], mulberry32(1))
    expect(state.board).toHaveLength(7)
    const fixed = state.board.flat().filter((tile) => tile.fixed)
    expect(fixed).toHaveLength(16)
    const treasures = [...state.board.flat(), state.spare].flatMap((tile) => (tile.treasure ? [tile.treasure] : []))
    expect(new Set(treasures)).toEqual(new Set(TREASURES))
    expect(state.players.map((player) => player.deck.length)).toEqual([8, 8, 8])
    expect(new Set(state.players.flatMap((player) => player.deck)).size).toBe(24)
    expect(state.players[0]!.row).toBe(0)
    expect(state.players[1]!.col).toBe(6)
  })

  it('slides a row, wraps a player on the fallen tile, and refuses the reverse', () => {
    let state = createLabyrinth(['Ada', 'Bea'], mulberry32(2))
    const before = state.board[1]!.map((tile) => tile.id)
    state = structuredClone(state)
    state.players[0]!.row = 1
    state.players[0]!.col = 6
    state = must(insertTile(state, { axis: 'row', index: 1, from: 'start' }))
    expect(state.board[1]![1]!.id).toBe(before[0])
    expect(state.board[1]![6]!.id).toBe(before[5])
    expect(state.spare.id).toBe(before[6])
    expect(state.board[0]![2]!.fixed).toBe(true)
    expect(state.players[0]!.col).toBe(0)
    expect(state.phase).toBe('move')
    expect(insertTile(state, { axis: 'row', index: 1, from: 'end' }).ok).toBe(false)
    state = must(movePlayer(state, state.players[0]!.row, state.players[0]!.col))
    expect(state.current).toBe(1)
    expect(insertTile(state, { axis: 'row', index: 1, from: 'end' }).ok).toBe(false)
    expect(rotateSpare(state).ok).toBe(true)
  })

  it('collects only the current treasure and wins by returning home', () => {
    let state = createLabyrinth(['Ada', 'Bea'], mulberry32(3))
    state = structuredClone(state)
    state.phase = 'move'
    let treasure = state.board[1]![1]!.treasure
    let spotRow = 1
    let spotCol = 1
    for (let row = 0; row < 7 && !treasure; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        if (state.board[row]![col]!.treasure) {
          treasure = state.board[row]![col]!.treasure
          spotRow = row
          spotCol = col
        }
      }
    }
    expect(treasure).toBeTruthy()
    state.board.forEach((row) => row.forEach((tile) => (tile.openings = 15)))
    state.players[0]!.deck = [treasure!, 'crown']
    state.players[0]!.row = 0
    state.players[0]!.col = 0
    state = must(movePlayer(state, spotRow, spotCol))
    expect(state.players[0]!.found).toEqual([treasure])
    expect(currentTarget(state, 0)).toBe('crown')

    state = structuredClone(state)
    state.current = 0
    state.phase = 'move'
    state.players[0]!.deck = []
    state.players[0]!.row = 0
    state.players[0]!.col = 1
    state.board.forEach((row) => row.forEach((tile) => (tile.openings = 15)))
    state = must(movePlayer(state, 0, 0))
    expect(state.winner).toBe(0)
    expect(state.phase).toBe('over')
    expect(reachable(state).length).toBeGreaterThan(1)
  })
})
