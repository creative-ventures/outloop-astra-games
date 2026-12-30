import * as T from 'three'
import {atlas} from './atlas.js'
import {V} from './art.js'
import {shell,anatomy} from './filaments.js'
import {circulation} from './circulation.js'
import {motion,network} from './streams.js'
import {buildScale} from './builder.js'
import {precalculate} from './unpack.js'
import {animateScale} from './scales.js'

const reduce=matchMedia('(prefers-reduced-motion: reduce)')

async function createWorld(canvas,initial,controls){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  const gl=renderer.getContext()
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const software=!!debug&&/SwiftShader|llvmpipe|Software Renderer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const camera=new T.PerspectiveCamera(26,1,.012,21)
  const [form,coasts]=await Promise.all([atlas(),fetch('dist/coasts.json').then(r=>r.json())])
  const env={...form,coasts,animations:[],extras:[],pixel:{value:1}}
  env.tracks=network(env)
  const flow=circulation(env,initial)
  const worlds=[],cache=[]
  const create=i=>{
    if(worlds[i])return worlds[i]
    const {base,dynamic}=cache[i]??(i===2?{base:new T.Scene(),dynamic:new T.Group()}:buildScale(env,i))
    if(i===2)env.animations[i]=anatomy(env,base,dynamic)
    else env.animations[i]=animateScale(i,dynamic)
    cache[i]={base,dynamic}
    shell(env,base,i)
    const live=motion(env,i)
    const interior=new T.Scene()
    interior.add(dynamic)
    const alpha={value:1},fades=[]
    for(const layer of [live.scene,interior])layer.traverse(obj=>{
      if(!obj.material)return
      const mat=obj.material
      if(!mat.isShaderMaterial)fades.push([mat,mat.opacity])
      else if(!mat.uniforms.visibility){
        mat.uniforms.visibility=alpha
        mat.fragmentShader='uniform float visibility;\n'+mat.fragmentShader.replace(/}\s*$/,'gl_FragColor.a*=visibility; }')
      }
    })
    return worlds[i]={base,live,interior,alpha,fades}
  }
  let current=initial,previous=null,selected=null,storyStart=0,start=0,clock=0,last=0,dirty=true,changed=false
  let width=0,height=0,ratio=1,idleAt=0,lowered=false
  const screen=new T.Scene(),flat=new T.Camera()
  const mix={capture:{value:false},resolution:{value:new T.Vector2()},a:{value:null},b:{value:null},blend:{value:1}}
  const shader=new T.ShaderMaterial({
    uniforms:mix,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 v;uniform bool capture;uniform vec2 resolution;uniform sampler2D a,b;uniform float blend;
    void main(){
      vec3 color=texture2D(b,v).rgb;
      if(blend<1.)color=mix(texture2D(a,v).rgb,color,blend);
      if(capture){gl_FragColor=vec4(color,1.);return;}
      vec2 p=v-.5;
      float field=exp(-9.*p.x*p.x-3.1*p.y*p.y);
      // Preserve the darker recess behind the wireframe on a graphite canvas.
      vec3 bg=vec3(.149,.176,.176)-vec3(.022,.028,.026)*field;
      vec2 grid=mod((v-.5)*resolution+11.,22.)-11.;
      float dotGrid=(1.-smoothstep(.12,1.05,length(grid)))*.095;
      bg+=dotGrid*(1.-.86*field);
      gl_FragColor=vec4(bg+color*(1.12-.12*color),1.);
    }`
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
  let target=new T.WebGLRenderTarget(1,1,{samples:software?0:4}),past=target.clone()
  // Only interrupted transitions need the intermediate image. Keep the
  // shared live circulation out of it so traffic never doubles or freezes.
  const buffers=[null,null]
  let captured=null
  function retainBlend(){
    const slot=captured===buffers[0]?1:0
    const dst=buffers[slot]??=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
    dst.setSize(Math.round(size.x*.84),Math.round(size.y*.84))
    renderer.setRenderTarget(dst)
    renderer.clear()
    mix.capture.value=true
    renderer.render(screen,flat)
    mix.capture.value=false
    if(!captured)renderer.render(worlds[previous].interior,camera)
    renderer.render(worlds[current].interior,camera)
    renderer.setRenderTarget(null)
    captured=dst
  }
  renderer.autoClear=false
  renderer.setClearColor(0,0)
  const size=new T.Vector2()
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight
    ratio=Math.min(software?1:2,Math.max(1,devicePixelRatio),Math.sqrt(3300000/(width*height)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
    renderer.getDrawingBufferSize(size)
    mix.resolution.value.set(width,height)
    camera.aspect=width/height
    controls.measure(width,height,camera.fov)
    dirty=true
  }
  resize()
  const obs=new ResizeObserver(resize)
  obs.observe(canvas)
  const look=V(),offset=V(),rotation=new T.Euler(0,0,0,'YXZ')
  function pose(){
    const {x,y,z,distance,yaw,pitch,shift}=controls.pose
    rotation.set(pitch,yaw,0)
    look.set(x,y,z)
    camera.position.copy(offset.set(0,0,distance).applyEuler(rotation).add(look))
    camera.quaternion.setFromEuler(rotation)
    camera.setViewOffset(width,height,0,shift,width,height)
    camera.updateMatrixWorld()
    env.pixel.value=.5*size.y*camera.projectionMatrix.elements[5]
  }
  function drawBase(i,buffer){
    const scale=lowered?.72:1
    buffer.setSize(Math.round(size.x*scale),Math.round(size.y*scale))
    renderer.setRenderTarget(buffer)
    renderer.clear()
    renderer.render(create(i).base,camera)
    renderer.setRenderTarget(null)
  }
  function drawMotion(i,alpha){
    const world=worlds[i]
    world.alpha.value=alpha
    for(const [mat,original] of world.fades)mat.opacity=original*alpha
    world.live.update(clock,selected,reduce.matches?2:clock-storyStart)
    renderer.render(world.interior,camera)
  }
  const visible=()=>!document.hidden
  let frame=0,needsPaint=true
  function loop(now){
    frame=0
    if(!visible())return
    const dt=Math.max(.001,Math.min(.1,(now-last)/1000))
    last=now
    if(!reduce.matches)clock+=dt
    const moved=controls.advance(dt,reduce.matches)
    if(moved){
      idleAt=now+130
      if(dt>.029||software)lowered=true
      dirty=true
    }else if(lowered&&now>idleAt){
      lowered=false;dirty=true
    }
    if(dirty){
      captured=null
      pose()
      drawBase(current,target)
      if(previous!==null)drawBase(previous,past)
      dirty=false
      changed=false
    }else if(changed){
      drawBase(current,target)
      changed=false
    }
    const p=previous===null?1:Math.min(1,Math.max(0,(now-start)/720))
    const blend=p*p*(3-2*p)
    mix.a.value=(captured??past).texture
    mix.b.value=target.texture
    mix.blend.value=blend
    renderer.clear()
    renderer.render(screen,flat)
    flow.update(clock,current,blend)
    if(previous!==null&&p<1){
      if(!captured)drawMotion(previous,1-blend)
    }else{
      previous=null
      captured=null
    }
    drawMotion(current,blend)
    renderer.render(flow.scene,camera)
    if(previous!==null&&!captured)renderer.render(worlds[previous].live.scene,camera)
    renderer.render(worlds[current].live.scene,camera)
    if(needsPaint){
      canvas.dataset.ready='true'
      canvas.closest('#viewport').setAttribute('aria-busy','false')
      needsPaint=false
    }
    if(!reduce.matches||moved||lowered||previous!==null)request()
  }
  function request(){
    if(!frame&&visible())frame=requestAnimationFrame(loop)
  }
  function select(index){
    if(index===current)return
    create(index)
    if(!changed){
      if(previous!==null&&!reduce.matches&&!dirty)retainBlend()
      else{
        captured=null
        ;[past,target]=[target,past]
      }
      previous=reduce.matches?null:current
    }
    flow.begin()
    current=index
    changed=true
    start=performance.now()
    request()
  }
  controls.wake=request
  document.addEventListener('visibilitychange',request)
  reduce.addEventListener('change',request)
  canvas.addEventListener('webglcontextrestored',()=>{dirty=true;request()})
  window.addEventListener('resize',()=>{resize();request()})
  create(current)
  // Prepare shader variants in parallel, before the first visit to a scale.
  // Never wait for shader status in the input handler.
  const queue=[]
  let compiling=false
  // Match the multisampled scene pass as well as the single-sample live
  // pass so the driver sees both pipeline configurations before a turn.
  const warmBase=new T.WebGLRenderTarget(2,2,{samples:target.samples})
  const warmLive=new T.WebGLRenderTarget(2,2)
  async function prepare(){
    compiling=true
    while(queue.length){
      await new Promise(resolve=>requestAnimationFrame(resolve))
      const i=queue.shift()
      if(worlds[i])continue
      // The first blend needs a second full-size colour and depth buffer.
      // Allocate it while preparing the neighbouring layer.
      if(previous===null&&!dirty&&past.width===1){
        past.setSize(target.width,target.height)
        renderer.initRenderTarget(past)
      }
      const {base,live,interior}=create(i)
      renderer.setRenderTarget(target)
      const pending=renderer.compileAsync(base,camera)
      renderer.setRenderTarget(null)
      await Promise.all([pending,renderer.compileAsync(interior,camera),renderer.compileAsync(live.scene,camera)])
      if(i!==current&&i!==previous){
        // Upload the buffers and prepare WebGL vertex arrays while idle.
        renderer.setRenderTarget(warmBase)
        renderer.clear()
        renderer.render(base,camera)
        renderer.setRenderTarget(warmLive)
        renderer.clear()
        renderer.render(interior,camera)
        renderer.render(live.scene,camera)
        renderer.setRenderTarget(null)
      }
    }
    compiling=false
  }
  precalculate(env,current,cache,i=>{
    queue.push(i)
    if(!compiling)prepare()
  })
  request()
  return {select,focus(story){selected=story;storyStart=clock;request()}}
}
window.createWorld=createWorld
