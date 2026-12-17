export type GlyphMark = {
  fill?: string
  strokes?: { d: string; width: number }[]
}

export const GLYPHS: Record<string, GlyphMark> = {
  home: { fill: 'M16 5 L27 15 H23 V27 H19 V19 H13 V27 H9 V15 H5 Z M14 19 H18 V27 H14 Z' },
  crown: { fill: 'M6 22 L9 10 L16 16 L23 8 L26 22 Z M6 24 H26 V27 H6 Z' },
  ring: { fill: 'M16 6 A8 8 0 1 0 16 22 A8 8 0 1 0 16 6 M16 10 A4 4 0 1 1 16 18 A4 4 0 1 1 16 10' },
  skull: { fill: 'M16 5 A9 9 0 0 0 8 16 V22 H12 V26 H15 V22 H17 V26 H20 V22 H24 V16 A9 9 0 0 0 16 5 M12 14 H14 V17 H12 Z M18 14 H20 V17 H18 Z' },
  key: { fill: 'M21 5 A5 5 0 1 0 21 15 A5 5 0 1 0 21 5 M21 8 A2 2 0 1 1 21 12 A2 2 0 1 1 21 8 M7 11 H16 V14 H7 Z M7 14 H10 V19 H7 Z M12 14 H15 V17 H12 Z' },
  book: { fill: 'M6 7 H16 V26 H6 Z M16 7 H26 V26 H16 Z' },
  gem: { fill: 'M16 4 L26 13 L16 28 L6 13 Z' },
  sword: { fill: 'M15 3 H17 L18 16 H22 V19 H18 L17 28 H15 L14 19 H10 V16 H14 Z' },
  shield: { fill: 'M16 4 L26 8 V16 C26 23 16 28 16 28 C16 28 6 23 6 16 V8 Z' },
  map: { fill: 'M5 7 L12 10 L20 7 L27 10 V25 L20 22 L12 25 L5 22 Z' },
  coin: { fill: 'M16 5 A11 11 0 1 0 16 27 A11 11 0 1 0 16 5 M16 9 A7 7 0 1 1 16 23 A7 7 0 1 1 16 9' },
  lamp: { fill: 'M10 14 H22 L24 22 H8 Z M14 6 H18 V10 H14 Z M11 23 H21 V26 H11 Z' },
  potion: { fill: 'M13 4 H19 V8 L24 22 A8 8 0 0 1 8 22 L13 8 Z' },
  helm: { fill: 'M8 16 A8 8 0 0 1 24 16 V22 H20 V26 H12 V22 H8 Z' },
  chalice: { fill: 'M8 6 H24 L21 16 A6 6 0 0 1 11 16 Z M14 16 H18 V25 H14 Z M10 25 H22 V28 H10 Z' },
  scroll: { fill: 'M8 8 H22 A4 4 0 0 1 22 16 H12 V24 H24 V27 H8 Z' },
  owl: { fill: 'M16 6 L22 12 L28 10 L24 18 L26 26 H6 L8 18 L4 10 L10 12 Z M11 15 H14 V18 H11 Z M18 15 H21 V18 H18 Z' },
  spider: { fill: 'M16 12 A4 4 0 1 0 16 20 A4 4 0 1 0 16 12 M16 6 A3 3 0 1 0 16 12 A3 3 0 1 0 16 6 M6 8 H12 V11 H6 Z M20 8 H26 V11 H20 Z M4 16 H12 V19 H4 Z M20 16 H28 V19 H20 Z M6 24 H12 V27 H6 Z M20 24 H26 V27 H20 Z' },
  dragon: { fill: 'M4 20 L10 16 L8 10 L16 14 L22 6 L24 14 L30 12 L26 20 L20 18 L16 24 Z' },
  rose: { fill: 'M16 16 A4 4 0 1 0 16 8 A4 4 0 1 0 16 16 A4 4 0 1 0 24 16 A4 4 0 1 0 16 16 A4 4 0 1 0 16 24 A4 4 0 1 0 16 16 A4 4 0 1 0 8 16 A4 4 0 1 0 16 16 M15 16 H17 V28 H15 Z' },
  moon: { fill: 'M22 6 C8 6 6 26 22 26 C14 26 14 6 22 6 Z' },
  star: { fill: 'M16 3 L19 12 H28 L21 17 L24 27 L16 21 L8 27 L11 17 L4 12 H13 Z' },
  leaf: { fill: 'M8 24 C8 12 16 4 26 6 C24 16 16 26 8 24 Z', strokes: [{ d: 'M12 20 C16 16 20 12 24 9', width: 1.4 }] },
  anvil: { fill: 'M6 10 H26 L22 16 H10 Z M12 16 H20 V24 H12 Z M8 24 H24 V27 H8 Z' },
  candle: { fill: 'M14 13 H18 V26 H14 Z M12 26 H20 V29 H12 Z M16 4 C20 8 19 12 16 14 C13 12 12 8 16 4 Z' },
}
