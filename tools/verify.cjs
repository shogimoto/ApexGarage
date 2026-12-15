const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const build = require('./build.cjs')

const root = path.resolve(__dirname, '..')
const read = file => fs.readFileSync(path.join(root, file))
const digest = data => createHash('sha256').update(data).digest('hex')

const manifest = read('SHA256SUMS').toString().trim().split(/\r?\n/)
for (const line of manifest) {
  const [hash, name] = line.split('  ')
  assert.equal(digest(read(name)), hash, 'Geänderte Datei ' + name)
}
const html = read('dist/ApexGarage.html')
const compiled = build()
assert.ok(compiled.equals(html), 'Der Neubau weicht von dist/ApexGarage.html ab. Node-Version und Änderungen an den Quellen prüfen.')
console.log(manifest.length + ' Prüfsummen OK · Neubau und Spielversion sind bytegleich.')
console.log(digest(html), 'dist/ApexGarage.html')
