import * as T from 'three'
import {transit} from './transit.js'
import {organLight} from './illumination.js'
import {clavicleGLSL,beatGLSL,rate,delayPerMetre,heartOrigin} from './physiology.js'
import {waves,waveGeometry} from './waves.js'
import {V,TAU,random,mesh} from './art.js'

// One anatomical curve and cross section per sample, shared by every
// material. Only thickness and light change during a layer transition.
export function conduitGeometry(env,light){
  const rand=random(9145),vertices=[],normals=[],sections=[],level=[],indices=[]
  const steps=10,side=V(),up=V(),tangent=V()
  function loft(points,supply,width,distance,taper,order){
    const base=vertices.length/3,stop=points.length-1
    let along=distance
    for(let i=0;i<=stop;i++){
      const p=points[i],u=i/stop
      if(i)along+=(order>1&&!supply?-1:1)*p.distanceTo(points[i-1])
      tangent.subVectors(points[Math.min(i+1,stop)],points[Math.max(0,i-1)]).normalize()
      side.set(-tangent.y,tangent.x,0).normalize()
      up.crossVectors(tangent,side).normalize()
      const cerebral=T.MathUtils.smoothstep(p.y,1.5,1.69)
      const radius=width*(1-.74*cerebral)*(1-taper*u)*(.98+.044*Math.sin(along*59))
      light?.append(points,i,along,radius,supply,order)
      for(let j=0;j<steps;j++){
        const a=j*TAU/steps,x=Math.cos(a),y=Math.sin(a)
        vertices.push(...p)
        normals.push(side.x*x+up.x*y,side.y*x+up.y*y,up.z*y)
        sections.push(along,radius,x)
        level.push(+supply,order)
        if(i===stop)continue
        const k=base+i*steps+j,l=base+i*steps+(j+1)%steps
        indices.push(k,l,k+steps,l,l+steps,k+steps)
      }
    }
    return along
  }
  // Daughter branches inherit the parent's pressure phase. As in the
  // larger trunks, the same sampled curve becomes a street at city scale.
  function fork(root,angle,span,width,supply,depth,along){
    let end
    for(let t=0;t<4;t++){
      const x=root.x+Math.cos(angle)*span,y=root.y+Math.sin(angle)*span
      if(env.inside(x,y)){
        end=V(x,y,.44*root.z+.56*env.depth(x,y,.16+.71*rand()))
        break
      }
      angle-=.3
      span*=.75
    }
    if(!end||span<.007)return
    const mid=root.clone().lerp(end,.51)
    const curl=(rand()-.5)*span*.39
    mid.x+=curl*Math.sin(angle);mid.y-=curl*Math.cos(angle)
    mid.z+=span*.23*(rand()-.5)
    const pts=new T.CatmullRomCurve3([root,mid,end]).getPoints(depth===2?12:7)
    // Keep the entire fork inside the tissue, including the back of a hand
    // seen in profile. A midpoint can leave a concave limb even if both
    // endpoints project inside its outline.
    for(const p of pts){
      const margin=width+.0018
      let min=-Infinity,max=Infinity
      for(let k=0;k<8;k++){
        const x=p.x+Math.cos(k*TAU/8)*margin,y=p.y+Math.sin(k*TAU/8)*margin
        if(!env.inside(x,y))return
        min=Math.max(min,env.depth(x,y,0)+margin)
        max=Math.min(max,env.depth(x,y,1)-margin)
      }
      if(max<min)return
      if(p===pts[0]){
        if(p.z<min||p.z>max)return
      }else p.z=T.MathUtils.clamp(p.z,min,max)
    }
    end=pts.at(-1)
    const d=loft(pts,supply,width,along,depth===2?.52:.94,depth===2?2:3)
    if(depth===1)return
    for(const dir of [-1,1])fork(end,angle+dir*(.25+rand()*.61),
      span*(.31+.46*rand()),width*.54,supply,1,d)
  }
  for(const [k,{points,supply,branch,digit,origin}] of env.tracks.entries()){
    const width=digit&&!supply?.00084:k===0?.00485:branch?.00123:supply?.00298:.00256
    const taper=digit?(supply?.88:-.15):branch?.57:supply?.48:.23
    loft(points,supply,width,origin,taper,branch?1:0)
    if(branch)continue
    let along=origin,next=.024+.053*rand()
    for(let i=1;i<points.length-2;i++){
      const p=points[i]
      along+=p.distanceTo(points[i-1])
      if(along-origin<next||Math.abs(p.x)>.21&&p.y<.91)continue
      next+=.029+.035*rand()
      const dir=points[i+1].clone().sub(points[i-1])
      const angle=Math.atan2(dir.y,dir.x)+(rand()<.5?1:-1)*(.5+rand()*.86)
      fork(p,angle,.029+rand()*.058,width*.41,supply,2,along)
    }
  }
  const geo=new T.BufferGeometry()
  for(const [name,data,size] of [['position',vertices,3],
    ['normal',normals,3],['section',sections,3],['story',level,2]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  geo.setIndex(indices)
  return geo
}

// Exposure, streetlight material, pulse strength.
const profiles=[
  [.70,0,1.04],[.69,0,1.04],[.78,0,.85],[.70,1,.85],
  [.68,.86,.84],[.59,0,1.04],[.63,0,1.04]
].map(v=>new T.Vector3(...v))
// Bond, membrane, stellar dust and cosmic filament contributions.
const features=[0,1,-1,-1,-1,2,3].map(i=>new T.Vector4(+(i===0),+(i===1),+(i===2),+(i===3)))
export function circulation(env,index){
  const scene=new T.Scene()
  const profile=profiles[index].clone(),from=profile.clone()
  const detail=features[index].clone(),prior=detail.clone(),light=waveGeometry()
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{time:{value:0},profile:{value:profile},detail:{value:detail},pixel:env.pixel},
    vertexShader:clavicleGLSL+beatGLSL+`
    uniform vec3 profile;
    uniform vec4 detail;
    uniform float time,pixel;
    attribute vec2 story;
    attribute vec3 section;
    varying vec3 N; varying vec2 info;
    varying vec3 flow;
    varying float level,attenuation;
    void main(){
      float pressure=heartbeat(time,section.x);
      float width=1.-.34*profile.y+dot(detail,vec4(-.47,-.15,-.51,-.4));
      float size=section.y*width*(1.+pressure*profile.z*.28);
      float head=smoothstep(1.46,1.67,position.y);
      float heart=1.-smoothstep(.015,.071,distance(position,vec3(${heartOrigin})));
      attenuation=(1.-.44*head-.47*heart)*clavicleGain(position,detail.xy);
      float ppm=pixel/max(.01,-(modelViewMatrix*vec4(position,1.)).z);
      float r=max(size,.74/ppm);
      vec4 mv=modelViewMatrix*vec4(position+normal*r,1.);
      gl_Position=projectionMatrix*mv;
      N=normalMatrix*normal;
      level=clamp(size*ppm*1.34,.19,1.);
      flow=vec3(section.x,section.z,pressure);
      info=story;
    }`,
    fragmentShader:`
    uniform float time;
    uniform vec3 profile;
    uniform vec4 detail;
    varying vec3 N; varying vec2 info;
    varying vec3 flow;
    varying float level,attenuation;
    void main(){
      float u=flow.x,s=flow.y,artery=info.x,road=profile.y;
      float capillary=smoothstep(.35,2.7,info.y);
      vec3 n=normalize(N);
      float rim=pow(1.-clamp(abs(n.z),0.,1.),1.4);
      float shine=pow(max(0.,dot(n,normalize(vec3(-.6,.6,.51)))),8.);
      // Textured materials for the macroscopic scales.
      float speed=.098+.043*artery;
      float pos=u-speed*time-.0031*sin(6.2831853*(time*${rate}-.03-u*${delayPerMetre}));
      float streak=.5+.5*sin(87.*pos+s*2.7+sin(54.*u));
      float wisp=.5+.5*cos(pos*250.+s*4.3+2.*sin(pos*73.));
      float wave=flow.z*(.11+.89*artery)*profile.z;
      float surge=streak*streak*(.37+.39*wisp)+wave;
      vec3 red=vec3(1.,.425,.034),silver=vec3(.04,.67,1.);
      vec3 col=mix(silver,red,artery);
      float fiber=pow(wisp,4.)*streak;
      vec3 vein=col*(.33+.36*rim+.63*surge+.31*fiber);
      vein+=col*pow(streak,5.)*wave*.65;
      vein+=vec3(.91,.935,.96)*(.22*shine+.21*rim+.22*wave+.15*fiber);
      // A street is a wash of sodium light. Leave its centre clear of
      // lane paint and show only a narrow glint in the direction of flow.
      vec3 street=mix(vec3(.08,.72,1.),vec3(1.,.48,.06),artery);
      street*=.48+.31*streak+.58*wave+.39*(1.-s*s);
      street+=vec3(.92,.8,.67)*(.21+.37*wave)*exp(-s*s*19.);
      vec3 pearl=mix(vec3(.74,.85,.96),vec3(1.,.89,.71),artery);
      float pore=pow(.5+.5*cos(491.*pos+2.*s),4.);
      vec3 current=mix(pearl,col,.44)*(.49+.2*rim+.31*streak+.37*pore);
      vein=mix(vein,current,detail.z+detail.w);
      // The microscopic wall reflects light along its length. Pulse is
      // the sole travelling change in opacity, including a partial blend.
      float micro=detail.x+detail.y;
      float pressure=flow.z*(.39+.61*artery);
      vec3 glass=mix(col,pearl,.12+.32*detail.x);
      vec3 lumen=glass*(.39+.42*rim+.24*pressure)+pearl*(.096*shine+.075*rim);
      vec3 pigment=mix(mix(vein,street,road),lumen,micro);
      float coverage=mix(.79+.27*rim+.11*surge+.12*road,.68+.28*rim+.16*pressure,micro);
      float exposure=profile.x*attenuation*(1.-.17*capillary)*level;
      gl_FragColor=vec4(pigment,min(1.,exposure*coverage));
    }`
  })
  mesh(scene,conduitGeometry(env,light),mat).frustumCulled=false
  const underlay=waves(scene,light.finish(),mat.uniforms)
  const travel=transit(env,scene)
  const zones=organLight(env,scene)
  const gain=[1.38,1.24,0,1.18,1.50,1.68,1.65]
  let brightness=gain[index],last=brightness
  const occupied=i=>+(i===2)
  let weight=occupied(index),start=weight
  return {scene,begin(){from.copy(profile);prior.copy(detail);start=weight;last=brightness},update(time,i,amount){
    profile.lerpVectors(from,profiles[i],amount)
    underlay.visible=profile.y>.001
    detail.lerpVectors(prior,features[i],amount)
    weight=T.MathUtils.lerp(start,occupied(i),amount)
    travel(time,weight)
    brightness=T.MathUtils.lerp(last,gain[i],amount)
    zones(time,brightness)
    mat.uniforms.time.value=time
  }}
}
