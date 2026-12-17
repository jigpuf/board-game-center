import { describe, expect, it } from 'vitest'
import { GUESS_TEXT } from '../../../board-game-center/games/wordle/guesses'
import { ANSWERS } from '../../../board-game-center/games/wordle/answers'
import {
  createWordle,
  dailyAnswer,
  dailyIndex,
  installGuesses,
  isGuess,
  scoreGuess,
  submitGuess,
  typeLetter,
} from '../../../board-game-center/games/wordle/logic'

installGuesses(GUESS_TEXT)

describe('wordle scoring', () => {
  it('marks greens before yellows and leaves extra copies gray', () => {
    expect(scoreGuess('LLAMA', 'LLAMA')).toEqual(['green', 'green', 'green', 'green', 'green'])
    expect(scoreGuess('ALLAY', 'LLAMA')).toEqual(['yellow', 'green', 'yellow', 'yellow', 'gray'])
    expect(scoreGuess('AAAAA', 'LLAMA')).toEqual(['gray', 'gray', 'green', 'gray', 'green'])
  })

  it('keeps every answer inside the guess list', () => {
    expect(ANSWERS.length).toBeGreaterThan(400)
    for (const word of ANSWERS) expect(isGuess(word), word).toBe(true)
  })

  it('uses the local date for the daily word and enforces hard mode', () => {
    const first = dailyAnswer(new Date(2026, 11, 17))
    expect(dailyAnswer(new Date(2026, 11, 17))).toBe(first)
    expect(dailyIndex('2026-12-17')).toBeGreaterThanOrEqual(0)
    let game = createWordle('unlimited', 'LLAMA', true)
    game = { ...game, rows: [{ guess: 'ALLAY', marks: scoreGuess('ALLAY', 'LLAMA') }] }
    const skipped = submitGuess({ ...game, draft: 'BROWN' })
    expect(skipped.note.length).toBeGreaterThan(0)
    expect(skipped.rows).toHaveLength(1)
    const typed = typeLetter(game, 'l')
    expect(typed.draft).toBe('L')
  })
})
