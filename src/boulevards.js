import * as T from 'three'
import {rgb,random,mesh} from './art.js'
import {localColor} from './physiology.js'
import {surveyGLSL} from './city-view.js'

// The long axes of whole rows and the junctions between districts share
// one batch. Short cross streets stay dimmer than through streets.
export function boulevards(scene,elevation,shade,density){
  const vertices=[],widths=[],light=[],index=[]
  const rand=random(132),amber=rgb(0xffc073)
  function street(a,b,rank){
    const x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y)
    if(len<.001)return
    const scale=[.63,.93,1.22][rank]
    const power=(.45+rand()*.58)*scale
    const radius=.0029*Math.sqrt(scale)
    const parts=Math.max(1,Math.ceil(len/.007))
    const offset=rand()*32
    for(let i=0;i<=parts;i++){
      const u=i/parts,px=a.x+x*u,py=a.y+y*u,pz=elevation(px,py)+.0005
      const urban=density(px,py)
      const g=power*shade(px,py)*(.14+.86*urban)
      const col=rgb(localColor({x:px,y:py},0xd8ded5)).lerp(amber,.23+rank*.088)
      const n=vertices.length/3
      for(const side of [-1,1]){
        vertices.push(px-side*y/len*radius,py+side*x/len*radius,pz)
        widths.push(side,offset+len*u*1000)
        light.push(col.r,col.g,col.b,g)
      }
      if(i)index.push(n-2,n-1,n,n-1,n,n+1)
    }
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setIndex(index)
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('kerb',new T.Float32BufferAttribute(widths,2))
    geo.setAttribute('radiance',new T.Float32BufferAttribute(light,4))
    const material=new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      vertexShader:surveyGLSL+`
        attribute vec2 kerb;
        attribute vec4 radiance;
        varying vec4 pigment;
        varying vec2 street;
        void main(){
          gl_Position=survey(position);
          street=kerb; pigment=radiance;
          pigment.a*=.13+.87*smoothstep(0.,.62,abs(viewMatrix[2].z));
        }`,
      fragmentShader:`
        varying vec4 pigment;
        varying vec2 street;
        void main(){
          float t=street.x,d=abs(t);
          float detail=1.-smoothstep(.75,2.7,fwidth(street.y));
          float pool=pow(.5+.5*cos(street.y*1.67+.88*sin(street.y*.74)),5.);
          float local=mix(.14,pool,detail);
          float cross=max(0.,1.-d);
          float haze=.14*cross*cross;
          float strip=exp(-t*t*49.)*(.39+.65*local);
          float curb=exp(-pow(abs(d-.21)*14.,2.))*detail*(.12+.55*local);
          gl_FragColor=vec4((strip+haze+curb)*pigment.rgb*pigment.a,1.);
        }`
    })
    mesh(scene,geo,material,1).name='Avenues'
  }
  return {street,finish}
}
