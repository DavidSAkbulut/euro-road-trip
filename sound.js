// The cars that run on the computed V8 (v8.js), and how deep their voice is.
const eights={5:.82,9:1,10:.96,18:.95,19:1.02,20:.9,24:.92,25:1.04,30:.97,31:.87,32:.93,35:.89}
// Continuous engine orders and filtered road noise, independent from the radio.
const driveSound=(()=>{
 let v8=null,outdoors=null,gear=0,change=0,engaged=-9
 let ctx,master,cabin,engine,road,air,wet,pass,rubber,city,cityGain,muted=false,active=false
 function bus(parent){
  const node=ctx.createGain();node.gain.value=0;node.connect(parent);return node
 }
 const layers=[]
 // Equal-power splice for seamless loops. Normalize each recording by RMS.
 async function recorded(file,regions){
  const res=await fetch('./assets/'+file+'.mp3')
  if(!res.ok)throw Error(file)
  const data=await ctx.decodeAudioData(await res.arrayBuffer())
  const hz=data.sampleRate,x=data.getChannelData(0)
  for(const [from,end,base,kind] of regions){
   const to=end||data.duration-.15
   const start=Math.floor(from*hz),length=Math.floor((to-from)*hz),fade=Math.floor(.105*hz)
   const buf=ctx.createBuffer(1,length,hz),out=buf.getChannelData(0)
   let energy=0
   for(let i=0;i<length;i++){
    const u=Math.min(1,i/fade)*Math.PI*.5
    out[i]=x[start+i]*Math.sin(u)+(i<fade?x[start+length+i]*Math.cos(u):0)
    energy+=out[i]*out[i]
   }
   const node=ctx.createBufferSource(),gain=bus(engine)
   node.buffer=buf;node.loop=true;node.connect(gain);node.start()
   layers.push({node,gain,base,kind,rms:Math.sqrt(energy/length)})
  }
 }
 function init(){
  if(!window.AudioContext)return
  if(ctx){if(ctx.state==='suspended')ctx.resume();return}
  ctx=new AudioContext()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-12;limiter.ratio.value=5;limiter.knee.value=8
  limiter.connect(ctx.destination)
  master=bus(limiter)
  cabin=ctx.createBiquadFilter();cabin.type='lowpass';cabin.connect(master)
  engine=ctx.createBiquadFilter();engine.type='lowpass';engine.Q.value=-3;engine.connect(cabin)
  // RPM anchors from the recordings' dominant combustion frequencies.
  for(const [kind,ids,rpms] of [
   ['coast',[516,519,522],[1020,2430,6300]],
   ['intake',[507,510,513],[1290,2558,6204]],
   ['tail',[506,509,512],[1290,2558,6204]]
  ])ids.forEach((id,i)=>recorded('dyno-162'+id,[[.025,0,rpms[i],kind]]).catch(console.warn))
  import('./v8.js').then(m=>m.createV8(ctx,engine)).then(made=>{v8=made}).catch(console.warn)
  import('./ambience.js').then(m=>m.createAmbience(ctx,cabin)).then(made=>{outdoors=made}).catch(console.warn)
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  function noise(freq,q,pan){
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),balance=ctx.createStereoPanner(),gain=bus(cabin)
   src.buffer=buffer;src.loop=true;src.start(0,Math.random()*2)
   filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q;balance.pan.value=pan
   src.connect(filter).connect(balance).connect(gain)
   return gain.gain
  }
  road=noise(320,.65,.1);air=noise(1200,.6,-.12);wet=noise(4600,.8,.17)
  pass=noise(670,.54,-.74);rubber=noise(1350,8,0)
  city=new Audio('./sounds/city.mp3');city.loop=true
  cityGain=bus(cabin);ctx.createMediaElementSource(city).connect(cityGain)
  ctx.resume()
 }
 function set(p,v,time=.08){p.setTargetAtTime(v,ctx.currentTime,time)}
 function update(){
  if(!ctx)return
  const playing=!muted&&!document.hidden&&!paused&&!menu.open&&!document.body.classList.contains('inGarage')
  if(active!==playing){
   active=playing;set(master.gain,active?.72:0,.04)
   if(active)city.play().catch(()=>{})
   else city.pause()
  }
  if(!active)return
  const v=speed/110,load=motion.load
  const p=chassis[car]
  const rpm=drivetrain.rpm
  const cut=drivetrain.shift>.07?.58:1
  const muscle=+(car in eights)
  const pitch=[1.11,1.21,.97,1.26,1.32,.82,.94,1.05,.72,1,.91,1.14,.84,1,1.06][car]??1
  const target=rpm*pitch
  const low=1-smooth((target-1180)/1050),high=smooth((target-2850)/2450)
  const idle=1-smooth((target-980)/920)
  const gas=load*cut
  const weights={
   coast:(1-gas)*.84*(1-muscle),
   intake:(.19+gas*.75)*(.61+p.timbre*.51)*(1-muscle),
   tail:(.12+gas*.62)*(.52+p.bank*.38)*(1-muscle)
  }
  for(const {base,node,gain,rms,kind} of layers){
   const level=Math.sqrt(base<1500?low:base>4000?high:1-low-high)
   const rate=target/base
   set(node.playbackRate,Math.min(1.67,Math.max(.5,rate)),.044)
   set(gain.gain,weights[kind]*level*(.048+.036*gas)*cut/rms,.068)
  }
  // Changing gear: the foot leaves the throttle and the V8 falls silent for a moment,
  // then the clutch bites and it surges on a lower note. Changing down, the driver blips it.
  const now=ctx.currentTime,shifting=drivetrain.shift>.1
  if(drivetrain.gear!==gear){change=Math.sign(drivetrain.gear-gear);gear=drivetrain.gear}
  if(muscle&&shifting)engaged=-1
  else if(engaged<0){if(engaged===-1&&muscle)clunk(.35+.65*load);engaged=now}
  const up=shifting&&change>0,pull=up?0:shifting?Math.max(.75,load):load
  const surge=up?.3:shifting?.8:1+.45*load*Math.exp((engaged-now)/.13)
  // A big V8 hunts a little at idle and gets louder as it turns faster.
  v8?.set(rpm*(eights[car]??1)*(1+idle*.012*Math.sin(t*2.3)*Math.sin(t*.9)),pull,muscle*(.26+.3*pull)*(.72+.42*Math.min(1,rpm/p.redline))*surge)
  outdoors?.set({rain,snow,water:car>=3?window.waterside||0:0,speed,inside:outside?0:1,cover:car>=3?window.underCover||0:0,time:t})
  set(engine.frequency,(outside?1750:900)+p.timbre*1300+gas*3500,.13)
  set(cabin.frequency,outside?10400:1800,.19)
  set(road,Math.min(1.45,v)*.147*(1-snow*.4))
  set(air,.044*Math.min(2,v*v)+(window.region3===0?.014+.007*Math.sin(t*.85):0))
  set(wet,rain*(1-(car>=3?window.underCover||0:0))*(.032+.046*v));set(pass,car>=3?(window.passBy||0)*.20:0,.085)
  set(rubber,Math.max(motion.skid*.105,motion.scrape*.13))
  set(cityGain.gain,car>=3&&[1,5,6].includes(window.region3)?.12:0,.6)
 }
 $('sfx').onclick=()=>{
  init();muted=!muted
  $('sfx').textContent=muted?'M · Muted':'M · Sound'
  $('sfx').setAttribute('aria-pressed',String(!muted));update()
 }
 addEventListener('pointerdown',init,{once:true})
 addEventListener('keydown',init,{once:true,capture:true})
 document.addEventListener('visibilitychange',update)
 // The gear goes home: a dull knock through the gearbox and a little metal.
 let knock=null
 function clunk(strength){
  if(!knock){
   knock=ctx.createBuffer(1,Math.floor(.16*ctx.sampleRate),ctx.sampleRate);const out=knock.getChannelData(0)
   for(let j=0;j<out.length;j++){const u=j/ctx.sampleRate;out[j]=Math.min(1,u*900)*(.8*Math.sin(6.283*(92-130*u)*u)*Math.exp(-u*30)+.16*Math.sin(6.283*640*u)*Math.exp(-u*85)+.14*(Math.random()*2-1)*Math.exp(-u*120))}
  }
  const node=ctx.createBufferSource(),gain=ctx.createGain();gain.gain.value=.26*strength
  node.buffer=knock;node.connect(gain).connect(cabin);node.start()
 }
 // A damped relay contact, with different attack and release resonances.
 const clicks=[]
 function relay(on){
  if(!active||!ctx||muted)return
  const i=+on
  if(!clicks[i]){
   const b=ctx.createBuffer(1,Math.floor(.063*ctx.sampleRate),ctx.sampleRate),samples=b.getChannelData(0)
   for(let j=0;j<samples.length;j++){
    const u=j/ctx.sampleRate,f=on?1160:830
    samples[j]=(.36*Math.sin(6.283*f*u)+.18*Math.sin(10.21*f*u)+(Math.random()-.5)*Math.exp(-340*u))*Math.exp(-104*u)
   }
   clicks[i]=b
  }
  const node=ctx.createBufferSource()
  node.buffer=clicks[i];node.connect(master);node.start()
 }
 // Crumpling sheet metal: a dull blow, a burst of noise and a few ringing panels.
 let lastImpact=-1
 function impact(strength){
  if(!active||!ctx||muted||strength<.35||ctx.currentTime-lastImpact<.09)return
  lastImpact=ctx.currentTime
  const k=Math.min(1,strength/12),length=.16+.75*k
  const b=ctx.createBuffer(1,Math.floor(length*ctx.sampleRate),ctx.sampleRate),out=b.getChannelData(0)
  const panels=[173,311,487,742,1190].map(f=>({f:f*(.9+Math.random()*.2),p:Math.random()*6}))
  let low=0
  for(let j=0;j<out.length;j++){
   const u=j/ctx.sampleRate;low+=((Math.random()*2-1)-low)*(.12+.34*k)
   const blow=Math.sin(6.283*(64-26*u)*u)*Math.exp(-u*17)
   const ring=panels.reduce((sum,{f,p})=>sum+Math.sin(6.283*f*u+p)*Math.exp(-u*(9+f*.012)),0)*.07*k
   const crush=low*Math.exp(-u*(15-9*k))*(.55+.45*Math.sin(u*91)**2)
   out[j]=(blow*.9+crush*(.6+k)+ring)*(.16+.84*k)*Math.min(1,(length-u)*30)
  }
  const node=ctx.createBufferSource();node.buffer=b;node.connect(master);node.start()
 }
 return {update,relay,impact,get samples(){return layers.length},get muted(){return muted}}
})()
