import * as T from 'three'
import {surveyGLSL} from './city-view.js'
import {V,rgb,random,mesh} from './art.js'

// Large dark plots, interspersed with small groups of houses on one frontage.
// The furrows follow the long edge of each plot, in the same measured space
// as its boundary. Resolve them only when the camera is close enough.
export function outskirts(scene,shade,road,lights,home){
  const rand=random(7209)
  const ground=[],colour=[],grain=[],layout=[]
  const straw=rgb(0xdec38b),willow=rgb(0x739c82),pearl=rgb(0xc3cfce)
  const houses=[0xffdca9,0xc0cfd1,0xe5dfcf,0xffe6c1].map(rgb)
  function plot(border,centre,light,density){
    let edge=0,span=0
    for(let i=0;i<border.length;i++){
      const length=border[i].distanceToSquared(border[(i+1)%border.length])
      if(length>span){span=length;edge=i}
    }
    const a=border[edge],b=border[(edge+1)%border.length]
    const len=Math.hypot(b.x-a.x,b.y-a.y)
    if(len<.001)return
    const u=V((b.x-a.x)/len,(b.y-a.y)/len,0)
    const v=V(-u.y,u.x,0)
    const across=centre.clone().sub(a).dot(v)
    const tint=willow.clone().lerp(straw,rand()**1.8).lerp(pearl,rand()*.32)
    const key=rand(),spacing=.0021+.0024*rand()
    const strength=.79+.51*rand()

    // Both the frontage lights and the gardens use the actual gate spacing.
    // Leave broad strips of land unbuilt between hamlets.
    const {x,y}=centre
    const settlement=.5+.24*Math.cos(54*x+37*y)+.21*Math.sin(92*x-64*y)
    const occupied=len>=.012&&across>=.004&&settlement+.37*density+.25*rand()>=.73
    const plots=Math.min(5,Math.floor(len/.009))
    const count=occupied?Math.max(1,Math.round(plots*(.26+.73*rand()))):0
    const pitch=Math.min(.012,len/(count+1))
    const start=(len-pitch*(count+1))*key
    for(let i=0;i<border.length;i++){
      const s=border[i],t=border[(i+1)%border.length]
      const w=Math.hypot(t.x-s.x,t.y-s.y)
      if(w<.00001)continue
      const depth=Math.abs((centre.x-s.x)*(t.y-s.y)-(centre.y-s.y)*(t.x-s.x))/w
      for(const p of [s,t,centre]){
        ground.push(p.x,p.y,p.z-.0004)
        colour.push(tint.r,tint.g,tint.b,shade(p.x,p.y)**.86*strength)
        const dx=p.x-a.x,dy=p.y-a.y
        layout.push(1000*(dx*u.x+dy*u.y-start),1000*(dx*v.x+dy*v.y),1000*pitch,count)
        grain.push((dx*v.x+dy*v.y)/spacing,(dx*u.x+dy*u.y)*55,p===centre?depth*1000:0,key)
      }
    }

    if(!occupied)return
    const roadTint=pearl.clone().lerp(straw,.44)
    road(a,b,roadTint,light*(.55+.58*rand()))
    const front=a.clone().lerp(b,.5)
    const along=(x-a.x)*u.x+(y-a.y)*u.y
    u.z=(b.z-a.z)/len
    v.z=(centre.z-a.z-along*u.z)/across
    for(let j=0;j<count;j++){
      const lane=a.clone().addScaledVector(u,start+pitch*(j+1))
      const q=lane.clone().lerp(centre,Math.min(.62,(.0034+rand()*.0032)/across))
      // Interpolating on the same triangle as the field keeps the houses
      // on its slope when seen from the side.
      const width=Math.min(.0029+.0014*rand(),.33*len/(count+1))
      const depth=.00195+rand()*.00086
      const h=.0016+rand()*.00155
      const base=[]
      for(const [i,k] of [[-1,-1],[1,-1],[1,1],[-1,1]])
        base.push(q.clone().addScaledVector(u,i*width).addScaledVector(v,k*depth))
      const tint=houses[Math.floor(rand()*houses.length)]
      const gain=shade(q.x,q.y)**.9*(.86+.58*rand())
      home(base,h,tint,gain,rand())
      if(gain<.045)continue
      road(lane,q,roadTint,gain*.52)
      if(j%2===0){
        const lamp=gain*light**.45*(.51+.43*key)
        lights.push([lane,0xffcf96,.013,.21*lamp,1],[lane,0xffedc2,.0033,.72*lamp,.56])
      }
    }
    if(light>.12)lights.push([front,0xffcd86,.031,light**1.5*.039,1])
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(ground,3))
    geo.setAttribute('pigment',new T.Float32BufferAttribute(colour,4))
    geo.setAttribute('grain',new T.Float32BufferAttribute(grain,4))
    geo.setAttribute('parcel',new T.Float32BufferAttribute(layout,4))
    const material=new T.ShaderMaterial({
      side:T.DoubleSide,
      vertexShader:surveyGLSL+`
        attribute vec4 grain,pigment,parcel;
        varying vec4 lines,ink,lot;
        void main(){
          ink=pigment; lines=grain; lot=parcel;
          gl_Position=survey(position);
        }`,
      fragmentShader:`
        varying vec4 lines,ink,lot;
        float hash(vec2 p){
          vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
          q+=dot(q,q.yzx+19.19);
          return fract((q.x+q.y)*q.z);
        }
        void main(){
          float d=lines.z,key=lines.w;
          float kind=fract(key*47.37);
          vec2 uv=lot.xy;
          float px=max(.04,max(fwidth(uv.x),fwidth(uv.y)));
          float closeUp=1.-smoothstep(.38,1.64,px);
          float fine=1.-smoothstep(.2,.82,px);
          float margin=1.-smoothstep(.03,.38+fwidth(d)*.61,d);
          float hedge=exp(-d*.88);
          float path=(.21*margin+.065*hedge)*(.47+key);
          float seed=key*31.;
          float t=lines.x+.13*sin(lines.y*1.6+seed);
          float detail=1.-smoothstep(.24,.91,fwidth(t));
          float rows=.5+.5*cos(t*6.283185);
          float crop=.037+.116*key+.063*detail*rows;

          // A headland runs around each sown area. Paired tractor tracks
          // interrupt the furrows. Only show them if resolvable.
          float track=abs(abs(fract((t+seed)/3.3)-.5)*3.3-.18);
          float furrow=1.-smoothstep(.025,.11+.14*px,track);
          crop*=1.-.52*furrow*fine*smoothstep(1.,3.,d);
          crop+=.034*closeUp*exp(-abs(d-1.6)*2.);
          vec3 colour=ink.rgb*crop;
          vec2 clump=uv*.77+seed;
          float scatter=hash(floor(clump));
          colour*=1.+(scatter-.5)*.49*fine;

          // Shift the rows of an orchard slightly. Dark crowns have a
          // single lit rim and a short shadow on the ground.
          if(kind<.32){
            vec2 grid=vec2(uv.x*.351,t)+seed;
            vec2 p=fract(grid)-.5;
            float radius=.21+.15*hash(floor(grid));
            float crown=1.-smoothstep(radius-.1,radius+.09,length(p));
            float shadow=1.-smoothstep(.15,.43,length(p-vec2(.11,-.13)));
            vec3 leaves=vec3(.11,.164,.109)*(.72+.58*key)*(.87-p.x+p.y);
            float fade=closeUp*smoothstep(.6,2.4,d);
            colour=mix(colour*(1.-.63*fade*shadow),leaves,crown*fade);
          }
          // Narrow boundary trees and mottled hedges alongside open plots.
          float canopy=1.-smoothstep(.34,1.47,abs(d-1.)+.46*scatter);
          colour=mix(colour,vec3(.09,.145,.116)*(.38+scatter),
                     canopy*closeUp*smoothstep(.31,.67,kind));

          if(lot.w>.5){
            float bay=uv.x/lot.z;
            float gate=clamp(floor(bay+.5),1.,lot.w);
            vec2 delta=uv-vec2(gate*lot.z,0.);
            float garden=1.-smoothstep(.39,.5,abs(bay-gate));
            garden*=1.-smoothstep(6.6,8.5,uv.y);
            colour=mix(colour,vec3(.083,.127,.1)*(.68+.56*hash(vec2(gate,seed))),garden*.78);
            float fence=1.-smoothstep(.12,.25+px*.57,abs(delta.x)-lot.z*.43);
            colour+=vec3(.12,.143,.12)*garden*(1.-fence)*closeUp;
            float lamp=exp(-dot(delta,delta)*.18);
            colour+=vec3(1.,.75,.49)*lamp*(.13+.14*key)*closeUp;
          }
          gl_FragColor=vec4((colour+vec3(.85,.89,.84)*path)*ink.a,1.);
        }`
    })
    mesh(scene,geo,material).name='Cultivated fields'
  }
  return {plot,finish}
}
