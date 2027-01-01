import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clusters} from './clusters.js'
import {sweep} from './gauges.js'

const source=readFileSync(new URL('drive.js',import.meta.url),'utf8')
const cars=source.match(/const models=\[(.*?)\]/s)[1].split("','").length
const known=new Set(['speed','mph','rpm','oil','psi','temp','heat','fuel','oilLevel','amp','volt','hour','minute'])
for(let id=3;id<cars;id++){
 const set=clusters[id]
 assert.ok(set?.gauges.length,'car '+id+' has instruments')
 for(const gauge of set.gauges){
  assert.ok(gauge.w>0&&gauge.h>0&&(gauge.draw||gauge.screen),'car '+id)
  for(const hand of gauge.live)assert.ok(known.has(hand.of),'car '+id+' reads '+hand.of)
 }
}
const a=sweep({max:100,from:-100,to:100})
assert.equal(a(0),-100);assert.equal(a(50),0);assert.equal(a(400),100);assert.equal(a(-9),-100)
// Cars that never had a rev counter must not show one.
for(const id of [5,8,12,15,17,20,21,22,24,26,27,30,31,32,36])assert.ok(!clusters[id].gauges.some(g=>g.live.some(n=>n.of==='rpm')),'car '+id)
console.log('gauges ok')
