// The reconstruction is a light source, not a crop. Convolve both the
// anatomical mass and its first depth moment, so streets and building bases
// continue across the skin with no step in brightness, slope or elevation.
const pitch=.005, cols=235, rows=427
const left=-.585,bottom=-.2
function blur(source,radius){
  const dst=new Float32Array(source.length)
  function sweep(input,output,width,height,dx,dy){
    for(let j=0;j<height;j++){
      const a=j*dy
      let sum=0
      for(let i=0;i<radius;i++)sum+=input[a+i*dx]
      for(let i=0;i<width;i++){
        if(i+radius<width)sum+=input[a+(i+radius)*dx]
        if(i>radius)sum-=input[a+(i-radius-1)*dx]
        output[a+i*dx]=sum/(2*radius+1)
      }
    }
  }
  for(let n=0;n<3;n++){
    sweep(source,dst,cols,rows,1,cols)
    sweep(dst,source,rows,cols,cols,1)
  }
}
function sample(a,x,y){
  const u=(x-left)/pitch,v=(y-bottom)/pitch
  if(u<0||u>=cols-1||v<0||v>=rows-1)return 0
  const i=Math.floor(u),j=Math.floor(v),t=u-i,k=i+j*cols
  const lo=a[k]*(1-t)+a[k+1]*t,hi=a[k+cols]*(1-t)+a[k+cols+1]*t
  return lo+(hi-lo)*(v-j)
}
const fields=new WeakMap()
export function dusk(env){
  if(fields.has(env))return fields.get(env)
  const close=new Float32Array(cols*rows),depth=new Float32Array(cols*rows)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=i*pitch+left,y=j*pitch+bottom,k=i+cols*j
    if(!env.inside(x,y))continue
    close[k]=1
    depth[k]=env.depth(x,y,.62)
  }
  // Keep the high-frequency falloff separate from the wider penumbra.
  // Both are continuous across the edge of the depth atlas.
  const broad=close.slice(),rim=close.slice()
  blur(rim,4)
  blur(close,8)
  blur(depth,8)
  blur(broad,17)
  const elevation=(x,y)=>sample(depth,x,y)*.86/(.18+sample(close,x,y))+.013
  function light(x,y){
    const mass=sample(close,x,y),aura=sample(broad,x,y)
    const raw=.48*mass**1.55+.52*aura**1.28
    // Break the orthogonal grid up into islands of light and dark.
    const texture=.78+.16*Math.cos(51*x+36*y+Math.sin(y*18)*2.1)+.14*Math.sin(x*92-74*y)+.069*Math.sin(199*x+102*y)
    return raw*texture
  }
  function radiance(x,y){
    return .57*sample(rim,x,y)+.28*sample(close,x,y)+.15*sample(broad,x,y)
  }
  // Same exposure curve as the street plan. Broad light keeps small
  // structures visible in the outskirts without outlining the skin.
  function shade(x,y){
    const value=Math.max(0,light(x,y))
    const t=Math.max(0,Math.min(1,(value-.004)/.057))
    return Math.min(1,.64*value+.49*Math.sqrt(value)*t*t*(3-2*t))
  }
  const field={elevation,light,radiance,shade}
  fields.set(env,field)
  return field
}
