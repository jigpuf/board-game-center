import type { Square } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { createChess, kingSquare, loadChess, playMove, rankedBoard, targetsFrom, type ChessSnapshot } from '../../../board-game-center/games/chess/logic.ts'

function play(snapshot: ChessSnapshot, moves: readonly (readonly [Square, Square, ('q' | 'r' | 'b' | 'n')?])[]) {
  return moves.reduce((current, [from, to, promotion]) => {
    const result = playMove(current, from, to, promotion)
    expect(result.ok, `${from}${to}`).toBe(true)
    return result.ok ? result.snapshot : current
  }, snapshot)
}

function piece(snapshot: ChessSnapshot, square: Square) {
  for (const row of rankedBoard(snapshot.fen)) {
    for (const cell of row) if (cell.square === square) return cell.piece
  }
  return null
}

describe('chess', () => {
  it('starts from the standard position and rejects illegal moves', () => {
    const start = createChess()
    expect(start.turn).toBe('w')
    expect(start.status).toBe('playing')
    expect(targetsFrom(start, 'e2').map((target) => target.to).sort()).toEqual(['e3', 'e4'])
    expect(playMove(start, 'e2', 'e5')).toEqual({ ok: false, reason: 'illegal' })
    expect(playMove(start, 'e7', 'e5')).toEqual({ ok: false, reason: 'illegal' })
  })

  it('recognizes check and fool\'s mate', () => {
    const checked = play(createChess(), [['e2', 'e4'], ['e7', 'e5'], ['d1', 'h5'], ['b8', 'c6'], ['f1', 'c4'], ['g8', 'f6']])
    const mateThreat = playMove(checked, 'h5', 'f7')
    expect(mateThreat.ok).toBe(true)
    if (mateThreat.ok) {
      expect(mateThreat.snapshot.status).toBe('checkmate')
      expect(mateThreat.snapshot.winner).toBe('w')
    }

    const fools = play(createChess(), [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']])
    expect(fools.status).toBe('checkmate')
    expect(fools.winner).toBe('b')
    expect(playMove(fools, 'e1', 'f2')).toEqual({ ok: false, reason: 'illegal' })
  })

  it('castles, then refuses to castle through check or after the king moves', () => {
    const castled = play(createChess(), [
      ['e2', 'e4'],
      ['e7', 'e5'],
      ['g1', 'f3'],
      ['b8', 'c6'],
      ['f1', 'e2'],
      ['g8', 'f6'],
      ['e1', 'g1'],
    ])
    expect(piece(castled, 'g1')?.type).toBe('k')
    expect(piece(castled, 'f1')?.type).toBe('r')
    expect(castled.history.at(-1)).toBe('O-O')

    const throughCheck = loadChess('k4r2/8/8/8/8/8/8/4K2R w K - 0 1')
    expect(targetsFrom(throughCheck, 'e1').map((target) => target.to)).not.toContain('g1')

    let walked = loadChess('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1')
    walked = play(walked, [['e1', 'f1'], ['e8', 'e7'], ['f1', 'e1'], ['e7', 'e8']])
    expect(targetsFrom(walked, 'e1').map((target) => target.to)).not.toContain('g1')
    expect(targetsFrom(walked, 'e1').map((target) => target.to)).not.toContain('c1')
  })

  it('plays en passant and removes the captured pawn', () => {
    const ready = loadChess('rnbqkbnr/ppp2ppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3')
    const ep = targetsFrom(ready, 'e5').find((target) => target.to === 'd6')
    expect(ep).toBeTruthy()
    const result = playMove(ready, 'e5', 'd6')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(piece(result.snapshot, 'd6')?.type).toBe('p')
      expect(piece(result.snapshot, 'd5')).toBeNull()
      expect(result.snapshot.history.at(-1)).toBe('exd6')
    }
  })

  it('requires a promotion choice and places the chosen piece', () => {
    const ready = loadChess('4k3/P7/8/8/8/8/8/4K3 w - - 0 1')
    expect(playMove(ready, 'a7', 'a8')).toEqual({ ok: false, reason: 'promotion' })
    const knight = playMove(ready, 'a7', 'a8', 'n')
    expect(knight.ok).toBe(true)
    if (knight.ok) {
      expect(piece(knight.snapshot, 'a8')).toEqual({ color: 'w', type: 'n' })
      expect(knight.snapshot.turn).toBe('b')
    }
  })

  it('detects stalemate, insufficient material, the fifty-move rule, and repetition', () => {
    const stalemate = loadChess('k7/8/1Q6/8/8/8/8/7K b - - 0 1')
    expect(stalemate.status).toBe('stalemate')
    expect(stalemate.winner).toBeNull()

    expect(loadChess('8/8/8/8/8/8/8/K6k w - - 0 1').status).toBe('draw')
    expect(loadChess('8/8/8/8/8/7p/8/K6k w - - 100 80').detail).toMatch(/fifty-move/i)

    const repeated = play(createChess(), [
      ['g1', 'f3'],
      ['g8', 'f6'],
      ['f3', 'g1'],
      ['f6', 'g8'],
      ['g1', 'f3'],
      ['g8', 'f6'],
      ['f3', 'g1'],
      ['f6', 'g8'],
    ])
    expect(repeated.status).toBe('draw')
    expect(repeated.detail).toMatch(/repetition/i)
    expect(kingSquare(createChess().fen, 'w')).toBe('e1')
  })
})
