import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = join(root, 'board-game-center')
const outDir = join(root, 'drop-in', 'board-game-center')

rmSync(outDir, { recursive: true, force: true })

const files = walk(sourceDir)
let written = 0
for (const file of files) {
  const rel = relative(sourceDir, file)
  if (rel === 'INTEGRATION.md') continue
  const ext = extname(file)
  if (ext !== '.ts' && ext !== '.tsx') {
    const target = join(outDir, rel)
    mkdirSync(dirname(target), { recursive: true })
    cpSync(file, target)
    continue
  }
  const source = readFileSync(file, 'utf8')
  const jsx = ext === '.tsx'
  const result = ts.transpileModule(source, {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.ESNext,
      ...(jsx ? { jsx: ts.JsxEmit.Preserve } : {}),
      verbatimModuleSyntax: true,
      isolatedModules: true,
    },
  })
  const errors = (result.diagnostics ?? []).filter((item) => item.category === ts.DiagnosticCategory.Error)
  if (errors.length > 0) {
    const text = ts.formatDiagnosticsWithColorAndContext(errors, {
      getCanonicalFileName: (name) => name,
      getCurrentDirectory: () => root,
      getNewLine: () => '\n',
    })
    console.error(text)
    process.exit(1)
  }
  const target = join(outDir, rel.replace(/\.tsx?$/, jsx ? '.jsx' : '.js'))
  mkdirSync(dirname(target), { recursive: true })
  const body = result.outputText.replace(/\s+$/, '')
  writeFileSync(target, `// Generated from board-game-center/${rel}. Edit that file, then run node scripts/build-cra-dropin.mjs.\n${body}\n`)
  written += 1
}

cpSync(join(root, 'scripts', 'cra-INTEGRATION.md'), join(outDir, 'INTEGRATION.md'))
console.log(`wrote ${written} JavaScript files to drop-in/board-game-center`)

function walk(dir) {
  const found = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) found.push(...walk(path))
    else found.push(path)
  }
  return found
}
