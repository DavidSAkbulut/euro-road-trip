import * as T from 'three'

// Rear lamps that light up inside each model's own lenses. Positions are metres on
// the right-hand side, seen from behind: [shape, x, y, half width, half height, lean].
// 'e' is an ellipse, 'r' a rounded rectangle. `red` cars flash their indicators in the
// brake lamp itself; `lens` colours glass that the model left grey.
const e='e',r='r'
const table={
 3:{brake:[[r,.58,.685,.11,.03]],turn:[[r,.745,.685,.05,.03]]},
 4:{turn:[[e,.768,.879,.036,.036]]},
 5:{brake:[[e,.772,.65,.058,.081]],red:true},
 6:{brake:[[e,.883,.755,.062,.072]],red:true},
 7:{brake:[[r,.4335,.565,.071,.042]],turn:[[r,.549,.565,.044,.042]]},
 8:{brake:[[r,.345,.556,.064,.037]],turn:[[r,.345,.613,.064,.018]],lens:true},
 9:{brake:[[r,.495,.651,.03,.072],[r,.5965,.651,.03,.072],[r,.6955,.651,.03,.072]],red:true},
 10:{brake:[[r,.613,.7015,.095,.036],[r,.415,.7015,.09,.036]],turn:[[r,.613,.7015,.095,.036]],red:true,lens:true},
 11:{brake:[[r,.595,.367,.05,.023]],turn:[[r,.4985,.367,.036,.023]]},
 12:{brake:[[e,.568,.53,.046,.076]],red:true},
 13:{brake:[[e,.5596,.59,.037,.037]],turn:[[e,.448,.59,.037,.037]]},
 14:{brake:[[e,.612,.64,.06,.06]],turn:[[r,.612,.675,.04,.016]],lens:true},
 15:{brake:[[r,.674,.641,.05,.024]],turn:[[r,.768,.641,.043,.024]]},
 16:{brake:[[e,.565,.748,.043,.043],[e,.67,.748,.043,.043]],turn:[[e,.456,.748,.04,.04]],lens:true},
 17:{brake:[[r,.559,.51,.034,.055]],turn:[[r,.559,.592,.034,.027]]},
 18:{brake:[[r,.735,.7057,.112,.052]],red:true},
 19:{brake:[[e,.545,.551,.034,.034]],turn:[[e,.545,.6295,.034,.034]]},
 20:{brake:[[e,.793,.806,.037,.037],[e,.884,.806,.037,.037]],turn:[[e,.884,.806,.037,.037]],red:true},
 21:{brake:[[r,.448,.612,.066,.04]],turn:[[r,.5927,.612,.066,.04]]},
 22:{brake:[[e,.59,.626,.028,.078]],red:true},
 23:{brake:[[e,.515,.513,.036,.036]],turn:[[e,.515,.596,.037,.037]]},
 24:{brake:[[r,.7825,.8685,.036,.14,-.18]],turn:[[r,.8155,.688,.036,.045,-.1]]},
 25:{brake:[[r,.5406,.673,.026,.06],[r,.6,.673,.026,.06],[r,.6574,.673,.026,.06]],red:true},
 26:{brake:[[r,.46,.488,.038,.036]],turn:[[r,.46,.5606,.038,.028]]},
 27:{brake:[[r,.496,.7135,.055,.05]],turn:[[r,.6025,.7135,.05,.05]]},
 28:{brake:[[r,.452,.555,.05,.038]],turn:[[r,.5536,.555,.045,.038]]},
 29:{brake:[[r,.682,.655,.048,.085]],turn:[[r,.682,.775,.04,.032]]},
 30:{brake:[[e,.797,.6346,.045,.045]],red:true},
 31:{brake:[[e,.8076,.925,.05,.065]],red:true},
 32:{brake:[[e,.8537,.8396,.032,.125,.5]],red:true},
 33:{brake:[[r,.475,.652,.15,.032]],turn:[[r,.525,.572,.102,.026]]},
 34:{brake:[[r,.62,.695,.17,.016]],turn:[[r,.6,.728,.14,.01]]},
 35:{brake:[[e,.793,.806,.037,.037],[e,.884,.806,.037,.037]],turn:[[e,.884,.806,.037,.037]],red:true},
 36:{brake:[[r,.512,.658,.055,.040],[r,.393,.620,.058,.078],[r,.628,.620,.055,.078]],turn:[[r,.735,.620,.050,.078]]}
}
const RED=new T.Color(1,.022,.008),AMBER=new T.Color(1,.2,0)
const MAX=3
const mask=`
 uniform vec4 uShape[${MAX}];uniform vec2 uKind[${MAX}];uniform int uCount;varying vec3 vRear;
 float lampMask(out float core){
  float best=0.;core=0.;
  for(int i=0;i<${MAX};i++){
   if(i>=uCount)break;
   vec2 q=vec2(abs(vRear.x),vRear.y)-uShape[i].xy;q.x-=uKind[i].y*q.y;
   vec2 half_=uShape[i].zw;float soft=.0035,m;
   if(uKind[i].x<.5)m=1.-smoothstep(1.-soft*2./min(half_.x,half_.y),1.,length(q/half_));
   else{vec2 a=abs(q)-half_+.008;m=1.-smoothstep(-soft,0.,length(max(a,0.))+min(max(a.x,a.y),0.)-.008);}
   if(m>best){best=m;core=exp(-dot(q/half_,q/half_)*1.9);}
  }
  return best;
 }`
function uniforms(shapes){
 const pad=Array.from({length:MAX},(_,i)=>shapes[i]??shapes[0])
 return {uShape:{value:pad.map(([,x,y,w,h])=>new T.Vector4(x,y,w,h))},uKind:{value:pad.map(([k,,,,,lean=0])=>new T.Vector2(k===r?1:0,lean))},uCount:{value:shapes.length}}
}
function glow(shapes,color){
 const power={value:0}
 const m=new T.ShaderMaterial({
  uniforms:{...uniforms(shapes),uColor:{value:color},uPower:power},
  vertexShader:'varying vec3 vRear;void main(){vRear=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 uColor;uniform float uPower;${mask}
   void main(){
    float core,m=lampMask(core);if(m<.01)discard;
    // Fine ribs of the moulded lens, a bulb glowing behind them.
    float ribs=.86+.14*sin(vRear.y*900.);
    vec3 c=uColor*(.5+1.1*core)*ribs+vec3(.5,.2,.08)*pow(core,7.)*.4*uPower;
    gl_FragColor=vec4(c*uPower*m,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6
 })
 m.visible=false
 // The game sets emissiveIntensity on every lamp: above 1 is braking, a trace is the tail light.
 Object.defineProperty(m,'emissiveIntensity',{get:()=>power.value,set(v){power.value=v>1?1:Math.max(0,(v-.05)*5);m.visible=power.value>.01}})
 return m
}
function lens(shapes,color){
 const m=new T.MeshStandardMaterial({color,roughness:.22,metalness:.05,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms(shapes))
  shader.vertexShader='varying vec3 vRear;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRear=position;')
  shader.fragmentShader=mask+'\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat core,lm=lampMask(core);if(lm<.01)discard;diffuseColor.a=lm*.9;diffuseColor.rgb*=.8+.2*sin(vRear.y*900.);')
 }
 m.customProgramCacheKey=()=>'rear-lens'
 return m
}
// Copies the triangles of the bodywork behind the given shapes, in body coordinates.
function skin(body,shapes,length){
 const reach=new T.Box2()
 for(const [,x,y,w,h,lean=0] of shapes){const wide=w+Math.abs(lean)*h;reach.expandByPoint(new T.Vector2(x-wide,y-h));reach.expandByPoint(new T.Vector2(x+wide,y+h))}
 reach.expandByScalar(.004)
 const sides=[[],[]],inverse=body.matrixWorld.clone().invert(),matrix=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),u=new T.Vector3(),box=new T.Box3()
 const back=length/2-1
 body.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!o.visible||o.userData.lamp)return
  const g=o.geometry,pos=g.attributes.position
  if(!pos)return
  matrix.multiplyMatrices(inverse,o.matrixWorld)
  if(!g.boundingBox)g.computeBoundingBox()
  box.copy(g.boundingBox).applyMatrix4(matrix)
  if(box.max.z<back||box.max.y<reach.min.y||box.min.y>reach.max.y)return
  const index=g.index,count=index?index.count:pos.count,at=i=>index?index.getX(i):i
  for(let i=0;i+2<count;i+=3){
   a.fromBufferAttribute(pos,at(i)).applyMatrix4(matrix)
   if(a.z<back-.4)continue
   b.fromBufferAttribute(pos,at(i+1)).applyMatrix4(matrix);c.fromBufferAttribute(pos,at(i+2)).applyMatrix4(matrix)
   if(Math.max(a.y,b.y,c.y)<reach.min.y||Math.min(a.y,b.y,c.y)>reach.max.y)continue
   n.copy(b).sub(a).cross(u.copy(c).sub(a))
   if(Math.abs(n.z)<.08*n.length())continue
   if(n.z<0)n.negate()
   n.normalize()
   for(const side of [-1,1]){
    const lo=Math.min(a.x*side,b.x*side,c.x*side),hi=Math.max(a.x*side,b.x*side,c.x*side)
    if(hi<reach.min.x||lo>reach.max.x)continue
    for(const p of [a,b,c])sides[side<0?0:1].push(p.x,p.y,p.z,n.x,n.y,n.z)
   }
  }
 })
 return sides
}
function mesh(data,material){
 const g=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(new Float32Array(data),6)
 g.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));g.setAttribute('normal',new T.InterleavedBufferAttribute(buffer,3,3))
 const m=new T.Mesh(g,material);m.userData.lamp=true;m.castShadow=false;m.renderOrder=4
 return m
}
export function rigLamps(body,id,length){
 const spec=table[id],brakes=[],signals=[]
 if(!spec)return {brakes,signals}
 body.updateMatrixWorld(true)
 const turn=spec.turn??spec.brake,tint=spec.red?RED:AMBER
 if(spec.brake){
  const rear=skin(body,spec.brake,length).flat()
  if(spec.lens)body.add(mesh(rear,lens(spec.brake,0x8c0605)))
  const m=glow(spec.brake,RED);body.add(mesh(rear,m));brakes.push(m)
 }
 const [left,right]=skin(body,turn,length)
 if(spec.lens&&!spec.red)body.add(mesh([...left,...right],lens(turn,0xa04404)))
 for(const data of [left,right]){const s=mesh(data,glow(turn,tint));s.visible=false;body.add(s);signals.push(s)}
 return {brakes,signals}
}
