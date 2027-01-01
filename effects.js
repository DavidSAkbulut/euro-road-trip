let snow=0
let passenger=false
const frontSeatOnly=new Set([4,7,9,11,13,15,16,19,23,28,30])
const rideButton=document.createElement('button')
rideButton.id='ride';rideButton.title='Passenger mode (P)'
$('camera').after(rideButton)
let outside=false,beam=1,lastTap=-Infinity,weatherMode=0,rain=.76,nightfall=.68
let wiperMode=1
const wiperNames=['On','Auto','Off']
const weatherNames=['Auto weather','Clear','Rain','Fog','Snow']
function controls(){
 if(outside||car<3)passenger=false
 rideButton.hidden=car<3
 rideButton.classList.toggle('active',passenger)
 rideButton.setAttribute('aria-pressed',String(passenger))
 rideButton.textContent=passenger?(frontSeatOnly.has(car)?'P · Front seat':'P · Rear seat'):'P · Passenger'
 $('weather').textContent=weatherNames[weatherMode]
 $('camera').classList.toggle('active',outside)
 $('wiper').textContent='V · Wipers: '+wiperNames[wiperMode]
 $('wiper').classList.toggle('active',wiperMode===0)
 $('lights').textContent=['L · Off','L · Low','LL · High'][beam]
 $('lights').classList.toggle('active',!!beam)
}
function ride(value){
 passenger=value&&car>=3
 outside=false
 if(passenger){keys.clear();automatic(true)}
 controls()
}
rideButton.onclick=()=>ride(!passenger)
$('camera').onclick=()=>{
 if(passenger){outside=true;passenger=false}
 else if(!outside&&car>=3){ride(true);return}
 else outside=!outside
 controls()
}
$('weather').onclick=()=>{weatherMode=(weatherMode+1)%weatherNames.length;controls()}
$('wiper').onclick=()=>{wiperMode=(wiperMode+1)%wiperNames.length;controls()}
$('lights').onclick=()=>{
 const now=performance.now()
 if(now-lastTap<370){beam=2;lastTap=-Infinity}
 else{beam=beam===1?0:1;lastTap=now}
 controls()
}
let hornAudio
function honk(){
 if(driveSound.muted)return
 hornAudio??=new AudioContext()
 hornAudio.resume()
 const a=hornAudio,now=a.currentTime,g=a.createGain()
 g.connect(a.destination)
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.064,now+.025)
 g.gain.setTargetAtTime(.0001,now+.29,.045)
 for(let freq of [392,494]){
  let osc=a.createOscillator();osc.type='sawtooth';osc.frequency.setValueAtTime(freq*.973,now)
  osc.frequency.linearRampToValueAtTime(freq,now+.042)
  osc.connect(g);osc.start();osc.stop(now+.62)
 }
}
$('horn').onclick=honk
addEventListener('keydown',e=>{
 if(e.repeat||menu.open||e.altKey||e.ctrlKey||e.metaKey)return
 let id={KeyC:'camera',KeyP:'ride',KeyM:'sfx',KeyH:'horn',KeyL:'lights',KeyV:'wiper'}[e.code]
 if(id)$(id).click()
})
controls()
function surface(w,h,paint){
 const el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'));return el
}
const grain=surface(320,320,g=>{
 let image=g.createImageData(320,320)
 for(let i=0;i<image.data.length;i+=4){
  const n=Math.random()*255
  image.data.set([n,n,n,255],i)
 }
 g.putImageData(image,0,0)
})
const clouds=surface(1024,512,g=>{
 g.fillStyle='#061326';g.fillRect(0,0,1024,512)
 for(let i=0;i<7;i++){
  g.globalAlpha=.44/(i+1)
  g.drawImage(grain,0,0,5*2**i,4*2**i,0,0,1024,512)
 }
})
const asphalt=new Image(),grass=new Image(),dirt=new Image()
asphalt.src='./textures/asphalt.webp';grass.src='./textures/grass.webp';dirt.src='./textures/grime.webp'
const pines=Array.from({length:7},(_,seed)=>surface(480,920,g=>{
 const r=()=>Math.random()
 g.fillStyle='#251e1a';g.fillRect(234,18,12,900)
 for(let i=0;i<225;i++){
  let h=i/225,sign=i%2?1:-1,w=(.28+r()*.72)*(7+208*h)*(.78+.18*sin(seed)),y=h*792
  let bend=r()*60+24
  let lum=10+r()*15+(sign===-1?6:0)
  for(let j=0;j<42;j++){
   let f=j/42,x=240+sign*w*f,b=y+bend*f+sin(f*3)*25
   g.strokeStyle='hsl('+(141+seed*3)+' 24% '+(lum*(.4+f*.42))+'%)'
   g.lineWidth=2+r()*3;g.beginPath();g.moveTo(x,b)
   for(let l=0;l<3;l++){g.lineTo(x+sign*r()*22,b+32*r()-17);g.lineTo(x,b+5)}
   g.stroke()
  }
 }
}))
function trees(x,y,s,i){
 if(s<1)return
 c.save()
 c.globalAlpha=min(1,.26+s/H*2.7)
 c.drawImage(pines[i%7],x-s*.26,y-s,s*.52,s)
 if(snow>.01){
  c.globalAlpha*=snow*.81
  c.drawImage(snowPines[i%7],x-s*.26,y-s,s*.52,s)
 }
 c.restore()
}
function halo(x,y,w,h,color,alpha){
 if(w<.1||h<.1||alpha<=0)return
 c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha=min(1,alpha)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color);g.addColorStop(.24,color+'80');g.addColorStop(1,color+'00')
 rect(g,-1,-1,2,2);c.restore()
}
function atmosphere(){
 const f=blendAt(dist),alps=(route===1?1-f:0)+(nextRoute===1?f:0)
 snow=weatherMode===4?1:weatherMode===0?(car>=3?snow+((window.snowLevel??0)-snow)*.025:alps):0
 rain=weatherMode===0?(1-snow)*smooth(.46+.62*cos(t/58+2.6)):weatherMode===2?1:0
 nightfall=min(1,moon+rain*.78+snow*.2+(weatherMode===3?.28:0))
}
function skyLayer(){
 c.save()
 c.globalAlpha=min(.82,rain*.59+snow*.16)
 rect(grad(0,H*.48,'#041127','#1e384c','#567485'),0,0,W,H*.81)
 c.globalAlpha=.25+.42*rain;c.globalCompositeOperation='overlay'
 c.drawImage(clouds,-W*.15+W*.12*sin(t*.022),0,W*1.35,H*.48)
 c.restore()
}
function pavement(i,x,y,k,u,v,l,z){
 if(k<4||y<v||v>H)return
 const d=y-v,wet=rain*.86
 c.save()
 if(asphalt.naturalWidth&&k>10){
  // Subdivide each two metre section to preserve texture perspective.
  const steps=min(28,max(1,Math.ceil(d/3)))
  for(let m=0;m<steps;m++){
   let f=m/steps,p=u+(x-u)*f,q=l+(k-l)*f
   let top=Math.round(v+d*f),bottom=Math.round(v+d*(m+1)/steps)-top,offset=(3-i%4)*.25+f*.25
   if(bottom<1)continue
   c.globalAlpha=.55
   c.drawImage(asphalt,0,offset*asphalt.height,asphalt.width,asphalt.height*.25/steps,p-3.78*q,top,7.56*q,bottom)
   if(grass.naturalWidth){
    c.globalAlpha=.47*(1-snow*.82)
    c.drawImage(grass,0,offset*grass.height,grass.width,grass.height*.25/steps,p+3.78*q,top,18*q,bottom)
   }
  }
 }
 c.globalAlpha=1
 function band(left,right,color){
  shape(color,u+l*left,Math.round(v),u+l*right,Math.round(v),x+k*right,Math.round(y),x+k*left,Math.round(y))
 }
 band(-3.78,3.78,'rgba(9,24,36,'+(.18+nightfall*.46)+')')
 if(k>17){
  for(let j=0;j<3;j++){
   let a=rand(i*6+j)*6-3
   line('#0a101573',.012*k,x+a*k,y,x+(a+.09)*k,y-d*.22,x+(a-.03)*k,y-d*.48,u+(a+.17)*l,v)
  }
 }
 for(let a of [-2.56,-.96,.96,2.56])band(a-.19,a+.19,'#000a141a')
 if(wet>.03){
  band(-3.4,3.4,'rgba(134,184,212,'+(.125*wet)+')')
  let phase=((15-i%15)%15)/15,shine=wet*(1-phase)**2
  if(k>8){
   for(let j=0;j<9;j++){
    let f=rand(i*9+j),q=l+(k-l)*f,p=u+(x-u)*f
    c.globalAlpha=shine*rand(j+i)*.76
    let a=p+q*(2.43+rand(i+j)*.74)
    rect('#ffd69b',a-q*rand(j)*.52,v+d*f,q*(.12+rand(i+j)*.6),.5+d*.13)
   }
  }
 }
 c.restore()
 if(beam){
  const range=beam===2?105:43,brightness=smooth((range-z)/(.5*range))
  const center=W*.5+turn*F*.055
  const w=(beam===2?.095:.15)*F+k*1.35
  if(brightness>0){
   let g=c.createLinearGradient(center-w,0,center+w,0)
   g.addColorStop(0,'#ffefbf00');g.addColorStop(.36,'#ffefc087');g.addColorStop(.5,'#fff5da63');g.addColorStop(.64,'#ffefc087');g.addColorStop(1,'#ffefbf00')
   c.globalAlpha=brightness*(.19+nightfall*.55)
   rect(g,center-w,Math.round(v),2*w,Math.round(y)-Math.round(v));c.globalAlpha=1
  }
 }
}
function lamp(x,y,k){
 const px=x+4.62*k,py=y-5.8*k,bx=px-1.83*k
 if(px<-k||bx>W+k)return
 line('#14202b',max(1,k*.081),px,y,px,py+.7*k,px-.37*k,py+.09*k,bx,py)
 line('#718795',max(.4,k*.017),px-k*.03,y,px-k*.03,py+.7*k)
 rect('#1b212a',bx-.38*k,py-.085*k,.83*k,.13*k)
 halo(bx,py+.08*k,k*2.6,k*2.6,'#ffa54a',nightfall*.53)
 halo(bx,py+.08*k,k*.93,k*.52,'#ffbf68',.9)
 halo(bx,y-.22*k,k*2.8,k*.54,'#ffc075',nightfall*.42)
 rect('#fff6d8',bx-.34*k,py,.68*k,max(1,.085*k))
}
function mist(){
 const fog=weatherMode===3?.85:.075+rain*.29+(weatherMode===0?.37*smooth((sin(t/24-2)-.35)/.65):0)
 let g=c.createLinearGradient(0,Y-H*.24,0,Y+H*.22)
 g.addColorStop(0,'#93b7d100');g.addColorStop(.51,'#abc8d8');g.addColorStop(1,'#93b7d100')
 c.globalAlpha=fog;rect(g,0,0,W,H);c.globalAlpha=1
}
function rainfall(){
 // Inside a 3D car, wipers.js draws the rain outdoors and on the glass itself.
 if(rain<.03||car>=3&&(!outside||window.underCover>.5))return
 c.save()
 for(let i=0;i<rain*510;i++){
  const h=rand(i+8),x=rand(i)*W,y=((rand(i+6)+t*(.9+h))%1)*H
  line('#c4ddf452',.4+h*.6,x,y,x+(x-W*.5)*.016,y+6+h*14)
 }
 for(let i=0;i<rain*62;i++){
  const p=(t*2.7+rand(i))%1
  let y=Y+(.03+rand(i+2)*.49)*H,x=W*rand(i)
  c.globalAlpha=(1-p)*.53;c.strokeStyle='#c1e6ff'
  c.beginPath();c.ellipse(x,y,1+12*p,1+2*p,0,0,tau);c.stroke()
  if(p<.44)line('#dbf2ff',1,x,y,x-5*p,y-10*p)
 }
 c.restore()
 // Screen-space droplets and wipers for the flat 2D cars only.
 if(outside||car>=3)return
 const angle=.13+1.91*(.5-.5*cos(t*4.4))
 const pivots=[W*.39,W*.83],radius=min(W*.365,H*.59)
 for(let i=0;i<rain*680;i++){
  let x=rand(i)*W,y=((rand(i+19)+t*.016*rand(i+88))%1)*H*.66,r=.4+rand(i+1)**4*3.1
  if(pivots.some(p=>{
   let dx=p-x,dy=.66*H-y,d=Math.hypot(dx,dy)
   return d<radius&&d>radius*.22&&abs(Math.atan2(dy,dx)-angle)<.57
  }))continue
  disc('#03152760',x,y,r);disc('#badef05a',x,y+r*.25,r*.78)
  disc('#f9fffdba',x-r*.24,y-r*.39,r*.27)
 }
 for(let p of pivots){
  let dx=-cos(angle)*radius,dy=-sin(angle)*radius
  line('#131923',4,p,H*.667,p+dx*.61,H*.66+dy*.61)
  line('#090f16',6,p+dx*.22,H*.66+dy*.22,p+dx,H*.66+dy)
  line('#728694',1,p+dx*.22,H*.66+dy*.22-2,p+dx,H*.66+dy-2)
 }
}
function finish(){
 c.save()
 if(dirt.naturalWidth&&!outside){c.globalAlpha=.045;c.drawImage(dirt,0,0,W,H*.65)}
 c.globalAlpha=.058;c.globalCompositeOperation='overlay'
 c.translate(-floor(rand(floor(t*12))*90),0)
 rect(c.createPattern(grain,'repeat'),0,0,W+100,H);c.restore()
 let g=c.createRadialGradient(W/2,H*.45,H*.15,W/2,H*.45,Math.hypot(W,H)*.56)
 g.addColorStop(0,'#03081000');g.addColorStop(1,'#000611a0')
 rect(g,0,0,W,H)
}
const snowPines=pines.map(tree=>surface(480,920,g=>{
 g.drawImage(tree,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#e7f2ff';g.fillRect(0,0,480,920)
 g.globalCompositeOperation='destination-out';g.drawImage(tree,0,24)
}))
function snowflakes(){
 if(!snow||car>=3&&window.underCover>.5)return
 c.save()
 for(let i=0;i<580*snow;i++){
  const p=(rand(i+6)+t*(.13+rand(i+3)*.25))%1
  const x=W*(.5+(rand(i)-.5)*(.9+p*.8)) + 15*sin(t+i)
  const y=p*H,r=.6+rand(i+1)*p*3
  c.globalAlpha=.26+rand(i+7)*.64
  disc('#fff',x,y,r)
 }
 c.restore()
}
