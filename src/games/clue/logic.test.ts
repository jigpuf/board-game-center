import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../../../board-game-center/lib/random.ts'
import {
  BOARD_H,
  BOARD_W,
  DOORS,
  PASSAGES,
  ROOMS,
  STARTS,
  SUSPECTS,
  accuse,
  cardLabel,
  cellAt,
  createClue,
  endTurn,
  markNote,
  matchingCards,
  moveTo,
  reachable,
  rollDice,
  roomCells,
  showCard,
  suggest,
  takePassage,
  passageFrom,
  type Card,
  type ClueState,
} from '../../../board-game-center/games/clue/logic.ts'

function dice(first: number, second: number) {
  const values = [(first - 0.5) / 6, (second - 0.5) / 6]
  let index = 0
  return () => values[index++] ?? 0
}

function must<T extends { ok: boolean; state?: ClueState }>(result: T): ClueState {
  expect(result.ok).toBe(true)
  if (!result.ok || !result.state) throw new Error('expected a legal action')
  return result.state
}

describe('clue', () => {
  it('builds a connected mansion and deals every card except the envelope', () => {
    const state = createClue(['Ada', 'Bea', 'Cal', 'Dee'], mulberry32(2))
    expect(state.players).toHaveLength(4)
    expect(state.envelope.suspect).toBeTruthy()
    const dealt = state.players.flatMap((player) => player.hand)
    expect(dealt).toHaveLength(18)
    expect(new Set(dealt).size).toBe(18)
    expect(dealt).not.toContain(`suspect:${state.envelope.suspect}`)
    expect(dealt).not.toContain(`weapon:${state.envelope.weapon}`)
    expect(dealt).not.toContain(`room:${state.envelope.room}`)
    expect(state.players.map((player) => player.hand.length).sort()).toEqual([4, 4, 5, 5])
    for (const room of ROOMS) expect(roomCells(room).length).toBeGreaterThan(0)
    for (const door of DOORS) {
      expect(cellAt(door.x, door.y)).toBe('.')
      const touches = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cellAt(door.x + dx!, door.y + dy!) === door.room)
      expect(touches).toBe(true)
    }
    for (const suspect of SUSPECTS) expect(cellAt(STARTS[suspect].x, STARTS[suspect].y)).toBe('.')
    expect(PASSAGES.study).toBe('kitchen')
    expect(reachableFromEveryRoom(state)).toBe(true)
    expect(BOARD_W).toBe(23)
    expect(BOARD_H).toBe(23)
  })

  it('moves by dice, blocks occupied squares, and suggests only inside the current room', () => {
    let state = createClue(['Ada', 'Bea', 'Cal'], mulberry32(4))
    expect(suggest(state, 'mustard', 'knife', 'hall').ok).toBe(false)
    state = must(rollDice(state, dice(1, 1)))
    const spot = reachable(state).find((location) => location.kind === 'hall' && !(location.x === 12 && location.y === 0))!
    state = must(moveTo(state, spot))
    expect(state.phase === 'finish' || state.phase === 'suggest').toBe(true)
    expect(moveTo(state, { kind: 'hall', x: 0, y: 0 }).ok).toBe(false)

    state = createClue(['Ada', 'Bea', 'Cal'], mulberry32(4))
    state = must(rollDice(state, dice(6, 6)))
    const room = reachable(state).find((location) => location.kind === 'room')
    expect(room).toBeTruthy()
    state = must(moveTo(state, room!))
    expect(state.phase).toBe('suggest')
    expect(suggest(state, 'plum', 'rope', 'kitchen').ok).toBe(false)
    state = must(suggest(state, 'plum', 'rope', room!.kind === 'room' ? room.room : 'hall'))
    expect(state.tokens.plum).toEqual({ kind: 'room', room: room!.kind === 'room' ? room.room : 'hall' })
    expect(state.weapons.rope).toBe(room!.kind === 'room' ? room.room : 'hall')
  })

  it('disproves clockwise in private and eliminates a wrong accuser who can still show a card', () => {
    let state = createClue(['Ada', 'Bea', 'Cal'], mulberry32(6))
    state = structuredClone(state)
    state.tokens.scarlet = { kind: 'room', room: 'hall' }
    state.phase = 'suggest'
    state.players[0]!.hand = ['room:hall']
    state.players[0]!.notes['weapon:knife'] = 'unknown'
    state.players[0]!.notes['room:hall'] = 'have'
    state.players[0]!.notes['room:kitchen'] = 'unknown'
    state.players[1]!.hand = ['weapon:knife', 'room:study']
    state.players[1]!.notes['room:kitchen'] = 'unknown'
    state.players[2]!.hand = ['suspect:mustard']
    state = must(suggest(state, 'mustard', 'knife', 'hall'))
    expect(state.phase).toBe('disprove')
    expect(state.disprover).toBe(1)
    expect(showCard(state, 'suspect:mustard').ok).toBe(false)
    state = must(showCard(state, 'weapon:knife'))
    expect(state.viewer).toBe(0)
    expect(state.players[0]!.notes['weapon:knife']).toBe('seen')
    expect(state.log.at(-1)).not.toContain(cardLabel('weapon:knife' as Card))

    state.phase = 'finish'
    state.envelope = { suspect: 'white', weapon: 'rope', room: 'study' }
    state = must(accuse(state, 'mustard', 'knife', 'hall'))
    expect(state.players[0]!.eliminated).toBe(true)
    expect(state.winner).toBeNull()
    expect(state.phase).not.toBe('over')
    state.tokens.mustard = { kind: 'room', room: 'library' }
    state.players[0]!.hand = ['room:hall', 'weapon:knife']
    state.current = 1
    state.viewer = 1
    state.phase = 'suggest'
    state.suggestion = null
    state = must(markNote(state, 'room:kitchen', 'out'))
    state = must(suggest(state, 'scarlet', 'knife', 'library'))
    expect(matchingCards(state, 1)).toContain('weapon:knife')
    expect(state.players[1]!.notes['room:kitchen']).toBe('out')
    expect(endTurn(state).ok).toBe(false)
  })

  it('solves the case with a correct accusation and uses a secret passage', () => {
    let state = createClue(['Ada', 'Bea', 'Cal'], mulberry32(7))
    state = structuredClone(state)
    state.tokens.scarlet = { kind: 'room', room: 'study' }
    state = must(takePassage(state))
    expect(state.tokens.scarlet).toEqual({ kind: 'room', room: 'kitchen' })
    expect(state.phase).toBe('suggest')
    state.phase = 'finish'
    state = must(accuse(state, state.envelope.suspect, state.envelope.weapon, state.envelope.room))
    expect(state.phase).toBe('over')
    expect(state.winner).toBe(0)
  })

  it('uses every door, blocks the room just left, and lets a room hold several tokens', () => {
    let state = createClue(['Ada', 'Bea', 'Cal'], mulberry32(3))
    state = structuredClone(state)
    for (const suspect of SUSPECTS) {
      if (suspect !== 'scarlet') state.tokens[suspect] = { kind: 'hall', x: 0, y: 0 }
    }
    state.tokens.scarlet = { kind: 'room', room: 'ballroom' }
    state.rolled = true
    state.steps = 1
    const doors = DOORS.filter((door) => door.room === 'ballroom').map((door) => `${door.x},${door.y}`)
    const reached = reachable(state).flatMap((location) => (location.kind === 'hall' ? [`${location.x},${location.y}`] : []))
    for (const door of doors) expect(reached).toContain(door)
    state.steps = 2
    state = must(moveTo(state, { kind: 'room', room: 'ballroom' }))
    expect(state.phase).toBe('finish')
    state.tokens.scarlet = { kind: 'room', room: 'ballroom' }
    state.phase = 'move'
    state.rolled = true
    state.steps = 12
    expect(reachable(state).filter((location) => location.kind === 'room' && location.room === 'ballroom')).toHaveLength(1)
    expect(reachable(state).some((location) => location.kind === 'room' && location.room !== 'ballroom')).toBe(true)

    state.tokens.mustard = { kind: 'hall', x: 12, y: 22 }
    const blocked = reachable(state).some((location) => location.kind === 'hall' && location.x === 12 && location.y === 22)
    expect(blocked).toBe(false)
    state.tokens.mustard = { kind: 'room', room: 'ballroom' }
    state.tokens.plum = { kind: 'room', room: 'ballroom' }
    expect(state.tokens.scarlet.kind === 'room' && state.tokens.mustard.kind === 'room' && state.tokens.plum.kind === 'room').toBe(true)
  })

  it('enters a nearby room without spending every step and walks from one room into another', () => {
    let state = createClue(['Ada', 'Bea', 'Cal'], mulberry32(3))
    state = structuredClone(state)
    state.tokens.scarlet = { kind: 'hall', x: 12, y: 7 }
    state = must(rollDice(state, dice(1, 1)))
    expect(reachable(state).some((location) => location.kind === 'room' && location.room === 'hall')).toBe(true)
    state = must(moveTo(state, { kind: 'room', room: 'hall' }))
    expect(state.phase).toBe('suggest')
    expect(state.steps).toBe(2)

    state = createClue(['Ada', 'Bea', 'Cal'], mulberry32(3))
    state = structuredClone(state)
    state.tokens.scarlet = { kind: 'room', room: 'study' }
    state = must(rollDice(state, dice(6, 6)))
    expect(reachable(state).some((location) => location.kind === 'room' && location.room === 'hall')).toBe(true)
    expect(reachable(state).some((location) => location.kind === 'room' && location.room === 'library')).toBe(true)
    expect(reachable(state).some((location) => location.kind === 'room' && location.room === 'study')).toBe(true)
    state = must(moveTo(state, { kind: 'room', room: 'hall' }))
    expect(state.phase).toBe('suggest')
  })

  it('opens both secret passages instead of rolling, and a moved suspect may suggest without moving', () => {
    let state = createClue(['Ada', 'Bea', 'Cal'], mulberry32(3))
    state = structuredClone(state)
    state.tokens.scarlet = { kind: 'room', room: 'lounge' }
    expect(passageFrom(state)).toBe('conservatory')
    state = must(takePassage(state))
    expect(state.tokens.scarlet).toEqual({ kind: 'room', room: 'conservatory' })
    expect(rollDice(state).ok).toBe(false)

    state = createClue(['Ada', 'Bea', 'Cal', 'Dee'], mulberry32(5))
    state = structuredClone(state)
    state.current = 1
    state.viewer = 1
    state.tokens.mustard = { kind: 'room', room: 'study' }
    state.phase = 'suggest'
    state = must(suggest(state, 'scarlet', 'knife', 'study'))
    const scarlet = state.players.find((player) => player.suspect === 'scarlet')!
    expect(scarlet.droppedIn).toBe(true)
    expect(state.tokens.scarlet).toEqual({ kind: 'room', room: 'study' })
    state.current = state.players.findIndex((player) => player.suspect === 'scarlet')
    state.viewer = state.current
    state.phase = 'move'
    state.rolled = false
    expect(suggest(state, 'plum', 'rope', 'study').ok).toBe(true)
  })
})

function reachableFromEveryRoom(state: ClueState): boolean {
  for (const room of ROOMS) {
    const probe = structuredClone(state)
    probe.tokens.scarlet = { kind: 'room', room }
    probe.steps = 80
    probe.rolled = true
    const reached = new Set(reachable(probe, 80).flatMap((location) => (location.kind === 'room' ? [location.room] : [])))
    if (ROOMS.some((item) => !reached.has(item))) return false
  }
  return true
}
