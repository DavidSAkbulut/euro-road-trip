// Chooses between the full files and a light set (half the resolution, simpler cars)
// by the measured speed of the connection. ?quality=full or ?quality=lite overrides it.
const forced=new URLSearchParams(location.search).get('quality')
const link=navigator.connection
const START=12,UP=16,DOWN=8 // megabits per second
const KEY='roadTripSpeed'
const lightCars=new Set(['ferrari_250_gto_1962','mercedes-benz_300sl_gullwing__www.vecarz.com','triumph_spitfire_mkiii','shelby_cobra_427','fiat_850_spider','vaz-2101_1970-1980','free_2cv_charleston_1986','ford_ltd_wagon','bmw_507','1965_ford_mustang_convertible','mgb_gt','mini_cooper_mk1','4x4_toyota_bj','ford_mustang_john_bowe_1969__www.vecarz.com'])

// Parallel downloads overlap, so count the time during which anything arrived.
export function throughput(entries){
 const parts=entries.filter(e=>e.transferSize>20000&&e.responseEnd>e.responseStart).map(e=>[e.responseStart,e.responseEnd,e.transferSize]).sort((a,b)=>a[0]-b[0])
 let busy=0,end=0,bytes=0
 for(const [from,to,size] of parts){busy+=Math.max(0,to-Math.max(from,end));end=Math.max(end,to);bytes+=size}
 return bytes<150000?null:bytes*8/1000/Math.max(busy,1)
}
// Only the last seconds count, so a line that has become faster is noticed.
export function latest(entries,span=4000){
 const end=Math.max(...entries.map(e=>e.responseEnd))
 return entries.filter(e=>e.responseEnd>end-span)
}
export function pick(speed,current){
 if(speed===null)return current??'full'
 if(!current)return speed>=START?'full':'lite'
 return speed>=UP?'full':speed<DOWN?'lite':current
}
let level,speed=null,recent=[]
function remembered(){try{return Number(localStorage.getItem(KEY))||null}catch{return null}}
function decide(value){
 if(forced==='full'||forced==='lite')return forced
 return link?.saveData?'lite':pick(value,level)
}
{
 const own=performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin))
 speed=throughput(own)??remembered()??(link&&link.effectiveType!=='4g'?1:null)
 level=decide(speed)
}
const upgrades=[]
async function upgrade(){
 while(upgrades.length&&level==='full'){
  try{await upgrades.shift()()}catch(error){console.warn('Upgrade skipped',error)}
 }
}
let upgrading=false
new PerformanceObserver(list=>{
 recent=latest([...recent,...list.getEntries().filter(e=>e.name.startsWith(location.origin))]).slice(-25)
 const now=throughput(recent)
 if(now===null)return
 speed=now;level=decide(speed)
 try{localStorage.setItem(KEY,speed.toFixed(1))}catch{}
}).observe({type:'resource'})

export const isLite=()=>level==='lite'
export const asset=path=>'./assets/'+(level==='lite'?'lite/':'')+path
export const carFile=name=>lightCars.has(name)?asset('garage/'+name+'.glb'):'./assets/garage/'+name+'.glb'
// Runs work later, once the line has proved fast and the game is up.
export function onUpgrade(job){if(level==='lite')upgrades.push(job)}
setInterval(()=>{
 if(upgrading||!upgrades.length||level!=='full')return
 upgrading=true;upgrade().finally(()=>{upgrading=false})
},4000)
// Weak connections drop files: try again before giving up.
export async function steady(load,tries=3){
 for(let n=1;;n++){
  try{return await load()}catch(error){
   if(n>=tries)throw error
   await new Promise(resolve=>setTimeout(resolve,700*n))
  }
 }
}
// On a fast line, fetch the neighbouring cars before they are asked for.
const fetched=new Set()
export async function prefetch(urls){
 if(level!=='full'||speed===null||speed<UP*1.5||link?.saveData)return
 for(const url of urls){
  if(fetched.has(url))continue
  fetched.add(url)
  try{await (await fetch(url,{priority:'low'})).arrayBuffer()}catch{fetched.delete(url)}
 }
}
window.connection=()=>({speed,level,waiting:upgrades.length})
