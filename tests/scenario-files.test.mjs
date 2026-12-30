import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,renameSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createScenarioFiles,parseScenarioFile} from '../scenario-files.mjs'
import {branchNodes} from '../branches.js'
import examples from '../scenarios.js'

function draft(){
  const {title,question,idea,steps,details}=examples[0]
  const layers={}
  for(const [key,heading] of Object.entries(steps)){
    const [analogy,consequence,solution,ifUnchanged,afterSolution]=details[key]
    layers[key]={title:heading,analogy,consequence,solution,ifUnchanged,afterSolution}
  }
  return {title,question,idea,layers}
}

test('one file can combine five-card, three-card and custom branches',()=>{
  const data=draft()
  const parsed=parseScenarioFile(data)
  assert.equal(parsed.focus,'connection')
  assert.equal(parsed.loop,data.idea)
  assert.deepEqual(parsed.steps,examples[0].steps)
  assert.deepEqual(parsed.details,examples[0].details)
  delete data.layers.body.ifUnchanged
  assert.throws(()=>parseScenarioFile(data),/afterSolution/)
  delete data.layers.body.afterSolution
  data.layers.city={title:'New crossing',nodes:branchNodes(examples[0],'city')}
  const mixed=parseScenarioFile(data)
  assert.equal(mixed.details.body.length,3)
  assert.equal(mixed.details.city[0],data.layers.city.nodes[0].text)
  assert.deepEqual(branchNodes(mixed,'city'),data.layers.city.nodes)
  data.layers.city.nodes[0].parent='missing'
  assert.throws(()=>parseScenarioFile(data))
})

test('both file forms require a question and all seven layers, with no supplied ID',()=>{
  const {id,...full}=structuredClone(examples[0])
  assert.deepEqual(parseScenarioFile(full),full)
  assert.throws(()=>parseScenarioFile({...full,details:undefined}))
  for(const data of [full,draft()]){
    assert.throws(()=>parseScenarioFile({...data,id}))
    assert.throws(()=>parseScenarioFile({...data,question:undefined}))
    assert.throws(()=>parseScenarioFile({...data,requestId:'old'}))
    delete (data.layers||data.steps).planet
    assert.throws(()=>parseScenarioFile(data))
  }
})

test('scans cache unchanged JSON, notice edits and deletes, and isolate invalid files and links',t=>{
  const root=mkdtempSync(join(tmpdir(),'outloop-test-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const dir=join(root,'scenarios')
  const scan=createScenarioFiles(dir)
  const empty=scan()
  assert.deepEqual(empty.scenarios,[])
  assert.deepEqual(empty.errors,[])
  mkdirSync(dir)
  const incomplete=draft()
  delete incomplete.layers.city.solution
  writeFileSync(join(dir,'draft.json'),JSON.stringify(incomplete))
  assert.match(scan().errors[0],/draft.json.*layers.city.solution/)
  rmSync(join(dir,'draft.json'))
  const body=JSON.stringify(draft())
  writeFileSync(join(dir,'b.json'),body)
  writeFileSync(join(dir,'a.json'),body)
  const initial=scan()
  assert.deepEqual(initial.scenarios.map(s=>s.id),['file-a','file-b'])
  assert.equal(initial.revision,scan().revision)
  assert.equal(initial.scenarios[0],scan().scenarios[0])
  writeFileSync(join(dir,'bad.json'),'sensitive truncated data')
  writeFileSync(join(root,'other.json'),body)
  symlinkSync(join(root,'other.json'),join(dir,'link.json'))
  const broken=scan()
  assert.deepEqual(broken.scenarios,initial.scenarios)
  assert.notEqual(broken.revision,initial.revision)
  assert.match(broken.errors[0],/^bad\.json/)
  assert.doesNotMatch(broken.errors[0],/sensitive/)
  assert.match(broken.errors[1],/^link\.json/)
  const edited=JSON.stringify({...draft(),title:'Edited'})
  writeFileSync(join(dir,'.pending'),edited)
  renameSync(join(dir,'.pending'),join(dir,'a.json'))
  const changed=scan()
  assert.equal(changed.scenarios[0].title,'Edited')
  assert.equal(changed.scenarios[1],initial.scenarios[1])
  assert.notEqual(changed.revision,broken.revision)
  rmSync(join(dir,'a.json'))
  assert.deepEqual(scan().scenarios,[initial.scenarios[1]])
  rmSync(dir,{recursive:true})
  assert.deepEqual(scan(),empty)
  symlinkSync(root,dir)
  assert.deepEqual(scan().scenarios,[])
})
