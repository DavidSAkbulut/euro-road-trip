import * as T from 'three'

// Village fronts for the countries without a painted wall in the atlas.
// They are drawn once, when the first village of that country is built.
const looks={
 GB:{wall:'#8d8a80',course:'stone',frame:'#efece2',door:'#1f4a35',roof:0x454a50,rise:5.6},
 BE:{wall:'#a39c8c',course:'stone',frame:'#e9e4d6',door:'#5b2320',roof:0x3e434a,rise:7,shutter:'#7d2f2a'},
 NL:{wall:'#7e4534',course:'brick',frame:'#f4f1e6',door:'#1d4534',roof:0x8d4a33,rise:8,shutter:'#1f5138'},
 HU:{wall:'#dfb45f',course:'plaster',frame:'#f5efdf',door:'#4e3b26',roof:0x96503a,rise:5.4,trim:'#f5efdf'},
 HR:{wall:'#cdbf9f',course:'stone',frame:'#ded4bd',door:'#35573f',roof:0xb0603e,rise:3,shutter:'#3c6a4b'},
 BA:{wall:'#ebe6d8',course:'plaster',frame:'#4b3525',door:'#4b3525',roof:0x7b4534,rise:5.6,timber:'#4b3525'},
 GR:{wall:'#f3f1ea',course:'plaster',frame:'#2f6ba8',door:'#2b62a0',roof:0xb86a46,rise:2.5,shutter:'#2f6ba8'},
 TR:{wall:'#efe7d4',course:'plaster',frame:'#5a3d28',door:'#4d321f',roof:0xa65a3c,rise:3.3,timber:'#5a3d28',shutter:'#6b4a30'}
}
const built=new Map()

function front(look){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
 const g=canvas.getContext('2d')
 let state=71
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 g.fillStyle=look.wall;g.fillRect(0,0,1024,1024)
 if(look.course==='plaster')for(let i=0;i<260;i++){
  g.fillStyle=random()>.5?'#ffffff12':'#4d3b2410';g.beginPath()
  g.ellipse(random()*1024,random()*1024,20+random()*90,8+random()*40,random()*3,0,7);g.fill()
 }else{
  const brick=look.course==='brick',h=brick?12:31
  for(let y=0,row=0;y<1024;y+=h,row++)for(let x=-random()*40-(row%2)*18;x<1024;){
   const w=brick?36:38+random()*66,v=random()
   g.fillStyle=v>.5?`rgba(255,240,215,${(v-.5)*.34})`:`rgba(24,16,10,${v*.52})`
   g.fillRect(x+1,y+1,w-2,h-2);g.fillStyle='#201a1440';g.fillRect(x,y+h-1,w,1.5);g.fillRect(x+w-1,y,1.5,h)
   x+=w
  }
 }
 const damp=g.createLinearGradient(0,880,0,1024)
 damp.addColorStop(0,'#2a261c00');damp.addColorStop(1,'#2a261c70');g.fillStyle=damp;g.fillRect(0,880,1024,144)
 if(look.timber){
  g.fillStyle=look.timber
  for(const y of [0,330,664])g.fillRect(0,y,1024,20)
  for(let x=0;x<=1024;x+=256)g.fillRect(x-9,0,18,680)
 }
 if(look.trim){g.fillStyle=look.trim;for(const y of [0,322,656])g.fillRect(0,y,1024,24);g.fillRect(0,0,34,1024);g.fillRect(990,0,34,1024)}
 for(let floor=0;floor<3;floor++)for(let i=0;i<4;i++){
  const x=i*256+72,y=floor*334+74,w=112,h=196
  if(floor===2&&i===2){
   g.fillStyle=look.frame;g.fillRect(x-16,y-20,w+32,330);g.fillStyle=look.door;g.fillRect(x,y+30,w,300)
   g.fillStyle='#25343c';g.fillRect(x+4,y-8,w-8,30)
   g.strokeStyle='#00000059';g.lineWidth=5;for(const q of [48,186])for(const a of [10,62])g.strokeRect(x+a,y+q,40,118)
   continue
  }
  g.fillStyle='#1b150e42';g.fillRect(x-14,y-8,w+34,h+30);g.fillStyle=look.frame;g.fillRect(x-14,y-14,w+28,h+28)
  const glass=g.createLinearGradient(0,y,w*.4,y+h)
  glass.addColorStop(0,'#78909c');glass.addColorStop(.45,'#33444d');glass.addColorStop(1,'#182228')
  g.fillStyle=glass;g.fillRect(x,y,w,h)
  if(random()>.35){g.fillStyle='#ece5d3a8';g.fillRect(x,y,26,h);g.fillRect(x+w-26,y,26,h)}
  g.fillStyle=look.frame;g.fillRect(x+w/2-4,y,8,h);for(const q of [.34,.67])g.fillRect(x,y+h*q,w,6)
  g.fillStyle='#d6cdb9';g.fillRect(x-22,y+h+12,w+44,14);g.fillStyle='#1b150e60';g.fillRect(x-20,y+h+26,w+40,8)
  if(look.shutter)for(const a of [x-62,x+w+16]){
   g.fillStyle=look.shutter;g.fillRect(a,y-6,46,h+12)
   g.fillStyle='#00000038';for(let q=6;q<h;q+=10)g.fillRect(a+5,y+q,36,3)
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return new T.MeshStandardMaterial({map,roughness:.87})
}
// Returns nothing for countries that use the painted walls.
export function houseStyle(code,roof){
 const look=looks[code]
 if(!look||typeof document==='undefined')return null
 if(!built.has(code)){
  const tiles=roof.clone();tiles.onBeforeCompile=roof.onBeforeCompile;tiles.customProgramCacheKey=roof.customProgramCacheKey
  tiles.color.setHex(look.roof);built.set(code,{wall:front(look),roof:tiles,rise:look.rise})
 }
 return built.get(code)
}
