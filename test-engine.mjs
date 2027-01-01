import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {SPEEDS,allLoops,blend} from './v8.js'

// Strength of one frequency in a stretch of sound.
function tone(data,from,to,hz,f){
 let a=0,b=0
 for(let i=from;i<to;i++){const w=.5-.5*Math.cos(2*Math.PI*(i-from)/(to-from)),p=2*Math.PI*f*i/hz;a+=data[i]*w*Math.cos(p);b+=data[i]*w*Math.sin(p)}
 return Math.hypot(a,b)*4/(to-from)
}
const loops=allLoops()
assert.equal(loops.length,SPEEDS.length*2)
for(const {i,gas,data,base,cycles,hz} of loops){
 const name=SPEEDS[i]+' rpm, throttle '+gas,fire=base/15
 assert.ok(Math.abs(base-SPEEDS[i])<1,name)
 // Whole engine cycles: all loops can run in step for hours.
 assert.ok(Math.abs(data.length*base/hz/120-cycles)<1e-9,name)
 assert.ok(data.every(v=>Math.abs(v)<1.2),name+' is not overdriven')
 // The loop closes without a click.
 let step=0;for(let n=1;n<data.length;n++)step=Math.max(step,Math.abs(data[n]-data[n-1]))
 assert.ok(Math.abs(data[0]-data.at(-1))<=step,name+' closes')
 // The note is the same in every quarter of the loop: no howling up and down.
 const part=data.length>>2,levels=[0,1,2,3].map(q=>tone(data,q*part,(q+1)*part,hz,fire))
 assert.ok(Math.max(...levels)<1.7*Math.min(...levels),name+' is steady')
 // Eight cylinders fire in two turns; that note leads, the uneven banks growl below it.
 const all=tone(data,0,data.length,hz,fire),growl=[3,5].map(k=>tone(data,0,data.length,hz,fire*k/8))
 assert.ok(growl.every(g=>g<all),name+' fires as a V8')
}
for(const rpm of [500,650,805,2600,6499,6500,7200]){
 const shares=blend(rpm)
 assert.ok(Math.abs(shares.reduce((a,b)=>a+b)-1)<1e-9&&shares.filter(Boolean).length<=2,rpm+' rpm')
}
// The recording of a revving engine must not come back as a loop.
assert.ok(!/mustang-v8|mustang302/.test(readFileSync(new URL('sound.js',import.meta.url),'utf8')))
// Every American V8 uses it, and only eight-cylinder cars do.
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const models=vm.runInNewContext(read('drive.js').match(/^const models=(\[.*\])/m)[1])
const eights=vm.runInNewContext('('+read('sound.js').match(/^const eights=({.*})/m)[1]+')')
const cylinders=vm.runInNewContext(read('powertrain.js').split('const drivetrain')[0]+';chassis.map(c=>c.cyl)')
for(const id in eights)assert.equal(cylinders[id],8,models[id])
models.forEach((name,id)=>{if(/Mustang|Camaro|Cobra|Cadillac|Ford|Chevrolet|Chrysler/.test(name))assert.ok(id in eights,name)})
console.log('engine ok')
