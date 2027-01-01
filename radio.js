// Radio Browser station directory. No stream preloading.
let mirrors,searchId=0
async function queryRadio(path) {
 const get=async host=>{
  const response=await fetch('https://'+host+'/json/'+path,{signal:AbortSignal.timeout(5500)})
  if(!response.ok)throw Error(response.status)
  return response.json()
 }
 if(!mirrors){
  mirrors=['de1','fi1','all'].map(n=>n+'.api.radio-browser.info')
  try{
   const res=await fetch('https://all.api.radio-browser.info/json/servers',{signal:AbortSignal.timeout(3000)})
   const names=(await res.json()).map(s=>s.name).filter(n=>/^[a-z0-9]+\.api\.radio-browser\.info$/.test(n))
   mirrors=[...new Set([...names.sort(()=>Math.random()-.5),...mirrors])]
  }catch{}
 }
 for(const host of mirrors.slice(0,4)){
  try{return await get(host)}catch{}
 }
 throw Error('Could not reach the servers')
}
{
 const local=Array.from({length:7},(_,i)=>({name:'Road Trip FM · 0'+(i+1),url:'./sounds/music/m'+(i+1)+'.mp3'}))
 let stations=[],queue=stations,pos=0,token=0,timer,on=false,retries=0
 async function directory(filter){
  const params=new URLSearchParams({order:'clickcount',reverse:true,hidebroken:true,limit:100,...filter})
  const data=await queryRadio('stations/search?'+params),seen=new Set(),out=[]
  for(const s of data){
   const url=s.url_resolved||s.url,name=s.name.trim()
   if(!name||!/^https:\/\//i.test(url)||s.hls||seen.has(name)||!['MP3','AAC','AAC+','OGG','OPUS'].includes(s.codec))continue
   seen.add(name);out.push({name,url,meta:(s.countrycode||'')+' · '+s.codec})
  }
  return out
 }
 // A non-modal remote also works when the dashboard is out of reach.
 const remote=document.createElement('section'),toggle=document.createElement('button')
 remote.id='radioRemote';remote.hidden=true;remote.setAttribute('aria-label','Radio controls')
 remote.innerHTML=`<div><output aria-live="polite"></output><button aria-label="Close radio controls">×</button></div>
 <div><button data-action="prev" title="Previous station (J)" aria-label="Previous station">◀</button>
 <button data-action="play" title="Radio on / off (R)" aria-label="Radio on / off">▶</button>
 <button data-action="next" title="Next station (N)" aria-label="Next station">▶▏</button>
 <button data-action="live">LIST</button><input type="range" min="0" max="100" aria-label="Radio volume" title="Volume (− / +)"></div>`
 toggle.textContent='B · Radio';toggle.setAttribute('aria-controls',remote.id)
 $('tools').append(toggle);document.body.append(remote)
 function reveal(show){
  remote.hidden=!show;toggle.setAttribute('aria-expanded',String(show))
 }
 reveal(false)
 toggle.onclick=()=>reveal(remote.hidden)
 remote.querySelector('button').onclick=()=>reveal(false)
 for(const b of remote.querySelectorAll('[data-action]'))b.onclick=()=>$(b.dataset.action).click()
 const level=remote.querySelector('input')
 function volume(value){
  $('volume').value=value;$('volume').oninput()
 }
 level.oninput=()=>volume(level.value)
 addEventListener('keydown',e=>{
  if(menu.open||e.altKey||e.ctrlKey||e.metaKey||document.body.classList.contains('inGarage'))return
  if(e.code==='Escape')reveal(false)
  if(e.code==='KeyB'&&!e.repeat)toggle.click()
  if(e.code==='KeyJ'&&!e.repeat)$('prev').click()
  if(['Minus','Equal','NumpadAdd','NumpadSubtract'].includes(e.code)){
   e.preventDefault();volume(+level.value+(['Minus','NumpadSubtract'].includes(e.code)?-5:5))
  }
 })
 function display(status){
  $('channel').textContent=queue[pos]?.name||'Road Trip Radio'
  $('station').title=$('channel').textContent+' · Choose a station'
  $('preset').textContent=String(pos+1).padStart(2,'0')
  $('status').textContent=status
  $('play').textContent=on?'Ⅱ':'▶'
  remote.querySelector('output').textContent=$('channel').textContent+' · '+status
  remote.querySelector('[data-action="play"]').textContent=$('play').textContent
  $('radio').style.setProperty('--tune',(3+(pos*13)%94)+'%')
 }
 display('OFF')
 const ready=directory({countrycode:'TR'}).then(list=>{
  if(list.length)stations.push(...list)
  if(queue===stations&&!on)display(list.length?'READY':'OFFLINE')
 }).catch(()=>{if(!on)display('OFFLINE')})
 function stop(){
  ++token;on=false;clearTimeout(timer)
  music.onerror=music.onplaying=music.onended=music.onwaiting=null
  music.pause()
  if(queue!==local){music.removeAttribute('src');music.load()}
  display('OFF')
 }
 async function start(n=pos,attempt=0,resume=false,again=false){
  if(!again)retries=0
  const id=++token
  clearTimeout(timer);on=true
  display('SEARCHING')
  if(!queue.length)await ready
  if(id!==token)return
  if(!queue.length){queue=local;n=0}
  pos=(n+queue.length)%queue.length
  display('CONNECTING')
  let heard=false
  const fail=()=>{
   if(id!==token)return
   // A live stream that broke off gets three new tries before the next station.
   if((heard||again)&&queue!==local&&retries<3){
    retries++;clearTimeout(timer);display('RECONNECTING')
    timer=setTimeout(()=>{if(id===token)start(pos,attempt,false,true)},700*retries)
    return
   }
   retries=0
   if(attempt+1<Math.min(4,queue.length))start(pos+1,attempt+1)
   else{stop();display('NO SIGNAL')}
  }
  music.onplaying=()=>{
   if(id!==token)return
   clearTimeout(timer);heard=true
   display(queue===local?'PLAYING':'LIVE')
   if(retries)timer=setTimeout(()=>{if(id===token)retries=0},20000)
  }
  music.onwaiting=()=>{if(id===token&&heard){clearTimeout(timer);timer=setTimeout(fail,8000)}}
  music.onerror=fail
  music.onended=()=>queue===local?start(pos+1):fail()
  timer=setTimeout(fail,8500)
  if(!resume||queue!==local||!music.getAttribute('src'))music.src=queue[pos].url
  music.play().catch(e=>{
   if(id!==token||e.name==='AbortError')return
   if(e.name==='NotAllowedError'){stop();display('PRESS PLAY')}
   else fail()
  })
 }
 addEventListener('online',()=>{if(on&&queue!==local)start(pos)})
 $('volume').oninput=()=>{
  level.value=$('volume').value;music.volume=level.value/100
  level.title='Volume '+level.value+'% (− / +)'
 }
 $('volume').oninput()
 $('play').onclick=()=>on?stop():start(pos,0,true)
 $('next').onclick=()=>start(pos+1)
 $('prev').onclick=()=>start(pos-1)
 window.tuneRadio=n=>start(n)
 files.onchange=()=>{
  if(!files.files.length)return
  const n=local.length
  for(const f of files.files)local.push({name:f.name,url:URL.createObjectURL(f)})
  queue=local;start(n)
 }
 function panel(){
  menu.innerHTML=`<div class="row"><h2>Stations</h2><button id="closeRadio">✕</button></div>
  <form id="lookup" class="row"><input type="search" id="searchStation" maxlength="80" placeholder="Station name" aria-label="Station name"><button>Search</button></form>
  <div class="row"><button id="turkey">Türkiye</button><button id="world">World</button><button id="local">Add files</button></div>
  <small id="resultInfo" aria-live="polite"></small><div id="results"></div><p>Radio Browser · Stations play on the car radio.</p>`
  $('closeRadio').onclick=()=>menu.close()
  $('local').onclick=()=>{menu.close();files.click()}
  async function search(filter){
   const id=++searchId,info=$('resultInfo'),list=$('results')
   list.replaceChildren();info.textContent='Searching for stations…'
   try{
    const rows=filter?await directory(filter):(await ready,stations)
    if(id!==searchId)return
    rows.forEach((s,i)=>{
     const b=document.createElement('button'),meta=document.createElement('span')
     b.textContent=s.name;meta.textContent=s.meta;b.append(meta)
     b.onclick=()=>{queue=rows;menu.close();start(i)}
     list.append(b)
    })
    info.textContent=rows.length?rows.length+' STATIONS':'No results. Try another search.'
   }catch{info.textContent='Could not connect. Search again.'}
  }
  $('lookup').onsubmit=e=>{e.preventDefault();search({name:$('searchStation').value.trim()})}
  $('turkey').onclick=()=>search({countrycode:'TR'})
  $('world').onclick=()=>search({})
  menu.showModal();search()
 }
 $('live').onclick=$('station').onclick=panel
}
