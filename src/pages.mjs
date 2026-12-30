import {copyFileSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {viewerFiles} from '../viewer-files.mjs'
import {createScenarioFiles} from '../scenario-files.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const out=join(root,'_site')
const scan=createScenarioFiles(join(root,'scenarios'))
const {scenarios,errors}=scan()
if(errors.length)throw Error(errors.join('\n'))

rmSync(out,{force:true,recursive:true})
for(const name of viewerFiles){
  const to=join(out,name)
  mkdirSync(dirname(to),{recursive:true})
  if(name!=='index.html'){
    copyFileSync(join(root,name),to)
    continue
  }
  // Serialize as inert data. Treat even a literal closing script tag as text.
  const data=JSON.stringify(scenarios).replaceAll('<','\\u003c')
  const html=readFileSync(join(root,name),'utf8')
  writeFileSync(to,html.replace('</head>',()=>'<script type="application/json" id="bundledScenarios">'+data+'</script>\n</head>'))
}
console.log('Static viewer ready in _site/ with '+scenarios.length+' JSON scenario(s).')
