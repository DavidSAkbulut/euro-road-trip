import * as T from 'three'
import {std,canvasMap,grain,profile,sheet,rod,strip,within,seat} from './cabin.js'

// The 1969 Mustang comes as a race car: cage, window net, bucket seats with harnesses and a
// display in the wheel. Its own two-cove dashboard is still there, so this takes the racing
// parts out and gives the car back the cabin it left the factory with.
const {PI}=Math
const WHEEL={x:-.327,y:.79,z:-.085,r:.18,tilt:.3}
const ROOM=[[-.72,.72],[.19,1.21],[-.56,1.72]]

// Drop whole connected pieces that lie completely inside a box of car space.
function dropPieces(body,mesh,[bx,by,bz]){
 body.updateMatrixWorld(true)
 const m=body.matrixWorld.clone().invert().multiply(mesh.matrixWorld),pos=mesh.geometry.attributes.position,index=mesh.geometry.index.array
 const seen=new Map(),point=new Int32Array(pos.count),up=[],inside=[],v=new T.Vector3()
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i).applyMatrix4(m)
  const key=Math.round(v.x*2000)+','+Math.round(v.y*2000)+','+Math.round(v.z*2000)
  let n=seen.get(key)
  if(n===undefined){n=up.length;seen.set(key,n);up.push(n);inside.push(v.x>bx[0]&&v.x<bx[1]&&v.y>by[0]&&v.y<by[1]&&v.z>bz[0]&&v.z<bz[1])}
  point[i]=n
 }
 const find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
 for(let i=0;i<index.length;i+=3){const a=find(point[index[i]]);up[find(point[index[i+1]])]=a;up[find(point[index[i+2]])]=a}
 const stays=new Set();inside.forEach((ok,i)=>{if(!ok)stays.add(find(i))})
 const keep=[];for(let i=0;i<index.length;i+=3)if(stays.has(find(point[index[i]])))keep.push(index[i],index[i+1],index[i+2])
 mesh.geometry.setIndex(keep)
}
// One material for the whole lining of the model; where a point lies in the car decides
// whether it is headliner, door card, carpet or the black of the dashboard.
function upholstery(body,mesh){
 body.updateMatrixWorld(true)
 const material=std(0xffffff,.76,0,{side:T.DoubleSide}),toCar={value:body.matrixWorld.clone().invert().multiply(mesh.matrixWorld)}
 material.onBeforeCompile=shader=>{
  shader.uniforms.toCar=toCar
  shader.vertexShader='uniform mat4 toCar;varying vec3 vCar;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCar=(toCar*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 vCar;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {float side=abs(vCar.x);vec3 tone=vec3(.0125,.0118,.0118);
   if(vCar.z>.84?vCar.y>.885:vCar.z>-.2&&vCar.y>1.1)tone=vec3(.49,.42,.315);
   else if(vCar.y<.335||vCar.z<-.3&&vCar.y<.6&&side>.13||vCar.z>.97&&vCar.y<.84)tone=vec3(.024,.0152,.0109);
   else if(side>.5&&vCar.y<.805&&vCar.z>-.385)tone=vec3(.205,.069,.023);
   diffuseColor.rgb*=tone;}`)
 }
 mesh.material=material
}
function walnut(g,n){
 g.fillStyle='#6a3d1f';g.fillRect(0,0,n,n)
 for(let i=0;i<150;i++){
  const y=Math.random()*n,a=3+Math.random()*9
  g.strokeStyle=Math.random()<.6?'rgba(38,18,8,.34)':'rgba(176,112,62,.26)';g.lineWidth=.6+Math.random()*2.4
  g.beginPath();g.moveTo(0,y);g.bezierCurveTo(n*.3,y-a,n*.6,y+a,n,y);g.stroke()
 }
}
function steering(kit){
 const mount=new T.Group(),wheel=new T.Group()
 mount.position.set(WHEEL.x,WHEEL.y,WHEEL.z);mount.rotation.x=-WHEEL.tilt;mount.add(wheel)
 const put=(geo,m,parent=wheel)=>{const o=new T.Mesh(geo,m);parent.add(o);return o}
 put(new T.TorusGeometry(WHEEL.r-.011,.0115,14,72),kit.wood)
 for(const a of [.1,PI-.1,-PI/2]){
  const s=new T.Shape();s.moveTo(.035,-.017);s.lineTo(WHEEL.r-.016,-.012);s.lineTo(WHEEL.r-.016,.012);s.lineTo(.035,.017)
  for(const r of [.075,.1,.125]){const hole=new T.Path();hole.absarc(r,0,.0056,0,2*PI);s.holes.push(hole)}
  const arm=new T.Group(),spoke=put(new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:false,curveSegments:10}),kit.chrome,arm)
  arm.rotation.z=a;spoke.position.z=-.016;spoke.rotation.y=.07;wheel.add(arm)
 }
 const boss=put(new T.CylinderGeometry(.04,.05,.032,40),kit.black);boss.rotation.x=PI/2;boss.position.z=-.01
 put(new T.TorusGeometry(.036,.002,8,40),kit.chrome).position.z=.006
 put(rod([0,0,-.02],[0,-.02,-.32],.026,.036,20),kit.black,mount)
 put(rod([-.024,.004,-.06],[-.15,.026,-.045],.0042,.0036),kit.chrome,mount);put(new T.SphereGeometry(.008,14,10).translate(-.152,.0265,-.045),kit.black,mount)
 return {mount,wheel}
}
function furniture(kit,[x,y,back]){
 const g=new T.Group(),{hide,carpet,black,chrome,pad,wood,cloth}=kit
 const put=(geo,m,px=0,py=0,pz=0)=>{const o=new T.Mesh(geo,m);o.position.set(px,py,pz);g.add(o);return o}
 // Low-backed front seats, and the bench the racers threw out.
 const front=new T.Group();front.position.set(0,y-1.04,-back-.24);for(const s of [-1,1])front.add(seat(kit,s*Math.abs(x),true));g.add(front)
 for(const s of [-1,1])put(new T.BoxGeometry(.34,.05,.34),pad,s*Math.abs(x),.285,.12)
 put(profile([[.7,.28],[.68,.45],[.74,.49],[.98,.43],[1.04,.28]],1.08,.03),hide)
 put(profile([[.94,.4],[1.0,.42],[1.15,.8],[1.13,.86],[1.07,.84],[.96,.56]],1.06,.03),hide)
 for(const s of [-1,1])put(profile([[.695,.36],[.68,.462],[.75,.501],[.97,.442],[.97,.34]],.4,.012),cloth,s*.27)
 // Walnut in both coves of the dashboard, each with a bright edge, and the glovebox.
 for(const s of [-1,1]){
  put(new T.BoxGeometry(.5,.108,.004),wood,s*.335,.786,-.487)
  for(const dy of [-.0555,.0555])put(new T.BoxGeometry(.505,.0026,.005),chrome,s*.335,.786+dy,-.485)
  for(const dx of [-.2515,.2515])put(new T.BoxGeometry(.0026,.1125,.005),chrome,s*.335+dx,.786,-.485)
 }
 put(new T.BoxGeometry(.3,.002,.005),black,.335,.748,-.4835);put(new T.BoxGeometry(.045,.011,.008),chrome,.335,.762,-.482)
 // Transmission tunnel, gear lever with its boot, pedals.
 put(profile([[-.08,.27],[-.08,.43],[.1,.405],[.75,.37],[.95,.35],[.95,.27]],.19,.03,false),carpet)
 put(new T.CylinderGeometry(.016,.05,.06,20),black,0,.465,-.12);put(new T.TorusGeometry(.051,.003,8,32),chrome,0,.438,-.12).rotation.x=PI/2
 put(rod([0,.48,-.12],[0,.625,-.055],.0062,.005),chrome);put(new T.SphereGeometry(.0215,22,16),wood,0,.64,-.049)
 for(const [dx,w,h] of [[-.11,.055,.05],[0,.06,.05],[.1,.045,.13]]){const p=put(new T.BoxGeometry(w,h,.012),pad,WHEEL.x+dx,.43,-.6);p.rotation.x=-.5;put(rod([WHEEL.x+dx,.43,-.61],[WHEEL.x+dx,.62,-.68],.006),black)}
 // Armrests and a bright strip on the doors.
 for(const s of [-1,1]){
  put(profile([[-.2,.53],[-.16,.57],[.3,.57],[.34,.53],[.28,.5],[-.14,.5]],.06,.018),pad,s*.635)
  put(rod([s*.657,.735,-.34],[s*.667,.735,.78],.0028),chrome)
 }
 g.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 return g
}
export function buildMustang(body){
 const meshes=[];body.traverse(o=>{if(o.isMesh&&o.geometry.index)meshes.push(o)})
 const named=name=>meshes.find(o=>o.name===name)
 for(const name of ['Object_66','Object_116'])named(name).visible=false                  // roof bar, harnesses
 dropPieces(body,named('Object_60'),ROOM)                                                 // painted cage
 const inCabin=p=>within(p,[-.72,.72],[.19,1.21],[-.75,1.0]),seats=p=>within(p,[-.72,.72],[.15,1.21],[-.165,.8])
 strip(body,named('Object_26'),inCabin)                                                   // cage tubes, net frame, lever
 for(const name of ['Object_32','Object_34','Object_52','Object_54'])strip(body,named(name),seats)
 for(const o of meshes)strip(body,o,p=>within(p,[-.41,-.24],[.78,.92],[-.18,-.05]))          // the display
 for(const o of meshes)if(o.material.name==='black')strip(body,o,p=>within(p,[-.62,.62],[.27,.6],[-.64,-.1]))    // foot plates
 for(const o of meshes)if(o.material.name==='chrome')strip(body,o,p=>within(p,[-.43,-.22],[.69,.83],[-.13,-.04])||within(p,[-.04,.04],[.38,.59],[-.17,-.02]))
 const map=(draw,n,repeat)=>canvasMap(n,draw,repeat)
 const kit={
  hide:std(0xffffff,.62,0,{map:map(grain('#7d4a2a',.07),256,5),side:T.DoubleSide}),cloth:std(0xffffff,.78,0,{map:map(grain('#8f5a35',.1),128,8)}),
  wood:std(0xffffff,.34,0,{map:map(walnut,256,1)}),carpet:std(0xffffff,1,0,{map:map(grain('#2b211b',.16),128,6),side:T.DoubleSide}),
  pad:std(0x1b1a1a,.74),black:std(0x101012,.42),chrome:std(0xc9ccd0,.24,.9)
 }
 upholstery(body,named('Object_114'))
 const {mount,wheel}=steering(kit),cabin=Object.assign(new T.Group(),{name:'Cabin'})
 cabin.add(furniture(kit,body.userData.eye),mount);body.add(cabin)
 body.userData.wheel={...WHEEL,mount}
 body.userData.steer=a=>{wheel.rotation.z=-a}
}
