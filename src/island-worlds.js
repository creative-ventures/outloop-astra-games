import * as T from 'three'
import {V,TAU,random,ice,sparks} from './art.js'
import {beatGLSL,palette} from './physiology.js'
import {sites} from './solar.js'
import {dusk} from './falloff.js'

// The bright knots belong to the web. The smaller galaxies lie along
// incoming strands, with a different viewing angle for each group.
// The particles have thickness and orbit in their own plane in 3D.
export function clusters(env,dynamic,knots){
  const lights=[],orbit=[],vectors=[],rand=random(1928),jitter=()=>rand()+rand()+rand()-1.5
  const offset=V(),tangent=V()
  function group(p,hue,size,tilt,angle,turn,travel,gain,arms=2){
    const plane=new T.Euler(tilt,0,angle,'ZXY')
    const velocity=(.04+rand()*.045)*(turn<0?-1:1)
    function add(x,y,z,color,diameter,power,blur){
      offset.set(x,y,z).applyEuler(plane)
      tangent.set(-y,x,0).applyEuler(plane)
      lights.push([offset.clone().add(p),color,diameter,power*gain,blur])
      orbit.push(...tangent,velocity)
      vectors.push(...offset,travel)
    }
    add(0,0,0,hue,size*1.88,.27,1)
    add(0,0,0,ice,size*.25,.76,.58)
    const phase=rand()*TAU,count=Math.floor((gain>.4?49300:16500)*size)
    for(let i=0;i<count;i++){
      const arm=i%arms
      const u=rand(),tail=1-.31*arm/arms
      const r=size*tail*u**(turn?.86:1.42)
      const winding=turn*Math.log1p(u*6.4)+.11*Math.sin(10*u+arm)
      const width=(arms===2?.22:.49)+.53*u
      const a=turn?phase+arm*TAU/arms+winding+width*jitter():TAU*rand()
      const band=Math.abs(jitter()),t=.1+.18*band
      const bulge=turn?.14:.41
      const z=size*bulge*(1.-.7*u)*jitter()+r*.072*Math.sin(a*2)
      const glow=i%14===2
      add(r*Math.cos(a),r*Math.sin(a)*(turn?1:.74),z,
        i%6||glow?hue:ice,glow?size*.29:.0011+rand()*.00235,
        (glow?.047:.38+t)*(1.-.48*u),glow?1:.54)
    }
  }
  // Alternate broad spirals, diffuse ellipticals and edge-on disks.
  // Inclination, winding, angular extent, number of arms, brightness.
  const shapes=[
    [.49, 3.94,1.53,2,1.19], [.57,0,1.22,0,.68], [1.01,2.77,1.32,3,.83],
    [.66,-3.65,1.30,2,.75], [1.21,0,1.27,0,.64], [.5,-2.62,1.36,4,.83],
    [1.36,1.14,1.34,3,.62], [.51,0,1.31,0,.68], [1.37,2.37,1.38,4,.59]
  ]
  sites.forEach(([,organ,p,r],i)=>{
    const travel=p.distanceTo(sites[0][2]),hue=palette[organ]
    const axis=knots.filter(k=>k.distanceTo(p)>.024).sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p))
    const angle=Math.atan2(axis[0].y-p.y,axis[0].x-p.x)
    const [tilt,turn,scale,arms,gain]=shapes[i]
    group(p,hue,r*scale,tilt,angle,turn,travel,gain,arms||1)
    for(let j=0;j<3;j++){
      const q=p.clone().lerp(axis[j],.25+.49*rand())
      group(q,j===1?ice:hue,.004+.005*rand(),.43+rand(),TAU*rand(),0,travel+q.distanceTo(p),.19)
    }
  })
  const {shade}=dusk(env)
  // Less luminous groups mark the bends of the filaments, changing scale
  // as the anatomy recedes. Their cores share endpoints with the web.
  for(const p of knots.slice(sites.length)){
    const exposure=shade(p.x,p.y)**.79
    const radius=.005+.017*rand()**1.8
    if(exposure<.033)continue
    group(p,ice,radius,.41+rand()*1.08,rand()*TAU,rand()<.4?1.97:0,
      p.distanceTo(sites[0][2]),.27*exposure)
  }
  const nebula=sparks(dynamic,env,lights,8)
  nebula.name='Galaxy clusters'
  nebula.geometry.setAttribute('orbit',new T.Float32BufferAttribute(orbit,4))
  nebula.geometry.setAttribute('radial',new T.Float32BufferAttribute(vectors,4))
  const material=nebula.material
  material.uniforms.time={value:0}
  material.vertexShader=beatGLSL+`
    uniform float pixel,time;
    attribute vec3 tint,styleData;
    attribute vec4 orbit,radial;
    varying vec3 c;
    varying float blur;
    void main(){
      float a=orbit.w*time;
      vec3 p=position+radial.xyz*(cos(a)-1.)+orbit.xyz*sin(a);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      float px=styleData.x*pixel/max(.01,-mv.z);
      gl_PointSize=clamp(px,1.35,512.);
      float detail=smoothstep(.72,2.1,projectionMatrix[1].y/(-mv.z)*.5);
      c=tint*styleData.y*min(1.,px*.75)*(.68+.32*detail)*(.92+.4*heartbeat(time,radial.w));
      blur=styleData.z;
    }`
}
