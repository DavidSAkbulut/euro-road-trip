import {driverControls} from './driver.js'
import {createRadio,PANEL_WIDTH} from './autoradio.js'
import {consoleFor,furnish} from './consoles.js'
import {build911,dropPieces} from './cabin.js'
import {buildMustang} from './mustang.js'
import * as T from 'three'

// Driver controls are part of the original meshes in most of these GLBs.
// Extract their triangles in car space once, preserving the original UVs.
// Centre, radius and lean of each wheel; last, how deep the spokes go if more than usual.
const rims={
 6:[-.461,.864,.031,.224,.19],7:[-.308,.739,-.154,.162,.18],
 8:[-.256,.997,-.331,.181,.785],10:[-.458,.83,-.226,.187,.477,.115],
 11:[-.324,.788,-.159,.224,.176],15:[-.425,1.16,-.155,.285,.51],16:[-.362,.746,-.137,.197,.37],
 17:[-.255,.85,-.39,.172,.85],18:[-.443,.74,-.127,.198,.26],19:[-.345,.761,.073,.206,.38],
 20:[-.4,.81,-.6,.23,.525,.112],21:[-.386,.832,-.645,.187,.52],22:[-.277,.87,-.594,.177,.4],
 24:[-.355,.938,-.559,.193,.52,.085],25:[-.39,.77,-.42,.15,.48,.135],26:[-.223,.82,-.459,.16,.47],
 28:[-.278,.694,-.22,.196,.54],30:[-.364,1.247,-.5,.199,.55],31:[-.394,.992,-.986,.217,.45],
 32:[-.425,.9,-.875,.178,.26],34:[-.372,.79,.285,.197,.2,.06]
}
rims[35]=rims[20] // the same body as the first Eldorado
export function rigWheel(body,id){
 if(id===3){build911(body);return}
 if(id===9){buildMustang(body);return}
 const bone=body.getObjectByName('steering_wheel_013')||body.getObjectByName('steering_wheel')
 if(bone){
  const q=bone.quaternion.clone()
  body.userData.steer=a=>{bone.quaternion.copy(q);if(id===5)bone.rotateX(a);else bone.rotateZ(-a)}
  return
 }
 if(id===11){
  // The 300 SL came with its sun visor folded down over the road: both visors and their hinges go.
  const parts=[];body.traverse(o=>{if(o.isMesh&&o.material.name==='300sl_interior')parts.push(o)})
  for(const o of parts)for(const side of [[-.43,-.1],[.1,.43]])dropPieces(body,o,[side,[1.03,1.2],[-.23,-.024]])
 }
 if(!rims[id]){furnish(body,id);return}
 const [x,y,z,r,tilt,deep=0]=rims[id],centre=new T.Vector3(x,y,z)
 const axis=new T.Vector3(0,Math.sin(tilt),Math.cos(tilt))
 const hub=new T.Group();hub.position.copy(centre)
 body.updateWorldMatrix(true,true)
 const inverse=body.matrixWorld.clone().invert(),v=new T.Vector3()
 body.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||!o.visible||o.parent.userData.axle||(o.material.transparent&&id!==6&&id!==20&&id!==35))return
  const g=o.geometry,idx=g.index?.array
  if(!idx)return
  const matrix=inverse.clone().multiply(o.matrixWorld)
  const pos=g.attributes.position
  if(!g.boundingBox)g.computeBoundingBox()
  if(g.boundingBox.clone().applyMatrix4(matrix).distanceToPoint(centre)>r+.04)return
  const mask=new Uint8Array(pos.count)
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(matrix).sub(centre)
   const depth=v.dot(axis),radius=v.lengthSq()-depth*depth
   if(radius<r*r&&depth>-Math.max(deep,radius<.005?.088:.043)&&depth<.058)mask[i]=1
  }
  const moving=[],fixed=[]
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   const list=mask[a]+mask[b]+mask[c]===3?moving:fixed
   list.push(a,b,c)
  }
  if(moving.length<6)return
  const geo=new T.BufferGeometry()
  for(const key in g.attributes)geo.setAttribute(key,g.attributes[key])
  geo.setIndex(moving)
  const wheel=new T.Mesh(geo,o.material)
  wheel.matrixAutoUpdate=false;wheel.matrix.makeTranslation(-x,-y,-z).multiply(matrix)
  hub.add(wheel)
  if(!fixed.length)o.visible=false
  else{
   const remaining=new T.BufferGeometry()
   for(const key in g.attributes)remaining.setAttribute(key,g.attributes[key])
   remaining.setIndex(fixed);o.geometry=remaining
  }
 })
 body.add(hub)
 body.userData.hub=hub;body.userData.wheel={x,y,z,r,tilt}
 body.userData.steer=a=>hub.quaternion.setFromAxisAngle(axis,-a)
}

// Per-vehicle radio and glass positions, in local metres.
const mounts={
 3:[.02,.806,-.505,.19, -.01,1.243,-.26,.224],
 4:[.049,.785,-.338,.212, -.02,1.09,-.24,.253],
 5:[.006,1.078,-.228,.178, -.064,1.44,-.337,.213],
 6:[-.111,.949,-.119,.158, -.031,1.057,-.115,.186],
 7:[.091,.772,-.13,.205, 0,1.088,-.076,.168],
 8:[-.032,1.07,-.272,.138, -.073,1.34,-.185,.173],
 9:[0,.668,-.382,.18, -.04,1.073,-.206,.217],
 10:[.017,.802,-.327,.212, -.128,1.163,-.223,.235],
 11:[.18,.655,-.24,.142, -.2,1.09,-.06,.2] // hung under the dashboard, as dealers did
}
// Glass of the mirrors that the models already have: x, y, width, height, roll.
const mirrors={
 3:[-.004,1.262,.2,.05,-.02],4:[-.003,1.095,.225,.045],6:[0,1.053,.14,.044],8:[-.005,1.375,.125,.033],10:[0,1.178,.16,.046],11:[.0555,.9115,.126,.039], // the 300 SL's stands on the dashboard
 16:[0,1.1,.2,.052],17:[.002,1.13,.19,.046],18:[0,1.165,.29,.042],20:[-.005,1.095,.225,.042,-.06],21:[.015,1.18,.185,.046],
 24:[0,1.262,.3,.044],26:[0,1.147,.15,.05],28:[0,1.032,.124,.036]
}
mirrors[35]=mirrors[20]
const OPEN_COCKPIT=34 // the SLR has no windscreen to hang a mirror on
const probe=new T.Raycaster(),spot=new T.Vector3(),ahead=new T.Vector3(),seats=new WeakMap()
function ownMirror(id,body){
 if(seats.has(body))return seats.get(body)
 const m=mirrors[id];let seat=null
 if(m){
  const start=-(body.userData.eye?.[2]??-.24)-.05;let z=-Infinity
  body.updateWorldMatrix(true,true)
  for(const u of [-.42,0,.42])for(const v of [-.35,.35]){
   spot.set(m[0]+u*m[2],m[1]+v*m[3],start).applyMatrix4(body.matrixWorld);ahead.set(0,0,-1).transformDirection(body.matrixWorld);probe.set(spot,ahead);probe.far=1.1
   const hit=probe.intersectObject(body,true).find(i=>i.object.visible);if(hit)z=Math.max(z,start-hit.distance)
  }
  if(z>-Infinity)seat=[m[0],m[1],z+.003,m[2],m[3],m[4]??0]
 }
 seats.set(body,seat);return seat
}
export function cockpitHardware(root,renderer,scene,camera){
 const dash=new T.Group(),radio=new T.Group(),mirror=new T.Group()
 root.add(dash);dash.add(radio,mirror)
 const black=new T.MeshStandardMaterial({color:0x171719,roughness:.48})
 function add(parent,geo,mat,x,y,z){
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 function box(parent,mat,w,h,d,x,y,z){
  return add(parent,new T.BoxGeometry(w,h,d),mat,x,y,z)
 }
 const unit=createRadio(radio)
 // The case and the two straps of a radio that hangs below the dashboard.
 const hanger=new T.Group();radio.add(hanger)
 box(hanger,black,1.1,.3,.72,0,0,-.4)
 for(const s of [-1,1])box(hanger,new T.MeshStandardMaterial({color:0xbfc2c5,metalness:.9,roughness:.3}),.05,.2,.12,s*.5,.22,-.1)
 const canvas=renderer.domElement,ray=new T.Raycaster(),uv=new T.Vector2()
 const controls=driverControls(radio,canvas)
 const enabled=()=>dash.visible&&!outside&&car>=3&&!document.body.classList.contains('inGarage')&&!menu.open
 controls.bind(hit,enabled)
 function hit(e){
  if(!dash.visible||outside||car<3||document.body.classList.contains('inGarage')||menu.open)return
  const rect=canvas.getBoundingClientRect()
  uv.set((e.clientX-rect.x)*2/rect.width-1,1-(e.clientY-rect.y)*2/rect.height)
  ray.setFromCamera(uv,camera)
  const switchUV=ray.intersectObject(controls.strip,false)[0]?.uv
  if(switchUV)return {switchX:switchUV.x}
  return ray.intersectObject(unit.touch,false)[0]?.uv
 }
 canvas.addEventListener('pointermove',e=>canvas.style.cursor=controls.dragging?'grabbing':hit(e)?'pointer':enabled()?'grab':'')
 canvas.addEventListener('click',e=>{
  const p=hit(e);if(!p||controls.moved)return
  if(p.switchX!==undefined){
   controls.press(p.switchX)
   return
  }
  unit.press(p)
 })
 // Keep the whole radio in view: on narrow windows slide it towards the steering
 // wheel first, then shrink it. Wide windows keep the calibrated position.
 const WHEEL=.19
 function placeRadio(body,x,y,z,w,slot){
  const eye=body.userData.eye||[-.34,1.07,-.24],size=w*PANEL_WIDTH*.85
  const reach=Math.tan(camera.fov*Math.PI/360)*camera.aspect*(-eye[2]-z)*.96
  const left=eye[0]<0?eye[0]+WHEEL:-Infinity,right=eye[0]+reach
  let k=1
  if(!slot&&!passenger&&right-left>.11&&x+size/2>right){
   k=Math.min(1,(right-left)/size);x=right-size*k/2
  }
  radio.position.set(x,y,z);radio.scale.setScalar(w*k);radio.rotation.set(slot?0:-.12,slot?0:-.064,0)
 }
 const rear=new T.PerspectiveCamera(26,4,.2,1080)
 const image=new T.WebGLRenderTarget(448,112,{depthBuffer:true})
 const glass=new T.MeshBasicMaterial({map:image.texture,toneMapped:false,color:0xe4eff5})
 const plane=new T.PlaneGeometry(1,.25);plane.scale(-1,1,1);glass.side=T.DoubleSide
 const frame=box(mirror,black,1.055,.302,.058,0,0,-.03)
 add(mirror,plane,glass,0,0,.003)
 const native=new WeakMap()
 function bindGlass(body){
  if(native.has(body))return native.get(body)
  body.updateWorldMatrix(true,true)
  const inv=body.matrixWorld.clone().invert(),state=[]
  body.traverse(o=>{
   if(!o.isMesh||!/^mirror/.test(o.material.name))return
   const matrix=inv.clone().multiply(o.matrixWorld)
   const pos=o.geometry.attributes.position,coords=new Float32Array(pos.count*2),points=[]
   const boxes=[new T.Box3(),new T.Box3()]
   for(let i=0;i<pos.count;i++){
    const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(matrix)
    points.push(p);boxes[Number(p.x<-.55)].expandByPoint(p)
   }
   points.forEach((v,i)=>{
    const side=v.x<-.55,{min,max}=boxes[Number(side)]
    const u=(v.x-min.x)/(max.x-min.x||1)
    coords[2*i]=side?1-u*.26:o.material.name==='mirrorRight'?(1-u)*.26:1-u
    coords[2*i+1]=(v.y-min.y)/(max.y-min.y||1)
   })
   const geo=o.geometry.clone()
   geo.setAttribute('uv',new T.BufferAttribute(coords,2))
   state.push({o,geo,old:o.geometry,mat:o.material})
  })
  native.set(body,state)
  return state
 }
 let previousBody=null
 let last=-Infinity,active=-1,lastFrame=performance.now()
 const direction=new T.Vector3()
 function hardware(body,boom,quality,turn=0){
  dash.visible=boom<.15
  if(previousBody&&(!dash.visible||previousBody!==body)){
   for(const {o,old,mat} of native.get(previousBody)||[]){o.geometry=old;o.material=mat}
   previousBody=null
  }
  if(dash.visible&&previousBody!==body){
   const bound=bindGlass(body)
   for(const {o,geo} of bound){o.geometry=geo;o.material=glass}
   previousBody=body
   // Only show the stand-in mirror when the model has no mirror mesh of its own,
   // otherwise two mirrors overlap (the fixed one often in the wrong spot).
   mirror.visible=car!==OPEN_COCKPIT&&(!!ownMirror(car,body)||!bound.some(({mat})=>!/^mirror(Left|Right)$/.test(mat.name)))
  }
  $('radio').hidden=dash.visible
  if(!dash.visible)return
  dash.position.copy(body.position);dash.quaternion.copy(body.quaternion)
  let [x,y,z,w,mx,my,mz,mw]=mounts[car]||mounts[9],slot=false
  if(car>=12){
   const seat=consoleFor(car,body)
   ;({x,y,z,width:w,slot}=seat.radio);({x:mx,y:my,z:mz,width:mw}=seat.mirror)
  }
  placeRadio(body,x,y,z,Math.min(w,.18),slot);hanger.visible=car===11
  mirror.position.set(mx,my,mz);mirror.scale.setScalar(mw);mirror.rotation.set(0,-.22,0)
  const own=ownMirror(car,body);frame.visible=!own
  if(own){mirror.position.set(own[0],own[1],own[2]);mirror.scale.set(own[3],own[4]*4,own[3]);mirror.rotation.set(0,0,own[5])}
  const now=performance.now();unit.update(Math.min(.1,(now-lastFrame)/1000),scene.environmentIntensity);lastFrame=now
  controls.update(turn)
  if(active===car&&t>=last&&t-last<(quality<.76?.105:.066))return
  active=car;last=t
  rear.position.set(0,1.26,1.9).applyQuaternion(root.quaternion).add(root.position)
  direction.set(0,-.075,1).applyQuaternion(root.quaternion).add(rear.position)
  rear.lookAt(direction)
  const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate
  root.visible=false;renderer.shadowMap.autoUpdate=false
  renderer.setRenderTarget(image);renderer.render(scene,rear)
  renderer.setRenderTarget(old);root.visible=true;renderer.shadowMap.autoUpdate=shadows
 }
 hardware.look=controls.look
 return hardware
}
