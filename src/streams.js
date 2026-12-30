import * as T from 'three'
import {handPaths} from './hands.js'
import {pulse,heartOrigin} from './physiology.js'
import {storySignal} from './story.js'
import {V,ice,gold,red,random,sparks} from './art.js'

export const hubs=[V(0,1.644,0),V(-.078,1.319,.043),V(...heartOrigin),V(.068,1.119,.046),V(-.058,1.174,.058)]
// Landmarks measured on the atlas in metres. All scales use this one
// centreline in model space, including its depth through the torso.
export function network(env){
  const tracks=[]
  const heart=heartOrigin,fork=[.005,1.024,.019]
  // Put a vertex at each named junction, even if it is in the middle of
  // a parent curve. Branches continue the travel time of their feeder.
  const keyOf=p=>p.toArray().map(n=>Math.round(n*1e5)).join(',')
  const junctions=new Map([[keyOf(V(...heart)),0]])
  const add=(pts,supply=true,branch=false,digit=false)=>{
    const knots=pts.map(p=>V(...p))
    const curve=new T.CatmullRomCurve3(knots)
    const points=[knots[0]]
    const lengths=[0]
    let length=0
    const origin=junctions.get(keyOf(knots[0]))??0
    for(let i=1;i<knots.length;i++){
      const n=Math.max(3,Math.ceil(knots[i-1].distanceTo(knots[i])*(digit?550:280)))
      for(let j=1;j<=n;j++){
        const p=j===n?knots[i]:curve.getPoint((i-1+j/n)/(knots.length-1))
        const f=env.depth(p.x,p.y,1),b=env.depth(p.x,p.y,0)
        const gap=Math.min((f-b)*.42,digit?.0026:.005)
        p.z=T.MathUtils.clamp(p.z,b+gap,f-gap)
        length+=p.distanceTo(points.at(-1))
        points.push(p)
        lengths.push(length)
      }
      const key=keyOf(points.at(-1))
      if(!junctions.has(key))junctions.set(key,origin+length)
    }
    const track={supply,branch,digit,points,origin,length,lengths}
    tracks.push(track)
    return track
  }
  add([heart,[-.013,1.361,.027],[.017,1.38,-.015],[.018,1.335,-.045],[.011,1.209,-.01],fork])
  for(const s of [-1,1]){
    const side=(...a)=>a.map(([x,y,z])=>[x*s,y,z])
    const arch=[.024*s,1.392,.002],arm=[.171*s,1.38,-.016]
    const {wrist,palm,outer,inner,fingers,returns}=handPaths(env,s)
    const hip=[.06*s,.88,.024],knee=[.075*s,.485,-.014],foot=[.087*s,.053,-.031]
    add([heart,arch,...side([.034,1.475,.006],[.029,1.545,.008],[.01,1.597,-.011],[.041,1.64,.01],[.018,1.688,-.025])])
    add([arch,...side([.074,1.418,0],[.13,1.411,-.009]),arm,...side([.166,1.295,-.023],[.192,1.216,-.034],[.217,1.113,-.022],[.224,1.026,-.013]),wrist,palm])
    add([fork,...side([.021,.975,.017]),hip,...side([.073,.786,.024],[.063,.665,.006]),knee,...side([.092,.361,-.026],[.073,.205,-.05]),foot,...side([.104,.043,.037],[.139,.021,.097])])
    add([foot,...side([.086,.16,-.024],[.092,.351,.004],[.065,.488,.025],[.056,.595,.014],[.073,.735,.056],[.044,.889,.051],[.018,.976,.027],[-.018,1.133,.02]),heart],false)
    add([palm,...side([.256,.915,.015],[.241,1.019,.004],[.225,1.125,.009],[.207,1.236,-.011],[.196,1.371,-.005],[.13,1.401,.002],[.055,1.399,.004]),heart],false)
    add([heart,...side([.05,1.35,.03],[.1,1.328,.015],[.094,1.265,.032],[.052,1.23,.019]),heart],false,true).lung=s
    add([fork,...side([.08,1.072,.036],[.082,1.167,.02],[.046,1.198,.011]),[.011,1.209,-.01]],false,true)
    // Renal, mesenteric, pulmonary and intracranial branches.
    add([[.011,1.209,-.01],...side([.027,1.172,.002],[.055,1.128,-.009],[.06,1.098,-.018])],true,true)
    add([[.011,1.209,-.01],...side([.014,1.129,.03],[.045,1.058,.056],[.086,1.028,.051],[.073,.953,.035]),hip],true,true)
    add([heart,...side([.028,1.326,.007],[.068,1.356,.033],[.09,1.321,.016],[.071,1.269,.012])],true,true).lung=s
    add([...side([.01,1.597,-.011],[.019,1.635,.044],[.043,1.672,.018],[.032,1.674,-.056])],true,true)
    add([hip,...side([.109,.791,.028],[.101,.708,.044],[.093,.61,.039],[.079,.54,.001]),knee],true,true)
    add([...side([.018,1.688,-.025],[.047,1.664,-.049],[.052,1.606,-.023],[.042,1.57,.008],[.042,1.499,-.006]),arch],false,false)
    add([palm,outer],true,true)
    add([palm,inner],true,true)
    for(const finger of fingers)add(finger,true,true,true)
    for(const digit of returns)add(digit,false,true,true)
  }
  return tracks
}
// The planet carries a few short glints on its trade routes. City
// illumination comes directly from the shared pulse and street grid.
export function motion(env,index){
  const scene=new T.Scene(),rng=random(100),lights=[],packets=[]
  const entries=index===4?[...env.tracks,...(env.extras[index]??[])]:[]
  for(const track of entries){
    const points=track.points
    const length=points.length-1,ratio=.38
    const count=Math.ceil(length*ratio/(track.branch?62:37))
    for(let j=0;j<count;j++){
      const color=track.supply?red:ice
      const start=lights.length,s=track.branch?.59:1
      const size=.01*s
      lights.push([V(),color,size*3,.15,1],[V(),ice,size,.77,.3])
      for(let k=1;k<=5;k++)lights.push([V(),color,size*(.85-.09*k),.82-.115*k,.38])
      packets.push({points,length,start,offset:(j+rng()*.42)/count,speed:(.68+rng()*.57)*14*(track.supply?1:.76),size})
    }
  }
  const {position:positions,styleData:glow}=lights.length?sparks(scene,env,lights).geometry.attributes:{}
  positions?.setUsage(T.DynamicDrawUsage)
  glow?.setUsage(T.DynamicDrawUsage)
  const focus=sparks(scene,env,[[V(),red,.27,.39,1],[V(),gold,.23,.35,1]])
  const spot=focus.geometry.attributes.position
  const signal=storySignal(scene,env,hubs)
  let isPulse=false
  return {scene,update(time,selected,age){
    const heartbeat=selected?.name==='pulse'
    if(isPulse!==heartbeat){
      const tint=focus.geometry.attributes.tint
      if(heartbeat)tint.setXYZ(1,.53,.81,1.)
      else tint.setXYZ(1,1.,.86,.38)
      tint.needsUpdate=true
      isPulse=heartbeat
    }
    signal(heartbeat?null:selected,age)
    focus.visible=!!selected
    if(selected){
      const style=focus.geometry.attributes.styleData
      selected.pair.forEach((id,i)=>{
        spot.setXYZ(i,hubs[id].x,hubs[id].y,hubs[id].z)
        const surge=heartbeat?pulse(time,i*.14):.5+.5*Math.cos(age*2.8-i*1.55)
        style.setY(i,(heartbeat?.028+.32*surge:.09+.18*surge)*Math.min(1,age*2))
      })
      style.needsUpdate=true
      spot.needsUpdate=true
    }
    for(const {points,length,start,offset,speed,size} of packets){
      let t=(offset*length+time*speed)%length
      for(let k=0;k<7;k++){
        if(k>1)t=(t+length-size*22)%length
        const i=Math.floor(t),u=t-i,a=points[i],b=points[i+1]
        positions.setXYZ(start+k,a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u)
        // Each strand is open. Dim the tip and its tail where they wrap.
        const fade=T.MathUtils.smoothstep(Math.min(t,length-t),0,Math.min(length*.24,speed*.18))
        glow.setY(start+k,lights[start+k][3]*fade)
      }
    }
    if(positions)positions.needsUpdate=glow.needsUpdate=true
    env.animations[index]?.(time)
  }}
}
