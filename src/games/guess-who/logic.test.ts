import { describe, expect, it } from 'vitest'
import {
  CHARACTERS,
  QUESTIONS,
  ask,
  createGuessWho,
  endTurn,
  flipFace,
  guessFace,
  pickSecret,
  type GuessWhoState,
} from '../../../board-game-center/games/guess-who/logic.ts'

function must(result: { ok: boolean; state?: GuessWhoState }): GuessWhoState {
  expect(result.ok).toBe(true)
  if (!result.ok || !result.state) throw new Error('expected a legal action')
  return result.state
}

describe('guess who', () => {
  it('offers 24 distinct faces and questions that can be yes or no', () => {
    expect(new Set(CHARACTERS.map((character) => character.id)).size).toBe(24)
    for (const question of QUESTIONS) {
      const answers = CHARACTERS.map((character) => question.ask(character))
      expect(answers.some(Boolean)).toBe(true)
      expect(answers.some((answer) => !answer)).toBe(true)
    }
  })

  it('answers from the opponent secret and loses on a wrong guess', () => {
    let state = createGuessWho(['Ada', 'Bea'])
    state = must(pickSecret(state, 'avery'))
    expect(state.viewer).toBe(1)
    state = must(pickSecret(state, 'blake'))
    expect(state.phase).toBe('play')
    expect(state.current).toBe(0)
    state = must(ask(state, 'beard'))
    expect(state.lastAnswer).toEqual({ questionId: 'beard', answer: true })
    state = must(flipFace(state, 'casey'))
    expect(state.players[0]!.down).toEqual(['casey'])
    expect(state.players[1]!.down).toEqual([])
    state = must(endTurn(state))
    expect(state.viewer).toBe(1)
    state = must(guessFace(state, 'casey'))
    expect(state.winner).toBe(0)
    expect(state.phase).toBe('over')
  })
})
