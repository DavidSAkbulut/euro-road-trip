import assert from 'node:assert/strict'
import {collide,createTraffic} from './crash.js'
const me={v:20,vl:0,lane:-1.85,length:4.5,mass:1400,grip:1}
const other={gap:4.2,lane:-1.85,u:-11,vl:0,yaw:0,spin:0,wreck:false,still:0}
{ // Head-on: momentum is kept, both slow down, the heavier car less.
 const hit=collide(me,other)
 assert(Math.abs(me.mass*hit.dv+1250*(hit.other.u-other.u))<1e-6)
 assert(hit.dv<-10&&hit.other.u>other.u+10&&hit.other.wreck)
 const light=collide({...me,mass:500},other),heavy=collide({...me,mass:2150},other)
 assert(-light.dv>-hit.dv&&-hit.dv>-heavy.dv)
 const energy=(v,u)=>.5*1400*v*v+.5*1250*u*u
 assert(energy(20+hit.dv,hit.other.u)<energy(20,-11))
}
{ // An offset hit turns the cars, and mirrors left to right.
 const right=collide({...me,lane:-2.7},other),left=collide({...me,lane:-1},other)
 assert(right.yaw>.1&&left.yaw<-.1&&Math.abs(right.yaw+left.yaw)<1e-9)
}
{ // Side swipe pushes sideways and hardly brakes.
 const hit=collide({...me,lane:-.16,vl:-1.2},{...other,gap:1})
 assert(hit.dvl>.3&&Math.abs(hit.dv)<1)
}
assert.equal(collide({...me,lane:1.77},other),null)
{ // In the own lane nobody is ever touched, and the traffic keeps flowing.
 const traffic=createTraffic()
 for(let i=0;i<60*120;i++)assert.equal(traffic.step(1/60,{...me,lane:1.77}).length,0)
 const gaps=traffic.cars.map(c=>c.gap).sort((a,b)=>a-b)
 for(let i=1;i<gaps.length;i++)assert(gaps[i]-gaps[i-1]>60)
}
{ // Driving on in the wrong lane ends in one clear crash; nothing overlaps after it.
 const traffic=createTraffic();let v=20,hits=[]
 for(let i=0;i<60*20;i++)for(const h of traffic.step(1/60,{...me,v})){hits.push(h);v=Math.max(0,v+h.dv)}
 assert(hits.length>=1&&hits[0].strength>6)
 const sorted=traffic.cars.map(c=>c.gap).sort((a,b)=>a-b)
 for(let i=1;i<sorted.length;i++)assert(sorted[i]-sorted[i-1]>4.2,'queue '+sorted)
 assert(traffic.cars.every(c=>Object.values(c).every(x=>typeof x==='boolean'||Number.isFinite(x))))
}
{ // After a crash the driver is never boxed in: the road ahead opens again.
 const traffic=createTraffic();let v=20
 for(let i=0;i<60*12;i++)for(const h of traffic.step(1/60,{...me,v}))v=Math.max(0,v+h.dv)
 v=0
 for(let i=0;i<60*16;i++)traffic.step(1/60,{...me,v})
 const nearest=Math.min(...traffic.cars.map(c=>c.gap).filter(g=>g>0))
 assert(nearest>12,'still blocked at '+nearest)
}
console.log('crash ok')
{
 // Head-on with the throttle held down: steering away gets the driver past the wreck.
 const traffic=createTraffic()
 let lane=-1.85,v=21,hit=0,free=0
 for(let time=0;time<40&&!free;time+=1/60){
  for(const h of traffic.step(1/60,{v,vl:0,lane,length:4.4,mass:1100,grip:1})){v=Math.max(0,v+h.dv);if(h.strength>3)hit||=time}
  v=Math.min(21,v+2.5/60)
  if(hit)lane=Math.min(1.77,lane+.22*v/60)
  if(hit&&time>hit+1.5&&v>8)free=time-hit
 }
 assert(hit&&free&&free<10,'pinned behind a wreck: '+JSON.stringify({hit,free,v}))
}
{ // Pushing on against a wreck does not keep it on the road for ever.
 const traffic=createTraffic();let v=21,standing=0,longest=0
 for(let i=0;i<60*60;i++){
  for(const h of traffic.step(1/60,{v,vl:0,lane:-1.85,length:4.4,mass:1100,grip:1}))v=Math.max(0,v+h.dv)
  v=Math.min(21,v+2.5/60);standing=v<1.5?standing+1/60:0;longest=Math.max(longest,standing)
 }
 assert(longest<15,'stuck for '+longest)
}
{ // Backing into a standing wreck stops the car and never throws it forwards.
 const hit=collide({v:-4,vl:0,lane:1.77,length:4.4,mass:1100},{gap:-4.2,lane:1.77,u:0,vl:0,yaw:0,spin:0,wreck:true,still:0})
 assert(hit.dv>0&&hit.other.u<0)
}
