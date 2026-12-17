import { rollDie, type Rng } from '../../lib/random'

export type Color = 'white' | 'black'
export type WinKind = 'single' | 'gammon' | 'backgammon'

export interface Point {
  white: number
  black: number
}

export interface Step {
  from: number | 'bar'
  to: number | 'off'
  die: number
}

export interface BackgammonState {
  points: Point[]
  bar: Record<Color, number>
  off: Record<Color, number>
  turn: Color
  dice: number[]
  roll: number[] | null
  phase: 'opening' | 'roll' | 'move' | 'over'
  opening: Record<Color, number | null>
  winner: Color | null
  winKind: WinKind | null
  notice: string
}

interface SideSetup {
  points?: [number, number][]
  bar?: number
  off?: number
}

export function opponent(color: Color): Color {
  return color === 'white' ? 'black' : 'white'
}

export function colorName(color: Color): string {
  return color === 'white' ? 'White' : 'Black'
}

function emptyPoints(): Point[] {
  return Array.from({ length: 25 }, () => ({ white: 0, black: 0 }))
}

function cloneState(state: BackgammonState): BackgammonState {
  return {
    ...state,
    points: state.points.map((point) => ({ ...point })),
    bar: { ...state.bar },
    off: { ...state.off },
    dice: [...state.dice],
    roll: state.roll ? [...state.roll] : null,
    opening: { ...state.opening },
  }
}

export function createBackgammon(): BackgammonState {
  const points = emptyPoints()
  points[24]!.white = 2
  points[13]!.white = 5
  points[8]!.white = 3
  points[6]!.white = 5
  points[1]!.black = 2
  points[12]!.black = 5
  points[17]!.black = 3
  points[19]!.black = 5
  return {
    points,
    bar: { white: 0, black: 0 },
    off: { white: 0, black: 0 },
    turn: 'white',
    dice: [],
    roll: null,
    phase: 'opening',
    opening: { white: null, black: null },
    winner: null,
    winKind: null,
    notice: 'Each player rolls one die. High die moves first and plays both numbers.',
  }
}

export function fromPosition(input: {
  turn: Color
  dice?: number[]
  white: SideSetup
  black: SideSetup
}): BackgammonState {
  const state = createBackgammon()
  state.points = emptyPoints()
  state.bar = { white: 0, black: 0 }
  state.off = { white: 0, black: 0 }
  state.phase = 'roll'
  state.opening = { white: null, black: null }
  state.turn = input.turn
  state.notice = ''
  place(state, 'white', input.white)
  place(state, 'black', input.black)
  for (const color of ['white', 'black'] as const) {
    if (population(state, color) !== 15) {
      throw new Error(`${colorName(color)} must have 15 checkers, found ${population(state, color)}.`)
    }
  }
  if (input.dice && input.dice.length > 0) {
    state.dice = [...input.dice]
    state.roll = [...input.dice]
    state.phase = 'move'
  }
  return state
}

function place(state: BackgammonState, color: Color, setup: SideSetup) {
  state.bar[color] = setup.bar ?? 0
  state.off[color] = setup.off ?? 0
  for (const [point, count] of setup.points ?? []) {
    if (point < 1 || point > 24) throw new Error(`Point ${point} is off the board.`)
    if (state.points[point]!.white > 0 || state.points[point]!.black > 0) {
      throw new Error(`Point ${point} cannot hold both colors.`)
    }
    state.points[point]![color] = count
  }
}

export function population(state: BackgammonState, color: Color): number {
  let total = state.bar[color] + state.off[color]
  for (let point = 1; point <= 24; point++) total += state.points[point]![color]
  return total
}

export function pipCount(state: BackgammonState, color: Color): number {
  let pips = state.bar[color] * 25
  for (let point = 1; point <= 24; point++) {
    const count = state.points[point]![color]
    if (!count) continue
    pips += count * (color === 'white' ? point : 25 - point)
  }
  return pips
}

function allInHome(state: BackgammonState, color: Color): boolean {
  if (state.bar[color] > 0) return false
  if (color === 'white') {
    for (let point = 7; point <= 24; point++) if (state.points[point]!.white > 0) return false
  } else {
    for (let point = 1; point <= 18; point++) if (state.points[point]!.black > 0) return false
  }
  return true
}

function canBearOff(state: BackgammonState, color: Color, from: number, die: number): boolean {
  if (!allInHome(state, color)) return false
  if (color === 'white') {
    if (from < 1 || from > 6 || die < from) return false
    if (die === from) return true
    for (let point = from + 1; point <= 6; point++) {
      if (state.points[point]!.white > 0) return false
    }
    return true
  }
  if (from < 19 || from > 24) return false
  const needed = 25 - from
  if (die < needed) return false
  if (die === needed) return true
  for (let point = 19; point < from; point++) {
    if (state.points[point]!.black > 0) return false
  }
  return true
}

function blocked(state: BackgammonState, color: Color, point: number): boolean {
  return state.points[point]![opponent(color)] >= 2
}

function stepsForDie(state: BackgammonState, die: number): Step[] {
  const color = state.turn
  if (state.bar[color] > 0) {
    const to = color === 'white' ? 25 - die : die
    return blocked(state, color, to) ? [] : [{ from: 'bar', to, die }]
  }
  const steps: Step[] = []
  for (let from = 1; from <= 24; from++) {
    if (state.points[from]![color] <= 0) continue
    const to = color === 'white' ? from - die : from + die
    const lands = color === 'white' ? to >= 1 : to <= 24
    if (lands) {
      if (!blocked(state, color, to)) steps.push({ from, to, die })
    } else if (canBearOff(state, color, from, die)) {
      steps.push({ from, to: 'off', die })
    }
  }
  return steps
}

function candidateSteps(state: BackgammonState): Step[] {
  if (state.phase !== 'move' || state.dice.length === 0) return []
  const seen = new Set<number>()
  const steps: Step[] = []
  for (const die of state.dice) {
    if (seen.has(die)) continue
    seen.add(die)
    steps.push(...stepsForDie(state, die))
  }
  return steps
}

function applyUnchecked(state: BackgammonState, step: Step): BackgammonState {
  const next = cloneState(state)
  const color = next.turn
  const foe = opponent(color)
  if (step.from === 'bar') next.bar[color] -= 1
  else next.points[step.from]![color] -= 1

  const dieIndex = next.dice.indexOf(step.die)
  next.dice = next.dice.filter((_, index) => index !== dieIndex)

  if (step.to === 'off') {
    next.off[color] += 1
  } else {
    const point = next.points[step.to]!
    if (point[foe] === 1) {
      point[foe] = 0
      next.bar[foe] += 1
    }
    point[color] += 1
  }

  if (next.off[color] === 15) {
    next.phase = 'over'
    next.winner = color
    next.winKind = classify(next, color)
    next.dice = []
    const kind = next.winKind === 'single' ? '' : `, a ${next.winKind}`
    next.notice = `${colorName(color)} bears off the last checker and wins${kind}.`
  }
  return next
}

function classify(state: BackgammonState, winner: Color): WinKind {
  const loser = opponent(winner)
  if (state.off[loser] > 0) return 'single'
  if (state.bar[loser] > 0) return 'backgammon'
  const [start, end] = winner === 'white' ? [1, 6] : [19, 24]
  for (let point = start; point <= end; point++) {
    if (state.points[point]![loser] > 0) return 'backgammon'
  }
  return 'gammon'
}

function collectSequences(state: BackgammonState): Step[][] {
  const sequences: Step[][] = []
  const walk = (current: BackgammonState, path: Step[]) => {
    const steps = candidateSteps(current)
    if (steps.length === 0) {
      sequences.push(path.slice())
      return
    }
    for (const step of steps) {
      path.push(step)
      walk(applyUnchecked(current, step), path)
      path.pop()
    }
  }
  walk(state, [])
  return sequences
}

function sameStep(a: Step, b: Step): boolean {
  return a.from === b.from && a.to === b.to && a.die === b.die
}

export function legalMoves(state: BackgammonState): Step[] {
  if (state.phase !== 'move' || state.dice.length === 0 || state.winner) return []
  const sequences = collectSequences(state)
  const maxLength = sequences.reduce((max, sequence) => Math.max(max, sequence.length), 0)
  if (maxLength === 0) return []
  let best = sequences.filter((sequence) => sequence.length === maxLength)
  if (maxLength === 1) {
    const distinct = [...new Set(state.dice)]
    if (distinct.length === 2) {
      const higher = Math.max(...distinct)
      if (best.some((sequence) => sequence[0]?.die === higher)) {
        best = best.filter((sequence) => sequence[0]?.die === higher)
      }
    }
  }
  const seen = new Set<string>()
  const steps: Step[] = []
  for (const sequence of best) {
    const step = sequence[0]
    if (!step) continue
    const key = `${step.from}:${step.to}:${step.die}`
    if (seen.has(key)) continue
    seen.add(key)
    steps.push(step)
  }
  return steps
}

function finishTurn(state: BackgammonState, reason: string): BackgammonState {
  const next = cloneState(state)
  const finished = colorName(next.turn)
  next.turn = opponent(next.turn)
  next.dice = []
  next.roll = null
  next.phase = 'roll'
  next.notice = `${finished} ${reason} ${colorName(next.turn)} to roll.`
  return next
}

export function applyMove(state: BackgammonState, step: Step): BackgammonState {
  const match = legalMoves(state).find((candidate) => sameStep(candidate, step))
  if (!match) return state
  const next = applyUnchecked(state, match)
  if (next.phase === 'over') return next
  if (next.dice.length === 0) return finishTurn(next, 'finishes the roll.')
  if (legalMoves(next).length === 0) {
    next.notice = `No legal way to use ${next.dice.join(' and ')}.`
  }
  return next
}

export function passTurn(state: BackgammonState): BackgammonState {
  if (state.phase !== 'move' || legalMoves(state).length > 0) return state
  const unused = state.dice.length ? `cannot use ${state.dice.join(' and ')} and` : 'cannot move and'
  return finishTurn(state, unused)
}

export function rollOpening(state: BackgammonState, rng: Rng = Math.random): BackgammonState {
  if (state.phase !== 'opening') return state
  const next = cloneState(state)
  if (next.opening.white === null) {
    next.opening.white = rollDie(rng)
    next.notice = `White rolls ${next.opening.white}. Black to roll.`
    return next
  }
  next.opening.black = rollDie(rng)
  const white = next.opening.white
  const black = next.opening.black
  if (white === black) {
    next.opening = { white: null, black: null }
    next.notice = `Both roll ${white}. Roll again.`
    return next
  }
  next.turn = white > black ? 'white' : 'black'
  next.roll = [white, black]
  next.dice = [white, black]
  next.phase = 'move'
  next.notice = `White ${white}, Black ${black}. ${colorName(next.turn)} moves first.`
  return next
}

export function rollDice(state: BackgammonState, rng: Rng = Math.random): BackgammonState {
  if (state.phase !== 'roll') return state
  const first = rollDie(rng)
  const second = rollDie(rng)
  const next = cloneState(state)
  const dice = first === second ? [first, first, first, first] : [first, second]
  next.roll = [...dice]
  next.dice = dice
  next.phase = 'move'
  next.notice =
    first === second
      ? `${colorName(next.turn)} rolls double ${first}.`
      : `${colorName(next.turn)} rolls ${first} and ${second}.`
  if (legalMoves(next).length === 0) next.notice += ' No legal move.'
  return next
}
