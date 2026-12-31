import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {createApp} from '../server.mjs'
import examples from '../scenarios.js'
import {branchNodes} from '../branches.js'

// Selection can precede the end of the animation. Check the actual button
// positions, including the neighbours of the fixed indicator at twelve o'clock.
async function waitForDial(page,index){
  await page.waitForFunction(active=>{
    const dial=document.querySelector('#dial').getBoundingClientRect()
    const buttons=Array.from(document.querySelectorAll('#layers button[data-layer]'))
    return buttons.length===7&&buttons.every(button=>{
      const i=Number(button.dataset.layer),selected=i===active
      if((button.getAttribute('aria-pressed')==='true')!==selected||button.classList.contains('covered')!==selected)return false
      const angle=(i-active)*2*Math.PI/7
      const x=dial.x+dial.width*(.5+.322*Math.sin(angle))
      const y=dial.y+dial.height*(.5-.322*Math.cos(angle))
      const r=button.getBoundingClientRect()
      return Math.hypot(r.x+r.width/2-x,r.y+r.height/2-y)<1.5
    })
  },index)
}

const scales=['atoms','cells','body','city','planet','galaxy','universe']
const repository='https://github.com/creative-ventures/outloop-astra-games'
const defense=examples.find(s=>s.id==='defense')
async function chooseScenario(page,id){
  await page.click('#choose')
  assert.equal(await page.locator('#scenarioMenu button').first().evaluate(el=>getComputedStyle(el).fontSize),'16px')
  await page.click('#scenarioMenu [data-scenario="'+id+'"]')
  await page.waitForSelector('#scenarioMenu',{state:'hidden'})
  await page.waitForSelector('#diagram')
}

async function checkHeader(page){
  const {width,height}=page.viewportSize()
  const reachable=await page.locator('#mast :is(select,button,a)').evaluateAll(items=>items.filter(el=>{
    const r=el.getBoundingClientRect()
    return !el.disabled&&(el.getAttribute('aria-label')?.trim()||el.querySelector('img[alt]')?.alt)&&r.width>0&&r.height>0&&
      r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
      el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }).map(el=>el.id))
  assert.deepEqual(reachable,['language','question','how','github'],'Header controls at '+width+' × '+height)
  assert.equal(await page.getAttribute('#github','href'),repository)
  if(width>=1100&&height>620){
    const sizes=await page.locator('#mast button,#language,#github,.views button,#allBranches').evaluateAll(items=>items.map(el=>getComputedStyle(el).fontSize))
    assert.deepEqual([...new Set(sizes)],['15px'])
  }
}

async function checkHighlight(page,active){
  for(const selector of ['#branches .solution.current','#paths path.current']){
    assert.equal(await page.locator(selector).getAttribute('data-scale'),String(active))
  }
}

// Measure in local CSS pixels, so scaling the atlas doesn't change the metric.
async function checkCards(page,selector,count){
  await page.evaluate(()=>document.fonts.ready.then(()=>true))
  const cards=await page.locator(selector).evaluateAll(nodes=>nodes.map(node=>({
    width:node.offsetWidth,
    overflow:[...node.querySelectorAll('p,.answer,.node-label')].filter(el=>el.clientWidth&&
      (el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)).map(el=>el.textContent)
  })))
  assert.equal(cards.length,count,selector)
  assert.equal(new Set(cards.map(n=>n.width)).size,1,selector+' has uniform widths')
  if(page.viewportSize().width>=930)assert.equal(cards[0].width,360,selector)
  else assert.ok(cards[0].width>0&&cards[0].width<=Math.min(360,page.viewportSize().width),selector)
  assert.deepEqual(cards.flatMap(n=>n.overflow),[],selector+' text wraps without clipping')
  await checkNoOutline(page,selector)
}

async function checkNoOutline(page,selector){
  const outlined=await page.locator(selector).evaluateAll(nodes=>nodes.filter(n=>{
    const style=getComputedStyle(n)
    return style.outlineStyle!=='none'||style.boxShadow!=='none'||
      ['Top','Right','Bottom','Left'].some(side=>parseFloat(style['border'+side+'Width'])>0)
  }).map(n=>n.dataset.nodeId??n.className))
  assert.deepEqual(outlined,[],selector+' has no outer contours')
}

async function checkBranches(page,scenario,active){
  assert.equal(await page.locator('#diagram #problem:visible').count(),1)
  assert.equal(await page.locator('#problemText').textContent(),scenario.question)
  const solutions=page.locator('#branches button.solution[data-scale]:visible')
  const texts=await solutions.evaluateAll(nodes=>nodes.map(n=>[n.dataset.scale,n.querySelector('.answer').textContent]))
  assert.equal(texts.length,7)
  const byScale=new Map(texts)
  for(const [i,name] of scales.entries()){
    assert.equal(byScale.get(String(i)),scenario.steps[name],scenario.id+' · '+name)
  }
  await checkHighlight(page,active)
  await checkCards(page,'#problem,#branches .solution',8)
  // Compare screen coordinates so a displaced SVG fails even if the path data is valid.
  await page.waitForFunction(()=>{
    const wires=Array.from(document.querySelectorAll('#paths path[data-scale]'))
    function meets(point,selector){
      const pin=document.querySelector(selector+' .pin').getBoundingClientRect()
      return Math.hypot(point.x-pin.x-pin.width/2,point.y-pin.y-pin.height/2)<1.5
    }
    return wires.length===7&&new Set(wires.map(p=>p.dataset.scale)).size===7&&wires.every(p=>{
      const length=p.getTotalLength(),matrix=p.getScreenCTM()
      return length>0&&matrix&&getComputedStyle(p).stroke!=='none'&&
        meets(p.getPointAtLength(0).matrixTransform(matrix),'#problem')&&
        meets(p.getPointAtLength(length).matrixTransform(matrix),'.solution[data-scale="'+p.dataset.scale+'"]')
    })
  })
}

async function checkGraph(page,scenario,indices){
  await page.waitForSelector('#atlas[open] #back')
  const language=await page.getAttribute('html','lang')
  const tiers=indices.map(index=>branchNodes(scenario,scales[index],language))
  const total=tiers.reduce((count,nodes)=>count+nodes.length,1)
  await checkCards(page,'#graph .node:visible',total)
  assert.equal(await page.locator('#graph .root').count(),1)
  assert.equal(await page.locator('#graph > svg path').count(),total-1)
  assert.equal(await page.locator('#graph .tier').count(),indices.length)
  assert.equal(await page.locator('#percent').textContent(),'100%')
  assert.deepEqual(await page.locator('#graph .root').evaluate(root=>
    ['.node-label','strong','p'].map(selector=>getComputedStyle(root.querySelector(selector)).fontSize)
  ),['12px','16px','15px'])
  for(const [j,index] of indices.entries()){
    const tier=page.locator('#graph .tier[data-layer-index="'+index+'"]')
    const records=await tier.locator('.node[data-node-id]').evaluateAll(nodes=>nodes.map(el=>({
      id:el.dataset.nodeId,
      text:el.querySelector('p').textContent,
      parent:el.closest('.subtree').parentElement.closest('.subtree')?.querySelector(':scope > .source .node[data-node-id]')?.dataset.nodeId
    })))
    assert.equal(records.length,tiers[j].length,scales[index])
    for(const n of tiers[j]){
      const actual=records.find(r=>r.id===n.id)
      assert.ok(actual,scales[index]+' · '+n.id)
      assert.equal(actual.parent,n.parent,scales[index]+' · '+n.id+' parent')
      if(language==='en')assert.equal(actual.text,n.text)
    }
  }
}

async function openBranch(page,index,scenario=defense){
  await page.click('#branches button.solution[data-scale="'+index+'"]')
  await checkGraph(page,scenario,[index])
  assert.equal(await page.getAttribute('#map','data-layer'),scales[index])
}

// Node IDs belong to one tier. Identical IDs in the other tiers must stay dim.
async function checkTrace(page,index,ids){
  const tier=page.locator('#graph .tier[data-layer-index="'+index+'"]')
  const node=tier.locator('.node[data-node-id="'+ids.at(-1)+'"]')
  const before=await node.evaluate(el=>[el.offsetWidth,el.offsetHeight])
  await node.hover()
  assert.deepEqual(await node.evaluate(el=>[el.offsetWidth,el.offsetHeight]),before)
  assert.equal(await page.locator('#graph .node.inspected').getAttribute('data-node-id'),ids.at(-1))
  const selected=await tier.locator('.node.traced[data-node-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.nodeId))
  assert.deepEqual(selected,ids)
  assert.equal(await page.locator('#graph .root.traced').count(),1)
  assert.equal(await page.locator('#graph .node.traced').count(),ids.length+1)
  assert.equal(await page.locator('#graph path.traced').count(),ids.length)
  assert.equal(await page.locator('#graph .pin.traced').count(),ids.length*2)
  await checkNoOutline(page,'#graph .node')
  await page.locator('#back').hover()
  assert.equal(await page.locator('#graph :is(.traced,.inspected)').count(),0)
}

async function cardTypography(page,selectors){
  return page.evaluate(list=>list.map(selector=>{
    const {fontFamily,fontSize,fontWeight,lineHeight}=getComputedStyle(document.querySelector(selector))
    return {fontFamily,fontSize,fontWeight,lineHeight}
  }),selectors)
}

async function checkLocalizedBranches(page){
  const chrome=page.locator('main > :not(#viewport):visible')
  const visibleControls=await chrome.count()
  const views=[
    ['ru','Война','Назад'],['zh-Hans','战争'],['ar','الحرب'],['en','War']
  ]
  for(const [lang,topic,back] of views){
    await page.selectOption('#language',lang)
    assert.equal(await page.getAttribute('html','lang'),lang)
    assert.equal(await page.getAttribute('html','dir'),lang==='ar'?'rtl':'ltr')
    assert.equal(await page.evaluate(()=>localStorage.getItem('outloop.language')),lang)
    assert.equal(await page.locator('#branches [data-scale="4"] .answer').textContent(),topic)
    await checkCards(page,'#problem,#branches .solution,#reading .stage',11)
    await checkHeader(page)
    const header=await page.evaluate(()=>{
      const top=id=>document.querySelector(id).getBoundingClientRect().top
      return {mast:top('#mast'),views:top('.viewControls'),blur:getComputedStyle(document.querySelector('#viewport'),'::after').backdropFilter}
    })
    const preview=await cardTypography(page,[
      '#problem .node-label','#problemText','#premise','#reading .stage .topic','#reading .stage .copy p'
    ])
    await openBranch(page,4)
    const backTop=(await page.locator('#back').boundingBox()).y
    assert.equal(header.mast,backTop)
    assert.equal(header.views,backTop)
    assert.match(header.blur,/blur\(/)
    assert.equal(header.blur,await page.locator('.atlasBar').evaluate(el=>getComputedStyle(el,'::before').backdropFilter))
    assert.deepEqual(await cardTypography(page,[
      '#graph .root .node-label','#graph .root strong','#graph .root p','#graph .analogy .node-label','#graph .analogy .copy p'
    ]),preview,'Preview and expanded cards use the same typography in '+lang)
    if(lang==='ru'){
      for(const face of preview)assert.match(face.fontFamily,/^"?Onest\b/)
      for(const face of await cardTypography(page,['.brand span','#current','#graphTitle'])){
        assert.match(face.fontFamily,/^"?Science Gothic\b/)
      }
      const {blur,alpha}=await page.locator('#atlas').evaluate(el=>{
        const backdrop=getComputedStyle(el,'::backdrop')
        const ctx=new OffscreenCanvas(1,1).getContext('2d')
        for(const style of [backdrop,getComputedStyle(el)]){
          ctx.fillStyle=style.backgroundColor
          ctx.fillRect(0,0,1,1)
        }
        return {blur:backdrop.backdropFilter,alpha:ctx.getImageData(0,0,1,1).data[3]}
      })
      assert.match(blur,/blur\(/)
      assert.ok(alpha<255,'The diagram must let the figure show through')
      assert.ok(await page.isVisible('#viewport #map'))
      assert.equal(await chrome.count(),0)
      const text=await page.locator('#atlas').innerText()
      for(const value of ['Человечество','Война','одного вида','прекращении огня','без воды','Вода возвращается']){
        assert.ok(text.toLowerCase().includes(value.toLowerCase()),value)
      }
      assert.ok((await page.locator('#back').textContent()).includes(back))
    }
    if(lang==='ar')await page.keyboard.press('Escape')
    else await page.click('#back')
    await page.waitForSelector('#atlas',{state:'hidden'})
    assert.equal(await page.isVisible('#diagram'),true)
    assert.equal(await chrome.count(),visibleControls)
    await checkHighlight(page,4)
  }
}

async function checkAtlas(page,scenario){
  await page.click('#allBranches')
  await checkGraph(page,scenario,scales.map((_,i)=>i))
  await checkTrace(page,4,['analogy','solution','recovery'])
  const view=page.locator('#atlasView')
  const node=page.locator('#graph .node').first()
  const width=async()=>(await node.boundingBox()).width
  assert.ok(Math.abs(await width()-360)<1,'Full comparison starts at native size')
  assert.ok(await view.evaluate(el=>el.scrollWidth>el.clientWidth&&el.scrollHeight>el.clientHeight))
  await view.focus()
  await page.keyboard.press('ArrowLeft')
  const left=await view.evaluate(el=>el.scrollLeft)
  await page.keyboard.press('ArrowRight')
  assert.ok(await view.evaluate(el=>el.scrollLeft)>left,'Comparison scrolls horizontally')
  await page.keyboard.press('=')
  assert.ok(await width()>360)
  await page.keyboard.press('-')
  assert.equal(await page.locator('#percent').textContent(),'100%')
  await page.keyboard.press('-')
  assert.ok(await width()<360)
  await page.keyboard.press('0')
  assert.ok(Math.abs(await width()-360)<1)
  await page.click('#fit')
  const fitted=await width()
  assert.ok(await view.evaluate(el=>el.scrollHeight<=el.clientHeight&&el.scrollWidth<=el.clientWidth),'Fit includes every branch')
  const index=page.locator('#paper .mapLayer')
  assert.equal(await index.count(),7)
  await index.nth(4).hover()
  assert.ok(await page.locator('#paper .sample').isVisible())
  assert.equal(await page.locator('#paper .sample strong').textContent(),scenario.steps.planet)
  await index.nth(4).click()
  assert.equal(await page.locator('#percent').textContent(),'100%')
  assert.equal(await index.count(),0)
  await page.click('#fit')
  const tiny=page.locator('#graph .tier[data-layer-index="4"] [data-node-id="solution"]').first()
  await tiny.click()
  assert.equal(await page.locator('#percent').textContent(),'100%')
  await tiny.waitFor({state:'visible',timeout:2000})
  assert.ok(await tiny.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
  }),'A note selected in Fit opens in the viewport')
  await page.click('#fit')
  await page.click('#plus')
  const enlarged=await width()
  assert.ok(enlarged>fitted)
  await page.click('#minus')
  assert.ok(await width()<enlarged)
  await page.click('#percent')
  assert.ok(Math.abs(await width()-360)<1)
  // Drag an unoccupied part of the full map without selecting a card.
  const start=await view.evaluate(el=>{
    const r=el.getBoundingClientRect()
    for(let y=r.top+120;y<r.bottom-120;y+=40){
      for(let x=r.left+60;x<r.right-60;x+=40){
        if(!document.elementFromPoint(x,y).closest('.node')){
          const dy=el.scrollTop>(el.scrollHeight-el.clientHeight)/2?85:-85
          return {x,y,dy,top:el.scrollTop}
        }
      }
    }
  })
  assert.ok(start,'The atlas provides room to pan')
  await page.mouse.move(start.x,start.y)
  await page.mouse.down()
  await page.mouse.move(start.x,start.y+start.dy,{steps:5})
  await page.mouse.up()
  assert.ok(Math.abs(await view.evaluate(el=>el.scrollTop)-start.top)>50,'Dragging pans the atlas')
  await page.click('#back')
  await page.waitForSelector('#atlas',{state:'hidden'})
  assert.equal(await page.isVisible('#diagram'),true)
}

async function checkDiagram(page,layer,zoom){
  const startLayer=await layer(),startZoom=await zoom()
  await page.emulateMedia({reducedMotion:'reduce'})
  const accents=await page.evaluate(()=>[
    getComputedStyle(document.querySelector('#indicator path')).fill,
    getComputedStyle(document.querySelector('.selector')).backgroundColor,
    getComputedStyle(document.querySelector('#zoom'),'::after').backgroundColor,
    getComputedStyle(document.querySelector('#branches .current'),'::before').backgroundColor,
    getComputedStyle(document.querySelector('#paths .current')).stroke
  ])
  const red='rgb(238, 49, 35)'
  for(const color of accents)assert.equal(color,red)
  for(const scenario of examples){
    await chooseScenario(page,scenario.id)
    await checkBranches(page,scenario,scales.indexOf(startLayer))
    assert.ok(await page.locator('#diagram').evaluate(d=>d.scrollHeight<=d.clientHeight&&d.scrollWidth<=d.clientWidth),
      scenario.id+' fits the desktop viewport')
  }
  // Two independent effects, then a different branch whose intervention
  // only makes sense once the initial impact has occurred.
  await chooseScenario(page,'crisis')
  const colors=id=>page.locator(id).evaluate(el=>{
    const style=getComputedStyle(el)
    return [style.backgroundColor,style.color]
  })
  const primary=[red,'rgb(255, 255, 255)']
  assert.deepEqual(await colors('#mast #question'),primary)
  assert.deepEqual(await colors('#allBranches'),primary)
  assert.notEqual((await colors('#dismiss'))[0],red)
  assert.ok(await page.isVisible('#dismiss svg'))
  await openBranch(page,0,examples.find(s=>s.id==='crisis'))
  assert.deepEqual(await colors('#back'),primary)
  await checkTrace(page,0,['analogy','harm'])
  await page.keyboard.press('Escape')
  await chooseScenario(page,'defense')
  await openBranch(page,3)
  await checkTrace(page,3,['analogy','impact','solution','recovery'])
  // checkTrace has moved the pointer to Back and cleared the hover path.
  const palette=await page.locator('#graph').evaluate(graph=>{
    const values=(selector,key,pseudo)=>[...new Set(Array.from(graph.querySelectorAll(selector),
      el=>getComputedStyle(el,pseudo)[key]))]
    return {
      plain:values('.node:not(.resolved) .copy','backgroundColor'),
      resolved:values('.resolved .copy','backgroundColor'),
      labels:values('.node-label','color'),
      markers:values('.node-label','content','::before'),
      links:values('path.lit','stroke')
    }
  })
  assert.deepEqual(palette.resolved,palette.plain)
  for(const shades of [palette.plain,palette.labels]){
    assert.equal(shades.length,1)
    assert.match(shades[0],/^rgba?\((\d+), \1, \1[),]/,'Card and label colours are neutral')
  }
  assert.deepEqual(palette.markers,['none'])
  assert.deepEqual(palette.links,[red])
  await page.click('#back')
  await checkLocalizedBranches(page)
  await checkAtlas(page,defense)
  await checkBranches(page,defense,4)
  assert.equal(await zoom(),startZoom)
  await waitForDial(page,4)
  assert.equal(await layer(),'planet')
  await checkHighlight(page,4)
  await page.keyboard.press('4')
  await waitForDial(page,3)
  assert.equal(await layer(),'city')
  await checkHighlight(page,3)

  await page.click('#zoomIn')
  const magnified=await zoom()
  assert.ok(magnified>startZoom)
  await page.keyboard.press('Escape')
  assert.equal(await page.isVisible('#diagram'),false)
  assert.equal(await zoom(),magnified)
  await page.keyboard.press('Escape')
  assert.equal(await zoom(),1)
  for(const [trigger,dialog] of [['#how','#guide'],['#question','#dialog']]){
    await page.click('#mast '+trigger)
    await page.waitForSelector(dialog+'[open]')
    if(dialog==='#guide'){
      const guide=await page.locator(dialog).innerText()
      for(const term of [/autoimmun/i,/war/i,/branch/i])assert.match(guide,term)
      assert.ok(await page.isVisible('#guide a[href="CREDITS.md"]'))
    }
    await page.keyboard.press('Escape')
    await page.waitForSelector(dialog,{state:'hidden'})
  }
  assert.equal(await page.isVisible('#diagram'),false)
}

async function checkAgentMessage(page,revisionId,branchTitle){
  // Neither path reads or writes the system clipboard.
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.lastCopy=text}}})
  })
  const message=page.locator('#dialog pre#agentMessage[tabindex="0"]')
  for(const [lang,chat] of [['ru',/чат/i],['zh-Hans',/聊天|对话/],['ar',/دردش|محادث|حوار/],['en',/chat/i]]){
    await page.selectOption('#language',lang)
    await page.click('#mast #question')
    await message.waitFor({state:'visible'})
    assert.deepEqual(await page.locator('#dialog button:not(.close)').evaluateAll(buttons=>buttons.map(b=>b.id)),['copyTask'])
    const text=await message.innerText()
    assert.match(text,chat)
    if(lang==='en'){
      assert.match(text,/\b(UI|interface|browser|app)\b/i)
      assert.match(text,/\blocal(ly)?\b/i)
    }
    assert.equal(await message.locator('a').getAttribute('href'),repository)
    for(const term of [repository,'MCP.md','npm start','scenarios/team-queue.json','layers','nodes','npm run check:scenarios'])assert.ok(text.includes(term),lang+' · '+term)
    assert.doesNotMatch(text,/localhost[:/]|127\.0\.0\.1|scenarioId|\{args\}/i)
    assert.ok(!text.includes(revisionId)&&!text.includes(branchTitle),'The instructions are independent of the current branch')
    await page.click('#copyTask')
    assert.equal(await page.evaluate(()=>window.lastCopy),text)
    await page.click('#dialog .close')
  }
  await page.evaluate(()=>{
    navigator.clipboard.writeText=async()=>{throw new DOMException('Denied','NotAllowedError')}
  })
  await page.click('#mast #question')
  await page.click('#copyTask')
  assert.equal(await page.evaluate(()=>getSelection().toString()),await message.innerText(),'Manual copy selects the full message')
  await page.click('#dialog .close')
}

// Exercise the real HTTP transport on the same ephemeral, memory-only
// server as the browser. The agent's link must reopen this exact revision.
async function checkEditedTree(page,base){
  const client=new Client({name:'outloop-browser-test',version:'1'})
  await client.connect(new StreamableHTTPClientTransport(new URL('/mcp',base)))
  try{
    const read=async(name,args)=>{
      const result=await client.callTool({name,arguments:args})
      assert.ok(!result.isError,result.content[0].text)
      return JSON.parse(result.content[0].text)
    }
    const ref={scenarioId:'defense',layer:'city'}
    const original=await read('get_branch',ref)
    assert.deepEqual(original.nodes,branchNodes(defense,'city'))
    const edited={
      ...ref,title:'A blocked crossing',
      nodes:[
        {id:'shops',parent:'banks',label:'Shops',text:'Merchants cannot trade across the river.',kind:'effect'},
        {id:'ferry',parent:'banks',label:'Ferry',text:'A ferry carries people across.',kind:'solution'},
        {id:'school',parent:'banks',label:'Schools',text:'Pupils cannot reach their classrooms.',kind:'effect'},
        {id:'banks',label:'Crossing',text:'The <only> bridge closes for repair.',kind:'analogy'},
        {id:'opening',parent:'early',label:'On time',text:'The school opens on time.',kind:'outcome'},
        {id:'early',parent:'ferry',label:'Morning crossing',text:'The first trip brings pupils to school.',kind:'outcome'},
        {id:'late',parent:'ferry',label:'Evening crossing',text:'An evening ferry takes vendors home.',kind:'outcome'}
      ]
    }
    const {id,url}=await read('draw_branch',edited)
    assert.equal(new URL(url).origin,new URL(base).origin)
    const version=await read('get_scenario',{id})
    assert.deepEqual(await read('get_branch',{...ref,scenarioId:id}),{...edited,scenarioId:id})
    assert.deepEqual(await read('get_branch',ref),original)
    await page.setViewportSize({width:1380,height:755})
    await page.goto(url)
    await page.waitForSelector('#map[data-ready]')
    await checkGraph(page,version,[3])
    assert.equal(await page.getAttribute('#map','data-layer'),'city')
    assert.ok((await page.locator('#graphTitle').textContent()).includes(edited.title))
    await checkTrace(page,3,['banks','ferry','early','opening'])
    await page.click('#back')
    await page.waitForSelector('#atlas',{state:'hidden'})
    await checkBranches(page,version,3)
    await checkAtlas(page,version)
    const localized=await read('get_branch',{scenarioId:id,layer:'planet',language:'ru'})
    assert.equal(localized.title,'Война')
    assert.ok(localized.nodes.some(n=>n.text.includes('прекращении огня')))
    const saved=await read('draw_branch',localized)
    assert.equal(new URL(saved.url).origin,new URL(base).origin)
    await page.goto(saved.url)
    await checkGraph(page,await read('get_scenario',{id:saved.id}),[4])
    assert.equal(await page.getAttribute('html','lang'),'ru')
    assert.ok((await page.locator('#graphTitle').textContent()).includes(localized.title))
    await page.click('#back')
    assert.equal(await page.locator('#branches [data-scale="3"] .answer').textContent(),edited.title)
    await checkAgentMessage(page,saved.id,edited.title)
  }finally{await client.close()}
}

async function checkScenarioFiles(page,base,dir){
  const file=join(dir,'preview.json')
  const option=page.locator('#presets [data-scenario="file-preview"]')
  const layers=Object.fromEntries(scales.map(key=>[key,{
    title:'Queue in '+key,analogy:'Work piles up in '+key,consequence:'The queue grows.',
    solution:'Share the load.',ifUnchanged:'Work stops.',afterSolution:'Flow returns in '+key
  }]))
  const story={title:'Preview',question:'Where does this queue begin?',idea:'Work arrives faster than it leaves.',layers}
  await page.goto(base)
  await page.waitForSelector('#map[data-ready]')
  await checkHeader(page)
  assert.equal(await option.count(),0)
  await writeFile(file,JSON.stringify(story))
  await option.waitFor({state:'attached'})
  await chooseScenario(page,'file-preview')
  assert.equal(await page.textContent('#problemText'),story.question)
  const graph=page.locator('#atlas[open] #graph.comparison')
  await page.click('#allBranches')
  assert.equal(await graph.locator('.root strong').textContent(),story.question)
  await page.goto(new URL('/?scenario=file-preview&branch=all#3',base).href)
  await graph.waitFor()
  assert.equal(await graph.locator('.tier').count(),7)
  assert.ok((await graph.textContent()).includes(layers.body.afterSolution))
  layers.body.afterSolution='Revised result in the current diagram'
  await writeFile(file,JSON.stringify(story))
  await graph.getByText(layers.body.afterSolution,{exact:true}).first().waitFor({state:'attached'})
  await page.click('#back')
  story.title='Revised preview'
  await writeFile(file,JSON.stringify(story))
  await option.filter({hasText:story.title}).waitFor({state:'attached'})
  assert.equal(await option.count(),1)
  assert.equal(await page.textContent('#scenarioName'),story.title)
  await chooseScenario(page,'file-preview')
  assert.equal(await page.textContent('#scenarioName'),story.title)
  await rm(file)
  await option.waitFor({state:'detached'})
}

// Fixed close-up. Sample real rendered pixels, including postprocessing and
// the worker-loaded shaders. The outer strips must return to the dark grid.
async function checkShadow(page){
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.click('#detail')
  await page.waitForFunction(()=>camera.pose.y>1.36)
  const clip={x:280,y:0,width:820,height:530}
  for(let i=1;i<=7;i++){
    await page.keyboard.press(String(i))
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const image=await page.screenshot({clip,scale:'css'})
    const rows=await page.evaluate(async png=>{
      const frame=await createImageBitmap(new Blob([png],{type:'image/png'}))
      const ctx=new OffscreenCanvas(frame.width,frame.height).getContext('2d')
      ctx.drawImage(frame,0,0)
      const {data,width}=ctx.getImageData(0,0,frame.width,frame.height)
      frame.close()
      // Measure contrast above the actual canvas colour. A fixed black
      // threshold would classify the whole graphite background as lit.
      const luminance=j=>.21*data[j]+.72*data[j+1]+.07*data[j+2]
      const samples=[]
      for(let y=95;y<525;y+=5)samples.push(luminance(4*(y*width+2)))
      const threshold=samples.sort((a,b)=>a-b)[Math.floor(samples.length/2)]+8
      function coverage(start,end,y0,y1){
        let lit=0
        for(let y=y0;y<y1;y++)for(let dx=start;dx<end;dx++)for(const side of [-1,1]){
          const j=4*(y*width+width/2+side*dx)
          if(luminance(j)>threshold)lit++
        }
        return lit/(2*(end-start)*(y1-y0))
      }
      return [coverage(95,161,65,204),coverage(120,196,215,275),
        coverage(235,267,345,525),coverage(350,403,95,525)]
    },new Uint8Array(image))
    const [head,shoulders,arms,background]=rows
    const label='Layer '+i+' shadow coverage '+rows.map(v=>v.toFixed(3)).join(' ')
    assert.ok(Math.min(head,shoulders,arms)>.04,label)
    assert.ok(background<.025,label)
  }
  await page.emulateMedia({reducedMotion:'no-preference'})
}

const coasts=JSON.parse(readFileSync(new URL('../dist/coasts.json',import.meta.url)))
for(const coast of coasts)coast.forEach(([lon],i)=>{
  assert.ok(Math.abs(lon-coast[(i+1)%coast.length][0])<180,'A polygon crossed the antimeridian')
})
const browser=await chromium.launch({channel:'chrome'})
const scenarioDir=await mkdtemp(join(tmpdir(),'outloop-browser-'))
const server=createApp({scenarioDir}).listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/?view=shared#home'
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1380,height:755},deviceScaleFactor:2})
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url())})
  page.setDefaultTimeout(10000)
  await page.goto(base)
  await page.waitForSelector('#map[data-ready]')
  const layer=()=>page.getAttribute('#map','data-layer')
  const zoom=async()=>Number(await page.getAttribute('#viewport','data-zoom'))
  assert.equal(await layer(),'body')
  assert.equal(await zoom(),2.47)
  assert.equal(await page.getAttribute('#detail','aria-pressed'),'true')
  assert.equal(await page.getAttribute('#angles [aria-pressed=true]','data-angle'),'left')
  assert.equal(await page.evaluate(()=>camera.pose.yaw),-Math.PI/4)
  await page.waitForTimeout(1500)
  await page.waitForSelector('#diagram')
  const initialQuestion=await page.locator('#problemText').textContent()
  const initial=examples.find(s=>s.question===initialQuestion)
  assert.ok(initial,'The desktop diagram opens on a preset problem')
  await checkBranches(page,initial,2)
  assert.equal(await page.isVisible('#scenarioMenu'),false)
  await page.click('#choose')
  await page.waitForSelector('#scenarioMenu')
  assert.equal(await page.isVisible('#diagram'),false,'The picker never covers part of a visible diagram')
  const ids=await page.locator('#scenarioMenu [data-scenario]').evaluateAll(items=>items.map(n=>n.dataset.scenario))
  assert.deepEqual(ids.sort(),['blockage','bridge','crisis','defense','pulse','reserve'])
  await page.click('#choose')
  await page.waitForSelector('#scenarioMenu',{state:'hidden'})
  assert.equal(await page.locator('.glass,.lens,feImage').count(),0)
  assert.equal(await page.isVisible('#dial #indicator'),true)
  assert.equal(await page.locator('#dial').evaluate(el=>getComputedStyle(el).backdropFilter),'none')
  await page.click('#dismiss')
  assert.equal(await page.isVisible('#diagram'),false)
  const metrics=await page.evaluate(async()=>{
    const intervals=[]
    const gl=document.querySelector('#map').getContext('webgl2')
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    let last=await new Promise(r=>requestAnimationFrame(r))
    for(const i of [3,4,5,6,0,1,2]){
      const until=last+810
      document.querySelector('[data-layer="'+i+'"]').click()
      while(last<until){
        const t=await new Promise(r=>requestAnimationFrame(r))
        intervals.push(t-last)
        last=t
      }
    }
    const sorted=intervals.slice().sort((a,b)=>a-b)
    return {
      renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'Unreported',
      meanFPS:(1000*intervals.length/intervals.reduce((a,b)=>a+b)).toFixed(1),
      p95ms:sorted[Math.floor(sorted.length*.95)].toFixed(1),worstMs:sorted.at(-1).toFixed(1)
    }
  })
  console.log('Frame intervals at 1380 × 755, DPR 2, seven layer changes',metrics)
  // Start three slots away from the indicator. One clockwise step brings the
  // previous layer to the top, even when crossing between Atoms and Universe.
  await waitForDial(page,2)
  const r=await page.locator('#dial').boundingBox()
  const at=t=>page.mouse.move(r.x+r.width*(.5+.322*Math.sin(t)),r.y+r.height*(.5-.322*Math.cos(t)))
  const step=Math.PI*2/7
  let active=2
  for(const direction of [1,-1]){
    await at(3*step)
    await page.mouse.down()
    // Two full turns and one extra slot ensure the button underneath the
    // indicator on release is different from the one at pointerdown.
    for(let j=1;j<=4*(2*7+1);j++){
      await at((3+direction*j/4)*step)
      if(j===1||j%4===0){
        if(j%4===0)active=(active-direction+7)%7
        await page.waitForFunction(i=>document.querySelector('#layers [aria-pressed=true]')?.dataset.layer===String(i),active)
      }
    }
    await page.mouse.up()
    await waitForDial(page,active)
    assert.equal(await layer(),direction===1?'cells':'body')
    assert.equal(await zoom(),2.47)
  }
  await page.click('#detail')
  assert.ok(await zoom()>2.2)
  await page.waitForFunction(()=>camera.pose.y>1.36)
  await page.click('#whole')
  assert.equal(await zoom(),1)
  await page.waitForFunction(()=>camera.pose.y<.87)
  await page.mouse.move(686,197)
  await page.mouse.wheel(0,-550)
  await page.waitForFunction(()=>Number(document.getElementById('viewport').dataset.zoom)>1.08)
  assert.equal(await layer(),'body')
  const magnification=await zoom()
  await page.locator('#layers button[data-layer="6"]').click()
  await waitForDial(page,6)
  assert.equal(await layer(),'universe')
  assert.equal(await zoom(),magnification)
  await at(0)
  // Chromium scales synthetic wheel deltas by DPR. A full notch clears the trackpad threshold.
  await page.mouse.wheel(0,120)
  await waitForDial(page,0)
  assert.equal(await layer(),'atoms')
  assert.equal(await zoom(),magnification)
  await page.mouse.wheel(0,-120)
  await waitForDial(page,6)
  assert.equal(await layer(),'universe')
  assert.equal(await zoom(),magnification)
  await page.keyboard.press('ArrowRight')
  await waitForDial(page,0)
  assert.equal(await layer(),'atoms')
  assert.equal(await zoom(),magnification)
  await page.keyboard.press('ArrowLeft')
  await waitForDial(page,6)
  assert.equal(await layer(),'universe')
  await page.keyboard.press('Escape')
  // A drag interrupts the animated reset from the default left oblique view.
  await page.waitForFunction(()=>camera.pose.yaw===0&&camera.pose.pitch===0)
  await page.keyboard.press('3')
  await page.keyboard.down('Shift')
  await page.mouse.move(690,280)
  await page.mouse.down()
  await page.mouse.move(494,280,{steps:10})
  await page.mouse.up()
  await page.keyboard.up('Shift')
  await page.waitForFunction(()=>Math.abs(camera.pose.yaw-Math.PI/2)<.01)
  await page.mouse.down()
  await page.mouse.move(654,280,{steps:8})
  await page.mouse.up()
  await page.waitForFunction(()=>camera.pose.z>.26)
  // The angle selector is independent from zoom, framing and layer.
  assert.deepEqual(await page.locator('#angles button').allInnerTexts(),['Left oblique','Front','Right oblique'])
  const angle=async(name,yaw)=>{
    await page.click('[data-angle="'+name+'"]')
    await page.waitForFunction(y=>Math.abs(camera.pose.yaw-y)<.00001&&Math.abs(camera.pose.pitch)<.00001,yaw)
    assert.equal(await page.getAttribute('#angles [aria-pressed=true]','data-angle'),name)
  }
  await angle('left',-Math.PI/4)
  assert.ok(await page.evaluate(()=>camera.pose.z>.26))
  await page.click('#detail')
  await page.waitForFunction(()=>camera.pose.y>1.36)
  const scale=await zoom()
  await page.keyboard.press('4')
  assert.equal(await layer(),'city')
  assert.equal(await page.getAttribute('#angles [aria-pressed=true]','data-angle'),'left')
  await angle('right',Math.PI/4)
  assert.equal(await zoom(),scale)
  await angle('front',0)
  assert.equal(await zoom(),scale)
  await page.click('#focus')
  assert.equal(await zoom(),1)
  await checkDiagram(page,layer,zoom)
  await checkShadow(page)
  await page.goto(base.split('?')[0]+'?view=whole&angle=0')
  await page.waitForSelector('#map[data-ready]')
  assert.equal(await zoom(),1)
  assert.equal(await page.evaluate(()=>camera.pose.yaw),0)
  await page.goto(base.split('?')[0]+'?view=heart&angle=45#4')
  await page.waitForSelector('#map[data-ready]')
  assert.equal(await layer(),'city')
  assert.equal(await page.evaluate(()=>camera.pose.yaw),Math.PI/4)
  assert.ok(await zoom()>4)
  const heartZoom=await zoom()
  await page.keyboard.press('6')
  await waitForDial(page,5)
  assert.equal(await zoom(),heartZoom)
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390]]){
    await page.setViewportSize({width,height})
    if(await page.isVisible('#diagram'))await page.click('#dismiss')
    await angle('right',Math.PI/4)
    await angle('front',0)
    await checkHeader(page)
    assert.ok(await page.evaluate(()=>{
      const keys=document.querySelectorAll('.viewControls button,#layers button,.camera button:enabled,#zoom')
      return Array.from(keys).every(button=>{
        const {x,y,width,height}=button.getBoundingClientRect()
        return x>=0&&x+width<=innerWidth&&y>=0&&y+height<=innerHeight&&button.contains(document.elementFromPoint(x+width/2,y+height/2))
      })
    }),'Camera and layer controls remain accessible at '+width+' × '+height)
    await chooseScenario(page,'defense')
    await checkHeader(page)
    await checkBranches(page,defense,5)
    if(await page.locator('#diagram').evaluate(d=>d.scrollHeight>d.clientHeight)){
      for(const end of [0,1]){
        await page.locator('#diagram').evaluate((d,end)=>{d.scrollTop=d.scrollHeight*end},end)
        await checkBranches(page,defense,5)
        assert.ok(await page.locator('#diagram').evaluate((d,end)=>{
          const box=d.getBoundingClientRect()
          const target=d.querySelector(end?'#branches li:last-child .solution':'#problem').getBoundingClientRect()
          return end?target.bottom<=box.bottom+1:target.top>=box.top-1
        },end),'Both ends of the diagram are reachable')
      }
    }
    await openBranch(page,5)
    await page.click('#back')
    await page.waitForSelector('#atlas',{state:'hidden'})
    assert.ok(await page.isVisible('#diagram'))
    await page.click('#dismiss')
    assert.equal(await page.isVisible('#diagram'),false)
    await page.locator('#layers button[data-layer="6"]').click()
    await waitForDial(page,6)
    await page.locator('#layers button[data-layer="5"]').click()
    await waitForDial(page,5)
    assert.equal(await layer(),'galaxy')
    await chooseScenario(page,'defense')
    await page.keyboard.press('Escape')
    assert.equal(await page.isVisible('#diagram'),false)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  }
  // A fresh tab starts folded at either compact breakpoint.
  for(const [width,height] of [[390,844],[1024,480]]){
    await page.setViewportSize({width,height})
    await page.reload()
    await page.waitForSelector('#map[data-ready]')
    assert.equal(await page.isVisible('#diagram'),false)
    await chooseScenario(page,'pulse')
    await page.click('#dismiss')
  }
  // Test publication into an already open tab without writing user history.
  const {id,...answer}=examples[1]
  answer.question='How can the <studio> see a slowdown coming?'
  const published=await page.request.post(new URL('/api/answer',base).href,{data:answer})
  assert.ok(published.ok())
  await page.waitForFunction(q=>document.getElementById('problemText').textContent===q,answer.question)
  await checkBranches(page,answer,scales.indexOf(await layer()))
  await checkEditedTree(page,base)
  await checkScenarioFiles(page,base,scenarioDir)
  assert.deepEqual(errors,[])
  console.log('PASS · Seven layers, dial, views, light falloff, zoom and pan, localized branching diagrams, trace on hover, MCP edits and revision links, live scenario files, compact layouts')
}finally{
  await browser.close()
  server.closeAllConnections()
  server.close()
  await rm(scenarioDir,{recursive:true,force:true})
}
