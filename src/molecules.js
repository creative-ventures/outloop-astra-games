import * as T from 'three'
import {V,rgb,random,TAU,matrix,instances,mesh,sparks} from './art.js'
import {localColor,beatGLSL} from './physiology.js'
import {microcosm} from './microcosm.js'
import {dusk} from './falloff.js'
import {sites} from './solar.js'

// A loose network in the volume of the atlas. The nine principal density maxima
// are the same centres used by the planets and galaxy clusters.
function lattice(env){
  const rand=random(13278)
  const {shade,elevation,radiance}=dusk(env)
  const nodes=[],edges=[]
  function atom(p,size,centre=false){
    const {x,y}=p
    const mass=radiance(x,y)
    const light=Math.min(1,.94*mass**1.28+.327*shade(x,y)**.59)
    const color=rgb(localColor(p,0xd7e3e7))
    nodes.push({p,size,light,color,phase:rand()*TAU,centre,neighbors:[]})
  }
  for(const [,,p,r] of sites)atom(p,.015+r*.92,true)
  for(const s of [-1,1]){
    for(const [u,y,r] of [[.174,1.376,.043],[.225,1.067,.03],[.269,.823,.029],
      [.082,.839,.04],[.073,.505,.042],[.083,.225,.03],[.104,.043,.027]]){
      const x=u*s
      atom(V(x,y,env.depth(x,y,.44+rand()*.28)),r)
    }
  }
  // Distribute atoms in depth with a small minimum projected separation.
  // Leave interstitial space in front of the organ-specific structures.
  for(let i=0;i<3800;i++){
    const x=(rand()-.5)*1.03,y=rand()*2.08-.18
    const inside=env.inside(x,y)
    if(!inside&&shade(x,y)<.0017)continue
    const z=inside?env.depth(x,y,.12+.76*rand()):elevation(x,y)+.072*(rand()-.5)
    const r=.014+.023*rand()**1.6
    const gap=inside?.022:.033
    if(nodes.some(({p,size})=>(p.x-x)**2+(p.y-y)**2+.36*(p.z-z)**2<(gap+.81*(r+size))**2))continue
    atom(V(x,y,z),r)
  }
  // Connect neighbours only if a third centre does not fill the space
  // between them. The resulting slanted junctions avoid a repeating grid.
  const length=(a,b)=>a.p.distanceToSquared(b.p)
  for(const [i,a] of nodes.entries())for(let j=i+1;j<nodes.length;j++){
    const b=nodes[j],d=length(a,b)
    if(d>.14**2)continue
    if(nodes.some(q=>length(a,q)<.8*d&&length(b,q)<.8*d))continue
    a.neighbors.push(b)
    b.neighbors.push(a)
    edges.push([a,b])
  }
  return {nodes,edges}
}

// Subtle bundles of light reach from the nucleus into a common waist.
// Each strand has a real offset in the plane normal to the bond.
function bonds(scene,dynamic,edges){
  const rand=random(8245)
  // The straight contour pass and the moving surface reference the same
  // vertices. Only their index buffers and per-vertex intensity differ.
  const rows=10,columns=7,count=(rows+1)*columns*edges.length
  const lines=[],faces=[],gain=new Float32Array(count)
  const position=new Float32Array(count*3),flow=new Float32Array(count*4),pigment=new Float32Array(count*3)
  const a=V(),center=V(),c=new T.Color()
  let vertex=0
  for(const [start,end] of edges){
    const dir=V().subVectors(end.p,start.p).normalize()
    const right=V().crossVectors(dir,Math.abs(dir.z)<.87?V(0,0,1):V(1,0,0)).normalize()
    const up=V().crossVectors(right,dir)
    const factor=(start.size+end.size)*.5
    const seed=TAU*rand()
    const width=factor*(.16+.245*rand())
    const base=vertex
    for(let i=0;i<=rows;i++){
      const u=i/rows,f=Math.sin(Math.PI*u)
      const phase=seed+u*2.35
      const w=width*f*(1.24-.49*f)
      const light=(start.light+(end.light-start.light)*u)*(.16+.84*Math.sqrt(f))
      const color=c.copy(start.color).lerp(end.color,u)
      center.lerpVectors(start.p,end.p,u).addScaledVector(right,f*width*.68*Math.sin(seed))
      for(let j=0;j<columns;j++){
        const angle=phase+TAU*j/columns
        a.copy(center).addScaledVector(right,Math.cos(angle)*w).addScaledVector(up,Math.sin(angle)*w)
        const k=vertex++,l=base+i*columns+(j+1)%columns
        a.toArray(position,k*3)
        color.toArray(pigment,k*3)
        flow[k*4]=u
        flow[k*4+1]=angle
        flow[k*4+2]=light
        flow[k*4+3]=seed
        gain[k]=light*(j===0?.64:.32)
        if(i===rows)continue
        if(j%3===0)lines.push(k,k+columns)
        faces.push(k,l,k+columns,l,l+columns,k+columns)
      }
    }
  }
  const geo=new T.BufferGeometry().setIndex(lines)
  geo.setAttribute('position',new T.BufferAttribute(position,3))
  geo.setAttribute('exposure',new T.BufferAttribute(gain,1))
  geo.setAttribute('pigment',new T.BufferAttribute(pigment,3))
  const line=new T.LineSegments(geo,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute float exposure;
      attribute vec3 pigment;
      varying vec3 hue;
      void main(){
        hue=exposure*pigment;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 hue;void main(){gl_FragColor=vec4(hue,1.);}`
  }))
  line.name='Molecular extensions'
  scene.add(line)
  const g=new T.BufferGeometry()
  g.setAttribute('position',geo.attributes.position)
  g.setAttribute('flow',new T.BufferAttribute(flow,4))
  g.setAttribute('pigment',geo.attributes.pigment)
  g.setIndex(faces)
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{time:{value:0}},
    vertexShader:`
      uniform float time;
      attribute vec4 flow;
      attribute vec3 pigment;
      varying vec3 hue;
      void main(){
        float u=flow.x;
        float phase=u*7.4+flow.w-time*2.18;
        float crest=pow(.5+.5*cos(phase),6.);
        float silk=.5+.5*sin(flow.y*3.+phase);
        hue=pigment*flow.z*(.013+.062*crest+.041*silk);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 hue;void main(){gl_FragColor=vec4(hue,1.);}`
  })
  mesh(dynamic,g,m,1).name='Bond waves'
}

// Each orbital uses a pair of tapered lobes on a common axis.
// Map the particle cloud to a polar surface. A film of concentric
// density contours ripples out from the shared node under each impulse.
function electronClouds(dynamic,nodes){
  const rand=random(116),lobes=[],profile=[],tint=[]
  const up=V(0,1,0)
  for(const {p,size,light,color,phase,neighbors,centre} of nodes){
    if(!neighbors.length)continue
    const dir=V().subVectors(neighbors[0].p,p).normalize()
    const axes=[dir]
    if(centre||rand()<.145){
      axes.push(V().crossVectors(dir,V(.3,.38,.72)).normalize())
    }
    for(const [i,axis] of axes.entries()){
      const length=size*(i===0?1.34:.91)
      const thickness=length*(.40+.25*rand())*(.73+.27*T.MathUtils.smoothstep(light,.1,.76))
      for(const sign of [-1,1]){
        const direction=axis.clone().multiplyScalar(sign)
        const rot=new T.Quaternion().setFromUnitVectors(up,direction)
        lobes.push(new T.Matrix4().compose(p,rot,V(thickness,length,thickness)))
        profile.push(light*(i?.7:1),phase,p.distanceTo(sites[0][2]),sign)
        tint.push(...color)
      }
    }
  }
  const geo=new T.SphereGeometry(1,16,11)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const t=(pos.getY(i)+1)*.5
    const k=.42+.65*t
    pos.setXYZ(i,pos.getX(i)*k,t,pos.getZ(i)*k)
  }
  geo.computeVertexNormals()
  geo.setAttribute('activity',new T.InstancedBufferAttribute(new Float32Array(profile),4))
  geo.setAttribute('pigment',new T.InstancedBufferAttribute(new Float32Array(tint),3))
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time:{value:0}},
    vertexShader:beatGLSL+`
      uniform float time;
      attribute vec4 activity;
      attribute vec3 pigment;
      varying vec3 N,view,hue,point;
      varying vec2 uv0;
      varying float crest;
      void main(){
        crest=heartbeat(time,activity.z);
        vec3 p=position;
        p.xz*=1.+.046*sin(position.y*6.28+.86*time+activity.y)+.05*crest;
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        vec3 n=normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
          dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
        N=normalMatrix*mat3(instanceMatrix)*n;
        view=-mv.xyz;
        point=position;
        uv0=vec2(uv.x*activity.w,position.y);
        hue=pigment*activity.x;
      }`,
    fragmentShader:`
      uniform float time;
      varying vec3 N,view,hue,point;
      varying vec2 uv0;
      varying float crest;
      void main(){
        float u=uv0.y;
        float edge=pow(max(0.,1.-abs(dot(normalize(N),normalize(view)))),2.1);
        float key=.5+.5*dot(normalize(N),normalize(vec3(-.44,.65,.38)));
        float deck=u*44.+2.5*sin(point.x*2.+u*4.2)-time*.82;
        float shells=pow(.5+.5*cos(deck),8.);
        float silk=pow(.5+.5*cos(uv0.x*31.416+2.7*u),14.);
        float cloud=pow(1.-abs(u-.5)*1.6,2.);
        float gain=(.039+.06*key+.24*edge+.108*shells+.061*silk+.13*crest+.088*cloud)*smoothstep(.0,.28,u);
        gl_FragColor=vec4(hue*gain,1.);
      }`
  })
  instances(dynamic,geo,material,lobes,2).name='Electron density'
}

// Small interlocking nucleons pick up the hue of the surrounding organ.
function nuclei(env,scene,nodes){
  const rand=random(4681),nucleons=[],colors=[],glow=[]
  for(const {p,size,light,color,centre,neighbors} of nodes){
    if(!neighbors.length)continue
    const radius=size*(centre?.198:.134+.086*rand())
    const count=centre?14:3+Math.floor(rand()*7)
    for(let j=0;j<count;j++){
      const arm=j*2.39996
      const v=V().setFromSphericalCoords(radius*.68,Math.acos((2*j+1)/count-1),arm).add(p)
      nucleons.push(matrix(...v,radius*.53))
      const q=rand()>.42?.76:1.04
      colors.push(color.r*q,color.g*q,color.b*q,light)
    }
    const tone=color.getHex(T.LinearSRGBColorSpace)
    glow.push([p,tone,size*1.41,.159*light,1],[p,0xfffcf4,radius*1.5,.22*light,.54])
  }
  sparks(scene,env,glow,4).name='Nuclear glow'
  const geo=new T.IcosahedronGeometry(1,1)
  geo.setAttribute('normal',geo.attributes.position.clone())
  geo.setAttribute('pigment',new T.InstancedBufferAttribute(new Float32Array(colors),4))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 pigment;
      varying vec4 hue;
      varying vec3 N;
      void main(){
        N=normalMatrix*mat3(instanceMatrix)*normal;
        hue=pigment;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 hue;
      varying vec3 N;
      void main(){
        vec3 n=normalize(N);
        float key=.5+.5*dot(n,normalize(vec3(-.55,.72,.44)));
        float rim=pow(max(0.,1.-abs(n.z)),2.3);
        float spec=pow(max(0.,dot(n,normalize(vec3(-.31,.43,.84)))),15.);
        vec3 c=hue.rgb*(.18+.61*key+.36*rim)+vec3(1.,.98,.96)*(.4*spec+.25*rim);
        gl_FragColor=vec4(c,.94*hue.a);
      }`
  })
  instances(scene,geo,material,nucleons,3).name='Atomic nuclei'
}

export function atoms(env,scene,dynamic){
  const {nodes,edges}=lattice(env)
  bonds(scene,dynamic,edges)
  nuclei(env,scene,nodes)
  electronClouds(dynamic,nodes)
  microcosm(env,scene,dynamic,false)
}
