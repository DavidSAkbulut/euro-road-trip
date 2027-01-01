const scenes=[
 ['alpler','İsviçre Alpleri','Ford Mustang'],
 ['amalfi','Amalfi Kıyıları','Mercedes-Benz 300 SL'],
 ['fiyort','Norveç Fiyortları','Porsche 911']
]
const get=id=>document.getElementById(id)
let current=0
const langSelect=get('lang')
const supported=['tr','de','en']
const languageKey='ert-site-lang'
const labels=Array.from(document.querySelectorAll('[data-copy]'),element=>{
 const property=element.hasAttribute('aria-label')?'ariaLabel':element.tagName==='IMG'?'alt':element.tagName==='META'?'content':'textContent'
 return {element,property,original:element[property]}
})
function language(code){
 document.documentElement.lang=code
 langSelect.value=code
 get('langCode').textContent=code.toUpperCase()
 for(const {element,property,original} of labels){
  element[property]=translations[code]?.[element.dataset.copy]??original
 }
 slide(0)
}
function preferredLanguage(){
 const requested=new URLSearchParams(location.search).get('lang')
 if(supported.includes(requested))return requested
 try{
  const saved=localStorage.getItem(languageKey)
  if(supported.includes(saved))return saved
 }catch{}
 return (navigator.languages||[navigator.language]).map(s=>s.split('-')[0]).find(s=>supported.includes(s))||'en'
}
langSelect.onchange=()=>{
 const code=langSelect.value
 language(code)
 try{localStorage.setItem(languageKey,code)}catch{}
 const url=new URL(location.href)
 url.searchParams.set('lang',code)
 history.replaceState(null,'',url)
}
function slide(step){
 current=(current+step+scenes.length)%scenes.length
 const [image,locationName,car]=scenes[current]
 get('scene').src=image+'.webp'
 get('land').textContent=translations[langSelect.value]?.places[current]??locationName
 get('vehicle').textContent=car
 get('number').textContent=String(current+1).padStart(2,'0')
 document.querySelector('.meter i').style.transform='translateX('+current*100+'%)'
}
language(preferredLanguage())
get('prev').onclick=()=>slide(-1)
get('next').onclick=()=>slide(1)
function menu(open){
 get('links').classList.toggle('open',open)
 get('menu').setAttribute('aria-expanded',String(open))
}
get('menu').onclick=()=>menu(!get('links').classList.contains('open'))
document.addEventListener('click',e=>{if(!get('menu').contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const params=new URLSearchParams(location.search)
for(const a of document.querySelectorAll('[data-game]')){
 const url=new URL(a.href)
 for(const key of ['quality','scale'])if(params.has(key))url.searchParams.set(key,params.get(key))
 a.href=url
}
