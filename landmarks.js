import * as T from 'three'

// Small period landmarks that tell one country from the next. They are built
// from shared shapes, so a road section only adds a handful of draw calls.
const mat=(color,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
const plaster=mat(0xf1ede2),stone=mat(0xb9ab92,.95),darkStone=mat(0x7d7b73,.97),brick=mat(0x8d4b36),tile=mat(0xa9573a),slate=mat(0x454a52)
const blue=mat(0x2b5f9e,.5),lead=mat(0x7f8f98,.45,.5),copper=mat(0x6c9a86,.6,.3),timber=mat(0x4d3526),thatch=mat(0x6d5b40,1),red=mat(0xb3221c,.4),glass=mat(0x29353c,.2,.4)
const post=new T.CylinderGeometry(1,1,1,20),taper=new T.CylinderGeometry(.66,1,1,16),spike=new T.ConeGeometry(1,1,20),pyramid=new T.ConeGeometry(Math.SQRT1_2,1,4).rotateY(Math.PI/4)
const dome=new T.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2)

function merge(parts){
 const position=[],normal=[],uv=[],index=[]
 for(const g of parts){
  const n=position.length/3
  position.push(...g.attributes.position.array);normal.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array)
  index.push(...[...g.index.array].map(i=>i+n))
 }
 const out=new T.BufferGeometry()
 out.setAttribute('position',new T.Float32BufferAttribute(position,3));out.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.setIndex(index)
 return out
}
// Four lattice sails, 8.4 metres long, turning about the z axis.
const sails=merge([0,1,2,3].flatMap(i=>{
 const turn=g=>g.rotateZ(i*Math.PI/2)
 return [
  turn(new T.BoxGeometry(.2,8.4,.16).translate(0,4.2,0)),
  turn(new T.BoxGeometry(.07,6.9,.07).translate(1.5,4.9,.03)),
  ...Array.from({length:12},(_,k)=>turn(new T.BoxGeometry(1.6,.06,.06).translate(.75,1.5+k*.62,.03)))
 ]
}))
function spin(block,pos,yaw){
 const mesh=new T.Mesh(sails,timber),start=performance.now()
 const base=new T.Matrix4().makeRotationY(yaw).setPosition(pos),roll=new T.Matrix4()
 // The section freezes its children from position and rotation.
 mesh.position.copy(pos);mesh.rotation.y=yaw;mesh.castShadow=true
 // The road section is static, so only the drawn matrix turns.
 mesh.onBeforeRender=()=>{mesh.matrixWorld.multiplyMatrices(base,roll.makeRotationZ((performance.now()-start)*.00065))}
 block.add(mesh)
}

export function landmarks({s,block,rock,place,direction,instance,cube,gable,rnd,clear}){
 // A local frame beside the road: a along the verge, u up, b away from it.
 function site(d,x){
  const origin=place(d,x),dir=direction(d),yaw=Math.atan2(dir.x,dir.z),side=Math.sign(x)
  const put=(geo,m,a,u,b,w,h,l,turn=0)=>instance(geo,m,new T.Vector3(b*side,u,a).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(origin),w,h,l,yaw+turn)
  return {put,origin,yaw,side}
 }
 const body=(put,m,w,h,l,roof,rise)=>{
  put(cube,m,0,h/2-.6,0,w,h+1.2,l);put(gable,roof,0,h,0,w+.5,rise,l+.5)
 }
 function windmill(d,x){
  const {put,origin,yaw,side}=site(d,x)
  put(post,brick,0,1.4,0,3.7,3.6,3.7);put(taper,thatch,0,7.2,0,3.5,8.2,3.5)
  put(post,plaster,0,3.3,0,4.3,.2,4.3);put(dome,timber,0,11.2,0,2.4,2.1,2.4)
  put(cube,plaster,0,1.5,-3.65,.16,2.1,1.1);put(cube,glass,0,6.2,-2.9,.5,.9,.7)
  const hub=new T.Vector3(-side*2.75,11.7,0).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(origin)
  put(cube,timber,0,11.7,-1.7,2.2,.34,.34)
  spin(block,hub,yaw+Math.PI/2)
 }
 function mosque(d,x,ottoman){
  const {put}=site(d,x)
  put(cube,ottoman?stone:plaster,0,2.3,0,8.6,5.8,8.6);put(cube,lead,0,5.3,0,9,.24,9)
  put(post,ottoman?stone:plaster,0,5.8,0,3.7,1.1,3.7);put(dome,lead,0,6.3,0,3.9,3.1,3.9);put(spike,lead,0,9.9,0,.12,1.2,.12)
  for(const a of [-2.6,0,2.6]){put(cube,glass,a,2.6,-4.32,.1,1.7,.9);put(dome,lead,a,4.1,-5.6,1.25,.8,1.25);put(post,plaster,a+1.3,2,-6.6,.13,4,.13)}
  put(cube,stone,0,4.05,-5.6,2.7,.16,8.2)
  const a=5.6,b=-3.2
  put(post,stone,a,2.5,b,1.05,6,1.05);put(post,plaster,a,10.5,b,.66,10.5,.66)
  put(post,stone,a,13.4,b,1.12,.5,1.12);put(post,plaster,a,16.8,b,.56,3.1,.56);put(spike,lead,a,20.1,b,.72,3.6,.72)
 }
 function chapel(d,x){
  const {put}=site(d,x)
  body(put,plaster,5,3.6,7,plaster,1)
  put(post,plaster,0,4.6,0,1.9,1.5,1.9);put(dome,blue,0,5.3,0,2.05,1.9,2.05);put(cube,plaster,0,7.8,0,.1,1.1,.1);put(cube,plaster,0,7.9,0,.1,.1,.6)
  put(cube,blue,0,1.3,-2.55,.12,2.5,1.2)
  put(cube,plaster,3.3,4.9,0,1.9,2.9,.5);put(dome,blue,3.3,6.3,0,.95,.6,.3);put(cube,glass,3.3,5.1,0,.8,1.2,.56)
  put(cube,plaster,0,.3,-4.4,.4,1,11)
 }
 function church(d,x,{wall,roof,tower,cap,height=14,wide=3.2}){
  const {put}=site(d,x)
  body(put,wall,6.4,6,11,roof,3.4)
  for(const a of [-3.4,0,3.4])put(cube,glass,a,3.3,-3.24,.1,2.5,.9)
  const a=7
  put(cube,tower,a,height/2-.6,0,wide,height+1.2,wide);put(cube,stone,a,height*.72,0,wide+.24,.24,wide+.24);put(cube,stone,a,height,0,wide+.4,.3,wide+.4)
  put(cube,glass,a,height*.86,-wide/2-.02,.1,1.7,.9)
  if(cap==='onion'){put(post,copper,a,height+.6,0,1.35,1,1.35);put(dome,copper,a,height+1,0,1.6,1.9,1.6);put(spike,copper,a,height+4,0,.5,2.8,.5)}
  else put(pyramid,cap==='slate'?slate:tile,a,height+(cap==='slate'?3.4:1.6),0,wide+.5,cap==='slate'?6.6:3.1,wide+.5)
 }
 function phoneBox(d,x){
  const {put}=site(d,x)
  put(cube,red,0,1.2,0,.9,2.4,.9);put(dome,red,0,2.4,0,.5,.2,.5)
  for(const [a,b,w,l] of [[0,-.46,.02,.62],[.46,0,.62,.02],[-.46,0,.62,.02]])put(cube,glass,a,1.3,b,w,1.7,l)
 }
 function well(d,x){
  // The sweep well of the Hungarian plain.
  const {put}=site(d,x)
  put(post,plaster,0,.4,0,.9,1.1,.9);put(cube,timber,4.2,2.6,0,.24,5.4,.24)
  put(cube,timber,2.2,5.1,0,.13,.13,8.6);put(cube,timber,0,3,0,.05,4.2,.05);put(cube,darkStone,6.3,4.9,0,.5,.6,.6)
 }
 const {code}=s,free=side=>clear(side)
 if(code==='GB'&&!s.forest&&!s.tunnel&&!s.bridge){
  // Dry stone walls run along the lanes.
  for(const side of [-1,1])if(free(side)&&!s.village)for(let d=12;d<468;d+=4){
   const {put}=site(d,side*6.3);put(cube,rock,0,.24,0,.46,1.05+rnd(d+side)*.18,4.15)
  }
 }
 if(!free(1))return
 if(s.village){
  if(s.tunnel)return
  const d=232,x=17.5
  if(code==='TR')mosque(d,x,true)
  else if(code==='BA')mosque(d,x,false)
  else if(code==='GR')chapel(d,x)
  else if(code==='HR')church(d,x,{wall:stone,roof:tile,tower:stone,cap:'tile',height:17})
  else if(code==='HU')church(d,x,{wall:plaster,roof:tile,tower:plaster,cap:'onion',height:13})
  else if(code==='BE')church(d,x,{wall:darkStone,roof:slate,tower:darkStone,cap:'slate',height:15,wide:3.8})
  else if(code==='GB'){church(d,x,{wall:stone,roof:slate,tower:stone,cap:'slate',height:10,wide:4});phoneBox(252,5.5)}
  else if(code==='NL'){church(d,x,{wall:brick,roof:slate,tower:brick,cap:'slate',height:14});windmill(452,19)}
  return
 }
 if(s.forest||s.tunnel||s.bridge||s.pass)return
 const spot=s.motorway?34:24
 if(code==='NL')for(const d of s.meadow?[92,236,380]:[150,340])windmill(d,spot+4+rnd(d)*9)
 else if(code==='HU'&&!s.motorway)for(const d of [130,330])well(d,-11-rnd(d)*3)
 else if(code==='GR'&&rnd(7)>.35)chapel(170+rnd(3)*140,spot)
 else if(code==='HR'&&s.coast&&rnd(7)>.35)church(170+rnd(3)*140,spot,{wall:stone,roof:tile,tower:stone,cap:'tile',height:15})
 else if(code==='BE'&&s.meadow)church(240,spot+8,{wall:brick,roof:slate,tower:brick,cap:'slate',height:14})
 else if(code==='TR'&&s.coast&&rnd(7)>.55)mosque(180+rnd(3)*120,spot+3,true)
}
