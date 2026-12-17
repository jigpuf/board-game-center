import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../../../board-game-center/lib/random.ts'
import {
  chooseComputerShot,
  continueBattle,
  createBattleship,
  fireAt,
  placeShip,
  randomPlacement,
  rotateShip,
  shipCells,
  trackingGrid,
  type Shot,
} from '../../../board-game-center/games/battleship/logic.ts'

function must<T extends { ok: boolean; state?: unknown }>(result: T) {
  expect(result.ok).toBe(true)
  if (!result.ok || !('state' in result) || !result.state) throw new Error('expected a legal action')
  return result.state as Exclude<T, { ok: false }> extends { state: infer S } ? S : never
}

describe('battleship', () => {
  it('places ships without overlap and rejects illegal layouts', () => {
    expect(shipCells(0, 8, 5, 'h')).toBeNull()
    expect(shipCells(0, 0, 5, 'h')).toHaveLength(5)
    let state = createBattleship(['Ada', 'Bea'])
    expect(placeShip(state, 0, 7).ok).toBe(false)
    state = must(placeShip(state, 0, 0))
    state = must(rotateShip(state))
    expect(state.players[0]!.direction).toBe('v')
    expect(placeShip(state, 0, 0).ok).toBe(false)
    state = must(placeShip(state, 0, 5))
    state = must(randomPlacement(state, 0, mulberry32(1)))
    expect(state.players[0]!.ships).toHaveLength(5)
    expect(state.viewer).toBe(1)
    const cells = state.players[0]!.ships.flatMap((ship) => ship.cells.map((cell) => `${cell.row},${cell.col}`))
    expect(new Set(cells).size).toBe(cells.length)
    state = must(randomPlacement(state, 1, mulberry32(2)))
    expect(state.phase).toBe('battle')
  })

  it('reports hits, misses, and sunk ships, then ends the battle', () => {
    let state = createBattleship(['Ada', 'Bea'])
    for (const spot of [0, 1, 2, 3, 4]) state = must(placeShip(state, spot, 0))
    for (const spot of [0, 1, 2, 3, 4]) state = must(placeShip(state, spot, 0))
    expect(state.phase).toBe('battle')
    state = must(fireAt(state, 9, 9))
    expect(state.result).toBe('Miss.')
    expect(fireAt(state, 9, 9).ok).toBe(false)
    state = must(continueBattle(state))
    expect(state.viewer).toBe(1)
    state = structuredClone(state)
    state.current = 0
    state.viewer = 0
    state.phase = 'battle'
    state = must(fireAt(state, 4, 0))
    expect(state.result).toBe('Hit.')
    state.phase = 'battle'
    state.current = 0
    state = must(fireAt(state, 4, 1))
    expect(state.result).toBe('You sank my destroyer.')
    const grid = trackingGrid(state, 1)
    expect(grid[4]![0]).toBe('sunk')
    expect(grid[4]![1]).toBe('sunk')
    expect(grid[9]![9]).toBe('miss')
  })

  it('hunts around a hit until the line is clear, and the computer can fire', () => {
    const grid = Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => 'unknown' as Shot))
    grid[5]![5] = 'hit'
    const around = new Set(['4,5', '6,5', '5,4', '5,6'])
    for (let seed = 1; seed <= 12; seed += 1) {
      const shot = chooseComputerShot(grid, mulberry32(seed))
      expect(around.has(`${shot.row},${shot.col}`)).toBe(true)
    }
    grid[5]![6] = 'hit'
    const shot = chooseComputerShot(grid, () => 0)
    expect(['5,4', '5,7']).toContain(`${shot.row},${shot.col}`)

    let state = createBattleship(['Ada', 'Computer'], 'cpu', mulberry32(9))
    expect(state.players[1]!.ships).toHaveLength(5)
    state = must(randomPlacement(state, 0, mulberry32(10)))
    expect(state.phase).toBe('battle')
    state = must(fireAt(state, 0, 0))
    state = must(continueBattle(state, mulberry32(11)))
    expect(state.players[0]!.received.flat().some(Boolean)).toBe(true)
    expect(state.phase === 'result' || state.phase === 'over').toBe(true)
  })
})
