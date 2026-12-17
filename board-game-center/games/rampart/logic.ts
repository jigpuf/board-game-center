export const COLS = 16
export const ROWS = 12

export type CellPos = [number, number]

export type Cell = {
  ocean: boolean
  castle: number | null
  wall: boolean
  rubble: boolean
  cannon: boolean
}

export type Ship = {
  id: number
  x: number
  y: number
  hp: number
  red: boolean
  cooldown: number
  speed: number
}

export type Shot = {
  id: number
  x: number
  y: number
  tx: number
  ty: number
  hit: boolean
  splash: boolean
  age: number
  resolved: boolean
}

export type Cannon = { x: number; y: number; readyAt: number }

export const SHAPES: Record<string, CellPos[]> = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  T: [[0, 0], [1, 0], [2, 0], [1, 1]],
  L: [[0, 0], [0, 1], [0, 2], [1, 2]],
  J: [[1, 0], [1, 1], [1, 2], [0, 2]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
}

const SHAPE_KEYS = Object.keys(SHAPES)

export function normalize(cells: CellPos[]): CellPos[] {
  const minX = Math.min(...cells.map((cell) => cell[0]))
  const minY = Math.min(...cells.map((cell) => cell[1]))
  return cells
    .map(([x, y]) => [x - minX, y - minY] as CellPos)
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
}

export function rotateCW(cells: CellPos[]): CellPos[] {
  return normalize(cells.map(([x, y]) => [y, -x]))
}

export function sameCells(a: CellPos[], b: CellPos[]): boolean {
  const left = normalize(a)
  const right = normalize(b)
  return left.length === right.length && left.every((cell, index) => cell[0] === right[index]![0] && cell[1] === right[index]![1])
}

export function emptyGrid(): Cell[][] {
  const grid: Cell[][] = []
  for (let y = 0; y < ROWS; y += 1) {
    const row: Cell[] = []
    for (let x = 0; x < COLS; x += 1) {
      const coast = 4 + (y % 4 === 0 ? 1 : y % 3 === 0 ? -1 : 0)
      row.push({ ocean: x < coast, castle: null, wall: false, rubble: false, cannon: false })
    }
    grid.push(row)
  }
  const castles: CellPos[] = [[7, 2], [12, 2], [7, 8], [12, 8]]
  castles.forEach(([x, y], id) => {
    grid[y]![x]!.castle = id
    grid[y]![x]!.ocean = false
  })
  return grid
}

export function cloneGrid(grid: Cell[][]): Cell[][] {
  return grid.map((row) => row.map((cell) => ({ ...cell })))
}

export function castleCells(grid: Cell[][]): CellPos[] {
  const found: CellPos[] = []
  grid.forEach((row, y) => row.forEach((cell, x) => {
    if (cell.castle !== null) found.push([x, y])
  }))
  return found
}

export function wallRing(origin: CellPos): CellPos[] {
  const ring: CellPos[] = []
  for (let y = -2; y <= 2; y += 1) {
    for (let x = -2; x <= 2; x += 1) {
      if (Math.abs(x) === 2 || Math.abs(y) === 2) ring.push([origin[0] + x, origin[1] + y])
    }
  }
  return ring
}

export function chooseCastle(grid: Cell[][], castleId: number): Cell[][] {
  const next = cloneGrid(grid)
  const origin = castleCells(next).find(([x, y]) => next[y]![x]!.castle === castleId)
  if (!origin) return next
  for (const [x, y] of wallRing(origin)) {
    const cell = next[y]?.[x]
    if (!cell || cell.ocean || cell.castle !== null) continue
    cell.wall = true
    cell.rubble = false
  }
  return next
}

export function canPlacePiece(grid: Cell[][], cells: CellPos[], originX: number, originY: number): boolean {
  if (cells.length === 0) return false
  for (const [dx, dy] of cells) {
    const x = originX + dx
    const y = originY + dy
    const cell = grid[y]?.[x]
    if (!cell || cell.ocean || cell.castle !== null || cell.cannon || cell.wall) return false
  }
  return true
}

export function placePiece(grid: Cell[][], cells: CellPos[], originX: number, originY: number): Cell[][] | null {
  if (!canPlacePiece(grid, cells, originX, originY)) return null
  const next = cloneGrid(grid)
  for (const [dx, dy] of cells) {
    const cell = next[originY + dy]![originX + dx]!
    cell.wall = true
    cell.rubble = false
  }
  return next
}

export function enclosedMask(grid: Cell[][]): boolean[][] {
  const seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false))
  const queue: CellPos[] = []
  const push = (x: number, y: number) => {
    if (y < 0 || x < 0 || y >= ROWS || x >= COLS || seen[y]![x]) return
    if (grid[y]![x]!.wall) return
    seen[y]![x] = true
    queue.push([x, y])
  }
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (grid[y]![x]!.ocean) push(x, y)
      if (x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1) push(x, y)
    }
  }
  for (let index = 0; index < queue.length; index += 1) {
    const [x, y] = queue[index]!
    push(x + 1, y)
    push(x - 1, y)
    push(x, y + 1)
    push(x, y - 1)
  }
  return seen.map((row, y) => row.map((open, x) => !open && !grid[y]![x]!.ocean && !grid[y]![x]!.wall))
}

export function enclosedCastleIds(grid: Cell[][]): number[] {
  const mask = enclosedMask(grid)
  const ids: number[] = []
  grid.forEach((row, y) => row.forEach((cell, x) => {
    if (cell.castle !== null && mask[y]![x]) ids.push(cell.castle)
  }))
  return ids.sort((a, b) => a - b)
}

export function canPlaceCannon(grid: Cell[][], x: number, y: number): boolean {
  const cell = grid[y]?.[x]
  if (!cell || cell.ocean || cell.wall || cell.castle !== null || cell.cannon || cell.rubble) return false
  return enclosedMask(grid)[y]![x] === true
}

export function placeCannon(grid: Cell[][], x: number, y: number): Cell[][] | null {
  if (!canPlaceCannon(grid, x, y)) return null
  const next = cloneGrid(grid)
  next[y]![x]!.cannon = true
  return next
}

export function blastCell(grid: Cell[][], x: number, y: number): Cell[][] {
  const next = cloneGrid(grid)
  const cell = next[Math.round(y)]?.[Math.round(x)]
  if (!cell) return next
  if (cell.wall) {
    cell.wall = false
    cell.rubble = true
  } else if (!cell.ocean && cell.castle === null) {
    cell.rubble = true
  }
  return next
}

export type WavePlan = {
  count: number
  speed: number
  fireEvery: number
  redChance: number
  hp: number
  redHp: number
  score: number
  battleSeconds: number
}

export function wavePlan(wave: number): WavePlan {
  const step = Math.max(1, wave)
  return {
    count: 2 + step,
    speed: 0.55 + step * 0.12,
    fireEvery: Math.max(1.15, 3.4 - step * 0.28),
    redChance: Math.min(0.6, 0.12 * (step - 1)),
    hp: 2 + Math.floor((step - 1) / 2),
    redHp: 3 + Math.floor(step / 2),
    score: 80 + step * 40,
    battleSeconds: 28,
  }
}

export function makeShips(wave: number, rng = Math.random): Ship[] {
  const plan = wavePlan(wave)
  return Array.from({ length: plan.count }, (_, index) => {
    const red = rng() < plan.redChance
    return {
      id: index + 1,
      x: -1.2 - index * 1.4,
      y: 1.2 + rng() * (ROWS - 2.4),
      hp: red ? plan.redHp : plan.hp,
      red,
      cooldown: plan.fireEvery * (0.4 + rng() * 0.6),
      speed: plan.speed * (red ? 0.82 : 1),
    }
  })
}

export function damageShip(ship: Ship, amount: number): Ship {
  return { ...ship, hp: Math.max(0, ship.hp - amount) }
}

export function shipSunk(ship: Ship): boolean {
  return ship.hp <= 0
}

export function cannonsOf(grid: Cell[][], readyAt = 0): Cannon[] {
  const list: Cannon[] = []
  grid.forEach((row, y) => row.forEach((cell, x) => {
    if (cell.cannon) list.push({ x, y, readyAt })
  }))
  return list
}

export function aimFromCannons(cannons: Cannon[], x: number, y: number, now: number): Cannon | null {
  const ready = cannons.filter((cannon) => cannon.readyAt <= now)
  if (ready.length === 0) return null
  return ready.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] ?? null
}

export function randomPiece(rng = Math.random): CellPos[] {
  const key = SHAPE_KEYS[Math.floor(rng() * SHAPE_KEYS.length)]!
  return SHAPES[key]!.map((cell) => [cell[0], cell[1]] as CellPos)
}

export const REBUILD_SECONDS = 32
export const RELOAD_SECONDS = 2.4
