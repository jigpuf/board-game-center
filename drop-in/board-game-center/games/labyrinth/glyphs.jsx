// Generated from board-game-center/games/labyrinth/glyphs.tsx. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { GLYPHS } from './glyph-data';
export function TreasureGlyph({ treasure, className }) {
    return (<svg viewBox="0 0 32 32" className={className} aria-hidden>
      <Glyph treasure={treasure}/>
    </svg>);
}
export function Glyph({ treasure }) {
    const mark = GLYPHS[treasure];
    if (!mark)
        return null;
    return (<g fill="#f6f0e6" stroke="#f6f0e6" strokeLinecap="round" strokeLinejoin="round" fillRule="evenodd">
      {mark.fill ? <path d={mark.fill}/> : null}
      {mark.strokes?.map((stroke) => (<path key={stroke.d} d={stroke.d} fill="none" strokeWidth={stroke.width}/>))}
    </g>);
}
