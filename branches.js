// Scenario data describes relationships between ideas, independent of geometry.
// Agent-defined nodes take precedence over the built-in relationships.
const additionalNodes=typeof module==='undefined'?narratives:require('./narrative.js')
function branchNodes(scenario,layer,language='en',row=null,labels=null){
  const supplied=scenario.graphs?.[layer]?.nodes
  if(supplied)return supplied
  const lines=row?row.slice(1):scenario.details?.[layer]||[scenario.steps[layer]]
  const {analogy,consequence,resolution,failure,recovery}=labels||{
    analogy:'Analogy',consequence:'Consequence',resolution:'Solution',
    failure:'If it continues',recovery:'What changes'
  }
  const id=scenario.sourceId||scenario.id
  // In some worlds the intervention responds to a specific consequence.
  // Elsewhere a choice comes at the outset, or two effects coexist.
  const afterImpact={
    defense:['atoms','city'],crisis:['cells','planet','universe'],
    bridge:['body','universe'],blockage:['atoms','galaxy','universe'],
    reserve:['cells','galaxy'],pulse:['atoms','body','planet','galaxy']
  }
  const parallelEffects={
    crisis:['atoms','galaxy'],bridge:['cells','galaxy'],blockage:['body'],
    reserve:['atoms','planet','universe'],pulse:['cells']
  }
  const independent=parallelEffects[id]?.includes(layer)
  const nodes=[{id:'analogy',label:analogy,text:lines[0],kind:'analogy'}]
  if(lines[1])nodes.push({id:'impact',parent:'analogy',label:consequence,text:lines[1],kind:'effect'})
  if(lines[3])nodes.push({id:'harm',parent:independent?'analogy':'impact',label:failure,text:lines[3],kind:'effect'})
  if(lines[2])nodes.push({id:'solution',parent:afterImpact[id]?.includes(layer)?'impact':'analogy',label:resolution,text:lines[2],kind:'solution'})
  if(lines[4])nodes.push({id:'recovery',parent:'solution',label:recovery,text:lines[4],kind:'outcome'})
  for(const item of additionalNodes[id]?.[layer]||[]){
    const [label,text]=item[language]||item.en
    nodes.push({id:item.id,parent:item.parent,kind:item.kind,label,text})
  }
  return nodes
}
if(typeof module!=='undefined')module.exports={branchNodes}
