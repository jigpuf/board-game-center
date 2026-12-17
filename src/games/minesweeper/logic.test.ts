import { describe, expect, it } from 'vitest'
import { chord, freshBoard, PRESETS, reveal, toggleFlag, type Board, type Cell } from '../../../board-game-center/games/minesweeper/logic'

function cell(partial: Partial<Cell> = {}): Cell {
  return { mine: false, revealed: false, flagged: false, adjacent: 0, exploded: false, wrong: false, ...partial }
}

describe('minesweeper', () => {
  it('uses the classic board sizes', () => {
    expect(PRESETS.beginner).toMatchObject({ cols: 9, rows: 9, mines: 10 })
    expect(PRESETS.intermediate).toMatchObject({ cols: 16, rows: 16, mines: 40 })
    expect(PRESETS.expert).toMatchObject({ cols: 30, rows: 16, mines: 99 })
  })

  it('keeps the first dig safe and opens a pocket', () => {
    const opened = reveal(freshBoard('beginner'), 4, 4, () => 0.3)
    const spot = opened.cells[4 * 9 + 4]!
    expect(spot.mine).toBe(false)
    expect(spot.adjacent).toBe(0)
    expect(spot.revealed).toBe(true)
    expect(opened.cells.filter((item) => item.revealed).length).toBeGreaterThan(1)
    expect(opened.cells.filter((item) => item.mine)).toHaveLength(10)
  })

  it('flags, chords a satisfied number, and reveals a loss', () => {
    const cells = [
      cell({ mine: true }),
      cell(),
      cell(),
      cell({ revealed: true, adjacent: 1 }),
      cell(),
      cell(),
    ]
    const board: Board = { cols: 3, rows: 2, mines: 1, cells, started: true, phase: 'play' }
    const flagged = toggleFlag(board, 0, 0)
    expect(flagged.cells[0]!.flagged).toBe(true)
    const tooSoon = chord(board, 0, 1)
    expect(tooSoon.cells[1]!.revealed).toBe(false)
    const opened = chord(flagged, 0, 1)
    expect(opened.cells[1]!.revealed).toBe(true)
    const boom = reveal(board, 0, 0)
    expect(boom.phase).toBe('lost')
    expect(boom.cells[0]!.exploded).toBe(true)
  })
})
