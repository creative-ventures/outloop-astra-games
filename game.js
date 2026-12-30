const layers=[
  {id:'atoms',icon:'<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-60 12 12)"/>'},
  {id:'cells',icon:'<path d="M7 3q10-2 13 6t-5 11Q5 23 3 14T7 3Z"/><circle cx="10" cy="13" r="3"/><path d="M14 7l.3 .1m2 6 .2 .1"/>'},
  {id:'body',icon:'<circle cx="12" cy="5" r="3"/><path d="M3 21v-6q0-5 9-5t9 5v6M8 16v5m8-5v5"/>'},
  {id:'city',icon:'<path d="M2 21h20M4 20V9h5m0 11V3h7v17m0-10h4v10M12 7h1m-1 4h1m-1 4h1"/>'},
  {id:'planet',icon:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>'},
  {id:'galaxy',icon:'<path d="M21 7C15-3 1 6 6 14c4 6 12 0 8-3M3 17c7 10 20 1 15-7-4-6-12 0-8 3"/>'},
  {id:'universe',icon:'<path d="M10 3c1 7 2 8 9 9-7 1-8 2-9 9-1-7-2-8-8-9 6-1 7-2 8-9Zm8 0v5m-2.5-2.5h5M19 17v4m-2-2h4"/>'}
]
const icons={
  zoomIn:'M5 12h14M12 5v14',zoomOut:'M5 12h14',
  focus:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M9 12h6m-3-3v6',
}
function svg(paths){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+paths+'</svg>'}
function icon(name){return svg('<path d="'+icons[name]+'"/>')}
let layer=2
const requested=Number(location.hash.slice(1))
if(Number.isInteger(requested)&&requested>=1&&requested<=7)layer=requested-1
for(const id of ['zoomIn','zoomOut','focus'])$(id).innerHTML=icon(id)
function renderLayer(){
  $('current').textContent=ui.layers[layer]
  $('map').dataset.layer=layers[layer].id
  $('layers').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',i===layer))
  highlightBranch()
}
function highlightBranch(){
  for(const node of $('tree').querySelectorAll('[data-scale]')){
    const selected=Number(node.dataset.scale)===layer
    node.classList.toggle('current',selected)
    if(node.classList.contains('solution'))node.setAttribute('aria-current',String(selected))
  }
  if(typeof renderDetails==='function')renderDetails()
  const diagram=$('diagram')
  if(!diagram.hidden&&diagram.scrollHeight>diagram.clientHeight){
    const row=diagram.querySelector('.solution.current').getBoundingClientRect()
    const box=diagram.getBoundingClientRect()
    if(row.top<box.top||row.bottom>box.bottom){
      diagram.scrollTop+=(row.top+row.bottom-box.top-box.bottom)/2
    }
  }
}
function switchTo(i){worlds.select(i)}
document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('keys'),true)
document.addEventListener('keydown',e=>{
  if(e.key==='Tab')document.documentElement.classList.add('keys')
  if(document.querySelector('dialog[open]') || e.target.closest('select,input,textarea,[contenteditable]') || e.altKey || e.ctrlKey || e.metaKey)return
  if(e.target.closest('#diagram,#scenarioMenu')&&e.key.startsWith('Arrow'))return
  if(/^[1-7]$/.test(e.key))switchTo(Number(e.key)-1)
  if(['ArrowRight','ArrowDown'].includes(e.key))worlds.step(1)
  if(['ArrowLeft','ArrowUp'].includes(e.key))worlds.step(-1)
  if(['+','='].includes(e.key))camera.step(1)
  if(e.key==='-')camera.step(-1)
  if(e.code==='KeyF')document.body.classList.toggle('clean')
  if(e.key==='Escape'){
    document.body.classList.remove('clean')
    if(!$('scenarioMenu').hidden)toggleMenu(false)
    else if(!$('diagram').hidden)closeScenario()
    else camera.reset()
  }
})
layers.forEach((l,i)=>{
  const b=document.createElement('button')
  b.dataset.layer=i
  b.innerHTML=svg(l.icon)
  b.onclick=()=>switchTo(i)
  $('layers').append(b)
})

const camera=initCamera()
let scene,focusStory=null
function illuminate(name,pair){focusStory=name?{name,pair}:null;scene?.focus(focusStory)}
function changeScale(i){
  layer=i
  renderLayer()
  scene?.select(layer)
}
const worlds=initWorlds(layer,changeScale)
renderLayer()
createWorld($('map'),layer,camera).then(world=>{
  scene=world
  scene.select(layer)
  scene.focus(focusStory)
}).catch(error=>{
  console.error(error)
  $('viewport').dataset.failed='true'
  document.querySelector('.loading').textContent=ui.loadError
})
