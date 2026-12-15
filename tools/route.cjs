// Feed Blender the same arc-length samples used by the game (including vertical easements).
const { buildSync } = require('esbuild')
const bundle = buildSync({
  entryPoints: [require.resolve('../src/physics.js')],
  bundle:true, platform:'node', format:'cjs', write:false
}).outputFiles[0].text
const data = {exports:{}}
new Function('module','exports',bundle)(data,data.exports)
process.stdout.write(JSON.stringify(data.exports.courses.find(c=>c.id===(process.argv[2]||'nero'))))
