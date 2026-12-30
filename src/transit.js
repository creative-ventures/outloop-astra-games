import * as T from 'three'
import {rate,delayPerMetre} from './physiology.js'
import {V,random,TAU} from './art.js'

// Biconcave cells stay on the vessel centreline as the light takes over.
export function erythrocyte(steps=12){
  const cell=[],faces=[]
  const sections=[[0,-.16],[.54,-.31],[.84,-.25],[1,0],[.88,.25],[.67,.33],[.43,.26],[0,.16]]
  sections.forEach(([r,z],i)=>{
    for(let j=0;j<steps;j++){
      const a=TAU*(j+.5)/steps,x=Math.cos(a),y=Math.sin(a)
      cell.push(r*x,r*y,z)
      if(!i)continue
      const k=(i-1)*steps+j,l=(i-1)*steps+(j+1)%steps
      faces.push(k,l,l+steps,k,l+steps,k+steps)
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(cell,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
export function transit(env,scene){
  const items=[],rand=random(179)
  for(const path of env.tracks){
    if(path.branch)continue
    const n=Math.ceil(path.length/.044)
    for(let j=0;j<n;j++){
      items.push({path,offset:(j+.64*rand())/n,roll:rand()*TAU})
    }
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{alpha:{value:1}},
    vertexShader:`
      varying vec3 n,pos;
      void main(){
        vec3 p=position*vec3(.00197,.00209,.002);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
        pos=position;
        n=normalMatrix*mat3(instanceMatrix)*normal;
      }`,
    fragmentShader:`
      uniform float alpha;
      varying vec3 n,pos;
      void main(){
        float light=max(0.,dot(normalize(n),normalize(vec3(-.4,.62,.75))));
        float rim=smoothstep(.22,.82,length(pos.xy));
        vec3 cell=mix(vec3(.59,.045,.02),vec3(1.,.51,.34),light*rim);
        cell+=vec3(.45,.34,.28)*pow(light,12.);
        gl_FragColor=vec4(cell,alpha*.8);
      }`
  })
  const fleet=new T.InstancedMesh(erythrocyte(),mat,items.length)
  fleet.frustumCulled=false
  fleet.renderOrder=3
  fleet.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(fleet)
  const pose=new T.Matrix4(),right=V(),forward=V(),up=V(),origin=V(),scale=V()
  return (time,weight)=>{
    fleet.visible=weight>.001
    if(!fleet.visible)return
    mat.uniforms.alpha.value=weight
    for(let i=0;i<items.length;i++){
      const {path,offset,roll}=items[i]
      const {supply,points,length,lengths}=path
      const wave=supply?.0038*Math.sin(TAU*(time*rate-.03-path.origin*delayPerMetre)):0
      const t=offset+(time*(supply?.098:.073)+wave)/length
      const f=t-Math.floor(t),d=f*length
      let j=0,last=points.length-1
      while(last-j>1){
        const m=(j+last)>>1
        if(lengths[m]>d)last=m
        else j=m
      }
      const ratio=(d-lengths[j])/(lengths[j+1]-lengths[j])
      origin.lerpVectors(points[j],points[j+1],ratio)
      forward.subVectors(points[j+1],points[j]).normalize()
      right.set(forward.y,-forward.x,0).normalize()
      right.applyAxisAngle(forward,.9*Math.sin(time*2.4+roll))
      up.crossVectors(right,forward)
      const fade=Math.min(1,f*28,(1-f)*28)
      const size=fade*(1-.63*T.MathUtils.smoothstep(origin.y,1.52,1.682))
      pose.makeBasis(right,forward,up).scale(scale.setScalar(size)).setPosition(origin)
      fleet.setMatrixAt(i,pose)
    }
    fleet.instanceMatrix.needsUpdate=true
  }
}
