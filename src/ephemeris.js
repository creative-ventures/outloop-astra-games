import * as T from 'three'
import {V,rgb,TAU,ice} from './art.js'
import {palette,beatGLSL} from './physiology.js'
import {dusk} from './falloff.js'

// The two conjugate diameters describe an ellipse centred on the heart.
// Measure the first from the atlas so the curve passes exactly through the
// organ. The second determines the tilt and the depth of the near arc.
export function orbitFrame(sites){
  const sun=sites[0][2]
  const bearing=[0,24,44,21,30,27,22,32,28]
  const flatten=[1,.72,.83,.50,.59,.63,.58,.67,.49]
  return sites.map(([name,organ,p],i)=>{
    const a=p.clone().sub(sun)
    const theta=bearing[i]*Math.PI/180,k=flatten[i]
    const u=V(Math.cos(theta),Math.sin(theta),0),v=V(-u.y,u.x,0)
    const major=a.dot(u),minor=a.dot(v)/k
    const b=u.multiplyScalar(-minor).addScaledVector(v,k*major)
    b.z=major*.75-minor*.16
    return {name,organ,a,b}
  })
}

// Floating-point constants shared by the planets, their rings and their
// moons. Advance a short way along the orbit, within the host organ.
export function orbitMotion(frames){
  const vectors=key=>frames.map(f=>'vec3('+f[key].toArray().map(n=>n.toFixed(7)).join(',')+')').join(',')
  return `
    vec3 travel(float id,float t){
      const vec3 axisA[9]=vec3[9](${vectors('a')});
      const vec3 axisB[9]=vec3[9](${vectors('b')});
      int i=int(id+.5);
      vec3 a=axisA[i],b=axisB[i];
      float angle=.005*sin(t*(.23+.01*id)+id*2.39)/max(.06,length(b));
      return a*(cos(angle)-1.)+b*sin(angle);
    }
  `
}

export function ecliptic(env,dynamic,sites,frames,radii){
  const centre=sites[0][2],{shade}=dusk(env)
  const coords=[],ink=[],data=[],linked=[]
  function trace(p,tint,alpha,phase,range,link=true,id=0){
    linked.push(link)
    coords.push(...p)
    const value=shade(p.x,p.y)**.47
    ink.push(...tint)
    data.push([alpha*value,phase,range,id])
  }
  function line(a,b,tint,strength,id=0){
    trace(a,tint,strength,0,0,false,id)
    trace(b,tint,strength,0,0,true,id)
  }
  const silver=rgb(ice)
  // Two fine construction axes and short graduations around the Sun.
  for(const d of [V(.894,.45,-.08),V(-.23,.46,.86)]){
    const normal=V(-d.y,d.x,0).normalize()
    for(const side of [-1,1]){
      for(let j=0;j<=70;j++){
        const point=centre.clone().addScaledVector(d,side*j*.0038)
        const alpha=.49*(1-(j/70)**1.4)
        trace(point,silver,alpha,0,0,j>0)
        if(j>4&&j%5===0){
          const half=j%15?.00165:.0039
          line(point.clone().addScaledVector(normal,-half),point.clone().addScaledVector(normal,half),silver,alpha*1.35)
          trace(point,silver,alpha,0,0,false)
        }
      }
    }
  }
  for(const [id,{a,b,organ}] of frames.entries()){
    if(!id)continue
    const tint=silver.clone().lerp(rgb(palette[organ]),.38)
    const length=a.length()
    const steps=256
    for(let i=0;i<=steps;i++){
      const angle=TAU*i/steps,c=Math.cos(angle),s=Math.sin(angle)
      const p=centre.clone().addScaledVector(a,c).addScaledVector(b,s)
      const near=T.MathUtils.smoothstep(p.z-centre.z,-.12,.09)
      const emphasis=Math.exp(-10*(1-c))
      const weight=.253+.39*near+.30*emphasis
      trace(p,tint,weight,angle,length,i>0)
    }
    // A tilted spin axis for each globe, terminating in short hairlines.
    const [,,p,,tilt]=sites[id],r=radii[id]
    const pole=V(-Math.sin(tilt),Math.cos(tilt),.21)
    for(const side of [-1,1]){
      line(p.clone().addScaledVector(pole,.94*r*side),p.clone().addScaledVector(pole,1.88*r*side),tint,.45,id)
    }
  }
  // Extrude a narrow stroke in camera space. The centre line stays readable
  // on the dark side of an orbit, even on a single-density display.
  const positions=[],tint=[],axes=[],props=[],triangles=[]
  for(let i=0;i<coords.length/3;i++){
    const first=!linked[i]?i:i-1,last=linked[i+1]?i+1:i
    const direction=V().fromArray(coords,last*3).sub(V().fromArray(coords,first*3))
    for(const side of [-1,1]){
      positions.push(coords[3*i],coords[3*i+1],coords[3*i+2])
      tint.push(ink[3*i],ink[3*i+1],ink[3*i+2])
      axes.push(...direction,side)
      props.push(...data[i])
    }
    const j=2*i
    if(linked[i])triangles.push(j-2,j-1,j,j,j-1,j+1)
  }
  const geo=new T.BufferGeometry().setIndex(triangles)
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
  geo.setAttribute('axis',new T.Float32BufferAttribute(axes,4))
  geo.setAttribute('exposure',new T.Float32BufferAttribute(props,4))
  const mat=new T.ShaderMaterial({
    uniforms:{time:{value:0},pixel:env.pixel},transparent:true,depthTest:false,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:beatGLSL+orbitMotion(frames)+`
      attribute vec3 tint;
      attribute vec4 axis,exposure;
      uniform float time,pixel;
      varying vec3 c;
      varying float v;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position+travel(exposure.w,time),1.);
        vec3 dir=mat3(modelViewMatrix)*axis.xyz;
        vec2 side=vec2(-dir.y,dir.x);
        v=axis.w;
        float px=max(.001,-mv.z)/pixel;
        float r=clamp(pixel*.00135,1.9,4.7);
        mv.xy+=v*side/max(.000001,length(side))*px*r;
        gl_Position=projectionMatrix*mv;
        float sweep=pow(.5+.5*cos(exposure.y-time*.27-exposure.z*65.),12.);
        float glow=.9+.26*sweep+.13*heartbeat(time,exposure.z);
        c=tint*exposure.x*glow;
      }`,
    fragmentShader:`
      varying vec3 c;
      varying float v;
      void main(){
        gl_FragColor=vec4(c*(.78*exp(-23.*v*v)+.14*exp(-4.9*v*v)),1.);
      }`
  })
  const paths=new T.Mesh(geo,mat)
  paths.name='Ecliptic'
  paths.renderOrder=7
  dynamic.add(paths)
}
