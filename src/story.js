import * as T from 'three'
import {V,sparks,red,ice,gold,TAU} from './art.js'

// A short visual analogy for each story. The same signal and phase are
// preserved across scale changes. No interactive points are placed on the model.
export function storySignal(scene,env,hubs){
  const [head,lung,heart,lower,stores]=hubs
  const shoulder=V(-.158,1.392,-.008)
  const fork=V(-.02,1.373,.017)
  const roads={
    defense:[lung,fork,heart,V(.079,1.229,.02),lower],
    energy:[head,V(.031,1.488,.011),fork,heart,stores],
    connection:[V(-.26,.89,.036),V(-.221,1.109,-.012),shoulder,fork,heart,V(.178,1.383,-.005),V(.222,1.095,-.011),V(.26,.89,.036)],
    exchange:[heart,fork,V(-.083,1.414,0),shoulder,V(-.21,1.117,-.011),V(-.252,.94,.017)],
    reserve:[head,V(-.035,1.485,.01),fork,heart,stores]
  }
  for(const name in roads)roads[name]=new T.CatmullRomCurve3(roads[name]).getSpacedPoints(256)
  const count=38
  const entries=[]
  for(let i=0;i<count;i++)entries.push([V(),ice,.013,.73,.39],[V(),red,.03,.13,1])
  const stream=sparks(scene,env,entries,7)
  const {position,styleData,tint}=stream.geometry.attributes
  const sample=V()
  let previous=null
  return (selected,elapsed)=>{
    stream.visible=!!selected
    if(!selected){previous=null;return}
    const {name}=selected
    const curve=roads[name]
    if(previous!==name){
      const color=new T.Color(name==='defense'?red:name==='connection'?ice:gold).convertLinearToSRGB()
      for(let j=0;j<count;j++){
        tint.setXYZ(j*2+1,color.r,color.g,color.b)
        tint.setXYZ(j*2,1,.59+.41*color.g,.41+.59*color.b)
      }
      tint.needsUpdate=true
      previous=name
    }
    const age=elapsed%7,fade=Math.min(1,elapsed*2.1)
    for(let i=0;i<count;i++){
      const side=i%2,offset=Math.floor(i/2)/(count/2)
      const u=(elapsed*.34+offset)%1
      let f=u,amplitude=.8
      if(name==='defense'){
        // Local signals travel inward from opposite sides, then recoil.
        const inward=.52*(1-Math.cos(TAU*u))*.5
        f=side?inward:1-inward
        amplitude=.46+.54*inward
      }else if(name==='energy'){
        f=(elapsed*.16+offset+side*.4)%1
        amplitude=(1-f)*(.54+.46*Math.cos(elapsed*1.1))
      }else if(name==='connection'){
        f=side?u:1-u
        amplitude=.26+.74*Math.pow(.5+.5*Math.cos(offset*TAU),3)
      }else if(name==='exchange'){
        // Leave the far bank empty and form a queue at the constriction.
        const end=.34+offset*.115
        f=Math.min(u*.79,end)
        amplitude=.32+.56*Math.min(1,u*2)
      }else if(name==='reserve'){
        f=Math.min(1,(age/4+offset*.92))
        amplitude=.65*Math.min(1,(7-age)*1.5)
      }
      const t=T.MathUtils.clamp(f*256,0,255.999),k=Math.floor(t)
      sample.lerpVectors(curve[k],curve[k+1],t-k)
      const radius=name==='reserve'&&f===1?.027:.005
      sample.x+=radius*Math.cos(2.4*i+elapsed)
      sample.z+=radius*Math.sin(2.4*i+elapsed)
      sample.y+=radius*Math.sin(i+elapsed*.8)
      for(let j=0;j<2;j++){
        position.setXYZ(i*2+j,sample.x,sample.y,sample.z)
        styleData.setY(i*2+j,fade*amplitude*(j?.13:.8))
      }
    }
    position.needsUpdate=true
    styleData.needsUpdate=true
  }
}
