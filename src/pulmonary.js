import * as T from 'three'
import {V,matrix,instances,mesh,random} from './art.js'
import {rate,delayPerMetre,beatGLSL} from './physiology.js'
import {waveGeometry} from './waves.js'
import {erythrocyte} from './transit.js'

// Small exchange paths branch between actual samples of the shared lung
// vessels. The same seed, curve and transit phase survive a scale change.
function passages(tracks){
  const paths=[]
  for(const s of [-1,1]){
    const supply=tracks.find(t=>t.lung===s&&t.supply)
    const drain=tracks.find(t=>t.lung===s&&!t.supply)
    const index=(track,progress)=>Math.round((track.points.length-1)*progress)
    const point=(x,y,z)=>V(s*x,y,z)
    const bend=(start,end,b,c)=>{
      const i=index(supply,start)
      const curve=new T.CubicBezierCurve3(supply.points[i],b,c,drain.points[index(drain,end)])
      paths.push({curve,origin:supply.origin+supply.lengths[i]})
    }
    bend(.52,.38,point(.057,1.396,.055),point(.106,1.389,.031))
    bend(.62,.49,point(.129,1.383,.012),point(.139,1.307,.047))
    bend(.66,.53,point(.058,1.366,.069),point(.105,1.308,.086))
    bend(.79,.62,point(.141,1.311,.038),point(.128,1.252,.017))
    bend(.91,.67,point(.099,1.299,.079),point(.115,1.231,.043))
    bend(1,.74,point(.048,1.261,.059),point(.088,1.206,.037))
  }
  return paths
}

// A transparent wall just wider than a cell. It uses the same sampling
// and pulse delay as the feeder, with a much fainter trace at atomic scale.
function capillaries(env,dynamic,paths,cell){
  const walls=waveGeometry()
  for(const {curve,origin} of paths){
    const points=curve.getSpacedPoints(52)
    const step=curve.getLength()/(points.length-1)
    points.forEach((_,i)=>walls.append(points,i,origin+i*step,.00255,true,1))
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{time:{value:0},pixel:env.pixel},
    vertexShader:beatGLSL+`
      uniform float time,pixel;
      attribute vec3 prop,axis;
      varying vec3 wall;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vec2 dir=(mat3(modelViewMatrix)*axis).xy;
        float pulse=heartbeat(time,prop.x);
        float px=max(.01,-mv.z)/pixel;
        float r=abs(prop.y)*(1.+.12*pulse);
        wall=vec3(sign(prop.y),pulse,min(1.,r/px));
        mv.xy+=vec2(-dir.y,dir.x)/max(.000001,length(dir))*wall.x*max(r,px)*1.3;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 wall;
      void main(){
        float x=abs(wall.x);
        float rim=exp(-pow(abs(x-.74)*6.,2.));
        float body=1.-smoothstep(.59,1.,x);
        vec3 c=mix(vec3(.32,.43,.49),vec3(.88,.96,1.),rim);
        float opacity=${cell?'.19*body+.39*rim':'.06*body+.17*rim'};
        gl_FragColor=vec4(c,opacity*(.78+.45*wall.y)*wall.z);
      }`
  })
  mesh(dynamic,walls.finish(),mat,5).name='Pulmonary capillaries'
}

// Invert arc length at quarter points. Flow accelerates after the systolic
// crest without ever reversing direction or snapping at a circuit boundary.
const transport=beatGLSL+`
  uniform float time;
  attribute vec4 first,second,exitNode,travel;
  vec3 curve(float u){
    vec3 a=mix(instanceMatrix[3].xyz,first.xyz,u);
    vec3 b=mix(first.xyz,second.xyz,u);
    vec3 c=mix(second.xyz,exitNode.xyz,u);
    return mix(mix(a,b,u),mix(b,c,u),u);
  }
  float parameter(float fraction){
    // Piecewise Hermite interpolation with harmonic mean slopes keeps
    // speed continuous through the knots, even on the tightest bends.
    vec4 delta=vec4(travel.xyz,1.)-vec4(0.,travel.xyz);
    vec3 slope=2.*delta.xyz*delta.yzw/(delta.xyz+delta.yzw);
    vec4 t=clamp(4.*fraction-vec4(0.,1.,2.,3.),0.,1.);
    vec4 a=vec4(delta.x,slope),b=vec4(slope,delta.w);
    return dot(t*t*(3.-2.*t),delta)+dot(t*(1.-t),a*(1.-t)-b*t);
  }
  float progress(){
    float phase=6.2831853*(time*${rate}-.03-exitNode.w*${delayPerMetre});
    float advance=time+.091*(sin(phase)+.17*sin(2.*phase));
    return fract(first.w+advance*second.w/travel.w);
  }
  float gate(float f){
    return smoothstep(0.,.12,min(f,1.-f));
  }
`

function carriers(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:transport+`
      varying vec3 N;
      varying vec2 lighting;
      void main(){
        float f=progress(),u=parameter(f);
        vec3 tangent=normalize(curve(u+.004)-curve(u-.004));
        // Frame relative to the branch plane, including depth-wise turns.
        vec3 plane=cross(second.xyz-instanceMatrix[3].xyz,exitNode.xyz-first.xyz);
        vec3 right=normalize(cross(tangent,plane));
        vec3 up=cross(tangent,right);
        float roll=first.w*22.+time*1.52+u*3.3;
        float angle=.45+1.01*sin(roll);
        mat3 basis=mat3(tangent,right*cos(angle)+up*sin(angle),up*cos(angle)-right*sin(angle));
        float pressure=heartbeat(time,exitNode.w+f*travel.w);
        vec3 shape=position;
        shape.y*=1.-.17*pressure;
        shape.x*=1.+.12*pressure;
        shape.z+=.17*(shape.x*shape.x-.41)*sin(roll);
        vec3 p=curve(u)+basis*(shape*instanceMatrix[0].x);
        N=normalMatrix*basis*normal;
        lighting=vec2(gate(f),smoothstep(.24,.75,f)+.22*pressure);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 N;
      varying vec2 lighting;
      void main(){
        vec3 n=normalize(N);
        float rim=pow(1.-clamp(abs(n.z),0.,1.),1.8);
        float light=max(0.,dot(n,normalize(vec3(-.46,.58,.68))));
        vec3 red=mix(vec3(.58,.18,.21),vec3(.99,.31,.23),lighting.y);
        vec3 pigment=red*(.59+.47*light)+vec3(1.,.72,.59)*(.37*rim+.53*pow(light,8.));
        gl_FragColor=vec4(pigment,lighting.x*(.72+.21*rim));
      }`
  })
}

// A curved ribbon follows the local tangent at each sample. Oxygen is
// visible as two strands that converge as the molecule joins the carrier.
function exchange(cell){
  return new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    forceSinglePass:true,uniforms:{time:{value:0}},
    vertexShader:transport+`
      varying vec4 trace;
      void main(){
        float f=progress(),tail=1.-uv.y;
        float d=f+(.0027-tail*${cell?'.011':'.018'})/travel.w;
        float u=parameter(d);
        vec4 mv=modelViewMatrix*vec4(curve(u),1.);
        vec3 axis=mat3(modelViewMatrix)*(curve(u+.004)-curve(u-.004));
        vec2 lateral=vec2(-axis.y,axis.x)/max(.000001,length(axis.xy));
        float side=2.*uv.x-1.;
        mv.xy+=lateral*side*.0048;
        float pulse=heartbeat(time,exitNode.w+travel.w*f);
        trace=vec4(side,tail,gate(f)*gate(d)*(.74+.46*pulse),time*2.7+first.w*47.+u*4.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec4 trace;
      void main(){
        float x=trace.x,u=trace.y;
        float edge=1.-x*x;
        float fade=smoothstep(0.,.16,u)*(1.-smoothstep(.21,1.,u));
        ${cell?`
        vec3 glow=vec3(1.,.25,.18)*(.19*exp(-x*x*4.2)+.32*exp(-x*x*35.));
        `:`
        float spread=.29*sin(u*6.1+trace.w)*smoothstep(0.,.45,u);
        float a=x-spread,b=x+spread;
        float gleam=exp(-pow(abs(u-.17)*12.,2.));
        float ribbon=.63*exp(-a*a*71.)+.48*exp(-b*b*94.);
        vec3 glow=vec3(.54,.84,1.)*(ribbon+.21*exp(-x*x*3.));
        glow+=vec3(.89,.97,1.)*gleam*exp(-x*x*12.)*.62;
        `}
        gl_FragColor=vec4(glow*fade*edge*trace.z,1.);
      }`
  })
}

export function oxygen(env,dynamic,cell){
  const paths=passages(env.tracks),rand=random(1343)
  const poses=[],first=[],second=[],exitNode=[],travel=[]
  capillaries(env,dynamic,paths,cell)
  for(const {curve,origin} of paths){
    const length=curve.getLength(),count=Math.max(3,Math.round(length/.023))
    const speed=.039+.021*rand()
    const knots=[.25,.5,.75].map(u=>curve.getUtoTmapping(u))
    for(let i=0;i<count;i++){
      const radius=.00177+.00068*rand()
      poses.push(matrix(...curve.v0,radius))
      first.push(...curve.v1,(i+.57*rand())/count)
      second.push(...curve.v2,speed)
      exitNode.push(...curve.v3,origin)
      travel.push(...knots,length)
    }
  }
  function batch(geometry,material,name,order){
    for(const [key,data] of Object.entries({first,second,exitNode,travel}))
      geometry.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),4))
    const obj=instances(dynamic,geometry,material,poses,order)
    obj.frustumCulled=false
    obj.name=name
  }
  batch(new T.PlaneGeometry(1,1,1,16),exchange(cell),cell?'Plasma flow':'Oxygen pairs',6)
  if(cell)batch(erythrocyte(18),carriers(),'Red blood cells',7)
}
