import * as T from 'three'

// A shared repair mask for a 16 m by 128 m strip, independent of the PBR tile.
export function repairs(){
 const c=document.createElement('canvas')
 c.width=512;c.height=4096
 const g=c.getContext('2d')
 let seed=7834
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)
 g.lineCap='round';g.lineJoin='round'
 function fracture(x,y,angle,n,w){
  g.beginPath();g.moveTo(x,y)
  const base=angle
  for(let i=0;i<n;i++){
   angle+=(rnd()-.5)*.81+(base-angle)*.18
   x+=Math.cos(angle)*4+rnd()*3-1.5;y+=Math.sin(angle)*4+rnd()*3-1.5
   g.lineTo(x,y)
  }
  g.lineWidth=w*2.7;g.strokeStyle='#00000027';g.stroke()
  g.lineWidth=w;g.strokeStyle='#00000083';g.stroke()
  if(w>.8)fracture(x,y,angle+.8,7+rnd()*14,.53)
 }
 for(let i=0;i<10;i++){
  const x=150+rnd()*190,y=160+rnd()*3700,w=23+rnd()*54,h=41+rnd()*139
  g.fillStyle='rgba(0,0,0,'+(.055+.16*rnd())+')'
  g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y+2);g.lineTo(x+w-4,y+h);g.lineTo(x-3,y+h-4)
  g.closePath();g.fill();g.strokeStyle='#00000036';g.lineWidth=1.6;g.stroke()
 }
 for(let i=0;i<63;i++){
  const x=122+rnd()*268,y=150+rnd()*3796,a=rnd()*6.28
  fracture(x,y,a,8+rnd()*39,.55+rnd()**3*1.35)
  fracture(x,y,a+2.65,7+rnd()*19,.73)
 }
 const map=new T.CanvasTexture(c)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 return map
}
