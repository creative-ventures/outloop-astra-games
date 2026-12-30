import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {CreateMessageRequestSchema} from '@modelcontextprotocol/sdk/types.js'
import {createApp} from '../server.mjs'
import {branchNodes} from '../branches.js'
import {drawSchema,answerSchema} from '../agent.mjs'
import examples from '../scenarios.js'

const pause=ms=>new Promise(r=>setTimeout(r,ms))
async function fixture(t){
  const server=createApp().listen(0,'127.0.0.1')
  await once(server,'listening')
  const port=server.address().port
  const base='http://127.0.0.1:'+port
  const state=()=>fetch(base+'/api/state').then(r=>r.json())
  const send=(question)=>fetch(base+'/api/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question})}).then(r=>r.json())
  const client=new Client({name:'layers-tests',version:'1'},{capabilities:{sampling:{}}})
  t.after(async()=>{await client.close();server.closeAllConnections();server.close()})
  return {port,base,state,send,client}
}
test('all examples provide seven analogies, each with a consequence, a solution and two outcomes',()=>{
  assert.equal(new Set(examples.map(s=>s.id)).size,examples.length)
  for(const {id,...answer} of examples){
    assert.ok(answerSchema.safeParse(answer).success,id)
    assert.ok(answer.question?.length,id)
    const topics=Object.values(answer.steps)
    assert.equal(new Set(topics).size,7,id)
    assert.ok(topics.every(topic=>topic.length<=52),id)
    for(const scale of Object.keys(answer.steps)){
      const nodes=branchNodes({id,...answer},scale)
      assert.ok(drawSchema.safeParse({nodes,layer:scale,title:answer.steps[scale],scenarioId:id}).success,id+' · '+scale)
      const details=answer.details[scale]
      assert.equal(details.length,5,id+' · '+scale)
      assert.equal(new Set(details).size,5,id+' · '+scale)
    }
  }
})
test('every translated scenario has the same seven complete forks as the English original',()=>{
  const insights={}
  for(const lang of ['ru','ar','zh-Hans']){
    const file=new URL('../locales/details-'+lang+'.js',import.meta.url)
    runInNewContext(readFileSync(file,'utf8'),{insights})
    const stories=insights[lang].examples
    assert.deepEqual(Object.keys(stories),examples.map(s=>s.id))
    for(const [id,story] of Object.entries(stories)){
      const label=lang+' · '+id
      assert.ok(story.question&&story.title&&story.idea,label)
      assert.equal(story.branches.length,7,label)
      for(const [index,row] of story.branches.entries()){
        assert.equal(row.length,6,label)
        assert.ok(row.every(text=>typeof text==='string'&&text.trim()),label)
        assert.equal(new Set(row).size,6,label)
        const scenario=examples.find(s=>s.id===id)
        const layer=Object.keys(scenario.steps)[index]
        const nodes=branchNodes(scenario,layer,lang,row)
        const source=branchNodes(scenario,layer)
        const shape=nodes=>nodes.map(({id,parent,kind})=>[id,parent,kind])
        assert.deepEqual(shape(nodes),shape(source))
        assert.ok(nodes.every((n,i)=>n.text!==source[i].text),label+' · '+layer)
        assert.ok(drawSchema.safeParse({nodes,language:lang,layer,title:row[0],scenarioId:id}).success,label+' · '+layer)
      }
    }
  }
  const war=insights.ru.examples.defense.branches[4]
  assert.equal(war[0],'Война')
  assert.match(war[1],/одного вида/)
  assert.match(war[3],/прекращении огня/)
})
test('MCP onboarding keeps brainstorming in chat and separates the demo prompt',async t=>{
  const {client,base,state}=await fixture(t)
  await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp')))
  const before=await state()
  assert.match(client.getInstructions(),/brainstorm in chat without publishing/i)
  assert.match(client.getInstructions(),/analogy is a hypothesis, not proof/i)
  const [guide]=(await client.readResource({uri:'layers://guide'})).contents
  assert.equal(guide.mimeType,'text/markdown')
  assert.equal(guide.text,readFileSync(new URL('../MCP.md',import.meta.url),'utf8'))
  const prompts=(await client.listPrompts()).prompts.map(p=>p.name)
  assert.ok(prompts.includes('brainstorm')&&prompts.includes('simulate_layers'))
  const question='Как вернуться к разговору?'
  const prompt=async name=>(await client.getPrompt({name,arguments:{question}})).messages[0].content.text
  const chat=await prompt('brainstorm')
  assert.ok(chat.includes(question))
  for(const layer of Object.keys(examples[0].steps))assert.ok(chat.includes(layer))
  assert.match(chat,/do not publish/i)
  assert.doesNotMatch(chat,/publish_scenario|draw_branch/)
  assert.match(await prompt('simulate_layers'),/Call publish_scenario/)
  assert.deepEqual(await state(),before)
})
test('browser → HTTP MCP agent → browser, including incomplete and duplicate replies',async t=>{
  const {client,base,send,state}=await fixture(t)
  await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp')))
  const call=(name,args={})=>client.callTool({name,arguments:args})
  const read=async(name,args)=>JSON.parse((await call(name,args)).content[0].text)
  assert.equal((await read('list_scenarios')).length,examples.length)
  assert.deepEqual(await read('get_scenario',{id:'defense'}),examples[0])
  assert.equal(JSON.parse((await client.readResource({uri:'layers://examples'})).contents[0].text).length,examples.length)
  const {question,id:requestId}=await send('Как восстановить доверие?')
  assert.equal((await read('list_requests'))[0].id,requestId)
  assert.match((await client.getPrompt({name:'simulate_layers',arguments:{question,requestId}})).messages[0].content.text,/верни|publish_scenario/)
  const {id,question:_,...answer}=examples[2]
  assert.equal((await call('publish_scenario',{requestId,...answer,steps:{body:'one'}})).isError,true)
  const result=await read('publish_scenario',{requestId,...answer})
  assert.equal(result.url,base+'/?scenario='+result.id)
  assert.equal(result.diagramUrl,result.url+'&branch=all')
  assert.equal(result.question,question)
  assert.equal((await state()).requests.length,0)
  assert.equal((await state()).scenarios[0].steps.planet,answer.steps.planet)
  assert.deepEqual((await state()).scenarios[0].details,answer.details)
  assert.equal((await call('publish_scenario',{requestId,...answer})).isError,true)
  assert.equal((await fetch(base+'/.layers/history.json')).status,404)
  assert.equal((await fetch(base+'/api/state',{headers:{origin:'https://example.com'}})).status,403)
})
test('stdio with a sampling-capable host can return a complete answer to the local UI',async t=>{
  const {client,port,state,send}=await fixture(t)
  let calls=0
  client.setRequestHandler(CreateMessageRequestSchema,async req=>{
    assert.match(req.params.messages[0].content.text,/перекрыт мост/)
    calls++
    return {role:'assistant',content:{type:'text',text:JSON.stringify(examples[3])},model:'test-fixture'}
  })
  const file=fileURLToPath(new URL('../mcp.mjs',import.meta.url))
  const transport=new StdioClientTransport({command:process.execPath,args:[file,'--sample'],env:{LAYERS_PORT:String(port)}})
  await client.connect(transport)
  const req=await send('В городе перекрыт мост')
  for(let n=0;n<40 && !(await state()).scenarios.length;n++)await pause(150)
  assert.equal(calls,1)
  assert.equal((await state()).scenarios[0]?.requestId,req.id)
})

const sampleTree=[
  {id:'loss',parent:'root',label:'Loss',text:'Both hospitals lose water.',kind:'effect'},
  {id:'repair',parent:'root',label:'Repairs',text:'Joint crews fix the water main.',kind:'solution'},
  {id:'pause',parent:'repair',label:'Access',text:'Both sides keep the crossing open.',kind:'cause'},
  {id:'root',label:'War',text:'Two nations damage their shared water supply.',kind:'analogy'},
  {id:'result',parent:'repair',label:'Recovery',text:'Water returns to both hospitals.',kind:'outcome'},
  {id:'backup',parent:'root',label:'A second option',text:'Water tanks cover the interruption.'}
]
function tools(client){
  const call=(name,args)=>client.callTool({name,arguments:args})
  return {
    call,
    async read(name,args){
      const response=await call(name,args)
      assert.ok(!response.isError,response.content[0].text)
      return JSON.parse(response.content[0].text)
    }
  }
}

test('HTTP branch edits preserve their source, sibling order, untouched layers and earlier versions',async t=>{
  const {client,base,state,send}=await fixture(t)
  await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp')))
  const {read}=tools(client)
  const pending=await send('A question still awaiting an answer')
  const original=await read('get_branch',{scenarioId:'defense',layer:'planet'})
  assert.equal(original.title,'War')
  for(const [language,term] of [['ru','Война'],['ar','الحرب'],['zh-Hans','战争']]){
    const localized=await read('get_branch',{scenarioId:'defense',layer:'planet',language})
    assert.equal(localized.title,term)
    assert.equal(localized.language,language)
    assert.deepEqual(localized.nodes.map(n=>n.id),original.nodes.map(n=>n.id))
    assert.ok(localized.nodes.every((n,i)=>n.text!==original.nodes[i].text))
  }
  assert.ok(original.nodes.some(n=>n.kind==='solution'))
  const first=await read('draw_branch',{...original,title:'Water in wartime',nodes:sampleTree})
  assert.equal(first.url,base+'/?scenario='+first.id+'&branch=planet#5')
  assert.deepEqual(await read('get_branch',{scenarioId:'defense',layer:'planet'}),original)
  const version=await read('get_scenario',{id:first.id})
  assert.equal(version.sourceId,'defense')
  assert.deepEqual(version.graphs.planet.nodes,sampleTree)
  assert.equal(version.steps.planet,'Water in wartime')
  assert.deepEqual(version.details.planet,[sampleTree[3].text,sampleTree[0].text,sampleTree[1].text])
  const baseCity=await read('get_branch',{scenarioId:'defense',layer:'city'})
  const editedCity=await read('get_branch',{scenarioId:first.id,layer:'city'})
  assert.deepEqual(editedCity.nodes,baseCity.nodes)
  const second=await read('draw_branch',{...editedCity,title:'Open routes'})
  assert.notEqual(first.id,second.id)
  const latest=await read('get_scenario',{id:second.id})
  assert.equal(latest.sourceId,'defense')
  assert.equal(latest.steps.city,'Open routes')
  assert.deepEqual(latest.graphs.planet,version.graphs.planet)
  assert.deepEqual(latest.details.planet,version.details.planet)
  assert.deepEqual((await state()).scenarios,[latest,version])
  assert.equal((await fetch(base+'/api/state?since='+second.id)).status,204)
  assert.equal((await fetch(base+'/api/state?since='+first.id)).status,200)
  assert.deepEqual((await state()).requests,[pending])
  for(const name of ['branches.js','narrative.js'])assert.equal((await fetch(base+'/'+name)).status,200)
})

test('bad trees give precise MCP errors and cannot create partial versions',async t=>{
  const {client,base,state}=await fixture(t)
  await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp')))
  const {call}=tools(client)
  const node=sampleTree[3]
  const more={id:'a',label:'More',text:'Something else.'}
  const args={scenarioId:'defense',layer:'planet',title:'Water in wartime',nodes:[node]}
  for(const [nodes,reason] of [
    [[],/at least 1|too small/i],
    [[node,node],/duplicate node/i],
    [[node,more],/exactly one root/i],
    [[node,{...more,parent:'x'}],/missing parent/i],
    [[node,{...more,parent:'b'},{...more,id:'b',parent:'a'}],/cycle/i],
    [[{...node,parent:'root'}],/cycle/i],
    [[{...node,label:' '}],/label/],
    [[{...node,kind:'not-a-kind'}],/kind/],
    [[{...node,text:'x'.repeat(401)}],/400/],
    [Array.from({length:41},(_,i)=>({...node,id:String(i)})),/40/]
  ]){
    const failure=await call('draw_branch',{...args,nodes})
    assert.equal(failure.isError,true)
    assert.match(failure.content[0].text,reason)
  }
  for(const name of ['draw_branch','get_branch']){
    const failure=await call(name,{...args,scenarioId:'unavailable'})
    assert.equal(failure.isError,true)
    assert.match(failure.content[0].text,/unknown scenario/i)
  }
  const {id,...answer}=examples[0]
  assert.equal((await call('publish_scenario',{...answer,graphs:{planet:{nodes:[node,node]}}})).isError,true)
  const invalid=await fetch(base+'/api/branch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...args,nodes:[node,more]})})
  assert.equal(invalid.status,400)
  const denied=await fetch(base+'/api/branch',{method:'POST',headers:{'content-type':'application/json',origin:'https://example.com'},body:JSON.stringify(args)})
  assert.equal(denied.status,403)
  assert.deepEqual((await state()).scenarios,[])
})

test('publish_scenario accepts all seven localized 40-node graphs and regenerates previews',async t=>{
  const {client,base}=await fixture(t)
  await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp')))
  const {read}=tools(client)
  const {id,details,...answer}=examples[2]
  const graphs=Object.fromEntries(Object.keys(answer.steps).map(layer=>[layer,{nodes:Array.from({length:40},(_,i)=>({
    id:String(i),...(i?{parent:String(i-1)}:{}),label:layer,text:'图'.repeat(400)
  }))}]))
  const published=await read('publish_scenario',{...answer,graphs})
  assert.deepEqual(published.graphs,graphs)
  assert.equal(published.details.planet[0],graphs.planet.nodes[0].text)
  assert.deepEqual((await read('get_branch',{scenarioId:published.id,layer:'city'})).nodes,graphs.city.nodes)
})

test('MCP language affects links and generated labels while preserving authored content',async t=>{
  const {client,base,state}=await fixture(t)
  await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp')))
  const {call,read}=tools(client)
  const {id,...answer}=examples[1]
  assert.equal(answerSchema.safeParse({...answer,language:'ru'}).success,false)
  assert.equal((await call('publish_scenario',{...answer,language:'fr'})).isError,true)
  const {url,diagramUrl,...saved}=await read('publish_scenario',{...answer,language:'ru',graphs:{city:{nodes:sampleTree}}})
  assert.equal(url,base+'/?scenario='+saved.id+'&lang=ru')
  assert.equal(diagramUrl,base+'/?scenario='+saved.id+'&branch=all&lang=ru')
  assert.deepEqual((await state()).scenarios,[saved])
  assert.ok(!('language' in saved))
  const args={scenarioId:saved.id,layer:'planet'}
  const source=await read('get_branch',args)
  for(const [language,label] of [['ru','Аналогия'],['ar','التشبيه'],['zh-Hans','类比']]){
    const branch=await read('get_branch',{...args,language})
    assert.equal(branch.title,answer.steps.planet)
    assert.equal(branch.nodes[0].label,label)
    assert.deepEqual(branch.nodes.map(n=>n.text),source.nodes.map(n=>n.text))
    assert.deepEqual((await read('get_branch',{...args,layer:'city',language})).nodes,sampleTree)
  }
  const edited=await read('draw_branch',{...source,language:'ru'})
  assert.equal(edited.url,base+'/?scenario='+edited.id+'&branch=planet&lang=ru#5')
})
test('stdio agents can open and draw a branch on a previously published custom scenario',async t=>{
  const {client,port,base,state}=await fixture(t)
  const file=fileURLToPath(new URL('../mcp.mjs',import.meta.url))
  await client.connect(new StdioClientTransport({command:process.execPath,args:[file],env:{LAYERS_PORT:String(port)}}))
  const {read}=tools(client)
  const {id,...answer}=examples[0]
  const {url,diagramUrl,...published}=await read('publish_scenario',{...answer,graphs:{planet:{nodes:sampleTree}}})
  assert.equal(url,base+'/?scenario='+published.id)
  assert.equal(diagramUrl,url+'&branch=all')
  const branch=await read('get_branch',{scenarioId:published.id,layer:'planet'})
  assert.deepEqual(branch.nodes,sampleTree)
  const one=[{id:'one',label:'One',text:'The new root.'}]
  const changed=await read('draw_branch',{scenarioId:published.id,layer:'cells',title:'A new idea',nodes:one})
  assert.equal(changed.url,base+'/?scenario='+changed.id+'&branch=cells#2')
  const [copy,prior]=(await state()).scenarios
  assert.deepEqual(prior,published)
  assert.equal(copy.sourceId,undefined)
  assert.deepEqual(copy.graphs.planet,published.graphs.planet)
  assert.deepEqual(copy.graphs.cells.nodes,one)
  assert.deepEqual(copy.details.cells,[one[0].text])
  assert.equal(copy.title,prior.title)
})
