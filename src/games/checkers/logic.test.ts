import { describe, expect, it } from 'vitest'
import { applyMove, createCheckers, endContinuation, fromDiagram, legalMoves, pieceCounts, type CheckersMove, type CheckersState } from '../../../board-game-center/games/checkers/logic.ts'

function step(state: CheckersState, fromR: number, fromC: number, toR: number, toC: number) {
  const move = legalMoves(state).find(
    (candidate) =>
      candidate.from.r === fromR && candidate.from.c === fromC && candidate.to.r === toR && candidate.to.c === toC,
  )
  expect(move, `${fromR},${fromC} -> ${toR},${toC}`).toBeTruthy()
  return applyMove(state, move as CheckersMove)
}

describe('american checkers', () => {
  it('sets up 12 men each, with black to move on the dark squares', () => {
    const state = createCheckers()
    expect(pieceCounts(state)).toEqual({ black: 12, red: 12 })
    expect(state.turn).toBe('black')
    expect(state.board[0]![1]).toEqual({ color: 'black', king: false })
    expect(state.board[5]![0]).toEqual({ color: 'red', king: false })
    expect(state.board[0]![0]).toBeNull()
    const opening = step(state, 2, 1, 3, 0)
    expect(opening.board[3]![0]?.color).toBe('black')
    expect(opening.turn).toBe('red')
  })

  it('lets men move only forward and kings move backward', () => {
    const man = fromDiagram(
      ['........', '........', '........', '..b.....', '........', '........', '........', '......r.'],
      'black',
    )
    expect(legalMoves(man).map((move) => move.to)).toEqual([
      { r: 4, c: 1 },
      { r: 4, c: 3 },
    ])

    const king = fromDiagram(
      ['........', '........', '........', '..B.....', '........', '........', '........', '......r.'],
      'black',
    )
    expect(legalMoves(king).map((move) => `${move.to.r},${move.to.c}`).sort()).toEqual(['2,1', '2,3', '4,1', '4,3'])
  })

  it('forces a capture and removes the jumped piece', () => {
    const state = fromDiagram(
      ['.b......', '........', '........', '..b.....', '...r....', '........', '........', '........'],
      'black',
      true,
    )
    const moves = legalMoves(state)
    expect(moves).toHaveLength(1)
    expect(moves[0]).toMatchObject({ from: { r: 3, c: 2 }, to: { r: 5, c: 4 }, captured: { r: 4, c: 3 } })
    const quiet = applyMove(state, { from: { r: 0, c: 1 }, to: { r: 1, c: 0 }, captured: null })
    expect(quiet).toBe(state)
    const after = applyMove(state, moves[0]!)
    expect(after.board[4]![3]).toBeNull()
    expect(pieceCounts(after).red).toBe(0)
    expect(after.winner).toBe('black')
  })

  it('requires a multi-jump to continue with the same piece', () => {
    const state = fromDiagram(
      ['........', '........', '.b......', '..r.....', '........', '....r...', '........', '......r.'],
      'black',
    )
    const mid = step(state, 2, 1, 4, 3)
    expect(mid.turn).toBe('black')
    expect(mid.continuation).toEqual({ r: 4, c: 3 })
    expect(legalMoves(mid)).toHaveLength(1)
    expect(pieceCounts(mid).red).toBe(2)
    const other = applyMove(mid, { from: { r: 2, c: 1 }, to: { r: 3, c: 0 }, captured: null })
    expect(other).toBe(mid)
    const done = step(mid, 4, 3, 6, 5)
    expect(done.continuation).toBeNull()
    expect(done.turn).toBe('red')
    expect(pieceCounts(done)).toEqual({ black: 1, red: 1 })
    expect(done.board[5]![4]).toBeNull()
  })

  it('ends the turn when a man is crowned, even if a king could jump onward', () => {
    const rows = ['........', '........', '........', '........', '........', '..b.....', '...r.r..', '........']
    const crowned = step(fromDiagram(rows, 'black'), 5, 2, 7, 4)
    expect(crowned.board[7]![4]).toEqual({ color: 'black', king: true })
    expect(crowned.continuation).toBeNull()
    expect(crowned.turn).toBe('red')
    expect(crowned.board[6]![5]?.color).toBe('red')

    const alreadyKing = fromDiagram(
      ['........', '........', '........', '........', '........', '..B.....', '...r.r..', '........'],
      'black',
    )
    const mid = step(alreadyKing, 5, 2, 7, 4)
    expect(mid.continuation).toEqual({ r: 7, c: 4 })
    expect(mid.turn).toBe('black')
    const finished = step(mid, 7, 4, 5, 6)
    expect(finished.board[6]![5]).toBeNull()
    expect(finished.turn).toBe('red')
  })

  it('crowns a man that walks onto the back rank', () => {
    const state = fromDiagram(
      ['........', '........', '........', '........', '........', '........', '.b......', '......r.'],
      'black',
    )
    const next = step(state, 6, 1, 7, 2)
    expect(next.board[7]![2]).toEqual({ color: 'black', king: true })
    expect(next.turn).toBe('red')
  })

  it('gives the win to the opponent when the side to move has no legal move', () => {
    const state = fromDiagram(
      ['.r......', '........', '........', '........', '........', '........', '........', '..b.....'],
      'red',
    )
    expect(state.status).toBe('win')
    expect(state.winner).toBe('black')
    expect(legalMoves(state)).toEqual([])
  })

  it('allows a quiet move while a capture exists when forced jumps are off', () => {
    const state = fromDiagram(
      ['.b......', '........', '........', '..b.....', '...r....', '........', '........', '........'],
      'black',
    )
    expect(state.forcedJumps).toBe(false)
    const moves = legalMoves(state)
    expect(moves.some((move) => move.captured)).toBe(true)
    expect(moves.some((move) => move.from.r === 0 && move.from.c === 1 && !move.captured)).toBe(true)
    const quiet = step(state, 0, 1, 1, 0)
    expect(quiet.turn).toBe('red')
    expect(quiet.board[4]![3]?.color).toBe('red')
  })

  it('restricts the turn to captures when forced jumps are on', () => {
    const state = fromDiagram(
      ['.b......', '........', '........', '..b.....', '...r....', '........', '........', '........'],
      'black',
      true,
    )
    expect(legalMoves(state).every((move) => move.captured)).toBe(true)
    expect(legalMoves(state).some((move) => move.from.r === 0)).toBe(false)
  })

  it('chains a double jump and can stop early when forced jumps are off', () => {
    const state = fromDiagram(
      ['........', '........', '.b......', '..r.....', '........', '....r...', '........', '......r.'],
      'black',
    )
    const mid = step(state, 2, 1, 4, 3)
    expect(mid.continuation).toEqual({ r: 4, c: 3 })
    expect(legalMoves(mid).map((move) => move.to)).toEqual([{ r: 6, c: 5 }])
    const stopped = endContinuation(mid)
    expect(stopped.continuation).toBeNull()
    expect(stopped.turn).toBe('red')
    expect(stopped.board[4]![3]?.color).toBe('black')
    expect(pieceCounts(stopped).red).toBe(2)
    const locked = { ...mid, forcedJumps: true }
    expect(endContinuation(locked)).toBe(locked)
    const finished = step(mid, 4, 3, 6, 5)
    expect(finished.turn).toBe('red')
    expect(pieceCounts(finished).red).toBe(1)
  })

  it('chains a triple jump with the same king', () => {
    const state = fromDiagram(
      ['........', '..B.....', '...r....', '........', '.....r..', '........', '.....r..', 'r.......'],
      'black',
      true,
    )
    const first = step(state, 1, 2, 3, 4)
    expect(first.continuation).toEqual({ r: 3, c: 4 })
    expect(legalMoves(first)).toHaveLength(1)
    const second = step(first, 3, 4, 5, 6)
    expect(second.continuation).toEqual({ r: 5, c: 6 })
    const third = step(second, 5, 6, 7, 4)
    expect(third.continuation).toBeNull()
    expect(third.turn).toBe('red')
    expect(pieceCounts(third)).toEqual({ black: 1, red: 1 })
    expect(third.board[2]![3]).toBeNull()
    expect(third.board[4]![5]).toBeNull()
    expect(third.board[6]![5]).toBeNull()
  })
})
