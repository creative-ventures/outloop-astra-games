import * as T from 'three'
import {V,instances,matrix,random,rgb,TAU} from './art.js'
import {beatGLSL,palette,heartOrigin} from './physiology.js'
import {ecliptic,orbitFrame,orbitMotion} from './ephemeris.js'

// Each site describes the whole lit region. Its planet is a small part
// of that volume, the rest is starlight, dust and the vascular network.
export const sites=[
  // name, organ, centre, radius, inclination
  ['Sun','heart',V(...heartOrigin),.036,-.1],
  ['Mercury','kidneys',V(-.065,1.097,-.015),.013,.11],
  ['Venus','brain',V(0,1.644,0),.029,-.22],
  ['Earth','lungs',V(-.078,1.321,.043),.025,-.4],
  ['Mars','kidneys',V(.063,1.11,-.02),.016,-.3],
  ['Jupiter','liver',V(-.057,1.188,.055),.032,.15],
  ['Saturn','stomach',V(.069,1.195,.044),.024,-.36],
  ['Uranus','bowel',V(.009,1.054,.046),.022,1.36],
  ['Neptune','lungs',V(.092,1.36,.024),.021,.39]
]

// Project the same Natural Earth data as Planet onto the turning globe.
function continents(sphere,coasts){
  const pos=sphere.attributes.position,land=[],rows=new Map()
  for(let i=0;i<pos.count;i++){
    const lat=Math.asin(pos.getY(i))*180/Math.PI
    const lon=Math.atan2(pos.getX(i),pos.getZ(i))*180/Math.PI
    if(!rows.has(lat)){
      const crossings=[]
      for(const ring of coasts){
        let [a,b]=ring.at(-1)
        for(const [x,y] of ring){
          if((b>lat)!==(y>lat))crossings.push(a+(x-a)*(lat-b)/(y-b))
          a=x;b=y
        }
      }
      rows.set(lat,crossings)
    }
    let inside=0
    for(const x of rows.get(lat))if(x>lon)inside=1-inside
    land.push(inside)
  }
  sphere.setAttribute('land',new T.Float32BufferAttribute(land,1))
}
const noise=`
  float hash(vec3 p){
    p=fract(p*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float grain(vec3 p){
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec3 u=vec3(1.,0.,0.);
    return mix(mix(mix(hash(i),hash(i+u),f.x),mix(hash(i+u.yxz),hash(i+u+u.yxz),f.x),f.y),
      mix(mix(hash(i+u.yzx),hash(i+u+u.yzx),f.x),mix(hash(i+vec3(0.,1.,1.)),hash(i+1.),f.x),f.y),f.z);
  }
  float clouds(vec3 p){
    return .52*grain(p)+.28*grain(p*2.35)+.14*grain(p*5.31)+.06*grain(p*13.4);
  }
`
const frames=orbitFrame(sites),drift=orbitMotion(frames)
const radii=sites.map(([,,,r],i)=>r*[.58,.53,.52,.58,.54,.56,.58,.49,.58][i])
const focus=`
  float resolve(vec4 mv){
    float span=projectionMatrix[1].y*.5/max(.01,-mv.z);
    return smoothstep(.72,2.4,span);
  }
`
function worlds(){
  return new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:drift+focus+`
      uniform float time;
      attribute float land;
      attribute vec3 pigmentIn;
      varying vec3 normalView,view,surface,solar,pigment;
      varying float continent,kind,detail;
      void main(){
        kind=float(gl_InstanceID);
        pigment=pigmentIn;
        float spin=time*(.044+.011*kind)+(kind==3.?-.51:0.);
        float c=cos(spin),s=sin(spin);
        vec3 n=vec3(position.x*c+position.z*s,position.y,position.z*c-position.x*s);
        vec4 p=instanceMatrix*vec4(n,1.);
        p.xyz+=travel(kind,time);
        vec4 v=modelViewMatrix*p;
        gl_Position=projectionMatrix*v;
        view=-v.xyz;
        normalView=normalMatrix*mat3(instanceMatrix)*n;
        vec3 l=vec3(${heartOrigin})-instanceMatrix[3].xyz;
        solar=normalMatrix*vec3(l.xy,.062);
        detail=resolve(v);
        continent=land;
        surface=position;
      }`,
    fragmentShader:beatGLSL+noise+`
      uniform float time;
      varying vec3 normalView,view,surface,solar,pigment;
      varying float continent,kind,detail;
      void main(){
        vec3 n=normalize(normalView),v=normalize(view),p=normalize(surface);
        int id=int(kind+.5);
        float limb=1.-clamp(dot(n,v),0.,1.);
        float rim=pow(limb,2.1);
        float rough=clouds(p*8.);
        float fine=grain(p*63.);
        float lat=p.y+.021*(rough-.5);
        vec3 silver=vec3(1.,.98,.93);
        vec3 hue;
        float opacity;
        if(id==0){
          float conv=clouds(p*14.+.27*time+rough*2.);
          float spot=clouds(p*4.+.09*time);
          float power=.19*rough+.43*conv+.16*fine+.12*spot;
          float beat=heartbeat(time,0.);
          hue=mix(pigment,silver,smoothstep(.22,.69,power)*.79+beat*.1);
          hue+=vec3(.25,.36,.19)*rim;
          opacity=.78+.17*detail;
        }else{
          // Detail is relief in a single pigment, including the Earth's
          // coasts and the equatorial belts of the gas giants.
          float relief=.61*rough+.39*fine;
          if(id==2)relief=clouds(p*vec3(3.,14.,3.)+3.*rough);
          if(id==3)relief=.29*rough+.58*smoothstep(.35,.68,continent+.19*(rough-.5))+.14*fine;
          if(id==4)relief+=.31*smoothstep(.89,.99,abs(lat));
          if(id==5||id==6){
            relief=.51+.15*sin(23.*lat)+.12*sin(58.*lat)+.063*sin(119.*lat)+.35*(rough-.5);
            if(id==5)relief+=.33*(1.-smoothstep(.48,1.,length((p-vec3(-.2,-.31,.925))*vec3(5.,10.,2.))));
          }
          if(id>=7)relief=.43+.19*rough+.11*cos(21.*lat)+.045*cos(83.*lat);
          float incidence=dot(n,normalize(solar));
          float diffuse=smoothstep(-.21,.86,incidence);
          float day=smoothstep(-.09,.12,incidence);
          float line=exp(-19.*abs(incidence));
          float etch=.5+.5*cos((lat+.02*rough)*92.);
          float light=.105+.18*relief+diffuse*(.42+.4*relief)+.058*day*etch;
          hue=pigment*light+mix(pigment,silver,.43)*(.65*rim+.27*line);
          hue+=silver*.28*diffuse*smoothstep(.44,.9,relief);
          opacity=.56+.14*detail+.17*rim;
        }
        gl_FragColor=vec4(hue,opacity);
      }`
  })
}

export function solarSystem(env,dynamic,field){
  const sphere=new T.SphereGeometry(1,80,48)
  continents(sphere,env.coasts)
  const pigments=sites.flatMap(([,organ])=>rgb(palette[organ]).toArray())
  sphere.setAttribute('pigmentIn',new T.InstancedBufferAttribute(new Float32Array(pigments),3))
  ecliptic(env,dynamic,sites,frames,radii)
  instances(dynamic,sphere,worlds(),sites.map(([,,p,,a],i)=>{
    const r=radii[i]
    return matrix(...p,r,r,r,a)
  }),9).name='Solar system'
  companions(dynamic)
  const rand=random(991),scatter=()=>rand()+rand()-1
  const vertices=[],wireColors=[]
  // A sparse rotating wire surface bridges the finer atlas mesh and the
  // shaded relief. Segment coordinates are local to the moving planet.
  const facets=new T.WireframeGeometry(new T.IcosahedronGeometry(1,2))
  const corners=facets.attributes.position
  const centres=[],rates=[]
  for(const [id,[,organ,p]] of sites.entries()){
    for(let i=0;i<corners.count;i++){
      const n=V().fromBufferAttribute(corners,i)
      const glow=rgb(palette[organ]).lerp(rgb(0xfffcf3),.52)
      centres.push(...p)
      rates.push(id,.044+.011*id)
      vertices.push(n.multiplyScalar(radii[id]))
      wireColors.push(...glow.multiplyScalar(id===0?.21:.35))
    }
  }
  const lattice=new T.BufferGeometry().setFromPoints(vertices)
  lattice.setAttribute('pivot',new T.Float32BufferAttribute(centres,3))
  lattice.setAttribute('spinRate',new T.Float32BufferAttribute(rates,2))
  lattice.setAttribute('tint',new T.Float32BufferAttribute(wireColors,3))
  const frame=new T.LineSegments(lattice,new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0}},
    vertexShader:drift+focus+`
      attribute vec3 pivot,tint;
      attribute vec2 spinRate;
      uniform float time;
      varying vec3 c;
      void main(){
        float a=time*spinRate.y;
        vec3 v=vec3(position.x*cos(a)+position.z*sin(a),position.y,position.z*cos(a)-position.x*sin(a));
        vec4 mv=modelViewMatrix*vec4(pivot+travel(spinRate.x,time)+v,1.);
        float z=dot(normalize(normalMatrix*v),normalize(-mv.xyz));
        c=tint*(.68+.69*resolve(mv))*(.12+.85*smoothstep(-.32,.1,z));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'
  }))
  frame.name='Planet facets'
  frame.renderOrder=10
  dynamic.add(frame)
  const lines=[],tints=[],ids=[]
  // Loose magnetic arches rise out of the Sun. They share the vessel beat
  // at the root and become finer as they pass into the surrounding dust.
  const centre=sites[0][2],r=radii[0]
  function segment(a,b,hue,light,id){
    lines.push(a,b)
    const col=rgb(hue).multiplyScalar(light)
    tints.push(...col,...col)
    ids.push(id,id)
  }
  for(let i=0;i<37;i++){
    const n=V().setFromSphericalCoords(1,Math.acos(2*rand()-1),TAU*rand())
    const side=V(scatter(),scatter(),scatter()).cross(n).normalize()
    const length=r*(.54+rand()**2*1.63)
    const root=centre.clone().addScaledVector(n,r*.68)
    const glow=i%4?0xff4431:0xffae6d
    for(let k=0;k<3;k++){
      let prev
      for(let j=0;j<=15;j++){
        const a=j*Math.PI/15,w=Math.sin(a)
        const v=root.clone().addScaledVector(side,(.39+.031*k)*Math.cos(a)*length)
          .addScaledVector(n,(1.+.054*k)*w*length)
        if(prev)segment(prev,v,glow,(.033+.13*rand())*(1.-.69*w),0)
        if(k===1&&j%2===0)field.add(v,glow,r*.59,.15,1,n.clone().multiplyScalar(.002),i+a)
        prev=v
      }
    }
  }
  field.add(centre,0xff291a,.117,.37,1,V(),0)
  field.add(centre,0xffcd98,.045,.36,1,V(),0)
  // Saturn's inclined ring is a group of narrow broken filaments.
  const [,,saturn,,tilt]=sites[6],plane=new T.Euler(-1.18,0,tilt,'ZXY')
  for(const band of [1.32,1.56,1.68,1.77,2.0,2.06]){
    let prev
    for(let i=0;i<=92;i++){
      const a=i/92*TAU
      const u=V(Math.cos(a),Math.sin(a),scatter()*.018).multiplyScalar(band*radii[6]).applyEuler(plane)
      const p=u.clone().add(saturn)
      const shade=u.z<0?.44:1
      if(prev)segment(prev,p,palette.stomach,shade*(.19+.45*rand()),6)
      prev=p
    }
  }
  const filaments=new T.BufferGeometry().setFromPoints(lines)
  filaments.setAttribute('tint',new T.Float32BufferAttribute(tints,3))
  filaments.setAttribute('bodyId',new T.Float32BufferAttribute(ids,1))
  const silk=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0}},
    vertexShader:drift+focus+beatGLSL+`
      attribute vec3 tint;
      attribute float bodyId;
      uniform float time;
      varying vec3 light;
      void main(){
        vec3 p=position+travel(bodyId,time);
        float beat=heartbeat(time,bodyId*.021);
        if(bodyId==0.){
          vec3 radius=p-vec3(${heartOrigin});
          p+=radius*(.07*beat+.056*sin(time*.8+p.y*164.));
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        light=tint*(.61+.62*resolve(mv))*(.87+.34*beat);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:'varying vec3 light; void main(){gl_FragColor=vec4(light,1.);}'
  })
  const loops=new T.LineSegments(filaments,silk)
  loops.name='Solar filaments'
  loops.renderOrder=10
  dynamic.add(loops)
}

// A small lunar system follows each moving centre. The periods are
// compressed for the viewer, with the innermost satellite moving fastest.
function companions(dynamic){
  const paths=[
    // primary, radius of orbit, speed, initial phase, moon radius
    [3,.038,.39,1.7,.0049],
    [5,.042,.56,.14,.0032],[5,.049,.42,3.98,.0024],
    [5,.056,.29,5.17,.0036],[5,.063,.2,1.61,.0033]
  ]
  const moons=new T.SphereGeometry(1,20,12)
  const params=paths.flatMap(([id,radius,speed,phase])=>[id,radius,speed,phase])
  moons.setAttribute('orbit',new T.InstancedBufferAttribute(new Float32Array(params),4))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,uniforms:{time:{value:0}},
    vertexShader:drift+`
      attribute vec4 orbit;
      uniform float time;
      varying vec3 centre,pt,lit;
      varying float rad;
      void main(){
        float id=orbit.x,phase=orbit.w+time*orbit.z;
        rad=id==3.?${radii[3]}:${radii[5]};
        vec3 base=instanceMatrix[3].xyz+travel(id,time);
        vec3 u=id==3.?vec3(.692,.722,0.):vec3(.989,.148,0.);
        float slope=id==3.?.61:.18;
        vec3 v=vec3(-u.y*slope,u.x*slope,sqrt(1.-slope*slope));
        vec3 delta=orbit.y*.58*(u*cos(phase)+v*sin(phase));
        centre=(modelViewMatrix*vec4(base,1.)).xyz;
        pt=(modelViewMatrix*vec4(base+delta+mat3(instanceMatrix)*position,1.)).xyz;
        vec3 L=normalize(vec3(${heartOrigin})+vec3(0.,0.,.025)-base-delta);
        float key=max(0.,dot(normal,L));
        float fresnel=pow(max(0.,1.-abs((normalMatrix*normal).z)),2.);
        lit=vec3(1.,.945,.84)*(.26+.79*key+.33*fresnel);
        gl_Position=projectionMatrix*vec4(pt,1.);
      }`,
    fragmentShader:`
      varying vec3 centre,pt,lit;
      varying float rad;
      void main(){
        vec3 d=normalize(pt);
        if(dot(pt-centre,d)>0.&&length(cross(d,centre))<rad)discard;
        gl_FragColor=vec4(lit,.49);
      }`
  })
  const transforms=paths.map(([id,,,,radius])=>matrix(...sites[id][2],radius*.49))
  instances(dynamic,moons,material,transforms,12).name='Moons'
}
