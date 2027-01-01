import * as T from 'three'

// The 911 model has no cabin: a flat black lid closes it just under the windows, with half a
// steering wheel standing on it. This takes the lid away and builds the 1975 interior.
const {PI,sin,cos}=Math
export const std=(color,roughness=.7,metalness=0,extra)=>new T.MeshStandardMaterial({color,roughness,metalness,...extra})

export function canvasMap(size,draw,repeat){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeat,repeat);map.anisotropy=8
 return map
}
function tartan(g,n){
 g.fillStyle='#8d2f2a';g.fillRect(0,0,n,n)
 const bands=[[0,.17,'#1f3a33'],[.2,.03,'#d9cdb0'],[.3,.12,'#1c2644'],[.5,.17,'#1f3a33'],[.7,.02,'#d8a93c'],[.8,.1,'#1c2644']]
 for(const way of [0,1])for(const [at,w,ink] of bands){g.globalAlpha=.56;g.fillStyle=ink;way?g.fillRect(0,at*n,n,w*n):g.fillRect(at*n,0,w*n,n)}
 g.globalAlpha=.1;g.fillStyle='#000';for(let i=-n;i<n;i+=4){g.beginPath();g.moveTo(i,0);g.lineTo(i+n,n);g.lineTo(i+n+1.6,n);g.lineTo(i+1.6,0);g.fill()}
 g.globalAlpha=1
}
export function grain(base,spread){
 return (g,n)=>{g.fillStyle=base;g.fillRect(0,0,n,n);for(let i=0;i<n*n/9;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,'+spread+')':'rgba(255,255,255,'+spread*.6+')';g.fillRect(Math.random()*n,Math.random()*n,1.5,1.5)}}
}

// A closed outline in the z–y plane, drawn across the car from x−w/2 to x+w/2, with soft edges.
export function profile(points,w,soft=.02,smooth=true){
 const s=new T.Shape()
 if(smooth){const curve=new T.SplineCurve(points.map(p=>new T.Vector2(...p)).concat(new T.Vector2(...points[0])));s.setFromPoints(curve.getPoints(points.length*6))}
 else s.setFromPoints(points.map(p=>new T.Vector2(...p)))
 const geo=new T.ExtrudeGeometry(s,{depth:w-2*soft,bevelEnabled:soft>0,bevelThickness:soft,bevelSize:soft*.7,bevelOffset:-soft*.7,bevelSegments:4,curveSegments:10})
 return geo.translate(0,0,-(w-2*soft)/2).rotateY(-PI/2)
}
export function sheet(a,b,c,d){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));geo.computeVertexNormals()
 return geo
}
export function rod(from,to,r0,r1=r0,sides=14){
 const a=new T.Vector3(...from),b=new T.Vector3(...to),geo=new T.CylinderGeometry(r1,r0,a.distanceTo(b),sides)
 return geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())).translate(...a.add(b).multiplyScalar(.5).toArray())
}

// Drop triangles of one mesh, tested in car space.
export function strip(body,mesh,test){
 if(!mesh?.geometry.index)return
 body.updateMatrixWorld(true)
 const m=body.matrixWorld.clone().invert().multiply(mesh.matrixWorld),pos=mesh.geometry.attributes.position,index=mesh.geometry.index.array,keep=[]
 const p=[0,1,2].map(()=>new T.Vector3()),u=new T.Vector3(),n=new T.Vector3()
 for(let i=0;i<index.length;i+=3){
  p.forEach((v,j)=>v.fromBufferAttribute(pos,index[i+j]).applyMatrix4(m))
  n.copy(p[1]).sub(p[0]).cross(u.copy(p[2]).sub(p[0])).normalize()
  if(!test(p,n))keep.push(index[i],index[i+1],index[i+2])
 }
 if(keep.length<index.length)mesh.geometry.setIndex(keep)
}
// Drop the separate pieces of one mesh that lie wholly inside a box of the car.
export function dropPieces(body,mesh,box){
 if(!mesh?.geometry.index)return
 body.updateMatrixWorld(true)
 const m=body.matrixWorld.clone().invert().multiply(mesh.matrixWorld),pos=mesh.geometry.attributes.position,index=mesh.geometry.index.array
 const parent=Int32Array.from({length:pos.count},(_,i)=>i),at=new Map(),points=[]
 const root=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
 for(let i=0;i<pos.count;i++){
  const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m),key=p.toArray().map(v=>Math.round(v*5000)).join()
  points.push(p);if(at.has(key))parent[root(i)]=root(at.get(key));else at.set(key,i)
 }
 for(let i=0;i<index.length;i+=3){const a=root(index[i]);parent[root(index[i+1])]=a;parent[root(index[i+2])]=a}
 const stays=new Set();points.forEach((p,i)=>{if(!within([p],...box))stays.add(root(i))})
 const keep=[];for(let i=0;i<index.length;i+=3)if(stays.has(root(index[i])))keep.push(index[i],index[i+1],index[i+2])
 if(keep.length<index.length)mesh.geometry.setIndex(keep)
}
export const within=(p,[x0,x1],[y0,y1],[z0,z1])=>p.every(v=>v.x>=x0&&v.x<=x1&&v.y>=y0&&v.y<=y1&&v.z>=z0&&v.z<=z1)

const WHEEL={x:-.34,y:.87,z:-.215,r:.188,tilt:.4}
function steering(kit){
 const mount=new T.Group(),wheel=new T.Group(),{black,pad,chrome}=kit
 mount.position.set(WHEEL.x,WHEEL.y,WHEEL.z);mount.rotation.x=-WHEEL.tilt;mount.add(wheel)
 const put=(geo,m,parent=wheel)=>{const o=new T.Mesh(geo,m);parent.add(o);return o}
 put(new T.TorusGeometry(WHEEL.r-.013,.0135,14,72),pad)
 for(const a of [PI*.03,PI*.97,-PI/2]){
  const s=new T.Shape();s.moveTo(.04,-.021);s.lineTo(.168,-.013);s.lineTo(.168,.013);s.lineTo(.04,.021)
  for(const r of [.082,.108,.134]){const hole=new T.Path();hole.absarc(r,0,.0062,0,2*PI);s.holes.push(hole)}
  const spoke=put(new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:false,curveSegments:10}),black)
  spoke.rotation.set(0,.13,0);spoke.position.z=-.024;const arm=new T.Group();arm.rotation.z=a;arm.add(spoke);wheel.add(arm)
 }
 const boss=put(new T.CylinderGeometry(.052,.062,.034,40),pad);boss.rotation.x=PI/2;boss.position.z=-.016
 const ring=put(new T.TorusGeometry(.027,.0016,8,40),chrome);ring.position.z=.0015
 const cap=put(new T.CircleGeometry(.0262,32),black);cap.position.z=.0016
 // Column and stalks stay still.
 put(rod([0,0,-.03],[0,-.012,-.3],.036,.045,24),black,mount)
 put(rod([-.03,.004,-.07],[-.165,.03,-.055],.005,.0036),black,mount);put(rod([.03,-.004,-.07],[.165,.012,-.055],.005,.0036),black,mount)
 return {mount,wheel}
}
export function seat(kit,x,low=false){
 const g=new T.Group(),{hide,cloth,pad}=kit
 const put=(geo,m,dx=0)=>{const o=new T.Mesh(geo,m);o.position.x=dx;g.add(o)}
 const back=low?[[.235,.42],[.3,.4],[.37,.52],[.42,.7],[.445,.86],[.43,.91],[.395,.9],[.36,.8],[.295,.62],[.235,.5]]:[[.235,.42],[.3,.4],[.37,.55],[.43,.8],[.475,1.04],[.487,1.17],[.455,1.2],[.425,1.16],[.385,1.0],[.3,.72],[.235,.52]]
 const base=[[-.17,.33],[-.19,.41],[-.14,.445],[.05,.425],[.24,.395],[.29,.37],[.29,.3],[-.1,.29]]
 put(profile(back,.38,.028),hide);put(profile(base,.4,.026),hide)
 const proud=(pts,dz,dy)=>pts.map(([z,y])=>[z+dz,y+dy])
 put(profile(proud(back,-.011,.002).map(([z,y])=>[z,Math.min(y,low?.84:1.0)]),.25,.012),cloth);put(profile(proud(base,.004,.009),.26,.012),cloth)
 if(!low)for(const s of [-1,1]){
  put(profile([[.17,.44],[.3,.42],[.37,.6],[.41,.84],[.36,.86],[.26,.68],[.17,.55]],.066,.026),hide,s*.19)
  put(profile([[-.15,.32],[-.16,.44],[-.06,.475],[.2,.46],[.27,.4],[.27,.31]],.066,.026),hide,s*.2)
  put(new T.BoxGeometry(.022,.018,.5).translate(0,.28,.06),pad,s*.15)
 }
 g.position.x=x
 return g
}
function door(kit,side){
 const g=new T.Group(),{hide,pad,chrome,carpet}=kit,x=y=>side*(.655+(y-.3)*.055)
 const put=(geo,m)=>{const o=new T.Mesh(geo,m);g.add(o);return o}
 const panel=(y0,y1,m,z0=-.72,z1=1.0,dx=0)=>put(sheet([x(y0)-side*dx,y0,z0],[x(y0)-side*dx,y0,z1],[x(y1)-side*dx,y1,z1],[x(y1)-side*dx,y1,z0]),m)
 panel(.26,.5,carpet,-.72,.57);panel(.5,.965,hide,-.72,.57);panel(.26,.86,kit.quarter,.57,1.0,.035);panel(.86,.965,hide,.57,1.0,.035)
 const top=put(profile([[-.56,.935],[-.56,.975],[.52,.975],[.52,.935]],.045,.014,false),pad);top.position.x=x(.96)-side*.012
 const rest=put(profile([[-.28,.66],[-.24,.7],[.2,.7],[.25,.66],[.18,.625],[-.2,.625]],.07,.018),pad);rest.position.x=x(.66)-side*.035
 const pocket=put(profile([[-.4,.34],[-.42,.5],[.3,.5],[.3,.34]],.05,.014,false),hide);pocket.position.x=x(.42)-side*.025
 put(rod([x(.83)-side*.012,.83,-.19],[x(.83)-side*.012,.83,-.08],.009),chrome)
 const hub=[x(.6)-side*.01,.585,-.33];put(rod(hub,[hub[0]-side*.03,hub[1],hub[2]],.012),chrome);put(rod([hub[0]-side*.03,...hub.slice(1)],[hub[0]-side*.034,.52,-.3],.006),chrome);put(new T.SphereGeometry(.013,14,10).translate(hub[0]-side*.045,.52,-.3),pad)
 // Seam and bright strip on the card.
 put(rod([x(.79)-side*.003,.79,-.55],[x(.79)-side*.003,.79,.5],.0025),chrome)
 return g
}
function dashboard(kit){
 const g=new T.Group(),{pad,black,chrome,hide}=kit
 const put=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
 put(profile([[-.55,1.016],[-.528,1.008],[-.522,.99],[-.522,.845],[-.512,.828],[-.515,.79],[-.545,.765],[-.62,.75],[-.7,.76],[-.7,1.0]],1.36,.012,false),pad)
 // Trim strip from the instruments to the passenger's door, glovebox, vents and switches.
 put(new T.BoxGeometry(.69,.036,.006),black,.318,.868,-.5185);put(new T.BoxGeometry(.69,.0025,.008),chrome,.318,.887,-.518);put(new T.BoxGeometry(.69,.0025,.008),chrome,.318,.849,-.518)
 put(new T.BoxGeometry(.37,.004,.004),black,.42,.84,-.511);put(new T.BoxGeometry(.05,.012,.01),chrome,.42,.868,-.514)
 for(const [x,w] of [[.06,.16],[.52,.16]]){put(new T.BoxGeometry(w,.026,.006),black,x,.965,-.5195);for(let i=0;i<3;i++)put(new T.BoxGeometry(w*.94,.0024,.007),pad,x,.956+i*.009,-.518)}
 for(const [x,y] of [[-.59,.868],[-.545,.868],[-.13,.868],[-.09,.868]]){const knob=put(new T.CylinderGeometry(.0105,.012,.02,20),black,x,y,-.51);knob.rotation.x=PI/2;const cap=put(new T.CircleGeometry(.0055,16),chrome,x,y,-.4995);cap.rotation.x=0}
 put(new T.CylinderGeometry(.011,.011,.008,20),chrome,-.6,.91,-.518).rotation.x=PI/2
 // Housing for the radio under the strip.
 put(profile([[-.56,.845],[-.517,.845],[-.514,.765],[-.56,.765]],.23,.006,false),black,.02)
 put(new T.BoxGeometry(1.24,.1,.02),hide,0,.72,-.57).rotation.x=.5
 return g
}
function controlsAndFloor(kit){
 const g=new T.Group(),{carpet,black,chrome,pad,hide,cloth}=kit
 const put=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
 put(sheet([-.66,.275,-.56],[-.66,.275,.56],[.66,.275,.56],[.66,.275,-.56]),carpet)
 put(sheet([-.68,.275,-.56],[.68,.275,-.56],[.68,.5,-.72],[-.68,.5,-.72]),carpet);put(sheet([-.69,.5,-.72],[.69,.5,-.72],[.69,.78,-.69],[-.69,.78,-.69]),carpet)
 put(profile([[-.6,.27],[-.6,.4],[-.3,.37],[.5,.37],[.6,.4],[.6,.27]],.2,.035,false),carpet)
 // Long gear lever with a boot, handbrake and the two heater levers.
 put(new T.CylinderGeometry(.018,.052,.07,20),black,0,.4,-.12);put(rod([0,.42,-.12],[-.005,.655,-.06],.0065,.005),chrome);put(new T.SphereGeometry(.0225,22,16),black,-.005,.668,-.057).scale.set(1,1.18,1)
 put(rod([.035,.4,.12],[.035,.475,-.05],.011,.011),black);put(rod([.035,.468,-.035],[.035,.482,-.065],.0135),pad)
 for(const x of [-.035,-.06]){put(rod([x,.38,.06],[x,.43,.0],.004),chrome);put(new T.SphereGeometry(.009,12,10),black,x,.435,-.005)}
 // Floor-hinged pedals.
 for(const [x,w,z] of [[-.44,.05,-.52],[-.34,.056,-.52],[-.235,.045,-.5]]){put(rod([x,.275,z+.03],[x,.41,z-.03],.007),black);const p=put(new T.BoxGeometry(w,w>.046?.05:.15,.012),pad,x,w>.046?.42:.37,z-.02);p.rotation.x=-.5}
 // Small rear seats and the carpeted shelf.
 for(const x of [-.31,.31]){put(profile([[.58,.28],[.56,.46],[.62,.49],[.86,.44],[.9,.28]],.46,.03),hide,x);put(profile([[.8,.42],[.86,.43],[1.0,.86],[.98,.915],[.93,.9],[.82,.56]],.46,.03),hide,x);put(profile([[.575,.34],[.56,.472],[.63,.502],[.85,.452],[.85,.34]],.3,.012),cloth,x)}
 put(sheet([-.69,.915,.97],[.69,.915,.97],[.69,.275,.57],[-.69,.275,.57]),carpet)
 return g
}
// Cars whose models came with an empty shell. "skin" is how far the door skin is from the middle,
// in cm, at each station along the car: 35 cm and 55 cm below the eye and at the floor.
const stations=[-.74,-.5,-.25,0,.25,.5,.72,.95]
const shells={
 12:{skin:[[63,65.8,68.2,69.6,70,69,67,63.5],[64,66.9,68.9,70.3,70.9,70.4,60,47],[58,60,61,61,61,61,48,47]],floor:-.93,hide:'#8f866f',cloth:'#a39a82',carpet:'#2a2826',rear:true},
 13:{skin:[[82,82,82,82,82,82],[81,81,81,81,81,80],[78.8,78.8,78.8,78.8,79,78]],floor:-.7,hide:'#a8875a',cloth:'#b4936a',carpet:'#3a2c20'},
 14:{skin:[[74.6,75,75.5,75.9,76,75.7,75.4,75],[74,74.6,74.8,75,75,74.4,74,49],[71.4,71.9,72,72.5,72.7,72,72,46]],floor:-.85,hide:'#2b2a29',cloth:'#3a3835',carpet:'#1d1c1c',rear:true},
 23:{skin:[[79,78,77,76,74,71],[80,80,79,78.5,78,74],[79.5,79.5,79.5,79.5,79.3,76]],floor:-.75,hide:'#22314f',cloth:'#2f4673',carpet:'#1b1b1c'},
 27:{skin:[[72,72,72,72,71.9,71.9,71.8,71.8],[71,71,71,70.9,70.9,70.8,70.8,45],[65.5,65.5,65.4,65.4,65.4,65.3,65.3,45]],floor:-.79,hide:'#7c2c22',cloth:'#8f4233',carpet:'#2b2522',rear:true},
 29:{skin:[[73.5,73.4,73.3,73.3,73.3,73],[61.8,62.3,62.8,63.3,63.7,52],[61.3,61.5,61.7,61.9,62,50]],floor:-.77,hide:'#232221',cloth:'#2e2c2a',carpet:'#1b1a1a'},
 33:{skin:[[72.4,72.6,73,74,76.5,78],[79.5,79.6,79.6,79.6,79.5,64],[75.5,75.6,75.6,75.6,75.5,64]],floor:-.8,hide:'#1d1d1f',cloth:'#2b2b2e',carpet:'#171718',deck:[1.86,.765,.64]}
}
// The MGB's side windows are painted on as polished metal: leave those texels out.
function openWindows(mesh){
 if(!mesh)return
 mesh.material=mesh.material.clone()
 mesh.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   {vec3 c=diffuseColor.rgb;if(roughnessFactor<.06&&metalnessFactor>.9&&max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))<.03)discard;}`)
 }
}
// A door lining between two heights that follows the skin.
function lining(s,z,lower,upper){
 const pos=[],uv=[],index=[],n=lower.x.length
 for(const {y,x} of [lower,upper])for(let i=0;i<n;i++){pos.push(s*x[i]/100,y,z+stations[i]);uv.push(stations[i]*2,y*2)}
 for(let i=0;i<n-1;i++)index.push(i,i+1,n+i+1,i,n+i+1,n+i)
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals()
 return geo
}
export function fitOut(body,id){
 const spec=shells[id];if(!spec)return
 // The 250 GTO is boxed in by two walls right through the seats.
 if(id===23){const all=[];body.traverse(o=>{if(o.isMesh)all.push(o)});for(const o of all)strip(body,o,(p,n)=>Math.abs(n.x)>.8&&p.every(v=>Math.abs(v.x)>.34&&Math.abs(v.x)<.5&&v.y<.74&&v.y>.18)&&Math.max(...p.map(v=>v.z))-Math.min(...p.map(v=>v.z))>.05)}
 if(id===23){const all=[];body.traverse(o=>{if(o.isMesh)all.push(o)});for(const o of all)strip(body,o,p=>p.every(v=>Math.abs(v.x)>.2&&Math.abs(v.x)<.48&&v.y>.27&&v.y<.95&&v.z>-.05&&v.z<.52))}
 // The Fairlady is closed at the sills by a lid with two headrests on it.
 if(id===33)strip(body,body.getObjectByName('Body_Black_0'),(p,n)=>Math.abs(n.y)>.9&&within(p,[-.68,.68],[.74,.78],[-.5,1.87])||within(p,[-.53,.53],[.7,1.09],[.44,.64]))
 if(id===29)openWindows(body.getObjectByName('polySurface33_lambert1_0'))
 const [x,y,back]=body.userData.eye,z=-back,cabin=Object.assign(new T.Group(),{name:'Cabin'}),{skin,floor}=spec,belt=-.245,top=skin[0].map(v=>v-3.6),a=top[2]/100,b=skin[0][2]/100,c=skin[2][2]/100
 const kit={hide:std(0xffffff,.66,0,{map:canvasMap(256,grain(spec.hide,.07),5),side:T.DoubleSide}),cloth:std(0xffffff,.9,0,{map:canvasMap(128,grain(spec.cloth,.12),9)}),pad:std(0x18181a,.75),black:std(0x101012,.42),chrome:std(0xc6c9cd,.25,.9),carpet:std(0xffffff,1,0,{map:canvasMap(128,grain(spec.carpet,.16),6),side:T.DoubleSide})}
 const put=(geo,m,px=0,py=0,pz=0)=>{const o=new T.Mesh(geo,m);o.position.set(px,py,pz);cabin.add(o);return o}
 // The seats are drawn for the 911's eye point; move them under this driver.
 const row=new T.Group();row.position.set(0,y-1.04,z-.24);for(const s of [-1,1])row.add(seat(kit,s*Math.abs(x),true))
 cabin.add(row)
 const fy=y+floor,end=stations[skin[0].length-1]
 for(const s of [-1,1]){
  put(new T.BoxGeometry(.4,Math.max(.02,y-.74-fy),.42),kit.pad,s*Math.abs(x),(y-.74+fy)/2,z-.12)
  const levels=[[belt,top],[-.35,skin[0]],[-.55,skin[1]],[floor+.01,skin[2]]].map(([dy,x])=>({y:y+dy,x}))
  ;[kit.hide,kit.hide,kit.carpet].forEach((m,i)=>put(lining(s,z,levels[i+1],levels[i]),m))
  const line=(dy,x,r,m,inset)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(x.map((v,i)=>new T.Vector3(s*(v/100-inset),y+dy,z+stations[i]))),30,r,8),m)
  line(belt,top,.011,kit.pad,0);line(-.35,skin[0],.003,kit.chrome,.002)
  put(profile([[-.45,-.4],[-.42,-.37],[.05,-.37],[.09,-.4],[.04,-.43],[-.38,-.43]],.055,.016),kit.pad,s*(b-.03),y,z)
  const hub=[s*(b-.01),y-.47,z-.42];put(rod(hub,[hub[0]-s*.03,hub[1],hub[2]],.011),kit.chrome);put(rod([hub[0]-s*.03,hub[1],hub[2]],[hub[0]-s*.034,hub[1]-.06,hub[2]+.03],.005),kit.chrome)
 }
 put(sheet([-c,fy,z-.62],[-c,fy,z+end],[c,fy,z+end],[c,fy,z-.62]),kit.carpet)
 put(sheet([-c,fy,z-.62],[c,fy,z-.62],[c,y-.42,z-.86],[-c,y-.42,z-.86]),kit.carpet)
 put(profile([[-.7,0],[-.7,.13],[-.3,.11],[end,.11],[end,0]],.17,.03,false),kit.carpet,0,fy,z)
 put(new T.CylinderGeometry(.015,.045,.06,18),kit.black,0,fy+.14,z-.34);put(rod([0,fy+.16,z-.34],[0,fy+.36,z-.27],.006,.005),kit.chrome);put(new T.SphereGeometry(.02,20,14),kit.black,0,fy+.37,z-.267)
 for(const dx of [-.1,0,.1]){const p=put(new T.BoxGeometry(dx===.1?.042:.055,dx===.1?.13:.05,.012),kit.pad,x+dx,fy+.13,z-.7);p.rotation.x=-.5;put(rod([x+dx,fy,z-.68],[x+dx,fy+.13,z-.71],.006),kit.black)}
 if(spec.rear){
  put(profile([[.44,-.72],[.42,-.5],[.5,-.46],[.8,-.5],[.84,-.72]],2*Math.min(...skin.map(r=>r.at(-1)))/100-.02,.03),kit.hide,0,y,z)
  put(profile([[.72,-.52],[.78,-.52],[.95,-.2],[.94,-.14],[.88,-.14],[.74,-.4]],2*Math.min(skin[0].at(-1)/100,.66)-.06,.03),kit.hide,0,y,z)
 }else put(sheet([-b,y-.2,z+end+.02],[b,y-.2,z+end+.02],[c,fy,z+end-.08],[-c,fy,z+end-.08]),kit.carpet)
 // The ledge between the dashboard and the windscreen.
 if(id===33)put(sheet([-.66,.764,z-.66],[-.66,.764,z-.85],[.66,.764,z-.85],[.66,.764,z-.66]),new T.MeshStandardMaterial({color:0x131315,roughness:.9,side:T.DoubleSide}))
 if(spec.deck){const [far,h,w]=spec.deck,near=z+end+.02;put(sheet([-w,y-.2,near],[-w,h,far],[w,h,far],[w,y-.2,near]),kit.carpet)}
 cabin.traverse(o=>{if(o.isMesh)o.receiveShadow=true});body.add(cabin)
}
export function build911(body){
 strip(body,body.getObjectByName('Object_55'),(p,n)=>
  within(p,[-.76,.76],[.885,.985],[-.56,1.0])&&Math.abs(n.y)>.5||
  within(p,[-.74,.74],[.87,1.04],[-.6,-.3])||
  within(p,[-.6,.6],[.82,1.22],[.3,.5])||
  within(p,[-.52,-.09],[.89,1.1],[-.45,-.3]))
 const kit={
  hide:std(0xffffff,.62,0,{map:canvasMap(256,grain('#8a5f3c',.07),5)}),cloth:std(0xffffff,.92,0,{map:canvasMap(256,tartan,7)}),
  pad:std(0x131315,.8),quarter:std(0x0c0c0d,1,0,{side:T.DoubleSide}),black:std(0x101012,.42),chrome:std(0xc6c9cd,.25,.9),carpet:std(0xffffff,1,0,{map:canvasMap(128,grain('#3b2b20',.16),6),side:T.DoubleSide})
 }
 kit.hide.side=T.DoubleSide
 const cabin=new T.Group(),{mount,wheel}=steering(kit)
 cabin.name='Cabin'
 cabin.add(dashboard(kit),controlsAndFloor(kit),seat(kit,-.34),seat(kit,.34),door(kit,-1),door(kit,1),mount)
 cabin.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 body.add(cabin)
 body.userData.wheel={...WHEEL,mount}
 body.userData.steer=a=>{wheel.rotation.z=-a}
}
