const fs = require('node:fs')
const path = require('node:path')
const { gzipSync } = require('node:zlib')
const { buildSync } = require('esbuild')
const pack = require('./pack.cjs')

const root = path.resolve(__dirname, '..')
const read = file => fs.readFileSync(path.join(root, file))
const texture = name => read('assets/textures/' + name).toString('base64')
const textures = (...names) => JSON.stringify(names.map(texture))
const compressed = data => gzipSync(data, { level: 9 }).toString('base64')

function model(data) {
  // Adjacent Blender vertices share high bits. Undo the XOR in src/coupe.js.
  const bytes = Buffer.from(data)
  for (let i = bytes.length - 1; i >= 12; i--) bytes[i] ^= bytes[i - 12]
  return compressed(bytes)
}

function font(name, weight, style = 'normal') {
  const file = name + '-latin-' + weight + '-' + style + '.woff2'
  const encoded = read('node_modules/@fontsource/' + name + '/files/' + file).toString('base64')
  return '@font-face{font-family:"' + name + '";font-weight:' + weight + ';font-style:' + style +
    ';src:url(data:font/woff2;base64,' + encoded + ') format("woff2")}'
}

function build() {
  const code = buildSync({
    absWorkingDir: path.join(root, 'src'),
    entryPoints: ['main.js'], bundle: true, minify: true,
    write: false, legalComments: 'none', target: 'es2020'
  }).outputFiles[0].text
  const files = {
    BUILDINGS: texture('architecture.webp'),
    TERRAIN: textures('sward.webp', 'scree.webp', 'microrelief.webp', 'tufts.webp'),
    PAVING: textures('basalt.webp', 'rubber.webp'),
    GROVE: texture('grove.webp'),
    RANGES: textures('ranges-albedo.jpg', 'ranges-normals.jpg'),
    MODEL: model(pack(read('assets/models/CostaSol.glb'))),
    TOKYO: model(read('assets/models/NeoTokyo.glb')),
    TOKYOPROBES: compressed(read('assets/tokyo-probes.bin')),
    SILVER: model(pack(read('assets/models/SilverValley.glb'))),
    SILVERPROBES: compressed(read('assets/silver-probes.bin')),
    WALD: model(pack(read('assets/models/Schwarzwaldring.glb'))),
    WALDPROBES: compressed(read('assets/wald-probes.bin')),
    CANYON: model(pack(read('assets/models/RedCanyon.glb'))),
    CANYONPROBES: compressed(read('assets/canyon-probes.bin')),
    NERO: model(pack(read('assets/models/PassoNero.glb'))),
    NEROPROBES: compressed(read('assets/nero-probes.bin')),
    GARAGE: model(read('assets/models/Garage.glb')),
    TUNEATLAS: texture('tuning.webp'),
    TUNECSS: read('src/workshop.css').toString(),
    TUNEPANEL: read('src/workshop.html').toString(),
    CAREERCSS: read('src/career.css').toString(),
    CAREERPANEL: read('src/career.html').toString(),
    CAREERCOVERS: ['coast','sunset','alpine','summit','bridge','valley','neon','city'].map(name =>
      '.photo-'+name+'{background-image:url(data:image/webp;base64,'+texture('career-'+name+'.webp')+')}').join('\n'),
    SCHOOLCSS: read('src/school.css').toString(),
    SCHOOLPANEL: read('src/school.html').toString(),
    GARAGECSS: read('src/garage.css').toString(),
    FITMENTS: model(read('assets/models/Fitments.glb')),
    SHOWROOM: model(read('assets/models/Showroom.glb')),
    TRACKSIDE: model(read('assets/models/Trackside.glb')),
    VELORA: model(read('assets/models/Velora.glb')),
    STRADA: model(read('assets/models/Strada.glb')),
    VMAXPROBES: compressed(read('assets/vmax-probes.bin')),
    LUMA: model(read('assets/models/Luma.glb')),
    VENOM: model(read('assets/models/Venom.glb')),
    VENOMPARTS: texture('venom.webp'),
    VELOCE: model(read('assets/models/Veloce.glb')),
    AKARI: model(read('assets/models/Akari.glb')),
    ROTORPARTS: texture('akari.webp'),
    BRISTON: model(read('assets/models/Briston.glb')),
    FALKEN: model(read('assets/models/Falken.glb')),
    KAIRO: model(read('assets/models/Kairo.glb')),
    KAIPARTS: texture('kairo.webp'),
    ORSINI: model(read('assets/models/Orsini.glb')),
    MOTOR: read('src/motor.js').toString(),
    PROBES: compressed(read('assets/probes.bin')),
    FONTS: font('barlow', 600) + font('barlow', 900, 'italic') +
      font('barlow-condensed', 700) + font('barlow-condensed', 700, 'italic') +
      font('barlow-condensed', 800, 'italic'),
    JS: code.replace(/<\/script/ig, '<\\/script')
  }
  const slots = new Set(Object.keys(files))
  const html = read('src/ui.html').toString().replace(/\/\*([A-Z]+)\*\//g, (_, key) => {
    if (!slots.delete(key)) throw new Error('Unbekannter oder doppelter Platzhalter ' + key)
    return files[key]
  })
  if (slots.size) throw new Error('Fehlende Platzhalter ' + [...slots].join(', '))
  return Buffer.from(html + '\n<!--\n' + read('node_modules/three/LICENSE') +
    read('node_modules/@fontsource/barlow/LICENSE') + '\n-->')
}

if (require.main === module) {
  const data = build()
  fs.mkdirSync(path.join(root, 'build'), { recursive: true })
  fs.writeFileSync(path.join(root, 'build/ApexGarage.html'), data)
  console.log('build/ApexGarage.html · ' + data.length + ' Bytes')
}
module.exports = build
