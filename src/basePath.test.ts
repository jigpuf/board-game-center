import { describe, expect, it } from 'vitest'
import { directoryBase, takePagesRedirect } from './basePath'

describe('directoryBase', () => {
  it('stays under the GitHub Pages project path', () => {
    expect(directoryBase('https://jigpuf.github.io/board-game-center/assets/index.js')).toBe('/board-game-center')
  })

  it('uses the site root on Netlify and in local dev', () => {
    expect(directoryBase('https://board-game-center.netlify.app/assets/index.js')).toBe('/')
    expect(directoryBase('http://127.0.0.1:43123/src/App.tsx')).toBe('/')
  })

  it('uses the dist folder for Electron file URLs and the origin root for Capacitor', () => {
    expect(directoryBase('file:///Users/me/board-game-center/dist/assets/index.js')).toBe('/Users/me/board-game-center/dist')
    expect(directoryBase('capacitor://localhost/assets/index.js')).toBe('/')
  })
})

describe('takePagesRedirect', () => {
  it('returns a stored path once', () => {
    const values = new Map<string, string>([['bgc-redirect', '/board-game-center/chess']])
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => values.delete(key),
    }
    expect(takePagesRedirect(storage)).toBe('/board-game-center/chess')
    expect(takePagesRedirect(storage)).toBeNull()
  })
})
