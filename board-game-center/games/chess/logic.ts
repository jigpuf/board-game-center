import { Chess, type PieceSymbol, type Square } from 'chess.js'

export type ChessStatus = 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw'

export interface ChessSnapshot {
  startFen: string
  fen: string
  turn: 'w' | 'b'
  status: ChessStatus
  winner: 'w' | 'b' | null
  detail: string
  inCheck: boolean
  history: string[]
  lastMove: { from: Square; to: Square } | null
}

export interface ChessTarget {
  to: Square
  promotion: boolean
}

export type ChessMoveResult =
  | { ok: true; snapshot: ChessSnapshot }
  | { ok: false; reason: 'illegal' | 'promotion' }

const FILES = 'abcdefgh'

export function isSquare(value: string): value is Square {
  return /^[a-h][1-8]$/.test(value)
}

function restore(state: Pick<ChessSnapshot, 'startFen' | 'history'>): Chess {
  const chess = new Chess(state.startFen)
  for (const san of state.history) chess.move(san)
  return chess
}

function snapshot(chess: Chess, startFen: string): ChessSnapshot {
  const verbose = chess.history({ verbose: true })
  const last = verbose.at(-1)
  let status: ChessStatus = 'playing'
  let winner: 'w' | 'b' | null = null
  let detail = chess.turn() === 'w' ? 'White to move' : 'Black to move'

  if (chess.isCheckmate()) {
    status = 'checkmate'
    winner = chess.turn() === 'w' ? 'b' : 'w'
    detail = winner === 'w' ? 'Checkmate. White wins.' : 'Checkmate. Black wins.'
  } else if (chess.isStalemate()) {
    status = 'stalemate'
    detail = 'Stalemate. The game is drawn.'
  } else if (chess.isDrawByFiftyMoves()) {
    status = 'draw'
    detail = 'Draw by the fifty-move rule.'
  } else if (chess.isThreefoldRepetition()) {
    status = 'draw'
    detail = 'Draw by threefold repetition.'
  } else if (chess.isInsufficientMaterial()) {
    status = 'draw'
    detail = 'Draw by insufficient material.'
  } else if (chess.isDraw()) {
    status = 'draw'
    detail = 'The game is drawn.'
  } else if (chess.inCheck()) {
    status = 'check'
    detail = chess.turn() === 'w' ? 'White is in check.' : 'Black is in check.'
  }

  return {
    startFen,
    fen: chess.fen(),
    turn: chess.turn(),
    status,
    winner,
    detail,
    inCheck: chess.inCheck(),
    history: chess.history(),
    lastMove: last ? { from: last.from, to: last.to } : null,
  }
}

export function createChess(): ChessSnapshot {
  const chess = new Chess()
  return snapshot(chess, chess.fen())
}

export function loadChess(fen: string): ChessSnapshot {
  return snapshot(new Chess(fen), fen)
}

export interface BoardCell {
  square: Square
  piece: { color: 'w' | 'b'; type: PieceSymbol } | null
}

export function rankedBoard(fen: string): BoardCell[][] {
  const chess = new Chess(fen)
  return chess.board().map((row, rankIndex) =>
    row.map((cell, fileIndex) => ({
      square: `${FILES[fileIndex]}${8 - rankIndex}` as Square,
      piece: cell ? { color: cell.color, type: cell.type } : null,
    })),
  )
}

const FINISHED = new Set<ChessStatus>(['checkmate', 'stalemate', 'draw'])

export function targetsFrom(state: ChessSnapshot, square: Square): ChessTarget[] {
  if (FINISHED.has(state.status)) return []
  const chess = restore(state)
  const moves = chess.moves({ square, verbose: true })
  const targets = new Map<Square, ChessTarget>()
  for (const move of moves) {
    const existing = targets.get(move.to)
    if (existing) existing.promotion = existing.promotion || move.isPromotion()
    else targets.set(move.to, { to: move.to, promotion: move.isPromotion() })
  }
  return [...targets.values()]
}

export function playMove(
  state: ChessSnapshot,
  from: Square,
  to: Square,
  promotion?: PieceSymbol,
): ChessMoveResult {
  if (FINISHED.has(state.status)) return { ok: false, reason: 'illegal' }
  const chess = restore(state)
  const matches = chess.moves({ square: from, verbose: true }).filter((move) => move.to === to)
  if (matches.length === 0) return { ok: false, reason: 'illegal' }
  if (matches.some((move) => move.isPromotion()) && !promotion) {
    return { ok: false, reason: 'promotion' }
  }
  try {
    chess.move({ from, to, promotion })
  } catch {
    return { ok: false, reason: 'illegal' }
  }
  return { ok: true, snapshot: snapshot(chess, state.startFen) }
}

export function capturedPieces(state: ChessSnapshot): { w: PieceSymbol[]; b: PieceSymbol[] } {
  const chess = restore(state)
  const lost: { w: PieceSymbol[]; b: PieceSymbol[] } = { w: [], b: [] }
  for (const move of chess.history({ verbose: true })) {
    if (!move.captured) continue
    const victim = move.color === 'w' ? 'b' : 'w'
    lost[victim].push(move.captured)
  }
  return lost
}

export function kingSquare(fen: string, color: 'w' | 'b'): Square | null {
  for (const row of rankedBoard(fen)) {
    for (const cell of row) {
      if (cell.piece?.type === 'k' && cell.piece.color === color) return cell.square
    }
  }
  return null
}

export function sideName(color: 'w' | 'b'): string {
  return color === 'w' ? 'White' : 'Black'
}

export const PROMOTION_PIECES = ['q', 'r', 'b', 'n'] as const satisfies readonly PieceSymbol[]
