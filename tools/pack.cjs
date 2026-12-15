// Merge repeated top-level meshes into GPU instances within each 155 m cell.
// Preserve child transforms for the wheels, body and other articulated parts.
module.exports=function pack(glb){
 const end=20+glb.readUInt32LE(12)
 const data=JSON.parse(glb.toString('utf8',20,end))
 const parts=[glb.subarray(end+8)]
 const roots=data.scenes[data.scene].nodes,groups=new Map()
 const add=(arr,type)=>{
    const count=arr.length,b=Buffer.from(new Float32Array(arr.flat()).buffer)
    const bufferView=data.bufferViews.push({buffer:0,byteOffset:parts.reduce((s,c)=>s+c.length,0),byteLength:b.length})-1
    parts.push(b)
    return data.accessors.push({bufferView,componentType:5126,count,type})-1
 }
 for(const i of roots){
   const n=data.nodes[i]
   if(n.mesh==null||n.children||n.extensions)continue
   const x=n.translation||[0,0,0], key=n.mesh+'_'+Math.floor(x[0]/155)+'_'+Math.floor(x[2]/155)
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(i)
 }
 const skip=new Set()
 let instanced=0
 for(const indices of groups.values()){
   if(indices.length===1)continue
   const nodes=indices.map(i=>data.nodes[i])
   const attributes={
    TRANSLATION:add(nodes.map(n=>n.translation||[0,0,0]),'VEC3'),
    ROTATION:add(nodes.map(n=>n.rotation||[0,0,0,1]),'VEC4'),
    SCALE:add(nodes.map(n=>n.scale||[1,1,1]),'VEC3')
   }
   data.nodes[indices[0]]={name:nodes[0].name,mesh:nodes[0].mesh,extensions:{EXT_mesh_gpu_instancing:{attributes}}}
   for(let i=1;i<indices.length;i++)skip.add(indices[i])
   instanced+=nodes.length
 }
 const remap=new Map()
 data.nodes=data.nodes.filter((n,i)=>{if(skip.has(i))return false;remap.set(i,remap.size);return true})
 for(const n of data.nodes)if(n.children)n.children=n.children.map(i=>remap.get(i))
 data.scenes[data.scene].nodes=roots.filter(i=>!skip.has(i)).map(i=>remap.get(i))
 data.extensionsUsed=[...new Set([...(data.extensionsUsed||[]),'EXT_mesh_gpu_instancing'])]
 data.extensionsRequired=['EXT_mesh_gpu_instancing']
 const bin=Buffer.concat(parts)
 data.buffers[0].byteLength=bin.length
 const json=Buffer.from(JSON.stringify(data))
 const pad=Buffer.alloc((4-json.length%4)%4,32)
 const hdr=(...args)=>{const a=Buffer.alloc(4*args.length);args.forEach((v,i)=>a.writeUInt32LE(v,4*i));return a}
 const size=json.length+pad.length
 const packed=Buffer.concat([hdr(0x46546c67,2,28+size+bin.length,size,0x4e4f534a),json,pad,hdr(bin.length,0x004e4942),bin])
 return packed
}
