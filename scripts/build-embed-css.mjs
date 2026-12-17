import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'

const root = fileURLToPath(new URL('../board-game-center/', import.meta.url))

function files(dir) {
  const found = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) found.push(...files(full))
    else if (/\.(tsx|ts)$/.test(entry)) found.push(full)
  }
  return found
}

const candidates = new Set()
for (const file of files(root)) {
  const text = readFileSync(file, 'utf8')
  for (const match of text.matchAll(/bgc:[^\s"'`]+/g)) {
    candidates.add(match[0].replace(/[),;]+$/, ''))
  }
}

const input = `
@layer theme, components, utilities;
@import "tailwindcss/theme.css" layer(theme) prefix(bgc);
@import "tailwindcss/utilities.css" layer(utilities) prefix(bgc);
@theme prefix(bgc) {
  --font-sans: "Outfit", "Avenir Next", system-ui, sans-serif;
  --font-display: "Fraunces", Georgia, serif;
  --color-ink: #10211a;
  --color-parlor: #173026;
  --color-panel: #1d382c;
  --color-cream: #f6f0e6;
  --color-cream-dim: #d8cec0;
  --color-brass: #e4b15a;
  --color-blush: #e37b67;
  --color-tide: #8fd0cb;
}
`
const compiled = await compile(input, { base: process.cwd(), onDependency() {} })
let css = compiled.build([...candidates])
css = css.replace('@layer theme, components, utilities;', '@layer theme, base, components, utilities;')
css = css.replace(':root, :host {', '.bgc-root {')
css = css.replace(
  '*, ::before, ::after, ::backdrop {',
  '.bgc-root, .bgc-root *, .bgc-root *::before, .bgc-root *::after, .bgc-root *::backdrop {',
)
css += `
@layer base {
  .bgc-root {
    all: initial;
    display: block;
    width: 100%;
    min-height: 100%;
    text-align: start;
    color: var(--bgc-color-cream);
    font-family: var(--bgc-font-sans);
    font-size: 16px;
    font-weight: 400;
    letter-spacing: normal;
    line-height: 1.5;
    background:
      radial-gradient(1000px 480px at 0% -10%, rgba(228, 177, 90, 0.16), transparent 55%),
      radial-gradient(800px 420px at 100% 0%, rgba(227, 123, 103, 0.12), transparent 48%),
      var(--bgc-color-ink);
  }
  .bgc-root, .bgc-root *, .bgc-root *::before, .bgc-root *::after { box-sizing: border-box; }
  .bgc-root h1, .bgc-root h2, .bgc-root h3, .bgc-root h4, .bgc-root h5, .bgc-root h6 {
    font-size: inherit;
    font-weight: inherit;
    letter-spacing: inherit;
    line-height: inherit;
    color: inherit;
    text-align: inherit;
    margin: 0;
  }
  .bgc-root p, .bgc-root figure { margin: 0; }
  .bgc-root ul, .bgc-root ol { list-style: none; margin: 0; padding: 0; }
  .bgc-root button, .bgc-root input, .bgc-root select, .bgc-root textarea {
    font: inherit;
    color: inherit;
    margin: 0;
    background-color: transparent;
    border: 0;
    padding: 0;
  }
  .bgc-root button { cursor: pointer; }
  .bgc-root {
    padding-top: env(safe-area-inset-top);
    padding-right: env(safe-area-inset-right);
    padding-bottom: env(safe-area-inset-bottom);
    padding-left: env(safe-area-inset-left);
    overscroll-behavior: none;
    -webkit-user-select: none;
    user-select: none;
    -webkit-touch-callout: none;
    touch-action: manipulation;
  }
  .bgc-root input, .bgc-root textarea {
    -webkit-user-select: text;
    user-select: text;
  }
  .bgc-board {
    touch-action: manipulation;
    -webkit-user-select: none;
    user-select: none;
  }
  @font-face {
    font-family: "Outfit";
    font-style: normal;
    font-weight: 400;
    font-display: swap;
    src: url("./fonts/outfit-400.woff2") format("woff2");
  }
  @font-face {
    font-family: "Outfit";
    font-style: normal;
    font-weight: 500;
    font-display: swap;
    src: url("./fonts/outfit-500.woff2") format("woff2");
  }
  @font-face {
    font-family: "Outfit";
    font-style: normal;
    font-weight: 600;
    font-display: swap;
    src: url("./fonts/outfit-600.woff2") format("woff2");
  }
  @font-face {
    font-family: "Outfit";
    font-style: normal;
    font-weight: 700;
    font-display: swap;
    src: url("./fonts/outfit-700.woff2") format("woff2");
  }
  @font-face {
    font-family: "Fraunces";
    font-style: normal;
    font-weight: 600;
    font-display: swap;
    src: url("./fonts/fraunces-600.woff2") format("woff2");
  }
  @font-face {
    font-family: "Fraunces";
    font-style: normal;
    font-weight: 700;
    font-display: swap;
    src: url("./fonts/fraunces-700.woff2") format("woff2");
  }
  .bgc-root img, .bgc-root svg { display: block; }
  .bgc-root a { color: inherit; text-decoration: none; }
  .bgc-wood {
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.16), transparent 28%, rgba(0, 0, 0, 0.22)),
      #6b4124;
  }
  .bgc-felt {
    background:
      radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.14), transparent 42%),
      radial-gradient(circle at 70% 80%, rgba(0, 0, 0, 0.18), transparent 46%),
      #1b6b43;
  }
}
@keyframes bgc-maze-slide-right { from { transform: translateX(-70%); } to { transform: none; } }
@keyframes bgc-maze-slide-left { from { transform: translateX(70%); } to { transform: none; } }
@keyframes bgc-maze-slide-down { from { transform: translateY(-70%); } to { transform: none; } }
@keyframes bgc-maze-slide-up { from { transform: translateY(70%); } to { transform: none; } }
.bgc-maze-slide-right { animation: bgc-maze-slide-right 0.45s ease; }
.bgc-maze-slide-left { animation: bgc-maze-slide-left 0.45s ease; }
.bgc-maze-slide-down { animation: bgc-maze-slide-down 0.45s ease; }
.bgc-maze-slide-up { animation: bgc-maze-slide-up 0.45s ease; }
.bgc-root ::selection { background: #e4b15a; color: #10211a; }
@media (prefers-reduced-motion: reduce) {
  .bgc-root, .bgc-root *, .bgc-root *::before, .bgc-root *::after {
    animation: none !important;
    transition: none !important;
  }
}
`
css = scopeUtilitySelectors(css)
for (const layer of ['theme', 'utilities', 'base']) css = unwrapLayer(css, layer)
css = css.replaceAll('calc(infinity * 1px)', '9999px')
writeFileSync(join(root, 'board-game-center.css'), css)
console.log(`wrote ${candidates.size} utilities, ${css.length} bytes`)

function scopeUtilitySelectors(source) {
  const token = '@layer utilities'
  const at = source.indexOf(token)
  if (at === -1) return source
  const brace = source.indexOf('{', at)
  let depth = 0
  let end = brace
  for (; end < source.length; end++) {
    if (source[end] === '{') depth++
    else if (source[end] === '}') {
      depth--
      if (depth === 0) break
    }
  }
  const body = source.slice(brace + 1, end).replace(/\.bgc\\:/g, '.bgc-root .bgc\\:')
  return source.slice(0, brace + 1) + body + source.slice(end)
}

function unwrapLayer(source, name) {
  const token = `@layer ${name}`
  let result = ''
  let index = 0
  while (index < source.length) {
    const at = source.indexOf(token, index)
    if (at === -1) {
      result += source.slice(index)
      break
    }
    const brace = source.indexOf('{', at)
    if (!/^\s*$/.test(source.slice(at + token.length, brace))) {
      result += source.slice(index, at + token.length)
      index = at + token.length
      continue
    }
    let depth = 0
    let end = brace
    for (; end < source.length; end++) {
      if (source[end] === '{') depth++
      else if (source[end] === '}') {
        depth--
        if (depth === 0) break
      }
    }
    result += source.slice(index, at) + source.slice(brace + 1, end)
    index = end + 1
  }
  return result
}
