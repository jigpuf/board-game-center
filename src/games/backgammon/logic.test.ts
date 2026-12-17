import { describe, expect, it } from 'vitest'
import type { Rng } from '../../../board-game-center/lib/random.ts'
import {
  applyMove,
  createBackgammon,
  fromPosition,
  legalMoves,
  passTurn,
  pipCount,
  population,
  rollDice,
  rollOpening,
  type BackgammonState,
  type Step,
} from '../../../board-game-center/games/backgammon/logic.ts'

function faces(values: number[]): Rng {
  const queue = [...values]
  return () => {
    const face = queue.shift()
    if (!face) throw new Error('dice exhausted')
    return (face - 0.5) / 6
  }
}

function play(state: BackgammonState, from: Step['from'], to: Step['to'], die: number) {
  const move = legalMoves(state).find((step) => step.from === from && step.to === to && step.die === die)
  expect(move, `${String(from)} -> ${String(to)} on ${die}`).toBeTruthy()
  return applyMove(state, move as Step)
}

describe('backgammon', () => {
  it('sets up the standard opening with 15 checkers each', () => {
    const state = createBackgammon()
    expect(population(state, 'white')).toBe(15)
    expect(population(state, 'black')).toBe(15)
    expect(state.points[24]!.white).toBe(2)
    expect(state.points[13]!.white).toBe(5)
    expect(state.points[8]!.white).toBe(3)
    expect(state.points[6]!.white).toBe(5)
    expect(state.points[1]!.black).toBe(2)
    expect(state.points[12]!.black).toBe(5)
    expect(state.points[17]!.black).toBe(3)
    expect(state.points[19]!.black).toBe(5)
    expect(state.phase).toBe('opening')
    expect(pipCount(state, 'white')).toBe(167)
    expect(pipCount(state, 'black')).toBe(167)
  })

  it('rerolls a tie and gives the high die the opening roll', () => {
    const tied = rollOpening(rollOpening(createBackgammon(), faces([4])), faces([4]))
    expect(tied.phase).toBe('opening')
    expect(tied.opening).toEqual({ white: null, black: null })

    const opened = rollOpening(rollOpening(createBackgammon(), faces([6])), faces([3]))
    expect(opened.phase).toBe('move')
    expect(opened.turn).toBe('white')
    expect(opened.dice).toEqual([6, 3])
    const blackOpens = rollOpening(rollOpening(createBackgammon(), faces([2])), faces([5]))
    expect(blackOpens.turn).toBe('black')
  })

  it('moves white toward 1, hits a blot, and refuses a blocked point', () => {
    const state = fromPosition({
      turn: 'white',
      dice: [3],
      white: { points: [[8, 1]], off: 14 },
      black: { points: [[5, 1], [13, 14]] },
    })
    const blocked = fromPosition({
      turn: 'white',
      dice: [3],
      white: { points: [[8, 1]], off: 14 },
      black: { points: [[5, 2], [13, 13]] },
    })
    expect(legalMoves(blocked)).toEqual([])
    const hit = play(state, 8, 5, 3)
    expect(hit.points[5]).toEqual({ white: 1, black: 0 })
    expect(hit.bar.black).toBe(1)
    expect(hit.turn).toBe('black')
  })

  it('enters from the bar before any other checker can move', () => {
    const state = fromPosition({
      turn: 'white',
      dice: [6, 3],
      white: { bar: 1, points: [[8, 1]], off: 13 },
      black: { points: [[19, 2], [24, 2], [13, 11]] },
    })
    expect(legalMoves(state).every((step) => step.from === 'bar')).toBe(true)
    const entered = play(state, 'bar', 22, 3)
    expect(entered.bar.white).toBe(0)
    expect(entered.points[22]!.white).toBe(1)
    expect(entered.dice).toEqual([6])
  })

  it('plays doubles as four moves', () => {
    let state = fromPosition({
      turn: 'white',
      dice: [6, 6, 6, 6],
      white: { points: [[6, 4]], off: 11 },
      black: { points: [[13, 15]] },
    })
    for (let i = 0; i < 3; i++) state = play(state, 6, 'off', 6)
    expect(state.off.white).toBe(14)
    expect(state.dice).toEqual([6])
    state = play(state, 6, 'off', 6)
    expect(state.phase).toBe('over')
    expect(state.winner).toBe('white')
    expect(state.off.white).toBe(15)
  })

  it('uses the larger die when only one number can be played', () => {
    const state = fromPosition({
      turn: 'white',
      dice: [6, 5],
      white: { points: [[3, 1]], off: 14 },
      black: { points: [[13, 15]] },
    })
    expect(legalMoves(state)).toEqual([{ from: 3, to: 'off', die: 6 }])
  })

  it('uses both dice when a longer bear-off is available', () => {
    const state = fromPosition({
      turn: 'white',
      dice: [6, 2],
      white: { points: [[6, 1]], off: 14 },
      black: { points: [[13, 15]] },
    })
    expect(legalMoves(state)).toEqual([{ from: 6, to: 4, die: 2 }])
    const won = play(play(state, 6, 4, 2), 4, 'off', 6)
    expect(won.winner).toBe('white')
  })

  it('bears off only from home and only from the farthest checker when the roll is high', () => {
    const outside = fromPosition({
      turn: 'white',
      dice: [6],
      white: { points: [[8, 1]], off: 14 },
      black: { points: [[13, 15]] },
    })
    expect(legalMoves(outside).some((step) => step.to === 'off')).toBe(false)

    const farther = fromPosition({
      turn: 'white',
      dice: [5],
      white: { points: [[6, 1], [3, 1]], off: 13 },
      black: { points: [[13, 15]] },
    })
    expect(legalMoves(farther)).toEqual([{ from: 6, to: 1, die: 5 }])

    const black = fromPosition({
      turn: 'black',
      dice: [6],
      white: { points: [[1, 15]] },
      black: { points: [[22, 1], [19, 1]], off: 13 },
    })
    expect(legalMoves(black)).toEqual([{ from: 19, to: 'off', die: 6 }])
  })

  it('passes the turn when every landing point is closed', () => {
    const state = fromPosition({
      turn: 'white',
      dice: [6, 5],
      white: { bar: 1, off: 14 },
      black: { points: [[19, 2], [20, 2], [21, 2], [22, 2], [23, 2], [24, 5]] },
    })
    expect(legalMoves(state)).toEqual([])
    const passed = passTurn(state)
    expect(passed.turn).toBe('black')
    expect(passed.phase).toBe('roll')
    expect(passed.bar.white).toBe(1)
    expect(passTurn(passed)).toBe(passed)
  })

  it('scores a single, a gammon, and a backgammon', () => {
    const single = play(
      fromPosition({
        turn: 'white',
        dice: [6],
        white: { points: [[6, 1]], off: 14 },
        black: { points: [[13, 14]], off: 1 },
      }),
      6,
      'off',
      6,
    )
    expect(single.winKind).toBe('single')

    const gammon = play(
      fromPosition({
        turn: 'white',
        dice: [6],
        white: { points: [[6, 1]], off: 14 },
        black: { points: [[13, 15]] },
      }),
      6,
      'off',
      6,
    )
    expect(gammon.winKind).toBe('gammon')

    const backgammon = play(
      fromPosition({
        turn: 'white',
        dice: [6],
        white: { points: [[6, 1]], off: 14 },
        black: { bar: 1, points: [[13, 14]] },
      }),
      6,
      'off',
      6,
    )
    expect(backgammon.winKind).toBe('backgammon')
  })

  it('rolls doubles and leaves the prior state untouched', () => {
    const ready = fromPosition({
      turn: 'black',
      white: { points: [[1, 15]] },
      black: { points: [[13, 15]] },
    })
    const rolled = rollDice(ready, faces([4, 4]))
    expect(rolled.dice).toEqual([4, 4, 4, 4])
    expect(ready.phase).toBe('roll')
    expect(ready.dice).toEqual([])
    const moved = applyMove(rolled, { from: 13, to: 17, die: 4 })
    expect(moved.points[17]!.black).toBe(1)
    expect(rolled.points[13]!.black).toBe(15)
  })
})
