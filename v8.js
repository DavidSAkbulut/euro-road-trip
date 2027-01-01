// The cross-plane Ford V8, computed cylinder by cylinder. Recordings of an engine
// being revved rise and fall inside every loop; these loops hold one speed each,
// contain whole engine cycles and stay in phase, so the note follows the needle.
export const SPEEDS=[650,900,1250,1750,2450,3400,4700,6500]
const HZ=32000,LENGTH=1.8
// Firing order 1-5-4-2-6-3-7-8: which of the two exhaust pipes each pulse leaves by.
const BANKS=[0,1,0,0,1,0,1,1]
const PIPES=[{delay:.0104,late:0,level:1},{delay:.0111,late:.0006,level:.84}]

function random(seed){
 return()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
}
// One exhaust stroke after the other, as pressure at the two manifolds.
function strokes(rpm,gas,cycles,size){
 const rnd=random(rpm*2+(gas>0?1:0)),spread=()=>rnd()+rnd()+rnd()-1.5
 const pipes=[new Float32Array(size),new Float32Array(size)],turn=size/cycles
 // A closed throttle and a slow engine burn unevenly.
 const uneven=.05+.16*(1-gas)*Math.min(1,1400/rpm)
 const bark=HZ*(.0011+.0007*(1-gas)),push=turn*.25,long=Math.round(push+bark*7)
 for(let c=0;c<cycles;c++)for(let j=0;j<8;j++){
  const pipe=pipes[BANKS[j]],power=(1+spread()*uneven)*(1+[.03,-.05,.02,.06,-.04,.01,-.03,0][j])
  const start=Math.round((c+j/8)*turn+spread()*turn*.0022*(2-gas))+size
  let hiss=0
  for(let i=0;i<long;i++){
   const blow=(1-Math.exp(-i/(HZ*.00022)))*Math.exp(-i/bark)
   const stroke=i<push?Math.sin(Math.PI*i/push)**2:0
   hiss+=(rnd()*2-1-hiss)*.62
   pipe[(start+i)%size]+=power*(blow*(.75+.55*gas)+stroke*.27+hiss*(blow*.32+stroke*.05)*(.25+.75*gas))
  }
 }
 return pipes
}
// A seamless loop of whole cycles at one engine speed; `gas` is 0 (coasting) or 1.
export function v8Loop(rpm,gas){
 const cycles=Math.max(8,Math.round(LENGTH*rpm/120)),size=Math.round(cycles*120/rpm*HZ)
 const pipes=strokes(rpm,gas,cycles,size),out=new Float32Array(size)
 const cross=pipes.map((p,k)=>p.map((v,i)=>v*.7+pipes[1-k][(i-9+size)%size]*.3))
 const dull=1-Math.exp(-2*Math.PI*(gas?2300+rpm*.25:520+rpm*.05)/HZ),soft=1-Math.exp(-2*Math.PI*(gas?7000:1500)/HZ)
 cross.forEach((input,k)=>{
  const {delay,late,level}=PIPES[k],D=Math.round(delay*HZ),shift=Math.round(late*HZ)
  const line=new Float32Array(D);let echo=0,mean=0,a=0,b=0
  // The first fifth of a second only brings the pipe into its steady state.
  const warm=Math.min(size,Math.round(HZ*.2))
  for(let n=size-warm;n<size*2;n++){
   const i=n%size,slot=n%D
   echo+=(line[slot]-echo)*.34
   const wave=input[i]-.46*echo;line[slot]=wave
   mean+=(wave-mean)*.0105                       // only changes of pressure are heard
   const loud=Math.tanh((wave-mean)*(gas?1.35:.8))
   a+=(loud-a)*dull;b+=(a-b)*soft
   if(n>=size)out[(i+shift)%size]+=level*(b+(gas?.44:.06)*(loud-a))
  }
 })
 let energy=0;for(const v of out)energy+=v*v
 const scale=.2/Math.sqrt(energy/size)
 return {data:out.map(v=>v*scale),base:cycles*120*HZ/size,cycles,hz:HZ}
}
// How loud each loop is: neighbours share the speed range between them.
export function blend(rpm){
 const at=Math.min(SPEEDS.length-1,Math.max(0,SPEEDS.findIndex(s=>s>rpm)<0?SPEEDS.length-1:SPEEDS.findIndex(s=>s>rpm)-1))
 const next=Math.min(SPEEDS.length-1,at+1),u=next===at?0:Math.min(1,Math.max(0,Math.log(rpm/SPEEDS[at])/Math.log(SPEEDS[next]/SPEEDS[at])))
 const share=u*u*(3-2*u)
 return SPEEDS.map((_,i)=>i===at?1-share:i===next?share:0)
}
// Every loop as {i,gas,data,base,hz}, worked out beside the game where possible.
export const allLoops=()=>SPEEDS.flatMap((rpm,i)=>[0,1].map(gas=>({i,gas,...v8Loop(rpm,gas)})))
function background(){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./v8-worker.js',import.meta.url),{type:'module'})
  worker.onmessage=({data})=>{worker.terminate();resolve(data)}
  worker.onerror=error=>{worker.terminate();reject(error)}
 })
}
export async function createV8(ctx,output,loops=background().catch(allLoops)){
 const voices=[]
 for(const {i,gas,data,base,hz} of await loops){
  const buffer=ctx.createBuffer(1,data.length,hz)
  buffer.copyToChannel(data,0)
  const node=ctx.createBufferSource(),gain=ctx.createGain()
  node.buffer=buffer;node.loop=true;gain.gain.value=0;node.connect(gain).connect(output)
  voices.push({node,gain,base,i,gas})
 }
 // All loops start on the same cylinder at the same moment and keep step from then on.
 const now=ctx.currentTime+.05
 for(const {node,base} of voices){node.playbackRate.value=SPEEDS[0]/base;node.start(now)}
 return {
  set(rpm,gas,level,at=ctx.currentTime){
   const shares=blend(rpm),pull=Math.sin(Math.min(1,Math.max(0,gas))*Math.PI/2),rest=Math.cos(Math.min(1,Math.max(0,gas))*Math.PI/2)
   for(const v of voices){
    v.node.playbackRate.setTargetAtTime(rpm/v.base,at,.035)
    v.gain.gain.setTargetAtTime(level*shares[v.i]*(v.gas?pull:rest),at,.03)
   }
  }
 }
}
