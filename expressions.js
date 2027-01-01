import * as T from 'three'

// Bind-space landmarks in millimetres. Each portrait is projected in the
// original head's coordinate frame, before skinning turns the head.
const profiles={
 adam:    [1000,1726,0,0,32,-5,-5,82],
 carla:   [10,1616,0,0,31.5,-2,-3,75],
 claudia: [10,1708,0,0,31,1,1,85],
 dennis:  [1000,1700,.4,50,31.5,4,-4,150]
}
const vertex= `
 vec3 mm=position*headSpace.x;
 float cs=cos(headSpace.z),sn=sin(headSpace.z);
 vPortrait=vec3(mm.x*cs+mm.z*sn-headSpace.w,mm.y-headSpace.y,mm.z*cs-mm.x*sn);
 vec2 eye=vec2(abs(vPortrait.x)-landmarks.x,vPortrait.y-(vPortrait.x<0.?landmarks.y:landmarks.z));
 float front=smoothstep(landmarks.w-10.,landmarks.w+5.,vPortrait.z);
 float brow=1.-smoothstep(3.,22.,length((eye-vec2(-2.,18.))*vec2(.65,1.)));
 float cheek=1.-smoothstep(0.,30.,length(eye-vec2(0.,-23.)));
 float lip=1.-smoothstep(0.,22.,length(eye-vec2(-7.,-63.)));
 transformed.y+=front*(brow*expression.z*(1.+.12*sign(vPortrait.x))+cheek*(.48*expression.x+.6*expression.w)+lip*expression.w)/headSpace.x;
`
const fragment= `
 vec2 pt=vPortrait.xy;
 // A short, irregular transition from bare skin into Adam's full beard.
 if(headSpace.y==1726. && vPortrait.z>32.){
  float z=vPortrait.z;
  float line=max(-61.,13.-.658*z)+max(0.,54.-z)*1.6;
  float band=smoothstep(29.,47.,abs(pt.x))*smoothstep(34.,46.,z);
  vec2 cell=floor(vec2(pt.x*.62+z,pt.y-.48*z)*1.9);
  float grain=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
  float shade=band*(1.-smoothstep(-2.,12.,pt.y-line+grain*3.));
  diffuseColor.rgb*=1.-shade*(.31+.52*grain);
 }
 float coverage=(1.-smoothstep(53.,68.,abs(pt.x)))*(1.-smoothstep(34.,50.,abs(pt.y+5.)))*smoothstep(landmarks.w-10.,landmarks.w+5.,vPortrait.z);
 if(coverage>0.){
  float side=sign(pt.x);
  vec2 e=vec2(abs(pt.x)-landmarks.x,pt.y-(pt.x<0.?landmarks.y:landmarks.z));
  float mask=1.-smoothstep(.72,1.2,length(e/vec2(19.,11.)));
  float blink=expression.x;
  float iris=1.-smoothstep(.55,1.1,length(e/vec2(12.,5.5)));
  vec2 samplePt=pt-vec2(expression.y,.18*abs(expression.y))*iris;
  vec2 texel=vec2(256.,200.)/512.;
  vec2 pixel=vec2(3.,-3.)/512.;
  vec3 skin=texture2D(portraitMap,texel+samplePt*pixel).rgb;
  if(mask>0.){
   float line=6.-9.8*blink+.009*e.x*e.x;
   float lid=mask*smoothstep(line-1.6,line+.1,e.y)*smoothstep(.0,.32,blink);
   vec2 lidPt=pt+vec2(0.,max(0.,8.-.68*e.y));
   vec3 tint=texture2D(portraitMap,texel+lidPt*pixel,2.4).rgb;
   float lower=mask*smoothstep(.72,1.,blink)*(1.-smoothstep(line-.7,line+.4,e.y));
   vec2 lowerPt=pt-vec2(0.,max(0.,8.+.7*e.y));
   skin=mix(skin,texture2D(portraitMap,texel+lowerPt*pixel,1.8).rgb,lower);
   skin=mix(skin,tint,lid);
   float lash=(1.-smoothstep(.12,1.02,abs(e.y-line)))*mask*blink;
   skin*=1.-.85*lash;
   vec2 glint=vec2(side*e.x-expression.y-1.6,e.y-1.45);
   skin+=vec3(.39,.42,.46)*exp(-dot(glint,glint)*1.8)*(1.-blink);
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,skin,coverage);
 }
`

export async function expressions(scene,id){
 const profile=profiles[id]
 if(!profile)return
 const file=id==='adam'?'adam-natural':id+'-face'
 const map=await new T.TextureLoader().loadAsync('./assets/people/'+file+'.webp')
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const pose=new T.Vector4(0,0,0,0)
 const uniforms={portraitMap:{value:map},expression:{value:pose},
  headSpace:{value:new T.Vector4(...profile.slice(0,4))},landmarks:{value:new T.Vector4(...profile.slice(4))}}
 scene.traverse(o=>{
  if(!o.isMesh||!/^Wolf3D_(Eye|Skin)$|^Suit$|^rp_(carla|claudia)/.test(o.material.name))return
  const m=o.material
  m.customProgramCacheKey=()=> 'driver-portrait-1'
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   const shared='varying vec3 vPortrait; uniform vec4 expression,landmarks;\n'
   shader.vertexShader=shared+'uniform vec4 headSpace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex)
   shader.fragmentShader=shared+'uniform vec4 headSpace; uniform sampler2D portraitMap;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+fragment)
  }
 })
 let clock=0,next=1+Math.random()*3,shift=0,look=0,focus=0
 return (dt,turn)=>{
  clock+=dt
  const phase=clock-next
  if(phase>.21)next=clock+2.6+Math.random()*4.1
  if(clock>=shift){shift=clock+.7+Math.random()*2;focus=(Math.random()-.5)*1.35}
  look+=(T.MathUtils.clamp(turn*2.7+focus,-2.8,2.8)-look)*(1-Math.exp(-22*dt))
  const blink=T.MathUtils.smoothstep(phase,0,.074)*(1-T.MathUtils.smoothstep(phase,.095,.21))
  pose.set(blink,look,.45*Math.sin(clock*1.41)+.29*Math.sin(clock*.53)-.55*blink,
   .6*Math.sin(clock*.66)+.22*Math.sin(clock*1.76))
 }
}
