// Traffic with its own motion, and collisions between it and the driver's car.
// Everything is measured in the driver's road frame: "gap" metres ahead, "lane"
// metres to the right of the centre line, "u" metres per second along the road.
const LOOP=296,SPACING=74,CRUISE=11,KEEP=1.85,G=9.81
const OTHER={mass:1250,length:4.3,width:1.72}
const PLAYER_WIDTH=1.7,CLEAR_AFTER=12
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const inertia=(mass,length)=>mass*length*length*.1
const fresh=(gap,lane=-KEEP)=>({gap,lane,u:-CRUISE,vl:0,yaw:0,spin:0,wreck:false,still:0})

// Impulse between two boxes. Returns the change for the driver's car and the new
// state of the other one, or null when they do not touch or already separate.
export function collide(player,other){
 const reachX=(player.length+OTHER.length)/2,reachY=(PLAYER_WIDTH+OTHER.width)/2
 const offset=other.lane-player.lane,overX=reachX-Math.abs(other.gap),overY=reachY-Math.abs(offset)
 if(overX<=0||overY<=0)return null
 const vx=player.v-other.u,vy=player.vl-other.vl
 const ahead=other.gap<0?-1:1,side=offset<0?-1:1
 const reduced=1/(1/player.mass+1/OTHER.mass)
 // The axis entered last is the one they touch on.
 if(overX/Math.max(.1,Math.abs(vx))<=overY/Math.max(.05,Math.abs(vy))){
  const closing=vx*ahead,apart={...other,gap:ahead*(reachX+.02)}
  if(closing<=0)return {other:apart,dv:0,dvl:0,yaw:0,strength:0}
  // A glancing, offset hit passes on less of the momentum and turns both cars.
  const bounce=closing>6?.1:.25,share=.4+.6*Math.min(1,overY/reachY)
  const J=(1+bounce)*closing*reduced*share,push=J*.16*side
  return {
   dv:-J/player.mass*ahead,dvl:-push/player.mass,
   yaw:clamp(J*ahead*offset*.5/inertia(player.mass,player.length),-1.7,1.7),
   strength:J/player.mass,
   other:{...apart,u:other.u+J/OTHER.mass*ahead,vl:other.vl+push/OTHER.mass,wreck:other.wreck||J/OTHER.mass>1.5,still:closing>1?0:other.still,
    spin:clamp(other.spin+J*ahead*offset*.5/inertia(OTHER.mass,OTHER.length),-4,4)}
  }
 }
 const closing=vy*side,apart={...other,lane:player.lane+side*(reachY+.01)}
 if(closing<=0)return {other:apart,dv:0,dvl:0,yaw:0,strength:0}
 const J=1.3*closing*reduced,drag=Math.min(.4*J,Math.abs(vx)*reduced)*Math.sign(vx)
 return {
  dv:-drag/player.mass,dvl:-J*side/player.mass,yaw:clamp(-side*closing*.3,-.7,.7),
  strength:Math.hypot(J,drag)/player.mass,
  other:{...apart,u:other.u+drag/OTHER.mass,vl:other.vl+J*side/OTHER.mass,spin:other.spin-side*closing*.25,wreck:other.wreck||closing>1.4,still:0}
 }
}
const towards=(v,target,step)=>v<target?Math.min(target,v+step):Math.max(target,v-step)

function drive(car,cars,player,dt){
 if(car.wreck){
  const grip=.68*G*player.grip*dt
  const lane=car.lane+car.vl*dt,edge=3.15,held=Math.abs(lane)>edge
  const u=towards(car.u,0,grip),vl=held?-car.vl*.3:towards(car.vl,0,grip)
  return {...car,u,vl,lane:clamp(lane,-edge,edge),yaw:car.yaw+car.spin*dt,spin:towards(car.spin,0,2.6*dt)*(held?.9:1),
   // A wreck being nudged along at walking pace still counts as standing.
   still:Math.abs(u)+Math.abs(vl)<1.5?car.still+dt:0}
 }
 // Follow the nearest obstacle in this lane, the driver's car included.
 let room=Infinity
 for(const other of cars)if(other!==car&&other.gap<car.gap&&Math.abs(other.lane-car.lane)<1.6)room=Math.min(room,car.gap-other.gap-OTHER.length)
 let blocked=room<2.2
 if(car.gap>0&&Math.abs(player.lane-car.lane)<1.75){
  const space=car.gap-(player.length+OTHER.length)/2
  // Nose to nose with a stopped driver: back off far enough to let them pull out.
  blocked||=space<15&&player.v<3.5;room=Math.min(room,space)
 }
 if(blocked)return {...car,u:towards(car.u,3.2,3*dt),vl:0,yaw:car.yaw*Math.exp(-dt*3),spin:0}
 const wanted=-Math.min(CRUISE,Math.sqrt(2*4*Math.max(0,room-3)))
 return {...car,u:towards(car.u,wanted,(wanted>car.u?7.5*player.grip:2.2)*dt),lane:towards(car.lane,player.oncoming??-KEEP,.5*dt),vl:0,yaw:car.yaw*Math.exp(-dt*3),spin:0}
}

export function createTraffic(count=LOOP/SPACING){
 const start=(lane,nearest=LOOP-24-(count-1)*SPACING)=>Array.from({length:count},(_,i)=>fresh(nearest+i*SPACING,lane))
 let cars=start(),side=-KEEP
 // Advance the traffic; returns the impacts felt by the driver's car.
 function step(dt,player){
  const hits=[]
  // Left-hand traffic begins beyond the border, never in the driver's face.
  if(player.oncoming&&player.oncoming!==side){side=player.oncoming;cars=start(side,150)}
  let me={...player}
  for(let left=Math.min(dt,.25);left>1e-6;){
   const h=Math.min(1/120,left);left-=h
   const before=cars
   cars=before.map(car=>{
    const moved=drive(car,before,me,h)
    return {...moved,gap:moved.gap+(moved.u-me.v)*h}
   }).map(car=>{
    if(me.ghost)return car
    const hit=collide(me,car)
    if(!hit)return car
    if(hit.strength>.05)hits.push({...hit,ahead:car.gap>0})
    me={...me,v:me.v<0?Math.min(0,me.v+hit.dv):Math.max(0,me.v+hit.dv),vl:me.vl+hit.dvl}
    return hit.other
   })
   // Cars that were passed, or wrecks that were cleared, rejoin at the far end.
   cars=cars.map(car=>{
    const cleared=car.still>CLEAR_AFTER||car.still>5&&car.gap>0&&car.gap<9&&me.v<2
    if(car.gap>-24&&!cleared)return car
    const last=Math.max(...cars.filter(c=>c!==car).map(c=>c.gap),0)
    return fresh(Math.max(LOOP-24,last+SPACING),side)
   })
  }
  return hits
 }
 // The nearest wreck the automatic driver has to steer around.
 const obstacle=(lane,reach=70)=>cars.filter(c=>c.wreck&&c.gap>2&&c.gap<reach).sort((a,b)=>a.gap-b.gap)[0]||null
 return {step,obstacle,reset(){cars=start(side)},get cars(){return cars}}
}
