import * as T from 'three'
import {V,rgb,random,ice,mint,TAU} from './art.js'
import {dusk} from './falloff.js'
import {localColor,beatGLSL} from './physiology.js'
import {sites} from './solar.js'
import {clusters} from './island-worlds.js'

// An open volume of warped sheets and filaments. Draw the folds around
// the voids. The nine fixed sites displace weaker nodes in their vicinity.
function attractors(env,shade,elevation){
  const nodes=sites.map(([,,p])=>p.clone())
  const rand=random(2256)
  const dist=(p,q)=>(p.x-q.x)**2+(p.y-q.y)**2+.48*(p.z-q.z)**2
  // A few long chains carry the structure down to the wrists & ankles.
  for(const s of [-1,1]){
    for(const [x,y] of [[.183,1.35],[.21,1.18],[.25,.982],[.28,.815],
      [.069,.871],[.094,.685],[.067,.49],[.099,.345],[.081,.149],[.11,.047]]){
      const u=x*s+.026*(rand()-.5),v=y+.033*(rand()-.5)
      nodes.push(V(u,v,env.depth(u,v,.31+.4*rand())))
    }
  }
  for(let n=0;n<2300;n++){
    const x=(rand()-.5)*.98,y=rand()*2.03-.16
    if(shade(x,y)<.002)continue
    const inside=env.inside(x,y)
    const p=V(x,y,inside?env.depth(x,y,.19+.62*rand()):elevation(x,y)+.15*(rand()-.5))
    const r=(inside?.087:.081)*(.84+.51*rand())
    if(nodes.every(q=>dist(p,q)>r*r))nodes.push(p)
  }
  const spans=[]
  for(const [i,p] of nodes.entries()){
    for(let j=0;j<i;j++){
      const q=nodes[j],d=dist(p,q)
      if(d>.231**2)continue
      const centre=p.clone().lerp(q,.5)
      // A third knot inside the diameter breaks up a long span.
      if(nodes.some((n,k)=>i!==k&&j!==k&&dist(n,centre)<d*.283))continue
      spans.push([p,q])
    }
  }
  return {nodes,spans}
}

export function universe(env,dynamic,field){
  const {shade,elevation,radiance}=dusk(env)
  const rand=random(8257),scatter=()=>rand()+rand()-1
  const {nodes,spans}=attractors(env,shade,elevation)
  const vertices=[],pigments=[],signal=[],weights=[],triangles=[],edges=[]
  const sun=nodes[0]
  // Fan each bundle out between nodes. The sides of the fan drift
  // together while localised packets run down its long axis.
  for(const [p,q] of spans){
    const length=p.distanceTo(q)
    const u=q.clone().sub(p).normalize(),side=V(-u.y,u.x,0).normalize(),up=V().crossVectors(u,side)
    const phase=rand()*TAU
    const bend=side.clone().multiplyScalar(scatter()*.42*length).addScaledVector(up,scatter()*.31*length)
    const mid=p.clone().lerp(q,.5).add(bend)
    const curve=new T.QuadraticBezierCurve3(p,mid,q)
    const yoke=.12+.26*rand(),width=Math.min(.072,length*yoke)
    const slope=rand()*1.7-.85,brilliance=.25+.75*rand()
    const steps=16
    const rows=[]
    for(let i=0;i<=steps;i++){
      const t=i/steps,fade=Math.sin(t*Math.PI)
      const point=curve.getPoint(t)
      const theta=slope+.67*Math.sin(phase+t*4)
      const across=side.clone().multiplyScalar(Math.cos(theta)).addScaledVector(up,Math.sin(theta))
      const extent=width*(.72+.28*Math.sin(phase+t*6))*fade**.82
      const a=point.distanceTo(sun)
      // Leave space for the galactic cores, including in profile.
      const centre=Math.sqrt(Math.min(...sites.map(([,,c])=>point.distanceToSquared(c))))
      const reach=.17+.83*T.MathUtils.smoothstep(centre,.006,.052)
      const tint=rgb(localColor(point,ice))
      const exposure=(x,y)=>(.6*shade(x,y)**.71+.4*radiance(x,y))*reach*brilliance
      rows.push({point,across,extent,fade,a,exposure,tint})
    }
    const lanes=6
    for(let l=-lanes;l<=lanes;l++){
      const offset=l/lanes
      const weight=.52+.48*rand()
      const band=Math.sign(offset)*Math.abs(offset)**1.92
      for(const [i,row] of rows.entries()){
        const {point,across,extent,fade,a,exposure,tint}=row
        const variation=band*(.86+.16*Math.cos(i*.39+phase+band))
        const v=point.clone().addScaledVector(across,extent*(variation+.031*scatter()))
          .addScaledVector(up,extent*(.37*band*band+.045*scatter()))
        const alpha=exposure(v.x,v.y)*weight*(.12+.88*(1-Math.abs(offset))**1.25)*(.4+.86*fade**.6)
        const j=vertices.length/3
        vertices.push(...v)
        pigments.push(...tint)
        signal.push(a,phase+i*.435,fade,offset)
        weights.push(alpha)
        if(i>0)edges.push(j-1,j)
        if(l>-lanes&&i>0&&Math.abs(l)>=2){
          const k=j-steps-1
          triangles.push(k-1,k,j,j,k-1,j-1)
          if(rand()<.15)edges.push(k-1,j)
        }
      }
    }
    // Intermittent concentrations woven through the sheets. No star
    // backdrop. Even the smallest condensations follow the same field.
    const count=Math.floor(1050*length)
    for(let i=0;i<count;i++){
      const f=rand()*steps,k=Math.floor(f),r=rows[k]
      const v=r.point.clone().lerp(rows[k+1].point,f-k)
      const band=scatter()
      v.addScaledVector(r.across,r.extent*band**3).addScaledVector(up,r.extent*.16*scatter())
      const power=r.exposure(v.x,v.y)*(.4+.6*Math.sin(f*.45+phase)**4)
      if(power<.005)continue
      const drift=u.clone().multiplyScalar(.0027*r.fade)
      const tint=localColor(v,i%4?ice:mint)
      const inner=rand()**5
      field.add(v,tint,.0018+.0047*inner,power*(.24+.64*inner),.65,drift,phase+f*.345)
      if(i%12===0)field.add(v,tint,.015+.013*inner,power*.107,1,drift,phase+f*.345)
    }
  }
  const common={
    position:new T.Float32BufferAttribute(vertices,3),tint:new T.Float32BufferAttribute(pigments,3),
    flow:new T.Float32BufferAttribute(signal,4),exposure:new T.Float32BufferAttribute(weights,1)
  }
  for(const wall of [true,false]){
    const geometry=new T.BufferGeometry().setIndex(wall?triangles:edges)
    for(const [key,attribute] of Object.entries(common))geometry.setAttribute(key,attribute)
    const mat=new T.ShaderMaterial({
      uniforms:{time:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      side:T.DoubleSide,forceSinglePass:true,
      vertexShader:beatGLSL+`
        attribute float exposure;
        attribute vec3 tint;
        attribute vec4 flow;
        uniform float time;
        varying vec3 c;
        void main(){
          float t=flow.y-time*.54;
          float beat=heartbeat(time,flow.x);
          vec3 q=position+vec3(sin(t),cos(t),.7*sin(t*1.41))*.0027*flow.z;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
          float gain=.73+.18*cos(t)+.24*beat;
          c=tint*gain*exposure*${wall?'.154':'.74'};
        }`,
      fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'
    })
    const obj=wall?new T.Mesh(geometry,mat):new T.LineSegments(geometry,mat)
    obj.name=wall?'Cosmic walls':'Cosmic web'
    dynamic.add(obj)
  }
  clusters(env,dynamic,nodes)
}
