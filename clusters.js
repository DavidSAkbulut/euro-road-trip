import {round,duo,small,clock,panel,pointer,slider,ribbon,sweep,say,plate,disc,fonts} from './gauges.js'

// One instrument panel per car, in millimetres from `o` (car space, metres).
// `ray`: start depth; the gauges are laid on the model's own dashboard there.
// `z`/`tilt`: a fixed plane. Neither: the seat position from consoles.js.
const {DIN,SMITHS,US}=fonts
const red='#ff4a22',white='#f4f1e6',cream='#e9dcc0'
const kmh=(max,s={})=>({of:'speed',max,major:20,minor:10,first:20,every:20,words:[['km/h',0,-.3,.12]],odo:.36,...s})
const mph=(max,s={})=>({of:'mph',max,major:10,minor:5,first:0,every:20,font:US,words:[['MPH',0,-.3,.12]],odo:.36,...s})
const revs=(max,redline,s={})=>({of:'rpm',max,major:10,minor:5,every:10,red:redline,words:[['RPM × 100',0,.38,.1]],...s})
const TEMP=['40','80','120'],BAR=['0','3','6'],FUEL=['E','½','F'],VDO={font:DIN,bezel:'chrome'}
const fuel=(x,y,r,s)=>small(x,y,r,'fuel',1,FUEL,'FUEL',s),temp=(x,y,r,s)=>small(x,y,r,'temp',120,TEMP,'°C',{min:40,...s})
const oil=(x,y,r,s)=>small(x,y,r,'oil',6,BAR,'OIL',s),hot=(x,y,r,s)=>small(x,y,r,'heat',240,['100','','240'],'TEMP',{min:100,...s})
const psi=(x,y,r,s)=>small(x,y,r,'psi',80,['0','','80'],'OIL',s),amp=(x,y,r,s)=>small(x,y,r,'amp',30,['−','0','+'],'AMP',{min:-30,...s})
const tank={of:'fuel',max:1,marks:['0','½','1'],name:'FUEL',low:true},water={of:'temp',min:40,max:120,marks:['40','80','120'],name:'°C',red:1}

function windowed(g,x,y,w,h,name,marks,ink='#f2efe4',face='#0b0c0d'){
 plate(g,x,y,w,h,1.5,face)
 marks.forEach((m,i)=>{const px=x-w*.38+w*.76*i/(marks.length-1);g.fillStyle=ink;g.fillRect(px-.3,y-h*.12,.6,h*.22);say(g,m,px,y-h*.3,h*.3,ink,US)})
 say(g,name,x,y+h*.34,h*.24,ink,US)
}
const arc=(g,x,y,r,a,b,color,w)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(x,y,r,(a-90)*Math.PI/180,(b-90)*Math.PI/180);g.stroke()}

const corvette=Array.from({length:17},(_,i)=>{const a=(i*10.75-86)*Math.PI/180;return [i*10,Math.atan2(Math.sin(a)*1.17,Math.cos(a))*180/Math.PI]})
const citroen=[[10,-63],[30,-41.5],[50,-22],[70,0],[90,22],[110,41.5],[130,63]]
const cruiser=[[0,-92],[20,-70],[40,-50],[60,-27],[80,0],[100,27],[120,50],[140,70],[160,92]]
const zhiguli=[0,20,40,60,80,100,120,140,160].map(v=>[v,Math.atan2((v-80)*.9125,38)*180/Math.PI])

export const clusters={
 // Porsche 911 Turbo: five overlapping VDO dials, rev counter in the middle.
 3:{o:[-.345,.943],z:-.517,tilt:0,scale:1.28,glow:0xd8f0d0,lamps:[0,-22.5,.8],gauges:[
  duo(-133.7,1,26.5,tank,{of:'oilLevel',max:1,marks:['','',''],name:'OIL'},{bezel:'black'}),
  duo(-72,0,34,{of:'heat',min:100,max:300,marks:['','',''],name:'TEMP',red:1},{of:'oil',max:10,marks:['0','5','10'],name:'bar'},{bezel:'black'}),
  round(0,-5,41,revs(70,68,{font:DIN,bezel:'black',from:-125,to:110,first:0,words:[['1/min',0,-.34,.1],['× 100',0,-.2,.1]],needle:{color:white,hub:.16}})),
  round(73,0,34,kmh(300,{font:DIN,bezel:'black',from:-125,to:125,major:50,minor:10,first:50,every:50,size:.19,needle:{color:white,hub:.16}})),
  clock(133.7,1,26.5,{font:DIN,bezel:'black'})]},
 // Ferrari 458: yellow rev counter between two colour screens.
 4:{o:[-.336,.828],ray:-.56,lamps:[0,-66,1],gauges:[
  round(0,0,57,{of:'rpm',max:100,from:-142,to:92,major:10,minor:5,every:10,label:v=>v/10,red:90,redInk:'#c11409',ink:'#17130a',face:['#ffdf3c','#eebf10'],bezel:null,size:.2,at:.72,font:'"Arial Narrow",Arial',words:[['giri × 1000',-.06,-.34,.085]],needle:{color:'#d8200f',length:.9,width:.05,hub:.14,cap:'#8a8a8a'}}),
  {x:31,y:31,w:30,h:30,px:128,screen:'gear',live:[]},
  {x:-137,y:33,w:98,h:70,px:512,screen:'status',live:[]},{x:132,y:33,w:98,h:70,px:512,screen:'speed',live:[]}]},
 // A late-forties saloon: cream speedometer, two combined gauges, no rev counter.
 5:{o:[-.356,1.1],z:-.258,tilt:0,glow:0xffe0a0,lamps:[0,24,1],gauges:[
  duo(-108,0,36,tank,{of:'amp',min:-30,max:30,marks:['−','0','+'],name:'AMP'},{face:'#e6d6b2',ink:'#3b2413',font:US,needle:{color:'#8f1d10'}}),
  round(0,0,49,kmh(160,{face:['#f0e3c4','#d2bd90'],ink:'#3b2413',font:US,from:-120,to:120,first:0,needle:{color:'#8f1d10',cap:'#7b5d31',hub:.13}})),
  duo(108,0,36,water,{of:'oil',max:6,marks:['0','3','6'],name:'OIL'},{face:'#e6d6b2',ink:'#3b2413',font:US,needle:{color:'#8f1d10'}})]},
 // Corvette C1: 160 mph arch over the round rev counter.
 6:{o:[-.46,.905],ray:-.12,lamps:[0,-91,1],gauges:[
  {x:0,y:-62,w:290,h:122,px:1024,z:-.2025,tilt:.21,live:[pointer('mph',sweep({map:corvette}),112,{length:.93,width:.022,hub:.01,tail:0,color:red,pivot:[0,62]})],draw(g){
   g.translate(0,62);g.scale(1.17,1);g.beginPath();g.rect(-125,-130,250,122);g.clip();disc(g,0,0,119,'#d9dbd8');disc(g,0,0,116,'#0c0d0e');disc(g,0,0,70,'#a9adab');disc(g,0,0,68,'#26292a')
   const a=sweep({max:160,from:-86,to:86})
   for(let v=0;v<=160;v+=5){g.save();g.rotate(a(v)*Math.PI/180);g.fillStyle=white;g.fillRect(-.9,-92,1.8,v%10?5:9);g.restore()}
   for(let v=0;v<=160;v+=10){const q=a(v)*Math.PI/180;g.save();g.translate(Math.sin(q)*104,-Math.cos(q)*104);g.rotate(q);say(g,v,0,0,10,white,US);g.restore()}
   say(g,'MILES PER HOUR',0,-76,5,'#d8d5c8',US)}},
  round(0,0,31,revs(70,53,{font:US,bezel:'chrome',from:-115,to:115,first:0,size:.19,words:[['TACH',0,.62,.16]],needle:{color:white}})),
  fuel(-215,35,21,{font:US}),hot(-130,35,21,{font:US}),amp(126,35,21,{font:US}),psi(210,35,21,{font:US})]},
 // Spitfire: Smiths dials in the walnut board.
 7:{o:[-.25,.764],ray:-.25,lamps:[0,40,.7],gauges:[
  round(-70,0,48,mph(140,{font:SMITHS,from:-137,to:137,first:10,radial:false,words:[['MPH',0,.62,.12],['km/h',0,-.28,.08]],inner:{factor:.6214,major:20,minor:20,max:220,every:40,first:20,font:SMITHS},needle:{color:white,width:.03,hub:.14}})),
  round(68,0,48,revs(70,65,{font:SMITHS,from:-140,to:133,first:10,size:.18,words:[['RPM',0,.42,.14],['× 100',0,.56,.09]],band:[[55,60,'#f0c020'],[60,70,'#d8290f']],needle:{color:white,width:.03,hub:.14}})),
  small(-186,-18,23,'temp',120,['C','','H'],'TEMP',{min:40,font:SMITHS}),small(195,49,23,'fuel',1,FUEL,'FUEL',{font:SMITHS})]},
 // 2CV: one wide speedometer, fuel and voltmeter windows. No rev counter.
 8:{o:[-.26,.992],ray:-.4,lamps:[0,-44,1],gauges:[panel(0,0,206,74,g=>{
   const shape=(k,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(-100+k,33-k*.6);g.lineTo(-81+k*.7,-18);g.quadraticCurveTo(-68+k*.5,-30+k*.5,-50,-33+k*.7);g.quadraticCurveTo(0,-38+k*.9,50,-33+k*.7);g.quadraticCurveTo(70-k*.5,-30+k*.5,83-k*.7,-18);g.lineTo(100-k,33-k*.6);g.closePath();g.fill()}
   shape(0,'#ecebe6');shape(5,'#8b7264');g.fillStyle='#ecebe6';g.fillRect(-92,2,184,4)
   g.fillStyle='#e8d9b9';g.beginPath();g.moveTo(-61,2);g.quadraticCurveTo(-52,-9,-32,-12);g.quadraticCurveTo(0,-15,32,-12);g.quadraticCurveTo(52,-9,61,2);g.fill()
   for(const [v,a] of citroen){const t=Math.tan(a*Math.PI/180),x=t*(27+(v===10||v===130?8:16));say(g,v,[-69,-39,-18,0,18,39,69][(v-10)/20],[-8,-17,-19,-20,-19,-17,-8][(v-10)/20],8,'#fbfaf5',US);disc(g,x*.72,-9+Math.abs(a)*.09,.9,'#6b3a1c')}
   say(g,'km/h',0,-3,4,'#6b3a1c',US)
   for(const x of [-55,45])plate(g,x,16,38,8,1,'#0c0c0c');g.fillStyle='#c81d10';g.fillRect(28,14,9,4);g.fillRect(55,14,7,4)
   ;['0','½','1'].forEach((s,i)=>say(g,s,-69+i*14,8.8,4,'#fbfaf5'));say(g,'−',28,9,5,'#fbfaf5');say(g,'+',62,9,5,'#fbfaf5');say(g,'⛽',-55,24,5,'#fbfaf5');say(g,'V',45,24,4.5,'#fbfaf5')
  },[pointer('speed',sweep({map:citroen}),40,{length:1,start:.62,width:.07,tail:0,hub:0,color:'#e5601a',pivot:[0,24]}),slider('fuel',-69,-41,0,1,16,7,'#ff5a2a'),slider('volt',28,62,10,16,16,7,'#f4f1e6')])]},
 // Mustang 1969: two big dials between two small ones, set in the wood of the driver's cove.
 9:{o:[-.335,.786],z:-.4815,tilt:0,lamps:[0,-45,.6],gauges:[
  small(-199,0,40,'fuel',1,FUEL,'FUEL',{font:US}),
  round(-77,0,51,mph(140,{from:-130,to:130,needle:{color:red,hub:.16}})),
  round(77,0,51,revs(80,60,{font:US,from:-130,to:130,first:0,needle:{color:red,hub:.16}})),
  hot(199,0,40,{font:US})]},
 // Camaro 1968: two deep round pods.
 10:{o:[-.451,.846],ray:-.34,lamps:[0,-46,1],gauges:[
  round(-59,0,55,mph(120,{bezel:'black',from:-120,to:120,needle:{color:red,hub:.15}})),
  round(59,0,55,revs(70,55,{font:US,bezel:'black',from:-120,to:120,first:0,band:[[50,55,'#e0a020'],[55,70,'#d8290f']],needle:{color:red,hub:.15}}))]},
 // 300 SL: two large VDO dials and four small ones, in the model's own bezels.
 11:{o:[-.325,.863],ray:-.24,glow:0xe2f2d8,lamps:[0,-46,.7],gauges:[
  round(-70,0,57,kmh(260,{font:DIN,bezel:null,from:-135,to:135,size:.13,needle:{color:white,hub:.13}})),
  round(71,0,57,revs(70,60,{font:DIN,bezel:null,from:-135,to:135,first:0,words:[['U/min',0,-.32,.1],['× 100',0,-.2,.08]],needle:{color:white,hub:.13}})),
  small(-144,78,27,'fuel',1,FUEL,'FUEL',{bezel:null}),small(-85,107,26,'temp',120,TEMP,'WATER',{min:40,bezel:null}),
  small(89,107,26,'oil',6,BAR,'OIL',{bezel:null}),small(148,77,27,'heat',300,['100','','300'],'OIL °F',{min:100,bezel:null})]},
 // Beetle 1957: a single speedometer, not even a fuel gauge.
 12:{lift:[-.012,0],lamps:[0,26,1],gauges:[round(0,0,56,kmh(120,{font:DIN,from:-132,to:132,first:0,face:['#3a3b38','#1d1e1c'],ink:cream,words:[['km/h',0,-.34,.11],['VDO',0,.62,.07]],size:.19,needle:{color:cream,cap:cream,hub:.1}}))]},
 // BMW 507: speedometer and rev counter with a combined gauge between them.
 13:{lift:[-.024,0],lamps:[0,-38,.7],gauges:[round(-66,0,46,kmh(220,{font:DIN,size:.145,needle:{color:white}})),round(66,0,46,revs(60,55,{font:DIN,first:0,words:[['U/min × 100',0,-.3,.1]],needle:{color:white}})),duo(0,17,21,tank,water,{})]},
 // BMW 2002 tii: three equal dials.
 14:{lamps:[0,-45,1],gauges:[duo(-88,0,42,water,tank,{bezel:'black',needle:{color:red}}),round(0,0,42,kmh(220,{font:DIN,bezel:'black',size:.145,needle:{color:red,hub:.17}})),round(88,0,42,revs(80,64,{font:DIN,bezel:'black',first:0,words:[['1/min × 100',0,-.3,.1]],needle:{color:red,hub:.17}}))]},
 // Land Cruiser: D-shaped speedometer and four small gauges in the white plate.
 15:{o:[-.42,1.186],ray:-.3,lamps:[0,24,.9],gauges:[panel(1,-12,124,58,g=>{
   const d=(k,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(-60+k,20);g.lineTo(-54+k,-10);g.quadraticCurveTo(-48+k,-27+k,-28,-28+k);g.lineTo(28,-28+k);g.quadraticCurveTo(48-k,-27+k,54-k,-10);g.lineTo(60-k,20);g.quadraticCurveTo(60-k,27-k,52-k,27-k);g.lineTo(-52+k,27-k);g.quadraticCurveTo(-60+k,27-k,-60+k,20);g.fill()}
   d(0,'#0b0c0c');g.strokeStyle='#e9e6da';g.lineWidth=1.6;g.beginPath();g.moveTo(-32,24);g.lineTo(-31,4);g.quadraticCurveTo(-28,-11,-12,-12);g.lineTo(12,-12);g.quadraticCurveTo(28,-11,31,4);g.lineTo(32,24);g.closePath();g.stroke()
   const at=[[-44,15],[-43,-2],[-34,-15],[-17,-20],[0,-21],[17,-20],[34,-15],[43,-2],[44,15]]
   at.forEach(([x,y],i)=>say(g,i*20,x,y,8.4,white));say(g,'km/h',0,-5,4.6,white);plate(g,2,16,24,6,.6,'#26282a')
  },[pointer('speed',sweep({map:cruiser}),33,{width:.05,hub:.07,tail:.1,color:'#ff6a2b',pivot:[-1,9]})],{odo:{x:2,y:16,w:22,h:5.4}}),
  panel(-61,38.5,77,22,g=>{plate(g,0,0,77,22,2,'#0b0c0c');for(const [x,n,a,b] of [[-19,'OIL','L','H'],[19,'FUEL','E','F']]){arc(g,x,9,13,-50,50,white,.8);say(g,a,x-14,-4,4.4,white);say(g,b,x+14,-4,4.4,white);say(g,n,x,7.5,4.6,white)}},
   [pointer('oil',sweep({max:6,from:-48,to:48}),14,{width:.08,start:.25,tail:0,hub:0,color:'#ff6a2b',pivot:[-19,9]}),pointer('fuel',sweep({max:1,from:-48,to:48}),14,{width:.08,start:.25,tail:0,hub:0,color:'#ff6a2b',pivot:[19,9]})]),
  panel(62.5,38.5,77,22,g=>{plate(g,0,0,77,22,2,'#0b0c0c');for(const [x,n,a,b] of [[-19,'TEMP','C','H'],[19,'AMP','−','+']]){arc(g,x,9,13,-50,50,white,.8);say(g,a,x-14,-4,4.4,white);say(g,b,x+14,-4,4.4,white);say(g,n,x,7.5,4.6,white)}},
   [pointer('temp',sweep({min:40,max:120,from:-48,to:48}),14,{width:.08,start:.25,tail:0,hub:0,color:'#ff6a2b',pivot:[-19,9]}),pointer('amp',sweep({min:-30,max:30,from:-48,to:48}),14,{width:.08,start:.25,tail:0,hub:0,color:'#ff6a2b',pivot:[19,9]})])]},
 // RX-7: the rev counter rules the middle.
 16:{o:[-.37,.768],z:-.3,tilt:.2,glow:0xffb070,lamps:[0,-50,1],gauges:[
  temp(-134,-12,21,{bezel:'black',needle:{color:red,length:.78,width:.07}}),oil(-84,-18,25,{bezel:'black',needle:{color:red,length:.78,width:.07}}),
  round(0,0,54,{of:'rpm',max:90,from:-135,to:100,major:10,minor:5,every:10,first:0,label:v=>v/10,red:80,font:DIN,bezel:'black',size:.21,words:[['× 1000 r/min',0,.4,.09]],needle:{color:red,hub:.2}}),
  round(97,0,42,kmh(260,{font:DIN,bezel:'black',from:-135,to:115,major:20,minor:10,every:40,first:20,needle:{color:red,hub:.2}})),fuel(160,-12,21,{bezel:'black',needle:{color:red,length:.78,width:.07}})]},
 // Mini: the famous central dial with water and oil gauges. No rev counter.
 17:{o:[0,.792],ray:-.6,lamps:[0,-35,0],gauges:[
  round(0,0,55,kmh(220,{font:SMITHS,from:-141,to:141,size:.14,at:.79,outer:.97,tick:.07,words:[['km/h',0,-.2,.075],['E',-.17,.73,.1],['F',.17,.73,.1],['FUEL',0,.56,.075]],odo:-.33,inner:{factor:1.609,major:10,minor:10,max:120,every:20,first:20,font:SMITHS},needle:{color:white,cap:white,hub:.17,width:.07,length:.8},live:[pointer('fuel',sweep({max:1,from:-32,to:32}),12,{width:.09,tail:.1,hub:.14,pivot:[0,47]})]})),
  small(-125,0,27,'temp',120,['C','N','H'],'WATER',{min:40,font:SMITHS}),small(123,0,27,'psi',100,['0','50','100'],'OIL',{font:SMITHS,size:.2})]},
 // Camaro 1975.
 18:{lamps:[0,-43,.9],gauges:[fuel(-127,8,20,{font:US,bezel:'black',needle:{color:red,length:.78,width:.07}}),round(-56,0,49,mph(130,{bezel:'black',needle:{color:red,hub:.18}})),round(56,0,49,revs(70,50,{font:US,bezel:'black',first:0,needle:{color:red,hub:.18}})),hot(127,8,20,{font:US,bezel:'black',needle:{color:red,length:.78,width:.07}})]},
 // Cobra 427: Smiths dials spread over the whole board.
 19:{o:[-.262,.758],ray:-.01,lamps:[70,-4,.8],gauges:[
  round(-169,23,49,mph(180,{font:SMITHS,from:-130,to:118,size:.15,needle:{color:white,hub:.13}})),
  round(0,0,49,revs(80,70,{font:SMITHS,from:-128,to:122,first:0,needle:{color:white,hub:.13}})),
  small(128,-40,24.5,'heat',240,['100','','240'],'WATER',{min:100,font:SMITHS}),small(190,-40,24.5,'psi',100,['0','','100'],'OIL',{font:SMITHS}),small(251,-40,24.5,'heat',260,['100','','260'],'OIL °F',{min:100,font:SMITHS}),
  small(157,13,24.5,'amp',60,['−','0','+'],'AMPS',{min:-60,font:SMITHS}),small(219,13,24.5,'fuel',1,FUEL,'FUEL',{font:SMITHS})]},
 // Eldorado 1959: long horizontal speedometer, fuel and temperature underneath.
 20:{o:[-.4,.8515],ray:-.98,glow:0xd8f4ff,lamps:[0,14,2.2],gauges:[panel(0,0,350,54,g=>{
   plate(g,0,0,350,54,20,'#c9ccce');plate(g,0,0,346,50,18,'#15181b')
   for(let v=0;v<=120;v+=5){const x=-150+v*2.5;g.fillStyle=white;g.fillRect(x-.6,-2,1.2,v%10?5:9);if(v%10===0)say(g,v,x,-11,11,white,US)}
   plate(g,0,0,1,1,0,'#15181b')
  },[slider('mph',-150,150,0,120,3,30,red,2.4)]),
  panel(0,48.5,345,18,g=>{plate(g,0,0,345,18,5,'#15181b');windowed(g,-105,0,110,17,'FUEL',FUEL);windowed(g,105,0,110,17,'TEMP',['C','','H']);say(g,'Cadillac',0,0,8,'#d6cba8','"Brush Script MT",cursive')},[slider('fuel',-146.8,-63.2,0,1,0,12,red,1.8),slider('temp',63.2,146.8,40,120,0,12,red,1.8)])]},
 // VAZ-2101: the strip with the fan of lines.
 21:{o:[-.4,.84],ray:-.73,lamps:[46,-2,.01],gauges:[panel(18.5,0,277,56,g=>{
   g.translate(-18.5,0);plate(g,18.5,0,277,56,1,'#0d0e0e');g.fillStyle='#c9c9c4';g.fillRect(-120,26.4,277,1)
   for(let v=0;v<=160;v+=10){const x=(v-80)*.9125,k=.52;g.strokeStyle=v===60?'#d93a1f':white;g.lineWidth=v%20?.7:1.1;g.beginPath();g.moveTo(x,-5);g.lineTo(x*(v%20?.84:k+.16),v%20?1:7);g.stroke();if(v%20===0)say(g,v,x,-13,9.4,white,'"Arial Narrow",Arial')}
   say(g,'km/h',120,-14,4.4,white);plate(g,0,20,35,8,.5,'#050505')
   for(const [x,n,a,b,c] of [[-105,'','0','½','4/4'],[97,'ВОДА','','','']]){for(const q of [-32,-16,0,16,32]){g.save();g.translate(x,24);g.rotate(q*Math.PI/180);g.fillStyle=x>0&&q===32?'#d93a1f':white;g.fillRect(-.5,-26,1,x>0&&q===32?6:4);g.restore()}say(g,n,x,-8,6,white);say(g,a,x-14,-6,5.4,white);say(g,b,x,-7,5.4,white);say(g,c,x+15,-6,5.4,white)}
  },[pointer('speed',sweep({map:zhiguli}),40,{width:.045,tail:0,hub:0,start:.18,pivot:[-18.5,32]}),pointer('fuel',sweep({max:1,from:-32,to:32}),22,{width:.08,tail:0,hub:0,pivot:[-123.5,24]}),pointer('temp',sweep({min:40,max:120,from:-32,to:32}),22,{width:.08,tail:0,hub:0,pivot:[78.5,24]})],{odo:{x:-18.5,y:20,w:33,h:7}})]},
 // Zaporozhets: speedometer between two little blocks.
 22:{o:[-.2775,.876],ray:-.72,lamps:[0,-14,.9],gauges:[panel(0,12,190,82,g=>{
   g.translate(0,-12)
   g.fillStyle='#101214';g.beginPath();g.moveTo(-94,-15);g.quadraticCurveTo(-50,-27,0,-27);g.quadraticCurveTo(50,-27,94,-15);g.lineTo(80,52);g.lineTo(-80,52);g.closePath();g.fill();g.save();g.clip()
   disc(g,0,18,46,'#c9ccce');disc(g,0,18,44.5,'#0a0b0b')
   const a=sweep({max:120,from:-98,to:98});for(let v=0;v<=120;v+=10){g.save();g.translate(0,18);g.rotate(a(v)*Math.PI/180);g.fillStyle=white;g.fillRect(-.6,-43,1.2,v%20?4:6.5);g.restore();if(v%20===0){const q=a(v)*Math.PI/180;say(g,v,Math.sin(q)*31,18-Math.cos(q)*31,8,white)}}
   say(g,'km/h',0,4,4,white);g.restore();windowed(g,-66,5,36,22,'БЕНЗИН',['0','½','П']);windowed(g,66,5,36,22,'МАСЛО °C',['40','80','120'])
  },[pointer('speed',sweep({max:120,from:-98,to:98}),42,{width:.05,hub:.1,color:red,pivot:[0,6]}),slider('fuel',-79.7,-52.3,0,1,-7,11,red,1),slider('temp',52.3,79.7,40,120,-7,11,red,1)],{z:-.7215,tilt:.35})]},
 // 250 GTO: a racing car. Big Veglia rev counter, five small gauges, no speedometer.
 23:{lift:[-.03,0],lamps:[0,24,.9],gauges:[temp(-100,-25,22,{bezel:'black'}),small(-100,24,22,'heat',300,['100','','300'],'OLIO °F',{min:100,bezel:'black'}),
  round(0,0,54,revs(100,76,{font:DIN,bezel:'black',from:-130,to:110,first:0,size:.17,words:[['GIRI × 100',0,-.3,.1],['Veglia',0,.6,.1]],needle:{color:white,hub:.13}})),
  oil(100,-25,22,{bezel:'black'}),fuel(100,24,22,{bezel:'black'}),amp(150,0,22,{bezel:'black'})]},
 // Ford LTD: wide strip in a wood-look panel.
 24:{lamps:[0,31,1.6],gauges:[panel(0,0,320,86,g=>{
   plate(g,0,0,320,86,5,'#b9bbb9');plate(g,0,0,316,82,4,'#4b2f1d');for(let i=0;i<60;i++){g.fillStyle=i%2?'#5a3a2466':'#35201366';g.fillRect(-158,-40+i*1.35,316,.5)}
   plate(g,-38,-8,222,46,3,'#0c0e10');plate(g,116,-8,70,46,3,'#0c0e10')
   for(let v=0;v<=100;v+=5){const x=-138+v*2;g.fillStyle=white;g.fillRect(x-.6,-5,1.2,v%10?6:10);if(v%10===0)say(g,v,x,-16,11,white,US)}
   say(g,'MPH',-38,13,5,white,US);windowed(g,116,-19,62,20,'FUEL',FUEL);windowed(g,116,3,62,20,'TEMP',['C','','H'])
  },[slider('mph',-138,62,0,100,-1,24,red,2.2),slider('fuel',92.4,139.6,0,1,-19,11,red,1.4),slider('temp',92.4,139.6,40,120,3,11,red,1.4)])]},
 // Mustang 1965: strip speedometer, fuel and temperature pods, Rally-Pac on the column.
 25:{o:[-.4,.78],ray:-.55,lamps:[0,-26,1.6],gauges:[panel(0,0,146,38,g=>{
   plate(g,0,0,146,38,2,'#101214');for(let v=0;v<=120;v+=5){const x=-63+v*1.05;g.fillStyle=white;g.fillRect(x-.4,3,.8,v%10?4:8);if(v%20===0)say(g,v,x,-6,9,white,US)}say(g,'MPH',0,15,4,white,US)
  },[slider('mph',-63,63,0,120,4,22,red,1.8)]),fuel(-105,8,26,{font:US}),hot(104,8,26,{font:US}),
  round(-50,62,24,revs(60,50,{font:US,bezel:null,first:0,every:20,size:.24,at:.62,words:[['RPM',0,.5,.16]],needle:{color:red}})),clock(47,62,24,{font:US,bezel:null,needle:{color:white}})]},
 // Fiat 500: one small speedometer with the gear marks I II III.
 26:{o:[-.224,.849],ray:-.6,lamps:[0,-11,0],gauges:[round(0,0,29.5,kmh(120,{font:DIN,bezel:null,from:-88,to:88,first:0,size:.2,at:.74,words:[],odo:-.26,face:['#1a1b1c','#090909'],extra(g,r){disc(g,0,0,r*.5,'#d9d6cb');const a=sweep({max:120,from:-88,to:88});[[23,'I'],[40,'II'],[65,'III']].forEach(([v,s])=>{const q=a(v)*Math.PI/180;disc(g,Math.sin(q)*r*.54,-Math.cos(q)*r*.54,r*.065,'#c8321e');say(g,s,Math.sin(q)*r*.54,-Math.cos(q)*r*.54,r*.085,'#fff')})},needle:{color:'#d33a2b',cap:'#d33a2b',hub:.2,width:.09}}))]},
 // Fiat 1300: ribbon speedometer.
 27:{lamps:[0,27,1.4],gauges:[panel(0,0,270,72,g=>{
   plate(g,0,0,270,72,9,'#c5c8ca');plate(g,0,0,265,67,7,'#17191b');plate(g,0,2,190,7,1,'#e9e6da')
   for(let v=0;v<=160;v+=10){const x=-90+v*1.125;g.fillStyle=white;g.fillRect(x-.5,-6,1,v%20?4:7);if(v%20===0)say(g,v,x,-15,10,white)}
   say(g,'km/h',0,13,5,white);say(g,'FUEL',-118,-22,4.6,white);say(g,'°C',118,-22,4.6,white);for(const x of [-118,118]){plate(g,x,4,7,40,1,'#e9e6da')}
  },[ribbon('speed',-90,90,0,160,2,7,'#d8331d')],{bars:[{of:'fuel',x:-118,y:24,w:7,h:40,min:0,max:1,color:'#d8331d'},{of:'temp',x:118,y:24,w:7,h:40,min:40,max:120,color:'#d8331d'}]})]},
 // Fiat 850 Spider: five Jaeger dials in the wooden board.
 28:{o:[-.273,.705],ray:-.36,lamps:[0,-58,.6],gauges:[
  small(-247,-30,26,'temp',120,TEMP,'ACQUA',{min:40,face:['#5d6062','#44474a']}),small(-180,-30,26,'fuel',1,['0','½','4/4'],'BENZINA',{face:['#5d6062','#44474a'],size:.2}),
  round(-93,0,48,kmh(200,{font:DIN,from:-120,to:120,first:0,face:['#616466','#45484a'],size:.14,needle:{color:white,hub:.12}})),
  small(0,-32,26,'oil',8,['0','4','8'],'OLIO',{face:['#5d6062','#44474a']}),
  round(93,-1,48,revs(80,65,{font:DIN,from:-115,to:115,first:0,face:['#616466','#45484a'],size:.15,needle:{color:white,hub:.12}}))]},
 // MGB GT: Smiths speedometer and rev counter between two small gauges.
 29:{lamps:[0,-38,.7],gauges:[fuel(-126,6,24,{font:SMITHS}),round(-52,0,46,kmh(200,{font:SMITHS,from:-135,to:135,size:.14,needle:{color:white}})),round(52,0,46,revs(70,55,{font:SMITHS,from:-130,to:130,first:0,band:[[55,60,'#f0c020'],[60,70,'#d8290f']],needle:{color:white}})),duo(126,6,24,{...water,name:'WATER'},{of:'oil',max:6,marks:['0','','6'],name:'OIL'},{font:SMITHS})]},
 // Chevrolet C10: round speedometer between four small gauges.
 30:{lamps:[0,24,1],gauges:[fuel(-105,-23,21,{font:US,bezel:'black'}),psi(-105,23,21,{font:US,bezel:'black'}),round(0,0,50,mph(100,{from:-125,to:125,bezel:'chrome',size:.19,needle:{color:red,hub:.13}})),hot(105,-23,21,{font:US,bezel:'black'}),amp(105,23,21,{font:US,bezel:'black'})]},
 // Cadillac 1953: half-moon speedometer over four windows.
 31:{lift:[0,.035],lamps:[0,-4,1.3],gauges:[panel(0,0,220,120,g=>{
   g.save();g.beginPath();g.rect(-110,-60,220,76);g.clip();disc(g,0,46,105,'#d8dadb');disc(g,0,46,102,'#14171a');g.restore();g.fillStyle='#d8dadb';g.fillRect(-100.5,14,201,2)
   const a=sweep({max:120,from:-62,to:62});for(let v=0;v<=120;v+=5){g.save();g.translate(0,46);g.rotate(a(v)*Math.PI/180);g.fillStyle=cream;g.fillRect(-.7,-99,1.4,v%10?5:9);g.restore();if(v%20===0){const q=a(v)*Math.PI/180;say(g,v,Math.sin(q)*82,46-Math.cos(q)*82,10,cream,US)}}
   plate(g,0,31,200,26,4,'#d8dadb');plate(g,0,31,197,23,3,'#14171a');[['TEMP',['C','','H']],['FUEL',FUEL],['OIL',['L','','H']],['AMP',['−','','+']]].forEach(([n,m],i)=>windowed(g,-73.5+i*49,31,46,20,n,m,cream))
  },[pointer('mph',sweep({max:120,from:-62,to:62}),92,{start:.36,width:.02,tail:0,hub:0,color:red,pivot:[0,46]}),slider('temp',-91,-56,40,120,31,10,red,1.2),slider('fuel',-42,-7,0,1,31,10,red,1.2),slider('oil',7,42,0,6,31,10,red,1.2),slider('amp',56,91,-30,30,31,10,red,1.2)])]},
 // Chrysler 1960: the AstraDome with its blue-green electroluminescent light.
 32:{lift:[.014,.01],glow:0xb8fff0,lamps:[0,8,1.1],gauges:[panel(0,0,176,128,g=>{
   const f=g.createRadialGradient(0,-16,8,0,10,92);f.addColorStop(0,'#1f6f72');f.addColorStop(.62,'#0e3b42');f.addColorStop(1,'#06161b')
   g.fillStyle='#d9dddd';g.beginPath();g.ellipse(0,4,87,62,0,0,7);g.fill();g.fillStyle=f;g.beginPath();g.ellipse(0,4,84,59,0,0,7);g.fill()
   const ink='#9ff6e4',a=sweep({max:120,from:-98,to:98});for(let v=0;v<=120;v+=5){const q=a(v)*Math.PI/180,x=Math.sin(q),y=-Math.cos(q);g.strokeStyle=ink;g.lineWidth=v%10?.7:1.5;g.beginPath();g.moveTo(x*79,18+y*68);g.lineTo(x*(v%10?75:72),18+y*(v%10?64:61));g.stroke();if(v%20===0)say(g,v,x*62,18+y*52,9.5,ink,US)}
   ;[['TEMP',['C','H']],['OIL',['L','H']],['AMPS',['D','C']],['FUEL',['E','F']]].forEach(([n,m],i)=>{const x=-51+i*34;arc(g,x,48,15,-38,38,ink,.9);say(g,m[0],x-11,43,4.5,ink);say(g,m[1],x+11,43,4.5,ink);say(g,n,x,51,4.4,ink,US)});say(g,'MILES PER HOUR',0,-6,4.4,ink,US)
  },[pointer('mph',sweep({max:120,from:-98,to:98}),56,{width:.035,hub:.06,color:'#ff6a3a',pivot:[0,18]}),...[['temp',40,120],['oil',0,6],['amp',-30,30],['fuel',0,1]].map(([of,min,max],i)=>pointer(of,sweep({min,max,from:-38,to:38}),15,{width:.08,start:.35,tail:0,hub:0,color:'#ff6a3a',pivot:[-51+i*34,48]}))])]},
 // Fairlady Z: two big dials in front of the driver, three small ones over the radio.
 33:{lamps:[0,-38,.8],gauges:[round(-62,0,50,revs(100,75,{font:DIN,bezel:'black',from:-130,to:120,first:0,words:[['RPM × 100',0,.42,.1]],needle:{color:red,hub:.18}})),round(62,0,50,kmh(260,{font:DIN,bezel:'black',from:-130,to:130,every:40,needle:{color:red,hub:.18}})),
  ...[['psi',100,['0','50','100'],'OIL',0],['temp',120,TEMP,'WATER',40],['volt',16,['10','13','16'],'VOLT',10]].map(([of,max,marks,name,min],i)=>small(272+i*58,-8,25,of,max,marks,name,{min,bezel:'black',needle:{color:red,length:.78,width:.07}}))]},
 // SLR Stirling Moss: two dials in the model's own pods.
 34:{o:[-.3775,.866],ray:.2,lamps:[0,-34,.7],gauges:[
  round(-62.5,0,47,kmh(360,{font:DIN,bezel:null,from:-135,to:135,major:30,minor:10,first:0,every:60,size:.16,needle:{color:'#ff6a2b',hub:.2}})),
  round(62.5,0,47,revs(80,70,{font:DIN,bezel:null,from:-135,to:110,first:0,label:v=>v/10,size:.19,words:[['× 1000',0,.42,.1]],needle:{color:'#ff6a2b',hub:.2}}))]}
}
clusters[35]=clusters[20]
// Tofaş Şahin: three panes, with speedometer, fuel and temperature, and a clock. No rev counter.
clusters[36]={o:[-.3635,.866],z:-.576,tilt:0,lamps:[0,34,.5],gauges:[
 round(-106,0,49,kmh(180,{font:DIN,bezel:'black',from:-112,to:112,size:.16,needle:{color:red,hub:.13}})),
 duo(0,0,46,tank,water,{bezel:'black',font:DIN,needle:{color:red}}),
 clock(106,0,48,{font:DIN,bezel:'black'})]}
