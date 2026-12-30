import * as T from 'three'
import {V,TAU,ice,mint,random,sparks} from './art.js'
import {localColor} from './physiology.js'
import {solarSystem} from './solar.js'
import {universe} from './walls.js'
import {dusk} from './falloff.js'

function light(p,r){
  return r<.71?localColor(p,mint):ice
}

// The dust, its filaments and their dim envelopes share a travelling wave.
const displacement=`
  uniform float time;
  attribute vec4 drift;
  vec3 displace(float phase){
    return position+drift.xyz*(sin(phase)+.27*sin(2.42*phase));
  }
`
function starfield(env,dynamic){
  const stars=[],flow=[]
  function add(p,color,size,power,blur,tangent,phase){
    stars.push([p,color,size,power,blur])
    flow.push(tangent.x,tangent.y,tangent.z,phase)
  }
  function finish(){
    const cloud=sparks(dynamic,env,stars)
    cloud.name='Stellar current'
    cloud.geometry.setAttribute('drift',new T.Float32BufferAttribute(flow,4))
    const material=cloud.material
    material.uniforms.time={value:0}
    material.vertexShader=displacement+`
      uniform float pixel;
      attribute vec3 tint,styleData;
      varying vec3 c;
      varying float blur;
      void main(){
        float phase=drift.w-.78*time;
        vec4 mv=modelViewMatrix*vec4(displace(phase),1.);
        gl_Position=projectionMatrix*mv;
        float px=styleData.x*pixel/max(.01,-mv.z);
        gl_PointSize=clamp(px,1.4,260.);
        float twinkle=sin(dot(position,vec3(455.,887.,231.))+time*1.41);
        float shimmer=.85+.25*sin(phase*1.5)+.13*twinkle;
        c=tint*styleData.y*min(1.,px*.76)*shimmer;
        blur=styleData.z;
      }`
  }
  return {add,finish}
}

// Slanting, torn arms of a single star field. The dark rift between the
// two luminous banks changes width and direction as the band wraps in Z.
function galaxy(env,scene,dynamic,field){
  const rand=random(10452),scatter=()=>rand()+rand()+rand()-1.5
  const dust=[]
  const {radiance,elevation,shade}=dusk(env)
  const outerLight=(x,y)=>shade(x,y)**.69*(1-.88*T.MathUtils.smoothstep(radiance(x,y),.32,.82))
  // Wind fine dust lanes alongside the much coarser stars. Each lane
  // follows the tangent to the arm, so the dark rifts survive a dolly.
  const trail=random(398),strands=[],movement=[],tints=[],indices=[]
  function ribbons(points,width,offset){
    const samples=90
    const dirs=Array.from({length:samples},(_,i)=>V().subVectors(points[i*4+1],points[i*4]).normalize())
    for(let lane=0;lane<25;lane++){
      const sign=lane%2?-1:1,bank=sign*(.06+.69*trail()),depth=trail()-.5
      const angle=trail()*TAU
      const strength=.165+.29*trail(),warm=trail()
      for(let i=0;i<samples;i++){
        const k=i*4,p=points[k],dir=dirs[i]
        const phase=offset+k*.046
        const flare=1.04+.27*Math.sin(phase*.6)+.19*Math.sin(phase*1.35+angle)
        const ripple=.085*Math.sin(angle+phase*.97)+.016*Math.cos(phase*2.6+angle)
        const w=width*(flare*(bank+ripple)+.047*Math.cos(1.7*phase))
        const x=p.x-dir.y*w,y=p.y+dir.x*w
        const z=elevation(x,y)+.095*(p.z-.6)+1.2*w+width*depth
        const fracture=.65+.23*Math.cos(phase*1.3+angle)+.12*Math.sin(phase*6.6-angle)
        const fade=T.MathUtils.smoothstep(Math.min(k,359-k),0,58)
        const value=outerLight(x,y)*strength*fracture*fade
        const j=strands.length/3
        if(k)indices.push(j-1,j)
        strands.push(x,y,z)
        movement.push(dir.x*.004,dir.y*.004,.001*Math.sin(phase),phase)
        tints.push(value*(.79+.19*warm),value*.87,value*(1.-.24*warm))
      }
    }
  }
  function finishRibbons(){
    const geo=new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(strands,3))
    geo.setAttribute('drift',new T.Float32BufferAttribute(movement,4))
    geo.setAttribute('luminance',new T.Float32BufferAttribute(tints,3))
    const material=new T.ShaderMaterial({
      uniforms:{time:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:displacement+`
        attribute vec3 luminance;
        varying vec3 c;
        void main(){
          float phase=drift.w-.78*time;
          c=luminance*(.86+.14*sin(phase*1.5));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(displace(phase),1.);
        }`,
      fragmentShader:`
        varying vec3 c;
        void main(){gl_FragColor=vec4(c,1.);}`
    })
    const tails=new T.LineSegments(geo,material)
    tails.name='Tidal arms'
    dynamic.add(tails)
  }
  function arm(control,width,count,skirt=false){
    const curve=new T.CatmullRomCurve3(control.map(p=>V(...p)))
    const offset=rand()*TAU
    const points=curve.getSpacedPoints(360)
    if(skirt)ribbons(points,width,offset)
    const p=V(),dir=V()
    for(let i=0;i<count;i++){
      const u=rand()*360,k=Math.floor(u),phase=offset+u*.046
      p.lerpVectors(points[k],points[k+1],u-k)
      dir.subVectors(points[k+1],points[k]).normalize()
      const band=skirt ? width*(1.12+.31*Math.sin(phase*.6)+.22*Math.cos(phase*1.35))
        : width*(.87+.34*Math.sin(phase*1.4)+.19*Math.sin(phase*4.3))
      const bank=rand()<.4?1:-1
      const w=band*(bank*(.13+.46*Math.abs(scatter()))+.11*Math.cos(4*phase))
      const x=p.x-dir.y*w,y=p.y+dir.x*w
      const density=radiance(x,y)
      const exposure=skirt ? .88*outerLight(x,y)*T.MathUtils.smoothstep(Math.min(u,360-u),0,49) : density
      if(exposure<.003)continue
      const depth=T.MathUtils.clamp(p.z+scatter()*.31+1.6*w,.06,.94)
      const z=T.MathUtils.lerp(elevation(x,y)+.095*(depth-.6),env.depth(x,y,depth),
        T.MathUtils.smoothstep(density,.49,.93))
      const pos=V(x,y,z),m=rand()**7
      const color=light(pos,rand())
      // Resolve the small ice giant against the overlapping stellar arms.
      const dustLane=T.MathUtils.smoothstep(Math.hypot(x-.092,y-1.36),.009,.05)
      const power=exposure*(.30+.7*dustLane)*(.24+.56*m)*(.79+.23*Math.sin(phase*2.7)+.21*Math.sin(phase*6.4))
      const tangent=V(dir.x,dir.y,.22*Math.sin(phase)).multiplyScalar(.002+rand()*.0045)
      field.add(pos,color,.0028+.0058*m,power,.44,tangent,phase+scatter()*.59)
      if(m>.935)field.add(pos,color,.020,.128*exposure*(.29+.71*dustLane),1,tangent,phase)
      if(i%38===0)dust.push([pos,color,.018+.035*rand(),.023*exposure,1])
    }
  }
  arm([[-.05,1.7,.3],[.039,1.64,.52],[-.03,1.561,.63],[-.007,1.48,.46],
    [.09,1.391,.34],[.041,1.324,.62],[-.107,1.234,.59],[-.081,1.141,.31],
    [.104,1.03,.63],[.054,.94,.62],[-.09,.877,.37],[-.13,.77,.57]],.077,14500)
  arm([[-.22,1.35,.61],[-.094,1.408,.76],[.035,1.376,.6],[.149,1.266,.45],
    [.077,1.182,.67],[-.045,1.089,.78],[-.11,.96,.58]],.045,4800)
  for(const s of [-1,1]){
    arm([[.075*s,1.365,.47],[.192*s,1.344,.63],[.192*s,1.217,.39],
      [.23*s,1.102,.67],[.222*s,1.025,.47],[.265*s,.883,.66],[.28*s,.76,.41]],.041,3500)
    arm([[.093*s,.951,.54],[.06*s,.818,.68],[.111*s,.683,.39],[.062*s,.518,.56],
      [.109*s,.38,.72],[.069*s,.255,.53],[.089*s,.083,.32],[.132*s,.024,.76]],.052,4900)
  }
  // The outer bank carries on behind the shoulders, catching just the
  // spill of light from the figure. Follow the curve through the shadow.
  arm([[-.422,1.139,.19],[-.274,1.324,.37],[-.13,1.445,.61],
    [-.03,1.48,.49],[.099,1.541,.79],[.192,1.668,.56]],.096,5900,true)
  arm([[.426,1.348,.48],[.205,1.379,.53],[.119,1.412,.49],
    [.03,1.495,.8],[-.087,1.56,.65],[-.221,1.5,.7]],.083,5300,true)
  arm([[-.147,1.83,.25],[-.074,1.657,.49],[.029,1.627,.73],[.095,1.684,.41],[.192,1.805,.32]],.082,3400,true)
  arm([[-.215,1.662,.46],[-.015,1.723,.66],[.061,1.629,.36],[.013,1.514,.29]],.071,2600,true)
  arm([[-.361,1.486,.4],[-.242,1.365,.63],[-.185,1.232,.55],[-.212,1.115,.24],
    [-.295,1.047,.48],[-.414,.995,.72]],.101,4900,true)
  arm([[.35,1.46,.31],[.313,1.36,.63],[.196,1.215,.55],[.211,1.083,.24],
    [.323,.931,.72],[.441,.88,.61]],.106,4900,true)
  for(const s of [-1,1]){
    arm([[.274*s,1.615,.73],[.181*s,1.475,.49],[.088*s,1.37,.56],[.037*s,1.329,.38]],.08,3100,true)
    arm([[.36*s,1.028,.59],[.253*s,1.185,.29],[.152*s,1.263,.72],[.017*s,1.307,.46]],.094,3500,true)
    arm([[.41*s,1.168,.71],[.24*s,1.03+s*.05,.54],[.144*s,.962,.26],
      [.11*s,.91,.33],[.273*s,.81,.69],[.37*s,.623,.32]],.096,4300,true)
    arm([[.358*s,.754,.42],[.254*s,.88,.29],[.123*s,.95,.56],[.071*s,1.108,.63]],.066,2600,true)
    arm([[.263*s,.972,.32],[.125*s,.82,.75],[.156*s,.661,.5],[.099*s,.47,.71],
      [.141*s,.35,.48],[.092*s,.144,.31],[.214*s,-.067,.69]],.099,6500,true)
    arm([[.247*s,.51,.47],[.157*s,.428,.52],[.099*s,.263,.69],[.141*s,.089,.42],[.052*s,-.06,.39]],.081,3100,true)
  }
  finishRibbons()
  sparks(scene,env,dust)
  solarSystem(env,dynamic,field)
}

export function cosmos(env,scene,dynamic,index){
  const field=starfield(env,dynamic)
  if(index===5)galaxy(env,scene,dynamic,field)
  else universe(env,dynamic,field)
  field.finish()
}
export function animateCosmos(index,dynamic){
  const clocks=dynamic.children.map(child=>child.material.uniforms.time)
  return t=>{for(const clock of clocks)clock.value=t}
}
