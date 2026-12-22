import { build } from 'vite'
import { zipSync } from 'fflate'
import { readFileSync, writeFileSync, cpSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Package only browser assets. The Jujutsu score ships with the theme. The general playlist uses YouTube.
const out = 'cloudflare'
await build({ mode: 'publish', build: { outDir: out, copyPublicDir: false } })
for (const name of [
  'art',
  'domain',
  'models',
  'play',
  'studio',
  'worlds',
  'am.svg',
  'Arnav Murdande Resume.pdf',
]) {
  cpSync(join('public', name), join(out, name), { recursive: true })
}
const files = {}
for (const relative of readdirSync(out, { recursive: true })) {
  const path = join(out, relative)
  if (!statSync(path).isFile()) continue
  if (/\.mp3$|\.env|^src[\\/]/i.test(relative)) throw Error('Unexpected file ' + relative)
  const data = readFileSync(path)
  if (data.length > 25 * 1024 * 1024) throw Error('Too large ' + relative)
  files[relative.replaceAll('\\', '/')] = data
}
if (Object.keys(files).length > 1000 || !files['index.html']) throw Error('Check Cloudflare upload limits')
const zip = zipSync(files, { level: 6 })
writeFileSync('Arnav-Portfolio.zip', zip)
console.log(
  Object.keys(files).length +
    ' files, ' +
    (zip.length / 1048576).toFixed(2) +
    ' MiB. Upload Arnav-Portfolio.zip to Cloudflare Pages.',
)
