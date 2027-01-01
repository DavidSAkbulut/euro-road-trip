import assert from 'node:assert/strict'
import {allLoops,levels} from './ambience.js'

const loops=allLoops(),names=['rain','roof','snow','water','wind']
assert.deepEqual(Object.keys(loops).sort(),names)
for(const [name,{channels}] of Object.entries(loops))for(const c of channels){
 let energy=0,step=0
 for(let i=0;i<c.length;i++){energy+=c[i]*c[i];if(i)step=Math.max(step,Math.abs(c[i]-c[i-1]))}
 const loud=Math.sqrt(energy/c.length)
 assert.ok(loud>.1&&loud<.3,name+' is levelled: '+loud)
 assert.ok(Math.abs(c[0]-c.at(-1))<=step,name+' closes without a click')
}
const dry=levels({speed:80}),wet=levels({speed:80,rain:1}),shore=levels({speed:80,water:1}),white=levels({speed:80,snow:1})
assert.ok(dry.rain===0&&dry.roof===0&&dry.water===0&&dry.snow===0&&dry.wind>0,'a dry road has only wind')
assert.ok(wet.rain>.3&&shore.water>.2&&white.snow>.2&&white.wind>dry.wind)
assert.equal(levels({snow:1}).snow,0,'a standing car does not crunch')
// Indoors everything outside is quieter and the rain drums on the roof instead.
const indoors=levels({speed:80,rain:1,snow:.5,water:1,inside:1}),outdoors=levels({speed:80,rain:1,snow:.5,water:1})
for(const name of ['rain','water','snow','wind'])assert.ok(indoors[name]<outdoors[name],name)
assert.ok(indoors.roof>0&&outdoors.roof===0)
// Nothing of it reaches into a tunnel.
const tunnel=levels({speed:80,rain:1,water:1,cover:1});assert.ok(tunnel.rain+tunnel.roof+tunnel.water+tunnel.wind===0)
console.log('ambience ok')
