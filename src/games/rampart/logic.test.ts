import { describe, expect, it } from 'vitest'
import {
  blastCell,
  canPlaceCannon,
  canPlacePiece,
  chooseCastle,
  damageShip,
  emptyGrid,
  enclosedCastleIds,
  makeShips,
  placeCannon,
  placePiece,
  rotateCW,
  sameCells,
  SHAPES,
  wavePlan,
} from '../../../board-game-center/games/rampart/logic'

describe('rampart pieces', () => {
  it('rotates a polyomino and returns to itself after four turns', () => {
    let cells = SHAPES.L!
    const once = rotateCW(cells)
    expect(sameCells(once, cells)).toBe(false)
    for (let turn = 0; turn < 4; turn += 1) cells = rotateCW(cells)
    expect(sameCells(cells, SHAPES.L!)).toBe(true)
    expect(sameCells(rotateCW(SHAPES.O!), SHAPES.O!)).toBe(true)
  })

  it('rejects walls on the ocean, castles, cannons, and standing walls', () => {
    let grid = chooseCastle(emptyGrid(), 0)
    const castle = grid.flatMap((row, y) => row.flatMap((cell, x) => (cell.castle === 0 ? [[x, y] as [number, number]] : [])))[0]!
    expect(canPlacePiece(grid, SHAPES.O!, 0, 0)).toBe(false)
    expect(canPlacePiece(grid, [[0, 0]], castle[0], castle[1])).toBe(false)
    expect(canPlacePiece(grid, [[0, 0]], castle[0] + 2, castle[1])).toBe(false)
    grid = placeCannon(grid, castle[0] + 1, castle[1] + 1) ?? grid
    const spot = grid.flatMap((row, y) => row.flatMap((cell, x) => (cell.cannon ? [[x, y] as [number, number]] : [])))[0]!
    expect(canPlacePiece(grid, [[0, 0]], spot[0], spot[1])).toBe(false)
    const rubble = blastCell(grid, castle[0] - 2, castle[1])
    expect(rubble[castle[1]]![castle[0] - 1]!.wall).toBe(false)
    expect(placePiece(rubble, [[0, 0]], castle[0] - 1, castle[1])).not.toBeNull()
  })
})

describe('rampart enclosure', () => {
  it('keeps a ringed castle and loses it when a wall is opened', () => {
    const grid = chooseCastle(emptyGrid(), 1)
    expect(enclosedCastleIds(grid)).toEqual([1])
    const castle = grid.flatMap((row, y) => row.flatMap((cell, x) => (cell.castle === 1 ? [[x, y] as [number, number]] : [])))[0]!
    const opened = blastCell(grid, castle[0] + 2, castle[1])
    expect(enclosedCastleIds(opened)).toEqual([])
    expect(canPlaceCannon(grid, castle[0] + 1, castle[1] + 1)).toBe(true)
    expect(canPlaceCannon(grid, castle[0], castle[1])).toBe(false)
    expect(canPlaceCannon(opened, castle[0] + 1, castle[1] + 1)).toBe(false)
    const inside = placeCannon(grid, castle[0], castle[1] + 0)
    expect(inside).toBeNull()
    const land = grid.flatMap((row, y) => row.flatMap((cell, x) => (!cell.ocean && !cell.wall && cell.castle === null ? [[x, y] as [number, number]] : [])))
    const legal = land.find(([x, y]) => canPlaceCannon(grid, x, y))
    expect(legal).toBeTruthy()
    expect(placeCannon(grid, legal![0], legal![1])?.[legal![1]]![legal![0]]!.cannon).toBe(true)
  })
})

describe('rampart waves', () => {
  it('makes later waves faster and lets red ships take more hits', () => {
    expect(wavePlan(4).speed).toBeGreaterThan(wavePlan(1).speed)
    expect(wavePlan(4).fireEvery).toBeLessThan(wavePlan(1).fireEvery)
    expect(wavePlan(4).score).toBeGreaterThan(wavePlan(1).score)
    const ships = makeShips(6, () => 0)
    expect(ships.some((ship) => ship.red)).toBe(true)
    const red = ships.find((ship) => ship.red)!
    expect(damageShip(red, 1).hp).toBe(red.hp - 1)
    expect(damageShip(red, red.hp).hp).toBe(0)
    expect(wavePlan(6).redChance).toBeGreaterThan(wavePlan(1).redChance)
  })
})
