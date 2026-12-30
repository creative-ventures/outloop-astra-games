import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Group,Vector3,Matrix4,Line3} from 'three'
import {atlas} from '../src/atlas.js'
import {anatomy,shell} from '../src/filaments.js'
import {network,motion} from '../src/streams.js'
import {pulse,rate,delayPerMetre,palette,localColor} from '../src/physiology.js'
import {circulation,conduitGeometry} from '../src/circulation.js'
import {sites} from '../src/solar.js'
import {orbitFrame} from '../src/ephemeris.js'
import {rgb} from '../src/art.js'
import {dusk} from '../src/falloff.js'
import {buildScale} from '../src/builder.js'
import {animateScale} from '../src/scales.js'
import {oxygen} from '../src/pulmonary.js'

const asset=name=>readFileSync(new URL('../dist/'+name,import.meta.url))
const model=await atlas(new Response(asset('anatomy.bin')))
const env={...model,coasts:JSON.parse(asset('coasts.json')),extras:[],pixel:{value:1}}
env.tracks=network(env)

test('organs retain distinct meshes and rhythms',()=>{
  const moving=new Group(),update=anatomy(env,new Scene(),moving)
  for(const name of ['lungs','airways','brain','liver','heart','stomach','kidneys','spleen','bowel','pancreas','bladder']){
    const obj=moving.getObjectByName(name)
    assert.equal(obj.geometry,model.parts[name])
    assert.ok(obj.geometry.attributes.position.count>100)
  }
  assert.notEqual(moving.getObjectByName('heart').material.uniforms.kind.value,
    moving.getObjectByName('lungs').material.uniforms.kind.value)
  update(.2)
  assert.equal(moving.getObjectByName('heart').material.uniforms.time.value,.2)
})

test('blood cells fade in place through interrupted Body, City and Planet transitions',()=>{
  const flow=circulation(env,2)
  const cells=flow.scene.children.find(c=>c.isInstancedMesh)
  const routes=flow.scene.children.find(c=>c.geometry?.attributes.section)
  assert.ok(cells.count>100)
  // Hold time fixed so any displacement is due to the transition alone.
  flow.update(1.34,2,1)
  const start=cells.instanceMatrix.array.slice()
  assert.ok(start.every(Number.isFinite))
  const sample=(layer,progress,alpha)=>{
    flow.update(1.34,layer,progress)
    assert.equal(cells.visible,alpha>0)
    if(alpha>0){
      assert.equal(cells.material.uniforms.alpha.value,alpha)
      assert.deepEqual(cells.instanceMatrix.array,start)
    }
  }
  const profile=routes.material.uniforms.profile.value
  flow.begin()
  sample(3,.5,.5)
  assert.equal(profile.y,.5)
  const interrupted=profile.clone()
  flow.begin()
  sample(4,0,.5)
  assert.deepEqual(profile,interrupted)
  sample(4,.5,.25)
  flow.begin()
  sample(2,0,.25)
  sample(2,1,1)
  flow.begin()
  sample(3,1,0)
  assert.equal(profile.y,1)
  flow.begin()
  sample(2,.5,.5)
  sample(2,1,1)
})

test('planet glints travel along the original three-dimensional artery',()=>{
  const artery=env.tracks[0]
  const live=motion({...env,tracks:[artery],extras:[],animations:[]},4)
  const segments=artery.points.slice(1).map((p,i)=>new Line3(artery.points[i],p))
  const point=new Vector3(),nearest=new Vector3()
  const sample=time=>{
    live.update(time,null,0)
    const glints=live.scene.children.find(o=>o.isPoints&&o.visible)
    const positions=glints.geometry.attributes.position
    assert.ok(positions.count>0)
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i)
      assert.ok(segments.some(s=>s.closestPointToPoint(point,true,nearest).distanceToSquared(point)<1e-12))
    }
    return positions.array.slice()
  }
  assert.notDeepEqual(sample(.15),sample(1.54))
})

test('detail extends to the head, hands and feet in all four revised worlds',()=>{
  for(const index of [0,4,5,6]){
    const {base,dynamic}=buildScale(env,index)
    animateScale(index,dynamic)?.(1.5)
    let top=false,left=false,right=false,footL=false,footR=false
    for(const scene of [base,dynamic])scene.traverse(o=>{
      if(!o.geometry)return
      const a=o.geometry.attributes.position
      for(let j=0;j<a.count;j++){
        const x=a.getX(j),y=a.getY(j)
        assert.ok(Number.isFinite(x+y+a.getZ(j)))
        if(y>1.63)top=true
        if(y>.71&&y<.85&&x<-.25)left=true
        if(y>.71&&y<.85&&x>.25)right=true
        if(y>0&&y<.08&&x<-.05)footL=true
        if(y>0&&y<.08&&x>.05)footR=true
      }
    })
    assert.deepEqual([top,left,right,footL,footR],Array(5).fill(true),'Coverage of layer '+index)
  }
})

test('paired fingertip routes share the pulse at the palm and at the turn',()=>{
  for(const side of [-1,1]){
    const digits=env.tracks.filter(t=>t.digit&&Math.sign(t.points[0].x)===side)
    const supply=digits.filter(t=>t.supply),veins=digits.filter(t=>!t.supply)
    assert.equal(supply.length,5)
    assert.equal(veins.length,5)
    for(const t of digits){
      const parent=env.tracks.find(p=>p.supply&&p.points.at(-1).equals(t.points[0]))
      assert.ok(parent)
      assert.equal(t.origin,parent.origin+parent.length)
      const arrival=(.03+t.origin*delayPerMetre)/rate
      assert.ok(pulse(arrival,t.origin)>.99)
      assert.ok(pulse(arrival+.5/rate,t.origin)<.01)
    }
    for(const path of supply)
      assert.equal(veins.filter(t=>t.points[0].equals(path.points.at(-1))).length,1)
  }
})

test('vascular centre lines and walls stay inside the sampled skin, even with a 30% pulse',()=>{
  const geometry=conduitGeometry(env)
  const {position,normal,section}=geometry.attributes
  for(const factor of [0,1,1.3]){
    for(let i=0;i<position.count;i++){
      const radius=section.getY(i)*factor
      const x=position.getX(i)+radius*normal.getX(i)
      const y=position.getY(i)+radius*normal.getY(i)
      const z=position.getZ(i)+radius*normal.getZ(i)
      if(!env.inside(x,y)||z<env.depth(x,y,0)||z>env.depth(x,y,1))
        assert.fail('Out of bounds at vertex '+i+', scale '+factor)
    }
  }
  geometry.dispose()
})

test('all seven scales retain the wave geometry and the organ lighting clock',()=>{
  const flow=circulation(env,2)
  const find=name=>flow.scene.children.find(c=>c.geometry?.attributes[name])
  const routes=find('section'),wave=find('prop'),emission=find('distanceAlong')
  const geometry=wave.geometry
  assert.equal(geometry.attributes.position.count*5,routes.geometry.attributes.position.count)
  const {position,section,story}=routes.geometry.attributes
  const {position:centres,prop}=geometry.attributes
  const original=position.array.slice(),originalWave=centres.array.slice()
  // Every ring, including smaller forks, shares the 3D centre and pulse
  // distance of the two vertices that form the luminous wave sleeve.
  const point=new Vector3(),centre=new Vector3()
  let track=0,sample=0
  for(let i=0;i<centres.count;i+=2){
    const ring=i*5
    point.fromBufferAttribute(position,ring)
    for(const j of [i,i+1]){
      assert.ok(centre.fromBufferAttribute(centres,j).equals(point))
      assert.equal(prop.getX(j),section.getX(ring))
      assert.equal(prop.getY(j),(j===i?-1:1)*section.getY(ring))
    }
    if(story.getY(ring)>1)continue
    const path=env.tracks[track]
    assert.ok(point.distanceTo(path.points[sample])<1e-6)
    assert.ok(Math.abs(section.getX(ring)-path.origin-path.lengths[sample])<1e-6)
    if(++sample===path.points.length){track++;sample=0}
  }
  assert.equal(track,env.tracks.length)
  assert.equal(localColor({x:.033,y:1.306,z:.041}),palette.heart)
  assert.equal(localColor({x:-.073,y:1.322,z:0}),palette.lungs)
  assert.equal(localColor({x:0,y:1.646,z:-.02}),palette.brain)
  for(const i of [3,4,5,6,0,1,2]){
    const initial=wave.material.uniforms.profile.value.z
    const target=[1.04,1.04,.85,.85,.84,1.04,1.04][i]
    flow.begin()
    for(const k of [.1,.5,1]){
      const t=3.41+k
      flow.update(t,i,k)
      assert.equal(wave.material.uniforms,routes.material.uniforms)
      assert.equal(wave.material.uniforms.time.value,t)
      assert.equal(emission.material.uniforms.time.value,t)
      assert.ok(Math.abs(wave.material.uniforms.profile.value.z-((1-k)*initial+k*target))<1e-6)
      assert.equal(find('prop').geometry,geometry)
      assert.deepEqual(find('section').geometry.attributes.position.array,original)
      assert.deepEqual(geometry.attributes.position.array,originalWave)
      assert.equal(wave.visible,true)
    }
  }
})


test('city blocks form at the organ sites and fade past the atlas',()=>{
  const {base,dynamic}=buildScale(env,3)
  const {position,plan,panel}=base.getObjectByName('Night atlas').geometry.attributes
  assert.equal(plan.count,position.count)
  assert.equal(panel.count,position.count)
  assert.equal(base.getObjectByName('Central Park canopy'),undefined)
  assert.equal(base.getObjectByName('Reservoirs'),undefined)
  let faint=0,bright=0,roofs=0,facades=0
  const streets=base.getObjectByName('Local streets').geometry.attributes.position
  assert.ok(streets.count>1000&&streets.array.every(Number.isFinite))
  const districts=[[-.078,1.322],[.034,1.303],[.084,1.33],[-.05,1.184],[.067,1.19]]
  const buildings=districts.map(()=>0)
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),gain=plan.getW(i)
    assert.ok(Number.isFinite(gain+position.getZ(i)))
    if(gain>.6)bright++
    if(panel.getW(i)<0)roofs++
    else{
      facades++
      for(let j=0;j<districts.length;j++){
        const [u,v]=districts[j]
        if((x-u)**2+(y-v)**2<.032**2)buildings[j]++
      }
    }
  }
  const homes=base.getObjectByName('Suburban homes').geometry.attributes
  assert.equal(homes.position.count,homes.plan.count)
  for(let i=0;i<homes.position.count;i++){
    const x=homes.position.getX(i),y=homes.position.getY(i),gain=homes.plan.getW(i)
    if(!env.inside(x,y)&&gain>.005&&gain<.19)faint++
  }
  assert.ok(faint>250&&bright>20)
  assert.ok(roofs>1000&&facades>1000)
  assert.ok(buildings.every(n=>n>80),buildings.join(','))
  const {light}=dusk(env)
  assert.ok(light(.31,1.317)>.004)
  assert.ok(light(.31,1.317)<light(.165,1.317))
  assert.ok(light(.55,1.317)<.001)
  const wave=dynamic.getObjectByName('District wave')
  const avenues=base.getObjectByName('Avenues').geometry.attributes
  assert.ok(avenues.position.count>1000&&avenues.position.array.every(Number.isFinite))
  assert.equal(avenues.position.count,avenues.radiance.count)
  const {position:points,arrival,junction}=wave.geometry.attributes
  const vascular=new Set(env.tracks.filter(t=>t.supply).flatMap(t=>
    t.points.map(p=>p.toArray().map(Math.fround).join())))
  assert.ok(junction.array.some(Boolean))
  const p=new Vector3(),q=new Vector3()
  for(let j=0;j<points.count;j+=2){
    p.fromBufferAttribute(points,j)
    q.fromBufferAttribute(points,j+1)
    if(junction.getX(j))assert.ok(vascular.has(p.toArray().join()),'Light starts on an artery')
    assert.ok(Math.abs(arrival.getX(j+1)-arrival.getX(j)-p.distanceTo(q))<1e-6)
  }
  animateScale(3,dynamic)(.5)
  assert.equal(wave.material.uniforms.time.value,.5)
})

test('city walls keep the same map footprint from street to roof',()=>{
  const {base}=buildScale(env,3)
  for(const [name,minHeight] of [['Night atlas',.02],['Suburban homes',.001]]){
    const {index,attributes}=base.getObjectByName(name).geometry
    const {position,panel,offset}=attributes
    let tallest=0,edges=0
    // On a facade, equal horizontal UV coordinates identify the two
    // ends of a vertical edge. Roof pitches and setbacks are separate faces.
    for(let i=0;i<index.count;i+=3){
      if(panel.getW(index.getX(i))<0)continue
      for(let j=0;j<3;j++){
        const a=index.getX(i+j),b=index.getX(i+(j+1)%3)
        if(offset.getX(a)!==offset.getX(b)||offset.getY(a)===offset.getY(b))continue
        const dx=position.getX(a)-position.getX(b),dy=position.getY(a)-position.getY(b)
        assert.ok(Math.hypot(dx,dy)<1e-6,name+' tilted facade at vertex '+a)
        tallest=Math.max(tallest,Math.abs(position.getZ(a)-position.getZ(b)))
        edges++
      }
    }
    assert.ok(edges>100&&tallest>minHeight,name+' has vertical walls')
  }
})

test('city skylines rise over organs while low houses and fields extend along the limbs',()=>{
  const {base}=buildScale(env,3)
  const {elevation}=dusk(env)
  const districts=sites.filter(([,organ])=>['heart','lungs','liver'].includes(organ))
    .map(([,organ,centre])=>({organ,centre,peak:0}))
  let outskirts=0
  for(const name of ['Night atlas','Suburban homes','Cultivated fields']){
    const {position}=base.getObjectByName(name).geometry.attributes
    let arms=0,legs=0
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      const ground=elevation(x,y)
      if(Math.abs(x)<.16&&y>.2&&y<.7){
        legs++
        outskirts=Math.max(outskirts,z-ground)
      }
      if(Math.abs(x)>.18&&Math.abs(x)<.3&&y>.84&&y<1.34)arms++
      if(name!=='Night atlas')continue
      for(const district of districts){
        const {organ,centre}=district
        if(Math.abs(x-centre.x)>.035||Math.abs(y-centre.y)>.035)continue
        // At the heart the ground rises to meet the arterial origin.
        const datum=organ==='heart'?Math.max(centre.z,ground):ground
        district.peak=Math.max(district.peak,z-datum)
      }
    }
    if(name!=='Night atlas')assert.ok(arms>25&&legs>25,name+' along arms and legs')
  }
  assert.ok(outskirts<.02,'outlying buildings stay low')
  for(const {organ,peak} of districts)
    assert.ok(peak>.025&&peak>2*outskirts,organ+' skyline above local ground: '+peak)
})

test('micro scales have four paired organ processes',()=>{
  const pairs=[['Calcium flux','Contractile fibres'],['Oxygen pairs','Red blood cells'],
    ['Charge relay','Neurons'],['Glucose rings','Liver lobules']]
  for(const i of [0,1]){
    const {base,dynamic}=buildScale(env,i)
    animateScale(i,dynamic)(.8)
    for(const pair of pairs)assert.ok(base.getObjectByName(pair[i])||dynamic.getObjectByName(pair[i]),pair[i])
  }
})
test('lung flow keeps its path, phase and timing when switching between Atoms and Cells',()=>{
  const [atoms,cells]=[0,1].map(i=>{
    const dynamic=new Group()
    oxygen(env,dynamic,i===1)
    const advance=animateScale(i,dynamic)
    for(const t of [.2,1.3]){
      advance(t)
      for(const obj of dynamic.children)assert.equal(obj.material.uniforms.time.value,t,obj.name)
    }
    return dynamic
  })
  const wall=g=>g.getObjectByName('Pulmonary capillaries').geometry.attributes.position.array
  assert.deepEqual(wall(atoms),wall(cells))
  const carrier=cells.getObjectByName('Red blood cells')
  const {travel,exitNode}=carrier.geometry.attributes
  for(const other of [atoms.getObjectByName('Oxygen pairs'),cells.getObjectByName('Plasma flow')]){
    assert.deepEqual(carrier.instanceMatrix.array,other.instanceMatrix.array)
    for(const key of ['first','second','exitNode','travel'])
      assert.deepEqual(carrier.geometry.attributes[key].array,other.geometry.attributes[key].array,key)
  }
  const banks=env.tracks.filter(t=>t.lung)
  const key=p=>p.toArray().map(Math.fround).join()
  const inlet=new Map(),outlet=new Map()
  for(const track of banks)for(const p of track.points)
    (track.supply?inlet:outlet).set(key(p),track.lung)
  const sides=new Set(),m=new Matrix4()
  for(let i=0;i<carrier.count;i++){
    carrier.getMatrixAt(i,m)
    assert.ok(m.elements[0]>0&&m.elements[0]<.0025,'cell fits inside capillary')
    const side=inlet.get(key(new Vector3().setFromMatrixPosition(m)))
    assert.ok(side)
    assert.equal(side,outlet.get(key(new Vector3().fromBufferAttribute(exitNode,i))))
    sides.add(side)
    const a=travel.getX(i),b=travel.getY(i),c=travel.getZ(i)
    assert.ok(a>0&&a<b&&b<c&&c<1&&travel.getW(i)>0)
  }
  assert.equal(sides.size,2)
})
test('nine solar bodies align with the galaxy cluster centres',()=>{
  assert.equal(new Set(sites.map(s=>s[0])).size,9)
  assert.equal(sites[0][0],'Sun')
  assert.ok(sites[0][2].equals(env.tracks[0].points[0]),'Sun aligned with the arterial origin')
  const galaxy=buildScale(env,5).dynamic
  const solar=galaxy.getObjectByName('Solar system')
  const universe=buildScale(env,6).dynamic
  const clusters=universe.getObjectByName('Galaxy clusters')
  const walls=universe.getObjectByName('Cosmic walls')
  assert.ok(walls.isMesh&&walls.geometry.index.count>0)
  assert.equal(walls.geometry.attributes.position,universe.getObjectByName('Cosmic web').geometry.attributes.position)
  const ink=solar.geometry.attributes.pigmentIn
  const paths=galaxy.getObjectByName('Ecliptic')
  animateScale(5,galaxy)(1.75)
  assert.equal(paths.material.uniforms.time.value,solar.material.uniforms.time.value)
  const frames=orbitFrame(sites)
  assert.ok(clusters.isPoints)
  const {position,radial}=clusters.geometry.attributes
  assert.equal(position.count,radial.count)
  const m=new Matrix4(),p=new Vector3(),q=new Vector3()
  const centres=Array.from({length:position.count},(_,i)=>
    new Vector3().fromBufferAttribute(position,i).sub(q.fromBufferAttribute(radial,i)))
  for(const [i,[name,organ,point,extent]] of sites.entries()){
    assert.equal(localColor(point),palette[organ],name)
    const actual=new Vector3().fromBufferAttribute(ink,i)
    assert.ok(actual.distanceTo(new Vector3(...rgb(palette[organ])))<1e-6,name+' organ pigment')
    if(i>0){
      const {a,b}=frames[i]
      assert.ok(a.clone().cross(b).length()>1e-4,name+' orbit spans two axes')
      assert.ok(a.clone().add(sites[0][2]).distanceTo(point)<1e-6)
      const {position,exposure}=paths.geometry.attributes
      let nearest=Infinity
      for(let j=0;j<position.count;j+=2){
        if(exposure.getZ(j)===0)continue
        nearest=Math.min(nearest,q.fromBufferAttribute(position,j).distanceTo(point))
      }
      assert.ok(nearest<1e-6,name+' lies on an orbit')
    }
    solar.getMatrixAt(i,m)
    assert.ok(p.setFromMatrixPosition(m).distanceTo(point)<1e-6)
    assert.ok(p.setFromMatrixScale(m).x<extent*.6,name+' leaves its organ visible')
    const members=centres.filter(c=>c.distanceToSquared(point)<1e-12)
    assert.ok(members.length>100,'A 3D group follows '+name)
  }
  assert.ok(centres.some(c=>sites.every(([,,p])=>p.distanceTo(c)>.01)),'satellite groups')
  assert.equal(universe.children.some(o=>o.geometry?.type==='PlaneGeometry'),false)
})

test('the maps and star streams cross the skin in fading light',()=>{
  const {radiance}=dusk(env)
  const near=radiance(.23,1.31),beyond=radiance(.27,1.31),distant=radiance(.37,1.31)
  assert.ok(near>beyond&&beyond>distant&&distant<.025)
  for(const [i,label,channel,axis,fringe=label] of [
    [3,'Night atlas','plan',3,'Suburban homes'],[4,'Coastal atlas','chartData',1],
    [5,'Stellar current','styleData',1],[6,'Cosmic web','exposure',0]
  ]){
    const {base,dynamic}=buildScale(env,i)
    function coverage(name){
      const obj=base.getObjectByName(name)??dynamic.getObjectByName(name)
      const {position,[channel]:data}=obj.geometry.attributes
      let shadow=0,light=0
      for(let j=0;j<position.count;j++){
        const x=position.getX(j),y=position.getY(j),a=data.getComponent(j,axis)
        assert.ok(Number.isFinite(a)&&a>=0)
        if(!env.inside(x,y)&&a>.005&&a<.18)shadow++
        if(env.inside(x,y)&&a>.28)light++
      }
      return {shadow,light}
    }
    const core=coverage(label),edge=fringe===label?core:coverage(fringe)
    assert.ok(edge.shadow>100&&core.light>200,label+' has lit and shadow regions')
  }
})

test('the seven layers share the same 3D silhouette and peripheral facets',()=>{
  let reference
  for(let i=0;i<7;i++){
    const scene=new Scene()
    shell(env,scene,i)
    const fringe=scene.getObjectByName('Peripheral tissue')
    if(!reference)reference=fringe.geometry
    assert.equal(reference,fringe.geometry)
    assert.ok(fringe.material.uniforms.amount.value>0)
  }
  const {position,exposure}=reference.attributes
  let fading=0
  for(let i=0;i<position.count;i++)
    if(!env.inside(position.getX(i),position.getY(i))&&exposure.getX(i)<.01)fading++
  assert.ok(fading>100)
})

test('mountain belts rise over both continental charts',()=>{
  const mountains=buildScale(env,4).base.getObjectByName('Mountain ranges')
  const {position,peak}=mountains.geometry.attributes
  assert.equal(position.count,peak.count)
  const summits=[0,0]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)
    assert.ok(Number.isFinite(position.getZ(i)+peak.getX(i)+peak.getY(i)))
    if(y>1.2&&y<1.46&&Math.abs(x)<.16&&peak.getX(i)>.4&&peak.getY(i)>.2)
      summits[+(x>0)]++
  }
  assert.ok(summits.every(n=>n>20),summits.join(','))
})

test('atomic orbitals preserve the shared nine sites and pulse through the bonds',()=>{
  const {base,dynamic}=buildScale(env,0)
  const clouds=dynamic.getObjectByName('Electron density')
  const bonds=dynamic.getObjectByName('Bond waves')
  assert.ok(base.getObjectByName('Atomic nuclei').isInstancedMesh)
  assert.equal(bonds.geometry.attributes.position,base.getObjectByName('Molecular extensions').geometry.attributes.position)
  const m=new Matrix4(),p=new Vector3()
  for(const [name,,site] of sites){
    let paired=0
    for(let i=0;i<clouds.count;i++){
      clouds.getMatrixAt(i,m)
      if(p.setFromMatrixPosition(m).distanceTo(site)<1e-6)paired++
    }
    assert.ok(paired>=2,name+' paired orbital lobes')
  }
  animateScale(0,dynamic)(2.1)
  for(const o of [clouds,bonds])assert.equal(o.material.uniforms.time.value,2.1)
})
