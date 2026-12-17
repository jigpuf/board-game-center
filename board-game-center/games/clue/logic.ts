import { rollDie, shuffle, type Rng } from '../../lib/random'

export const SUSPECTS = ['scarlet', 'mustard', 'white', 'green', 'peacock', 'plum'] as const
export const WEAPONS = ['knife', 'candlestick', 'revolver', 'rope', 'pipe', 'wrench'] as const
export const ROOMS = ['study', 'hall', 'lounge', 'library', 'billiard', 'dining', 'conservatory', 'ballroom', 'kitchen'] as const

export type Suspect = (typeof SUSPECTS)[number]
export type Weapon = (typeof WEAPONS)[number]
export type Room = (typeof ROOMS)[number]
export type Card = `suspect:${Suspect}` | `weapon:${Weapon}` | `room:${Room}`
export type Note = 'unknown' | 'out' | 'have' | 'seen'

export type Location = { kind: 'hall'; x: number; y: number } | { kind: 'room'; room: Room }
export type Phase = 'move' | 'suggest' | 'disprove' | 'shown' | 'finish' | 'over'

export const BOARD_W = 23
export const BOARD_H = 23

const BLOCKS: { room: Room; x: number; y: number; w: number; h: number }[] = [
  { room: 'study', x: 1, y: 1, w: 7, h: 7 },
  { room: 'hall', x: 9, y: 1, w: 6, h: 7 },
  { room: 'lounge', x: 16, y: 1, w: 6, h: 7 },
  { room: 'library', x: 1, y: 9, w: 7, h: 6 },
  { room: 'billiard', x: 9, y: 9, w: 6, h: 6 },
  { room: 'dining', x: 16, y: 9, w: 6, h: 6 },
  { room: 'conservatory', x: 1, y: 16, w: 7, h: 6 },
  { room: 'ballroom', x: 9, y: 16, w: 6, h: 6 },
  { room: 'kitchen', x: 16, y: 16, w: 6, h: 6 },
]

export const DOORS: { room: Room; x: number; y: number }[] = [
  { room: 'study', x: 8, y: 3 },
  { room: 'study', x: 3, y: 8 },
  { room: 'hall', x: 8, y: 4 },
  { room: 'hall', x: 12, y: 8 },
  { room: 'hall', x: 15, y: 3 },
  { room: 'lounge', x: 15, y: 5 },
  { room: 'lounge', x: 19, y: 8 },
  { room: 'library', x: 5, y: 8 },
  { room: 'library', x: 8, y: 11 },
  { room: 'library', x: 3, y: 15 },
  { room: 'billiard', x: 11, y: 8 },
  { room: 'billiard', x: 8, y: 12 },
  { room: 'billiard', x: 15, y: 11 },
  { room: 'billiard', x: 12, y: 15 },
  { room: 'dining', x: 18, y: 8 },
  { room: 'dining', x: 15, y: 12 },
  { room: 'dining', x: 19, y: 15 },
  { room: 'conservatory', x: 4, y: 15 },
  { room: 'conservatory', x: 8, y: 18 },
  { room: 'ballroom', x: 10, y: 15 },
  { room: 'ballroom', x: 8, y: 19 },
  { room: 'ballroom', x: 15, y: 18 },
  { room: 'ballroom', x: 12, y: 22 },
  { room: 'kitchen', x: 18, y: 15 },
  { room: 'kitchen', x: 15, y: 19 },
  { room: 'kitchen', x: 20, y: 22 },
]

export const PASSAGES: Partial<Record<Room, Room>> = {
  study: 'kitchen',
  kitchen: 'study',
  lounge: 'conservatory',
  conservatory: 'lounge',
}

export const STARTS: Record<Suspect, { x: number; y: number }> = {
  scarlet: { x: 12, y: 8 },
  mustard: { x: 22, y: 6 },
  white: { x: 22, y: 14 },
  green: { x: 12, y: 22 },
  peacock: { x: 0, y: 19 },
  plum: { x: 0, y: 6 },
}

const GRID: (Room | '.' | '#')[][] = buildGrid()

export function cellAt(x: number, y: number): Room | '.' | '#' {
  return GRID[y]?.[x] ?? '#'
}

export function roomCells(room: Room): { x: number; y: number }[] {
  const cells: { x: number; y: number }[] = []
  for (let y = 0; y < BOARD_H; y += 1) {
    for (let x = 0; x < BOARD_W; x += 1) if (GRID[y]![x] === room) cells.push({ x, y })
  }
  return cells
}

export interface Player {
  name: string
  suspect: Suspect
  hand: Card[]
  notes: Record<Card, Note>
  eliminated: boolean
  droppedIn: boolean
}

export interface ClueState {
  players: Player[]
  tokens: Record<Suspect, Location>
  weapons: Record<Weapon, Room | null>
  envelope: { suspect: Suspect; weapon: Weapon; room: Room }
  current: number
  viewer: number
  phase: Phase
  dice: [number, number] | null
  steps: number
  rolled: boolean
  suggestion: { suspect: Suspect; weapon: Weapon; room: Room } | null
  disprover: number | null
  shown: { by: number; card: Card } | null
  winner: number | null
  escaped: boolean
  serial: number
  notice: string
  log: string[]
}

export type Action = { ok: true; state: ClueState } | { ok: false; reason: string }

const CAST: { suspect: Suspect; name: string }[] = [
  { suspect: 'scarlet', name: 'Miss Scarlet' },
  { suspect: 'mustard', name: 'Colonel Mustard' },
  { suspect: 'white', name: 'Mrs. White' },
  { suspect: 'green', name: 'Mr. Green' },
  { suspect: 'peacock', name: 'Mrs. Peacock' },
  { suspect: 'plum', name: 'Professor Plum' },
]

export function suspectLabel(suspect: Suspect): string {
  return CAST.find((item) => item.suspect === suspect)!.name
}

export function weaponLabel(weapon: Weapon): string {
  if (weapon === 'pipe') return 'Lead Pipe'
  return weapon[0]!.toUpperCase() + weapon.slice(1)
}

export function roomLabel(room: Room): string {
  if (room === 'billiard') return 'Billiard Room'
  if (room === 'dining') return 'Dining Room'
  return room[0]!.toUpperCase() + room.slice(1)
}

export function cardLabel(card: Card): string {
  const [kind, id] = card.split(':') as [string, string]
  if (kind === 'suspect') return suspectLabel(id as Suspect)
  if (kind === 'weapon') return weaponLabel(id as Weapon)
  return roomLabel(id as Room)
}

export function createClue(names: string[], rng: Rng = Math.random): ClueState {
  if (names.length < 3 || names.length > 6) throw new Error('Clue seats 3 to 6 players.')
  const suspect = shuffle([...SUSPECTS], rng)[0]!
  const weapon = shuffle([...WEAPONS], rng)[0]!
  const room = shuffle([...ROOMS], rng)[0]!
  const deck = shuffle(
    [
      ...SUSPECTS.filter((item) => item !== suspect).map((item) => `suspect:${item}` as Card),
      ...WEAPONS.filter((item) => item !== weapon).map((item) => `weapon:${item}` as Card),
      ...ROOMS.filter((item) => item !== room).map((item) => `room:${item}` as Card),
    ],
    rng,
  )
  const players: Player[] = names.map((name, index) => ({
    name: name.trim() || CAST[index]!.name,
    suspect: CAST[index]!.suspect,
    hand: [],
    notes: blankNotes(),
    eliminated: false,
    droppedIn: false,
  }))
  deck.forEach((card, index) => {
    const player = players[index % players.length]!
    player.hand.push(card)
    player.notes[card] = 'have'
  })
  const weaponRooms = shuffle([...ROOMS], rng)
  const weapons = Object.fromEntries(WEAPONS.map((item, index) => [item, weaponRooms[index]!])) as Record<Weapon, Room>
  const tokens = Object.fromEntries(SUSPECTS.map((item) => [item, { kind: 'hall', ...STARTS[item] }])) as Record<Suspect, Location>
  return {
    players,
    tokens,
    weapons,
    envelope: { suspect, weapon, room },
    current: 0,
    viewer: 0,
    phase: 'move',
    dice: null,
    steps: 0,
    rolled: false,
    suggestion: null,
    disprover: null,
    shown: null,
    winner: null,
    escaped: false,
    serial: 1,
    notice: `${players[0]!.name} starts outside the Hall.`,
    log: ['The envelope is sealed.'],
  }
}

export function statusText(state: ClueState): string {
  if (state.phase === 'over') {
    if (state.escaped) return 'The culprit escapes'
    return state.winner === null ? 'Case closed' : `${state.players[state.winner]!.name} solves it`
  }
  return `${state.players[state.viewer]!.name}'s turn`
}

export function rollDice(state: ClueState, rng: Rng = Math.random): Action {
  if (state.phase !== 'move' || state.rolled) return fail('Roll at the start of the move.')
  if (state.players[state.current]!.eliminated) return fail('That detective is out of the case.')
  const next = clone(state)
  const first = rollDie(rng)
  const second = rollDie(rng)
  next.dice = [first, second]
  next.steps = first + second
  next.rolled = true
  push(next, `${next.players[next.current]!.name} rolls ${next.steps}.`)
  return succeed(next)
}

export function passageFrom(state: ClueState): Room | null {
  if (state.phase !== 'move' || state.rolled) return null
  const location = state.tokens[state.players[state.current]!.suspect]
  if (location.kind !== 'room') return null
  return PASSAGES[location.room] ?? null
}

export function reachable(state: ClueState, steps = state.steps): Location[] {
  const self = state.players[state.current]!.suspect
  const start = state.tokens[self]
  const leftBehind = start.kind === 'room' ? start.room : null
  const found: Location[] = [start]
  const seen = new Set<string>([locKey(start)])
  const queue: { loc: Location; left: number }[] = [{ loc: start, left: steps }]
  while (queue.length > 0) {
    const item = queue.shift()!
    if (item.left <= 0) continue
    for (const next of exits(state, item.loc, self, leftBehind)) {
      const key = locKey(next)
      if (seen.has(key)) continue
      seen.add(key)
      found.push(next)
      if (next.kind === 'hall') queue.push({ loc: next, left: item.left - 1 })
    }
  }
  return found
}

export function moveTo(state: ClueState, location: Location): Action {
  if (state.phase !== 'move' || !state.rolled) return fail('Roll before you walk.')
  if (!reachable(state).some((item) => sameLoc(item, location))) return fail('That square is out of reach.')
  const next = clone(state)
  arrive(next, next.players[next.current]!.suspect, location, true)
  return succeed(next)
}

export function takePassage(state: ClueState): Action {
  if (state.phase !== 'move' || state.rolled) return fail('A secret passage replaces the dice roll.')
  const suspect = state.players[state.current]!.suspect
  const location = state.tokens[suspect]
  if (location.kind !== 'room' || !PASSAGES[location.room]) return fail('This room has no secret passage.')
  const next = clone(state)
  next.rolled = true
  next.dice = null
  arrive(next, suspect, { kind: 'room', room: PASSAGES[location.room]! }, true)
  push(next, `${next.players[next.current]!.name} takes the secret passage.`)
  return succeed(next)
}

export function suggest(state: ClueState, suspect: Suspect, weapon: Weapon, room: Room): Action {
  const actor = state.players[state.current]!
  const location = state.tokens[actor.suspect]
  const free = state.phase === 'move' && !state.rolled && actor.droppedIn && location.kind === 'room'
  if (state.phase !== 'suggest' && !free) return fail('Make a suggestion when you enter a room.')
  if (location.kind !== 'room' || location.room !== room) return fail('Suggest the room you are standing in.')
  const next = clone(state)
  next.suggestion = { suspect, weapon, room }
  next.weapons[weapon] = room
  arrive(next, suspect, { kind: 'room', room }, false)
  const moved = next.players.find((player) => player.suspect === suspect && player !== actor)
  if (moved) moved.droppedIn = true
  next.players[next.current]!.droppedIn = false
  const disprover = findDisprover(next, next.current, suspect, weapon, room)
  push(next, `${actor.name} suggests ${suspectLabel(suspect)} with the ${weaponLabel(weapon)} in the ${roomLabel(room)}.`)
  if (disprover === null) {
    next.phase = 'finish'
    next.disprover = null
    push(next, 'Nobody can disprove it.')
    return succeed(next)
  }
  next.phase = 'disprove'
  next.disprover = disprover
  handoff(next, disprover)
  return succeed(next)
}

export function showCard(state: ClueState, card: Card): Action {
  if (state.phase !== 'disprove' || state.disprover === null || !state.suggestion) return fail('Wait for a suggestion to disprove.')
  if (state.viewer !== state.disprover) return fail('Only the disprover shows a card.')
  const player = state.players[state.disprover]!
  if (!player.hand.includes(card)) return fail('Show one of your own cards.')
  const { suspect, weapon, room } = state.suggestion
  const matching = new Set<Card>([`suspect:${suspect}`, `weapon:${weapon}`, `room:${room}`])
  if (!matching.has(card)) return fail('Show a card that matches the suggestion.')
  const next = clone(state)
  next.shown = { by: next.disprover!, card }
  next.players[next.current]!.notes[card] = next.players[next.current]!.notes[card] === 'have' ? 'have' : 'seen'
  next.phase = 'shown'
  handoff(next, next.current)
  push(next, `${next.players[next.disprover!]!.name} shows a card privately.`)
  return succeed(next)
}

export function acknowledgeShown(state: ClueState): Action {
  if (state.phase !== 'shown') return fail('There is no card to acknowledge.')
  const next = clone(state)
  next.phase = 'finish'
  next.disprover = null
  return succeed(next)
}

export function accuse(state: ClueState, suspect: Suspect, weapon: Weapon, room: Room): Action {
  if (state.phase !== 'move' && state.phase !== 'suggest' && state.phase !== 'finish') return fail('Accuse on your own turn.')
  if (state.players[state.current]!.eliminated) return fail('That detective is out of the case.')
  const next = clone(state)
  const actor = next.players[next.current]!
  const correct = next.envelope.suspect === suspect && next.envelope.weapon === weapon && next.envelope.room === room
  push(next, `${actor.name} accuses ${suspectLabel(suspect)} with the ${weaponLabel(weapon)} in the ${roomLabel(room)}.`)
  if (correct) {
    next.phase = 'over'
    next.winner = next.current
    next.notice = `${actor.name} solves the case.`
    return succeed(next)
  }
  actor.eliminated = true
  push(next, `${actor.name} is wrong and leaves the investigation.`)
  if (next.players.every((player) => player.eliminated)) {
    next.phase = 'over'
    next.escaped = true
    next.winner = null
    next.notice = 'Every accusation failed. The culprit escapes.'
    return succeed(next)
  }
  return succeed(advance(next))
}

export function markNote(state: ClueState, card: Card, note: Note): Action {
  const current = state.players[state.viewer]!.notes[card]
  if (current === 'have' || current === 'seen') return fail('That card is already recorded.')
  if (note !== 'unknown' && note !== 'out') return fail('Mark a card as out or clear it.')
  const next = clone(state)
  next.players[next.viewer]!.notes[card] = note
  return succeed(next)
}

export function endTurn(state: ClueState): Action {
  if (state.phase !== 'finish' && state.phase !== 'suggest') return fail('Finish the move before ending the turn.')
  return succeed(advance(clone(state)))
}

export function matchingCards(state: ClueState, player: number): Card[] {
  if (!state.suggestion) return []
  const { suspect, weapon, room } = state.suggestion
  const wanted = new Set<Card>([`suspect:${suspect}`, `weapon:${weapon}`, `room:${room}`])
  return state.players[player]!.hand.filter((card) => wanted.has(card))
}

function arrive(state: ClueState, suspect: Suspect, location: Location, byOwnMove: boolean) {
  const previous = state.tokens[suspect]
  const entered = location.kind === 'room' && !sameLoc(previous, location)
  state.tokens[suspect] = location
  const playerIndex = state.players.findIndex((player) => player.suspect === suspect)
  if (playerIndex >= 0 && byOwnMove) state.players[playerIndex]!.droppedIn = false
  if (byOwnMove && suspect === state.players[state.current]!.suspect) {
    state.phase = entered ? 'suggest' : 'finish'
    if (entered && location.kind === 'room') push(state, `${state.players[state.current]!.name} enters the ${roomLabel(location.room)}.`)
  }
}

function exits(state: ClueState, location: Location, self: Suspect, forbid: Room | null): Location[] {
  if (location.kind === 'room') {
    return DOORS.filter((door) => door.room === location.room && openHall(state, door.x, door.y, self)).map((door) => ({
      kind: 'hall' as const,
      x: door.x,
      y: door.y,
    }))
  }
  const neighbors: Location[] = []
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const x = location.x + dx
    const y = location.y + dy
    if (cellAt(x, y) === '.' && openHall(state, x, y, self)) neighbors.push({ kind: 'hall', x, y })
  }
  for (const door of DOORS) {
    if (door.x === location.x && door.y === location.y && door.room !== forbid) neighbors.push({ kind: 'room', room: door.room })
  }
  return neighbors
}

function openHall(state: ClueState, x: number, y: number, self: Suspect): boolean {
  return !SUSPECTS.some((suspect) => {
    if (suspect === self) return false
    const location = state.tokens[suspect]
    return location.kind === 'hall' && location.x === x && location.y === y
  })
}

function findDisprover(state: ClueState, suggester: number, suspect: Suspect, weapon: Weapon, room: Room): number | null {
  const wanted = new Set<Card>([`suspect:${suspect}`, `weapon:${weapon}`, `room:${room}`])
  for (let step = 1; step < state.players.length; step += 1) {
    const index = (suggester + step) % state.players.length
    if (state.players[index]!.hand.some((card) => wanted.has(card))) return index
  }
  return null
}

function advance(state: ClueState): ClueState {
  const count = state.players.length
  for (let step = 1; step <= count; step += 1) {
    const index = (state.current + step) % count
    if (!state.players[index]!.eliminated) {
      state.current = index
      state.phase = 'move'
      state.dice = null
      state.steps = 0
      state.rolled = false
      state.suggestion = null
      state.disprover = null
      state.shown = null
      handoff(state, index)
      push(state, `${state.players[index]!.name} to move.`)
      return state
    }
  }
  state.phase = 'over'
  state.escaped = true
  return state
}

function blankNotes(): Record<Card, Note> {
  const notes = {} as Record<Card, Note>
  for (const suspect of SUSPECTS) notes[`suspect:${suspect}`] = 'unknown'
  for (const weapon of WEAPONS) notes[`weapon:${weapon}`] = 'unknown'
  for (const room of ROOMS) notes[`room:${room}`] = 'unknown'
  return notes
}

function sameLoc(a: Location, b: Location): boolean {
  return locKey(a) === locKey(b)
}

function locKey(location: Location): string {
  return location.kind === 'room' ? `room:${location.room}` : `hall:${location.x},${location.y}`
}

function handoff(state: ClueState, viewer: number) {
  if (state.viewer === viewer) return
  state.viewer = viewer
  state.serial += 1
}

function push(state: ClueState, message: string) {
  state.log = [...state.log, message].slice(-40)
  state.notice = message
}

function fail(reason: string): Action {
  return { ok: false, reason }
}

function succeed(state: ClueState): Action {
  return { ok: true, state }
}

function clone(state: ClueState): ClueState {
  return structuredClone(state)
}

function buildGrid(): (Room | '.' | '#')[][] {
  const grid = Array.from({ length: BOARD_H }, () => Array.from({ length: BOARD_W }, () => '#' as Room | '.' | '#'))
  for (let i = 0; i < BOARD_W; i += 1) {
    for (const y of [0, 8, 15, 22]) grid[y]![i] = '.'
  }
  for (let i = 0; i < BOARD_H; i += 1) {
    for (const x of [0, 8, 15, 22]) grid[i]![x] = '.'
  }
  for (const block of BLOCKS) {
    for (let y = block.y; y < block.y + block.h; y += 1) {
      for (let x = block.x; x < block.x + block.w; x += 1) grid[y]![x] = block.room
    }
  }
  return grid
}
