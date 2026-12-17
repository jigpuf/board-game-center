import { describe, expect, it } from 'vitest'
import { createPass, createSolo, guessLetter, misses, normalizeSecret, revealed } from '../../../board-game-center/games/hangman/logic'

describe('hangman', () => {
  it('normalizes a phrase and reveals spaces immediately', () => {
    const game = createPass('  sea  lion!! ', 'a mammal')
    expect(game?.secret).toBe('SEA LION')
    expect(revealed(game!).join('')).toBe('___ ____')
    expect(normalizeSecret('ok')).toBe('OK')
  })

  it('rejects a secret with no letters', () => {
    expect(createPass('   ', '')).toBeNull()
  })

  it('wins when every letter is found and loses on the sixth miss', () => {
    let game = createSolo('Animals', () => 0)
    for (const letter of new Set(game.secret)) game = guessLetter(game, letter)
    expect(game.phase).toBe('won')
    game = createPass('CAT', '')!
    for (const letter of ['Z', 'Q', 'W', 'Y', 'V', 'X']) game = guessLetter(game, letter)
    expect(misses(game)).toBe(6)
    expect(game.phase).toBe('lost')
    expect(revealed(game).join('')).toBe('CAT')
  })
})
