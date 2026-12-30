// Independent pan, orbit and cursor-anchored perspective dolly.
function initCamera(){
  const view=$('viewport'),ruler=$('zoom'),pointer=new Map()
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
  const init={x:0,y:.86,z:0,yaw:0,pitch:0}
  const angles={left:-Math.PI/4,front:0,right:Math.PI/4}
  const presets=Array.from($('angles').querySelectorAll('button'))
  const signed=angle=>Math.atan2(Math.sin(angle),Math.cos(angle))
  let turn=null
  let width,height,cy,d0,focal,gesture,tween=false
  const pose={...init,distance:0,shift:0},target={...pose}
  const camera={pose,measure,advance,reset,step,wake:()=>{}}
  let first=true
  function face(yaw){
    // Crossing the seam after a free orbit must not add another turn.
    const delta=signed(pose.yaw-yaw)
    pose.yaw=yaw+delta
    const arc=Math.hypot(delta,pose.pitch)
    turn=arc>.00001?{yaw:pose.yaw,pitch:pose.pitch,t:0,duration:.32+.39*Math.sqrt(arc/Math.PI)}:null
    Object.assign(target,{yaw,pitch:0})
  }
  for(const button of presets)button.onclick=()=>{
    face(angles[button.dataset.angle])
    sync()
  }
  function full(){
    Object.assign(target,{distance:d0,x:init.x,y:init.y,z:init.z})
    tween=true;sync()
  }
  function detail(){
    if(!d0)return
    Object.assign(target,{distance:d0/2.47,x:0,y:1.379,z:0})
    tween=true
    sync()
  }
  $('detail').onclick=detail
  $('whole').onclick=full
  function measure(w,h,fov){
    width=w;height=h
    const compact=w<=930&&h>480
    const top=compact?(w<=740?108:75):h>480?26:9
    const bottom=compact?Math.max(151,$('dial').offsetHeight+24):h>480?Math.max(96,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad'))||0):53
    cy=(h+top-bottom)/2
    const pixels=Math.max(50,Math.min((h-top-bottom)/1.746,w/.77))
    const zoom=d0?d0/target.distance:1
    focal=h/(2*Math.tan(fov*Math.PI/360))
    d0=focal/pixels
    pose.shift=target.shift=h/2-cy
    pose.distance=target.distance=d0/zoom
    if(first){
      const params=new URLSearchParams(location.search)
      const view=params.get('view'),angle=Number(params.get('angle')??-45)
      target.yaw=angle===0?angles.front:angle===45?angles.right:angles.left
      if(view==='heart'){
        const zoom=Math.min(5.15,width/(pixels*.41))
        Object.assign(target,{distance:d0/zoom,x:0,y:1.291,z:.052})
      }else if(view!=='whole')detail()
      Object.assign(pose,target)
    }
    first=false
    sync()
  }
  function sync(){
    if(!d0)return
    const z=d0/target.distance
    const pct=Math.round(z*100)
    $('ticks').style.transform='translateX('+Math.log2(z)*40+'px)'
    view.dataset.zoom=z.toFixed(5)
    ruler.setAttribute('aria-valuenow',pct)
    ruler.setAttribute('aria-valuetext',pct+'%')
    ruler.title=ui.zoom+' · '+pct+'%'
    $('zoomIn').disabled=z>=7.999
    $('zoomOut').disabled=z<=.551
    $('focus').disabled=Math.abs(z-1)<.0001&&Object.keys(init).every(k=>Math.abs(target[k]-init[k])<.0001)
    $('whole').setAttribute('aria-pressed',String(z<1.53))
    $('detail').setAttribute('aria-pressed',String(z>=1.53))
    for(const button of presets){
      const on=Math.abs(signed(target.yaw-angles[button.dataset.angle]))<.01&&Math.abs(target.pitch)<.01
      button.setAttribute('aria-pressed',String(on))
    }
    camera.wake()
  }
  function advance(dt,reduce){
    let changed=false
    const t=reduce?1:1-Math.exp(-dt*(pointer.size?46:tween?10:17))
    if(turn){
      turn.t=reduce?1:Math.min(1,turn.t+dt/turn.duration)
      const u=turn.t*turn.t*(3-2*turn.t)
      pose.yaw=turn.yaw+(target.yaw-turn.yaw)*u
      pose.pitch=turn.pitch*(1-u)
      changed=true
      if(turn.t===1)turn=null
    }
    for(const key of Object.keys(pose)){
      if(turn&&(key==='yaw'||key==='pitch'))continue
      const delta=target[key]-pose[key]
      if(delta===0)continue
      pose[key]+=Math.abs(delta)<.000012?delta:delta*t
      changed=true
    }
    return changed
  }
  function reset(){
    face(0)
    full()
  }
  function move(dx,dy){
    const scale=target.distance/focal
    const c=Math.cos(target.yaw),s=Math.sin(target.yaw),v=Math.sin(target.pitch)
    // Project the pointer onto both camera axes, including the depth component.
    const limit=.35+width*scale*.24
    target.x=clamp(target.x+scale*(-dx*c+dy*s*v),-limit,limit)
    target.y=clamp(target.y+scale*dy*Math.cos(target.pitch),-.04,1.76)
    target.z=clamp(target.z+scale*(dx*s+dy*c*v),-limit,limit)
    sync()
  }
  function zoom(factor,x=width/2,y=cy){
    if(!d0)return
    const old=target.distance
    target.distance=clamp(old/factor,d0/8,d0/.55)
    const k=1-old/target.distance
    tween=false
    move((x-width/2)*k,(y-cy)*k)
  }
  function step(sign){zoom(1.28**sign)}
  for(const area of [view,ruler])area.addEventListener('wheel',e=>{
    e.preventDefault()
    const delta=e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?height:1)
    const factor=Math.exp(clamp(-delta/(e.ctrlKey?113:650),-.44,.44))
    if(area===ruler)zoom(factor)
    else zoom(factor,e.clientX,e.clientY)
  },{passive:false})
  view.oncontextmenu=e=>e.preventDefault()
  view.onpointerdown=e=>{
    view.setPointerCapture(e.pointerId)
    pointer.set(e.pointerId,[e.clientX,e.clientY,e.button===2||e.shiftKey||e.altKey])
    tween=false
  }
  view.onpointermove=e=>{
    const f=pointer.get(e.pointerId)
    if(!f)return
    const [x,y,orbit]=f,dx=e.clientX-x,dy=e.clientY-y
    if(pointer.size===2){
      const [u,v]=Array.from(pointer.values()).find(p=>p!==f)
      const dist=Math.hypot(u-x,v-y)
      if(dist>5)zoom(Math.hypot(u-e.clientX,v-e.clientY)/dist,(u+x)/2,(v+y)/2)
      move(dx/2,dy/2)
    }else if(orbit||$('orbit').getAttribute('aria-pressed')==='true'){
      if(turn){
        turn=null
        target.yaw=pose.yaw
        target.pitch=pose.pitch
      }
      target.yaw-=dx*.008
      target.pitch=clamp(target.pitch+dy*.006,-1.31,1.31)
      sync()
    }else move(dx,dy)
    f[0]=e.clientX;f[1]=e.clientY
  }
  view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>pointer.delete(e.pointerId)
  view.ondblclick=e=>zoom(1.74,e.clientX,e.clientY)
  view.addEventListener('gesturestart',e=>{e.preventDefault();gesture=1})
  view.addEventListener('gesturechange',e=>{e.preventDefault();if(!pointer.size&&gesture)zoom(e.scale/gesture,e.clientX,e.clientY);gesture=e.scale})
  for(let i=0;i<97;i++)$('ticks').append(document.createElement('i'))
  ruler.onpointerdown=e=>{ruler.setPointerCapture(e.pointerId);gesture=e.clientX}
  ruler.onpointermove=e=>{
    if(ruler.hasPointerCapture(e.pointerId)){
      zoom(2**((gesture-e.clientX)/100))
      gesture=e.clientX
    }
  }
  ruler.onkeydown=e=>{
    if(e.key.startsWith('Arrow')){
      e.stopPropagation()
      step(['ArrowLeft','ArrowUp'].includes(e.key)?1:-1)
    }
  }
  $('focus').onclick=reset
  $('orbit').onclick=()=>{
    const active=$('orbit').getAttribute('aria-pressed')!=='true'
    $('orbit').setAttribute('aria-pressed',active)
    view.classList.toggle('rotating',active)
  }
  $('zoomIn').onclick=()=>step(1)
  $('zoomOut').onclick=()=>step(-1)
  return camera
}
