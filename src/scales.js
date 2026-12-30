import {extendCells} from './micro-fringe.js'
import {microcosm} from './microcosm.js'
import * as T from 'three'
import {V,TAU,mint,ice,random,instances,matrix,lines,sparks,surface} from './art.js'
import {localColor} from './physiology.js'
import {regionalInstances} from './illumination.js'
import {animateCosmos} from './cosmos.js'

const heartCentre=V(.029,1.305,.047)
export function cells(env,scene,dynamic){
  const rng=random(415),membranes=[],cores=[],signals=[],threads=[]
  // Groups follow the underlying vascular tracts and stay separated by
  // transparent interstitial space. Each membrane has its own orientation.
  const pockets=[]
  for(const track of env.tracks){
    let prev=null
    for(let i=0;i<track.points.length;i+=7+Math.floor(rng()*8)){
      const p=track.points[i]
      if(p.distanceTo(heartCentre)<.086)continue
      for(let j=0;j<4;j++){
        const x=p.x+(rng()-.5)*.09,y=p.y+(rng()-.5)*.076
        if(!env.inside(x,y))continue
        const v=V(x,y,env.depth(x,y,.17+rng()*.7))
        const size=(.006+rng()**1.5*.015)*(y>1.585?.63:1)
        if(pockets.some(q=>v.distanceToSquared(q.p)<(size+q.r)**2*.67))continue
        pockets.push({p:v,r:size})
        membranes.push(matrix(...v,size,size*(.7+rng()*.56),size*.86,rng()*TAU))
        cores.push(matrix(...v,size*.31))
        signals.push([v,localColor(v),size*1.3,.48,.5])
        if(prev&&prev.distanceTo(v)<.068)threads.push(prev,v)
        prev=v
      }
    }
  }
  const cellShape=new T.IcosahedronGeometry(1,2)
  const pos=cellShape.attributes.position
  for(let i=0;i<pos.count;i++){
    const p=V().fromBufferAttribute(pos,i)
    p.multiplyScalar(1+.05*Math.sin(7*p.x+2*p.y)*Math.cos(5*p.z))
    pos.setXYZ(i,...p)
  }
  cellShape.computeVertexNormals()
  const membrane=surface(ice,.42)
  membrane.blending=T.AdditiveBlending
  regionalInstances(instances(scene,cellShape,membrane,membranes,2),membranes,.91)
  instances(scene,new T.IcosahedronGeometry(1,1),surface(mint,.34,true),cores)
  lines(scene,threads,ice,.19)
  sparks(scene,env,signals)
  extendCells(env,scene,pockets.map(q=>q.p))
  microcosm(env,scene,dynamic,true)
}

export function animateScale(index,dynamic){
  if(index<2||index===3){
    const clocks=[]
    dynamic.traverse(o=>{if(o.material?.uniforms?.time)clocks.push(o.material.uniforms.time)})
    return t=>{for(const clock of clocks)clock.value=t}
  }
  if(index===5||index===6)return animateCosmos(index,dynamic)
}
