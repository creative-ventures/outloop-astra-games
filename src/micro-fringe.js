import * as T from 'three'
import {V,matrix,instances,random,TAU} from './art.js'
import {dusk} from './falloff.js'

// The outside branches terminate on real cell centres. Spread their
// centres over a lightly warped triangular lattice, leaving room between
// membranes. A site with no path to a root contributes no geometry.
export function extendCells(env,scene,roots){
  const rand=random(95013)
  const {shade,radiance,elevation}=dusk(env)
  const pitch=.032
  const sites=new Map(),queue=[],links=[],gains=[],shells=[],opacity=[]
  const reach=.067
  const exposure=(x,y)=>Math.min(.61,Math.pow(shade(x,y),.57))
  const key=(i,j)=>i+100*j
  // Check only nearby atlas nodes when rooting a branch.
  const bins=new Map()
  for(const p of roots){
    const id=key(Math.floor(p.x/reach),Math.floor(p.y/reach))
    if(!bins.has(id))bins.set(id,[])
    bins.get(id).push(p)
  }
  for(let j=-8;j<1.94/(pitch*.86);j++){
    for(let i=-Math.ceil(.56/pitch);i<.56/pitch;i++){
      const u=(i+.5*(j&1)+.46*(rand()-.5))*pitch
      const v=(j*.86+.43*(rand()-.5))*pitch
      const x=u+.009*Math.sin(30*v+13*u),y=v+.008*Math.cos(32*u-15*v)
      if(radiance(x,y)>.51||shade(x,y)<.001||env.inside(x,y))continue
      const p=V(x,y,elevation(x,y)+.029*(rand()-.5))
      const size=pitch*(.245+.307*rand())
      const site={i,j,p,size}
      sites.set(key(i,j),site)
      if(radiance(x,y)<.105)continue
      let nearest=reach**2
      const bin=key(Math.floor(x/reach),Math.floor(y/reach))
      for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
        const candidates=bins.get(bin+key(di,dj))
        if(!candidates)continue
        for(const root of candidates){
          const d=root.distanceToSquared(p)
          if(d<nearest){
            nearest=d
            site.source=root
          }
        }
      }
      if(site.source)queue.push(site)
    }
  }
  function link(a,b,opacity){
    links.push(a,b)
    gains.push(exposure(a.x,a.y)*opacity,exposure(b.x,b.y)*opacity)
  }
  const adjacent=[[-1,0],[1,0],[0,-1],[0,1],[1,1],[1,-1]]
  for(const node of queue){
    const {p,i,j,size,source}=node
    link(source,p,.32)
    shells.push(matrix(...p,size,size*(.7+rand()*.65),size*.86,TAU*rand()))
    opacity.push(.51*exposure(p.x,p.y))
    for(const [di,dj] of adjacent){
      const next=sites.get(key(i+(j&1?di:-di),j+dj))
      if(!next||next.source||next.p.distanceToSquared(p)>(1.59*pitch)**2)continue
      next.source=p
      queue.push(next)
    }
  }
  const edges=new T.BufferGeometry().setFromPoints(links)
  edges.setAttribute('exposure',new T.Float32BufferAttribute(gains,1))
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute float exposure;
      varying float strength;
      void main(){
        strength=exposure;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float strength;
      void main(){gl_FragColor=vec4(vec3(.83,.88,.92)*strength,1.);}`
  })
  const fibres=new T.LineSegments(edges,mat)
  fibres.name='Cellular tethers'
  scene.add(fibres)
  // Use one lower level of detail for the shadowed membranes and smooth
  // radial normals on the tiny icosahedra.
  const shape=new T.IcosahedronGeometry(1,1)
  shape.setAttribute('normal',shape.attributes.position.clone())
  shape.setAttribute('exposure',new T.InstancedBufferAttribute(new Float32Array(opacity),1))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float exposure;
      varying float strength;
      varying vec3 N,view;
      void main(){
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        N=normalMatrix*mat3(instanceMatrix)*normal;
        view=-mv.xyz;
        strength=exposure;
      }`,
    fragmentShader:`
      varying vec3 N,view;
      varying float strength;
      void main(){
        vec3 n=normalize(N);
        float edge=pow(1.-abs(dot(normalize(view),n)),2.);
        float key=max(0.,dot(n,normalize(vec3(-.6,.8,.42))));
        float spec=pow(max(0.,dot(n,normalize(vec3(-.38,.42,.8)))),24.);
        float sheen=.043+.17*key+.67*edge+.27*spec;
        gl_FragColor=vec4(vec3(.84,.9,.95)*sheen*strength,1.);
      }`
  })
  instances(scene,shape,material,shells).name='Peripheral membranes'
}
