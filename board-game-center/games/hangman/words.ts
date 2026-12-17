export const HANGMAN_CATEGORIES = {
  Animals: ['otter', 'falcon', 'badger', 'turtle', 'whale', 'camel', 'rabbit', 'penguin', 'lizard', 'salmon', 'donkey', 'panther'],
  Places: ['harbor', 'meadow', 'canyon', 'island', 'market', 'castle', 'desert', 'valley', 'bridge', 'lagoon', 'village', 'forest'],
  Food: ['noodle', 'pretzel', 'muffin', 'pickle', 'waffle', 'butter', 'cinnamon', 'biscuit', 'yogurt', 'pepper', 'orange', 'almond'],
  Science: ['orbit', 'magnet', 'fossil', 'quartz', 'nebula', 'proton', 'gravity', 'crystal', 'planet', 'voltage', 'atom', 'comet'],
  Everyday: ['ladder', 'pocket', 'candle', 'mirror', 'button', 'basket', 'pencil', 'window', 'pillow', 'kettle', 'hammer', 'ticket'],
} as const

export type HangmanCategory = keyof typeof HANGMAN_CATEGORIES

export const CATEGORY_NAMES = Object.keys(HANGMAN_CATEGORIES) as HangmanCategory[]

export function randomWord(category: HangmanCategory | 'Random', rng = Math.random): { word: string; category: HangmanCategory } {
  const name = category === 'Random' ? CATEGORY_NAMES[Math.floor(rng() * CATEGORY_NAMES.length)]! : category
  const list = HANGMAN_CATEGORIES[name]
  return { word: list[Math.floor(rng() * list.length)]!, category: name }
}
