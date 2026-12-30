import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js'
import {createAgent,instructions,answerSchema} from './agent.mjs'

const base='http://127.0.0.1:'+Number(process.env.LAYERS_PORT||4186)
async function api(path,body) {
  const response=await fetch(base+'/api/'+path,body?{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)
  }:{})
  if(!response.ok)throw new Error((await response.json()).error||'The server rejected the request')
  return response.json()
}
const backend={
  async read(){
    try{return await api('state')}
    catch{return {requests:[],scenarios:[]}}
  },
  publish:answer=>api('answer',answer),
  draw:branch=>api('branch',branch)
}
const mcp=createAgent(backend,base)
// Optional opt-in bridge for hosts that implement MCP sampling. The host
// controls the model, approval and credentials. Only request text is sent.
if(process.argv.includes('--sample')){
  const handled=new Set()
  let busy=false,timer
  mcp.server.oninitialized=()=>{
    if(!mcp.server.getClientCapabilities()?.sampling)return
    timer=setInterval(async()=>{
      if(busy)return
      busy=true
      try{
        const pending=(await backend.read()).requests.find(x=>!handled.has(x.id))
        if(!pending)return
        handled.add(pending.id)
        const answer=await mcp.server.createMessage({
          messages:[{role:'user',content:{type:'text',text:instructions(pending.question)+'\nReturn only JSON.'}}],
          maxTokens:3200
        })
        if(answer.content.type!=='text')throw new Error('A text response is required')
        const raw=JSON.parse(answer.content.text.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\x60{3}$/,''))
        const {id,question,requestId,...fields}=raw
        await backend.publish(answerSchema.parse({...fields,requestId:pending.id}))
      }catch{console.error('Could not prepare an answer. The question is still available in list_requests.')}
      finally{busy=false}
    },1600)
    timer.unref()
  }
}
await mcp.connect(new StdioServerTransport())
