import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
Object.assign(globalThis,{location:{search:'',origin:'http://x'},window:{},PerformanceObserver:class{observe(){}}})
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true})
globalThis.setInterval=()=>0
const q=await import('./quality.js')
const file=(from,to,bytes)=>({responseStart:from,responseEnd:to,transferSize:bytes})
assert.equal(q.throughput([file(0,10,5000)]),null,'too little data says nothing')
assert.equal(Math.round(q.throughput([file(0,1000,1e6)])),8)
assert.equal(Math.round(q.throughput([file(0,1000,1e6),file(0,1000,1e6)])),16,'parallel files share the time')
assert.equal(Math.round(q.throughput([file(0,1000,1e6),file(5000,6000,1e6)])),8,'pauses do not count')
assert.equal(q.pick(3),'lite');assert.equal(q.pick(50),'full');assert.equal(q.pick(null),'full')
assert.equal(q.pick(12,'lite'),'lite');assert.equal(q.pick(20,'lite'),'full');assert.equal(q.pick(10,'full'),'full');assert.equal(q.pick(5,'full'),'lite')
const slow=file(0,60000,3e6),quick=file(90000,90100,2e6)
assert.equal(Math.round(q.throughput(q.latest([slow,quick]))),160,'a line that became faster is noticed')
// Every light file the game can ask for exists, and so does its full version.
const here=p=>existsSync(new URL(p,import.meta.url))
const names=[...readFileSync(new URL('quality.js',import.meta.url),'utf8').match(/new Set\(\[(.*?)\]\)/)[1].matchAll(/'([^']+)'/g)].map(m=>'garage/'+m[1]+'.glb')
for(const n of ['rock_face','snow_02','aerial_grass_rock','road_damaged_clean'])for(const k of ['Diffuse','nor_gl','Rough','Displacement'])names.push(n+'_'+k+'.webp')
for(const n of ['alps4','alps_field','coastal_rocks','kloppenheim_06','snow_field'])names.push(n+'.hdr')
for(const n of ['walls','understory','fir/main','swiss/lake','swiss/pass','at/main','de/main','fr/main','it/main','no/main'])names.push('scenery/'+n+'.webp')
for(const n of ['911.glb',...names])assert.ok(here('./assets/'+n)&&here('./assets/lite/'+n),n)
console.log('quality ok')
