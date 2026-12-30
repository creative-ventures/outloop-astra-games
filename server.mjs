import express from 'express'
import {localhostHostValidation} from '@modelcontextprotocol/sdk/server/middleware/hostHeaderValidation.js'
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {viewerFiles} from './viewer-files.mjs'
import {createScenarioFiles} from './scenario-files.mjs'
import {createAgent,requestSchema,answerSchema,reviseBranch,withGraphPreviews} from './agent.mjs'

const root=dirname(fileURLToPath(import.meta.url))
export function createApp({store=null,scenarioDir=null}={}){
  const scan=scenarioDir?createScenarioFiles(scenarioDir):null
  const app=express()
  app.use(localhostHostValidation())
  let state=store&&existsSync(store)?JSON.parse(readFileSync(store,'utf8')):{requests:[],scenarios:[]}
  const save=next=>{
    if(store){
      mkdirSync(dirname(store),{recursive:true,mode:0o700})
      writeFileSync(store+'.tmp',JSON.stringify(next),{mode:0o600})
      renameSync(store+'.tmp',store)
    }
    state=next
  }
  const backend={
    // Files are live inputs. Keep them out of the saved publication history.
    read(){
      const files=scan?.()
      const latest=state.scenarios[0]?.id??''
      return {...state,scenarios:files?[...state.scenarios,...files.scenarios]:state.scenarios,
        revision:files?latest+':'+files.revision:latest,fileErrors:files?.errors??[]}
    },
    publish(input){
      const {requestId,question,...answer}=answerSchema.parse(input)
      const pending=state.requests.find(x=>x.id===requestId)
      if(requestId&&!pending)throw new Error('This question was already answered or canceled.')
      if(!pending&&!question)throw new Error('Provide a requestId or a question.')
      const scenario=withGraphPreviews({id:randomUUID(),requestId,question:pending?.question??question,...answer})
      save({requests:state.requests.filter(x=>x.id!==requestId),scenarios:[scenario,...state.scenarios]})
      return scenario
    },
    draw(input){
      const version=reviseBranch(backend.read().scenarios,input)
      const id=randomUUID()
      save({...state,scenarios:[{id,...version},...state.scenarios]})
      return {id}
    }
  }
  app.use((req,res,next)=>{
    const origin=req.get('origin')
    if(origin && origin!=='http://'+req.get('host'))return res.sendStatus(403)
    res.set('Cache-Control','no-store')
    res.set('X-Content-Type-Options','nosniff')
    res.set('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'")
    if(req.method==='POST'&&!req.is('application/json'))return res.sendStatus(415)
    next()
  })
  // Seven trees of 40 localized cards can exceed the SDK's 100 kB default.
  // Validate the host and origin before reading any request body.
  app.use(express.json({inflate:false,limit:'2mb'}))
  for(const name of viewerFiles){
    app.get(name==='index.html'?['/','/index.html']:'/'+name,(_req,res)=>res.sendFile(join(root,name)))
  }
  app.get('/api/state',(req,res)=>{
    // The viewer already has this revision. Skip serializing the entire
    // collection of diagrams on every poll. MCP callers still get full state.
    const view=backend.read()
    if(req.query.since===view.revision)return res.sendStatus(204)
    res.json(view)
  })
  app.post('/api/ask',(req,res)=>{
    const parsed=requestSchema.safeParse(req.body)
    if(!parsed.success)return res.status(400).json({error:'Enter a question of up to 1,600 characters.'})
    const request={id:randomUUID(),question:parsed.data.question}
    save({...state,requests:[request,...state.requests]})
    res.status(201).json(request)
  })
  app.post('/api/cancel',(req,res)=>{
    const id=req.body?.id
    if(!state.requests.some(x=>x.id===id))return res.sendStatus(404)
    save({...state,requests:state.requests.filter(x=>x.id!==id)})
    res.sendStatus(204)
  })
  app.post('/api/answer',(req,res)=>{
    try {res.json(backend.publish(req.body))}
    catch(error){res.status(400).json({error:error.message})}
  })
  app.post('/api/branch',(req,res)=>{
    try {res.json(backend.draw(req.body))}
    catch(error){res.status(400).json({error:error.message})}
  })
  app.post('/mcp',async(req,res)=>{
    const mcp=createAgent(backend,'http://127.0.0.1:'+req.socket.localPort)
    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
    res.on('close',()=>mcp.close().catch(()=>{}))
    await mcp.connect(transport)
    await transport.handleRequest(req,res,req.body)
  })
  app.all('/mcp',(_req,res)=>res.set('Allow','POST').sendStatus(405))
  return app
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const port=Number(process.env.LAYERS_PORT||4186)
  createApp({store:join(root,'.layers','history.json'),scenarioDir:join(root,'scenarios')}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/?view=shared#home'))
}
