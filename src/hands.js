// The metacarpals fan out in the palm. The thumb leaves its plane early,
// and the last phalanx of each finger curves forward by a different amount.
// Landmarks in millimetres from cross sections of the atlas, thumb to pinky.
const digits=[
  [[282,852],[298,846],[308,834],[315,819],[320,807],[324,800]],
  [[279,835],[286,807],[294,784],[302,763],[307,750],[311,742]],
  [[265,830],[268,800],[271,777],[274,757],[276,746],[278,733]],
  [[251,832],[247,805],[248,780],[249,760],[250,749],[251,744]],
  [[242,837],[232,814],[228,789],[225,775],[223,765],[222,758]]
]

export function handPaths(env,s){
  function joint([across,height]){
    const x=s*across/1000,y=height/1000
    return [x,y,env.depth(x,y,.57)]
  }
  const wrist=joint([255,895]),palm=joint([263,854])
  const outer=joint([276,847]),inner=joint([251,843])
  const fingers=digits.map(row=>row.map(joint))
  // Follow the palmar arch before splitting. A narrower branch closes each
  // fingertip circuit on the deep side of the finger.
  fingers[0].unshift(outer)
  fingers[1].unshift(outer)
  fingers[2].unshift(palm)
  fingers[3].unshift(inner)
  fingers[4].unshift(inner)
  const returns=fingers.map(digit=>{
    const route=[digit.at(-1)]
    for(let i=digit.length-2;i>0;i--){
      const [x,y]=digit[i]
      const dx=s*(i===digit.length-2?.0014:.0021)
      route.push([x-dx,y,env.depth(x-dx,y,.33)])
    }
    route.push(palm)
    return route
  })
  return {wrist,palm,outer,inner,fingers,returns}
}
