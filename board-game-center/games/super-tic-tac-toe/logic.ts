export type Mark = 'X' | 'O'
export type Cell = Mark | null
export type MiniOutcome = Mark | 'draw' | null

export interface SuperMove {
  board: number
  cell: number
}

export interface SuperTicTacToeState {
  cells: Cell[]
  mini: MiniOutcome[]
  turn: Mark
  status: 'playing' | 'win' | 'draw'
  winner: Mark | null
  activeBoard: number | null
  lastMove: SuperMove | null
  macroLine: number[] | null
}

export const LINES: readonly (readonly number[])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export function opponent(mark: Mark): Mark {
  return mark === 'X' ? 'O' : 'X'
}

export function cellIndex(board: number, cell: number): number {
  return board * 9 + cell
}

export function sameMove(a: SuperMove, b: SuperMove): boolean {
  return a.board === b.board && a.cell === b.cell
}

export function createSuperTicTacToe(): SuperTicTacToeState {
  return {
    cells: Array.from({ length: 81 }, () => null),
    mini: Array.from({ length: 9 }, () => null),
    turn: 'X',
    status: 'playing',
    winner: null,
    activeBoard: null,
    lastMove: null,
    macroLine: null,
  }
}

export function miniSlice(cells: readonly Cell[], board: number): Cell[] {
  return cells.slice(board * 9, board * 9 + 9)
}

export function winningLine(board: readonly (Mark | MiniOutcome)[], mark: Mark): number[] | null {
  for (const line of LINES) {
    if (line.every((index) => board[index] === mark)) return [...line]
  }
  return null
}

export function localOutcome(cells: readonly Cell[], board: number): MiniOutcome {
  const slice = miniSlice(cells, board)
  if (winningLine(slice, 'X')) return 'X'
  if (winningLine(slice, 'O')) return 'O'
  if (slice.every((cell) => cell !== null)) return 'draw'
  return null
}

export function isBoardOpen(state: SuperTicTacToeState, board: number): boolean {
  return state.mini[board] === null
}

export function legalMoves(state: SuperTicTacToeState): SuperMove[] {
  if (state.status !== 'playing') return []
  const boards =
    state.activeBoard === null
      ? [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((board) => isBoardOpen(state, board))
      : isBoardOpen(state, state.activeBoard)
        ? [state.activeBoard]
        : []
  const moves: SuperMove[] = []
  for (const board of boards) {
    for (let cell = 0; cell < 9; cell += 1) {
      if (state.cells[cellIndex(board, cell)] === null) moves.push({ board, cell })
    }
  }
  return moves
}

export function applyMove(state: SuperTicTacToeState, move: SuperMove): SuperTicTacToeState {
  if (!legalMoves(state).some((candidate) => sameMove(candidate, move))) return state

  const cells = state.cells.slice()
  cells[cellIndex(move.board, move.cell)] = state.turn
  const mini = state.mini.slice()
  mini[move.board] = localOutcome(cells, move.board)

  const macroLine = winningLine(mini, state.turn)
  if (macroLine) {
    return {
      cells,
      mini,
      turn: state.turn,
      status: 'win',
      winner: state.turn,
      activeBoard: null,
      lastMove: move,
      macroLine,
    }
  }

  const target = move.cell
  const next: SuperTicTacToeState = {
    cells,
    mini,
    turn: opponent(state.turn),
    status: 'playing',
    winner: null,
    activeBoard: mini[target] === null ? target : null,
    lastMove: move,
    macroLine: null,
  }
  if (legalMoves(next).length === 0) {
    return { ...next, status: 'draw', activeBoard: null }
  }
  return next
}
