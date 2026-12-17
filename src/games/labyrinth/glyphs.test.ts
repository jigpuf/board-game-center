import { describe, expect, it } from 'vitest'
import { GLYPHS } from '../../../board-game-center/games/labyrinth/glyph-data'
import { glyphInk } from '../../../board-game-center/games/labyrinth/glyph-ink'
import { TREASURES } from '../../../board-game-center/games/labyrinth/logic'

describe('labyrinth glyphs', () => {
  it('gives every treasure and the home mark a visible body', () => {
    for (const id of ['home', ...TREASURES]) {
      expect(GLYPHS[id], id).toBeTruthy()
      expect(glyphInk(id), id).toBeGreaterThan(40)
    }
  })

  it('draws the moon as a crescent with real thickness', () => {
    expect(glyphInk('moon')).toBeGreaterThan(80)
    expect(GLYPHS.moon?.fill).toContain('C')
  })
})
