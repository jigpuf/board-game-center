import { describe, expect, it } from 'vitest'
import { bestMove } from '../../../board-game-center/games/super-tic-tac-toe/ai.ts'
import {
  applyMove,
  cellIndex,
  createSuperTicTacToe,
  legalMoves,
  localOutcome,
  type SuperMove,
  type SuperTicTacToeState,
} from '../../../board-game-center/games/super-tic-tac-toe/logic.ts'

function play(state: SuperTicTacToeState, ...moves: SuperMove[]) {
  return moves.reduce((current, move) => applyMove(current, move), state)
}

function fillMini(state: SuperTicTacToeState, board: number, marks: SuperTicTacToeState['cells']) {
  const cells = state.cells.slice()
  for (let cell = 0; cell < 9; cell += 1) cells[cellIndex(board, cell)] = marks[cell] ?? null
  return { ...state, cells, mini: state.mini.map((outcome, index) => (index === board ? localOutcome(cells, board) : outcome)) }
}

describe('super-tic-tac-toe', () => {
  it('starts with a free move for X on any of the 81 squares', () => {
    const state = createSuperTicTacToe()
    expect(state.turn).toBe('X')
    expect(state.activeBoard).toBeNull()
    expect(legalMoves(state)).toHaveLength(81)
  })

  it('routes the next player to the mini-board matching the played cell', () => {
    const afterX = applyMove(createSuperTicTacToe(), { board: 0, cell: 4 })
    expect(afterX.cells[cellIndex(0, 4)]).toBe('X')
    expect(afterX.turn).toBe('O')
    expect(afterX.activeBoard).toBe(4)
    expect(legalMoves(afterX).every((move) => move.board === 4)).toBe(true)
    expect(applyMove(afterX, { board: 0, cell: 0 })).toBe(afterX)

    const afterO = applyMove(afterX, { board: 4, cell: 8 })
    expect(afterO.activeBoard).toBe(8)
    expect(afterO.turn).toBe('X')
  })

  it('gives a free move when routed to a won mini-board', () => {
    let state = createSuperTicTacToe()
    state = fillMini(state, 0, ['X', 'X', null, null, null, null, null, null, null])
    state = fillMini(state, 2, ['O', 'O', 'O', 'X', 'X', null, null, null, null])
    state = { ...state, turn: 'X', activeBoard: 0, mini: state.mini.map((value, index) => (index === 2 ? 'O' : value)) }

    const won = applyMove(state, { board: 0, cell: 2 })
    expect(won.mini[0]).toBe('X')
    expect(won.activeBoard).toBeNull()
    expect(won.turn).toBe('O')
    expect(legalMoves(won).some((move) => move.board === 2)).toBe(false)
    expect(legalMoves(won).some((move) => move.board === 1)).toBe(true)
  })

  it('gives a free move when routed to a drawn mini-board', () => {
    let closed = createSuperTicTacToe()
    closed = fillMini(closed, 5, ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'])
    closed = { ...closed, turn: 'O', activeBoard: 1 }
    expect(closed.mini[5]).toBe('draw')

    const free = applyMove(closed, { board: 1, cell: 5 })
    expect(free.cells[cellIndex(1, 5)]).toBe('O')
    expect(free.activeBoard).toBeNull()
    expect(legalMoves(free).some((move) => move.board === 5)).toBe(false)
    expect(legalMoves(free).length).toBeGreaterThan(0)
  })

  it('detects a local win and a local draw', () => {
    let winState = createSuperTicTacToe()
    winState = fillMini(winState, 3, ['X', 'X', null, 'O', 'O', null, null, null, null])
    winState = { ...winState, turn: 'X', activeBoard: 3 }
    const localWin = applyMove(winState, { board: 3, cell: 2 })
    expect(localWin.mini[3]).toBe('X')
    expect(localWin.status).toBe('playing')

    let drawState = createSuperTicTacToe()
    drawState = fillMini(drawState, 6, ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', null])
    drawState = { ...drawState, turn: 'X', activeBoard: 6 }
    const localDraw = applyMove(drawState, { board: 6, cell: 8 })
    expect(localDraw.mini[6]).toBe('draw')
    expect(legalMoves(localDraw).some((move) => move.board === 6)).toBe(false)
  })

  it('detects a macro win and a macro draw', () => {
    let winState = createSuperTicTacToe()
    winState = fillMini(winState, 2, ['X', 'X', null, 'O', null, 'O', null, null, null])
    winState = {
      ...winState,
      turn: 'X',
      activeBoard: 2,
      mini: ['X', 'X', null, 'O', 'O', null, null, null, null],
    }
    const macroWin = applyMove(winState, { board: 2, cell: 2 })
    expect(macroWin.mini[2]).toBe('X')
    expect(macroWin.status).toBe('win')
    expect(macroWin.winner).toBe('X')
    expect(macroWin.macroLine).toEqual([0, 1, 2])
    expect(legalMoves(macroWin)).toEqual([])

    let drawState = createSuperTicTacToe()
    const drawnMarks: SuperTicTacToeState['cells'] = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', null]
    drawState = fillMini(drawState, 8, drawnMarks)
    for (const board of [0, 1, 2, 3, 4, 5, 6, 7]) {
      drawState = fillMini(drawState, board, ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'])
    }
    drawState = {
      ...drawState,
      turn: 'X',
      activeBoard: 8,
      mini: ['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', null],
    }
    const macroDraw = applyMove(drawState, { board: 8, cell: 8 })
    expect(macroDraw.mini[8]).toBe('draw')
    expect(macroDraw.status).toBe('draw')
    expect(macroDraw.winner).toBeNull()
    expect(legalMoves(macroDraw)).toEqual([])
  })

  it('does not mutate the previous state and ignores moves after the game ends', () => {
    const start = createSuperTicTacToe()
    applyMove(start, { board: 4, cell: 4 })
    expect(start.cells[cellIndex(4, 4)]).toBeNull()

    let winState = createSuperTicTacToe()
    winState = fillMini(winState, 2, ['X', 'X', null, 'O', null, 'O', null, null, null])
    winState = {
      ...winState,
      turn: 'X',
      activeBoard: 2,
      mini: ['X', 'X', null, 'O', 'O', null, null, null, null],
    }
    const won = applyMove(winState, { board: 2, cell: 2 })
    expect(applyMove(won, { board: 5, cell: 0 })).toBe(won)
  })

  it('chooses a legal AI move, takes a win, and stays responsive', () => {
    const start = createSuperTicTacToe()
    const opening = bestMove(start)
    expect(opening).not.toBeNull()
    expect(legalMoves(start)).toContainEqual(opening)

    let winState = createSuperTicTacToe()
    winState = fillMini(winState, 2, ['O', 'O', null, 'X', null, 'X', null, null, null])
    winState = {
      ...winState,
      turn: 'O',
      activeBoard: 2,
      mini: ['O', 'O', null, 'X', 'X', null, null, null, null],
    }
    expect(bestMove(winState)).toEqual({ board: 2, cell: 2 })

    const mid = play(
      start,
      { board: 4, cell: 4 },
      { board: 4, cell: 0 },
      { board: 0, cell: 8 },
      { board: 8, cell: 1 },
    )
    const began = Date.now()
    const reply = bestMove(mid)
    expect(Date.now() - began).toBeLessThan(500)
    expect(reply).not.toBeNull()
    expect(legalMoves(mid)).toContainEqual(reply)
  })
})
