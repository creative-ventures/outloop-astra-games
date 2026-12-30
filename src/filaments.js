import * as T from 'three'
import {capillaries} from './capillaries.js'
import {palette,beatGLSL,pulse} from './physiology.js'
import {V,rgb,random,sparks,mesh,ice} from './art.js'

// X-ray surface. Only the rim and a fraction of the facets reflect the light.
// There is no depth-writing solid skin in front of the structures.
// A colour field fixed to the atlas. The same point keeps its pigment when
// the camera moves. The ramps follow the brain, thorax and abdominal folds.
export const tintField=`
  vec3 spectrum(float t){
    vec3 c=mix(vec3(.048,.038,1.),vec3(.008,.835,.94),smoothstep(.0,.285,t));
    c=mix(c,vec3(.012,1.,.165),smoothstep(.265,.495,t));
    c=mix(c,vec3(.74,.97,.008),smoothstep(.47,.715,t));
    return mix(c,vec3(1.,.259,.005),smoothstep(.62,.94,t));
  }
  float spectralField(vec3 p){
    vec3 q=p;
    q.x+=.019*sin(20.*p.y+11.*p.z)+.012*sin(38.*p.y-9.*p.x);
    q.y+=.018*sin(p.x*21.-p.z*9.);
    float head=length((q-vec3(-.044,1.663,.008))*vec3(8.9,8.3,3.05));
    float chest=length((q-vec3(.024,1.315,.055))*vec3(6.6,7.2,3.65));
    float gut=length((q-vec3(-.058,1.123,.042))*vec3(5.2,6.1,3.6));
    float core=max(1.022-head,max(1.155-chest,.98-gut));
    float limbs=.195+.14*sin(16.*q.y+q.x*6.)+.12*cos(q.x*22.+p.z*12.);
    return max(core,limbs);
  }
  vec3 pigment(vec3 p,vec3 base,float mode){
    if(mode<.5)return base;
    vec3 hue=spectrum(spectralField(p));
    return mix(base,hue*1.16,mode);
  }
`
const densityField=`
  float paper(vec3 w){
    float head=smoothstep(1.48,1.565,w.y);
    float trunk=1.-smoothstep(.06,.172,abs(w.x));
    float face=1.-smoothstep(.065,.16,abs(w.x));
    float eye=1.-smoothstep(.012,.036,length(vec2(abs(w.x)-.032,(w.y-1.6)*1.3)));
    float throat=1.-smoothstep(.02,.047,abs(w.x));
    float exposure=1.-.56*trunk-.12*throat;
    float frontal=smoothstep(.02,.066,w.z);
    float jaw=1.-smoothstep(.025,.051,abs(w.y-1.535));
    float skull=.105+frontal*(.38+.12*jaw);
    exposure=mix(exposure,skull*(1.-.94*eye),head*face);
    exposure+=.21*frontal*jaw;
    float teeth=1.-smoothstep(.013,.029,abs(w.y-1.537));
    exposure*=1.-.78*teeth*throat*frontal;
    exposure=mix(exposure,.99,1.-smoothstep(.75,.91,w.y));
    if(w.y<.093||abs(w.x)>.216)exposure*=.54;
    // In profile both arms and both legs can occupy the same pixels.
    float overlap=smoothstep(.42,.99,abs(viewMatrix[0].z));
    return exposure*(1.-overlap*(.16+.47*smoothstep(.08,.2,abs(w.x))));
  }
`
function xray(color,alpha,mode=0){
  return new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
    uniforms:{tint:{value:rgb(color)},amount:{value:alpha},mode:{value:mode}},
    vertexShader:`
      varying vec3 N,view,world;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        view=-v.xyz;
        world=position;
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:tintField+densityField+`
      varying vec3 N,view,world;
      uniform vec3 tint;
      uniform float amount,mode;
      void main(){
        vec3 n=normalize(N);
        float edge=pow(1.-clamp(abs(dot(normalize(view),n)),0.,1.),1.8);
        float key=max(0.,dot(n,normalize(vec3(-.5,.75,.35))));
        vec3 col=pigment(world,tint,mode);
        gl_FragColor=vec4(col,amount*paper(world)*(.06+.20*key+.64*edge));
      }`
  })
}

// Vertices are genuine atlas landmarks. Pair a coarse triangulation with a
// few lifted strands to preserve negative space between bones and organs.
function weave(geo,seed,spread){
  const rand=random(seed)
  const pts=[],edges=[],lineValues=[],faces=[],faceValues=[]
  const a=geo.attributes.position,indices=geo.index.array
  const p=Array.from({length:a.count},(_,i)=>V().fromBufferAttribute(a,i))
  const seen=new Set()
  const noise=()=>rand()+rand()-1
  const moved=(v,k)=>V(v.x+k*noise(),v.y+k*noise(),v.z+k*noise())
  const edge=(u,v,strength)=>{
    edges.push(...u,...v)
    lineValues.push(strength,strength*(.35+rand()*.78))
  }
  for(const v of p){
    if(rand()<.24)pts.push([v,ice,.003+rand()*.006,.15+rand()*.31,.39])
  }
  for(let i=0;i<indices.length;i+=3){
    const tri=[indices[i],indices[i+1],indices[i+2]]
    const light=Math.pow(rand(),4)
    for(let j=0;j<3;j++){
      const a=tri[j],b=tri[(j+1)%3]
      const u=p[a],v=p[b],key=Math.min(a,b)*p.length+Math.max(a,b)
      faces.push(...u)
      faceValues.push(.05+light*.64)
      if(seen.has(key))continue
      seen.add(key)
      const len=u.distanceTo(v)
      if(len<.002)continue
      const k=(.22+Math.pow(rand(),1.9)*.95)*Math.min(1,len/.013)
      edge(u,v,k)
      if(rand()<.23&&len>.009){
        const distal=(Math.abs(v.x)>.206&&v.y<.945)||v.y<.12
        const w=moved(v,distal?Math.min(spread,.0025):spread)
        edge(u,w,.15+.42*rand())
        edge(w,p[tri[(j+2)%3]],.32)
        if(rand()<.3)pts.push([w,ice,.005,.48,.4])
      }
    }
  }
  function geometry(values,weight){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(values,3))
    g.setAttribute('intensity',new T.Float32BufferAttribute(weight,1))
    return g
  }
  return {edges:geometry(edges,lineValues),faces:geometry(faces,faceValues),pts}
}
function silk(env,color,amount,mode,facet=false){
  return new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,
    uniforms:{tint:{value:rgb(color)},amount:{value:amount},mode:{value:mode},pixel:env.pixel,facet:{value:+facet}},
    vertexShader:tintField+densityField+`
      attribute float intensity;
      uniform vec3 tint;
      uniform float amount,mode,pixel,facet;
      varying vec3 c;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        vec3 world=position;
        float pxPerMeter=pixel/max(.01,-v.z);
        float detail=clamp(sqrt(pxPerMeter/1050.),.54,1.42);
        float weight=.7*paper(world)+.12;
        c=pigment(world,tint,mode)*(amount*intensity*weight*mix(detail,1.,facet));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`
  })
}
function tissue(env,scene,name,color,density,fill,mode=0,scatter=.008){
  const table=env.tissue??={}
  const group=table[name]??=weave(env.parts[name],name.length*17,scatter)
  const net=new T.LineSegments(group.edges,silk(env,color,density,mode))
  net.renderOrder=10
  scene.add(net)
  if(fill)mesh(scene,group.faces,silk(env,color,fill,mode,true),9)
  if(density>.18){
    const {styleData}=sparks(scene,env,group.pts,11).geometry.attributes
    for(let i=0;i<styleData.count;i++)styleData.setY(i,styleData.getY(i)*Math.min(1,density*2))
  }
}
// Reduce the projection of tissue behind the orbits. Both occluders are in
// model space; they fade out as the viewer orbits toward the back of the skull.
function orbits(scene){
  const shade=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      varying float front;
      varying vec3 normalView;
      void main(){
        front=smoothstep(.12,.85,normalMatrix[2].z*.015);
        normalView=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float front;
      varying vec3 normalView;
      void main(){
        float fade=smoothstep(.17,.95,abs(normalize(normalView).z));
        gl_FragColor=vec4(.008,.009,.01,.68*fade*front);
      }`
  })
  for(const s of [-1,1]){
    const hollow=mesh(scene,new T.SphereGeometry(1,16,12),shade,13)
    hollow.position.set(s*.032,1.601,.054)
    hollow.scale.set(.023,.017,.015)
    hollow.rotation.z=s*.16
  }
}
// Each atlas surface retains its own shape, light absorption and rhythm.
// Positions are in absolute atlas coordinates so the roots of the lungs stay
// pinned at the bronchi as the diaphragm moves.
function organMaterial(tint,strength,kind){
  return new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    uniforms:{tint:{value:rgb(tint)},strength:{value:strength},kind:{value:kind},time:{value:0}},
    vertexShader:beatGLSL+`
    uniform float kind,time;
    varying vec3 normalView,positionView,w;
    varying float activity;
    void main(){
      w=position;
      activity=0.;
      if(kind==1.){
        float beat=heartbeat(time,0.);
        vec3 axis=vec3(.02,1.342,.021);
        vec3 d=w-axis;
        float falloff=smoothstep(.001,.08,length(d));
        w=axis+d*(1.-vec3(.1,.072,.089)*beat*falloff);
        w.xz+=vec2(d.z,-d.x)*beat*falloff*.082;
        activity=beat;
      }else if(kind==2.){
        float inhale=.5-.5*cos(time*1.31);
        float lower=1.-smoothstep(1.16,1.41,w.y);
        w.xz*=1.+.045*inhale*lower;
        w.y-=.012*inhale*lower;
        activity=inhale*.71;
      }else if(kind==3.){
        activity=.48+.45*sin(44.*w.x+21.*w.z+time*1.6+sin(w.y*57.));
      }else if(kind==4.){
        activity=.25+.23*sin(40.*w.y+17.*w.x+time*1.7);
      }
      vec4 mv=modelViewMatrix*vec4(w,1.);
      normalView=normalMatrix*normal;
      positionView=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:tintField+`
    uniform vec3 tint;
    uniform float strength;
    varying vec3 normalView,positionView,w;
    varying float activity;
    void main(){
      vec3 n=normalize(normalView),v=normalize(positionView);
      float rim=pow(1.-clamp(abs(dot(n,v)),0.,1.),1.8);
      float light=.5+.5*dot(n,normalize(vec3(-.54,.8,.42)));
      float gleam=pow(max(0.,dot(n,normalize(v+vec3(-.52,.62,.44)))),22.);
      float fibre=pow(.5+.5*cos(dot(w,vec3(69.,595.,42.))+sin(53.*w.x+12.*w.y)*2.),6.);
      float edge=rim*(.57+.56*light);
      float heat=spectralField(w)+.046*activity-.095*rim;
      vec3 hue=mix(spectrum(heat),tint,.42-.29*smoothstep(1.47,1.54,w.y));
      vec3 c=hue*(.22+.66*light*light+.36*activity+.56*edge+.1*fibre);
      c+=vec3(.99,.98,.95)*(.22*gleam+.135*edge);
      gl_FragColor=vec4(c,clamp(strength*(.38+.28*light+edge+.13*activity),0.,.9));
    }`
  })
}
export function anatomy(env,scene,dynamic){
  orbits(scene)
  const shadow=capillaries(env,dynamic)
  for(const [key,c,a,mask] of [
    ['skeleton',0xeeeae3,.43,1],['veins',0x096eff,.255,0],['arteries',0xfb8104,.34,0],
    ['organs',0xc1bcb7,.087,1]
  ])mesh(scene,env.parts[key],xray(c,a,mask),2)
  tissue(env,scene,'bones',0xfffaf4,.46,.106,1,.012)
  const organs=[]
  for(const [key,amount,type] of [
    ['brain',.31,3],['airways',.72,2],['lungs',.6,2],
    ['liver',.48,4],['kidneys',.94,4],['stomach',.54,4],
    ['spleen',.73,4],['pancreas',.56,4],['bladder',.37,4],
    ['bowel',.39,4],['heart',.81,1]
  ]){
    const material=organMaterial(palette[key],amount,type)
    const obj=mesh(dynamic,env.parts[key],material,1)
    obj.name=key
    organs.push(obj)
  }
  // Organ highlights are separate from the structural mesh. Attach the
  // filaments to the same moving tissue rather than leaving a static imprint.
  const heart=new T.Group(),lungs=new T.Group()
  dynamic.add(heart,lungs)
  tissue(env,heart,'chord',palette.heart,.48,.156,0,.006)
  tissue(env,lungs,'breath',palette.lungs,.35,.089,.66,.009)
  tissue(env,dynamic,'cortex',palette.brain,.34,.091,.93,.005)
  tissue(env,dynamic,'viscera',palette.liver,.37,.092,.52,.007)
  tissue(env,dynamic,'folds',palette.bowel,.26,.09,.58,.006)
  const lights=sparks(dynamic,env,[
    [V(.035,1.3,.04),palette.heart,.235,.22,1],[V(.047,1.285,.06),palette.heart,.137,.21,1],
    [V(.002,1.647,-.03),palette.brain,.203,.069,1],
    [V(-.081,1.311,.001),palette.lungs,.201,.18,1],[V(.092,1.325,.001),palette.lungs,.172,.18,1],
    [V(-.047,1.184,.054),palette.liver,.195,.16,1],
    [V(-.061,1.103,-.022),palette.kidneys,.093,.24,1],[V(.063,1.12,-.025),palette.kidneys,.093,.24,1]
  ],8)
  return time=>{
    shadow.value=time
    for(const o of organs)o.material.uniforms.time.value=time
    const beat=pulse(time)
    const inhale=.5-.5*Math.cos(time*1.31)
    heart.scale.set(1-.078*beat,1-.053*beat,1-.07*beat)
    heart.position.set(.00156*beat,1.342*.053*beat,.00147*beat)
    lungs.scale.set(1+.022*inhale,1+.042*inhale,1+.022*inhale)
    lungs.position.y=-1.41*.042*inhale
    const a=lights.geometry.attributes.styleData
    a.setY(0,.085+.22*beat);a.setY(1,.113+.163*beat)
    a.setY(3,.16+.155*inhale);a.setY(4,.16+.155*inhale)
    a.needsUpdate=true
  }
}
// Continue a few folds of the atlas into shadow. The outside edges come
// from the same triangles on every scale, so they do not jump on a turn.
// Fade by the distance to the source vertex and the angle of incidence.
function penumbra(veil){
  const rand=random(714),offset=()=>rand()+rand()-1
  const {position,normal}=veil.attributes,ix=veil.index.array
  const coords=[],axes=[],weights=[]
  const fringe=Array.from({length:position.count},(_,i)=>{
    const p=V().fromBufferAttribute(position,i),n=V().fromBufferAttribute(normal,i)
    const end=p.y<.12||(p.y<.96&&Math.abs(p.x)>.216)
    const scale=end?.47:1
    const vec=n.clone().addScaledVector(V(offset(),offset(),offset()),.48).normalize()
    const sample=(d,a)=>({p:p.clone().addScaledVector(vec,d*scale),n,a})
    return [sample(0,.15),sample(.023+.036*rand(),.033+.047*rand()),sample(.082+rand()*.064,.001)]
  })
  function segment(u,v,k){
    if(u.p.distanceToSquared(v.p)>.165**2)return
    coords.push(u.p,v.p)
    axes.push(...u.n,...v.n)
    weights.push(k*u.a,k*v.a)
  }
  for(let i=0;i<ix.length;i+=3){
    const [a,b,c]=[fringe[ix[i]],fringe[ix[i+1]],fringe[ix[i+2]]]
    const k=.3+.68*rand()
    if(rand()<.67)segment(a[1],b[1],k)
    if(rand()<.48)segment(c[0],a[1],k)
    if(rand()<.34){
      segment(a[1],c[2],k)
      segment(c[2],b[1],k)
    }
  }
  const geo=new T.BufferGeometry().setFromPoints(coords)
  geo.setAttribute('axis',new T.Float32BufferAttribute(axes,3))
  geo.setAttribute('exposure',new T.Float32BufferAttribute(weights,1))
  return geo
}
function spill(env,scene,index){
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
    uniforms:{amount:{value:[1.1,1.08,1,.43,.75,.91,.46][index]}},
    vertexShader:`
      attribute float exposure;
      attribute vec3 axis;
      uniform float amount;
      varying float strength;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        float slope=abs(dot(normalize(normalMatrix*axis),normalize(mv.xyz)));
        strength=amount*exposure*(1.-smoothstep(.1,.84,slope));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float strength;
      void main(){gl_FragColor=vec4(vec3(.86,.91,.95)*strength,1.);}`
  })
  env.fringe??=penumbra(env.parts.veil)
  const strands=new T.LineSegments(env.fringe,material)
  strands.name='Peripheral tissue'
  scene.add(strands)
}
export function shell(env,scene,index){
  spill(env,scene,index)
  // The same ghosted anatomy links all worlds. The veil is an open web,
  // never a filled outline or a clipping mask.
  const body=index===2
  if(!body){
    const k=[.89,.78,1,.72,.63,.77,.71][index]
    tissue(env,scene,'bones',0xe4e3df,.35*k,.055*k,.66,.012)
    mesh(scene,env.parts.skeleton,xray(0xdcdad4,.25*k,.9),3)
  }
  // Keep the translucent finger edges legible where the coarse veil has
  // too few triangles to describe the actual depth of a fingertip.
  if(!env.hands){
    const skin=env.parts.skin,idx=skin.index.array,pos=skin.attributes.position
    const faces=[]
    for(let i=0;i<idx.length;i+=3){
      const j=idx[i]
      if(Math.abs(pos.getX(j))>.192&&pos.getY(j)<.965)
        faces.push(idx[i],idx[i+1],idx[i+2])
    }
    env.hands=new T.BufferGeometry().setIndex(faces)
    for(const key of ['position','normal'])env.hands.setAttribute(key,skin.attributes[key])
  }
  const rim=xray(0xd0d8dd,.53)
  rim.fragmentShader=rim.fragmentShader.replace('amount*paper(world)',
    'amount*paper(world)*smoothstep(.2,.237,abs(world.x))*(1.-smoothstep(.85,.935,world.y))')
  mesh(scene,env.hands,rim,3)
  tissue(env,scene,'veil',0xe0e1e2,body?.55:.63,body?.077:.078,.92,.026)
}
