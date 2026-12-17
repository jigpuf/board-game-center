import { shuffle, type Rng } from '../../lib/random'

export type Tile = { id: number; letter: string; points: number }
export type Cell = { letter: string; points: number; blank: boolean } | null
export type Placement = { row: number; col: number; tileId: number; blank?: string }
export type Dictionary = { has(word: string): boolean }
export type ScrabbleResult = { ok: true; state: ScrabbleState } | { ok: false; reason: string }
export type Preview = { ok: true; points: number; words: string[] } | { ok: false; reason: string }

export type ScrabbleState = {
  names: string[]
  board: Cell[][]
  racks: Tile[][]
  bag: Tile[]
  scores: number[]
  current: number
  viewer: number
  phase: 'play' | 'over'
  scoreless: number
  winners: number[]
  lastPlay: string
  log: string[]
  serial: number
}

const POINTS: Record<string, number> = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
}

const DISTRIBUTION: [string, number][] = [
  ['A', 9], ['B', 2], ['C', 2], ['D', 4], ['E', 12], ['F', 2], ['G', 3], ['H', 2], ['I', 9],
  ['J', 1], ['K', 1], ['L', 4], ['M', 2], ['N', 6], ['O', 8], ['P', 2], ['Q', 1], ['R', 6],
  ['S', 4], ['T', 6], ['U', 4], ['V', 2], ['W', 2], ['X', 1], ['Y', 2], ['Z', 1], ['', 2],
]

const ROWS = [
  'T..d...T...d..T',
  '.D...t...t...D.',
  '..D...d.d...D..',
  'd..D...d...D..d',
  '....D.....D....',
  '.t...t...t...t.',
  '..d...d.d...d..',
  'T..d...D...d..T',
  '..d...d.d...d..',
  '.t...t...t...t.',
  '....D.....D....',
  'd..D...d...D..d',
  '..D...d.d...D..',
  '.D...t...t...D.',
  'T..d...T...d..T',
]

export type Premium = 'tw' | 'dw' | 'tl' | 'dl' | null

export function letterPoints(letter: string): number {
  return POINTS[letter] ?? 0
}

export function premiumAt(row: number, col: number): Premium {
  const mark = ROWS[row]?.[col]
  if (mark === 'T') return 'tw'
  if (mark === 'D') return 'dw'
  if (mark === 't') return 'tl'
  if (mark === 'd') return 'dl'
  return null
}

export function createScrabble(names: string[], rng: Rng = Math.random): ScrabbleState {
  const clean = names.map((name) => name.trim()).filter(Boolean)
  if (clean.length < 2 || clean.length > 4) throw new Error('Scrabble needs 2 to 4 players.')
  let nextId = 0
  const tiles: Tile[] = []
  for (const [letter, count] of DISTRIBUTION) {
    for (let i = 0; i < count; i++) tiles.push({ id: nextId++, letter, points: letterPoints(letter) })
  }
  const bag = shuffle(tiles, rng)
  const racks = clean.map(() => bag.splice(0, 7))
  return {
    names: clean,
    board: Array.from({ length: 15 }, () => Array<Cell>(15).fill(null)),
    racks,
    bag,
    scores: clean.map(() => 0),
    current: 0,
    viewer: 0,
    phase: 'play',
    scoreless: 0,
    winners: [],
    lastPlay: '',
    log: [],
    serial: 0,
  }
}

export function previewPlay(state: ScrabbleState, placements: Placement[], dict: Dictionary): Preview {
  return assess(state, placements, dict)
}

export function playTiles(state: ScrabbleState, placements: Placement[], dict: Dictionary): ScrabbleResult {
  const preview = assess(state, placements, dict)
  if (preview.ok === false) return preview
  const next = structuredClone(state)
  const rack = next.racks[next.current]!
  for (const placement of placements) {
    const index = rack.findIndex((tile) => tile.id === placement.tileId)
    const tile = rack[index]!
    rack.splice(index, 1)
    const blank = tile.letter === ''
    next.board[placement.row]![placement.col] = {
      letter: blank ? (placement.blank ?? '').toUpperCase() : tile.letter,
      points: tile.points,
      blank,
    }
  }
  while (rack.length < 7 && next.bag.length > 0) rack.push(next.bag.pop()!)
  next.scores[next.current] = (next.scores[next.current] ?? 0) + preview.points
  const wentOut = rack.length === 0 && next.bag.length === 0
  const words = preview.words.join(', ')
  next.lastPlay = `${next.names[next.current]} played ${words} for ${preview.points}`
  next.log = [...next.log, next.lastPlay].slice(-8)
  if (wentOut) return { ok: true, state: finish(next, next.current) }
  next.scoreless = preview.points > 0 ? 0 : next.scoreless + 1
  if (next.scoreless >= 6) return { ok: true, state: finish(next, null) }
  advance(next)
  return { ok: true, state: next }
}

export function exchangeTiles(state: ScrabbleState, tileIds: number[], rng: Rng = Math.random): ScrabbleResult {
  if (state.phase !== 'play') return { ok: false, reason: 'The game is over.' }
  if (tileIds.length === 0) return { ok: false, reason: 'Choose at least one tile to exchange.' }
  if (state.bag.length < 7) return { ok: false, reason: 'You can exchange only when the bag still has at least 7 tiles.' }
  const rack = state.racks[state.current]!
  if (new Set(tileIds).size !== tileIds.length) return { ok: false, reason: 'Each tile can be exchanged once.' }
  if (tileIds.some((id) => !rack.some((tile) => tile.id === id))) return { ok: false, reason: 'Those tiles are not on your rack.' }
  const next = structuredClone(state)
  const mine = next.racks[next.current]!
  const returned: Tile[] = []
  for (const id of tileIds) {
    const index = mine.findIndex((tile) => tile.id === id)
    returned.push(mine.splice(index, 1)[0]!)
  }
  next.bag.push(...returned)
  next.bag = shuffle(next.bag, rng)
  for (let i = 0; i < returned.length; i++) mine.push(next.bag.pop()!)
  next.lastPlay = `${next.names[next.current]} exchanged ${returned.length}`
  next.log = [...next.log, next.lastPlay].slice(-8)
  next.scoreless += 1
  if (next.scoreless >= 6) return { ok: true, state: finish(next, null) }
  advance(next)
  return { ok: true, state: next }
}

export function passTurn(state: ScrabbleState): ScrabbleResult {
  if (state.phase !== 'play') return { ok: false, reason: 'The game is over.' }
  const next = structuredClone(state)
  next.lastPlay = `${next.names[next.current]} passed`
  next.log = [...next.log, next.lastPlay].slice(-8)
  next.scoreless += 1
  if (next.scoreless >= 6) return { ok: true, state: finish(next, null) }
  advance(next)
  return { ok: true, state: next }
}

export function statusText(state: ScrabbleState): string {
  if (state.phase === 'over') {
    const names = state.winners.map((index) => state.names[index]).join(' and ')
    return state.winners.length > 1 ? `${names} tie` : `${names} wins`
  }
  return `${state.names[state.current]} to play`
}

export function rackPoints(tiles: Tile[]): number {
  return tiles.reduce((sum, tile) => sum + tile.points, 0)
}

function advance(state: ScrabbleState) {
  state.current = (state.current + 1) % state.names.length
  state.viewer = state.current
  state.serial += 1
}

function finish(state: ScrabbleState, outPlayer: number | null): ScrabbleState {
  const leftover = state.racks.map((rack) => rackPoints(rack))
  if (outPlayer === null) {
    state.scores = state.scores.map((score, index) => score - (leftover[index] ?? 0))
    state.lastPlay = 'Six scoreless turns. Racks are deducted.'
  } else {
    const others = leftover.reduce((sum, value, index) => (index === outPlayer ? sum : sum + value), 0)
    state.scores = state.scores.map((score, index) => score + (index === outPlayer ? others : -(leftover[index] ?? 0)))
    state.lastPlay = `${state.names[outPlayer]} went out and scores the remaining racks.`
  }
  state.log = [...state.log, state.lastPlay].slice(-8)
  const best = Math.max(...state.scores)
  state.winners = state.scores.map((score, index) => (score === best ? index : -1)).filter((index) => index >= 0)
  state.phase = 'over'
  state.viewer = state.current
  state.serial += 1
  return state
}

function assess(state: ScrabbleState, placements: Placement[], dict: Dictionary): Preview {
  if (state.phase !== 'play') return { ok: false, reason: 'The game is over.' }
  if (placements.length === 0) return { ok: false, reason: 'Place at least one tile.' }
  const rack = state.racks[state.current]!
  const used = new Set<number>()
  const rows = new Set<number>()
  const cols = new Set<number>()
  for (const placement of placements) {
    if (used.has(placement.tileId)) return { ok: false, reason: 'That tile was used twice.' }
    used.add(placement.tileId)
    const tile = rack.find((item) => item.id === placement.tileId)
    if (!tile) return { ok: false, reason: 'That tile is not on your rack.' }
    if (placement.row < 0 || placement.col < 0 || placement.row > 14 || placement.col > 14) return { ok: false, reason: 'That square is off the board.' }
    if (state.board[placement.row]![placement.col]) return { ok: false, reason: 'That square is already filled.' }
    if (tile.letter === '') {
      if (!placement.blank || !/^[A-Za-z]$/.test(placement.blank)) return { ok: false, reason: 'Choose a letter for the blank.' }
    }
    rows.add(placement.row)
    cols.add(placement.col)
  }
  if (rows.size > 1 && cols.size > 1) return { ok: false, reason: 'Tiles must sit in one row or one column.' }
  const board = state.board.map((row) => row.slice())
  for (const placement of placements) {
    const tile = rack.find((item) => item.id === placement.tileId)!
    const blank = tile.letter === ''
    board[placement.row]![placement.col] = {
      letter: blank ? placement.blank!.toUpperCase() : tile.letter,
      points: tile.points,
      blank,
    }
  }
  const fresh = new Set(placements.map((placement) => `${placement.row},${placement.col}`))
  const horizontal = rows.size === 1
  const lineRow = placements[0]!.row
  const lineCol = placements[0]!.col
  const span = horizontal
    ? expand(board, lineRow, lineCol, 0, 1)
    : expand(board, lineRow, lineCol, 1, 0)
  for (let row = span.row; row < span.row + span.height; row++) {
    for (let col = span.col; col < span.col + span.width; col++) {
      if (!board[row]![col]) return { ok: false, reason: 'Leave no gaps in the word.' }
    }
  }
  const coversNew = placements.every((placement) => placement.row >= span.row && placement.row < span.row + span.height && placement.col >= span.col && placement.col < span.col + span.width)
  if (!coversNew) return { ok: false, reason: 'Tiles must form one word.' }
  const boardWasEmpty = state.board.every((row) => row.every((cell) => cell === null))
  if (boardWasEmpty) {
    if (!fresh.has('7,7')) return { ok: false, reason: 'The first word must cover the center star.' }
  } else if (!placements.some((placement) => touchesOld(state.board, placement.row, placement.col))) {
    return { ok: false, reason: 'The word must touch a tile already on the board.' }
  }
  const words = collectWords(board, placements)
  if (words.length === 0) return { ok: false, reason: 'A word needs at least two letters.' }
  for (const word of words) {
    if (!dict.has(word.letters)) return { ok: false, reason: `${word.letters} is not in the word list.` }
  }
  let points = words.reduce((sum, word) => sum + scoreWord(board, word, fresh), 0)
  if (placements.length === 7) points += 50
  return { ok: true, points, words: words.map((word) => word.letters) }
}

function touchesOld(board: Cell[][], row: number, col: number): boolean {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => {
    const cell = board[row + dr!]?.[col + dc!]
    return Boolean(cell)
  })
}

type Span = { row: number; col: number; width: number; height: number; letters: string; cells: [number, number][] }

function expand(board: Cell[][], row: number, col: number, dr: number, dc: number): Span {
  let r = row
  let c = col
  while (board[r - dr]?.[c - dc]) {
    r -= dr
    c -= dc
  }
  const cells: [number, number][] = []
  let letters = ''
  let cr = r
  let cc = c
  while (board[cr]?.[cc]) {
    cells.push([cr, cc])
    letters += board[cr]![cc]!.letter
    cr += dr
    cc += dc
  }
  return {
    row: r,
    col: c,
    width: dc === 0 ? 1 : cells.length,
    height: dr === 0 ? 1 : cells.length,
    letters,
    cells,
  }
}

function collectWords(board: Cell[][], placements: Placement[]): Span[] {
  const seen = new Set<string>()
  const words: Span[] = []
  for (const placement of placements) {
    for (const [dr, dc] of [[0, 1], [1, 0]] as const) {
      const span = expand(board, placement.row, placement.col, dr, dc)
      if (span.letters.length < 2) continue
      const key = `${span.row},${span.col},${dr}`
      if (seen.has(key)) continue
      seen.add(key)
      words.push(span)
    }
  }
  return words
}

function scoreWord(board: Cell[][], word: Span, fresh: Set<string>): number {
  let sum = 0
  let wordMult = 1
  for (const [row, col] of word.cells) {
    const cell = board[row]![col]!
    let letterMult = 1
    if (fresh.has(`${row},${col}`)) {
      const premium = premiumAt(row, col)
      if (premium === 'dl') letterMult = 2
      if (premium === 'tl') letterMult = 3
      if (premium === 'dw') wordMult *= 2
      if (premium === 'tw') wordMult *= 3
    }
    sum += cell.points * letterMult
  }
  return sum * wordMult
}
