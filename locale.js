const $=id=>document.getElementById(id)
const outloopRepository=$('github').href
async function loadStars(){
  const key='outloop.githubStars'
  const show=count=>{
    if(Number.isSafeInteger(count)&&count>=0){
      $('starCount').textContent=count<1000?count:new Intl.NumberFormat('en',{notation:'compact'}).format(count)
    }
  }
  try{show(JSON.parse(localStorage.getItem(key)))}catch{}
  // Keep the local MCP viewer offline. Only the public site checks GitHub.
  if(location.hostname!=='creative-ventures.github.io')return
  try{
    const response=await fetch('https://api.github.com/repos'+new URL(outloopRepository).pathname,
      {credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)})
    if(!response.ok)return
    const {stargazers_count:count}=await response.json()
    show(count)
    localStorage.setItem(key,JSON.stringify(count))
  }catch{} // The link and any cached count still work offline.
}
loadStars()
const codes={en:'EN',ru:'RU','zh-Hans':'中文',ar:'عربي'}
const storageKey='outloop.language'
function initialLanguage(){
  let stored
  try{stored=localStorage.getItem(storageKey)}catch{}
  const requested=new URLSearchParams(location.search).get('lang')
  const lang=/^zh(?:-CN|-Hans)?$/i.test(requested)?'zh-Hans':requested
  return [lang,stored,'en'].find(key=>Object.hasOwn(locales,key))
}
let language=initialLanguage(),ui=locales[language],depth=insights[language]
function localizeControls(){
  const root=document.documentElement
  root.lang=language
  root.dir=language==='ar'?'rtl':'ltr'
  document.title=ui.title
  $('language').value=language
  $('langCode').textContent=codes[language]
  const label=(node,text)=>node.setAttribute('aria-label',text)
  for(const id of ['language','viewport','layers','zoomIn','zoom','zoomOut','orbit','focus','solutions','diagram','branches','presets','dismiss']){
    const key={layers:'scales',focus:'reset',solutions:'diagram',diagram:'diagramLabel',branches:'solutions',presets:'scenarios',dismiss:'hide'}[id]||id
    label($(id),ui[key])
  }
  document.querySelector('.loading').textContent=$('viewport').dataset.failed?ui.loadError:ui.loading
  label(document.querySelector('.views'),ui.framing)
  label($('angles'),ui.angles)
  for(const button of document.querySelectorAll('.views button')){
    const key=button.dataset.angle||button.id
    button.textContent=ui[key]
    button.title=ui[key+'Tip']
  }
  for(const [i,b] of [...$('layers').children].entries()){
    label(b,ui.layers[i])
    b.title=ui.layers[i]+' ('+(i+1)+')'
  }
  for(const id of ['zoomIn','zoomOut'])$(id).title=ui[id]
  $('zoom').title=ui.zoom+' · '+($('zoom').getAttribute('aria-valuetext')||'100%')
  $('orbit').title=ui.orbitTip
  $('focus').title=ui.reset+' (Esc)'
  $('dismiss').title=ui.hide+' (Esc)'
  $('choose').title=ui.choose
  for(const [id,title] of [['how',ui.how],['question',ui.forAgent]]){
    const button=$(id)
    button.querySelector('span').textContent=button.title=title
    label(button,title)
  }
  $('guide-heading').textContent=ui.how
  $('modal-heading').textContent=ui.messageTitle
  const [before,after]=ui.agentTask.split('{repo}')
  const link=document.createElement('a')
  link.textContent=link.href=outloopRepository
  link.dir='ltr'
  link.target='_blank'
  link.rel='noopener noreferrer'
  $('agentMessage').replaceChildren(before,link,after)
  for(const button of document.querySelectorAll('.close'))label(button,ui.close)
  $('guideBody').replaceChildren(...ui.guide.map(line=>{
    const p=document.createElement('p')
    if(Array.isArray(line)){
      const term=document.createElement('strong')
      term.textContent=line[0]
      p.append(term,line[1])
    }else p.textContent=line
    return p
  }))
  for(const id of ['credits','copyTask'])$(id).textContent=ui[id]
}
$('language').onchange=e=>{
  language=e.target.value
  ui=locales[language]
  depth=insights[language]
  try{localStorage.setItem(storageKey,language)}catch{}
  const url=new URL(location.href)
  if(url.searchParams.has('lang')){
    url.searchParams.set('lang',language)
    history.replaceState(null,'',url)
  }
  localizeControls()
  localizeDiagram()
  renderLayer()
}
