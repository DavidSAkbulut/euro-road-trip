// Road-relative bicycle model. SI units except for the HUD speed. In reverse gear
// the speed is negative; the pedals, engine and grip then work on its size.
const motion={
 kph:0,needle:0,temp:26,oil:0,fuel:.82,id:-1,bounce:0,bounceRate:0,pitch:0,pitchRate:0,spin:0,angle:0,yawRate:0,slip:0,roll:0,rollRate:0,accel:0,load:0,curve:0,skid:0,stun:0,scrape:0,jolt:0,joltRate:0,reverse:false,parked:0,odometer:0,
 reset(){
  if(this.reverse)speed=0
  this.reverse=false;this.parked=0
  this.pitch=this.pitchRate=this.bounce=this.bounceRate=this.spin=0
  this.angle=this.yawRate=this.slip=this.roll=this.rollRate=this.accel=this.curve=turn=0
  this.stun=this.scrape=this.jolt=this.joltRate=0
 },
 // An impact, in m/s and rad/s: shift the momentum, then let the springs answer.
 strike({dv=0,dvl=0,yaw=0,strength=0}){
  const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
  const v=speed/3.6,side=v*Math.sin(this.slip)+dvl,back=this.reverse,left=back?Math.min(0,v+dv):Math.max(0,v+dv)
  speed=left*3.6
  this.slip=limit(Math.asin(limit(side/(back?Math.min(left,-3):Math.max(left,3)),-1,1)),-.45,.45)
  this.yawRate=limit(this.yawRate+yaw,-1.8,1.8)
  this.pitchRate=limit(this.pitchRate+dv*.035,-.5,.5)
  this.rollRate=limit(this.rollRate-dvl*.16,-.6,.6)
  this.bounceRate=limit(this.bounceRate+strength*.02,-.3,.3)
  this.joltRate=limit(this.joltRate-dv*.22,-2.4,2.4)
  if(strength>3)this.stun=Math.min(2.2,.5+strength*.12)
  driveSound.impact?.(strength)
 },
 // Hold the brake on a standing car to select reverse; the throttle brings back first.
 select(dt){
  const still=Math.abs(speed)<.4,down=keys.has('ArrowDown'),up=keys.has('ArrowUp')
  if(this.reverse){
   if(still&&(auto||up&&!down)){this.reverse=false;this.parked=0;speed=0}
   return
  }
  this.parked=still&&down&&!up&&!auto&&!this.stun?this.parked+dt:0
  if(this.parked>.45){this.reverse=true;speed=0;this.accel=0}
 },
 step(dt){
  const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
  const approach=(x,target,tau)=>x+(target-x)*(1-Math.exp(-dt/tau))
  const p=chassis[car],length=p.base
  if(this.id!==car){this.reset();this.id=car}
  this.select(dt)
  const modern=car>=3,back=this.reverse,way=back?-1:1
  let kph=Math.abs(speed),v=kph/3.6
  const grip=9.81*p.grip*(1-.26*rain-.54*snow)
  const brake=back?auto||keys.has('ArrowUp'):keys.has('ArrowDown'),gas=keys.has(back?'ArrowDown':'ArrowUp')
  const drag=.14+.00046*v*v+(modern?9.81*way*(window.gradeSlope||0):0)
  const cap=modern?Math.min(window.cruiseCap??95,window.roadSpeed??76):76-Math.abs(slope(dist+24)-slope(dist))*100
  const slowTurn=modern&&!back&&window.turnLimit<speed
  const cruise=(cap-speed)/3.6
  this.stun=Math.max(0,this.stun-dt);this.scrape*=Math.exp(-dt*9)
  const pedal=brake||slowTurn||this.stun?0:auto?limit((cruise+drag)/3,0,1):Number(gas)*(back?limit((24-kph)/8,0,.6):1)
  const power=drivetrain.step(p,dt,pedal)
  this.needle=approach(this.needle,drivetrain.rpm,.074)
  this.kph=approach(this.kph,kph,.096)
  this.oil=approach(this.oil,Math.min(5.4,.74+this.needle*.0012),.36)
  this.temp=approach(this.temp,85+drivetrain.throttle*10-4*snow,65)
  this.fuel=Math.max(0,this.fuel-dt*(.000009+v*(.0000014+.0000021*pedal)))
  const front=limit(p.front-this.accel*.51/(length*9.81),.24,.76)
  const traction=grip*(p.drive==='F'?front:1-front)
  const demand=this.stun&&!brake?-.45*grip:slowTurn&&!brake?(window.turnLimit-speed)/2:back&&auto?-.45*grip:auto?cruise:brake?-grip:power*drivetrain.throttle-drag-.014*v*(1-drivetrain.throttle)
  this.spin=limit((demand-traction)/5,0,1)
  this.accel=approach(this.accel,limit(demand,-grip,Math.min(power,traction)),demand<0?.12:.16)
  this.load=drivetrain.throttle
  kph=limit(kph+this.accel*3.6*dt,0,back?24:p.redline/p.gears.at(-1));speed=way*kph
  // From here on v carries the direction of travel; the path follows the same geometry.
  v*=way
  if(!speed&&this.accel<0)this.accel=0
  const steer=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
  const aim=modern?window.laneAim??1.75:1.6
  const [lo,hi]=modern?window.laneBounds??[-3,3]:[-3,3]

  const lateral=v*Math.sin(this.slip)
  // Assisted centering damps the heading after releasing a digital input.
  const room=steer>0?hi-lane:lane-lo
  // By hand the car can be steered right into the barrier; the assistant keeps off.
  const edgeSpeed=Math.max(0,room+(modern&&!auto?.8:0))*(1.95-p.steer*2.7)
  const target=auto?limit((aim-lane)*1.6,-2.8,2.8):steer*Math.min(4.4,Math.abs(v)*.38,edgeSpeed)
  const wanted=(target-lateral)*(auto?2.5:4.7-p.steer*8)
  const request=Math.atan(length*wanted/Math.max(4,v*v))
  this.angle=approach(this.angle,limit(request,-.53,.53),p.steer)
  // Axle friction circles. Acceleration unloads the front axle, braking loads it.
  const curve=modern?this.curve:(slope(dist+24)-slope(dist))/24
  const frontShare=this.accel<0?.65:p.drive==='F'?1:0
  const reserve=(weight,share)=>Math.sqrt(Math.max(.04,(grip*weight)**2-(this.accel*share)**2))
  const f=reserve(front,frontShare)/p.front,r=reserve(1-front,1-frontShare)/(1-p.front)
  const force=v*v*(Math.tan(this.angle)/length+curve)
  const cornering=limit(force,-f,f)
  const rearSlip=cornering-limit(cornering,-r,r)
  this.skid=Math.max(this.spin,limit((Math.abs(force)-Math.min(f,r))/6,0,1)*Math.min(1,Math.abs(v)/9))
  const yaw=(cornering+rearSlip*.26-v*v*curve)/(way*Math.max(1,Math.abs(v)))
  this.yawRate=approach(this.yawRate,yaw,p.mass*length/55000+.014)
  this.slip=limit(this.slip+this.yawRate*dt,-.45,.45)*Math.exp(-dt*(Math.abs(v)<1?5:.27))
  lane+=v*Math.sin(this.slip)*dt
  if(lane<lo||lane>hi){
   const side=lane<lo?-1:1,inward=v*Math.sin(this.slip)*side,hard=window.roadEdge==='rail'
   if(modern&&inward>.3){
    lane=limit(lane,lo,hi);this.scrape=Math.min(1,.35+inward*.3)
    const bounce=hard?.32:.06,mu=hard?.42:.75
    this.strike({dv:-way*Math.min(Math.abs(v)*.6,mu*(1+bounce)*inward),dvl:-side*(1+bounce)*inward,yaw:-this.yawRate-side*Math.min(.5,inward*.16),strength:(1+bounce)*inward*(hard?1:.6)})
   }else{
    lane=approach(lane,limit(lane,lo,hi),.27)
    if(this.slip*side*way>0){this.slip=this.yawRate=0;if(modern&&Math.abs(v)>1){this.scrape=Math.max(this.scrape,.3);speed=way*Math.max(0,Math.abs(speed)-2.4*3.6*dt)}}
   }
  }
  const rack=14.2*(this.angle+Math.atan(length*curve))
  turn=approach(turn,limit(rack+(!auto?steer*.28:0),-2.8,2.8),.095)
  // Sprung mass response at the two axles. Rear wheels hit the same bumps later.
  const road=x=>(.006*Math.sin(x*1.41)+.003*Math.sin(x*3.12)+.009*Math.sin(x*.49))*(modern&&[1,6].includes(window.region3)?.45:1)
  const nose=road(dist+length*.5),tail=road(dist-length*.5)
  const spring=(key,rate,target,w)=>{
   this[rate]+=((target-this[key])*w*w-2*p.damping*w*this[rate])*dt
   this[key]+=this[rate]*dt
  }
  const omega=2*Math.PI*p.spring
  spring('roll','rollRate',limit((v*this.yawRate+v*v*curve)*p.roll,-.112,.112),omega)
  spring('pitch','pitchRate',(nose-tail)/length+way*this.accel*p.roll*.46,omega*1.11)
  // The driver's head swings forward in the belt and comes back.
  this.joltRate+=(-this.jolt*190-15*this.joltRate)*dt;this.jolt=limit(this.jolt+this.joltRate*dt,-.07,.15)
  spring('bounce','bounceRate',(nose+tail)*.5,omega*.94)
  const travelled=v*Math.cos(this.slip)*dt
  dist+=travelled;this.odometer+=Math.abs(travelled)
 }
}
