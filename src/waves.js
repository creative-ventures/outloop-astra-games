import * as T from 'three'
import {V,rgb,mesh} from './art.js'
import {clavicleGLSL,beatGLSL,localColor,heartOrigin} from './physiology.js'

// Two vertices per cross section make a soft sleeve around the 3D trunk.
// The centred halo follows the vessel tangent at every camera angle.
export function waveGeometry(){
  const p=[],tangent=[],properties=[],tints=[],ix=[]
  const dir=V()
  function append(points,i,distance,radius,supply,order){
    const j=p.length/3,stop=points.length-1
    const a=Math.max(i-1,0),b=Math.min(i+1,stop)
    dir.subVectors(points[b],points[a])
    const v=points[i],color=rgb(localColor(v,supply?0xff8405:0x01d0ff))
    for(const side of [-1,1]){
      p.push(...v)
      tangent.push(...dir)
      properties.push(distance,radius*side,order)
      tints.push(...color,+supply)
    }
    if(i>0)ix.push(j-2,j-1,j,j,j-1,j+1)
  }
  function finish(){
    const geo=new T.BufferGeometry()
    for(const [name,data,size] of [['position',p,3],['axis',tangent,3],['prop',properties,3],['tint',tints,4]])
      geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
    geo.setIndex(ix)
    return geo
  }
  return {append,finish}
}

export function waves(scene,geometry,uniforms){
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,
    blending:T.AdditiveBlending,forceSinglePass:true,
    vertexShader:clavicleGLSL+`
      attribute vec3 prop,axis;
      attribute vec4 tint;
      uniform vec3 profile;
      uniform vec4 detail;
      uniform float pixel;
      varying vec4 data,colour;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vec3 tangent=mat3(modelViewMatrix)*axis;
        vec2 side=vec2(-tangent.y,tangent.x);
        float px=max(.001,-mv.z)/pixel;
        float radius=abs(prop.y);
        float w=max(4.8*px,radius*(4.9-1.6*profile.y));
        mv.xy+=side/max(.000001,length(side))*sign(prop.y)*w;
        gl_Position=projectionMatrix*mv;
        float gain=clamp(radius/px*1.72,.1,1.)*(1.-.2*prop.z);
        // The city centre and the star have their own pulse, so keep the trunk
        // dimmer where it would otherwise draw over their faces.
        float centre=1.-smoothstep(.028,.107,distance(position.xy,vec3(${heartOrigin}).xy));
        float surface=(1.-.12*profile.y)*(1.-.29*centre*profile.y);
        data=vec4(prop.x,sign(prop.y),gain*surface*clavicleGain(position,detail.xy),centre);
        colour=tint;
      }`,
    fragmentShader:beatGLSL+`
      uniform float time;
      uniform vec3 profile;
      uniform vec4 detail;
      varying vec4 data,colour;
      void main(){
        float u=data.x,v=abs(data.y);
        float surge=heartbeat(time,u);
        float tail=heartbeat(time,u+.063);
        float artery=colour.a;
        float line=exp(-v*v*56.);
        float fringe=exp(-v*v*5.)*(1.-v);

        float road=profile.y;
        float rails=line*(1.-road*.12);
        float link=.5+.5*cos(u*591.-time*6.6);
        float stream=.5+.5*sin(u*174.-time*10.);
        float glint=pow(link,5.)*stream;
        float micro=detail.x+detail.y;
        float textureLight=detail.z*glint+.5*detail.w*link;
        vec3 lamp=mix(colour.rgb,vec3(1.,.96,.89),.14+.32*surge);
        lamp=mix(lamp,mix(vec3(.08,.79,1.),vec3(1.,.56,.09),artery),road*.65);
        float intensity=.128+.21*road+.11*textureLight+surge*(.69+.25*textureLight)+.162*tail;
        intensity=mix(intensity,.103+.48*surge+.23*tail,micro);
        float glow=fringe*(.022+.07*road+.29*surge+.1*tail)*(1.-.24*micro);
        float gain=mix(.66,1.,artery)*data.z*profile.z*(1.-.19*road)*(1.-.18*data.w*(detail.z+detail.w));
        gl_FragColor=vec4((lamp*rails*intensity+colour.rgb*glow)*gain,1.);
      }`
  })
  mesh(scene,geometry,mat,2).frustumCulled=false
  // Use the very same projected sleeve beneath the main roads, keeping a
  // little negative space against the roof lights even when seen edge-on.
  const shadow=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,
    forceSinglePass:true,vertexShader:mat.vertexShader,
    fragmentShader:`
      uniform vec3 profile;
      varying vec4 data;
      void main(){
        float width=1.-smoothstep(.07,.87,abs(data.y));
        float weight=profile.y*profile.y*profile.y;
        gl_FragColor=vec4(.019,.017,.02,.38*width*data.z*weight);
      }`
  })
  const underlay=mesh(scene,geometry,shadow,-2)
  underlay.frustumCulled=false
  return underlay
}
