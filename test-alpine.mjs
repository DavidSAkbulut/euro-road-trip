import * as T from './vendor/three/three.module.js'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
registerHooks({resolve(s,c,n){return n(s==='three'?new URL('./vendor/three/three.module.js',import.meta.url).href:s,c)}})
const {alpineBase,alpinePoint,buildAlps,stage,total,segment,setTour,locate}=await import('./alpine.js')
const {countries,tours}=await import('./europe.js')
const {sin,PI}=Math
const bend=x=>15*sin(2*PI*x/480)**3+4*sin(4*PI*x/480)**3
const hill=x=>2.35*sin(2*PI*x/480)**2+1.1*sin(3*PI*x/480)**2
const at=(z,x=0,h=0)=>alpinePoint(alpineBase+x,z,h,bend,hill)??new T.Vector3(alpineBase+x+bend(z),hill(alpineBase+x)+hill(z)+h,z+bend(alpineBase+x))
const visited=new Set()
// node test-alpine.mjs 1  checks one drive only, so the drives can run side by side.
const only=process.argv[2]
for(let tour=0;tour<tours.length;tour++){
if(only!==undefined&&tour!==+only)continue
setTour(tour)
const distances={}
let last=at(0),arc=0,maxGrade=0
for(let metre=1;metre<=total;metre++){
 const pos=at(-metre),length=pos.distanceTo(last)
 assert(length>=.99&&length<1.17,'road continuity at '+metre)
 maxGrade=Math.max(maxGrade,Math.abs(pos.y-last.y))
 const country=stage(metre-1).code
 distances[country]=(distances[country]||0)+length
 last=pos;arc+=length
}
const counts={tunnel:0,bridge:0,village:0,forest:0,lake:0,pass:0}
const material=new T.MeshStandardMaterial()
for(let start=-segment;start>=-total;start-=segment){
 const block=new T.Group();block.userData.trees=[]
 const section=stage(-start-1)
 for(const key of Object.keys(counts))if(section[key])counts[key]++
 buildAlps({start,block,at:(d,x,y)=>at(start+d,x,y),instance:(g,m,pos)=>assert(Number.isFinite(pos.length())),box:(m,...values)=>assert(values.every(Number.isFinite)),field:material,rock:material,snowMat:material,light:material,facades:Array(6).fill(material),lettering:()=>material})
 for(const child of block.children){
  const geom=child.geometry
  assert(geom.attributes.position.array.every(Number.isFinite))
  assert(geom.index.array.every(i=>i<geom.attributes.position.count))
  geom.dispose()
 }
}
assert(Object.values(counts).every(n=>n>0))
assert.equal(Object.keys(distances).length,6)
for(const distance of Object.values(distances))assert(distance>=50400)
console.log({arc,maxGrade,counts,distances})
Object.keys(distances).forEach(c=>visited.add(c))
}
if(only===undefined)assert.equal(visited.size,countries.length)
assert.equal(new Set(tours.flat()).size,countries.length)
for(let i=0;i<countries.length;i++){const at=locate(i);setTour(at.tour);assert.equal(stage(at.metres+24).country,i)}
console.log('countries',visited.size)
