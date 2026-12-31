// The same seven keys drive the selection dial, the SVG graph and MCP.
const locales={},insights={}
locales.en={
  title:'Outloop · One world, seven scales',language:'Language',
  viewport:'World map. Scroll or pinch to zoom. Drag to move. Shift-drag to rotate.',
  loading:'Loading anatomy…',loadError:'Could not load the 3D scene. Enable WebGL 2 and reload.',
  layers:['Atoms','Cells','Body','City','Planet','Galaxy','Universe'],
  framing:'Camera framing',whole:'Full body',wholeTip:'Show the whole figure',detail:'Close-up',detailTip:'Study the upper body',
  angles:'Viewing angle',left:'Left oblique',leftTip:'View from the front left',front:'Front',frontTip:'Front view · City from above',right:'Right oblique',rightTip:'View from the front right',
  scales:'Scales',zoomIn:'Zoom in',zoom:'Map zoom',zoomOut:'Zoom out',orbit:'Rotate with drag',orbitTip:'Drag to rotate · Shift + drag',reset:'Reset view',
  diagram:'Scenario diagram',diagramLabel:'One question, seven analogies',solutions:'Analogies by layer',
  problem:'Question',analogy:'Analogy',consequence:'Consequence',resolution:'Solution',
  failure:'If it continues',recovery:'What changes',back:'Back',all:'Full diagram',
  person:'Person',people:'Humanity',fit:'Fit',open:'Open branch',
  choose:'Choose a scenario',scenarios:'Scenarios',hide:'Collapse diagram',how:'How it works',forAgent:'For your agent',close:'Close',
  guide:[
    'Choose an example in the lower-right menu. For your own question, select “For your agent” and paste the message into your chat. Discuss the idea or ask the agent for an interactive diagram.',
    ['What is an autoimmune response?',' At the scale of humanity, imagine a war. People turn on each other and destroy the water supply both sides depend on.'],
    ['A ceasefire',' lets crews repair the pipes. Homes and hospitals on both sides get water again.'],
    'Turn the dial to change layers. Open a branch to compare what happens if the problem persists with what changes after a solution.',
    'Choose “Back” to return or “Full diagram” to compare all seven worlds.'
  ],
  messageTitle:"Message for your agent",
  copyTask:"Copy",
  copied:"Copied",
  selectedText:"Text selected",
  agentTask:"Help me explore my question with Outloop. If I haven’t given you a topic, ask for one. Start in chat without installing anything.\n\nFor an interactive demo, download or clone Outloop from GitHub if you don’t have a local copy.\n{repo}\n\nLook for one pattern across atoms, cells, a person, a city, humanity, a galaxy and the universe. Compare two analogies in chat. What keeps the problem going? What happens if nothing changes? What action changes the outcome? Explain where each analogy breaks down and help me choose one.\n\nWhen I ask for a demo, read MCP.md. Use Node.js 24, run npm ci once, then npm start. Copy scenarios/team-queue.json to scenarios/<slug>.json. Follow the JSON schema to update the interface without code. Use title for the menu, question and idea for the opening card, and layers for the seven branches. Use nodes for custom cards and connections.\n\nRun npm run check:scenarios. Verify the demo and full diagram and share both local links. For later edits, use the JSON file or save a new version via MCP.",
  credits:"Model and font credits"
}
insights.en={examples:englishWorlds}
