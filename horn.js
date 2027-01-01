// Horns, built from the kind of horn each car carried: how many notes, their pitch
// and the body of the horn. Approximations by type, not recordings of the cars.
const hornKinds={
 // slope: how fast the overtones fade; peaks: [Hz, strength, width] where the horn body rings.
 beep:{slope:.75,peaks:[[1500,2.6,420],[3100,2.2,650]],attack:.012,glide:.985,rough:.006},
 disc:{slope:.7,peaks:[[2100,3.2,520],[3400,2.4,700]],attack:.012,glide:.985,rough:.0035},
 shell:{slope:.95,peaks:[[900,2.2,330],[2300,1.5,600]],attack:.02,glide:.975,rough:.002},
 trumpet:{slope:1.1,peaks:[[650,2.4,260],[1500,1.3,420]],attack:.035,glide:.965,rough:.002},
 air:{slope:.85,peaks:[[1700,2.4,600],[3600,1.2,900]],attack:.06,glide:.94,rough:.001}
}
const horns=[
 ['disc',340,425],       // 0  Mercedes 300 SL
 ['disc',400,503],       // 1  Porsche 911
 ['disc',435,548],       // 2  Alfa Romeo Spider
 ['disc',408,512],       // 3  Porsche 911 Turbo
 ['shell',420,526],      // 4  Ferrari 458
 ['trumpet',262,330],    // 5  1946 sedan, six volts
 ['trumpet',311,392],    // 6  Red Classic
 ['shell',375,470],      // 7  Triumph Spitfire
 ['beep',442],           // 8  Citroën 2CV
 ['shell',370,466],      // 9  Mustang 1969
 ['shell',349,440],      // 10 Camaro
 ['disc',335,420],       // 11 300 SL Gullwing
 ['beep',392],           // 12 Beetle
 ['disc',360,452],       // 13 BMW 507
 ['disc',422,524],       // 14 BMW 2002
 ['disc',376,455],       // 15 Land Cruiser
 ['disc',412,497],       // 16 RX-7
 ['beep',470],           // 17 Mini
 ['shell',330,415],      // 18 Camaro 1975
 ['shell',352,468],      // 19 Cobra
 ['trumpet',294,349,440,523], // 20 Eldorado, four notes
 ['disc',410,506],       // 21 VAZ-2101
 ['beep',355],           // 22 Soviet car
 ['air',660,830],        // 23 Ferrari 250 GTO, air horns
 ['shell',340,430],      // 24 Ford LTD
 ['shell',360,452],      // 25 Mustang 1965
 ['beep',525],           // 26 Fiat 500
 ['disc',430,540],       // 27 Fiat 1300
 ['beep',485],           // 28 Fiat 850 Spider
 ['shell',392,468],      // 29 MGB GT
 ['shell',325,408],      // 30 Chevrolet C10
 ['trumpet',294,370,440],// 31 Cadillac 75
 ['trumpet',277,349,415], // 32 Chrysler Saratoga
 ['disc',405,490],       // 33 Fairlady Z
 ['shell',395,498],      // 34 SLR Stirling Moss
 ['trumpet',311,370,466,554],// 35 pink Eldorado, tuned a semitone higher
 ['disc',420,500]        // 36 Tofaş Şahin
]
// Starts a horn on any audio context and returns the function that lets it go.
function soundHorn(ctx,out,id,at=ctx.currentTime){
 const [name,...notes]=horns[id],kind=hornKinds[name]
 const level=ctx.createGain(),sources=[]
 level.gain.setValueAtTime(0,at);level.gain.linearRampToValueAtTime(1,at+kind.attack);level.connect(out)
 for(const [i,hz] of notes.entries()){
  const count=Math.min(48,Math.floor(9000/hz)),real=new Float32Array(count+1),imag=new Float32Array(count+1)
  let power=0
  for(let n=1;n<=count;n++){
   const f=n*hz,ring=kind.peaks.reduce((a,[centre,gain,width])=>a+gain*Math.exp(-(((f-centre)/width)**2)),1)
   imag[n]=ring/n**kind.slope*(n%2?1:-1);power+=imag[n]**2/2
  }
  const osc=ctx.createOscillator(),gain=ctx.createGain()
  osc.setPeriodicWave(ctx.createPeriodicWave(real,imag,{disableNormalization:true}))
  osc.frequency.setValueAtTime(hz*kind.glide,at);osc.frequency.exponentialRampToValueAtTime(hz,at+kind.attack*2.2)
  // The contact breaker never beats quite evenly.
  const flutter=ctx.createOscillator(),depth=ctx.createGain()
  flutter.frequency.value=23+i*4;depth.gain.value=hz*kind.rough;flutter.connect(depth).connect(osc.frequency)
  gain.gain.value=.055/Math.sqrt(power*notes.length)
  osc.connect(gain).connect(level);osc.start(at);flutter.start(at);sources.push(osc,flutter)
 }
 return (end=ctx.currentTime)=>{
  end=Math.max(end,at+.17)
  level.gain.setTargetAtTime(0,end,.022)
  for(const s of sources)s.stop(end+.25)
 }
}
{
 let ctx,body,release=null
 const press=()=>{
  if(release||driveSound.muted||!window.AudioContext)return
  if(!ctx){ctx=new AudioContext();body=ctx.createBiquadFilter();body.type='lowpass';body.connect(ctx.destination)}
  ctx.resume()
  body.frequency.value=outside?12000:3400 // heard through the bulkhead from inside
  release=soundHorn(ctx,body,car)
 }
 const letGo=()=>{release?.();release=null}
 const button=$('horn')
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);press()}
 button.onlostpointercapture=letGo
 button.onclick=e=>{if(e.detail===0){press();letGo()}} // keyboard and assistive clicks
 addEventListener('keydown',e=>{if(e.code==='KeyH'&&!e.repeat&&!menu.open&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!document.body.classList.contains('inGarage'))press()})
 addEventListener('keyup',e=>{if(e.code==='KeyH')letGo()})
 addEventListener('blur',letGo)
}
