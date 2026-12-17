export type Difficulty = 'beginner' | 'intermediate' | 'expert'

export const PRESETS: Record<Difficulty, { cols: number; rows: number; mines: number; label: string }> = {
  beginner: { cols: 9, rows: 9, mines: 10, label: 'Beginner' },
  intermediate: { cols: 16, rows: 16, mines: 40, label: 'Intermediate' },
  expert: { cols: 30, rows: 16, mines: 99, label: 'Expert' },
}

export type Cell = {
  mine: boolean
  revealed: boolean
  flagged: boolean
  adjacent: number
  exploded: boolean
  wrong: boolean
}

export type Board = {
  cols: number
  rows: number
  mines: number
  cells: Cell[]
  started: boolean
  phase: 'play' | 'won' | 'lost'
}

const DIRS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const)).filter(([dx, dy]) => dx !== 0 || dy !== 0)

export function index(board: Board, x: number, y: number): number {
  return y * board.cols + x
}

export function inBounds(board: Board, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < board.cols && y < board.rows
}

export function freshBoard(difficulty: Difficulty): Board {
  const preset = PRESETS[difficulty]
  const cells = Array.from({ length: preset.cols * preset.rows }, () => ({
    mine: false,
    revealed: false,
    flagged: false,
    adjacent: 0,
    exploded: false,
    wrong: false,
  }))
  return { cols: preset.cols, rows: preset.rows, mines: preset.mines, cells, started: false, phase: 'play' }
}

function neighbors(board: Board, x: number, y: number): number[] {
  const found: number[] = []
  for (const [dx, dy] of DIRS) {
    if (inBounds(board, x + dx, y + dy)) found.push(index(board, x + dx, y + dy))
  }
  return found
}

function layMines(board: Board, safeX: number, safeY: number, rng: () => number): Board {
  const safe = new Set<number>([index(board, safeX, safeY), ...neighbors(board, safeX, safeY)])
  const open: number[] = []
  for (let i = 0; i < board.cells.length; i += 1) if (!safe.has(i)) open.push(i)
  const bag = open.slice()
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const swap = bag[i]!
    bag[i] = bag[j]!
    bag[j] = swap
  }
  const cells = board.cells.map((cell) => ({ ...cell }))
  for (let n = 0; n < board.mines && n < bag.length; n += 1) cells[bag[n]!]!.mine = true
  cells.forEach((cell, i) => {
    if (cell.mine) return
    const x = i % board.cols
    const y = Math.floor(i / board.cols)
    cell.adjacent = neighbors(board, x, y).filter((spot) => cells[spot]!.mine).length
  })
  return { ...board, cells, started: true }
}

function flood(board: Board, start: number): Board {
  const cells = board.cells.map((cell) => ({ ...cell }))
  const queue = [start]
  const seen = new Set<number>()
  while (queue.length) {
    const spot = queue.pop()!
    if (seen.has(spot) || cells[spot]!.flagged) continue
    seen.add(spot)
    const cell = cells[spot]!
    if (cell.mine) continue
    cell.revealed = true
    if (cell.adjacent === 0) {
      const x = spot % board.cols
      const y = Math.floor(spot / board.cols)
      for (const next of neighbors(board, x, y)) if (!seen.has(next)) queue.push(next)
    }
  }
  return finish({ ...board, cells })
}

function finish(board: Board): Board {
  if (board.phase === 'lost') return board
  const safe = board.cells.filter((cell) => !cell.mine)
  if (safe.every((cell) => cell.revealed)) return { ...board, phase: 'won' }
  return board
}

export function reveal(board: Board, x: number, y: number, rng: () => number = Math.random): Board {
  if (board.phase !== 'play' || !inBounds(board, x, y)) return board
  let next = board.started ? board : layMines(board, x, y, rng)
  const spot = index(next, x, y)
  const cell = next.cells[spot]!
  if (cell.flagged || cell.revealed) return next
  if (cell.mine) {
    const cells = next.cells.map((item, i) => ({
      ...item,
      revealed: item.mine || item.revealed,
      exploded: i === spot,
      wrong: item.flagged && !item.mine,
    }))
    return { ...next, cells, phase: 'lost' }
  }
  return flood(next, spot)
}

export function toggleFlag(board: Board, x: number, y: number): Board {
  if (board.phase !== 'play' || !inBounds(board, x, y)) return board
  const spot = index(board, x, y)
  const cell = board.cells[spot]!
  if (cell.revealed) return board
  const cells = board.cells.map((item, i) => (i === spot ? { ...item, flagged: !item.flagged } : item))
  return { ...board, cells }
}

export function chord(board: Board, x: number, y: number): Board {
  if (board.phase !== 'play' || !board.started || !inBounds(board, x, y)) return board
  const cell = board.cells[index(board, x, y)]!
  if (!cell.revealed || cell.adjacent === 0) return board
  const around = neighbors(board, x, y)
  const flags = around.filter((spot) => board.cells[spot]!.flagged).length
  if (flags !== cell.adjacent) return board
  let next = board
  for (const spot of around) {
    const neighbor = next.cells[spot]!
    if (neighbor.revealed || neighbor.flagged) continue
    const nx = spot % next.cols
    const ny = Math.floor(spot / next.cols)
    next = reveal(next, nx, ny)
    if (next.phase === 'lost') return next
  }
  return next
}

export function flagCount(board: Board): number {
  return board.cells.filter((cell) => cell.flagged).length
}

export function mineCounter(board: Board): number {
  return board.mines - flagCount(board)
}
