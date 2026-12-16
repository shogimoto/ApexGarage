import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export async function unpack(id){
 const node=document.getElementById(id)
 const code=atob(node.textContent.trim()),bytes=new Uint8Array(code.length)
 for(let i=0;i<code.length;i++)bytes[i]=code.charCodeAt(i)
 node.remove()
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const buffer=await new Response(stream).arrayBuffer()
 if(id.endsWith('panoramas'))return buffer
 const raw=new Uint8Array(buffer)
 for(let i=12;i<raw.length;i++)raw[i]^=raw[i-12]
 return raw.buffer
}

export async function loadModel(id){
 return (await new GLTFLoader().parseAsync(await unpack(id),'')).scene
}
const objects=new Map()
export async function loadTrackside(){
 const library=await loadModel('trackside')
 library.traverse(o=>{if(o.isMesh)objects.set(o.name,o)})
}
export function asset(name){
 const mesh=objects.get(name)
 if(!mesh)throw Error('Rennbetrieb · '+name)
 return mesh
}
