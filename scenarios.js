// The browser and the local agent share the same seven branches per story.
const sourceStories=typeof module==='undefined'?englishWorlds:require('./locales/details-en.js')
const scaleKeys=['atoms','cells','body','city','planet','galaxy','universe']
const storyFocus={defense:'defense',crisis:'energy',bridge:'connection',blockage:'exchange',reserve:'reserve',pulse:'connection'}
const examples=Object.entries(sourceStories).map(([id,{title,question,idea,branches}])=>({
  id,title,question,idea,focus:storyFocus[id],
  steps:Object.fromEntries(scaleKeys.map((key,i)=>[key,branches[i][0]])),
  details:Object.fromEntries(scaleKeys.map((key,i)=>[key,branches[i].slice(1)])),
  loop:idea // Legacy clients require a closing thought.
}))
if(typeof module!=='undefined')module.exports=examples
