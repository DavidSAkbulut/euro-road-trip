import * as T from 'three'
import {steady} from './quality.js'
import {ownBody} from './firstperson.js'
import {expressions} from './expressions.js'
import {groomAdam} from './groom.js'

// The five people who can drive. Whatever skeleton a model came with, it is
// posed through the positions of its joints: seated, hands on the turning wheel.
export const people=[
 {id:'adam',name:'Adam',note:'Smart casual',height:1.80,skin:'#c98d6e',shirt:'#6f9fd8',hair:'#2b211c'},
 {id:'officer',name:'Viktor',note:'The chauffeur',height:1.80,skin:'#d9a98a',shirt:'#e9ecf2',hair:'#1d2b52'},
 {id:'dennis',name:'Dennis',note:'Grey suit',height:1.84,skin:'#e3b294',shirt:'#3a363a',hair:'#a58a6c'},
 {id:'carla',name:'Carla',note:'Black blazer',height:1.72,skin:'#8a5a43',shirt:'#18181a',hair:'#17120f'},
 {id:'claudia',name:'Claudia',note:'White blouse',height:1.74,skin:'#e6bba2',shirt:'#f0ecea',hair:'#d9c4a0'}
]
const FINGERS=['Thumb','Index','Middle','Ring','Pinky'],SIDES=['Left','Right']
// Canonical name -> how the three skeleton families spell it.
const names=(()=>{
 const t={Hips:/^(Hips|hip_\d+)/,Spine:/^(Spine(_\d+)?$|spine_01)/,Chest:/^(Chest|Spine2|spine_03)/,Neck:/^(Neck|neck)/,Head:/^(Head(_\d+)?$|head_0)/,EyeL:/^(LeftEye|eye_l)/,EyeR:/^(RightEye|eye_r)/}
 for(const s of SIDES){
  const k=s[0].toLowerCase()
  Object.assign(t,{[s+'Arm']:RegExp(`^(${s}Arm|upperarm_${k}_)`),[s+'ForeArm']:RegExp(`^(${s}ForeArm|lowerarm_${k}_)`),[s+'Hand']:RegExp(`^(${s}Hand(_\\d+)?$|hand_${k}_)`),
   [s+'UpLeg']:RegExp(`^(${s}UpLeg|upperleg_${k}_)`),[s+'Leg']:RegExp(`^(${s}Leg|lowerleg_${k}_)`),[s+'Foot']:RegExp(`^(${s}Foot|foot_${k}_)`)})
  for(const f of FINGERS)for(const n of [1,2,3])t[s+f+n]=RegExp(`^(${s}Hand${f}${n}|${f.toLowerCase()}_0${n}_${k}_)`)
 }
 return t
})()
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const q0=new T.Quaternion(),q1=new T.Quaternion(),a0=V(),a1=V(),UP=V(0,1,0)
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))

// Wheel positions of the two cars whose own steering wheel is a separate part.
const wheels={4:{x:-.345,y:.795,z:-.375,r:.175,tilt:.42},5:{x:-.356,y:.905,z:-.055,r:.195,tilt:.25}}
// On a low wheel the hands rest higher up the rim, where the driver sees them.
const holds={5:.68,6:.62}
// How a hand lies on the rim: metres outwards and towards the driver, how far the
// palm reaches over it, the direction of the fingers and the curl of their joints.
const GRIP={out:.025,axis:-.009,reach:1,fa:.78,fu:.62,fo:-.04,pa:.05,curl:[.94,1.18,.72]}
const BENT=.92
const DEFAULT_EYE=[-.34,1.04,-.24]

// These two converted scans had jacket and collar vertices bound to the hips.
// Paint continuous weights in bind space, including across split UV seams.
function fitClothes(mesh,id){
 const uniform=id==='officer'&&mesh.material.name==='Uniform'
 if(!uniform&&!(id==='dennis'&&/^(Suit|Lining)$/.test(mesh.material.name)))return
 const {position,skinWeight,skinIndex}=mesh.geometry.attributes
 const joints=Object.fromEntries(mesh.skeleton.bones.map((b,i)=>[b.name,i]))
 const smooth=T.MathUtils.smoothstep
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),w=Math.abs(x)
  if(y<1.04)continue
  const side=x>0?'Left':'Right'
  let a,b,c,u,v
  if(uniform&&w>.14&&y>1.25){
   a='Chest';b=side+'Arm';c=side+'ForeArm'
   u=smooth(w,.14,.29)*smooth(y,1.25,1.34)
   v=smooth(w,.415,.526)
  }else if(y>1.34){
   a='Chest';b='Neck';c='Head'
   const h=y-(uniform?0:.052)
   u=smooth(h,1.46,1.545)*(1-smooth(w,.075,.14))
   v=smooth(h,1.515,1.586)
   if(h>1.57)u=Math.max(u,smooth(h,1.57,1.60))
  }else{
   a='Hips';b='Spine';c='Chest'
   u=smooth(y,1.04,1.18);v=smooth(y,1.14,1.31)
  }
  skinIndex.setXYZW(i,joints[a],joints[b],joints[c],0)
  skinWeight.setXYZW(i,1-u,u*(1-v),u*v,0)
 }
 if(uniform){
  mesh.material.roughness=.82
  mesh.material.color.multiplyScalar(.79)
 }
}

// Bake local contact shading once from the rest mesh. Creases around the
// eyelids, ears and lips otherwise disappear under the cabin's fill light.
function faceShading(mesh){
 const geo=mesh.geometry,{position:p,normal:n}=geo.attributes,idx=geo.index
 if(!idx||!n||geo.attributes.color)return
 const sum=new Float32Array(p.count),count=new Uint16Array(p.count)
 const d=V(),a=V(),normal=V()
 for(let i=0;i<idx.count;i+=3){
  for(let j=0;j<3;j++){
   const v=idx.getX(i+j),u=idx.getX(i+(j+1)%3)
   d.fromBufferAttribute(p,u).sub(a.fromBufferAttribute(p,v)).normalize()
   sum[v]+=d.dot(normal.fromBufferAttribute(n,v));count[v]++
   sum[u]-=d.dot(normal.fromBufferAttribute(n,u));count[u]++
  }
 }
 const colors=new Uint8Array(3*p.count)
 for(let i=0;i<p.count;i++){
  const crease=clamp(sum[i]/(count[i]||1),0,.38)
  const brim=mesh.material.name==='ViktorPortrait'?T.MathUtils.smoothstep(p.getY(i),1.623,1.683)*.31:0
  colors.fill(Math.round(255*(1-crease*.59)*(1-brim)),3*i,3*i+3)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3,true))
 mesh.material.vertexColors=true
}

function rig(scene,person){
 const root=new T.Group(),bone={};root.add(scene)
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(o.isMesh){
   if(o.isSkinnedMesh)fitClothes(o,person.id)
   if(/ViktorPortrait|Wolf3D_Skin|^Suit$|rp_carla|rp_claudia/i.test(o.material.name))faceShading(o)
   if(person.id==='officer'&&o.material.name==='Skin'){
    o.material.color.setRGB(.34,.16,.105)
    o.material.roughness=.74
   }
   o.frustumCulled=false;o.castShadow=false;o.receiveShadow=true
   if(o.material.transparent&&!/hair|lash|beard|brow/i.test(o.material.name)){o.material.transparent=false;o.material.depthWrite=true}
   o.material.envMapIntensity=.48
   for(const map of [o.material.map,o.material.normalMap])if(map)map.anisotropy=4
  }
  if(o.isBone)for(const key in names)if(!bone[key]&&names[key].test(o.name))bone[key]=o
 })
 for(const key of ['Hips','Spine','Chest','Neck','Head','LeftArm','LeftForeArm','LeftHand','LeftMiddle1','LeftIndex1','LeftPinky1','RightHand','LeftUpLeg','LeftLeg','LeftFoot'])if(!bone[key])throw new Error(person.id+': no joint '+key)
 // Scale to the person's height, feet at zero, facing forward (-z).
 const at=b=>b.getWorldPosition(V()),top=at(bone.Head).y,low=Math.min(at(bone.LeftFoot).y,at(bone.RightFoot).y)
 const scale=person.height*.845/(top-low)
 scene.scale.multiplyScalar(scale);scene.rotation.y+=Math.PI
 root.updateMatrixWorld(true)
 const rest=new Map();scene.traverse(o=>{if(o.isBone)rest.set(o,o.quaternion.clone())})
 const feet=SIDES.map(s=>bone[s+'Foot'].getWorldQuaternion(new T.Quaternion()))
 return {root,scene,bone,rest,feet}
}
// Turn a joint in world space.
function spin(b,q){
 b.parent.getWorldQuaternion(q0);b.getWorldQuaternion(q1)
 b.quaternion.copy(q0.invert().multiply(q).multiply(q1));b.updateMatrixWorld(true)
}
const pos=b=>b.getWorldPosition(V())
function aim(b,child,target){
 const from=pos(b),now=pos(child).sub(from).normalize(),want=target.clone().sub(from).normalize()
 spin(b,new T.Quaternion().setFromUnitVectors(now,want))
}
// Two-bone reach: shoulder, elbow, wrist (or hip, knee, ankle) with the joint bent towards `pole`.
function reach(upper,lower,end,target,pole){
 const a=pos(upper),b=pos(lower),c=pos(end),l1=a.distanceTo(b),l2=b.distanceTo(c),way=target.clone().sub(a)
 const d=clamp(way.length(),Math.abs(l1-l2)+.01,(l1+l2)*.995);way.normalize()
 const along=(l1*l1-l2*l2+d*d)/(2*d),out=Math.sqrt(Math.max(0,l1*l1-along*along))
 const side=pole.clone().addScaledVector(way,-pole.dot(way)).normalize()
 aim(upper,lower,a.clone().addScaledVector(way,along).addScaledVector(side,out))
 aim(lower,end,a.clone().addScaledVector(way,d))
}
const frame=(f,m)=>{const x=f.clone().normalize(),y=m.clone().addScaledVector(x,-m.dot(x)).normalize();return new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y))}
function handFrame({bone},s){
 const wrist=pos(bone[s+'Hand']),f=pos(bone[s+'Middle1']).sub(wrist),across=pos(bone[s+'Index1']).sub(pos(bone[s+'Pinky1']))
 const palm=V().crossVectors(f,across);if(s==='Right')palm.negate()
 return {f,palm}
}
function restore(r,list){for(const b of list)b.quaternion.copy(r.rest.get(b))}
const chain=(r,top)=>{const list=[];top.traverse(o=>{if(r.rest.has(o))list.push(o)});return list}

// Where a hand belongs: ten to two, following the rim; on tight bends the hands let it slide.
function grasp(wheel,k,turn,size){
 const axis=V(0,Math.sin(wheel.tilt),Math.cos(wheel.tilt)),right=V(1,0,0),up=V().crossVectors(axis,right)
 const a=Math.PI/2-k*(Math.PI/2-(wheel.hold??.41))-.86*Math.tanh(turn/.86)
 const out=right.multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
 const along=V().crossVectors(axis,out).multiplyScalar(k)        // up the rim on both sides
 const f=axis.clone().multiplyScalar(-GRIP.fa).addScaledVector(along,GRIP.fu).addScaledVector(out,GRIP.fo).normalize()
 const palm=out.clone().multiplyScalar(-1).addScaledVector(axis,-GRIP.pa)
 const wrist=V(wheel.x,wheel.y,wheel.z).addScaledVector(out,wheel.r-.008+GRIP.out).addScaledVector(axis,GRIP.axis).addScaledVector(f,-size*GRIP.reach)
 return {axis,out,along,f,palm,wrist}
}
const handSize=({bone},s)=>pos(bone[s+'Hand']).distanceTo(pos(bone[s+'Middle1']))
// How far the shoulders must come forward so that the arms stay a little bent.
function shortfall(r,wheel){
 const {bone}=r
 return clamp(Math.max(...SIDES.map((s,i)=>{
  const a=pos(bone[s+'Arm']),b=pos(bone[s+'ForeArm']),c=pos(bone[s+'Hand']),length=a.distanceTo(b)+b.distanceTo(c)
  const size=handSize(r,s),side=i?1:-1
  // Leave reach for the high hand in a bend, without changing seat position mid-turn.
  return Math.max(...[0,-side*3,side*3].map(angle=>{
   const {wrist}=grasp(wheel,side,angle,size),across=(wrist.x-a.x)**2+(wrist.y-a.y)**2
   const L=length*(angle?.986:BENT)
   return a.z-wrist.z-Math.sqrt(Math.max(0,L*L-across))
  }))
 })),0,.36)
}
function sit(r,wheel,eye,floor,cushion){
 const {bone,root}=r
 restore(r,r.rest.keys())
 bone.Head.scale.setScalar(1);root.scale.setScalar(1);root.position.set(0,0,0);root.quaternion.identity();root.updateMatrixWorld(true)
 // Lean back a little, keep the head upright.
 const pitch=a=>new T.Quaternion().setFromAxisAngle(a1.set(1,0,0),a)
 const lean=clamp((-eye[2]-wheel.z-.3)*.5,.08,.26)
 const trunk=pos(bone.Neck).sub(pos(bone.Hips)),now=Math.atan2(trunk.z,trunk.y)
 spin(bone.Hips,pitch(lean-now));spin(bone.Spine,pitch(-.02));spin(bone.Neck,pitch(now-lean+.02))
 // Eyes of the model on the eye point of the car.
 const gaze=()=>bone.EyeL&&bone.EyeR?pos(bone.EyeL).lerp(pos(bone.EyeR),.5):pos(bone.Head).add(V(0,.075*r.size,-.1*r.size))
 // Tall and short people fit the seat: the thighs rest on its cushion.
 root.scale.setScalar(clamp((eye[1]-cushion-.085)/(gaze().y-pos(bone.Hips).y),.9,1.04));root.updateMatrixWorld(true)
 const eyes=gaze()
 root.position.copy(V(eye[0],eye[1]-.015,-eye[2]+.03).sub(eyes));root.updateMatrixWorld(true)
 const ahead=shortfall(r,wheel)
 // Keep the skeleton intact in every view. Lean from the waist before sliding the seat.
 const bend=Math.min(.17,ahead*1.65)
 spin(bone.Spine,pitch(-bend));spin(bone.Neck,pitch(bend))
 root.position.z-=shortfall(r,wheel);root.updateMatrixWorld(true)
 SIDES.forEach((s,i)=>{
  const k=i?1:-1,hip=pos(bone[s+'UpLeg']),ankle=bone[s+'Foot']
  const z=clamp(wheel.z-(i?.23:.19),hip.z-.81,hip.z-.60)
  const foot=V(eye[0]+k*.105,Math.min(floor+.09,hip.y-.13),z)
  reach(bone[s+'UpLeg'],bone[s+'Leg'],ankle,foot,V(k*.13,1,-.35))
  // Keep the heel down even when the shin swings forward.
  spin(ankle,pitch(i?.26:.17).multiply(r.feet[i]).multiply(ankle.getWorldQuaternion(new T.Quaternion()).invert()))
 })
 r.chains=SIDES.map(s=>chain(r,bone[s+'Arm']))
 r.headRest=bone.Head.quaternion.clone()
 r.yawAxis=UP.clone().applyQuaternion(bone.Head.parent.getWorldQuaternion(new T.Quaternion()).invert())
}
function hold(r,wheel,turn){
 const {bone}=r
 SIDES.forEach((s,i)=>{
  const k=i?1:-1
  restore(r,r.chains[i]);bone[s+'Arm'].updateMatrixWorld(true)
  const {axis,out,along,f,palm,wrist}=grasp(wheel,k,turn,handSize(r,s))
  const shoulder=pos(bone[s+'Arm'])
  reach(bone[s+'Arm'],bone[s+'ForeArm'],bone[s+'Hand'],wrist,V(k*.55,-1,.25+Math.max(0,wrist.z-shoulder.z)))
  const to=frame(f,palm)
  const turnHand=()=>{const h=handFrame(r,s);return new T.Quaternion().setFromRotationMatrix(to.clone().multiply(frame(h.f,h.palm).invert()))}
  // Let the forearm take half of the roll, as it does in life.
  const whole=turnHand(),arm=pos(bone[s+'Hand']).sub(pos(bone[s+'ForeArm'])).normalize()
  let roll=2*Math.atan2(whole.x*arm.x+whole.y*arm.y+whole.z*arm.z,whole.w);roll=Math.atan2(Math.sin(roll),Math.cos(roll))
  spin(bone[s+'ForeArm'],new T.Quaternion().setFromAxisAngle(arm,roll*.5))
  spin(bone[s+'Hand'],turnHand())
  const h=handFrame(r,s),curl=V().crossVectors(h.f,h.palm).normalize()
  for(const name of FINGERS){
   if(name==='Thumb'){
    if(bone[s+'Thumb2']&&bone[s+'Thumb3']){const tip=pos(bone[s+'Thumb1']);aim(bone[s+'Thumb1'],bone[s+'Thumb2'],tip.clone().addScaledVector(along,.045).addScaledVector(axis,.016).addScaledVector(out,-.03));aim(bone[s+'Thumb2'],bone[s+'Thumb3'],pos(bone[s+'Thumb2']).addScaledVector(along,.04).addScaledVector(out,-.034))}
    continue
   }
   const more={Index:0,Middle:.05,Ring:.1,Pinky:.16}[name]
   ;GRIP.curl.forEach((angle,n)=>{const b=bone[s+name+(n+1)];if(b)spin(b,new T.Quaternion().setFromAxisAngle(curl,angle+more))})
  }
 })
}
const ray=new T.Raycaster()
// How far down the first surface lies below a point of the car.
function below(body,x,y,z,miss){
 ray.set(V(x,y,z).applyMatrix4(body.matrixWorld),V(0,-1,0).transformDirection(body.matrixWorld));ray.far=1
 const hit=ray.intersectObject(body,true).find(h=>h.object.visible&&!h.object.userData.lamp)
 return hit?y-hit.distance:miss
}
function room(body,eye,wheel){
 body.updateWorldMatrix(true,true)
 const cushion=clamp(below(body,eye[0],eye[1]-.44,-eye[2]+.02,eye[1]-.72),eye[1]-.8,eye[1]-.6)
 const floor=below(body,eye[0]-.1,cushion-.06,wheel.z-.15,cushion-.21)
 return [clamp(floor,Math.max(.06,cushion-.32),Math.max(.08,cushion-.16)),cushion]
}
const KEY='ert-driver',DEFAULT_DRIVER=people[0].id
export function savedDriver(){
 let id=null;try{id=localStorage.getItem(KEY)}catch{}
 return people.some(p=>p.id===id)?id:DEFAULT_DRIVER
}
// The row of portraits at the top right of the start screen.
export function driverPicker(box,onChoose){
 const show=id=>{
  const person=people.find(p=>p.id===id)
  for(const b of box.querySelectorAll('button')){const on=b.dataset.driver===id;b.classList.toggle('selected',on);b.setAttribute('aria-checked',String(on))}
  box.querySelector('.who').textContent=person.name+'  ·  '+person.note
 }
 const title=document.createElement('small'),row=document.createElement('div'),who=document.createElement('div')
 title.textContent='DRIVER';row.className='faces';row.setAttribute('role','radiogroup');row.setAttribute('aria-label','Choose the driver');who.className='who'
 for(const p of people){
  const b=document.createElement('button'),img=new Image(88,88)
  b.type='button';b.dataset.driver=p.id;b.title=p.name;b.setAttribute('role','radio');b.setAttribute('aria-label',p.name+', '+p.note)
  img.src='./assets/people/'+p.id+'.webp';img.alt='';b.append(img)
  b.onclick=e=>{try{localStorage.setItem(KEY,p.id)}catch{}show(p.id);onChoose(p.id);if(e.detail)b.blur()}
  row.append(b)
 }
 box.replaceChildren(title,row,who);show(savedDriver())
}
export function driverSeat(root,loader){
 const seat=new T.Group();seat.name='Driver';seat.visible=false;root.add(seat)
 const ready=new Map();let current=null,wanted=null,placed=null,seen=null,space=null,last=NaN,glance=0,stamp=0
 const load=id=>{
  if(!ready.has(id)){
   const person=people.find(p=>p.id===id)
   ready.set(id,steady(()=>loader.loadAsync('./assets/people/'+id+'.glb')).then(async({scene})=>{
    const strands=id==='adam'?groomAdam(scene):null
    const r=rig(scene,person)
    r.strands=strands
    r.size=person.height/1.78
    try{r.expression=await expressions(scene,id)}catch(e){console.warn('Using original face',e)}
    return r
   }).catch(error=>{ready.delete(id);throw error}))
  }
  return ready.get(id)
 }
 async function choose(id){
  wanted=id
  try{
   const next=await load(id)
   if(wanted!==id||current===next)return
   if(current)seat.remove(current.root)
   current=next;seat.add(next.root);placed=null
  }catch(error){console.warn('Driver skipped',error)}
 }
 // Each frame while a 3D car is on the road. `own`: seen through the driver's own eyes.
 function update(body,id,turn,own,visible=true){
  seat.visible=!!current&&!!body&&visible
  if(!seat.visible)return
  const rim=body.userData.wheel??wheels[id],wheel=rim&&{...rim,hold:holds[id]};if(!wheel){seat.visible=false;return}
  const eye=body.userData.eye??DEFAULT_EYE
  if(placed!==body){
   seat.position.set(0,0,0);seat.quaternion.identity();const up=seat.parent;up?.remove(seat);seat.updateMatrixWorld(true)
   space=room(body,eye,wheel)
   sit(current,wheel,eye,...space);up?.add(seat);placed=body;seen=null;last=NaN;glance=0
  }
  if(!(Math.abs(turn-last)<.002)){
   // Solve in car space, away from the road's own rotation.
   const up=seat.parent;up.remove(seat);seat.position.set(0,0,0);seat.quaternion.identity();seat.updateMatrixWorld(true)
   hold(current,wheel,turn)
   up.add(seat);last=turn
  }
  // Keep following the bend even when the steering input has stopped changing.
  const {Head}=current.bone,now=performance.now(),dt=Math.min(.1,(now-stamp)/1000)
  stamp=now
  if(!own)current.expression?.(dt,turn)
  const target=clamp(turn*.36,-.38,.38)
  glance+=(target-glance)*(1-Math.exp(-7*dt))
  Head.quaternion.setFromAxisAngle(current.yawAxis,-glance).multiply(current.headRest)
  if(seen!==own){(current.self??=ownBody(current)).show(own);Head.scale.setScalar(own?1e-4:1);seen=own}
  if(current.strands)current.strands.visible=!own
  seat.position.copy(body.position);seat.quaternion.copy(body.quaternion)
 }
 return {choose,update,load,get current(){return wanted},seat}
}
