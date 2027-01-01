import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
// The driving scripts are classic scripts that share globals, so run them in a sandbox.
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const world=vm.createContext({Math,console,setTimeout})
vm.runInContext(`var window={gradeSlope:0,laneBounds:[-3.15,3.15],laneAim:1.75,roadEdge:'rail',region3:7,turnLimit:Infinity,roadSpeed:80}
let dist=100,speed=0,lane=0,turn=0,auto=false,car=9,rain=0,snow=0,t=0;const keys=new Set(),driveSound={impact(){}},slope=()=>0
`+read('./handling.js')+'\n'+read('./powertrain.js')+`
function run(seconds,...held){keys.clear();held.forEach(k=>keys.add(k));for(let i=0;i<seconds*90;i++)motion.step(1/90);return {speed,dist,lane,slip:motion.slip,gear:drivetrain.label,rpm:drivetrain.rpm,odo:motion.odometer}}`,world)
const run=(...a)=>vm.runInContext('run('+a.map(x=>JSON.stringify(x)).join()+')',world)
const set=code=>vm.runInContext(code,world)
for(let id=3;id<=32;id++){
 set(`car=${id};motion.reset();dist=100;speed=0;lane=0;auto=false`)
 assert.equal(run(.3,'ArrowDown').gear,'D1','a short stop stays in first')
 let s=run(5,'ArrowDown')
 assert(s.gear==='R'&&s.speed<-9&&s.speed>=-24,id+' backs up '+JSON.stringify(s))
 assert(s.dist<95&&s.rpm>600)
 const from=s.lane;s=run(1,'ArrowDown','ArrowRight');assert(s.lane>from+.15,id+' tail goes right '+(s.lane-from))
 const left=s.lane;s=run(2,'ArrowDown','ArrowLeft');assert(s.lane<left,id+' tail goes left')
 s=run(4,'ArrowDown');assert(Math.abs(s.slip)<.2&&Math.abs(s.lane)<3.6,id+' stays on the road')
 const rolling=s.speed;s=run(.3,'ArrowUp');assert(s.gear==='R'&&s.speed>rolling,'the throttle brakes first')
 s=run(5,'ArrowUp');assert(s.gear!=='R'&&s.speed>15,id+' drives off again')
}
// Coasting in reverse comes to rest, a knock never flips the direction, autopilot leaves reverse.
set('motion.reset();speed=0;lane=1.7;car=9');run(4,'ArrowDown')
set('motion.strike({dv:30,strength:4})');assert(run(.02).speed<=0)
run(3,'ArrowDown');set('motion.stun=0;auto=true');const s=run(6);assert(s.gear!=='R'&&s.speed>20)
// A long time in reverse on a steep hill keeps every number finite.
set('auto=false;speed=0;window.gradeSlope=-.07');run(2,'ArrowDown');assert(Object.values(run(20,'ArrowDown')).every(v=>typeof v==='string'||Number.isFinite(v)))
console.log('reverse ok')
