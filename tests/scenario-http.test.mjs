import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createApp} from '../server.mjs'
import examples from '../scenarios.js'

test('polls detect edited files behind an unchanged publication, and branch edits only save the new version',async t=>{
  const root=mkdtempSync(join(tmpdir(),'outloop-http-'))
  const store=join(root,'history.json'),scenarioDir=join(root,'scenarios')
  const source=join(scenarioDir,'queue.json')
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  mkdirSync(scenarioDir)
  const layers=Object.fromEntries(Object.keys(examples[0].steps).map(key=>[key,{
    title:key,analogy:'Queue',consequence:'Delay',solution:'Share tasks'
  }]))
  const draft={title:'Queue',question:'Why is it slow?',idea:'Tasks pile up.',layers}
  writeFileSync(source,JSON.stringify(draft))
  writeFileSync(join(scenarioDir,'other.json'),JSON.stringify({...draft,title:'Other'}))
  const server=createApp({store,scenarioDir}).listen(0,'127.0.0.1')
  t.after(()=>{server.closeAllConnections();server.close()})
  await once(server,'listening')
  const api='http://127.0.0.1:'+server.address().port+'/api/'
  const poll=revision=>fetch(api+'state?since='+encodeURIComponent(revision))
  async function post(path,data){
    const response=await fetch(api+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)})
    assert.equal(response.status,200)
    return response.json()
  }
  const {id,...answer}=examples[0]
  const published=await post('answer',answer)
  const before=await fetch(api+'state').then(r=>r.json())
  assert.equal(before.scenarios[0].id,published.id)
  assert.equal(before.scenarios.find(s=>s.id==='file-queue').title,'Queue')
  assert.ok(before.revision)
  assert.equal((await poll(before.revision)).status,204)

  const edited=JSON.stringify({...draft,title:'A longer queue'})
  writeFileSync(source,edited)
  const response=await poll(before.revision)
  assert.equal(response.status,200)
  const after=await response.json()
  assert.notEqual(after.revision,before.revision)
  assert.equal(after.scenarios[0].id,published.id)
  assert.equal(after.scenarios.find(s=>s.id==='file-queue').title,'A longer queue')
  assert.equal((await poll(after.revision)).status,204)

  const nodes=[{id:'root',label:'Queue',text:'Split the queue.',kind:'analogy'}]
  const version=await post('branch',{scenarioId:'file-queue',layer:'city',title:'New lane',nodes})
  assert.ok(version.id&&version.id!=='file-queue'&&version.id!==published.id)
  assert.equal(readFileSync(source,'utf8'),edited)
  const history=JSON.parse(readFileSync(store,'utf8'))
  assert.deepEqual(history.scenarios.map(s=>s.id),[version.id,published.id])
  assert.equal(history.scenarios[0].title,'A longer queue')
  assert.deepEqual(history.scenarios[0].graphs.city.nodes,nodes)
  const saved=await poll(after.revision).then(r=>r.json())
  assert.equal(saved.scenarios.find(s=>s.id==='file-queue').steps.city,'city')
  rmSync(source)
  const final=await poll(saved.revision).then(r=>r.json())
  assert.equal(final.scenarios.some(s=>s.id==='file-queue'),false)
  assert.equal(final.scenarios.find(s=>s.id===version.id).steps.city,'New lane')
  assert.ok(final.scenarios.some(s=>s.id==='file-other'))
  writeFileSync(source,'{"incomplete"')
  const invalid=await poll(final.revision).then(r=>r.json())
  assert.match(invalid.fileErrors[0],/^queue\.json/)
  assert.deepEqual(invalid.scenarios,final.scenarios)
})
