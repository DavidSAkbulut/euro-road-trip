// Drawing kit for the instruments. Everything is in millimetres, centre origin, y down.
const DIN='"DIN Alternate",Bahnschrift,"Arial Narrow",Arial',SMITHS='"Gill Sans","Gill Sans MT",Arial',US='Futura,"Century Gothic","Trebuchet MS",Arial'
export const fonts={DIN,SMITHS,US}
const rad=a=>a*Math.PI/180
export const say=(g,s,x,y,size,color,font=DIN,weight='bold')=>{g.fillStyle=color;g.font=`${weight} ${size}px ${font}`;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y)}
export const disc=(g,x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
export const plate=(g,x,y,w,h,r,color)=>{g.fillStyle=color;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,r);g.fill()}
// Value to needle angle in degrees, 0 = straight up, clockwise positive.
export function sweep(scale){
 const points=scale.map??[[scale.min??0,scale.from??-130],[scale.max,scale.to??130]]
 return v=>{
  v=Math.max(points[0][0],Math.min(points.at(-1)[0],v))
  let i=1;while(i<points.length-1&&v>points[i][0])i++
  const [a,b]=[points[i-1],points[i]]
  return a[1]+(b[1]-a[1])*(v-a[0])/(b[0]-a[0])
 }
}
function bezel(g,r,kind){
 if(!kind)return r
 const m=g.createLinearGradient(0,-r,0,r)
 const tones=kind==='black'?['#3a3b3d','#111','#050505','#1b1b1c','#333']:['#fffdf0','#8b8a84','#45443f','#dcdad0','#8f8d85']
 tones.forEach((c,i)=>m.addColorStop(i/4,c))
 disc(g,0,0,r,m);disc(g,0,0,r*.945,'#050505');return r*.93
}
function ticks(g,s,angle,r){
 const {major,minor=major/2,min=0,max,ink,tick=.1,outer=.95}=s
 for(let v=min;v<=max+1e-6;v+=minor){
  const big=Math.abs(v/major-Math.round(v/major))<1e-4
  g.save();g.rotate(rad(angle(v)));g.fillStyle=s.red&&v>=s.red-1e-6?s.redInk??'#e8331f':ink
  const w=r*(big?s.bold??.03:.014),h=r*(big?tick:tick*.55);g.fillRect(-w/2,-r*outer,w,h);g.restore()
 }
}
function numbers(g,s,angle,r){
 const {major,min=0,max,ink,font,size=.17,at=.7,every=major,first=min,label=v=>v}=s
 for(let v=first;v<=max+1e-6;v+=every){
  const a=rad(angle(v)),color=s.red&&v>=s.red?s.redInk??'#e8331f':ink
  g.save();g.translate(Math.sin(a)*r*at,-Math.cos(a)*r*at);if(s.radial)g.rotate(a)
  say(g,label(v),0,0,r*size,color,font);g.restore()
 }
}
const needle=(of,angle,r,n={})=>({of,angle,length:r*(n.length??.84),tail:r*(n.tail??.06),width:r*(n.width??.05),hub:r*(n.hub??.11),color:n.color??'#f4f1e6',cap:n.cap??'#3b3e41',pivot:n.pivot??[0,0],start:r*(n.start??0)})
// A classic round instrument.
export function round(x,y,r,s){
 const ink=s.ink??'#f3f0e4',spec={...s,ink},angle=sweep(s)
 return {x,y,w:r*2,h:r*2,px:r>34?512:256,live:[needle(s.of,angle,r*(s.bezel===null?1:.93),s.needle),...(s.live??[])],
  draw(g){
   const inner=bezel(g,r,s.bezel===undefined?'chrome':s.bezel),f=g.createRadialGradient(0,-inner*.35,0,0,0,inner)
   const [c0,c1]=Array.isArray(s.face)?s.face:[s.face??'#1d1f21','#0a0b0c'];f.addColorStop(0,c0);f.addColorStop(1,c1);disc(g,0,0,inner,f)
   if(s.band)for(const [a,b,c,w=.05,at=.92] of s.band){g.strokeStyle=c;g.lineWidth=inner*w;g.beginPath();g.arc(0,0,inner*at,rad(angle(a)-90),rad(angle(b)-90));g.stroke()}
   ticks(g,spec,angle,inner);numbers(g,spec,angle,inner)
   if(s.inner){const t={...s.inner,ink:s.inner.ink??ink},a=v=>angle(v*t.factor);ticks(g,{...t,outer:t.outer??.56,tick:.05},a,inner);numbers(g,{at:.44,size:.085,...t},a,inner)}
   for(const [t,tx,ty,size,color] of s.words??[])say(g,t,tx*inner,ty*inner,size*inner,color??ink,s.font)
   if(s.odo!==undefined)plate(g,0,s.odo*inner,inner*.56,inner*.17,.5,'#050505')
   s.extra?.(g,inner)
  },odo:s.odo===undefined?null:{x:0,y:s.odo*r*.93,w:r*.52,h:r*.15}}
}
// Two half scales in one housing (fuel and temperature, oil pressure and so on).
export function duo(x,y,r,left,right,s={}){
 const ink=s.ink??'#f3f0e4',R=s.bezel===null?r:r*.93,side=k=>sweep({min:0,max:1,from:k<0?-142:142,to:k<0?-38:38})
 const part=(p,k)=>({...needle(p.of,v=>{const q=sweep({min:p.min??0,max:p.max,from:0,to:1})(v);return side(k)(q)},R,{length:.8,width:.045,hub:.13,...s.needle}),start:R*.3})
 return {x,y,w:r*2,h:r*2,px:384,live:[part(left,-1),part(right,1)],
  draw(g){
   const inner=bezel(g,r,s.bezel===undefined?'chrome':s.bezel);disc(g,0,0,inner,s.face??'#121315')
   for(const [p,k] of [[left,-1],[right,1]]){
    const a=side(k)
    for(let i=0;i<=4;i++){g.save();g.rotate(rad(a(i/4)));g.fillStyle=p.red!==undefined&&i/4>=p.red||p.low&&i===0?'#e8331f':ink;g.fillRect(-inner*.02,-inner*.94,inner*.04,inner*(i%2?.07:.13));g.restore()}
    p.marks.forEach((t,i)=>{const q=rad(a(i/(p.marks.length-1)));say(g,t,Math.sin(q)*inner*.66,-Math.cos(q)*inner*.66,inner*.17,ink,s.font)})
    say(g,p.name,k*inner*.27,inner*(s.nameY??.36),inner*.12,ink,s.font)
   }
  }}
}
export const small=(x,y,r,of,max,marks,name,s={})=>{
 const min=s.min??0,span=max-min
 return round(x,y,r,{of,min,max,from:-60,to:60,major:span/2,minor:span/4,first:min,every:span/(marks.length-1),label:v=>marks[Math.round((v-min)/span*(marks.length-1))],size:.25,at:.58,tick:.15,bold:.05,words:[[name,0,.45,.2]],needle:{length:.78,width:.07,hub:.14},...s})
}
export const clock=(x,y,r,s={})=>round(x,y,r,{of:'hour',max:12,from:0,to:360,major:1,minor:.2,first:3,every:3,size:.24,at:.68,needle:{length:.5,width:.07,hub:.1,...s.needle},live:[needle('minute',v=>v*6,r*.93,{length:.78,width:.05,hub:.1,...s.needle})],...s})
// A flat panel drawn freely, with any mix of pointers.
export const panel=(x,y,w,h,draw,live=[],more={})=>({x,y,w,h,px:1024,draw,live,...more})
export const pointer=needle
export const slider=(of,a,b,lo,hi,y,h,color='#ff5a2a',w=1.4)=>({of,slide:sweep({min:lo,max:hi,from:a,to:b}),y,h,w,color})
export const ribbon=(of,a,b,lo,hi,y,h,color)=>({of,ribbon:sweep({min:lo,max:hi,from:a,to:b}),a,y,h,color})
