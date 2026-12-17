import type { Treasure } from './logic'
import { GLYPHS } from './glyph-data'

export function TreasureGlyph({ treasure, className }: { treasure: Treasure | 'home'; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <Glyph treasure={treasure} />
    </svg>
  )
}

export function Glyph({ treasure }: { treasure: Treasure | 'home' }) {
  const mark = GLYPHS[treasure]
  if (!mark) return null
  return (
    <g fill="#f6f0e6" stroke="#f6f0e6" strokeLinecap="round" strokeLinejoin="round" fillRule="evenodd">
      {mark.fill ? <path d={mark.fill} /> : null}
      {mark.strokes?.map((stroke) => (
        <path key={stroke.d} d={stroke.d} fill="none" strokeWidth={stroke.width} />
      ))}
    </g>
  )
}
