import * as T from 'three'

const materials=new T.MaterialLoader()
function unpack(env,data){
  const {type,attributes,material,index,matrices,renderOrder,position,rotation,name}=data
  let obj
  if(!material)obj=type==='Scene'?new T.Scene():new T.Group()
  else{
    const geometry=new T.BufferGeometry(),mat=materials.parse(material)
    if(mat.uniforms?.pixel)mat.uniforms.pixel=env.pixel
    for(const [key,[arr,size,instanced]] of Object.entries(attributes)){
      const Attribute=instanced?T.InstancedBufferAttribute:T.BufferAttribute
      geometry.setAttribute(key,new Attribute(arr,size))
    }
    if(index)geometry.setIndex(new T.BufferAttribute(index,1))
    if(matrices){
      obj=new T.InstancedMesh(geometry,mat,matrices.length/16)
      obj.instanceMatrix.array=matrices
    }else if(type==='Points'){
      obj=new T.Points(geometry,mat)
      obj.frustumCulled=false
    }else if(type==='LineSegments')obj=new T.LineSegments(geometry,mat)
    else obj=new T.Mesh(geometry,mat)
  }
  obj.name=name
  if(data.frustumCulled===false)obj.frustumCulled=false
  obj.position.fromArray(position)
  obj.rotation.fromArray(rotation)
  obj.renderOrder=renderOrder
  for(const child of data.children)obj.add(unpack(env,child))
  return obj
}
export function precalculate(env,current,cache,prime){
  if(!window.Worker)return
  const worker=new Worker('dist/worker.js')
  const order=[3,4,5,6,0,1].filter(i=>i!==current)
  worker.onmessage=({data})=>{
    const {i,extra}=data
    if(cache[i])return
    env.extras[i]=extra
    cache[i]={base:unpack(env,data.base),dynamic:unpack(env,data.dynamic)}
    prime(i)
  }
  worker.postMessage({front:env.front,back:env.back,coasts:env.coasts,tracks:env.tracks,order})
}
