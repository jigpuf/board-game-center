import { describe, expect, it } from 'vitest'
import { bestMove } from '../../../board-game-center/games/connect4/ai.ts'
import { cellAt, createConnect4, dropDisc, legalColumns, type Connect4State } from '../../../board-game-center/games/connect4/logic.ts'

function play(state: Connect4State, ...columns: number[]) {
  return columns.reduce((current, column) => dropDisc(current, column), state)
}

describe('connect 4', () => {
  it('drops a disc to the bottom of the column and alternates colors', () => {
    const first = dropDisc(createConnect4(), 3)
    expect(cellAt(first, 3, 0)).toBe('red')
    expect(first.turn).toBe('yellow')
    const second = dropDisc(first, 3)
    expect(cellAt(second, 3, 1)).toBe('yellow')
    expect(cellAt(second, 3, 0)).toBe('red')
  })

  it('rejects a full column and moves after the game ends', () => {
    let state = createConnect4()
    for (let i = 0; i < 6; i++) state = dropDisc(state, 0)
    expect(state.columns[0]).toHaveLength(6)
    expect(legalColumns(state)).not.toContain(0)
    expect(dropDisc(state, 0)).toBe(state)
    expect(dropDisc(state, -1)).toBe(state)
  })

  it('detects horizontal, vertical, and both diagonal wins', () => {
    const horizontal = play(createConnect4(), 0, 4, 1, 5, 2, 6, 3)
    expect(horizontal).toMatchObject({ status: 'win', winner: 'red' })
    expect(horizontal.winning).toEqual(expect.arrayContaining([{ c: 0, r: 0 }, { c: 1, r: 0 }, { c: 2, r: 0 }, { c: 3, r: 0 }]))

    const vertical = play(createConnect4(), 0, 1, 0, 1, 0, 1, 0)
    expect(vertical).toMatchObject({ status: 'win', winner: 'red' })

    const rising = play(createConnect4(), 0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3)
    expect(rising).toMatchObject({ status: 'win', winner: 'red' })

    const falling = play(createConnect4(), 3, 2, 2, 1, 1, 0, 1, 0, 0, 6, 0)
    expect(falling).toMatchObject({ status: 'win', winner: 'red' })
  })

  it('detects a draw when the board fills with no connection', () => {
    const moves = [6, 6, 5, 3, 4, 4, 4, 0, 2, 0, 1, 6, 2, 5, 2, 5, 3, 3, 3, 4, 0, 2, 1, 4, 6, 0, 2, 0, 1, 5, 2, 1, 6, 6, 3, 4, 1, 0, 3, 1, 5, 5]
    const drawn = play(createConnect4(), ...moves)
    expect(drawn.status).toBe('draw')
    expect(drawn.winner).toBeNull()
    expect(legalColumns(drawn)).toEqual([])
  })

  it('leaves the previous state unchanged', () => {
    const start = createConnect4()
    dropDisc(start, 0)
    expect(start.columns[0]).toEqual([])
  })

  it('blocks an immediate horizontal threat', () => {
    const state = play(createConnect4(), 0, 4, 1, 5, 2)
    expect(state.turn).toBe('yellow')
    expect(bestMove(state)).toBe(3)
    expect(legalColumns(createConnect4())).toContain(bestMove(createConnect4()))
  })
})
