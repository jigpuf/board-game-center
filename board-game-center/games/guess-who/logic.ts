export interface Character {
  id: string
  name: string
  hair: 'bald' | 'black' | 'brown' | 'blonde' | 'red' | 'gray'
  hairLength: 'bald' | 'short' | 'long'
  glasses: boolean
  hat: boolean
  beard: boolean
  mustache: boolean
  earrings: boolean
  freckles: boolean
  skin: string
}

export const CHARACTERS: readonly Character[] = [
  { id: 'avery', name: 'Avery', hair: 'brown', hairLength: 'short', glasses: false, hat: false, beard: false, mustache: false, earrings: false, freckles: true, skin: '#f0c7a0' },
  { id: 'blake', name: 'Blake', hair: 'black', hairLength: 'short', glasses: true, hat: false, beard: true, mustache: true, earrings: false, freckles: false, skin: '#c68642' },
  { id: 'casey', name: 'Casey', hair: 'blonde', hairLength: 'long', glasses: false, hat: true, beard: false, mustache: false, earrings: true, freckles: false, skin: '#f3d2b5' },
  { id: 'drew', name: 'Drew', hair: 'red', hairLength: 'short', glasses: false, hat: false, beard: true, mustache: false, earrings: false, freckles: true, skin: '#e8b896' },
  { id: 'ellis', name: 'Ellis', hair: 'gray', hairLength: 'short', glasses: true, hat: true, beard: false, mustache: true, earrings: false, freckles: false, skin: '#dfb08c' },
  { id: 'finley', name: 'Finley', hair: 'bald', hairLength: 'bald', glasses: false, hat: false, beard: false, mustache: true, earrings: true, freckles: false, skin: '#8d5524' },
  { id: 'gray', name: 'Gray', hair: 'black', hairLength: 'long', glasses: false, hat: false, beard: false, mustache: false, earrings: true, freckles: false, skin: '#f0c7a0' },
  { id: 'harper', name: 'Harper', hair: 'brown', hairLength: 'long', glasses: true, hat: false, beard: false, mustache: false, earrings: false, freckles: true, skin: '#c68642' },
  { id: 'indigo', name: 'Indigo', hair: 'blonde', hairLength: 'short', glasses: true, hat: false, beard: false, mustache: false, earrings: true, freckles: false, skin: '#f6d7b8' },
  { id: 'jules', name: 'Jules', hair: 'red', hairLength: 'long', glasses: false, hat: true, beard: false, mustache: false, earrings: true, freckles: true, skin: '#e0ac7a' },
  { id: 'kit', name: 'Kit', hair: 'gray', hairLength: 'long', glasses: false, hat: false, beard: false, mustache: false, earrings: false, freckles: false, skin: '#f3d2b5' },
  { id: 'logan', name: 'Logan', hair: 'brown', hairLength: 'short', glasses: false, hat: true, beard: true, mustache: true, earrings: false, freckles: false, skin: '#a56b3c' },
  { id: 'marlow', name: 'Marlow', hair: 'black', hairLength: 'short', glasses: false, hat: true, beard: false, mustache: false, earrings: false, freckles: false, skin: '#6b3e26' },
  { id: 'noel', name: 'Noel', hair: 'blonde', hairLength: 'long', glasses: true, hat: false, beard: false, mustache: false, earrings: false, freckles: true, skin: '#f0c7a0' },
  { id: 'oakley', name: 'Oakley', hair: 'bald', hairLength: 'bald', glasses: true, hat: false, beard: true, mustache: true, earrings: false, freckles: false, skin: '#e8b896' },
  { id: 'parker', name: 'Parker', hair: 'red', hairLength: 'short', glasses: true, hat: false, beard: false, mustache: true, earrings: false, freckles: false, skin: '#dfb08c' },
  { id: 'quinn', name: 'Quinn', hair: 'gray', hairLength: 'short', glasses: false, hat: false, beard: true, mustache: false, earrings: true, freckles: false, skin: '#c68642' },
  { id: 'reese', name: 'Reese', hair: 'brown', hairLength: 'long', glasses: false, hat: true, beard: false, mustache: false, earrings: true, freckles: false, skin: '#f6d7b8' },
  { id: 'shiloh', name: 'Shiloh', hair: 'black', hairLength: 'long', glasses: true, hat: true, beard: false, mustache: false, earrings: false, freckles: true, skin: '#8d5524' },
  { id: 'tatum', name: 'Tatum', hair: 'blonde', hairLength: 'short', glasses: false, hat: false, beard: false, mustache: true, earrings: false, freckles: true, skin: '#e8b896' },
  { id: 'umber', name: 'Umber', hair: 'bald', hairLength: 'bald', glasses: false, hat: true, beard: false, mustache: false, earrings: false, freckles: false, skin: '#a56b3c' },
  { id: 'vale', name: 'Vale', hair: 'red', hairLength: 'long', glasses: false, hat: false, beard: false, mustache: false, earrings: false, freckles: false, skin: '#f0c7a0' },
  { id: 'winter', name: 'Winter', hair: 'gray', hairLength: 'long', glasses: true, hat: false, beard: false, mustache: false, earrings: true, freckles: true, skin: '#dfb08c' },
  { id: 'yarrow', name: 'Yarrow', hair: 'black', hairLength: 'short', glasses: false, hat: false, beard: false, mustache: false, earrings: true, freckles: false, skin: '#6b3e26' },
]

export interface Question {
  id: string
  prompt: string
  ask: (character: Character) => boolean
}

export const QUESTIONS: readonly Question[] = [
  { id: 'brown', prompt: 'Is their hair brown?', ask: (c) => c.hair === 'brown' },
  { id: 'black', prompt: 'Is their hair black?', ask: (c) => c.hair === 'black' },
  { id: 'blonde', prompt: 'Is their hair blonde?', ask: (c) => c.hair === 'blonde' },
  { id: 'red', prompt: 'Is their hair red?', ask: (c) => c.hair === 'red' },
  { id: 'gray', prompt: 'Is their hair gray?', ask: (c) => c.hair === 'gray' },
  { id: 'bald', prompt: 'Are they bald?', ask: (c) => c.hair === 'bald' },
  { id: 'long', prompt: 'Do they have long hair?', ask: (c) => c.hairLength === 'long' },
  { id: 'glasses', prompt: 'Do they wear glasses?', ask: (c) => c.glasses },
  { id: 'hat', prompt: 'Are they wearing a hat?', ask: (c) => c.hat },
  { id: 'beard', prompt: 'Do they have a beard?', ask: (c) => c.beard },
  { id: 'mustache', prompt: 'Do they have a mustache?', ask: (c) => c.mustache },
  { id: 'earrings', prompt: 'Are they wearing earrings?', ask: (c) => c.earrings },
  { id: 'freckles', prompt: 'Do they have freckles?', ask: (c) => c.freckles },
]

export interface GuessPlayer {
  name: string
  secret: string | null
  down: string[]
}

export interface GuessWhoState {
  players: [GuessPlayer, GuessPlayer]
  current: number
  viewer: number
  phase: 'choose' | 'play' | 'over'
  asked: boolean
  lastAnswer: { questionId: string; answer: boolean } | null
  winner: number | null
  serial: number
  notice: string
}

export type Action = { ok: true; state: GuessWhoState } | { ok: false; reason: string }

export function createGuessWho(names: [string, string]): GuessWhoState {
  const players: [GuessPlayer, GuessPlayer] = [
    { name: names[0].trim() || 'Player 1', secret: null, down: [] },
    { name: names[1].trim() || 'Player 2', secret: null, down: [] },
  ]
  return {
    players,
    current: 0,
    viewer: 0,
    phase: 'choose',
    asked: false,
    lastAnswer: null,
    winner: null,
    serial: 1,
    notice: `${players[0].name} picks a secret face.`,
  }
}

export function characterById(id: string): Character {
  const character = CHARACTERS.find((item) => item.id === id)
  if (!character) throw new Error(`Unknown face: ${id}`)
  return character
}

export function questionById(id: string): Question {
  const question = QUESTIONS.find((item) => item.id === id)
  if (!question) throw new Error(`Unknown question: ${id}`)
  return question
}

export function answerFor(questionId: string, characterId: string): boolean {
  return questionById(questionId).ask(characterById(characterId))
}

export function pickSecret(state: GuessWhoState, characterId: string): Action {
  if (state.phase !== 'choose') return fail('The secrets are already chosen.')
  characterById(characterId)
  const next = clone(state)
  next.players[next.current]!.secret = characterId
  if (next.current === 0) {
    next.current = 1
    handoff(next, 1)
    next.notice = `${next.players[1]!.name} picks a secret face.`
    return succeed(next)
  }
  next.phase = 'play'
  next.current = 0
  next.asked = false
  handoff(next, 0)
  next.notice = `${next.players[0]!.name} asks the first question.`
  return succeed(next)
}

export function ask(state: GuessWhoState, questionId: string): Action {
  if (state.phase !== 'play' || state.asked) return fail('Ask one question on your turn.')
  const secret = state.players[state.current === 0 ? 1 : 0]!.secret
  if (!secret) return fail('Both players need a secret face.')
  const next = clone(state)
  const answer = answerFor(questionId, secret)
  next.asked = true
  next.lastAnswer = { questionId, answer }
  next.notice = `${questionById(questionId).prompt} ${answer ? 'Yes.' : 'No.'}`
  return succeed(next)
}

export function flipFace(state: GuessWhoState, characterId: string): Action {
  if (state.phase !== 'play') return fail('Flip faces during your turn.')
  characterById(characterId)
  const next = clone(state)
  const player = next.players[next.current]!
  player.down = player.down.includes(characterId) ? player.down.filter((id) => id !== characterId) : [...player.down, characterId]
  return succeed(next)
}

export function guessFace(state: GuessWhoState, characterId: string): Action {
  if (state.phase !== 'play') return fail('Guess on your turn.')
  characterById(characterId)
  const next = clone(state)
  const opponent = next.current === 0 ? 1 : 0
  next.phase = 'over'
  if (next.players[opponent]!.secret === characterId) {
    next.winner = next.current
    next.notice = `${next.players[next.current]!.name} names ${characterById(characterId).name} and wins.`
  } else {
    next.winner = opponent
    next.notice = `${characterById(characterId).name} is wrong. ${next.players[opponent]!.name} wins.`
  }
  return succeed(next)
}

export function endTurn(state: GuessWhoState): Action {
  if (state.phase !== 'play' || !state.asked) return fail('Ask a question before ending the turn.')
  const next = clone(state)
  next.current = next.current === 0 ? 1 : 0
  next.asked = false
  next.lastAnswer = null
  handoff(next, next.current)
  next.notice = `${next.players[next.current]!.name} asks a question.`
  return succeed(next)
}

function handoff(state: GuessWhoState, viewer: number) {
  if (state.viewer === viewer) return
  state.viewer = viewer
  state.serial += 1
}

function fail(reason: string): Action {
  return { ok: false, reason }
}

function succeed(state: GuessWhoState): Action {
  return { ok: true, state }
}

function clone(state: GuessWhoState): GuessWhoState {
  return structuredClone(state)
}
