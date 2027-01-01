// Getting in: the camera nears the car while the picture darkens, then the eyelids
// open behind the wheel. The camera never travels through the roof or the driver.
const NEAR=.2,SHUT=.03,OPEN=.45,AWAY=.12,BACK=.3
const ease=u=>{const k=Math.min(1,Math.max(0,u));return k*k*(3-2*k)}
// `boom` is 1 behind the car and 0 in the seat; `dark` covers the whole picture and
// `lids` is how far the eyes are open.
export function createGaze(paint=()=>{}){
 let seated=null,clock=0,moving=false
 const show=(boom,dark,lids)=>{paint(dark,lids);return boom}
 return function step(dt,outside){
  if(seated===null)seated=!outside
  if(seated!==!outside){seated=!outside;clock=0;moving=true}
  if(!moving)return show(seated?0:1,0,1)
  clock+=dt
  if(seated){
   if(clock<NEAR)return show(1-.44*ease(clock/NEAR),ease(clock/NEAR),1)
   const u=(clock-NEAR-SHUT)/OPEN
   if(u>=1)moving=false
   return show(0,0,ease(u))
  }
  if(clock<AWAY)return show(0,ease(clock/AWAY),1)
  const u=(clock-AWAY)/BACK
  if(u>=1)moving=false
  return show(.6+.4*ease(u),1-ease(u*1.5),1)
 }
}
// A dark sheet between the picture and the buttons, with an almond-shaped opening.
export function eyelids(view){
 const sheet=document.createElement('div');sheet.id='eyelids';sheet.setAttribute('aria-hidden','true')
 sheet.style.cssText='position:absolute;inset:0;pointer-events:none;display:none'
 view.after(sheet)
 let last=''
 return createGaze((dark,lids)=>{
  const key=dark.toFixed(3)+'/'+lids.toFixed(3)
  if(key===last)return
  last=key
  sheet.style.display=dark<=.001&&lids>=.999?'none':'block'
  sheet.style.opacity=lids<.999?1:dark
  // The lids part in the middle; the last of the blur clears as they open.
  const height=150*lids**1.4,soft=Math.max(8,46-30*lids)
  sheet.style.background=lids<.999?`radial-gradient(ellipse ${75+60*lids}% ${Math.max(.1,height)}% at 50% 52%,#05040300 ${100-soft}%,#050403 100%)`:'#050403'
  sheet.style.backdropFilter=lids<.999?`blur(${(7*(1-lids)).toFixed(1)}px)`:'none'
 })
}
