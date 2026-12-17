export const COLS = 7
export const ROWS = 6

export type Disc = 'red' | 'yellow'
export type Cell = Disc | null

export interface Connect4State {
  columns: Cell[][]
  turn: Disc
  status: 'playing' | 'win' | 'draw'
  winner: Disc | null
  winning: { c: number; r: number }[] | null
  last: { c: number; r: number } | null
}

export function createConnect4(): Connect4State {
  return {
    columns: Array.from({ length: COLS }, () => []),
    turn: 'red',
    status: 'playing',
    winner: null,
    winning: null,
    last: null,
  }
}

export function opponent(disc: Disc): Disc {
  return disc === 'red' ? 'yellow' : 'red'
}

export function legalColumns(state: Connect4State): number[] {
  if (state.status !== 'playing') return []
  const open: number[] = []
  for (let c = 0; c < COLS; c++) {
    if (state.columns[c]!.length < ROWS) open.push(c)
  }
  return open
}

function lineThrough(
  columns: Cell[][],
  c: number,
  r: number,
  dc: number,
  dr: number,
  disc: Disc,
): { c: number; r: number }[] {
  const cells = [{ c, r }]
  for (const sign of [1, -1]) {
    let cc = c + dc * sign
    let rr = r + dr * sign
    while (
      cc >= 0 &&
      cc < COLS &&
      rr >= 0 &&
      rr < columns[cc]!.length &&
      columns[cc]![rr] === disc
    ) {
      cells.push({ c: cc, r: rr })
      cc += dc * sign
      rr += dr * sign
    }
  }
  return cells
}

function winningCells(columns: Cell[][], c: number, r: number, disc: Disc) {
  const directions = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ] as const
  for (const [dc, dr] of directions) {
    const cells = lineThrough(columns, c, r, dc, dr, disc)
    if (cells.length >= 4) return cells
  }
  return null
}

export function dropDisc(state: Connect4State, column: number): Connect4State {
  if (!legalColumns(state).includes(column)) return state
  const columns = state.columns.map((stack) => stack.slice())
  columns[column]!.push(state.turn)
  const row = columns[column]!.length - 1
  const winning = winningCells(columns, column, row, state.turn)
  if (winning) {
    return {
      columns,
      turn: state.turn,
      status: 'win',
      winner: state.turn,
      winning,
      last: { c: column, r: row },
    }
  }
  if (columns.every((stack) => stack.length === ROWS)) {
    return {
      columns,
      turn: state.turn,
      status: 'draw',
      winner: null,
      winning: null,
      last: { c: column, r: row },
    }
  }
  return {
    columns,
    turn: opponent(state.turn),
    status: 'playing',
    winner: null,
    winning: null,
    last: { c: column, r: row },
  }
}

export function cellAt(state: Connect4State, c: number, r: number): Cell {
  return state.columns[c]?.[r] ?? null
}
