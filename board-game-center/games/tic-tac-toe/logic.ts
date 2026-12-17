export type Mark = 'X' | 'O'
export type Cell = Mark | null

export interface TicTacToeState {
  board: Cell[]
  turn: Mark
  status: 'playing' | 'win' | 'draw'
  winner: Mark | null
  line: number[] | null
}

const LINES: readonly (readonly number[])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export function createTicTacToe(): TicTacToeState {
  return {
    board: Array.from({ length: 9 }, () => null),
    turn: 'X',
    status: 'playing',
    winner: null,
    line: null,
  }
}

export function legalMoves(state: TicTacToeState): number[] {
  if (state.status !== 'playing') return []
  return state.board.flatMap((cell, index) => (cell === null ? [index] : []))
}

export function opponent(mark: Mark): Mark {
  return mark === 'X' ? 'O' : 'X'
}

function winningLine(board: Cell[], mark: Mark): number[] | null {
  for (const line of LINES) {
    if (line.every((index) => board[index] === mark)) return [...line]
  }
  return null
}

export function applyMove(state: TicTacToeState, index: number): TicTacToeState {
  if (!legalMoves(state).includes(index)) return state
  const board = state.board.slice()
  board[index] = state.turn
  const line = winningLine(board, state.turn)
  if (line) {
    return {
      board,
      turn: state.turn,
      status: 'win',
      winner: state.turn,
      line,
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { board, turn: state.turn, status: 'draw', winner: null, line: null }
  }
  return {
    board,
    turn: opponent(state.turn),
    status: 'playing',
    winner: null,
    line: null,
  }
}
