// The world outside the car: rain, snow under the tyres, water on the shore and wind.
// Everything is computed once as seamless stereo loops and mixed by weather and place.
const HZ=32000,FADE=.25
function random(seed){
 return()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
}
// `fill(out,rnd)` paints one channel; its tail is folded into its start.
function loop(seconds,seed,fill){
 const size=Math.round(seconds*HZ),fade=Math.round(FADE*HZ)
 const channels=[0,1].map(side=>{
  const raw=new Float32Array(size+fade),out=new Float32Array(size);fill(raw,random(seed+side*977),size)
  for(let i=0;i<size;i++){const u=Math.min(1,i/fade)*Math.PI/2;out[i]=raw[i]*Math.sin(u)+(i<fade?raw[size+i]*Math.cos(u):0)}
  return out
 })
 let energy=0;for(const c of channels)for(const v of c)energy+=v*v
 const scale=.2/Math.sqrt(energy/size/2)
 return {hz:HZ,channels:channels.map(c=>c.map(v=>v*scale))}
}
// Scatter `rate` short events per second over a channel.
function scatter(out,rnd,rate,event){
 for(let n=Math.round(out.length/HZ*rate);n>0;n--)event(Math.floor(rnd()*out.length),rnd())
}
function burst(out,rnd,at,size,level,{tone=0,hold=.35,decay=5}){
 let low=0
 for(let i=0;i<size&&at+i<out.length;i++){
  low+=(rnd()*2-1-low)*hold
  out[at+i]+=level*Math.min(1,i/12)*Math.exp(-decay*i/size)*(tone?Math.sin(2*Math.PI*tone*i/HZ)*.6+low*.5:low)
 }
}
export const makers={
 // Many small drops on leaves and tarmac, and a few heavy ones close by.
 rain:()=>loop(5,11,(out,rnd)=>{
  let low=0;for(let i=0;i<out.length;i++){const v=rnd()*2-1;low+=(v-low)*.3;out[i]=(v-low)*.13+low*.05}
  scatter(out,rnd,1500,(at,k)=>burst(out,rnd,at,40+k*90|0,.25+k**6*1.5,{hold:.5+.4*k}))
  scatter(out,rnd,46,(at,k)=>burst(out,rnd,at,260,.35+k*.5,{tone:900+1900*rnd(),decay:7}))
 }),
 // The same rain heard from below the roof.
 roof:()=>loop(5,23,(out,rnd)=>{
  scatter(out,rnd,170,(at,k)=>burst(out,rnd,at,520,.3+k**4*1.1,{tone:170+430*rnd(),hold:.2,decay:6}))
  scatter(out,rnd,700,(at,k)=>burst(out,rnd,at,160,.1+k**4*.35,{hold:.16}))
 }),
 // Waves running up the stones, with the gurgle between them.
 water:()=>loop(11,37,(out,rnd,size)=>{
  const waves=[3,4,7].map((n,i)=>({n,p:rnd()*6.28,a:[1,.8,.45][i]}));let low=0,deep=0
  for(let i=0;i<out.length;i++){
   const v=rnd()*2-1,wash=.13+waves.reduce((s,{n,p,a})=>s+a*Math.max(0,Math.sin(2*Math.PI*n*i/size+p))**3,0)
   low+=(v-low)*(.045+.12*Math.min(1,wash*.6));deep+=(low-deep)*.012;out[i]=(low-deep)*wash
  }
  scatter(out,rnd,16,(at,k)=>{
   const length=700+k*1100|0,f=330+640*rnd(),level=.05+.09*rnd();let phase=0
   for(let i=0;i<length&&at+i<out.length;i++){phase+=2*Math.PI*f*(1+.7*i/length)/HZ;out[at+i]+=level*Math.sin(Math.PI*i/length)**2*Math.sin(phase)}
  })
 }),
 // Packed snow breaking under the tyres.
 snow:()=>loop(4,53,(out,rnd)=>{
  let low=0;for(let i=0;i<out.length;i++){low+=(rnd()*2-1-low)*.08;out[i]=low*.35}
  scatter(out,rnd,90,(at,k)=>{const size=500+900*k|0;for(let j=0;j<7;j++)burst(out,rnd,at+rnd()*size|0,90,.12+.3*rnd(),{hold:.22+.25*rnd()})})
 }),
 wind:()=>loop(7,71,(out,rnd)=>{
  let a=0,b=0,c=0
  for(let i=0;i<out.length;i++){const v=rnd()*2-1;a+=(v-a)*.35;b+=(v-b)*.05;c+=(v-c)*.007;out[i]=a*.25+b*.9+c*2.2}
 })
}
export const allLoops=()=>Object.fromEntries(Object.entries(makers).map(([name,make])=>[name,make()]))
// How loud each sound is. `inside` is 1 in the cabin and 0 outside; speed in km/h.
export function levels({rain=0,snow=0,water=0,speed=0,inside=0,cover=0,time=0}){
 const v=Math.min(1.5,Math.abs(speed)/110),open=1-cover,near=1-.3*inside
 const gust=.55+.3*Math.sin(time*.43)+.22*Math.sin(time*1.07+1)*Math.sin(time*.19)
 return {
  rain:.27*rain**.8*open*(1-.5*inside),
  roof:.34*rain**.8*open*inside,
  water:.32*water*open*(1-.35*v)*near,
  snow:.2*Math.max(0,snow-.12)*Math.min(1,v*2.4)*near,
  wind:(.02+.03*gust*(1+.9*snow+.5*rain)+.055*v*v)*open*near
 }
}
function background(){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./ambience-worker.js',import.meta.url),{type:'module'})
  worker.onmessage=({data})=>{worker.terminate();resolve(data)}
  worker.onerror=error=>{worker.terminate();reject(error)}
 })
}
export async function createAmbience(ctx,output,loops=background().catch(allLoops)){
 const voices={},howl=ctx.createBiquadFilter();howl.type='peaking';howl.Q.value=3.2;howl.gain.value=6
 for(const [name,{hz,channels}] of Object.entries(await loops)){
  const buffer=ctx.createBuffer(2,channels[0].length,hz);channels.forEach((c,i)=>buffer.copyToChannel(c,i))
  const node=ctx.createBufferSource(),gain=ctx.createGain();node.buffer=buffer;node.loop=true;gain.gain.value=0
  let end=node
  if(name==='wind')end=end.connect(howl)
  // The lakes and the sea lie on the left of the road.
  if(name==='water'){const side=ctx.createStereoPanner();side.pan.value=-.5;end=end.connect(side)}
  end.connect(gain).connect(output);node.start();voices[name]={node,gain}
 }
 return {
  set(scene,at=ctx.currentTime){
   const wanted=levels(scene),v=Math.min(1.5,Math.abs(scene.speed||0)/110)
   for(const name in voices)voices[name].gain.gain.setTargetAtTime(wanted[name],at,name==='water'?1.1:name==='wind'?.5:.3)
   voices.snow.node.playbackRate.setTargetAtTime(.75+.7*v,at,.2)
   howl.frequency.setTargetAtTime(330+150*Math.sin(scene.time*.37)+110*Math.sin(scene.time*.83)+260*v,at,.4)
  }
 }
}
