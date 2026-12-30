import * as T from 'three'
import {V,rgb,random,sparks} from './art.js'
import {palette,localColor,beatGLSL} from './physiology.js'
import {tintField} from './filaments.js'

// Local material colour for buildings, membranes and molecular shells. It is
// a geometry attribute so the worker and the interactive renderer agree.
export function regionalInstances(batch,matrices,amount){
  const values=[],baseline=rgb(0xf2f1ef)
  for(const transform of matrices){
    const p=V().setFromMatrixPosition(transform)
    const col=baseline.clone().lerp(rgb(localColor(p)),amount)
    values.push(...col)
  }
  batch.geometry.setAttribute('regional',new T.InstancedBufferAttribute(new Float32Array(values),3))
  const mat=batch.material
  mat.vertexShader='attribute vec3 regional;varying vec3 pigment;\n'+mat.vertexShader
    .replace('void main(){','void main(){pigment=regional;')
  mat.fragmentShader='varying vec3 pigment;\n'+mat.fragmentShader
    .replace('gl_FragColor=vec4(lit,','gl_FragColor=vec4(lit*pigment,')
}

// Scatter illumination on the original organ surfaces. Sampling by triangle
// area prevents dense folds of the source model turning into hotspots.
const emission=[
  // mesh, sample count, light diameter, intensity
  ['heart',196,.049,.025],['brain',300,.057,.033],
  ['airways',53,.031,.023],['lungs',462,.056,.024],
  ['liver',235,.058,.028],['kidneys',140,.043,.031],
  ['stomach',105,.042,.026],['spleen',35,.041,.016],
  ['pancreas',48,.038,.019],['bowel',262,.043,.021],['bladder',44,.043,.021]
]
export function organLight(env,scene){
  const rand=random(847),lights=[],travel=[]
  // Measure propagation from the nearest arterial segment, not the eye
  // or the two-dimensional projection. Reuse this timing on all scales.
  const feeders=env.tracks.filter(t=>t.supply&&!t.digit)
  const a=V(),b=V(),c=V()
  for(const [key,count,size,intensity] of emission){
    const g=env.parts[key],attr=g.attributes.position,index=g.index.array
    const cumulative=[]
    let area=0
    function triangle(i){
      a.fromBufferAttribute(attr,index[i])
      b.fromBufferAttribute(attr,index[i+1])
      c.fromBufferAttribute(attr,index[i+2])
    }
    for(let i=0;i<index.length;i+=3){
      triangle(i)
      area+=b.sub(a).cross(c.sub(a)).length()
      cumulative.push(area)
    }
    let tri=0
    for(let k=0;k<count;k++){
      const target=area*(k+rand())/count
      while(cumulative[tri]<target)tri++
      triangle(tri*3)
      const u=Math.sqrt(rand()),v=rand()
      const p=V().copy(a).multiplyScalar(1-u).addScaledVector(b,u*v).addScaledVector(c,u*(1-v))
      let best=Infinity,distance=0
      if(key!=='heart')for(const track of feeders){
        for(let i=0;i<track.points.length;i+=3){
          const d=track.points[i].distanceToSquared(p)
          if(d<best){best=d;distance=track.origin+track.lengths[i]+Math.sqrt(d)}
        }
      }
      const color=palette[key]
      lights.push([p,color,size*(.76+.47*rand()),intensity,1])
      travel.push(distance)
      if(k%2===0){
        lights.push([p,color,.003+rand()*.005,.42,.41])
        travel.push(distance)
      }
    }
  }
  const scatter=sparks(scene,env,lights,-1)
  scatter.geometry.setAttribute('distanceAlong',new T.Float32BufferAttribute(travel,1))
  const m=scatter.material
  // Retain the pigment of a pulse even over bright rooftops and stars.
  m.blending=T.NormalBlending
  m.premultipliedAlpha=true
  m.fragmentShader=m.fragmentShader.replace(/}\s*$/,`
    vec3 light=gl_FragColor.rgb;
    gl_FragColor.a=.63*max(light.r,max(light.g,light.b));
  }`)
  m.uniforms.time={value:0}
  m.uniforms.brightness={value:1}
  // Give the broad light pools the same colour field as the human organs.
  // Keep the small points at their original colour and limit their peaks.
  m.vertexShader=beatGLSL+tintField+'attribute float distanceAlong;uniform float time,brightness;\n'+m.vertexShader
    .replace('c=tint*',`
      bool pool=styleData.z>.9;
      vec3 hue=pool?mix(tint,spectrum(spectralField(position)),.23+.6*smoothstep(1.48,1.56,position.y)):tint;
      float gain=pool?brightness:min(brightness,1.);
      float wave=heartbeat(time,distanceAlong);
      float soft=heartbeat(time,distanceAlong+.067);
      gl_PointSize*=1.+.055*wave;
      c=hue*gain*(.8+.68*wave+.21*soft)*`)
  return (time,brightness)=>{
    scatter.visible=brightness>.001
    m.uniforms.time.value=time
    m.uniforms.brightness.value=brightness
  }
}
