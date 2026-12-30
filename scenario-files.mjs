import {createHash} from 'node:crypto'
import {closeSync,constants,lstatSync,openSync,readdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {z} from 'zod'
import {answerSchema,drawSchema,withGraphPreviews} from './agent.mjs'

const full=answerSchema.omit({requestId:true}).required({question:true})
const keys=Object.keys(full.shape.steps.shape)
const line=z.string().trim().min(1).max(400)
const short=z.object({
  title:drawSchema.shape.title,analogy:line,consequence:line,solution:line,
  ifUnchanged:line.optional(),afterSolution:line.optional()
}).strict().refine(b=>Boolean(b.ifUnchanged)===Boolean(b.afterSolution),
  'Provide both ifUnchanged and afterSolution or omit both.')
const branch=z.union([short,drawSchema.pick({title:true,nodes:true})])
const compact=full.pick({title:true,question:true,idea:true}).extend({
  focus:full.shape.focus.default('connection'),loop:full.shape.loop.optional(),
  layers:z.object(Object.fromEntries(keys.map(k=>[k,branch]))).strict()
})

// Each layer can independently use the short form or a custom tree.
export function parseScenarioFile(data){
  if(!Object.hasOwn(data??{},'layers')){
    const scenario=full.parse(data)
    if(!scenario.details){
      for(const k of keys)if(!scenario.graphs?.[k])throw new Error('Missing details or graph for '+k)
    }
    return withGraphPreviews(scenario)
  }
  const {layers,...scenario}=compact.parse(data)
  scenario.loop??=scenario.idea
  scenario.steps={}
  scenario.details={}
  for(const [key,b] of Object.entries(layers)){
    scenario.steps[key]=b.title
    if(b.nodes){
      scenario.graphs??={}
      scenario.graphs[key]={nodes:b.nodes}
    }else{
      const texts=[b.analogy,b.consequence,b.solution]
      if(b.ifUnchanged)texts.push(b.ifUnchanged,b.afterSolution)
      scenario.details[key]=texts
    }
  }
  return withGraphPreviews(scenario)
}

function reason(error,data){
  // Node's JSON parser includes fragments of the source in syntax errors.
  if(error instanceof SyntaxError)return 'Invalid JSON'
  if(error instanceof z.ZodError){
    let issue=error.issues[0]
    if(issue.code==='invalid_union'&&issue.path[0]==='layers'){
      const layer=data.layers[issue.path[1]]
      issue=issue.unionErrors[layer?.nodes!==undefined?1:0].issues[0]
    }
    return [issue.path.join('.'),issue.message.slice(0,180)].filter(Boolean).join(' — ')
  }
  return error.code||error.message
}

const digest=value=>createHash('sha256').update(value).digest('hex')
function loadFile(path,name){
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW)
  let text
  try{text=readFileSync(fd,'utf8')}finally{closeSync(fd)}
  const revision=digest(text)
  let data
  try{
    data=JSON.parse(text)
    const scenario=parseScenarioFile(data)
    return {revision,scenario:{id:'file-'+name.slice(0,-5),...scenario}}
  }catch(error){return {revision,error:reason(error,data)}}
}

// /api/state polls regularly. Cache both parsed files and validation errors
// until a file changes, including when an editor replaces it atomically.
export function createScenarioFiles(directory){
  let cache=new Map()
  return function scan(){
    const next=new Map(),scenarios=[],errors=[]
    try{
      const dir=lstatSync(directory,{throwIfNoEntry:false})
      if(dir&&!dir.isDirectory())throw new Error('Expected a directory, not a link or file')
      for(const name of dir?readdirSync(directory).sort():[]){
        if(!name.endsWith('.json')||name.startsWith('.'))continue
        try{
          if(!/^[a-zA-Z0-9_-]{1,60}\.json$/.test(name))throw new Error('Use 1–60 letters A–Z, digits, _ or - before .json')
          const path=join(directory,name)
          const stat=lstatSync(path,{bigint:true})
          if(!stat.isFile())throw new Error('Expected a regular file')
          if(stat.size>2*1024*1024)throw new Error('Exceeds 2 MiB')
          const stamp=[stat.ino,stat.ctimeNs,stat.mtimeNs,stat.size].join('/')
          let entry=cache.get(name)
          if(entry?.stamp!==stamp)entry={stamp,...loadFile(path,name)}
          next.set(name,entry)
          if(entry.error)errors.push(name+' — '+entry.error)
          else scenarios.push(entry.scenario)
        }catch(error){errors.push(name+' — '+reason(error))}
      }
    }catch(error){errors.push('scenarios — '+reason(error))}
    cache=next
    const files=Array.from(cache,([name,entry])=>[name,entry.revision])
    return {scenarios,revision:digest(JSON.stringify([files,errors])),errors}
  }
}
