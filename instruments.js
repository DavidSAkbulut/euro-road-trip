import {clusters} from './clusters.js'
import {consoleFor} from './consoles.js'
import {say,plate} from './gauges.js'
import * as T from 'three'

// The faces are drawn once per car; afterwards only the pointers move.
// Depth testing stays on so steering wheels hide the instruments naturally.
const MM=.001
const basic=(color,extra)=>new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,...extra})
function picture(w,h,px){
 const canvas=document.createElement('canvas');canvas.width=px;canvas.height=Math.max(8,Math.round(px*h/w))
 const map=new T.CanvasTexture(canvas),g=canvas.getContext('2d');map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const paint=draw=>{g.resetTransform();g.clearRect(0,0,canvas.width,canvas.height);g.setTransform(px/w,0,0,px/w,canvas.width/2,canvas.height/2);draw(g);map.needsUpdate=true}
 const mesh=new T.Mesh(new T.PlaneGeometry(w*MM,h*MM),basic(0xffffff,{map,transparent:true,depthWrite:false}))
 return {mesh,paint}
}
function hand(n){
 const g=new T.Group(),w=n.width/2*MM,a=n.length*MM,b=(n.start?-n.start:n.tail)*MM
 const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute([-w,-b,0,w,-b,0,w*.35,a,0,-w,-b,0,w*.35,a,0,-w*.35,a,0],3))
 const needle=new T.Mesh(shape,basic(n.color));needle.renderOrder=10;g.add(needle)
 if(n.hub){const hub=new T.Mesh(new T.CircleGeometry(n.hub*MM,24),basic(n.cap));hub.position.z=.0006;hub.renderOrder=11;g.add(hub)}
 g.position.set(n.pivot[0]*MM,-n.pivot[1]*MM,.0012)
 return g
}
const ray=new T.Raycaster(),from=new T.Vector3(),way=new T.Vector3()
// Lay a gauge on the model's own dashboard: depth at the centre, lean from above and below.
function rest(body,x,y,h,start){
 const depth=dy=>{
  from.set(x,y+dy,start).applyMatrix4(body.matrixWorld);way.set(0,0,-1).transformDirection(body.matrixWorld);ray.set(from,way);ray.far=.4
  const hit=ray.intersectObject(body,true).find(i=>i.object.visible&&!i.object.userData.lamp);return hit?start-hit.distance:null
 }
 const d=h*.3,mid=depth(0),up=depth(d),down=depth(-d)
 if(mid===null&&up===null&&down===null)return null
 const known=[mid,up,down].filter(v=>v!==null).sort((a,b)=>a-b)
 let tilt=up!==null&&down!==null?Math.atan2(down-up,2*d):0
 if(Math.abs(tilt)>.6)tilt=0
 return {z:(tilt?(up+down)/2:known[known.length>>1])+.003,tilt}
}
const stamps={left:'◀',right:'▶',beam:'≡D',brake:'(!)'}
const lampColors={left:'#3dff6a',right:'#3dff6a',beam:'#4bb4ff',brake:'#ff3b22'}
function build(id,body){
 const spec=clusters[id],group=new T.Group(),hub=spec.wheel?body.userData.hub:null,rotor=new T.Group(),moving=[],screens=[],odometers=[],faces=[],lamps={}
 let [ox,oy]=spec.o??[0,0],oz=spec.z??0,lean=spec.tilt??.1
 if(!spec.o){const s=consoleFor(id,body).dials;const [up,near]=spec.lift??[0,0];ox=s.x;oy=s.y+up;oz=s.z+near}
 body.updateMatrixWorld(true)
 // A display in the wheel turns with it.
 if(hub){rotor.position.copy(hub.position);group.add(rotor);moving.push(()=>rotor.quaternion.copy(hub.quaternion))}
 const seat=(mesh,gauge,lift=0)=>{
  const k=spec.scale??1,x=ox+gauge.x*MM*k,y=oy-gauge.y*MM*k,fit=gauge.z!==undefined?gauge:spec.ray!==undefined?rest(body,x,y,gauge.h*MM*k,spec.ray):{z:oz+gauge.y*MM*k*Math.sin(lean),tilt:lean}
  const {z,tilt}=fit??{z:spec.ray-.05,tilt:0}
  mesh.position.set(x,y,z+lift);mesh.scale.setScalar(k);mesh.rotation.x=-tilt
  if(hub){mesh.position.sub(hub.position);rotor.add(mesh)}else group.add(mesh)
 }
 for(const gauge of spec.gauges){
  const holder=new T.Group(),{mesh,paint}=picture(gauge.w,gauge.h,gauge.px);mesh.renderOrder=8;holder.add(mesh);faces.push(mesh.material)
  if(gauge.draw)paint(gauge.draw)
  if(gauge.screen)screens.push({kind:gauge.screen,paint,last:''})
  for(const n of gauge.live){
   if(n.angle){const h=hand(n);holder.add(h);moving.push(v=>{h.rotation.z=-n.angle(v[n.of])*Math.PI/180});continue}
   const bar=new T.Mesh(new T.PlaneGeometry(n.slide?n.w*MM:1,n.h*MM),basic(n.color));bar.position.set(0,-n.y*MM,.001);bar.renderOrder=10;holder.add(bar)
   moving.push(n.slide?v=>{bar.position.x=n.slide(v[n.of])*MM}:v=>{const end=n.ribbon(v[n.of]),w=Math.max(.01,end-n.a);bar.scale.x=w*MM;bar.position.x=(n.a+w/2)*MM})
  }
  for(const b of gauge.bars??[]){
   const bar=new T.Mesh(new T.PlaneGeometry(b.w*MM,1),basic(b.color));bar.renderOrder=10;holder.add(bar)
   moving.push(v=>{const h=Math.max(.01,Math.min(1,(v[b.of]-b.min)/(b.max-b.min)))*b.h;bar.scale.y=h*MM;bar.position.set(b.x*MM,(h/2-b.y)*MM,.001)})
  }
  if(gauge.odo){const o=picture(gauge.odo.w,gauge.odo.h,128);o.mesh.position.set(gauge.odo.x*MM,-gauge.odo.y*MM,.0006);o.mesh.renderOrder=9;holder.add(o.mesh);odometers.push({...o,...gauge.odo,last:-1})}
  seat(holder,gauge)
 }
 if(spec.lamps){
  const [x,y,gap]=spec.lamps,holder=new T.Group(),step=gap===0?4:9*Math.max(gap,.45)
  Object.keys(stamps).forEach((key,i)=>{
   const size=step<5?4:7,p=picture(size,size,64);p.paint(g=>say(g,stamps[key],0,0,size*(key==='brake'?.55:.7),lampColors[key],'Arial'))
   p.mesh.position.x=[-1.5,1.5,-.5,.5][i]*step*MM;p.mesh.renderOrder=9;holder.add(p.mesh);lamps[key]=p.mesh.material
  })
  seat(holder,{x,y,h:8},.002)
 }
 return {group,moving,screens,odometers,faces,lamps,glow:new T.Color(spec.glow??0xffe2b0)}
}
function release(set){
 set.group.removeFromParent()
 set.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}})
}
function values(){
 const now=new Date(),running=motion.needle>500
 return {speed:motion.kph,mph:motion.kph/1.609344,rpm:motion.needle/100,oil:motion.oil,psi:motion.oil*14.5,temp:motion.temp,heat:motion.temp*1.8+32,
  fuel:motion.fuel,oilLevel:.72,amp:running?6+4*Math.min(1,motion.needle/3000):-6,volt:running?14:12.2,hour:now.getHours()%12+now.getMinutes()/60,minute:now.getMinutes()}
}
// The cars with real displays: the 458 and the racing Mustang.
const kph=()=>Math.round(Math.abs(speed))
const screens={
 gear:{key:()=>drivetrain.label,draw(g){plate(g,0,0,30,30,4,'#16130a');say(g,drivetrain.label.replace('D',''),0,1,23,'#ffd21f','Arial')}},
 speed:{key:()=>kph(),draw(g){
  plate(g,0,0,98,70,3,'#07090c');g.save();g.translate(0,8);const a=v=>(-120+v*240/340)*Math.PI/180
  for(let v=0;v<=340;v+=20){g.save();g.rotate(a(v));g.fillStyle='#e9eef2';g.fillRect(-.5,-38,1,v%40?3:5);g.restore();if(v%40===0)say(g,v,Math.sin(a(v))*28,-Math.cos(a(v))*28,5,'#e9eef2','Arial')}
  g.save();g.rotate(a(Math.min(340,kph())));g.fillStyle='#ff3a20';g.fillRect(-.7,-36,1.4,18);g.restore();say(g,kph(),0,-1,16,'#fff','Arial');say(g,'km/h',0,10,5,'#9fb0bb','Arial');g.restore()}},
 status:{key:()=>[Math.round(motion.temp),motion.oil.toFixed(1),Math.round(motion.fuel*50),(motion.odometer/1000).toFixed(1)].join(),draw(g){
  plate(g,0,0,98,70,3,'#07090c')
  ;[['WATER',Math.round(motion.temp)+' °C',motion.temp/130],['OIL',motion.oil.toFixed(1)+' bar',motion.oil/7],['FUEL',Math.round(motion.fuel*86)+' l',motion.fuel]].forEach(([n,t,k],i)=>{const y=-22+i*17;say(g,n,-32,y,6,'#9fb0bb','Arial');say(g,t,30,y,7,'#fff','Arial');plate(g,0,y+6.5,88,2,1,'#26303a');plate(g,-44+44*k,y+6.5,88*k,2,1,'#ffd21f')})
  say(g,(motion.odometer/1000).toFixed(1)+' km',0,29,6,'#e9eef2','Arial')}},
 race:{key:()=>[kph(),Math.floor(motion.needle/chassis[car].redline*24),drivetrain.label,Math.round(drivetrain.rpm/50)].join(),draw(g){
  plate(g,0,0,70,69,4,'#272729');plate(g,0,0,66,63,2,'#0e1719');const n=Math.floor(motion.needle/chassis[car].redline*16)
  for(let i=0;i<16;i++)plate(g,-29.2+i*3.9,-25,3,7,.5,i>=n?'#263539':i>13?'#ff3e1a':i>10?'#ffbd50':'#a0f4be')
  say(g,kph(),-10,-2,28,'#fff1cc','Arial');say(g,'km/h',-10,15,6,'#fff1cc','Arial');say(g,drivetrain.label,21,-5,17,'#ffb447','Arial');say(g,Math.round(drivetrain.rpm/50)*50,21,9,8,'#fff1cc','Arial');say(g,'rpm',21,16,5,'#fff1cc','Arial')}}
}
export function instruments(root){
 let set=null,owner=null,stamp=-1
 return (boom,choice,body,flash)=>{
  const shown=boom<.18&&!!clusters[car]
  if(set&&(owner!==body||!shown))set.group.visible=false
  if(!shown)return
  if(owner!==body){if(set)release(set);set=build(car,body);owner=body;stamp=-1;root.add(set.group)}
  set.group.visible=true;set.group.position.copy(body.position);set.group.quaternion.copy(body.quaternion)
  const v=values();for(const move of set.moving)move(v)
  const braking=keys.has(motion.reverse?'ArrowUp':'ArrowDown')||motion.accel<-1.8
  const on={left:choice<0&&flash,right:choice>0&&flash,beam:beam===2,brake:braking}
  for(const key in set.lamps){set.lamps[key].opacity=on[key]?1:.07}
  const tick=Math.floor(t*12)
  if(tick===stamp)return
  stamp=tick
  const night=nightfall>.35||!!beam&&nightfall>.15
  for(const m of set.faces)night?m.color.copy(set.glow):m.color.setScalar(.92)
  for(const s of set.screens){const key=String(screens[s.kind].key());if(key!==s.last){s.last=key;s.paint(screens[s.kind].draw)}}
  const tenths=Math.floor(motion.odometer/100)
  for(const o of set.odometers)if(o.last!==tenths){o.last=tenths;o.paint(g=>say(g,(tenths/10).toFixed(1).padStart(7,'0'),0,o.h*.04,o.h*.86,'#f3f0e4','Arial'))}
 }
}
