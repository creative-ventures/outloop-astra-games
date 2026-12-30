import {Vector2} from 'three'
import {random,TAU} from './art.js'
import {heartOrigin} from './physiology.js'

// Each quarter has its own survey grid. Clip the plots at the diagonal
// streets between quarters so both sides of a junction share a kerb.
function cut(points,nx,ny,b){
  const out=[]
  let prev=points.at(-1)
  if(!prev)return out
  let a=prev.x*nx+prev.y*ny-b
  for(const p of points){
    const d=p.x*nx+p.y*ny-b
    if((a<0)!==(d<0))out.push(prev.clone().lerp(p,a/(a-d)))
    if(d<0)out.push(p)
    a=d
    prev=p
  }
  return out
}

function boundary(seed,seeds){
  const {x,y}=seed,r=.145
  let area=[new Vector2(x-r,y-r),new Vector2(x+r,y-r),new Vector2(x+r,y+r),new Vector2(x-r,y+r)]
  for(const other of seeds){
    const u=other.x-x,v=other.y-y,d=u*u+v*v
    if(!d||d>.27**2)continue
    area=cut(area,u,v,x*u+y*v+d*.5-.00077*Math.sqrt(d))
  }
  return area
}

// Vary the length of the row every few blocks. This leaves long through
// streets parallel to short, staggered passages and triangular corners.
function strips(area,angle,width,rand,draw,street,rank){
  const u=Math.cos(angle),v=Math.sin(angle)
  let a=Infinity,b=-Infinity
  for(const p of area){
    const offset=p.x*u+p.y*v
    a=Math.min(a,offset)
    b=Math.max(b,offset)
  }
  let row=0
  while(b-a>.0024){
    let end=a+width*(.72+.54*rand())
    if(b-end<.005)end=b+.0001
    const plot=cut(cut(area,-u,-v,-a-.00048),u,v,end-.00048)
    if(plot.length>2)draw(plot)
    if(end<b){
      const cross=[]
      for(let i=0;i<area.length;i++){
        const s=area[i],t=area[(i+1)%area.length]
        const d=s.x*u+s.y*v-end,e=t.x*u+t.y*v-end
        if((d<0)!==(e<0))cross.push(s.clone().lerp(t,d/(d-e)))
      }
      if(cross.length===2)street(cross[0],cross[1],rank&&row++%4===1?2:rank)
    }
    a=end
  }
}

// A fan of streets around the aortic root gives the centre curved frontages.
// Split the outer wards more finely than the inner ones.
function oldTown(seed,area,draw,rand,street){
  const {x,y}=seed
  const p=(a,r)=>new Vector2(x+r*(Math.cos(a)+.21*Math.sin(a)),y+r*(.9*Math.sin(a)-.19*Math.cos(a)))
  const rays=11
  let from=-.18
  for(let i=1;i<=rays;i++){
    const to=TAU*i/rays-.18+(i===rays?0:(rand()-.5)*.24)
    let inner=.0085
    while(inner<.09){
      const outer=inner+.0105
      const count=Math.max(1,Math.round((to-from)*outer/.014))
      for(let j=0;j<count;j++){
        const a=from+(to-from)*j/count+.00075/outer,b=from+(to-from)*(j+1)/count-.00075/outer
        const part=[p(a,inner),p(a,outer-.0012),p(b,outer-.0012),p(b,inner)]
        let section=area
        for(let k=0;k<4;k++){
          const s=part[k],t=part[(k+1)%4]
          section=cut(section,t.y-s.y,s.x-t.x,s.x*t.y-s.y*t.x)
        }
        if(section.length>2){
          draw(section)
          for(let k=0;k<section.length;k++){
            const start=section[k],end=section[(k+1)%section.length]
            street(start,end,k===1&&inner<.031?1:0)
          }
        }
      }
      inner=outer
    }
    from=to
  }
}

export function streetPlan(shade,draw,street){
  const rand=random(5562)
  const seeds=[
    [heartOrigin[0],heartOrigin[1],0],[-.078,1.322,-.37],[.104,1.335,.29],
    [-.049,1.184,.26],[.063,1.192,-.61],[0,1.646,-.39],
    [-.066,1.088,-.44],[.068,1.095,.27],[.004,1.009,.72]
  ].map(([x,y,angle])=>({x,y,angle}))
  for(let j=-2;j<=20;j++)for(let i=-6;i<=6;i++){
    const x=(i+rand()*.69)*.094,y=(j+rand()*.69)*.094
    if(seeds.some(p=>(x-p.x)**2+(y-p.y)**2<.072**2))continue
    seeds.push({x,y,angle:(rand()-.5)*1.48})
  }
  for(const seed of seeds){
    const district=boundary(seed,seeds)
    if(shade(seed.x,seed.y)<.001&&district.every(p=>shade(p.x,p.y)<.001))continue
    for(let i=0;i<district.length;i++){
      const a=district[i],b=district[(i+1)%district.length]
      street(a,b,1)
    }
    if(seed===seeds[0])oldTown(seed,district,draw,rand,street)
    else{
      const scale=Math.abs(seed.x)<.115&&seed.y>.88?.78:2.55
      const width=(.016+rand()*.011)*scale,depth=(.009+rand()*.007)*scale
      const turn=seed.angle+Math.PI*.5
      // Long avenues divide the central neighbourhoods into groups of
      // smaller blocks. Lanes meet those avenues at staggered T junctions.
      function neighbourhood(area,rank){
        strips(area,turn,depth,rand,row=>{
          if(row.every(p=>shade(p.x,p.y)<.001)&&shade(seed.x,seed.y)<.003)return
          strips(row,seed.angle,width,rand,draw,street,0)
        },street,rank)
      }
      if(scale>1)neighbourhood(district,0)
      else strips(district,seed.angle,width*1.7,rand,zone=>neighbourhood(zone,0),street,1)
    }
  }
}

// A road encloses a block, not a single building. Split long frontages
// perpendicular to the kerb, preserving corner lots on diagonal avenues.
export function lots(border,rand){
  const area=poly=>{
    let a=0
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length]
      a+=p.x*q.y-q.x*p.y
    }
    return a*.5
  }
  function split(poly,depth){
    if(depth===2||area(poly)<.000105)return [poly]
    let length=0,u,v
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length]
      const x=q.x-p.x,y=q.y-p.y,d=Math.hypot(x,y)
      if(d>length){length=d;u=x/d;v=y/d}
    }
    if(length<.009||(depth===1&&rand()<.38))return [poly]
    const axis=poly.map(p=>p.x*u+p.y*v),a=Math.min(...axis),b=Math.max(...axis)
    // Two or three connected roof wings around a courtyard. Keep the
    // clipped parcels convex so setbacks never cross neighbouring streets.
    if(!depth&&area(poly)>.000115&&rand()<.38){
      const cross=poly.map(p=>p.y*u-p.x*v),lo=Math.min(...cross),hi=Math.max(...cross)
      const g=lo+(hi-lo)*(.31+rand()*.16)
      const front=cut(poly,-v,u,g)
      const back=cut(poly,v,-u,-g)
      const wing=cut(back,u,v,a+(b-a)*(.26+rand()*.19))
      const annex=cut(back,-u,-v,-b+(b-a)*.31)
      const parts=[front,wing]
      if(rand()<.63)parts.push(annex)
      if(parts.every(part=>area(part)>.000014))return parts
    }
    const at=a+(b-a)*(.32+.36*rand())
    const left=cut(poly,u,v,at-.00026),right=cut(poly,-u,-v,-at-.00026)
    if(area(left)<.000029||area(right)<.000029)return [poly]
    return [...split(left,depth+1),...split(right,depth+1)]
  }
  return split(border,0)
}
