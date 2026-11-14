import fs from 'fs'

function leafPaths(src) {
  const lines = src.split(/\n/)
  const stack = []
  const leaves = []
  for (const line of lines) {
    const open = line.match(/^(\s*)([a-zA-Z0-9_]+):\s*\{/)
    if (open) {
      stack.push(open[2])
      continue
    }
    if (/^\s*\},?\s*$/.test(line)) {
      stack.pop()
      continue
    }
    const leaf = line.match(/^\s*([a-zA-Z0-9_]+):\s*['"`]/)
    if (leaf && stack.length) {
      leaves.push([...stack, leaf[1]].join('.'))
    }
  }
  return leaves
}

const en = fs.readFileSync('src/lib/i18n/en.ts', 'utf8')
const ar = fs.readFileSync('src/lib/i18n/ar.ts', 'utf8')
const enK = new Set(leafPaths(en))
const arK = new Set(leafPaths(ar))
const missing = [...enK].filter((k) => !arK.has(k))
const extra = [...arK].filter((k) => !enK.has(k))
console.log(JSON.stringify({ en: enK.size, ar: arK.size, missing, extra }, null, 2))
