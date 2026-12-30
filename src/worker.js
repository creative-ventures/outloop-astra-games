// The renderer owns the only WebGL context. Transfer raw attribute buffers
// to it instead of constructing a second renderer or stringifying vertices.
import {field} from './atlas.js'
import {buildScale} from './builder.js'
import {V} from './art.js'

self.onmessage=({data})=>{
  const {front,back,coasts,tracks,order}=data
  for(const t of tracks)t.points=t.points.map(p=>V(p.x,p.y,p.z))
  const env={...field(front,back),tracks,coasts,extras:[],pixel:{value:1}}
  for(const i of order){
    const transfers=new Set()
    function pack(obj){
      const {geometry:g,material:m,children,position,rotation,renderOrder,type,name}=obj
      const entry={type,name,position:position.toArray(),rotation:rotation.toArray(),renderOrder,children:children.map(pack)}
      if(!m)return entry
      if(!obj.frustumCulled)entry.frustumCulled=false
      const attributes={}
      for(const [key,a] of Object.entries(g.attributes)){
        attributes[key]=[a.array,a.itemSize,!!a.isInstancedBufferAttribute]
        transfers.add(a.array.buffer)
      }
      entry.attributes=attributes
      if(g.index){
        entry.index=g.index.array
        transfers.add(entry.index.buffer)
      }
      if(obj.isInstancedMesh){
        entry.matrices=obj.instanceMatrix.array
        transfers.add(entry.matrices.buffer)
      }
      entry.material=m.toJSON()
      return entry
    }
    const {base,dynamic}=buildScale(env,i)
    self.postMessage({i,base:pack(base),dynamic:pack(dynamic),extra:env.extras[i]},[...transfers])
  }
  self.close()
}
