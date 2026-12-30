// The icons stay upright as the graduated ring turns through the selector.
// Keep the dial position unwrapped so a full turn has no discontinuity.
function initWorlds(initial,change){
  const dial=$('dial'),buttons=[...$('layers').children]
  const count=buttons.length,step=2*Math.PI/count
  const wrap=i=>(i%count+count)%count
  const shortest=i=>wrap(i+count/2)-count/2
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const scale=$('ring')
  const orbit=.322
  const ticks=[]
  for(let i=0;i<10*count;i++){
    const major=i%10===0,mid=i%5===0
    const length=major?8:mid?5:3
    ticks.push('<path transform="rotate('+i*36/count+' 110 110)" d="M110 7v'+length+'" stroke-width="'+(major?1.8:1.1)+'" opacity="'+(major?.9:mid?.6:.32)+'"/>')
  }
  scale.innerHTML='<g stroke="currentColor">'+ticks.join('')+'</g>'
  // The selector follows the two radii of the dial. Keep it fixed at twelve
  // o’clock so the active sector never distorts during a fast spin.
  $('indicator').innerHTML=`<svg viewBox="0 0 220 220" fill="currentColor">
    <path transform="translate(110 40) scale(1.03 1.095) translate(-110 -40)" d="M85.2 22.4A91 91 0 0 1 134.8 22.4Q146 25.6 141.3 36.3L133.8 53Q129.4 63 119.4 61.1A50 50 0 0 0 100.6 61.1Q90.6 63 86.2 53L78.7 36.3Q74 25.6 85.2 22.4Z"/>
    <path d="M108.5 6h3v9h-3z"/>
  </svg>`
  let position=initial,target=initial,velocity=0,frame=0,last=0
  let finger=null,moved=false,theta=null,start=0
  function paint(){
    const deg=-position*360/count
    scale.style.transform='rotate('+deg+'deg)'
    buttons.forEach((b,i)=>{
      const offset=shortest(i-position)
      const a=offset*step
      const x=Math.sin(a)*orbit*400,y=-Math.cos(a)*orbit*400
      // Button diameter is one quarter of the dial. Percent transforms
      // keep the layout responsive without measuring on pointermove.
      b.style.transform='translate('+x+'%,'+y+'%)'
      const strength=Math.max(0,1-Math.abs(offset)*1.95)
      b.firstElementChild.style.transform='scale('+(1+strength*.12)+')'
      b.classList.toggle('covered',Math.abs(offset)<.37)
    })
  }
  function update(value){
    const changed=Math.round(target)!==Math.round(value)
    target=value
    if(changed)change(wrap(Math.round(value)))
  }
  function animate(now){
    const t=Math.max(.001,Math.min(.06,(now-last)/1000))
    last=now
    frame=0
    // A damped return keeps the current velocity when a second click
    // interrupts the first. Direct manipulation follows the pointer.
    if(!moved||finger===null){
      const error=position-target
      const damping=13,frequency=9
      const decay=Math.exp(-damping*t),a=Math.cos(frequency*t),b=Math.sin(frequency*t)
      const k=(velocity+error*damping)/frequency
      position=target+decay*(error*a+k*b)
      velocity=decay*frequency*(k*a-error*b)-damping*(position-target)
    }else velocity*=Math.exp(-t*14)
    if(reduced.matches||Math.abs(position-target)+.03*Math.abs(velocity)<.001){
      position=target
      velocity=0
    }else frame=requestAnimationFrame(animate)
    paint()
  }
  function wake(){
    if(reduced.matches){position=target;velocity=0;paint()}
    else if(!frame){last=performance.now();frame=requestAnimationFrame(animate)}
  }
  function select(index){
    update(Math.round(target+shortest(index-target)))
    wake()
  }
  const next=delta=>select(Math.round(target)+delta)
  let wheel=0,wheelAt=0
  dial.addEventListener('wheel',e=>{
    e.preventDefault()
    const delta=e.deltaY||e.deltaX
    if(e.timeStamp-wheelAt>180||delta*wheel<0)wheel=0
    wheelAt=e.timeStamp
    wheel+=delta*[1,18,dial.clientHeight][e.deltaMode]
    if(Math.abs(wheel)>=42){next(Math.sign(wheel));wheel=0}
  },{passive:false})
  function bearing(e){
    const r=dial.getBoundingClientRect()
    const x=e.clientX-r.left-r.width/2,y=r.top+r.height/2-e.clientY
    return Math.hypot(x,y)<.135*r.width?null:Math.atan2(x,y)/step
  }
  dial.onpointerdown=e=>{
    if(e.button!==0||finger!==null)return
    finger=e.pointerId
    theta=bearing(e)
    start=e.timeStamp
    moved=false
  }
  dial.onpointermove=e=>{
    if(finger!==e.pointerId||!e.buttons)return
    const a=bearing(e)
    if(a===null||theta===null){theta=a;return}
    const delta=shortest(theta-a)
    if(!moved){
      if(Math.abs(delta)<.09)return
      moved=true
      dial.setPointerCapture(finger)
    }
    theta=a
    const dt=Math.max(.01,(e.timeStamp-start)/1000)
    start=e.timeStamp
    velocity=Math.max(-10,Math.min(10,delta/dt))
    position+=delta
    update(position)
    wake()
  }
  function release(e){
    if(finger!==e.pointerId)return
    finger=null
    if(!moved)return
    velocity*=.34
    update(Math.round(target))
    wake()
  }
  window.addEventListener('pointerup',release)
  window.addEventListener('pointercancel',release)
  dial.addEventListener('lostpointercapture',e=>{if(e.target===dial)release(e)})
  dial.addEventListener('click',e=>{
    if(moved&&e.detail){e.stopPropagation();return}
    if(e.target.closest('button'))return
    const a=bearing(e)
    if(a!==null)select(Math.round(a+position))
  },true)
  paint()
  return {select,step:next}
}
