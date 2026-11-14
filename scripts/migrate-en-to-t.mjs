/**
 * Rewrites `en.a.b.c` usages to `t('a.b.c')` and updates imports.
 * Run from repo root: node scripts/migrate-en-to-t.mjs
 */
import fs from 'fs'
import path from 'path'

const ROOT = path.resolve('src')
const SKIP = new Set([
  path.join(ROOT, 'lib', 'i18n', 'en.ts'),
  path.join(ROOT, 'lib', 'i18n', 'ar.ts'),
  path.join(ROOT, 'lib', 'i18n', 'index.ts'),
])

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full, out)
    } else if (/\.(tsx|ts)$/.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

function rewriteContent(source) {
  let next = source
  // en.status.request.open → t('status.request.open')
  next = next.replace(/\ben\.([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+)\b/g, (_m, key) => `t('${key}')`)

  const usesT = /\bt\(/.test(next)
  const usesRequestError = /\brequestErrorText\b/.test(next)
  const usesDeparture = /\bdepartureOffsetText\b/.test(next)

  if (!usesT && !usesRequestError && !usesDeparture) {
    return source
  }

  // Remove old en imports
  next = next.replace(
    /import\s*\{([^}]*)\}\s*from\s*['"]@\/lib\/i18n\/en['"]\s*\n?/g,
    (full, inner) => {
      const names = inner
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .filter((name) => name !== 'en' && !name.startsWith('en '))
      if (names.length === 0) {
        return ''
      }
      return `import { ${names.join(', ')} } from '@/lib/i18n'\n`
    },
  )

  // Ensure import { t, ... } from '@/lib/i18n'
  const needed = []
  if (usesT) needed.push('t')
  if (usesRequestError) needed.push('requestErrorText')
  if (usesDeparture) needed.push('departureOffsetText')

  const existing = next.match(/import\s*\{([^}]*)\}\s*from\s*['"]@\/lib\/i18n['"]/)
  if (existing) {
    const names = new Set(
      existing[1]
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
    )
    needed.forEach((name) => names.add(name))
    next = next.replace(
      /import\s*\{([^}]*)\}\s*from\s*['"]@\/lib\/i18n['"]/,
      `import { ${[...names].join(', ')} } from '@/lib/i18n'`,
    )
  } else if (needed.length) {
    // Place after first import block start
    const insert = `import { ${needed.join(', ')} } from '@/lib/i18n'\n`
    const firstImport = next.search(/^import\s/m)
    if (firstImport >= 0) {
      next = next.slice(0, firstImport) + insert + next.slice(firstImport)
    } else {
      next = insert + next
    }
  }

  return next
}

const files = walk(ROOT).filter((file) => !SKIP.has(file))
let changed = 0
for (const file of files) {
  const before = fs.readFileSync(file, 'utf8')
  if (!before.includes("@/lib/i18n/en") && !/\ben\.[a-zA-Z]/.test(before)) {
    continue
  }
  const after = rewriteContent(before)
  if (after !== before) {
    fs.writeFileSync(file, after)
    changed += 1
    console.log('updated', path.relative(process.cwd(), file))
  }
}
console.log('files changed:', changed)
