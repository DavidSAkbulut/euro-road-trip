// Full screen: only the road and the car remain. Esc or F brings everything back.
{
 const page=document.body,hint=document.createElement('div'),leave=document.createElement('button')
 hint.id='immersiveHint';hint.setAttribute('role','status')
 leave.id='immersiveExit';leave.textContent='Leave full screen'
 page.append(hint,leave)
 const active=()=>page.classList.contains('immersive')
 let hintTimer,exitTimer,cursorTimer
 function flash(element,className,ms,timer){
  clearTimeout(timer);element.classList.add(className)
  return setTimeout(()=>element.classList.remove(className),ms)
 }
 function wake(){
  clearTimeout(cursorTimer);page.classList.remove('idle')
  if(active())cursorTimer=setTimeout(()=>page.classList.add('idle'),1800)
 }
 function show(on){
  if(on===active())return
  page.classList.toggle('immersive',on)
  hint.classList.remove('visible');leave.classList.remove('visible')
  if(on){
   hint.textContent=matchMedia('(pointer:coarse)').matches?'Tap the screen to leave':'Press Esc or F to leave'
   hintTimer=flash(hint,'visible',2200,hintTimer)
  }
  wake()
 }
 async function toggle(){
  if(active()){
   show(false)
   if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{})
   return
  }
  show(true)
  // Phones without the full screen API still get the clean picture.
  try{await document.documentElement.requestFullscreen?.()}catch{}
 }
 $('full').title='Full screen (F)'
 $('full').onclick=leave.onclick=toggle
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)show(false)})
 addEventListener('keydown',e=>{
  if(e.repeat||menu.open||e.altKey||e.ctrlKey||e.metaKey||page.classList.contains('inGarage'))return
  if(e.code==='KeyF')toggle()
  else if(e.code==='Escape'&&active()&&!document.fullscreenElement)show(false)
 })
 addEventListener('pointermove',()=>{if(active())wake()})
 addEventListener('pointerdown',e=>{
  if(active()&&e.pointerType!=='mouse')exitTimer=flash(leave,'visible',3000,exitTimer)
 })
}
