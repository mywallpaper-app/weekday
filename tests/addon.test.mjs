import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'

const root = process.cwd()
const dist = path.join(root, 'dist')
const manifestPath = path.join(dist, 'addon.json')

test('built manifest dist/addon.json is valid and complete', () => {
  assert.ok(fs.existsSync(manifestPath), 'dist/addon.json must exist')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  assert.match(manifest.id ?? '', /^rayandu924\/[a-z0-9-]+$/, 'valid addon id')
  assert.match(manifest.version ?? '', /^\d+\.\d+\.\d+/, 'valid semver version')
  assert.ok(Array.isArray(manifest.places) && manifest.places.length > 0, 'places must be non-empty')
  assert.equal(manifest.madeWithAi, true, 'truthful madeWithAi disclosure')

  if (manifest.surface) {
    const s = manifest.surface
    if (s.kind === 'shader') {
      assert.ok(Array.isArray(s.passes) && s.passes.length > 0, 'shader passes non-empty')
      for (const pass of s.passes) {
        const sp = path.join(dist, pass.shader)
        assert.ok(fs.existsSync(sp) && fs.statSync(sp).size > 0, `missing shader ${pass.shader}`)
      }
      for (const tex of s.textures ?? []) {
        const tp = path.join(dist, tex)
        assert.ok(fs.existsSync(tp) && fs.statSync(tp).size > 0, `missing texture ${tex}`)
      }
    } else if (s.kind === 'blitz') {
      assert.ok(fs.existsSync(path.join(dist, s.html)), `missing blitz html ${s.html}`)
      if (s.css) assert.ok(fs.existsSync(path.join(dist, s.css)), `missing blitz css ${s.css}`)
    } else if (s.kind === 'vector') {
      assert.ok(Array.isArray(s.items) && s.items.length > 0, 'vector items non-empty')
    }
  }
})

test('all locale files match en.json keys with zero empty strings or broken placeholders', () => {
  const locDir = path.join(root, 'locales')
  assert.ok(fs.existsSync(path.join(locDir, 'en.json')), 'locales/en.json must exist')
  const en = JSON.parse(fs.readFileSync(path.join(locDir, 'en.json'), 'utf8'))
  const enKeys = Object.keys(en).sort()
  const files = fs.readdirSync(locDir).filter((f) => f.endsWith('.json')).sort()
  assert.ok(files.includes('fr.json'), 'fr.json required')
  const ph = (s) => (typeof s === 'string' ? [...s.matchAll(/\{\{[^}]+\}\}/g)].map((m) => m[0]).sort() : [])
  for (const file of files) {
    const loc = JSON.parse(fs.readFileSync(path.join(locDir, file), 'utf8'))
    assert.deepEqual(Object.keys(loc).sort(), enKeys, `key mismatch in locales/${file}`)
    for (const k of enKeys) {
      assert.ok(typeof loc[k] === 'string' && loc[k].trim().length > 0, `empty key ${k} in ${file}`)
      assert.deepEqual(ph(loc[k]), ph(en[k]), `placeholder mismatch for ${k} in ${file}`)
    }
  }
})
