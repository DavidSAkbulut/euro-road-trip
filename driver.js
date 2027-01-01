import * as T from 'three'
import {studio} from './autoradio.js'

// These controls share the radio mount, so they follow the body under braking.
export function driverControls(radio,canvas){
 const W2=1536,H2=150
 const display=document.createElement('canvas')
 display.width=W2;display.height=H2
 const g=display.getContext('2d'),texture=new T.CanvasTexture(display)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 // An engraved switch plate under the radio, in the style of the DEFROST plate.
 const strip=new T.Mesh(new T.PlaneGeometry(1.12,.109),new T.MeshBasicMaterial({map:texture,toneMapped:false}))
 strip.position.set(0,-.205,.012);radio.add(strip)
 const plate=new T.Mesh(new T.BoxGeometry(1.14,.127,.03),new T.MeshStandardMaterial({color:0xd8d4cc,metalness:1,roughness:.2,envMap:studio(),envMapIntensity:.8}))
 plate.position.set(0,-.205,-.005);radio.add(plate)
 const housing=new T.Mesh(new T.BoxGeometry(1.1,.11,.16),new T.MeshStandardMaterial({color:0x141210,roughness:.55}))
 housing.position.set(0,-.205,-.1);radio.add(housing)
 const IVORY='#eee4d0',FONT='"Arial Narrow",Arial,sans-serif'
 // Left signal, lamps, right signal, station name, driving mode.
 const zones=[[.085,'goLeft'],[.185,'lights'],[.275,'goRight'],[.755,'station'],[1.01,'auto']]
 const press=x=>$(zones.find(([end])=>x<end)[1]).click()
 let last=''
 function update(turn){
  const name=$('channel').textContent,state=$('status').textContent
  const key=[turn,beam,auto,name,state].join('/')
  if(last===key)return
  last=key
  const back=g.createLinearGradient(0,0,0,H2)
  back.addColorStop(0,'#211e1a');back.addColorStop(1,'#0d0c0a')
  g.fillStyle=back;g.fillRect(0,0,W2,H2)
  g.textBaseline='middle'
  for(const side of [-1,1]){
   g.save();g.translate(W2*(side<0?.045:.23),H2/2);g.scale(side,1)
   g.fillStyle=turn===side?'#7dff93':'#56604f'
   g.shadowColor='#45ff62';g.shadowBlur=turn===side?22:0
   g.beginPath();g.moveTo(-34,-11);g.lineTo(2,-11);g.lineTo(2,-29);g.lineTo(36,0)
   g.lineTo(2,29);g.lineTo(2,11);g.lineTo(-34,11);g.fill();g.restore()
  }
  g.save();g.translate(W2*.142,H2/2);g.lineWidth=6;g.lineCap='round'
  g.strokeStyle=beam===2?'#6fb9ff':beam?'#8ff0a8':'#6d685d'
  g.beginPath();g.ellipse(4,0,32,26,0,-Math.PI/2,Math.PI/2);g.closePath();g.stroke()
  for(let i=0;i<4;i++){g.beginPath();g.moveTo(-8,-21+i*14);g.lineTo(-44,(beam===2?-21:-9)+i*14);g.stroke()}
  g.restore()
  g.fillStyle='#5b5245'
  for(const x of [.285,.755])g.fillRect(W2*x,26,3,H2-52)
  g.textAlign='center';g.fillStyle='#ffcf85';g.font='600 54px '+FONT
  g.fillText(name.length>24?name.slice(0,23)+'…':name,W2*.52,58,W2*.44)
  g.fillStyle='#b9a888';g.font='500 32px '+FONT;g.letterSpacing='4px'
  g.fillText(state,W2*.52,112,W2*.42)
  g.fillStyle=auto?'#8ff0a8':'#5f5a50'
  g.beginPath();g.arc(W2*.785,H2/2,11,0,Math.PI*2);g.fill()
  g.fillStyle=IVORY;g.font='600 48px '+FONT
  g.fillText(auto?'AUTO':'MANUAL',W2*.885,H2/2+2,W2*.17)
  g.letterSpacing='0px'
  texture.needsUpdate=true
 }
 let drag=null,yaw=0,pitch=0,h=0,v=0,moved=false
 const reset=()=>{yaw=pitch=0;drag=null}
 const clamp=(n,m)=>Math.min(m,Math.max(-m,n))
 function bind(hit,enabled){
  canvas.addEventListener('pointerdown',e=>{
   moved=false
   if(!enabled()||e.button!==0||hit(e))return
   drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId}
   if(e.isTrusted)canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(Math.hypot(x,y)<4&&!moved)return
   moved=true
   yaw=clamp(drag.yaw-x*3.2/canvas.clientWidth,passenger?1.95:1.42)
   // The driver's own chest is not drawn, so the view stops before its edge.
   pitch=Math.max(passenger?-.62:-.4,clamp(drag.pitch-y*1.65/canvas.clientHeight,.62))
  })
  canvas.addEventListener('lostpointercapture',()=>{drag=null})
  canvas.addEventListener('pointerup',()=>{drag=null})
  canvas.addEventListener('pointercancel',reset)
  canvas.addEventListener('dblclick',e=>{if(enabled()&&!hit(e))reset()})
  window.addEventListener('keydown',e=>{if(e.code==='Home'&&enabled())reset()})
 }
 let lastSeat=false
 function look(camera,dt,boom){
  if(passenger!==lastSeat){lastSeat=passenger;reset();h=v=0}
  if(outside||boom>.95)reset()
  const k=1-Math.exp(-18*Math.max(.008,dt))
  h+=(yaw-h)*k;v+=(pitch-v)*k
  camera.rotateY(h*(1-boom));camera.rotateX(v*(1-boom))
  return Math.abs(h)>.15
 }
 return {strip,press,bind,look,update,get moved(){return moved},get dragging(){return !!drag}}
}
