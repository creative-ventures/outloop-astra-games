import {heartOrigin} from './physiology.js'

// Project the survey on the horizontal plane through the arterial origin.
// Zoom and pan use the shared camera. Its ray through the heart still lands
// on that point. On orbit the buildings regain their perspective relief.
export const surveyGLSL=`
  vec4 survey(vec3 p){
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);
    vec3 axis=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
    float overhead=axis.z>0.?1.-smoothstep(0.,.55,length(axis.xy)):0.;
    if(overhead==0.)return clip;
    float height=max(.09,(cameraPosition.z-${heartOrigin[2]})/axis.z);
    vec2 nadir=cameraPosition.xy-height*axis.xy;
    vec4 plan=projectionMatrix*vec4(p.xy-nadir,-height,1.);
    plan.z=clip.z*(plan.w/max(.001,clip.w));
    return mix(clip,plan,overhead);
  }
`
