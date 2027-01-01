import * as T from 'three'

// A 1960s push-button car radio: walnut panel, double chrome frame, VOLUME and
// TUNING knobs beside the dial, and six station buttons under it.
// Sizes are relative to the radio group, which the cockpit scales to metres.
const WIDTH=1.2,HEIGHT=.33,PRESETS=6
const DIAL={x0:-.215,x1:.215,y:.052}
const BUTTON={width:.092,height:.058,gap:.112,y:-.095}
const KNOB=.476
export const PANEL_WIDTH=1.36

function rounded(w,h,r,path=new T.Shape()){
 const x=-w/2,y=-h/2
 path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r)
 path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
 path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r)
 path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y)
 return path
}
function frame(w,h,border,r,depth){
 const shape=rounded(w,h,r)
 shape.holes.push(rounded(w-border*2,h-border*2,Math.max(.004,r-border*.6),new T.Path()))
 return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:border*.3,bevelThickness:border*.35,bevelSegments:4,curveSegments:8})
}
function canvasTexture(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d'),w,h)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 return texture
}
// Burr walnut: warm base, soft dark clouds and fine figure.
function walnut(g,w,h){
 g.fillStyle='#6b3416';g.fillRect(0,0,w,h)
 for(let i=0;i<420;i++){
  const x=Math.random()*w,y=Math.random()*h,r=8+Math.random()*46
  const cloud=g.createRadialGradient(x,y,0,x,y,r),dark=Math.random()<.55
  cloud.addColorStop(0,dark?'#2c100566':'#a75a2647');cloud.addColorStop(1,'#00000000')
  g.fillStyle=cloud;g.fillRect(x-r,y-r,r*2,r*2)
 }
 g.lineWidth=1
 for(let i=0;i<240;i++){
  const x=Math.random()*w,y=Math.random()*h
  g.strokeStyle=Math.random()<.6?'#1e090340':'#c57a3a30';g.beginPath();g.moveTo(x,y)
  g.bezierCurveTo(x+30,y-14+Math.random()*28,x+60,y-14+Math.random()*28,x+70+Math.random()*50,y-10+Math.random()*20);g.stroke()
 }
}
// What polished chrome sees: bright sky, a dark horizon line and a warm ground.
// The real surroundings would tint the flat faces meadow green.
export function studio(){
 const texture=canvasTexture(64,256,(g,w,h)=>{
  const sky=g.createLinearGradient(0,0,0,h)
  ;[[0,'#ffffff'],[.3,'#d9e0e6'],[.46,'#f6f7f7'],[.5,'#5d6064'],[.54,'#2e2c2a'],[.68,'#8b8178'],[1,'#d8cdbf']].forEach(([at,c])=>sky.addColorStop(at,c))
  g.fillStyle=sky;g.fillRect(0,0,w,h)
 })
 texture.mapping=T.EquirectangularReflectionMapping
 return texture
}
// Turned metal: bright and dark sectors around the knob's centre.
function brushed(g,w){
 const cone=g.createConicGradient(.5,w/2,w/2)
 ;['#f4f1ea','#8f8c86','#dedad2','#77746f','#f7f4ee','#96938c','#e3dfd7','#7d7a75','#f4f1ea'].forEach((c,i)=>cone.addColorStop(i/8,c))
 g.fillStyle=cone;g.fillRect(0,0,w,w)
 for(let r=2;r<w/2;r+=2){g.strokeStyle=r%4?'#ffffff12':'#00000014';g.beginPath();g.arc(w/2,w/2,r,0,Math.PI*2);g.stroke()}
}
function lettering(g,w,h){
 const px=x=>(x/WIDTH+.5)*w,py=y=>(.5-y/HEIGHT)*h,size=n=>n/HEIGHT*h
 const back=g.createLinearGradient(0,0,0,h)
 back.addColorStop(0,'#1d1a17');back.addColorStop(.5,'#12100e');back.addColorStop(1,'#0b0a09')
 g.fillStyle=back;g.fillRect(0,0,w,h)
 const glow=g.createRadialGradient(px(0),py(DIAL.y),10,px(0),py(DIAL.y),size(.36))
 glow.addColorStop(0,'#3a2a16');glow.addColorStop(1,'#17120c')
 g.fillStyle=glow;g.fillRect(px(-.345),py(.134),px(.345)-px(-.345),py(-.036)-py(.134))
 g.fillStyle='#f1e8d6';g.strokeStyle='#f1e8d6';g.textBaseline='middle';g.textAlign='center'
 g.font=`500 ${size(.026)}px "Arial Narrow",Arial,sans-serif`;g.letterSpacing=size(.004)+'px'
 g.fillText('VOLUME',px(-KNOB),py(.117));g.fillText('TUNING',px(KNOB),py(.117))
 g.letterSpacing='0px';g.font=`500 ${size(.036)}px "Arial Narrow",Arial,sans-serif`
 const span=DIAL.x1-DIAL.x0,line=DIAL.y
 ;[[88,92,96,100,104,108],[530,700,900,1200,1600]].forEach((marks,row)=>{
  const y=line+(row?-.041:.041)
  g.textAlign='left';g.fillText(row?'AM':'FM',px(-.325),py(y))
  g.textAlign='right';g.font=`500 ${size(.027)}px "Arial Narrow",Arial,sans-serif`
  g.fillText(row?'kHz':'MHz',px(.325),py(y))
  g.textAlign='center';g.font=`500 ${size(.036)}px "Arial Narrow",Arial,sans-serif`
  marks.forEach((mark,i)=>g.fillText(mark,px(DIAL.x0+span*i/(marks.length-1)),py(y)))
 })
 g.lineWidth=size(.0045);g.beginPath();g.moveTo(px(-.325),py(line));g.lineTo(px(.325),py(line));g.stroke()
 for(let i=0;i<=20;i++){
  const x=px(DIAL.x0+span*i/20),major=i%4===0
  g.lineWidth=size(major?.004:.0025);g.beginPath();g.moveTo(x,py(line+(major?.016:.009)));g.lineTo(x,py(line-(major?.016:.009)));g.stroke()
 }
}
export function createRadio(parent){
 const group=new T.Group();group.scale.setScalar(.85);group.position.y=.075;parent.add(group)
 const reflection=studio()
 const chrome=new T.MeshStandardMaterial({color:0xe9e6e0,metalness:1,roughness:.16,envMap:reflection})
 const dark=new T.MeshStandardMaterial({color:0x141210,roughness:.55})
 const wood=new T.MeshPhysicalMaterial({map:canvasTexture(1024,384,walnut),roughness:.36,clearcoat:.9,clearcoatRoughness:.12,emissive:0x120804})
 const metal=new T.MeshStandardMaterial({map:canvasTexture(256,256,brushed),metalness:.8,roughness:.3,envMap:reflection})
 function add(geometry,material,x=0,y=0,z=0,to=group){
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);to.add(mesh);return mesh
 }
 add(new T.BoxGeometry(PANEL_WIDTH,.45,.05),wood,0,0,-.03)
 // A shallow housing closes the gap to the dashboard behind.
 add(new T.BoxGeometry(PANEL_WIDTH-.05,.4,.22),dark,0,0,-.16)
 for(const y of [-.232,.232])add(new T.CapsuleGeometry(.0135,PANEL_WIDTH-.03,4,12),chrome,0,y,0).rotation.z=Math.PI/2
 add(frame(WIDTH+.035,HEIGHT+.035,.03,.035,.016),chrome,0,0,-.004)
 const face=add(new T.PlaneGeometry(WIDTH-.02,HEIGHT-.02),new T.MeshBasicMaterial({map:canvasTexture(2048,564,lettering),toneMapped:false}),0,0,.001)
 add(frame(.735,.3,.015,.02,.01),chrome,0,0,.003)
 add(new T.BoxGeometry(.71,.01,.014),chrome,0,-.047,.008)
 const needle=add(new T.BoxGeometry(.0075,.15,.004),new T.MeshBasicMaterial({color:0xff4a1c,toneMapped:false}),0,DIAL.y,.006)
 const key=new T.ExtrudeGeometry(rounded(BUTTON.width,BUTTON.height,.008),{depth:.016,bevelEnabled:true,bevelSize:.005,bevelThickness:.007,bevelSegments:4})
 // Slightly domed faces catch a highlight the way pressed chrome keys do.
 for(let i=0,p=key.attributes.position,n=key.attributes.normal;i<p.count;i++)if(n.getZ(i)>.9){
  const v=new T.Vector3(p.getX(i)*3,p.getY(i)*13,1).normalize();n.setXYZ(i,v.x,v.y,v.z)
 }
 const keys=Array.from({length:PRESETS},(_,i)=>{
  const x=(i-(PRESETS-1)/2)*BUTTON.gap
  add(new T.BoxGeometry(BUTTON.width+.016,BUTTON.height+.018,.004),dark,x,BUTTON.y-.003,.002)
  return add(key,chrome,x,BUTTON.y,.008)
 })
 const grip=new T.CylinderGeometry(.071,.075,.052,96)
 for(let i=0,p=grip.attributes.position;i<p.count;i++){
  const a=Math.atan2(p.getZ(i),p.getX(i)),r=Math.hypot(p.getX(i),p.getZ(i))
  if(r>.05){const k=1+.018*Math.sign(Math.sin(a*48));p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}
 }
 grip.computeVertexNormals()
 const [volume,tuning]=[-KNOB,KNOB].map(x=>{
  const knob=new T.Group();knob.position.set(x,-.022,0);group.add(knob)
  add(new T.CylinderGeometry(.088,.094,.014,48),chrome,0,0,.008,knob).rotation.x=Math.PI/2
  add(grip,chrome,0,0,.036,knob).rotation.x=Math.PI/2
  add(new T.TorusGeometry(.066,.006,10,48),chrome,0,0,.063,knob)
  add(new T.CircleGeometry(.064,48),metal,0,0,.0645,knob)
  add(new T.BoxGeometry(.0045,.024,.003),dark,0,.045,.065,knob)
  return knob
 })
 // One invisible sheet in front of everything receives the clicks.
 const touch=add(new T.PlaneGeometry(WIDTH,HEIGHT),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}),0,0,.07)
 const number=()=>Math.max(0,(Number($('preset').textContent)||1)-1)
 const changeVolume=step=>{$('volume').value=Number($('volume').value)+step;$('volume').oninput()}
 // Left half of a knob turns it down or back, right half up or forward.
 function press({x,y}){
  const px=(x-.5)*WIDTH,py=(y-.5)*HEIGHT
  if(Math.abs(px)>.375){
   // As on the real sets, the volume knob also switches the radio on.
   if(px<0&&$('play').textContent==='▶')$('play').click()
   else if(px<0)changeVolume(px<-KNOB?-10:10)
   else $(px<KNOB?'prev':'next').click()
  }else if(py<-.047){
   const i=Math.round(px/BUTTON.gap+(PRESETS-1)/2)
   if(i>=0&&i<PRESETS)window.tuneRadio?.(i)
  }else $('play').click()
 }
 const polished=[chrome,metal]
 let at=null
 function update(dt,light=1){
  for(const m of polished)m.envMapIntensity=.25+.95*light
  const n=number(),spread=n<PRESETS?(n+.5)/PRESETS:((n*13)%94+3)/100
  const target=DIAL.x0+(DIAL.x1-DIAL.x0)*spread
  at=at===null?target:at+(target-at)*(1-Math.exp(-dt*6))
  needle.position.x=at
  tuning.rotation.z=-at*14
  volume.rotation.z=2.3-4.6*Number($('volume').value)/100
  keys.forEach((mesh,i)=>{mesh.position.z+=((i===n?-.003:.008)-mesh.position.z)*(1-Math.exp(-dt*18))})
 }
 return {face,touch,press,update}
}
