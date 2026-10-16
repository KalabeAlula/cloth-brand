// Builds the vendored Ethiopic webfont from the strings declared in lib/copy.ts.
//
// Noto Sans Ethiopic ships a 194 KB face covering ~1000 glyphs; this site renders
// about 40. Subsetting takes it under 15 KB, which is the difference between the
// Amharic hero being affordable on an Addis data plan or not.
//
//   node scripts/subset-ethiopic.mjs
//
// Source .woff2 files live in .font-src/ (see docs/fonts.md for the download URLs).

import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import subsetFont from 'subset-font'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(root, '.font-src')
const OUT = join(root, 'styles', 'fonts')

const isEthiopic = (cp) =>
  (cp >= 0x1200 && cp <= 0x1399) || (cp >= 0x2d80 && cp <= 0x2dde) || (cp >= 0xab01 && cp <= 0xab2e)

async function amharicCharsetFromSource() {
  const src = await readFile(join(root, 'lib', 'copy.ts'), 'utf8')
  const seen = new Set()
  for (const literal of src.matchAll(/'([^'\\]*)'/g)) {
    for (const ch of literal[1]) if (isEthiopic(ch.codePointAt(0))) seen.add(ch)
  }
  if (seen.size < 8) {
    throw new Error(`only found ${seen.size} Ethiopic chars in lib/copy.ts — refusing to build an empty font`)
  }
  return [...seen].sort().join('')
}

const text = await amharicCharsetFromSource()
console.log(`subsetting to ${[...text].length} Ethiopic codepoints`)

await mkdir(OUT, { recursive: true })
const files = (await readdir(SRC)).filter(
  (f) => f.endsWith('.woff2') && f.includes('-ethiopic.') ,
)

for (const file of files) {
  const buf = await readFile(join(SRC, file))
  const out = await subsetFont(buf, text, { targetFormat: 'woff2' })
  await writeFile(join(OUT, file), out)
  console.log(
    `${file}  ${(buf.length / 1024).toFixed(1)} KB -> ${(out.length / 1024).toFixed(1)} KB`,
  )
}
