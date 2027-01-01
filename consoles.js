import * as T from 'three'
import {fitOut} from './cabin.js'

// Where the radio and the dials sit in each car, measured from its dashboard.
// Values are metres from the driver's eye: [drop below the eye, distance ahead].
// "bare" models have no cabin at all and get a plain period dashboard and wheel.
const consoles={
 12:{radio:[.285,.64],dials:[.245,.635],bare:{half:.56,face:.66,base:.8}},
 13:{radio:[.265,.6],dials:[.225,.595],bare:{half:.62,face:.62,base:.74}},
 14:{radio:[.295,.7],dials:[.255,.695],bare:{half:.66,face:.72,base:.9}},
 15:{radio:[.345,.74],dials:[.335,.77]},
 16:{radio:[.235,.51],dials:[.235,.45]},
 17:{radio:[.375,.77],dials:[.235,.8],dialsX:-.03},
 18:{radio:[.26,.54],dials:[.235,.54]},
 19:{radio:[.24,.46],dials:[.215,.46]},
 20:{radio:[.375,.79],dials:[.285,.9]},
 21:{radio:[.305,.66],dials:[.245,.66]},
 22:{radio:[.23,.585],dials:[.19,.59]},
 23:{radio:[.265,.58],dials:[.225,.575],bare:{half:.58,face:.6,base:.72}},
 24:{radio:[.25,.515],radioX:.05,dials:[.215,.54]},
 25:{radio:[.265,.58],dials:[.23,.59]},
 26:{radio:[.265,.62],dials:[.215,.62]},
 27:{radio:[.3,.72],dials:[.26,.715],bare:{half:.66,face:.74,base:.9}},
 28:{radio:[.27,.57],dials:[.24,.57]},
 29:{radio:[.295,.7],dials:[.255,.695],bare:{half:.62,face:.72,base:.88}},
 30:{radio:[.25,.51],dials:[.245,.5]},
 31:{radio:[.28,.67],dials:[.235,.61]},
 32:{radio:[.265,.59],dials:[.22,.58]},
 33:{radio:[.37,.57],dials:[.31,.555],bare:{half:.62,face:.58,base:.67,drop:.065}},
 34:{radio:[.285,.535],radioX:.02,dials:[.234,.6]},
 35:{radio:[.375,.79],dials:[.285,.9]},
 36:{radio:[.3636,.592],radioX:.0605,radioWidth:.165,dials:[.279,.596]}
}
const DEFAULT={radio:[.29,.66],dials:[.24,.66]}
const between=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))

// Positions in car space; world.js keeps the eye's distance behind the centre as -z.
export function consoleFor(id,body){
 const {radio,dials,dialsX,radioX,radioWidth}=consoles[id]||DEFAULT,[x,y,back]=body.userData.eye,z=-back
 const fit=body.userData.wipers?.fit,top=(fit?.high??y+.22)-.05,v=fit?top-fit.mid:0
 return {
  radio:{x:radioX??(x<0?-.01:.03),y:y-radio[0],z:z-radio[1],width:radioWidth??.18*between(radio[1]/.8,.74,1),slot:radioWidth!==undefined}, // a slot in the dashboard keeps the radio in place
  dials:{x:dialsX??x,y:y-dials[0],z:z-dials[1],width:.255*between(dials[1]/.85,.62,1)},
  mirror:{x:0,y:top,z:(fit?fit.c[0]+fit.c[2]*v+fit.c[3]*v*v:z-.6)+.09,width:.17}
 }
}

const vinyl=new T.MeshStandardMaterial({color:0x17181a,roughness:.78})
const chrome=new T.MeshStandardMaterial({color:0xc9ccd0,metalness:.9,roughness:.24})
const bakelite=new T.MeshStandardMaterial({color:0x0d0d0e,roughness:.34})
function dashboard({half,face,base}){
 const s=new T.Shape()
 s.moveTo(base,-.5);s.lineTo(base,-.15);s.lineTo(face+.06,-.158)
 s.quadraticCurveTo(face-.012,-.162,face-.012,-.2)
 s.lineTo(face,-.36);s.quadraticCurveTo(face+.01,-.44,face+.09,-.5)
 const geometry=new T.ExtrudeGeometry(s,{depth:half*2,bevelEnabled:false,curveSegments:8})
 geometry.rotateY(Math.PI/2).translate(-half,0,0)
 const group=new T.Group(),board=new T.Mesh(geometry,vinyl)
 const trim=new T.Mesh(new T.BoxGeometry(half*1.96,.007,.008),chrome)
 trim.position.set(0,-.352,-face+.003)
 group.add(board,trim)
 return group
}
function steeringWheel(){
 const wheel=new T.Group()
 wheel.add(new T.Mesh(new T.TorusGeometry(.19,.0105,12,56),bakelite))
 for(const angle of [0,Math.PI,-Math.PI/2]){
  const spoke=new T.Mesh(new T.BoxGeometry(.17,.016,.005),chrome)
  spoke.position.set(Math.cos(angle)*.1,Math.sin(angle)*.1,-.012);spoke.rotation.z=angle
  wheel.add(spoke)
 }
 const hub=new T.Mesh(new T.CylinderGeometry(.034,.04,.03,28),bakelite)
 hub.rotation.x=Math.PI/2;hub.position.z=-.006
 wheel.add(hub)
 return wheel
}
// Give a model without a cabin a dashboard and a working steering wheel.
export function furnish(body,id){
 const bare=consoles[id]?.bare
 if(!bare)return false
 const [x,y,back]=body.userData.eye,cabin=Object.assign(new T.Group(),{name:'Cabin'})
 cabin.position.set(0,y,-back)
 const mount=new T.Group(),wheel=steeringWheel(),ahead=bare.face-.2
 mount.position.set(x,-.335,-ahead);mount.rotation.x=-.36;mount.add(wheel)
 const column=new T.Mesh(new T.CylinderGeometry(.019,.024,.3,16),bakelite)
 column.rotation.x=Math.PI/2;column.position.z=-.16;mount.add(column)
 const board=dashboard(bare);board.position.y=-(bare.drop??0);cabin.add(board,mount);body.add(cabin)
 body.userData.wheel={x,y:y-.335,z:-back-ahead,r:.2,tilt:.36,mount}
 body.userData.steer=a=>{wheel.rotation.z=-a}
 fitOut(body,id)
 return true
}
