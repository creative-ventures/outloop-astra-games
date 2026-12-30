import * as T from 'three'
import {directorySize} from './atlas-format.mjs'

export async function atlas(source=fetch('dist/anatomy.bin')){
  const response=await source
  if(!response.ok)throw Error('Missing anatomy asset')
  const bytes=await response.arrayBuffer()
  const records=JSON.parse(new TextDecoder().decode(bytes.slice(0,directorySize)))
  let offset=directorySize
  const parts={}
  for(const [name,count,length] of records){
    const geometry=new T.BufferGeometry()
    const vertices=new Int16Array(bytes,offset,count*6)
    const p=new Float32Array(count*3),n=new Float32Array(p.length)
    for(let i=0;i<count;i++)for(let j=0;j<3;j++){
      p[3*i+j]=vertices[6*i+j]/18000
      n[3*i+j]=vertices[6*i+3+j]/32767
    }
    offset+=vertices.byteLength
    const Index=count>65535?Uint32Array:Uint16Array
    const ids=new Index(bytes,offset,length)
    offset+=(ids.byteLength+3)&~3
    geometry.setAttribute('position',new T.BufferAttribute(p,3))
    geometry.setAttribute('normal',new T.BufferAttribute(n,3))
    geometry.setIndex(new T.BufferAttribute(ids,1))
    parts[name]=geometry
  }
  return {parts,...envelope(parts.skin)}
}

// A pair of depth maps in model space. Sample the space between the front
// and rear skin to place real geometry inside the limbs, including the fingers.
const res=320,w=230,h=556
function envelope(skin){
  const front=new Float32Array(w*h).fill(-1),back=new Float32Array(w*h).fill(1)
  const pos=skin.attributes.position.array,ix=skin.index.array
  for(let i=0;i<ix.length;i+=3){
    const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
    const x0=pos[a]*res+w/2,x1=pos[b]*res+w/2,x2=pos[c]*res+w/2
    const y0=pos[a+1]*res,y1=pos[b+1]*res,y2=pos[c+1]*res
    const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
    if(Math.abs(det)<.00001)continue
    for(let y=Math.ceil(Math.min(y0,y1,y2));y<=Math.max(y0,y1,y2);y++)
      for(let x=Math.ceil(Math.min(x0,x1,x2));x<=Math.max(x0,x1,x2);x++){
        const u=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/det
        const v=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/det
        if(u<0||v<0||u+v>1)continue
        const z=pos[a+2]*u+pos[b+2]*v+pos[c+2]*(1-u-v)
        const k=y*w+x
        front[k]=Math.max(front[k],z)
        back[k]=Math.min(back[k],z)
      }
  }
  return field(front,back)
}
export function field(front,back){
  const index=(x,y)=>Math.abs(x)>.35||y<0||y>1.72?-1:Math.round(y*res)*w+Math.round(x*res+w/2)
  const inside=(x,y)=>front[index(x,y)]>-.5
  const depth=(x,y,f=.5)=>{
    const i=index(x,y)
    return inside(x,y)?T.MathUtils.lerp(back[i],front[i],f):0
  }
  return {inside,depth,front,back}
}
