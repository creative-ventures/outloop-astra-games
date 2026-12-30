import * as T from 'three'
export const {PI}=Math, TAU=2*PI
export const V=(...xyz)=>new T.Vector3(...xyz)
export const mint=0xb1babc,ice=0xf5f3ed,gold=0xfcdc60,red=0xff413b,deep=0x363639
export const rgb=color=>new T.Color(color).convertLinearToSRGB()
export function random(seed=5){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function geometry(points){
  return new T.BufferGeometry().setFromPoints(points)
}
export function lines(scene,pairs,color,opacity){
  const mat=new T.LineBasicMaterial({color:rgb(color),transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})
  const mesh=new T.LineSegments(geometry(pairs),mat)
  scene.add(mesh)
  return mesh
}
export function path(points,out){
  for(let i=1;i<points.length;i++)out.push(points[i-1],points[i])
}
export function mesh(scene,g,mat,order=0){
  const o=new T.Mesh(g,mat)
  o.renderOrder=order
  scene.add(o)
  return o
}
// Display-referred, premixed colors across both render targets and overlays.
export function surface(color,strength,solid=false){
  return new T.ShaderMaterial({
    uniforms:{tint:{value:rgb(color)},amount:{value:strength},solid:{value:+solid}},
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 N,view;
      void main(){
        vec4 p=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          n=mat3(instanceMatrix)*n;
        #endif
        vec4 v=modelViewMatrix*p;
        N=normalMatrix*n; view=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 N,view;
      uniform vec3 tint;
      uniform float amount,solid;
      void main(){
        vec3 n=normalize(N);
        float edge=pow(1.-abs(dot(normalize(view),n)),2.3);
        float key=max(0.,dot(n,normalize(vec3(-.6,.8,.42))));
        float spec=pow(max(0.,dot(n,normalize(vec3(-.38,.42,.8)))),24.);
        float rim=max(0.,dot(n,normalize(vec3(.8,.3,-.08))));
        vec3 lit=tint*(.27+.68*key+.44*edge+.23*rim)
          +vec3(1.,.99,.96)*(.18*edge+.24*spec);
        float a=amount*mix(.19+.26*key+edge*.9,1.,solid);
        gl_FragColor=vec4(lit,min(a,1.));
      }`
  })
}
export function instances(scene,shape,mat,matrices,order=0){
  const batch=new T.InstancedMesh(shape,mat,matrices.length)
  matrices.forEach((m,i)=>batch.setMatrixAt(i,m))
  batch.renderOrder=order
  scene.add(batch)
  return batch
}
export function matrix(x,y,z,w,h=w,d=w,rotation=0){
  return new T.Matrix4().makeRotationZ(rotation).scale(V(w,h,d)).setPosition(x,y,z)
}
// Particle diameter is expressed in metres. The vertex shader projects it
// into physical pixels so small details resolve progressively on a dolly.
export function sparks(scene,env,entries,order=4){
  const geo=new T.BufferGeometry()
  const coords=[],colors=[],styles=[]
  for(const [p,c,size,alpha=1,blur=.16] of entries){
    coords.push(p.x,p.y,p.z)
    colors.push(...rgb(c).toArray())
    styles.push(size,alpha,blur)
  }
  for(const [name,arr] of Object.entries({position:coords,tint:colors,styleData:styles}))
    geo.setAttribute(name,new T.Float32BufferAttribute(arr,3))
  const mat=new T.ShaderMaterial({
    uniforms:{pixel:env.pixel},transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
    vertexShader:`
      uniform float pixel;
      attribute vec3 tint,styleData;
      varying vec3 c;
      varying float blur;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        float px=styleData.x*pixel/max(.01,-mv.z);
        gl_PointSize=clamp(px,1.35,480.);
        c=tint*styleData.y*min(1.,px*.88);
        blur=styleData.z;
      }`,
    fragmentShader:`
      varying vec3 c;
      varying float blur;
      void main(){
        vec2 uv=2.*gl_PointCoord-1.;
        float r=dot(uv,uv);
        float fade=max(0.,1.-r);
        gl_FragColor=vec4(c*(exp(-r*36.)*(1.-blur)+pow(fade,3.)*blur),1.);
      }`
  })
  const o=new T.Points(geo,mat)
  o.frustumCulled=false
  o.renderOrder=order
  scene.add(o)
  return o
}
