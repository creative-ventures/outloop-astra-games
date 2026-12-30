import * as T from 'three'
import {V,random,mesh} from './art.js'
import {beatGLSL} from './physiology.js'
import {dusk} from './falloff.js'

// The projected vascular shadow grows from measured points of the live
// circulation. Its finer divisions are an illustration, separate from the
// anatomical vessels, with the same time of arrival at every junction.
export function capillaries(env,dynamic){
  const {shade,radiance}=dusk(env)
  const rand=random(8134),jitter=()=>rand()+rand()-1
  const positions=[],tangents=[],styles=[],ix=[]
  const axis=V()
  function strand(pts,start,radius,warm,tip){
    let distance=start
    const end=pts.length-1,arrival=[]
    for(let i=0;i<=end;i++){
      const p=pts[i],u=i/end
      if(i)distance+=p.distanceTo(pts[i-1])
      arrival.push(distance)
      const n=positions.length/3
      axis.subVectors(pts[Math.min(i+1,end)],pts[Math.max(0,i-1)])
      const gain=shade(p.x,p.y)**.73*(1-.91*T.MathUtils.smoothstep(radiance(p.x,p.y),.24,.82))
      const width=radius*(1-(tip?.94:.65)*u**1.52)
      for(const sign of [-1,1]){
        positions.push(...p)
        tangents.push(...axis)
        styles.push(sign*width,distance,gain,warm)
      }
      if(i)ix.push(n-2,n-1,n,n,n-1,n+1)
    }
    return arrival
  }
  function divide(p,angle,depth,start,radius,len,warm,bias){
    if(depth<2&&shade(p.x,p.y)<.003)return
    const count=Math.ceil(len/.005)+2,pts=[p]
    let curve=jitter()*.085
    const rise=.44*jitter()
    for(let k=0;k<count;k++){
      curve=.57*curve+.091*jitter()+bias/count
      angle+=curve
      p=p.clone().addScaledVector(V(Math.cos(angle),Math.sin(angle),rise+.17*jitter()),len/count)
      pts.push(p)
    }
    const arrival=strand(pts,start,radius,warm,depth===0)
    if(!depth)return
    for(const side of [-1,1]){
      const k=side===1?count:Math.floor(count*(.55+.45*rand()))
      const a=pts[k].clone().sub(pts[k-1])
      divide(pts[k],Math.atan2(a.y,a.x)+side*(.21+.53*rand()),depth-1,arrival[k],
        radius*(.57+.26*rand()),len*(.49+.34*rand()),warm,-side*rand()*.31)
    }
  }
  function root(x,y){
    let best,d2=Infinity
    for(const {points,supply,origin,lengths} of env.tracks){
      if(!supply)continue
      for(let i=0;i<points.length;i++){
        const p=points[i],d=(p.x-x)**2+(p.y-y)**2
        if(d<d2){best={p,start:origin+lengths[i]};d2=d}
      }
    }
    return best
  }
  for(const s of [-1,1]){
    function fan(warm,x,y,...knots){
      const {p,start}=root(s*x,y)
      const path=new T.CatmullRomCurve3([p,...knots.map(([a,b,z])=>V(s*a+.019*jitter(),b+.02*jitter(),z))])
      const pts=path.getSpacedPoints(Math.ceil(path.getLength()/.0032))
      const arrival=strand(pts,start,.00146,warm,true)
      let side=1
      for(let i=4;i<pts.length-1;i+=3+Math.floor(rand()*6)){
        const o=pts[i],dir=pts[i+1].clone().sub(pts[i-1])
        const alpha=Math.atan2(dir.y,dir.x)+side*(.37+rand()*.63)
        const len=.033+rand()*.052
        divide(o,alpha,3,arrival[i],.00056+rand()*.00033,len,warm,-side*.25)
        side=-side
      }
    }
    fan(.63,.04,1.64,[.084,1.67,-.032],[.122,1.644,-.062],[.159,1.57,-.04],[.23,1.518,-.09])
    fan(.08,.02,1.69,[.058,1.74,.01],[.115,1.76,-.049],[.192,1.734,-.07])
    fan(.24,.03,1.5,[.087,1.487,-.029],[.14,1.52,.04],[.218,1.502,.018],[.296,1.43,-.04])
    fan(.81,.125,1.415,[.191,1.44,.012],[.259,1.403,-.053],[.288,1.291,-.06],[.353,1.237,-.03])
    fan(.16,.18,1.325,[.248,1.281,.02],[.265,1.193,.067],[.334,1.093,.017],[.348,1.005,-.05])
    fan(.76,.216,1.106,[.282,1.076,-.073],[.31,.989,-.048],[.37,.909,.016],[.381,.802,-.027])
    fan(.25,.263,.893,[.304,.855,.075],[.344,.782,.043],[.369,.687,-.03])
    fan(.33,.078,1.045,[.136,1.08,-.035],[.164,1.156,-.062],[.178,1.24,.032])
    fan(.79,.07,.87,[.148,.822,.013],[.176,.72,.035],[.156,.583,-.028],[.191,.481,-.064])
    fan(.19,.076,.525,[.127,.469,.015],[.176,.388,-.038],[.172,.274,.021],[.205,.163,-.04])
    fan(.52,.079,.186,[.114,.137,-.07],[.151,.053,.001],[.212,.013,.069])
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('axis',new T.Float32BufferAttribute(tangents,3))
  geo.setAttribute('flow',new T.Float32BufferAttribute(styles,4))
  geo.setIndex(ix)
  const time={value:0}
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
    forceSinglePass:true,side:T.DoubleSide,uniforms:{time,pixel:env.pixel},
    vertexShader:beatGLSL+`
      attribute vec3 axis;
      attribute vec4 flow;
      uniform float time,pixel;
      varying vec3 pigment;
      varying float v;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vec3 t=mat3(modelViewMatrix)*axis;
        vec2 side=vec2(-t.y,t.x);
        float px=max(.001,-mv.z)/pixel;
        float w=abs(flow.x)/px;
        float wave=heartbeat(time,flow.y);
        float size=max(2.4,2.7*w)*(1.+.14*wave);
        mv.xy+=side/max(.000001,length(side))*sign(flow.x)*size*px;
        gl_Position=projectionMatrix*mv;
        vec3 ink=mix(vec3(.04,.59,1.),vec3(.87,.41,.02),flow.w);
        pigment=ink*flow.z*(.55+.35*wave)*min(1.,w*1.1);
        v=sign(flow.x);
      }`,
    fragmentShader:`
      varying vec3 pigment;
      varying float v;
      void main(){
        float q=v*v;
        gl_FragColor=vec4(pigment*(.75*exp(-20.*q)+.25*exp(-4.*q)),1.);
      }`
  })
  mesh(dynamic,geo,mat).name='Capillary shadow'
  return time
}
