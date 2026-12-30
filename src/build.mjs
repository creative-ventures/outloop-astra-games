import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import {Vector3,Matrix3} from 'three'
import {feature} from 'topojson-client'
import scene from './source.mjs'
import {directorySize} from './atlas-format.mjs'

mkdirSync('dist',{recursive:true})
// Keep independent surface groups. Bake GLTF transforms and simplify offline,
// so launch does not need a WASM decoder, a CDN or a second animation context.
await simplify.ready
const anatomy = {}
const p=new Vector3(),n=new Vector3()
scene.traverse(o=>{
  if(!o.isMesh || ['muscles','nerves'].includes(o.parent.name))return
  const key=o.parent.name==='vessels'?(/vein|vena/.test(o.name)?'veins':'arteries'):
    o.parent.name!=='organs'?o.parent.name:
    /brain|cerebellum/.test(o.name)?'brain':o.name==='heart'?'heart':
    /lung/.test(o.name)?'lungs':/trachea|bronchi/.test(o.name)?'airways':
    /kidney/.test(o.name)?'kidneys':/colon|intestine/.test(o.name)?'bowel':
    /^(liver|spleen|stomach|pancreas|bladder)$/.test(o.name)?o.name:'organs'
  const {position,normal}=o.geometry.attributes, xyz=new Float32Array(position.count*3)
  const normals=new Float32Array(xyz.length), nm=new Matrix3().getNormalMatrix(o.matrixWorld)
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).toArray(xyz,i*3)
    n.fromBufferAttribute(normal,i).applyNormalMatrix(nm).toArray(normals,i*3)
  }
  const src=o.geometry.index.array
  const ratio={skin:.82,skeleton:.28,arteries:.68,veins:.62,heart:.87,brain:.5,lungs:.66,airways:.89,kidneys:1,bowel:.88,spleen:1,stomach:1,bladder:.9,pancreas:.65}[key]??.36
  // Keep the intricate surfaces and a second topology of long, irregular
  // facets. The fine and coarse scales share the same atlas coordinates.
  function pack(id,count,error){
    const out=anatomy[id]??={verts:[],indices:[]}
    const [ix]=simplify.simplify(new Uint32Array(src),xyz,3,Math.max(3,3*Math.floor(count)),error,['Permissive'])
    const remap=new Map()
    for(const id of ix){
      if(!remap.has(id)){
        remap.set(id,out.verts.length/6)
        for(let j=0;j<3;j++)out.verts.push(Math.round(xyz[3*id+j]*18000))
        for(let j=0;j<3;j++)out.verts.push(Math.round(normals[3*id+j]*32767))
      }
      out.indices.push(remap.get(id))
    }
  }
  pack(key,src.length*ratio/3,.028)
  if(key==='skin')pack('veil',1750,.18)
  if(key==='skeleton'){
    const joint=o.name.replace(/_[lr]$/,'')
    const budget={skull:900,mandible:110,clavicle:66,ribs:830,humerus:168,forearm:180,
      femur:173,patella:42,lower_leg:215,scapula:142,sternum:65,pelvis:385,
      spine_cervical:267,spine_thoracic:445,spine_lumbar:364,foot:377,hand:395}
    if(budget[joint])pack('bones',budget[joint],.08)
  }
  if(key==='heart')pack('chord',440,.1)
  if(key==='lungs')pack('breath',322,.09)
  if(o.name==='brain')pack('cortex',564,.12)
  if(key==='liver')pack('viscera',380,.1)
  if(key==='bowel')pack('folds',420,.09)
})
const records=[],buffers=[]
for(const [name,{verts,indices}] of Object.entries(anatomy)){
  const points=verts.length/6, Index=points>65535?Uint32Array:Uint16Array
  records.push([name,points,indices.length])
  buffers.push(Buffer.from(Int16Array.from(verts).buffer),Buffer.from(Index.from(indices).buffer),Buffer.alloc(indices.length%2&&Index===Uint16Array?2:0))
}
const header=Buffer.alloc(directorySize,32)
if(Buffer.byteLength(JSON.stringify(records))>header.length)throw Error("Atlas directory overflow")
header.write(JSON.stringify(records))
writeFileSync('dist/anatomy.bin',Buffer.concat([header,...buffers]))
const topo=JSON.parse(readFileSync('node_modules/world-atlas/land-110m.json'))
// Split rings at the antimeridian before simplification, then close each
// coast on its own side instead of drawing a chord through Eurasia.
const islands=[]
for(const [coast] of feature(topo,topo.objects.land).features[0].geometry.coordinates){
  const ring=coast.slice(0,-1)
  if(ring.every(p=>p[1]<-60))continue
  const cut=(i)=>Math.abs(ring[i][0]-ring[(i+1)%ring.length][0])>180
  const start=(ring.findIndex((_,i)=>cut(i))+1)%ring.length
  let part=[]
  for(let j=0;j<ring.length;j++){
    const i=(j+start)%ring.length
    const [lon,lat]=ring[i]
    if(!(j%2)||!part.length||cut(i)||j===ring.length-1)part.push([+lon.toFixed(2),+lat.toFixed(2)])
    if(cut(i)||j===ring.length-1){
      if(part.length>=4)islands.push(part)
      part=[]
    }
  }
}
writeFileSync('dist/coasts.json',JSON.stringify(islands))
await build({entryPoints:{scene:'src/engine.js',worker:'src/worker.js'},bundle:true,minify:true,outdir:'dist',target:'es2021',legalComments:'eof'})
