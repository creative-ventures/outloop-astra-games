// The summary, focused diagram and comparison all read the same branch data.
const diagram=$('diagram'), tree=$('tree'), menu=$('scenarioMenu')
const compactDiagram=matchMedia('(max-width:930px), (max-height:480px)')
const focuses={energy:[0,4],exchange:[1,2],connection:[2,1],defense:[3,2],reserve:[4,0]}
const ns='http://www.w3.org/2000/svg'
let currentScenario=null
function part(tag,cls,text){
  const node=document.createElement(tag)
  node.className=cls
  if(text)node.textContent=text
  return node
}
function story(){
  const s=currentScenario
  if(!s)return null
  const original=depth.examples[s.sourceId]
  if(original){
    return {...original,branches:original.branches.map((row,i)=>{
      const key=layers[i].id
      return s.graphs?.[key]?[s.steps[key],...(s.details?.[key]||[s.steps[key]])]:row
    })}
  }
  return depth.examples[s.id]||{...s,branches:layers.map(({id})=>[s.steps[id],...(s.details?.[id]||[s.steps[id]])])}
}
function scope(i){
  if((currentScenario?.sourceId||currentScenario?.id)==='defense'){
    if(i===4)return ui.people
    if(i===2)return ui.person
  }
  return ui.layers[i]
}
function terminal(card,side=''){
  const pin=part('i','pin '+side)
  pin.setAttribute('aria-hidden','true')
  card.append(pin)
  return pin
}
function note(label,text,cls='',heading){
  const card=part('article','node '+cls)
  const copy=part('div','copy')
  if(heading){
    const strong=part('strong','',heading)
    strong.dir='auto'
    copy.append(strong)
  }
  const p=part('p','',text)
  p.dir='auto'
  copy.append(p)
  card.append(part('span','node-label',label),copy)
  return card
}
const branches=layers.map((_,i)=>{
  const li=part('li','')
  const card=part('button','node solution')
  const description=part('span','answer')
  const caption=part('span','scope')
  description.dir='auto'
  card.dataset.scale=i
  card.setAttribute('aria-haspopup','dialog')
  card.append(caption,description)
  card.insertAdjacentHTML('beforeend',svg('<path d="M9 5l7 7-7 7"/>'))
  const pin=terminal(card)
  li.append(card)
  $('branches').append(li)
  const wire=document.createElementNS(ns,'path')
  wire.dataset.scale=i
  $('paths').append(wire)
  function preview(show){
    wire.classList.toggle('preview',show)
    if(show)$('paths').append(wire)
    else connect()
  }
  card.onpointerenter=()=>preview(true)
  card.onpointerleave=()=>preview(false)
  card.onclick=()=>{
    switchTo(i)
    openAtlas(i)
  }
  return {card,caption,description,pin,wire}
})
function connect(){
  if(diagram.hidden||!tree.offsetWidth)return
  const origin=tree.getBoundingClientRect()
  const rtl=document.dir==='rtl'
  function center(pin){
    const r=pin.getBoundingClientRect()
    return [r.left-origin.left+r.width/2,r.top-origin.top+r.height/2]
  }
  const [x,y]=center($('problem').querySelector('.pin'))
  const gutter=rtl?origin.width-x:x
  branches.forEach(({wire,pin},i)=>{
    const [u,v]=center(pin)
    const lane=x+(rtl?1:-1)*gutter*(.32+.094*i)
    const bend=Math.min(24,Math.abs(lane-x))
    wire.setAttribute('d','M'+x+','+y+' Q'+lane+','+y+' '+lane+','+(y+bend)+' V'+(v-bend)+' Q'+lane+','+v+' '+u+','+v)
  })
  // Draw the active route on top of common terminals.
  const active=$('paths').querySelector('.current')
  if(active&&active!==$('paths').lastChild)$('paths').append(active)
}
const pinObserver=new ResizeObserver(connect)
for(const el of [diagram,tree,$('problem'),...branches.map(b=>b.card)])pinObserver.observe(el)
function renderDetails(){
  const s=story()
  $('reading').hidden=!s
  if(!s)return
  const row=s.branches[layer]
  const chain=part('div','chain')
  const tabs=part('div','stageTabs')
  function mark(index){
    for(const [i,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',String(i===index))
  }
  for(const [i,label] of [ui.analogy,ui.consequence,ui.resolution].entries()){
    if(!row[i+1])continue
    const stage=note(label,row[i+1],'stage'+(i===2?' resolved':''))
    const topic=part('span','node-label topic',row[0])
    stage.prepend(topic)
    const tab=part('button','',label)
    const tabIndex=tabs.childElementCount
    tab.onclick=()=>chain.scrollTo({left:tabIndex*(stage.offsetWidth+16)*(document.dir==='rtl'?-1:1),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    tabs.append(tab)
    chain.append(stage)
  }
  chain.onscroll=()=>mark(Math.round(Math.abs(chain.scrollLeft)/(chain.clientWidth+16)))
  tabs.hidden=tabs.childElementCount<2
  mark(0)
  $('reading').replaceChildren(tabs,chain)
  $('reading').scrollTop=0
  connect()
}
function localizeDiagram(){
  $('problem').querySelector('.node-label').textContent=ui.problem
  for(const b of $('presets').children){
    const source=depth.examples[b.dataset.source||b.dataset.scenario]
    if(source)b.firstChild.textContent=source.title
  }
  for(const [id,key] of [['allBranches','all'],['back','back'],['fit','fit'],['plus','zoomIn'],['minus','zoomOut'],['percent','reset']]){
    const b=$(id)
    b.title=ui[key]
    b.setAttribute('aria-label',ui[key])
    if(b.querySelector('span'))b.querySelector('span').textContent=ui[key]
  }
  $('fit').textContent=ui.fit
  const s=story()
  $('scenarioName').textContent=s?.title||ui.scenarios
  if(!s)return
  $('problemText').textContent=s.question
  $('premise').textContent=s.idea
  for(const [i,b] of branches.entries()){
    b.caption.textContent=scope(i)
    b.description.textContent=s.branches[i][0]
    b.card.title=ui.open+' · '+scope(i)
  }
  connect()
}
function toggleMenu(show){
  menu.hidden=!show
  $('choose').setAttribute('aria-expanded',String(show))
  if(show)menu.scrollTop=0
}
function closeScenario(){
  toggleMenu(false)
  diagram.hidden=$('dismiss').hidden=$('allBranches').hidden=$('reading').hidden=true
  currentScenario=null
  $('scenarioName').textContent=ui.scenarios
  for(const b of $('presets').children)b.setAttribute('aria-pressed','false')
  illuminate()
}
function showScenario(s){
  toggleMenu(false)
  currentScenario=s
  localizeDiagram()
  for(const b of $('presets').children)b.setAttribute('aria-pressed',String(b.dataset.scenario===s.id))
  diagram.hidden=$('dismiss').hidden=$('allBranches').hidden=false
  document.querySelector('.problem-copy').scrollTop=0
  diagram.scrollTop=0
  highlightBranch()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(const animation of tree.getAnimations())animation.cancel()
    tree.animate([{opacity:.25},{opacity:1}],{duration:240,easing:'ease-out'})
  }
  if((s.sourceId||s.id)==='pulse')illuminate('pulse',[2,1])
  else illuminate(s.focus,focuses[s.focus])
}

// The paper's logical coordinates stay in native Canvas pixels. Scaling the
// whole graph (including its edges) keeps ports aligned at every zoom.
const atlas=$('atlas'),paper=$('paper'),graph=$('graph'),area=$('atlasView')
const wires=document.createElementNS(ns,'svg')
wires.setAttribute('aria-hidden','true')
const edgeList=[]
let scaleFactor=1,selectedBranch=null,drag=null,returnTo=null
const incoming=new Map()
const directory=part('div','directory'),sample=part('div','sample')
paper.append(directory,sample)
let mapEntries=[]
function joinCards(a,b,good=false,vertical=false){
  const path=document.createElementNS(ns,'path')
  wires.append(path)
  const edge={a,b,path,vertical,from:terminal(a),to:terminal(b)}
  if(good)for(const el of [path,edge.from,edge.to])el.classList.add('lit')
  incoming.set(b,edge)
  edgeList.push(edge)
}
function nodesFor(i){
  return branchNodes(currentScenario,layers[i].id,language,story().branches[i],ui)
}
// Children in manuscript order, including siblings that precede their parent.
// Each subtree occupies its own measured area; labels may wrap to any height.
function createGraph(index){
  const s=story()
  const all=index===null
  selectedBranch=index
  graph.classList.toggle('comparison',all)
  edgeList.length=0
  incoming.clear()
  wires.replaceChildren()
  graph.replaceChildren(wires)
  $('graphTitle').textContent=all?ui.all+' · '+s.title:scope(index)+' · '+s.branches[index][0]
  const root=note(ui.problem,s.idea,'root',s.question)
  const rows=part('div','tiers')
  if(all)graph.append(root)
  graph.append(rows)
  for(const i of all?layers.keys():[index]){
    const nodes=nodesFor(i)
    const children=new Map(nodes.map(n=>[n.id,[]]))
    for(const n of nodes)if(n.parent)children.get(n.parent).push(n)
    function build(n,parent,first=false){
      const tree=part('div','subtree')
      const resolved=n.kind==='solution'||n.kind==='outcome'
      const card=note(first&&all?scope(i):n.label,n.text,
        (first?'analogy ':'')+(resolved?'resolved':''),first&&all?s.branches[i][0]:null)
      card.dataset.nodeId=n.id
      const source=part('div','source')
      if(first&&!all)source.append(root)
      source.append(card)
      tree.append(source)
      joinCards(parent,card,resolved,first&&!all)
      const list=children.get(n.id)
      if(list.length){
        const group=part('div','fork')
        for(const child of list)group.append(build(child,card))
        tree.append(group)
      }
      return tree
    }
    const tier=build(nodes.find(n=>!n.parent),root,true)
    tier.classList.add('tier')
    tier.dataset.layerIndex=i
    tier.setAttribute('aria-label',scope(i))
    rows.append(tier)
  }
}
function curve(x,y,u,v){
  const k=Math.sign(u-x)*Math.min(150,Math.max(70,Math.abs(u-x)/2))
  return 'M'+x+','+y+' C'+(x+k)+','+y+' '+(u-k)+','+v+' '+u+','+v
}
function drawGraph(){
  const rtl=document.dir==='rtl'
  // Only the graph itself is positioned. All offsets are CSS pixels at 100%.
  function port(el,pin,side){
    const x=side==='bottom'||side==='top'?el.offsetWidth/2:side==='right'?el.offsetWidth:0
    const y=side==='top'?0:side==='bottom'?el.offsetHeight:el.offsetHeight/2
    pin.style.left=x+'px'
    pin.style.top=y+'px'
    return [el.offsetLeft+x,el.offsetTop+y]
  }
  for(const edge of edgeList){
    const {a,b,path,vertical,from,to}=edge
    const [x,y]=port(a,from,vertical?'bottom':rtl?'left':'right')
    const [u,v]=port(b,to,vertical?'top':rtl?'right':'left')
    edge.points=[x,y,u,v]
    path.setAttribute('d',vertical?'M'+x+','+y+' V'+v:curve(x,y,u,v))
  }
  positionRoot()
}
// The question follows vertical scrolling in comparison mode. Only its seven
// outgoing curves change. Keep the remaining tree and all card metrics intact.
function positionRoot(){
  if(!atlas.open||selectedBranch!==null)return
  const root=graph.querySelector('.root')
  const center=(area.scrollTop+area.clientHeight/2-graph.offsetTop)/scaleFactor
  const range=Math.max(0,(graph.offsetHeight-root.offsetHeight)/2-18)
  const dy=Math.min(range,Math.max(-range,center-graph.offsetHeight/2+8))
  root.style.transform='translateY('+dy+'px)'
  for(const edge of edgeList){
    if(edge.a!==root)continue
    const [x,y,u,v]=edge.points
    edge.path.setAttribute('d',curve(x,y+dy,u,v))
  }
}
area.addEventListener('scroll',positionRoot,{passive:true})
function traceCard(target){
  const card=target?.closest('.node')
  graph.querySelectorAll('.traced,.inspected').forEach(el=>el.classList.remove('traced','inspected'))
  if(mapEntries.length)previewNote(card)
  if(!card||!graph.contains(card))return
  card.classList.add('inspected')
  for(let n=card;n;n=incoming.get(n)?.a){
    n.classList.add('traced')
    const edge=incoming.get(n)
    if(edge)for(const el of [edge.path,edge.from,edge.to])el.classList.add('traced')
  }
}
graph.addEventListener('pointerover',e=>{
  if(e.target.closest('.node')!==e.relatedTarget?.closest?.('.node'))traceCard(e.target)
})
graph.addEventListener('pointerleave',()=>traceCard(null))
// Show readable branch names outside the scaled paper. A full-size copy of
// the hovered note uses the other margin when both margins are wide enough.
function previewNote(card){
  const entry=card?.closest('.tier')||mapEntries[layer].tier
  for(const item of mapEntries){
    item.button.classList.toggle('chosen',entry===item.tier)
    item.tier.classList.toggle('chosen',entry===item.tier)
  }
  if(sample.hidden)return
  const original=card||mapEntries[layer].card
  const copy=original.cloneNode(true)
  copy.querySelectorAll('.pin').forEach(pin=>pin.remove())
  copy.removeAttribute('data-node-id')
  copy.classList.remove('traced','inspected')
  sample.replaceChildren(copy)
}
function fitDirectory(){
  const rtl=document.dir==='rtl'
  const width=graph.offsetWidth*scaleFactor
  const isSmall=area.offsetWidth<750
  const margin=area.offsetWidth-width
  const left=isSmall?margin-12:margin/2
  if(left<120)return
  graph.style.setProperty('--mini-wire',Math.min(16,1.15/scaleFactor)+'px')
  graph.style.left=(rtl?margin-left:left)+'px'
  directory.dir=sample.dir=document.dir
  directory.style[rtl?'right':'left']=(left-14)+'px'
  directory.style[rtl?'left':'right']='auto'
  directory.style.setProperty('--room',Math.floor(left-26)+'px')
  sample.hidden=margin-left<410
  sample.style[rtl?'left':'right']=Math.max(14,margin-left-404)+'px'
  sample.style[rtl?'right':'left']='auto'
  const tiers=Array.from(graph.querySelectorAll('.tier'))
  const centers=tiers.map(t=>graph.offsetTop+(t.offsetTop+t.offsetHeight/2)*scaleFactor)
  const spacing=Math.min(...centers.slice(1).map((y,i)=>y-centers[i]))
  const compact=spacing<60||left<258
  directory.classList.toggle('compact',compact)
  const s=story()
  mapEntries=tiers.map((tier,i)=>{
    const card=tier.querySelector('.analogy')
    const button=part('button','mapLayer')
    button.append(part('span','',scope(i)),part('strong','',s.branches[i][0]))
    button.setAttribute('aria-label',scope(i)+' · '+s.branches[i][0])
    const pad=compact?16:24
    const y=spacing<32||centers[0]<pad||centers.at(-1)>area.offsetHeight-pad?area.offsetHeight*(i+.5)/tiers.length:centers[i]
    button.style.top=y+'px'
    button.onpointerenter=button.onfocus=()=>traceCard(card)
    button.onpointerleave=button.onblur=()=>traceCard(null)
    button.onclick=()=>{readNote(card);area.focus({preventScroll:true})}
    directory.append(button)
    return {card,tier,button}
  })
  paper.classList.add('indexed')
  previewNote(null)
}
function fitScale(){
  const margin=selectedBranch===null&&area.offsetWidth<750?144:24
  return Math.max(.001,Math.min(1,(area.offsetWidth-margin)/graph.offsetWidth,(area.offsetHeight-24)/graph.offsetHeight))
}
function zoomGraph(factor,x=area.clientWidth/2,y=area.clientHeight/2){
  const left=(area.scrollLeft+x-graph.offsetLeft)/scaleFactor
  const top=(area.scrollTop+y-graph.offsetTop)/scaleFactor
  if(mapEntries.length){
    mapEntries=[]
    directory.replaceChildren()
    sample.replaceChildren()
    paper.classList.remove('indexed')
    traceCard(null)
  }
  const minimum=Math.min(.1,fitScale())
  scaleFactor=Math.min(2.4,Math.max(minimum,factor))
  graph.classList.toggle('overview',scaleFactor<.8)
  const width=graph.offsetWidth*scaleFactor,height=graph.offsetHeight*scaleFactor
  const w=Math.max(area.clientWidth,Math.round(width+24))
  const h=Math.max(area.clientHeight,Math.round(height+24))
  paper.style.width=w+'px'
  paper.style.height=h+'px'
  graph.style.left=(w-width)/2+'px'
  graph.style.top=(h-height)/2+'px'
  graph.style.transform='scale('+scaleFactor+')'
  area.scrollLeft=graph.offsetLeft+left*scaleFactor-x
  area.scrollTop=graph.offsetTop+top*scaleFactor-y
  $('percent').textContent=Number((100*scaleFactor).toFixed(scaleFactor<.01?1:0))+'%'
  positionRoot()
  $('minus').disabled=scaleFactor<=minimum
  $('plus').disabled=scaleFactor>=2.4
}
function layoutGraph(fit=false){
  if(!atlas.open)return
  graph.dir=document.dir
  drawGraph()
  zoomGraph(fit?fitScale():1)
  area.scrollLeft=document.dir==='rtl'?area.scrollWidth:0
  const target=graph.querySelector('[data-layer-index="'+layer+'"]')
  const first=target.querySelector('.source')
  // Keep the entry cards in sight. When a tall tree continues below the
  // viewport, start at its first fork rather than halfway through a sentence.
  const center=first.offsetTop+first.offsetHeight/2-area.clientHeight/2
  const origin=selectedBranch===null?center:Math.min(center,
    Math.max(target.offsetTop-12,first.offsetTop+first.offsetHeight+12-area.clientHeight))
  area.scrollTop=fit?0:graph.offsetTop+origin
  if(fit&&selectedBranch===null&&scaleFactor<.4)fitDirectory()
  positionRoot()
}
// Fit is also a map. Click a tiny note to read it at native size.
graph.addEventListener('click',event=>{
  const card=event.target.closest('.node')
  if(!card||scaleFactor>=.8)return
  readNote(card)
})
function readNote(card){
  zoomGraph(1)
  area.scrollLeft=graph.offsetLeft+card.offsetLeft+(card.offsetWidth-area.clientWidth)/2
  if(!card.matches('.comparison .root')){
    area.scrollTop=graph.offsetTop+card.offsetTop+(card.offsetHeight-area.clientHeight)/2
  }
  positionRoot()
}
function openAtlas(index){
  returnTo=index===null?$('allBranches'):branches[index].card
  createGraph(index)
  atlas.showModal()
  layoutGraph()
  document.fonts.ready.then(()=>{if(atlas.open)drawGraph()})
}
$('allBranches').onclick=()=>openAtlas(null)
$('back').onclick=()=>atlas.close()
atlas.onclose=()=>{
  returnTo?.focus({preventScroll:true})
  const url=new URL(location.href)
  if(url.searchParams.has('branch')){
    url.searchParams.delete('branch')
    url.hash=String(layer+1)
    history.replaceState(null,'',url)
  }
}
$('plus').onclick=()=>zoomGraph(scaleFactor*1.2)
$('minus').onclick=()=>zoomGraph(scaleFactor/1.2)
$('percent').onclick=()=>zoomGraph(1)
$('fit').onclick=()=>layoutGraph(true)
new ResizeObserver(()=>layoutGraph()).observe(area)
area.addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!e.metaKey){
    if(area.scrollHeight<=area.clientHeight&&area.scrollWidth>area.clientWidth&&!e.deltaX){
      e.preventDefault()
      area.scrollLeft+=e.deltaY*(document.dir==='rtl'?-1:1)
    }
    return
  }
  e.preventDefault()
  const box=area.getBoundingClientRect()
  zoomGraph(scaleFactor*Math.exp(-e.deltaY*.004),e.clientX-box.left,e.clientY-box.top)
},{passive:false})
area.onpointerdown=e=>{
  if(e.button!==0||e.pointerType==='touch'||e.target.closest('.node,button'))return
  drag={x:e.clientX+area.scrollLeft,y:e.clientY+area.scrollTop}
  area.setPointerCapture(e.pointerId)
}
area.onpointermove=e=>{
  if(!drag)return
  area.scrollLeft=drag.x-e.clientX
  area.scrollTop=drag.y-e.clientY
}
area.onlostpointercapture=()=>{drag=null}
atlas.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')$('plus').click()
  if(e.key==='-')$('minus').click()
  if(e.key==='0')$('percent').click()
  if(e.key.startsWith('Arrow')){
    e.preventDefault()
    const delta=({ArrowUp:[0,-80],ArrowDown:[0,80],ArrowRight:[80,0],ArrowLeft:[-80,0]})[e.key]
    if(delta)area.scrollBy(...delta)
  }
}
const fromFile=s=>s.id.startsWith('file-')
const presetsById=new Map()
function addScenario(s){
  const existing=presetsById.get(s.id)
  if(existing){
    if(fromFile(s)){
      existing.scenario=s
      existing.button.textContent=s.title
    }
    return
  }
  const b=part('button','preset',depth.examples[s.sourceId]?.title||s.title)
  presetsById.set(s.id,{button:b,scenario:s})
  b.dataset.scenario=s.id
  b.dir='auto'
  if(s.sourceId)b.dataset.source=s.sourceId
  if(s.graphs&&!fromFile(s)){
    const layer=Object.keys(s.graphs).at(-1)
    if(layer){
      const version=part('small','version',s.steps[layer]+' · '+s.id.slice(0,6))
      version.dir='auto'
      b.append(version)
    }
  }
  b.onclick=()=>{
    showScenario(presetsById.get(b.dataset.scenario).scenario)
    $('choose').focus({preventScroll:true})
  }
  $('presets').append(b)
}
examples.forEach(addScenario)
const bundledScenarios=$('bundledScenarios')
if(bundledScenarios)JSON.parse(bundledScenarios.textContent).forEach(addScenario)
const localService=!bundledScenarios&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)
$('choose').onclick=()=>toggleMenu(menu.hidden)
$('dismiss').onclick=()=>{
  closeScenario()
  $('choose').focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{
  if(!menu.hidden&&!e.target.closest('#scenarioControls,#scenarioMenu'))toggleMenu(false)
})
$('solutions').addEventListener('focusout',e=>{
  if(!menu.hidden&&e.relatedTarget&&!$('solutions').contains(e.relatedTarget))toggleMenu(false)
})
const copyTask=$('copyTask'),agentMessage=$('agentMessage')
let copyTimer
function resetCopy(){
  clearTimeout(copyTimer)
  copyTask.textContent=ui.copyTask
}
copyTask.onclick=async()=>{
  resetCopy()
  try{
    await navigator.clipboard.writeText(agentMessage.textContent)
    copyTask.textContent=ui.copied
  }catch{
    agentMessage.focus()
    window.getSelection().selectAllChildren(agentMessage)
    copyTask.textContent=ui.selectedText
  }
  copyTimer=setTimeout(resetCopy,2000)
}
$('dialog').onclose=resetCopy
for(const [trigger,modal] of [['how','guide'],['question','dialog']]){
  $(trigger).onclick=()=>{
    toggleMenu(false)
    $(modal).showModal()
  }
  $(modal).onclick=e=>{
    const r=e.currentTarget.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.currentTarget.close()
  }
}
// Existing shared scenario URLs continue to work after the switch to a diagram.
localizeControls()
localizeDiagram()
const query=new URLSearchParams(location.search)
const preset=query.get('scenario')||query.get('chat')
const selected=presetsById.get(preset)?.scenario
const branch=query.get('branch')
function initialScenario(s){
  if(s||branch||!compactDiagram.matches)showScenario(s||examples[0])
  else closeScenario()
  if(branch==='all')openAtlas(null)
  else if(branch){
    const index=layers.findIndex((l,i)=>l.id===branch||String(i+1)===branch)
    if(index>=0){switchTo(index);openAtlas(index)}
  }
  if(preset==='onboarding'&&!atlas.open)$('guide').showModal()
  if((query.get('mcp')==='1'||query.get('agent')==='1')&&!atlas.open&&!$('guide').open)$('dialog').showModal()
}
let waitingForPreset=Boolean(preset&&!selected&&preset!=='onboarding'&&localService)
if(!waitingForPreset)initialScenario(selected)
else closeScenario()
// A file can be edited in place. Published revisions have immutable IDs.
function syncScenarios(scenarios){
  const ids=new Set(scenarios.map(s=>s.id))
  for(const [id,{button,scenario}] of presetsById){
    if(fromFile(scenario)&&!ids.has(id)){
      button.remove()
      presetsById.delete(id)
    }
  }
  scenarios.forEach(addScenario)
  if(!currentScenario||!fromFile(currentScenario))return
  const next=presetsById.get(currentScenario.id)?.scenario
  if(!next){
    if(atlas.open)atlas.close()
    closeScenario()
  }else if(JSON.stringify(next)!==JSON.stringify(currentScenario)){
    showScenario(next)
    if(atlas.open){createGraph(selectedBranch);layoutGraph()}
  }
}
// Only new MCP publications take over a tab. File additions appear in the menu.
async function watchAgent(){
  let last,latest,pending
  async function poll(){
    try{
      const since=last===undefined?'':'?since='+encodeURIComponent(last)
      const res=await fetch('/api/state'+since,{cache:'no-store'})
      if(!res.ok)return
      if(res.status!==204){
        const {scenarios,revision,fileErrors}=await res.json()
        if(!Array.isArray(scenarios))return
        for(const error of fileErrors||[])console.warn('Outloop:',error)
        syncScenarios(scenarios)
        if(waitingForPreset){
          waitingForPreset=false
          initialScenario(scenarios.find(s=>s.id===preset))
        }
        const published=scenarios.find(s=>!fromFile(s))
        if(last!==undefined&&published?.id!==latest)pending=published
        latest=published?.id
        last=revision
      }
      if(pending&&!atlas.open){
        showScenario(pending)
        pending=null
      }
    }catch{ /* The local service can be restarted with the tab open. */ }
    finally{
      if(waitingForPreset){waitingForPreset=false;initialScenario(null)}
      setTimeout(poll,document.hidden?6000:2000)}
  }
  await poll()
}
if(localService)watchAgent()
