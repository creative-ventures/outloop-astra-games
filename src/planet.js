import * as T from 'three'
import {dusk} from './falloff.js'
import {localColor} from './physiology.js'
import {V,rgb,ice,random,mesh,path,lines,sparks} from './art.js'
import {usa,china} from './regions.js'

// The two upper charts follow the lung axes. The Americas occupy the
// western side of the silhouette, across from East Asia and Africa.
// Knots are [body height, longitude at x=0, latitude, degrees per metre].
// Changing scale between knots carries each coast around the limbs.
const americas=[
  [.81,-32,-86,420],[.954,-32,-55,451],[1.13,-25,-14,417],[1.216,-30,9,430],[1.25,-40,16,460],
  [1.32,-49,39,501],[1.39,-50,64,498],[1.46,-51,87,640]]
const asia=[[1.14,84,-19,402],[1.218,76,8,425],[1.315,68,35,436],
  [1.388,69,57,446],[1.464,74,78,580]]
const europe=[[1.43,18,8,240],[1.553,18,36,270],[1.65,14,55,300],[1.73,23,75,310]]
const africa=[[.785,-1,-62,446],[.91,1,-34,443],[1.04,-13,8,465],[1.17,-13,42,469]]
const westArm=[[.71,-74,15],[.86,-86,20],[1,-103,24],[1.15,-122,37],[1.27,-126,49],[1.46,-146,61]]
const eastArm=[[.71,111,-8],[.85,116,2],[1,115,16],[1.13,122,28],[1.28,138,39],[1.46,147,54]]
const westLeg=[[0,-71,-55],[.23,-73,-39],[.37,-57,-31],[.59,-46,-6],[.71,-59,7],[.91,-69,20]]
const eastLeg=[[0,169,-46],[.16,173,-39],[.29,149,-36],[.43,145,-15],[.55,141,-4],[.72,126,11],[.91,102,27]]

function chart(x,y){
  const u=Math.abs(x)
  const armEdge=u-(.167+.23*Math.max(0,1.19-y)+.099*T.MathUtils.smoothstep(y,1.244,1.41))
  const hipEdge=.858-y-.24*u
  const arm=armEdge>0,leg=!arm&&hipEdge>0
  const mid=x+.003+.013*(1-T.MathUtils.smoothstep(y,1.16,1.245))
  const knots=arm?(x<0?westArm:eastArm):leg?(x<0?westLeg:eastLeg):
    y>1.449?europe:mid<0?americas:y>1.168?asia:africa
  const offset=arm?.178+.192*(1.34-y):leg?.076:0
  const dx=x-Math.sign(x)*offset
  let i=1
  while(i<knots.length-1&&y>knots[i][0])i++
  const [y0,a,b,m]=knots[i-1],[y1,c,d,n]=knots[i],t=(y-y0)/(y1-y0)
  const scale=leg?246:arm?225:m+(n-m)*t
  const lon=a+(c-a)*t+dx*scale
  const lat=b+(d-b)*t+dx*(arm?61:leg?-48:0)
  let seam=arm?armEdge:Math.min(-armEdge,Math.abs(hipEdge))
  if(!arm&&!leg){
    seam=Math.min(seam,Math.abs(y-1.449))
    if(y<1.449)seam=Math.min(seam,Math.abs(mid),mid>0?Math.abs(y-1.168):1)
  }
  if(leg)seam=Math.min(seam,u)
  // Dim the artificial seam where a shore meets the antimeridian.
  seam=Math.min(seam,(180-Math.abs(lon))/320)
  const horizon=knots===africa?1-T.MathUtils.smoothstep(lat,35,39):1
  return {knots,lon,lat,fade:horizon*T.MathUtils.smoothstep(seam,0,.017)}
}

// Ray parity needs all crossings along a latitude. Relief needs only edges
// within a few degrees of the sample. Build separate indices for both.
function shores(rings){
  const rows=Array.from({length:181},()=>[])
  const cells=new Map(),limit=4
  for(const ring of rings){
    let [a,b]=ring.at(-1)
    for(const [x,y] of ring){
      const dx=x-a,dy=y-b
      if(dx||dy){
        const edge={a,b,dx,dy,inv:1/(dx*dx+dy*dy)}
        const lo=Math.min(y,b),hi=Math.max(y,b)
        for(let i=Math.floor(lo);i<=hi;i++)rows[90+i].push(edge)
        for(let i=Math.floor((lo-limit)/4);i<=(hi+limit)/4;i++){
          for(let j=Math.floor((Math.min(a,x)-limit)/4);j<=(Math.max(a,x)+limit)/4;j++){
            const id=i*128+j
            if(!cells.has(id))cells.set(id,[])
            cells.get(id).push(edge)
          }
        }
      }
      a=x;b=y
    }
  }
  return (lon,lat)=>{
    let min=limit*limit,land=false
    for(const e of rows[Math.floor(lat)+90]??[]){
      if((e.b>lat)!==(e.b+e.dy>lat)&&lon-e.a<e.dx*(lat-e.b)/e.dy)land=!land
    }
    const id=Math.floor(lat/4)*128+Math.floor(lon/4)
    for(const e of cells.get(id)??[]){
      const x=lon-e.a,y=lat-e.b
      const t=T.MathUtils.clamp((x*e.dx+y*e.dy)*e.inv,0,1)
      min=Math.min(min,(x-t*e.dx)**2+(y-t*e.dy)**2)
    }
    return (land?1:-1)*Math.sqrt(min)
  }
}

function relief(){
  return new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 chartData,region;
      attribute vec2 shade;
      varying vec3 data,hue,pt;
      varying vec2 fringe;
      void main(){
        data=chartData;hue=region;pt=position;fringe=shade;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 data,hue,pt;
      varying vec2 fringe;
      float hash(vec2 p){
        vec3 s=fract(p.xyx*vec3(.1031,.103,.0973));
        s+=dot(s,s.yzx+33.33);
        return fract((s.x+s.y)*s.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
          mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
      }
      // Geographic grid. Resolve heavy meridians and finer parallels in
      // physical pixels; the thinner lines fade before they can alias.
      float graticule(vec2 ll,float interval,float weight){
        vec2 delta=abs(fract(ll/interval+.5)-.5)*interval;
        vec2 px=clamp(fwidth(ll),vec2(.01),vec2(4.));
        vec2 line=(1.-smoothstep(vec2(.0),px*.91+weight,delta))*min(vec2(1.),weight*2./px);
        return max(line.x,line.y);
      }
      void main(){
        float d=data.x,b=data.z;
        float width=clamp(fwidth(d),.025,1.6);
        float shore=1.-smoothstep(.028,.061+1.14*width,abs(d));
        float land=smoothstep(-width,width,d);
        float edge=clamp(fwidth(b),.025,1.6);
        float border=1.-smoothstep(.025,.075+edge,abs(b));
        float core=smoothstep(-edge,edge,b);
        vec2 v=pt.xy*222.;
        float ridge=abs(.62-noise(v+.47*noise(v*2.7)));
        float relief=.56*exp(-ridge*5.)+.26*noise(4.6*v)+.18*noise(v*11.);
        float shelf=exp(-abs(d)*.7);
        float hatch=abs(fract(d*.63)-.5);
        float iso=(1.-smoothstep(.01,.027+.42*width,hatch))*shelf;
        vec3 terrain=hue*((.074+.15*relief+.056*shelf)*land+
          (.105+.24*relief)*core+.09*iso);
        vec3 coastline=mix(hue,vec3(1.,.98,.91),.49)*shore*.84;
        vec3 outline=mix(hue,vec3(1.,.92,.8),.29)*(.84*border+.29*exp(-abs(b)));
        // Reduce contrast first, then let the entire relief sink into shadow.
        float lit=smoothstep(.04,.64,data.y);
        vec3 chart=terrain*(.47+.53*lit)+(coastline+outline)*(.43+.57*lit);
        // A shared conic graticule keeps the shadow continuous across
        // the different map projections of the head, torso and limbs.
        vec2 pole=vec2(pt.x+.295,2.52-pt.y);
        vec2 ll=vec2(atan(pole.x,pole.y)*413.,length(pole)*326.);
        float outside=1.-smoothstep(.20,.73,fringe.y);
        float grid=graticule(ll,12.,.12)*.37+graticule(ll,4.,.082)*.26;
        vec2 p=pt.xy*vec2(19.,15.);
        float contour=noise(p+noise(p*1.41)*.32)+.37*noise(p*2.7)+.08*noise(p*6.7);
        float levels=contour*12.;
        float grad=max(.006,fwidth(levels));
        float trace=(1.-smoothstep(.0,.016+.59*grad,abs(fract(levels)-.5)))*min(1.,.132/grad);
        float major=(1.-smoothstep(.0,.031+.63*grad,abs(fract((levels+.5)/4.)-.5)*4.))*min(1.,.17/grad);
        vec3 sand=vec3(1.,.78,.53),slate=vec3(.62,.81,.95);
        vec3 ink=mix(slate,sand,.29+.57*land*smoothstep(.0,.13,data.y));
        vec3 engrave=ink*(.096+trace*.41+major*.27)+mix(ink,vec3(.91,.89,.82),.43)*grid;
        // Side-on, the faint outer shelf would otherwise collapse into
        // a bright seam when viewed edge-on.
        float angle=abs(normalize(cameraPosition-pt).z);
        float visibility=mix(.055+.34*lit,1.,smoothstep(.07,.55,angle));
        float coastFade=1.-.56*land*smoothstep(.04,.31,data.y);
        vec3 color=chart*data.y*(1.-.19*lit)+engrave*fringe.x*outside*coastFade;
        gl_FragColor=vec4(color*visibility,1.);
      }`
  })
}

// Loosely clustered lights around representative population centres.
const cities=[
  [-122,48],[-123,49],[-122,38],[-118,34],[-117,32],[-112,33],[-105,40],
  [-97,33],[-95,30],[-90,38],[-88,42],[-83,42],[-84,34],[-80,26],[-79,36],
  [-77,39],[-75,40],[-74,41],[-71,42],[-79,44],[-73,46],[-99,19],[-100,26],
  [-74,5],[-77,-12],[-70,-34],[-58,-35],[-47,-24],[-43,-23],[-39,-13],
  [116,40],[117,39],[113,38],[117,37],[120,36],[121,31],[119,32],[120,30],
  [114,31],[114,23],[114,22],[118,24],[104,31],[107,30],[109,34],[126,46],
  [127,38],[130,33],[140,36],[135,35],[121,25],[105,21],[100,14],[121,15],
  [0,51],[5,52],[7,51],[2,49],[13,52],[12,42],[19,48],[24,56],[30,60],
  [31,30],[32,31],[3,6],[12,-5],[36,-1],[28,-26],[18,-34],[151,-34],[145,-38]
]

// Short local connections feed into the same arterial routes used in Body
// and City. Each projected link must stay on the figure, even at the wrists.
function ports(env,scene,sites,lights){
  const arcs=[],extras=env.extras[4]=[],chosen=[]
  const roads=env.tracks.filter(t=>!t.branch).flatMap(t=>t.points)
  // A few long routes connect major ports. Their arcs remain inside the
  // silhouette and join the same moving streams as the feeder paths.
  const stations=[[-.049,1.326],[.12,1.301],[-.135,1.306],[.111,1.271],[-.05,1.096],[.023,1.113]]
    .map(([x,y])=>V(x,y,env.depth(x,y,.9)))
  for(const [a,b,bow] of [[0,1,.088],[0,2,.028],[1,3,.019],[2,4,-.038],[4,5,.029],[3,5,-.039]]){
    const from=stations[a],to=stations[b],mid=from.clone().lerp(to,.5)
    mid.z+=Math.abs(bow)
    mid.y+=bow
    const points=new T.QuadraticBezierCurve3(from,mid,to).getSpacedPoints(52)
    if(!points.every(q=>env.inside(q.x,q.y)))continue
    path(points,arcs)
    extras.push({points,supply:false,branch:true})
    lights.push([from,0xffd092,.015,.96,.35],[from,0xffb345,.031,.18,1])
  }
  for(const p of sites){
    if(chosen.some(q=>p.distanceToSquared(q)<.0031))continue
    let dest,dist=.135**2
    for(const q of roads){
      const d=q.distanceToSquared(p)
      if(d<dist){dist=d;dest=q}
    }
    if(!dest||dist<.027**2)continue
    const control=p.clone().lerp(dest,.5)
    control.z+=.49*Math.sqrt(dist)
    control.y+=.16*(p.x-dest.x)
    const points=new T.QuadraticBezierCurve3(p,control,dest).getPoints(32)
    if(!points.every(q=>env.inside(q.x,q.y)))continue
    chosen.push(p)
    path(points,arcs)
    extras.push({points,supply:false,branch:true})
    lights.push([p,ice,.009,.78,.39],[p,ice,.024,.15,1])
  }
  lines(scene,arcs,ice,.34)
}

// The same longitude/latitude charts anchor the mountain spines. Heights,
// ridge widths and individual spurs are exaggerated for this miniature.
function ranges(env,scene,distance){
  const rand=random(8011),{elevation,radiance}=dusk(env)
  const faces=[],bary=[],peaks=[],normals=[],tints=[]
  const crest=V(.04,.64,1)
  const normal=V(),side=V(),base=V()
  // Split long faces into unequal ledges along their steepest edge.
  // Shared midpoint offsets keep adjacent triangles joined as they turn.
  function facet(a,b,c,detail=2){
    if(!a.power&&!b.power&&!c.power)return
    if(detail>0){
      const ab=a.p.distanceToSquared(b.p),ac=a.p.distanceToSquared(c.p),bc=b.p.distanceToSquared(c.p)
      if(Math.max(ab,ac,bc)>.009**2){
        if(ac>ab&&ac>bc)[a,b,c]=[c,a,b]
        else if(bc>ab)[a,b,c]=[b,c,a]
        const top=a.h>b.h?a:b,low=top===a?b:a
        const f=.47+.12*Math.sin(top.p.x*1882+low.p.y*871)
        const p=top.p.clone().lerp(low.p,f)
        const h=T.MathUtils.lerp(top.h,low.h,f)
        p.z+=.0023*Math.cos(p.x*2481+p.y*1738)*h
        p.x+=.0017*Math.sin(p.y*1346)*h
        const mid={p,h,power:T.MathUtils.lerp(top.power,low.power,f),tint:a.tint}
        facet(a,mid,c,detail-1);facet(mid,b,c,detail-1)
        return
      }
    }
    normal.crossVectors(side.subVectors(b.p,a.p),base.subVectors(c.p,a.p)).normalize()
    if(normal.z<0)normal.negate()
    for(const v of [a,b,c]){
      faces.push(...v.p)
      peaks.push(v.h,v.power)
      normals.push(...normal)
      tints.push(...v.tint)
    }
    bary.push(1,0,0,0,1,0,0,0,1)
  }
  function spine(projection,track,width,height,color){
    // Solve the piecewise-linear chart backwards, including the limb shear.
    const arm=projection===westArm||projection===eastArm
    const lower=projection===westLeg||projection===eastLeg
    const reverse=([lon,lat])=>{
      const slope=arm?61:lower?-48:0
      const scale=arm?225:lower?246:1
      let x,y
      for(let i=1;i<projection.length;i++){
        const [y0,a,b,m]=projection[i-1],[y1,c,d,n]=projection[i]
        const t=(lat-b-slope*(lon-a)/scale)/(d-b-slope*(c-a)/scale)
        if(t>1&&i<projection.length-1)continue
        y=y0+(y1-y0)*t
        x=(lon-a-(c-a)*t)/(slope?scale:m+(n-m)*t)
        x+=Math.sign(lon)*(arm?.178+.192*(1.34-y):lower?.076:0)
        break
      }
      return V(x,y,0)
    }
    const ink=rgb(color)
    const chain=new T.CatmullRomCurve3(track.map(reverse))
    const count=Math.max(6,Math.ceil(chain.getLength()/.006))
    let prev
    for(let i=0;i<=count;i++){
      const row=[],u=i/count
      const centre=chain.getPointAt(u),tangent=chain.getTangentAt(u)
      const end=Math.sin(u*Math.PI)**.49
      const summit=end*(.65+.26*Math.cos(i*1.82)+.31*rand())
      const w=1.18*width*(.32+.68*end)*(.76+.41*rand())
      const meander=(.16*Math.sin(i*.82)+.23*(rand()-.5))*w
      for(let j=-3;j<=3;j++){
        const across=(j/3+(rand()-.5)*.24)*w+meander
        const along=(rand()-.5)*.0031
        const x=centre.x-tangent.y*across+tangent.x*along
        const y=centre.y+tangent.x*across+tangent.y*along
        const {lon,lat,fade,knots}=chart(x,y)
        const exposure=radiance(x,y)
        const d=distance(lon,lat),rise=T.MathUtils.smoothstep(d,-3,6)
        const influence=knots===projection?fade*T.MathUtils.smoothstep(d,-.45,1.15):0
        const flank=end*(.13+.49*rand()),foot=end*(.04+.26*rand())
        const h=influence*(j===0?summit:Math.abs(j)===1?flank:Math.abs(j)===2?foot:0)
        const ground=T.MathUtils.lerp(elevation(x,y),env.depth(x,y,.76+.14*rise),
          T.MathUtils.smoothstep(exposure,.57,.91))+.004*rise
        const p=V(x,y,ground+.0006).addScaledVector(crest,height*h)
        const power=influence*exposure*end*(1-(j/3)**2)
        row.push({p,h,power,tint:ink})
        if(!prev||j===-3)continue
        const a=row[j+2],b=row[j+3],c=prev[j+2],e=prev[j+3]
        if(rand()<.5){facet(a,b,c);facet(c,b,e)}
        else{facet(a,b,e);facet(c,a,e)}
      }
      prev=row
    }
  }
  const iceBlue=0x9ad4fd,amber=0xffc784,rose=0xff8873
  // Cordillera, coastal ranges, Appalachians and Andes.
  spine(americas,[[-132,61],[-126,57],[-117,51],[-113,47],[-110,44],[-106,40],[-106,36],[-106,32]],.013,.021,iceBlue)
  spine(americas,[[-119,48],[-121,43],[-120,39],[-118,36],[-117,34]],.006,.015,iceBlue)
  spine(americas,[[-86,34],[-81,37],[-79,40],[-75,42],[-71,45]],.006,.012,iceBlue)
  const andes=[[-73,10],[-76,5],[-78,-1],[-77,-8],[-74,-14],[-68,-18],[-67,-24],[-70,-32],[-71,-40],[-72,-47],[-70,-53]]
  spine(americas,andes,.010,.019,amber)
  // Himalayas, Tian Shan, Alps and East African highlands.
  spine(asia,[[71,36],[76,34],[80,31],[84,29],[88,28],[93,28.5],[96,29],[100,25]],.014,.027,rose)
  spine(asia,[[69,42],[76,42],[82,44],[89,43],[95,43]],.008,.016,rose)
  spine(europe,[[6,44],[7.5,46],[10,47],[13,47.5],[16,47]],.007,.014,amber)
  spine(africa,[[39,14],[39,9],[36,5],[37,-3],[35,-8],[35,-14]],.008,.016,0xecccb6)
  // Carry the Pacific ranges into the wider limb charts.
  spine(westArm,[[-128,54],[-122,49],[-122,44],[-121,39],[-118,35]],.007,.014,iceBlue)
  spine(westLeg,andes.slice(1),.008,.015,amber)
  spine(eastLeg,[[146,-17],[149,-23],[151,-27],[151,-31],[149,-35],[146,-37]],.007,.011,0xdac6ba)
  const g=new T.BufferGeometry()
  for(const [name,values] of Object.entries({position:faces,normal:normals,bary,tint:tints,peak:peaks}))
    g.setAttribute(name,new T.Float32BufferAttribute(values,name==='peak'?2:3))
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec3 bary,tint;
      attribute vec2 peak;
      varying vec3 uvw,hue,n;
      varying vec2 ridge;
      void main(){
        ridge=peak;uvw=bary;hue=tint;n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 uvw,hue,n;
      varying vec2 ridge;
      void main(){
        vec3 edge=uvw/max(fwidth(uvw),vec3(.001));
        float wire=1.-smoothstep(.0,.63,min(min(edge.x,edge.y),edge.z));
        float light=max(0.,dot(normalize(n),normalize(vec3(-.69,.67,.29))));
        float snow=smoothstep(.41,.78,ridge.x);
        vec3 rock=mix(hue,vec3(1.,.98,.91),.22+.73*snow);
        vec3 col=rock*(.042+light*light*.86+.43*snow+.37*wire+.23*light);
        gl_FragColor=vec4(col,min(1.,ridge.y*(.78+.22*wire+.22*snow)));
      }`
  })
  mesh(scene,g,m,6).name='Mountain ranges'
}

export function planet(env,scene){
  const {elevation,radiance,shade}=dusk(env)
  const distance=shores(env.coasts),rng=random(429)
  const coords=[],colors=[],data=[],fringe=[],index=[],lights=[],sites=[]
  const na=shores(usa),cn=shores(china)
  const population=new Map()
  for(const city of cities){
    const [lon,lat]=city
    for(let i=Math.floor((lon-10)/10);i<=Math.floor((lon+10)/10);i++)
      for(let j=Math.floor((lat-7)/10);j<=Math.floor((lat+7)/10);j++){
        const key=64*j+i
        if(!population.has(key))population.set(key,[])
        population.get(key).push(city)
      }
  }
  const step=.00276
  let previous=[]
  for(let base=-step*1.52*40;base<=1.896;base+=step*(base<.91?1.52:1)){
    const row=[]
    for(let i=0;i<381;i++){
      const x=(i-190+.33*(rng()-.5))*step,y=base+.33*(rng()-.5)*step
      const exposure=radiance(x,y)
      const ink=shade(x,y)
      if(exposure<.009&&ink<.004)continue
      const {lon,lat,knots,fade}=chart(x,y)
      const boundary=knots===americas&&lat>12?na(lon,lat):knots===asia&&lat>12?cn(lon,lat):-4
      const d=Math.max(boundary,distance(lon,lat))
      const rise=T.MathUtils.smoothstep(d,-3,6)
      // Use the softened terrain outside, blending into the anatomical
      // relief in the core. Even the faintest coast has real depth.
      const z=T.MathUtils.lerp(elevation(x,y),env.depth(x,y,.76+.14*rise),
        T.MathUtils.smoothstep(exposure,.57,.91))+.004*rise+.002*(rng()-.5)*exposure
      const a=row[i]={id:coords.length/3,knots,z}
      coords.push(x,y,z)
      const tint=knots===asia&&boundary>-4?0xff4432:
        knots===americas&&lat>12?0x77c8fc:localColor({x,y},0xbdcfdf)
      colors.push(...rgb(tint))
      const blend=T.MathUtils.smoothstep(exposure,.12,.58)
      data.push(d,fade*T.MathUtils.lerp(ink,exposure,blend),boundary)
      fringe.push(ink,exposure)
      const b=row[i-1],c=previous[i],e=previous[i-1]
      // Adjacent charts fade to zero along their joint. Continue
      // the faint survey across it, except where depth changes abruptly.
      const close=q=>q&&(q.knots===knots||exposure<.5)&&Math.abs(q.z-z)<.022
      if(close(b)&&close(c))index.push(a.id,b.id,c.id)
      if(close(b)&&close(c)&&close(e))index.push(c.id,b.id,e.id)
      if(fade<.72||d<0||exposure<.33)continue
      let cluster=0
      for(const [a,b] of population.get(64*Math.floor(lat/10)+Math.floor(lon/10))??[]){
        const dist=(lon-a)**2*.52+(lat-b)**2
        if(dist<45)cluster=Math.max(cluster,1/(1+dist*.48))
      }
      if(d<1.6&&rng()<.048&&env.inside(x,y))sites.push(V(x,y,z))
      const lightsGain=.76*exposure*T.MathUtils.smoothstep(exposure,.33,.62)
      if(rng()<.012+.119*Math.exp(-d)+cluster*.83){
        const p=V(x,y,z+.001)
        lights.push([p,rng()<.67?0xffca7e:ice,.0018+.0037*rng()**3,(.39+.51*rng())*lightsGain,.53])
        if(cluster>.32){
          lights.push([p,0xffa644,.013,.043*cluster*lightsGain,1])
          for(let k=0;k<6;k++){
            const l=p.clone().add(V((rng()-.5)*.009,(rng()-.5)*.006,rng()*.003))
            lights.push([l,0xffdca2,.0016+rng()*.0018,.48*cluster*lightsGain,.78])
          }
        }
      }
    }
    previous=row
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('region',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('chartData',new T.Float32BufferAttribute(data,3))
  geo.setAttribute('shade',new T.Float32BufferAttribute(fringe,2))
  geo.setIndex(index)
  mesh(scene,geo,relief(),2).name='Coastal atlas'
  ranges(env,scene,distance)
  ports(env,scene,sites,lights)
  sparks(scene,env,lights)
}
