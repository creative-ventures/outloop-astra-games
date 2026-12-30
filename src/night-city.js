import * as T from 'three'
import {surveyGLSL} from './city-view.js'
import {V,rgb,random,mesh,sparks} from './art.js'
import {dusk} from './falloff.js'
import {localColor,beatGLSL,heartOrigin,region} from './physiology.js'
import {boulevards} from './boulevards.js'
import {outskirts} from './outskirts.js'
import {streetPlan,lots} from './city-plan.js'

// Local streets have one address in the vascular network. Keep the actual
// vertex and its travel time so a junction stays connected in profile.
function junctions(tracks){
  // Nearest first along the long axis of the figure. Stop as soon as
  // neither side of the search can improve the 3D distance.
  const supply=[]
  for(const track of tracks)if(track.supply&&!track.digit){
    track.points.forEach((v,i)=>supply.push({v,t:track.origin+track.lengths[i]}))
  }
  supply.sort((a,b)=>a.v.y-b.v.y)
  return p=>{
    let lo=0,hi=supply.length
    while(lo<hi){
      const m=(lo+hi)>>1
      if(supply[m].v.y<p.y)lo=m+1
      else hi=m
    }
    let d=Infinity,source,phase
    for(const direction of [1,-1]){
      for(let k=direction>0?lo:lo-1;k>=0&&k<supply.length;k+=direction){
        const {v,t}=supply[k]
        if((v.y-p.y)**2>d)break
        const gap=p.distanceToSquared(v)
        if(gap<d){
          source=v
          phase=t
          d=gap
        }
      }
    }
    return {source,phase,range:Math.sqrt(d)}
  }
}

// A different survey direction in each neighbourhood, with short blocks,
// terraced rooflines and open courts. Heights and illumination both recede
// in the outskirts. The whole relief uses one opaque, depth-tested pass.
function masonry(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:surveyGLSL+`
      attribute vec4 plan,panel;
      attribute vec2 offset,local;
      varying vec4 pigment,style;
      varying vec2 uv0,roof;
      void main(){
        pigment=plan; style=panel; uv0=offset; roof=local;
        gl_Position=survey(position);
        pigment.a*=1.-.32*smoothstep(1.7,4.35,gl_Position.w);
        pigment.a*=.52+.48*smoothstep(.04,.65,abs(viewMatrix[2].z));
      }`,
    fragmentShader:`
      varying vec4 pigment,style;
      varying vec2 uv0,roof;
      float hash(vec2 p){
        vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
        h+=dot(h,h.yzx+19.19);
        return fract((h.x+h.y)*h.z);
      }
      float pen(float d,float w,float aa){
        return (1.-smoothstep(max(0.,w-aa),w+aa,abs(d)))*min(1.,w/aa);
      }
      void main(){
        // All distances here are in model millimetres. Fade the window
        // pattern into its mean exposure when one texel spans a floor.
        vec2 st=uv0,aa=max(fwidth(st)*.53,vec2(.045));
        float w=style.x,h=style.y,key=style.z,face=style.w;
        vec3 tint=pigment.rgb;
        vec3 lamp=mix(tint,vec3(1.,.845,.62),.23);
        vec3 edge=mix(tint,vec3(.9,.95,1.),.26);
        vec3 col;
        if(face<0.){
          // Distance from the eaves along a triangular fan on each roof.
          float d=st.y;
          float rim=pen(d,.21,aa.y);
          // Project all rooftop panels in the local street grid, independent
          // of the roof triangulation. Fade small details at low zoom.
          vec2 uv=roof+key*7.;
          vec2 grid=uv/vec2(2.8,2.);
          vec2 unit=abs(fract(grid)-.5);
          float panel=hash(floor(grid)+key);
          float vent=1.-smoothstep(.15,.26,max(unit.x,unit.y));
          float resolved=1.-smoothstep(.32,1.15,fwidth(uv.x));
          float base=.082+.125*key;
          float shade=1.-.47*exp(-d*.8);
          col=tint*shade*(base+resolved*(.045*(panel-.5)+.19*step(.74,panel)*vent));
          col+=edge*rim*(.095+.28*key)*(-face);
        }else{
          vec2 uv=st/vec2(1.34,1.56);
          vec2 a=abs(fract(uv)-.5);
          float row=hash(vec2(floor(uv.y),key*29.));
          float fill=step(.51,hash(floor(uv)+key*151.)*.67+.33*row);
          float window=(1.-smoothstep(.21,.36,a.x))*(1.-smoothstep(.095,.28,a.y));
          float distant=smoothstep(.19,.62,max(aa.x,aa.y));
          float pane=mix(window*fill*(.39+.65*row),.12+.12*key,distant);
          float line=pen(min(st.x,w-st.x),.135,aa.x);
          float eave=pen(h-st.y,.21,aa.y);
          float ground=pen(st.y,.3,aa.y);
          float tall=smoothstep(14.,25.,h);
          float stripe=pen(abs(fract(st.x/3.9)-.5)*3.9,.095,aa.x);
          float belt=pen(abs(fract((st.y-h)/8.)-.5)*8.,.14,aa.y);
          col=tint*(.047+.132*face)*(.42+.64*st.y/h);
          col+=edge*(.47*line+.86*eave);
          col+=lamp*(pane*(.93+.72*key)+.55*ground);
          col+=tall*edge*(.41*line+.25*stripe+.36*belt+.18*eave);
        }
        gl_FragColor=vec4(col*pigment.a,1.);
      }`
  })
}

// Store walls and roofs in two batches regardless of the number of lots.
function buildings(){
  const position=[],plan=[],offset=[],panel=[],local=[],indices=[]
  function begin(tint,power,key,base){
    const origin=base[0],axis=base[1].clone().sub(origin)
    axis.z=0
    axis.normalize().multiplyScalar(1000)
    function face(a,b,c,d,top){
      const width=a.distanceTo(b),depth=a.distanceTo(d)
      if(width<.00001||depth<.00001)return
      const light=.49+(.41*(b.y-a.y)-.1*(b.x-a.x))/width
      const facet=top?-(.42+light):light
      const n=position.length/3,m=c===d?3:4
      for(let i=0;i<m;i++){
        const v=i===0?a:i===1?b:i===2?c:d
        position.push(v.x,v.y,v.z)
        const x=v.x-origin.x,y=v.y-origin.y
        local.push(x*axis.x+y*axis.y,y*axis.x-x*axis.y)
        offset.push((i===1||i===2?width:0)*1000,i<2?0:depth*1000)
        panel.push(width*1000,depth*1000,key,facet)
        plan.push(tint.r,tint.g,tint.b,power)
      }
      indices.push(n,n+1,n+2)
      if(m===4)indices.push(n,n+2,n+3)
    }
    function band(lo,hi,top=false){
      for(let i=0;i<lo.length;i++){
        const j=(i+1)%lo.length
        face(lo[i],lo[j],hi[j],hi[i],top)
      }
    }
    return {face,band}
  }
  function finish(scene,material,name){
    const blocks=new T.BufferGeometry()
    for(const [k,data,n] of [['position',position,3],['plan',plan,4],['offset',offset,2],['panel',panel,4],['local',local,2]])
      blocks.setAttribute(k,new T.Float32BufferAttribute(data,n))
    blocks.setIndex(indices)
    mesh(scene,blocks,material).name=name
  }
  return {begin,finish}
}

export function city(env,scene,dynamic){
  const {shade,elevation:ground}=dusk(env)
  const [hx,hy,hz]=heartOrigin
  const elevation=(x,y)=>T.MathUtils.lerp(hz,ground(x,y),
    T.MathUtils.smoothstep(Math.hypot(x-hx,y-hy),.008,.079))
  const rand=random(1324),parcel=random(813),connect=junctions(env.tracks)
  const blocks=buildings(),homes=buildings()
  const streets=[],ink=[],lights=[],flow=[],tints=[],arrival=[],junction=[]
  const rise=V(0,0,1)
  const neutral=rgb(0xe4e5e3),sodium=rgb(0xffdc9e)
  const zones=[
    [0,1.644,.049],[-.08,1.325,.05],[.093,1.331,.041],[hx,hy,.045],
    [-.055,1.182,.046],[.072,1.185,.033],[.012,1.005,.047],
    [-.061,1.096,.027],[.067,1.112,.027]
  ]
  function proximity(x,y){
    let d=Infinity
    for(const [px,py,r] of zones)d=Math.min(d,((x-px)**2+(y-py)**2)/(r*r))
    return d
  }
  const axes=boulevards(scene,elevation,shade,(x,y)=>1-T.MathUtils.smoothstep(proximity(x,y),1.2,4.6))
  function road(a,b,col,strength){
    streets.push(a.x,a.y,a.z,b.x,b.y,b.z)
    ink.push(col.r,col.g,col.b,strength,col.r,col.g,col.b,strength)
  }
  function relay(a,b,col,phase,gain,onArtery=false){
    junction.push(+onArtery,0)
    flow.push(...a,...b)
    tints.push(...col,gain,...col,gain)
    const end=phase+a.distanceTo(b)
    arrival.push(phase,end)
    return end
  }
  function cottage(base,h,tint,power,key){
    const {band,face}=homes.begin(tint,power,key,base)
    const eaves=base.map(p=>p.clone().addScaledVector(rise,h))
    band(base,eaves)
    const ridge=(a,b)=>a.clone().lerp(b,.5).addScaledVector(rise,h*.51)
    const [a,b,c,d]=eaves,left=ridge(a,d),right=ridge(b,c)
    face(a,b,right,left,true)
    face(c,d,left,right,true)
    face(b,c,right,right,true)
    face(d,a,left,left,true)
    road(left,right,tint,power*.56)
    for(const [p,r] of [[a,left],[d,left],[b,right],[c,right]])road(p,r,tint,power*.4)
  }
  const land=outskirts(scene,shade,road,lights,cottage)
  function plot(corners){
    let x=0,y=0,area=0
    for(let i=0;i<corners.length;i++){
      const a=corners[i],b=corners[(i+1)%corners.length]
      x+=a.x;y+=a.y
      area+=a.x*b.y-a.y*b.x
    }
    x/=corners.length;y/=corners.length
    const light=shade(x,y)
    if(area<.000035||light<.001)return
    const centre=V(x,y,elevation(x,y))
    const border=corners.map(v=>V(v.x,v.y,elevation(v.x,v.y)))
    const distance=proximity(x,y)
    const focus=Math.max(0,1-distance)
    const density=region(x,y)?1-T.MathUtils.smoothstep(distance,.83,3.8):0
    if(rand()>=density){
      land.plot(border,centre,light,density)
      return
    }
    const colour=rgb(localColor(centre,0xd4e0ea)).lerp(sodium,.43)
    // The survey leaves a narrow gap between adjacent blocks. The two
    // kerbs have one light footprint at normal viewing distance.
    for(let i=0;i<border.length;i++){
      const a=border[i],b=border[(i+1)%border.length]
      const strength=light*(.67+.34*focus)*(.33+.32*parcel())
      road(a,b,colour,strength*.19)
      if(a.distanceTo(b)>.008){
        lights.push([a,0xffdc9e,.013,.21*strength,1])
        if(parcel()<.42)lights.push([a,0xffebbe,.0034,.87*strength,.42])
      }
    }
    const parts=lots(border,parcel)
    for(const part of parts)build(part,focus,density,light)
  }
  function build(border,focus,density,light){
    const centre=V()
    let area=0
    for(let i=0;i<border.length;i++){
      const a=border[i],b=border[(i+1)%border.length]
      centre.add(a)
      area+=a.x*b.y-a.y*b.x
    }
    centre.divideScalar(border.length)
    const {x,y}=centre
    const {source,phase,range}=connect(centre)
    // Set back the facades next to an artery. All trunk lighting is drawn
    // directly by circulation.js. No duplicate roads on the outer skin.
    const clearance=T.MathUtils.smoothstep(range,.003,.021)
    const color=localColor({x,y},0xd4e0ea)
    const tint=rgb(color).lerp(neutral,.08+.15*rand())
    const lamp=tint.clone().lerp(sodium,.14+.36*rand())
    const key=rand(),power=light*(.52+.69*focus+.56*light)*(.56+.44*clearance)
    const size=Math.sqrt(area*.5)
    // The highest roofs grow in clusters in the coloured centres. Narrow
    // them as they rise so the street grid and the pulse stay visible.
    const tower=focus>.19&&size>.006&&key>.74-.37*focus
    const height=tower ? .029+.037*focus*key+.011*rand() :
      Math.min(.027,size*(.21+.68*key**3+focus*(.48+rand()*.46)))
    const wallHeight=height*(.73+.27*clearance)*(.16+.84*light)*(.59+.41*density)
    const footprint=tower ? .73+.15*rand() : .61+.29*rand()
    const base=border.map(v=>v.clone().lerp(centre,1-footprint))
    const inset=(pts,k,h)=>pts.map(p=>p.clone().lerp(centre,k).addScaledVector(rise,h))
    // Use real parapets, inner facades and setbacks on different plots.
    // The podium meets the exact footprint of its upper storey.
    const {band}=blocks.begin(tint,power,key,base)
    const stepped=tower||wallHeight>.009&&rand()<.52
    const court=!stepped&&size>.007&&rand()<.46
    const podium=stepped?wallHeight*(tower ? .19 : .56):wallHeight
    const peak=tower?wallHeight+.003+.004*key:wallHeight
    let roof=inset(base,0,podium)
    if(light>.085)band(base,roof)
    if(stepped){
      const setback=tower ? .18+.24*rand() : .19
      const upper=inset(base,setback,podium)
      band(roof,upper,true)
      roof=inset(base,setback,wallHeight)
      band(upper,roof)
      if(tower){
        const crown=inset(base,setback+.12,wallHeight)
        band(roof,crown,true)
        roof=inset(base,setback+.12,peak)
        band(crown,roof)
        for(let i=0;i<roof.length;i++){
          road(roof[i],roof[(i+1)%roof.length],neutral,.37*power)
          road(upper[i],crown[i],tint,.09*power)
        }
      }
    }
    if(court&&light>.16){
      const setback=.48+.19*rand()
      const inner=inset(base,setback,wallHeight)
      band(roof,inner,true)
      band(inner,inset(base,setback,0))
    }else{
      const apex=centre.clone().addScaledVector(rise,peak)
      band(roof,roof.map(()=>apex),true)
    }
    if(light<.045)return
    if(rand()<.43){
      const q=border[0]
      lights.push([q,color,.015,power*.088,1])
    }
    if((tower||key>.63)&&light>.2){
      const cornice=roof[0]
      lights.push([cornice,color,.024,power*.104,1],[cornice,0xffeed9,.005,power*.56,.53])
    }
    if(tower||rand()<.22+focus*.36){
      // A street follows the supplying vessel's beat into a courtyard.
      const a=border[0],b=border[1]
      const start=range<.055&&key>.6?relay(source,a,lamp,phase,power*.16,true):phase+source.distanceTo(a)
      const t=relay(a,b,lamp,start,power*.41)
      const end=relay(b,roof[1],tint,t,power*.29)
      relay(roof[1],roof[2],tint,end,power*.4)
    }
  }
  streetPlan(shade,plot,axes.street)
  axes.finish()
  land.finish()
  const material=masonry()
  blocks.finish(scene,material,'Night atlas')
  homes.finish(scene,material,'Suburban homes')
  // Locally illuminated avenues stay below the pulsing vascular network.
  function lanes(group,name,points,colour,distances){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('ink',new T.Float32BufferAttribute(colour,4))
    if(distances){
      g.setAttribute('arrival',new T.Float32BufferAttribute(distances,1))
      g.setAttribute('junction',new T.Float32BufferAttribute(junction,1))
    }
    const mat=new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      uniforms:distances?{time:{value:0}}:{},
      vertexShader:surveyGLSL+(distances?beatGLSL+'uniform float time; attribute float arrival,junction;':'')+`
        attribute vec4 ink;
        varying vec3 colour;
        void main(){
          colour=ink.rgb*ink.a;
          ${distances?'colour*=heartbeat(time,arrival);':''}
          // A feeder starts on the actual vessel and ends on the survey.
          gl_Position=${distances?'junction>.5?projectionMatrix*modelViewMatrix*vec4(position,1.):':''}survey(position);
          colour*=1.-.53*smoothstep(1.7,4.35,gl_Position.w);
          colour*=.16+.84*smoothstep(0.,.61,abs(viewMatrix[2].z));
        }`,
      fragmentShader:'varying vec3 colour;void main(){gl_FragColor=vec4(colour,1.);}'
    })
    const obj=new T.LineSegments(g,mat)
    obj.name=name
    group.add(obj)
  }
  lanes(scene,'Local streets',streets,ink)
  lanes(dynamic,'District wave',flow,tints,arrival)
  const lamps=sparks(scene,env,lights,3).material
  // Seen edge-on, a whole street of light pools projects onto one pixel.
  lamps.vertexShader=surveyGLSL+lamps.vertexShader
    .replace('gl_Position=projectionMatrix*mv;', 'gl_Position=survey(position);')
    .replace('blur=styleData.z;', 'c*=.022+.978*smoothstep(0.,.65,abs(viewMatrix[2].z)); blur=styleData.z;')
}
