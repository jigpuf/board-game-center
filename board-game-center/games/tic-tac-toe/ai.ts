import { applyMove, legalMoves, type Mark, type TicTacToeState } from './logic'

function score(state: TicTacToeState, ai: Mark): number {
  if (state.status === 'win') return state.winner === ai ? 1 : -1
  if (state.status === 'draw') return 0
  const maximize = state.turn === ai
  let best = maximize ? -Infinity : Infinity
  for (const index of legalMoves(state)) {
    const value = score(applyMove(state, index), ai)
    best = maximize ? Math.max(best, value) : Math.min(best, value)
  }
  return best
}

export function bestMove(state: TicTacToeState): number | null {
  if (state.status !== 'playing') return null
  const ai = state.turn
  let bestScore = -Infinity
  let chosen: number | null = null
  for (const index of legalMoves(state)) {
    const value = score(applyMove(state, index), ai)
    if (value > bestScore) {
      bestScore = value
      chosen = index
    }
  }
  return chosen
}
