import {fileURLToPath} from 'node:url'
import {createScenarioFiles} from './scenario-files.mjs'

const scan=createScenarioFiles(fileURLToPath(new URL('./scenarios/',import.meta.url)))
const {scenarios,errors}=scan()
const base='http://127.0.0.1:'+(process.env.LAYERS_PORT||4186)
for(const {id,title} of scenarios){
  const url=base+'/?scenario='+id
  console.log(title+'\n  '+url+'\n  '+url+'&branch=all')
}
for(const message of errors)console.error(message)
if(errors.length)process.exitCode=1
else if(!scenarios.length)console.log('No JSON files in scenarios/. See MCP.md.')
