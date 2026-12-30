// The arterial origin also anchors the city centre, Sun and central cluster.
export const heartOrigin=Object.freeze([.031,1.309,.047])

// One phase convention for the heart mesh, organ lighting and all branches.
// A beat leaves the ventricle at phase zero and has a weaker second crest.
export const rate=1.12
export const delayPerMetre=1.78
export const beatGLSL=`
  float heartbeat(float t,float distanceFromHeart){
    float f=fract(t*${rate}+.19-distanceFromHeart*${delayPerMetre});
    float first=(f-.22)*10.,echo=(f-.405)*16.;
    return exp(-first*first)+.38*exp(-echo*echo);
  }`
// Both luminous passes meet under the clavicles. Keep the lung detail
// visible even when the crest passes through several overlapping branches.
export const clavicleGLSL=`
  float clavicleGain(vec3 p,vec2 micro){
    float d=length(vec2(p.x,(p.y-1.403)*2.1));
    return 1.-dot(micro,vec2(.58,.42))*(1.-smoothstep(.068,.206,d));
  }`
export function pulse(time,distance=0){
  const cycle=time*rate+.19-distance*delayPerMetre
  const f=cycle-Math.floor(cycle)
  return Math.exp(-((f-.22)**2)*100)+.38*Math.exp(-((f-.405)**2)*256)
}

// The atlas surfaces and their homologous regions use the same pigment.
export const palette={
  brain:0x85e908,airways:0x0bead1,lungs:0x1162ff,liver:0xffac00,kidneys:0xff7804,
  stomach:0x15fc73,spleen:0x00d7b6,pancreas:0xffad00,bladder:0x02cfe7,
  bowel:0x095bff,heart:0xff3901
}
// Radii are in model metres. A soft field also reaches nearby routes on
// the raised map where z is displaced from the internal organ surface.
const zones=[
  ['brain',0,1.646,-.02,.087,.078,.115],
  ['airways',0,1.425,.0,.024,.094,.047],
  ['lungs',-.073,1.322,0,.077,.124,.115],
  ['lungs',.081,1.331,-.01,.066,.119,.096],
  ['liver',-.049,1.184,.048,.095,.082,.093],
  ['bowel',0,1.005,.046,.128,.145,.096],
  ['bladder',0,.856,.033,.053,.069,.086],
  ['pancreas',.006,1.118,.01,.062,.032,.069],
  ['stomach',.065,1.189,.048,.061,.068,.084],
  ['spleen',.094,1.155,-.01,.036,.048,.065],
  ['kidneys',.062,1.111,-.02,.045,.066,.074],
  ['kidneys',-.06,1.097,-.015,.043,.063,.078],
  ['heart',.033,1.306,.041,.067,.067,.089]
]
export function region(x,y,z){
  let key=null,best=1
  for(const [name,cx,cy,cz,rx,ry,rz] of zones){
    if(Math.abs(y-cy)>ry)continue
    const d=((x-cx)/rx)**2+((y-cy)/ry)**2+(z==null?0:.45*((z-cz)/rz)**2)
    if(d<best){key=name;best=d}
  }
  return key
}
export function localColor(p,base=0xf5f3ed){
  return palette[region(p.x,p.y,p.z)]??base
}
