import { describe, expect, it } from 'vitest'
import { bestMove } from '../../../board-game-center/games/tic-tac-toe/ai.ts'
import { applyMove, createTicTacToe, legalMoves, type TicTacToeState } from '../../../board-game-center/games/tic-tac-toe/logic.ts'

function play(state: TicTacToeState, ...moves: number[]) {
  return moves.reduce((current, index) => applyMove(current, index), state)
}

describe('tic-tac-toe', () => {
  it('starts with an empty board and X to move', () => {
    const state = createTicTacToe()
    expect(state.board).toEqual(Array(9).fill(null))
    expect(state.turn).toBe('X')
    expect(legalMoves(state)).toHaveLength(9)
  })

  it('alternates turns and ignores an occupied square', () => {
    const first = applyMove(createTicTacToe(), 0)
    expect(first.board[0]).toBe('X')
    expect(first.turn).toBe('O')
    const occupied = applyMove(first, 0)
    expect(occupied).toBe(first)
    expect(applyMove(first, 4).board[4]).toBe('O')
  })

  it('detects row, column, and both diagonal wins', () => {
    expect(play(createTicTacToe(), 0, 3, 1, 4, 2)).toMatchObject({ status: 'win', winner: 'X', line: [0, 1, 2] })
    expect(play(createTicTacToe(), 0, 1, 3, 2, 6)).toMatchObject({ status: 'win', winner: 'X', line: [0, 3, 6] })
    expect(play(createTicTacToe(), 0, 1, 4, 2, 8)).toMatchObject({ status: 'win', winner: 'X', line: [0, 4, 8] })
    expect(play(createTicTacToe(), 2, 0, 4, 1, 6)).toMatchObject({ status: 'win', winner: 'X', line: [2, 4, 6] })
    expect(play(createTicTacToe(), 0, 3, 1, 4, 6, 5)).toMatchObject({ status: 'win', winner: 'O', line: [3, 4, 5] })
  })

  it('detects a draw and rejects moves after the game ends', () => {
    const drawn = play(createTicTacToe(), 0, 1, 2, 3, 5, 4, 6, 8, 7)
    expect(drawn.status).toBe('draw')
    expect(drawn.winner).toBeNull()
    expect(applyMove(drawn, 0)).toBe(drawn)
    const won = play(createTicTacToe(), 0, 3, 1, 4, 2)
    expect(legalMoves(won)).toEqual([])
    expect(applyMove(won, 5)).toBe(won)
  })

  it('does not mutate the previous state', () => {
    const start = createTicTacToe()
    applyMove(start, 8)
    expect(start.board[8]).toBeNull()
  })

  it('plays a perfect move that wins or blocks', () => {
    const win: TicTacToeState = {
      board: ['O', 'O', null, 'X', 'X', null, null, null, null],
      turn: 'O',
      status: 'playing',
      winner: null,
      line: null,
    }
    expect(bestMove(win)).toBe(2)
    const block: TicTacToeState = {
      board: ['X', 'X', null, null, 'O', null, null, null, null],
      turn: 'O',
      status: 'playing',
      winner: null,
      line: null,
    }
    expect(bestMove(block)).toBe(2)
    expect(legalMoves(createTicTacToe())).toContain(bestMove(createTicTacToe()))
  })
})
