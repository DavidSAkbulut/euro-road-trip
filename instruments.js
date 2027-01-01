import {consoleFor} from './consoles.js'
import * as T from 'three'

// Driver-facing surfaces in vehicle coordinates (metres). Keep depth testing
// so steering wheels and binnacles occlude the instruments naturally.
const layouts={
 3:[-.34,.963,-.27,.356,.108,0],
 4:[-.336,.84,-.524,.25,.135,.14],
 5:[-.356,1.112,-.247,.395,.101,.10],
 6:[-.456,.942,-.162,.301,.145,.08],
 7:[-.267,.78,-.224,.279,.136,.08],
 8:[-.279,1.081,-.32,.195,.093,.15],
 9:[-.327,.847,-.071,.102,.069,.29],
 10:[-.451,.846,-.242,.266,.124,.12],
 11:[-.32,.86,-.236,.315,.156,.06]
}
export function instruments(root){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=960;canvas.height=420
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const panel=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,toneMapped:false,depthWrite:false}))
 panel.renderOrder=8;root.add(panel)
 let prev=-1,stamp=-1
 function disc(x,y,r,color){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
 }
 function text(s,x,y,size,color){
  g.fillStyle=color;g.font='bold '+size+'px Arial';g.fillText(s,x,y)
 }
 function box(x,y,w,h,r,color){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()
 }
 function dial(x,y,r,type,maxValue,yellow=false,half=false){
  const tach=type==='rpm',small=type!=='rpm'&&type!=='speed'
  const value=({rpm:motion.needle/1000,speed:motion.kph,oil:motion.oil,temp:motion.temp,fuel:motion.fuel})[type]
  const ink=yellow?'#1a1510':nightfall>.35||beam?'#ffe2ac':'#f4f3e7'
  g.save();g.translate(x,y)
  const metal=g.createLinearGradient(0,-r,0,r)
  ;['#fffbdf','#635e55','#211e19','#e7e5d7','#75695d'].forEach((c,i)=>metal.addColorStop(i/4,c))
  if(half){g.beginPath();g.rect(-r,-r,r*2,r*1.14);g.clip()}
  disc(0,0,r,metal);disc(0,0,r*.947,'#050505')
  const face=g.createRadialGradient(0,-.37*r,0,0,0,r)
  face.addColorStop(0,yellow?'#ffdc51':car===5?'#433124':'#252a2d')
  face.addColorStop(1,yellow?'#b07612':'#060709')
  disc(0,0,r*.914,face)
  const span=half?Math.PI:4.65,count=small?4:tach?maxValue:maxValue/20
  for(let i=0;i<=count*4;i++){
   const k=i/(count*4),a=(k-.5)*span,major=i%4===0
   const c=tach&&k*maxValue*1000>=chassis[car].redline*.94?'#ff4632':ink
   g.save();g.rotate(a);g.fillStyle=c
   g.fillRect(-r*.01,-r*.866,r*(major?.025:.011),r*(major?.115:.055));g.restore()
   if(major&&(count<(half?9:12)||i%8===0)){
    const label=type==='fuel'?['E','','½','','F'][i/4]:Math.round(k*maxValue)
    text(label,r*.629*Math.sin(a),-r*.629*Math.cos(a),r*(small?.19:half?.109:.142),c)
   }
  }
  if(!half)text(({rpm:'×1000',speed:'km/h',temp:'°C',oil:'bar',fuel:'FUEL'})[type],0,-.272*r,r*.128,ink)
  if(!small&&!half){
   box(-.32*r,.31*r,.64*r,.22*r,3,'#080906')
   text(tach?drivetrain.label:(motion.odometer/1000).toFixed(1),0,.423*r,.16*r,yellow?'#ffc82a':ink)
  }
  g.save();g.rotate((Math.min(1,Math.max(0,value/maxValue))-.5)*span)
  g.fillStyle=yellow?'#27221d':'#fa5933';g.beginPath()
  g.moveTo(0,-r*.84);g.lineTo(r*.034,r*.18);g.lineTo(-r*.034,r*.18);g.fill()
  g.restore();disc(0,0,r*.107,metal);disc(0,0,r*.072,'#161414')
  g.restore()
 }
 return (boom,choice,body,flash)=>{
  panel.visible=boom<.18
  if(!panel.visible)return
  let [x,y,z,w,h,tilt]=layouts[car]||layouts[9]
  if(car>=12){
   ;({x,y,z,width:w}=consoleFor(car,body).dials);h=w*.47;tilt=.2
  }
  panel.position.set(x,y,z).applyQuaternion(body.quaternion).add(body.position)
  panel.quaternion.copy(body.quaternion);panel.rotateX(-tilt)
  panel.scale.set(w,h,1)
  const tick=Math.floor(t*30)
  if(prev===car&&stamp===tick&&panel.userData.lamp===beam&&panel.userData.choice===choice)return
  if(car===9&&prev===9){
   const reading=[Math.round(Math.abs(speed)),Math.floor(motion.needle/chassis[car].redline*24),drivetrain.label,Math.round(drivetrain.rpm/10),beam,flash?choice:0,keys.has(motion.reverse?'ArrowUp':'ArrowDown')||motion.accel<-1.8].join('|')
   if(panel.userData.display===reading)return
   panel.userData.display=reading
  }else panel.userData.display=''
  panel.userData.lamp=beam;panel.userData.choice=choice
  stamp=tick;prev=car
  g.resetTransform();g.clearRect(0,0,960,420)
  const a=420*w/h
  g.scale(960/a,1);g.translate(a/2,210)
  g.textAlign='center';g.textBaseline='middle'
  const maxRPM=Math.ceil(chassis[car].redline/1000)
  const dark='#090b0c',pale='#fff1cc'
  let lamps=167
  if(car===9){
   box(-302,-208,604,416,27,'#272729');box(-284,-188,568,376,12,'#0e1719')
   const n=Math.floor(motion.needle/chassis[car].redline*24)
   for(let i=0;i<24;i++)box(-260+i*22,-164,16,43,3,i>=n?'#263539':i>20?'#ff3e1a':i>16?'#ffbd50':'#a0f4be')
   text(Math.round(Math.abs(speed)),-72,-3,173,pale);text('km/h',-65,95,40,pale)
   text(drivetrain.label,167,-25,93,'#ffb447')
   text(Math.round(drivetrain.rpm/10)*10,167,71,48,pale)
   lamps=149
  }else if(car===6||car===8){
   box(-a*.48,-194,a*.96,388,36,car===8?'#766252':'#401615')
   box(-a*.46,-183,a*.92,366,30,dark)
   dial(0,102,car===6?308:280,'speed',car===8?140:220,false,true)
   text(Math.round(drivetrain.rpm)+' rpm',0,9,24,pale)
   lamps=154
  }else if(car===3){
   box(-a*.495,-181,a*.99,380,145,dark)
   dial(-520,32,104,'fuel',1);dial(-281,0,133,'oil',6)
   dial(0,-22,157,'rpm',maxRPM);dial(284,0,132,'speed',300);dial(522,32,104,'temp',120)
  }else if(car===4){
   box(-411,-172,822,345,52,dark)
   dial(0,-23,174,'rpm',maxRPM,true)
   text(Math.round(Math.abs(speed)),-284,-12,89,pale);text('km/h',-284,61,31,pale)
   text(drivetrain.label,274,-10,102,pale)
   lamps=154
  }else if(car===5){
   ;['fuel','speed','rpm','oil'].forEach((k,i)=>dial((i-1.5)*400,0,183,k,[1,160,maxRPM,6][i]))
   lamps=154
  }else{
   const gap=car===7?205:car===11?199:197
   dial(-gap,car===7?-8:0,car===7?179:gap-12,'speed',car===10?320:car===7?200:260)
   dial(gap,car===7?9:0,car===7?179:gap-12,'rpm',maxRPM)
   lamps=161
  }
  box(-135,lamps-23,270,46,15,dark)
  text('◀',-101,lamps,45,choice<0&&flash?'#58ff77':'#233b2a')
  text('▶',101,lamps,45,choice>0&&flash?'#58ff77':'#233b2a')
  text(beam===2?'≡D':'☼',-42,lamps,31,beam===2?'#46b5ff':beam?'#8fdf96':'#333')
  text('(!)',44,lamps,30,keys.has(motion.reverse?'ArrowUp':'ArrowDown')||motion.accel<-1.8?'#ff4328':'#45251b')
  map.needsUpdate=true
 }
}
