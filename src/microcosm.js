import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,TAU,ice,random,instances,matrix,mesh,path,lines,sparks,surface} from './art.js'
import {oxygen} from './pulmonary.js'
import {palette,beatGLSL} from './physiology.js'

// The two micro scales use identical paths. The structures are enlarged
// illustrations of a function, not a reconstruction of actual tissue.
export function microcosm(env,scene,dynamic,cell){
  const rand=random(1343)
  const tips=[],timeOfFlight=[],signals=[],somata=[]
  function flash(p,distance,r,c,intensity){
    tips.push([p,c,r,intensity,.72])
    timeOfFlight.push(distance)
  }
  function neuron(x,y,z,rotation,r){
    const core=V(x,y,z)
    signals.push([core,palette.brain,r*5,.18,1],[core,ice,r*.8,.92,.4])
    if(cell)somata.push(matrix(x,y,z,r,.79*r,r*.83,rotation))
    flash(core,.41,r*1.94,palette.brain,.72)
    function dendrite(p,a,len,b,delay){
      const mid=p.clone().add(V(.52*len*Math.cos(a+.28),.53*len*Math.sin(a+.28),.007*(rand()-.5)))
      const q=p.clone().add(V(len*Math.cos(a),len*Math.sin(a),.02*(rand()-.5)))
      if(!env.inside(q.x,q.y)||q.y<1.574||q.y>1.707||Math.abs(q.x)>.065)return
      const points=new T.QuadraticBezierCurve3(p,mid,q).getPoints(6)
      const reach=delay+len*3.1
      path(points,branches)
      for(let j=1;j<=6;j++){
        const s=j/6,offset=delay+s*(reach-delay)
        if(!cell&&j%3===0)beads.push(matrix(...points[j],.0011+.0005*b))
        flash(points[j],offset,(.002+b*.0015)*(cell?1:.92),palette.brain,.49)
      }
      if(b)for(const dir of [-1,1])dendrite(q,a+dir*(.18+.63*rand()),len*(.49+.32*rand()),b-1,reach)
      else signals.push([q,ice,.005,.54,.27])
    }
    for(let i=0;i<8;i++)dendrite(core,rotation+TAU*(i+.33*rand())/8,r*(1.46+rand()),2,.41)
  }
  const branches=[],beads=[]
  for(const a of [[-.037,1.657,.006,-.4,.011],[.032,1.654,.014,.6,.012],[-.008,1.612,.03,.8,.009]])
    neuron(...a)
  lines(scene,branches,palette.brain,cell?.65:.25)
  instances(scene,new T.IcosahedronGeometry(1,2),surface(0xffbb60,.74,true),cell?somata:beads,5).name=cell?'Neurons':'Charge relay'

  // Hexagonal hepatic lobules share their axes with the glucose rings.
  const stores=[],outline=[],nodes=[]
  const R=.0163
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const c=V(-.059+R*1.83*(i+.5*Math.abs(j)),1.18+R*1.58*j,.071-.01*i*i)
    if(i===1&&j!==0)continue
    for(let l=0;l<(cell?1:2);l++){
      const loop=[]
      for(let k=0;k<6;k++){
        const a=TAU*(k+.5)/6
        const v=c.clone().add(V(R*Math.cos(a),R*Math.sin(a),l*-.014+(k%2?-.003:.003)))
        loop.push(v)
        if(!cell){
          nodes.push(matrix(...v,.00295))
          if(l===1&&k===1)outline.push(v,v.clone().add(V(0,0,.014)))
        }else{
          const mid=c.clone().lerp(v,.6)
          stores.push(matrix(...mid,.0042,.0052,.006,a))
        }
        flash(v,.28+.018*k,.009,palette.liver,.74)
      }
      path(loop.concat(loop[0]),outline)
    }
    signals.push([c,palette.liver,.023,.34,1])
    if(cell)nodes.push(matrix(...c,.0038))
  }
  lines(scene,outline,palette.liver,.62)
  if(cell)instances(scene,new T.IcosahedronGeometry(1,1),surface(palette.liver,.66),stores,4).name='Liver lobules'
  instances(scene,new T.IcosahedronGeometry(1,1),surface(0xffd989,.91,true),nodes,5).name=cell?'Lobule centres':'Glucose rings'
  sparks(scene,env,signals,6)
  const flicker=sparks(dynamic,env,tips,7)
  flicker.geometry.setAttribute('latency',new T.Float32BufferAttribute(timeOfFlight,1))
  const m=flicker.material
  m.uniforms.time={value:0}
  m.vertexShader=beatGLSL+'uniform float time;attribute float latency;\n'+m.vertexShader
    .replace('blur=styleData.z;', 'c*=.08+heartbeat(time,latency);blur=styleData.z;')
  myocardium(dynamic,cell)
  oxygen(env,dynamic,cell)
}

// Follow the twist of a bundle of muscle fibres from base to apex. At the
// smaller scale paired streams of calcium ions cross those same strands.
function myocardium(dynamic,cell){
  const bands=[],spheres=[],wires=[]
  for(let k=-4;k<=4;k++){
    const v=k/4.64
    const spine=[]
    for(let j=0;j<=36;j++){
      const u=(j/18-1)*Math.sqrt(1-v*v)*(.936+.09*Math.sin(k*14.1))
      const x=.054*v*(1-.23*u*u)+.022*u+.011*Math.sin(u*2.75)
      const y=.058*u-.018*v+.007*Math.cos(v*3)
      const z=.026*(1-u*u-v*v)+.023*u*v
      spine.push(V(x+.032,1.304+y,.054+z))
    }
    if(cell){
      const band=new T.TubeGeometry(new T.CatmullRomCurve3(spine),36,.0057,12,false)
      const pos=band.attributes.position
      for(let j=0;j<pos.count;j++){
        const i=Math.floor(j/13)
        const f=.23+.77*Math.pow(Math.sin(Math.PI*i/36),.29)
        const p=V().fromBufferAttribute(pos,j).lerp(spine[i],1-f)
        pos.setXYZ(j,...p)
      }
      band.computeVertexNormals()
      bands.push(band)
    }else{
      for(const s of [-1,1]){
        const wire=[]
        for(const [i,p] of spine.entries()){
          const q=p.clone().add(V(s*.0033,-s*.001,s*.002))
          wire.push(q)
          if(i%4===(s===1?0:2))spheres.push(matrix(...q,.00206))
        }
        path(wire,wires)
      }
    }
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:beatGLSL+`
      uniform float time;
      varying vec3 n;
      varying vec2 coord;
      varying float surge;
      void main(){
        vec3 p=position;
        #ifdef USE_INSTANCING
          p=(instanceMatrix*vec4(position,1.)).xyz;
        #endif
        surge=heartbeat(time,.48*(1.36-p.y));
        #ifdef USE_INSTANCING
          float side=mod(float(gl_InstanceID),19.)<10.?1.:-1.;
          p.x-=side*.0025*surge;
        #else
          p.y-=(p.y-1.304)*.14*surge;
          p.x+=(p.x-.032)*.048*surge;
          p.z+=.004*surge;
        #endif
        n=normalMatrix*normal;
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec2 coord;
      varying float surge;
      void main(){
        vec3 N=normalize(n);
        float rim=pow(1.-abs(N.z),2.);
        float key=max(0.,dot(N,normalize(vec3(-.6,.68,.39))));
        float peak=pow(max(0.,dot(N,normalize(vec3(-.37,.46,.82)))),9.);
        float stripes=pow(.5+.5*cos(coord.x*125.66),3.);
        vec3 wine=vec3(.67,.083,.061);
        float fibre=pow(.5+.5*cos(coord.y*50.265),5.);
        vec3 c=wine*(.49+.54*key+.38*surge);
        c+=vec3(1.,.51,.48)*(.66*rim+.55*peak+.3*stripes+.25*fibre);
        c+=vec3(.38,.17,.14)*surge;
        gl_FragColor=vec4(c,.40+.27*rim+.14*key+.16*surge);
      }`
  })
  if(cell)mesh(dynamic,mergeGeometries(bands),mat,5).name='Contractile fibres'
  else{
    lines(dynamic,wires,0xff6863,.48)
    instances(dynamic,new T.IcosahedronGeometry(1,2),mat,spheres,6).name='Calcium flux'
  }
}
