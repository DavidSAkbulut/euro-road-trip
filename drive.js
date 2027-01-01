const $=id=>document.getElementById(id)
let c=$('view').getContext('2d')
const {sin,cos,abs,PI,floor,max,min}=Math, tau=2*PI
let W,H,F,Y,dist=0,speed=72,lane=1.6,turn=0,auto=true,paused=false,car=0,route=0,t=0
const models=['Mercedes-Benz 300 SL · 1955','Porsche 911 · 1973','Alfa Romeo Spider · 1966','Porsche 911 Turbo · 1975','Ferrari 458 Italia','Classic Car · 1946','Red Classic Car','Triumph Spitfire Mk III','Citroën 2CV Charleston · 1986','Ford Mustang John Bowe · 1969','Chevrolet Camaro','Mercedes-Benz 300 SL Gullwing','Volkswagen Beetle · 1957','BMW 507 · 1957','BMW 2002 tii · 1971','Toyota Land Cruiser BJ','Mazda RX-7 · 1992','Mini Cooper Mk1','Chevrolet Camaro · 1975','Shelby Cobra 427','Cadillac Eldorado Biarritz','Lada VAZ-2101','Soviet Classic Car','Ferrari 250 GTO · 1962','Ford LTD Wagon','Ford Mustang · 1965','Fiat Nuova 500F','Fiat 1300','Fiat 850 Spider','MG MGB GT','Chevrolet C10 Pickup · 1963','Cadillac 75 · 1953','Chrysler Saratoga · 1960','Nissan Fairlady Z · 1971','Mercedes-Benz SLR Stirling Moss','Cadillac Eldorado · 1959','Tofaş Şahin · 1991']
const routes=['Amalfi Coast','Alps','Ligurian Bay','Pine Forest','Lake Como']
const palettes=[
 ['486fa0','b79db2','ffb085','ffe396','e79980','b67879','785b72','47445d','ffc397','6999a2','24596c','946348','856041','62604a'],
 ['397eac','94d3dc','cee6cd','fff1cc','91b3c5','6a92a7','416d82','2e535f','aac8ac','829963','567048','929458','85874b','73804e'],
 ['101534','29265b','574577','e38d93','756080','574c71','393956','232945','7673a1','434c81','182d51','40364d','393451','394052'],
 ['565a88','c38295','fda583','ffcc84','de9276','a56068','764d67','49405e','865663','585749','333d42','a66448','7d5142','ae6241'],
 ['438aac','72c9d4','bcedda','fff7de','93bac3','789ea3','548483','38606b','a0e2d7','41b0bc','287885','9eab66','869b5b','617d54']
].map(p=>p.map(x=>parseInt(x,16)))
let palette,forest,moon,zoneStart=0,zoneEnd=1100,zoneNumber=0,nextRoute=1,cycleCars=true,changeAt=0,previousCar=0
const land=[0,1,0,1,.14]
function smooth(x){x=max(0,min(1,x));return x*x*(3-2*x)}
function blendAt(z){return smooth((z-zoneEnd+590)/590)}
function chooseRoute(i){
 route=i;zoneStart=dist;zoneNumber++
 zoneEnd=dist+1080+rand(zoneNumber)*650
 nextRoute=[1,3,4,0,1][i];if(i===0&&zoneNumber%2)nextRoute=2
 if(car<3)$('place').textContent=routes[i]
}
function climate(){
 if(dist>=zoneEnd){
  chooseRoute(nextRoute)
  if(cycleCars){previousCar=car;if(car>=3)rotateGarage();else car=(car+1)%3;changeAt=t;$('model').textContent=models[car]}
 }
 let f=blendAt(dist)
 forest=land[route]*(1-f)+land[nextRoute]*f
 moon=smooth(.5-.93*cos(t*tau/900+.12))
 atmosphere()
 palette=palettes[route].map((v,i)=>{
 let w=palettes[nextRoute][i]
 let snowTint=i>=11?0xe1eaf2:0xb8cdda,amount=i>=11?snow:snow*.42
  return 'rgb('+[16,8,0].map(n=>{
   let day=(v>>n&255)*(1-f)+(w>>n&255)*f
   day=day*(1-amount)+(snowTint>>n&255)*amount
   return Math.round(day*(1-moon)+(palettes[2][i]>>n&255)*moon)
  }).join(',')+')'
 })
}
const elevation=z=>6*sin(z/96)+1.4*cos(z/53)+8*sin(z/238)
const grade=z=>6/96*cos(z/96)-1.4/53*sin(z/53)+8/238*cos(z/238)
function resize(){
 let d=min(devicePixelRatio,1.6)
 W=innerWidth;H=innerHeight;F=max(W*.59,H*.68);Y=H*.445
 c.canvas.width=W*d;c.canvas.height=H*d;c.setTransform(d,0,0,d,0,0)
}
onresize=resize;resize();$('place').textContent=routes[0]
function rect(col,x,y,w,h,r=0){c.fillStyle=col;if(r){c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}else c.fillRect(x,y,w,h)}
function shape(col,...p){c.fillStyle=col;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.fill()}
function line(col,w,...p){c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
function disc(col,x,y,r){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function rand(i){let a=sin(i*384.23+343)*45872;return a-floor(a)}
function label(str,x,y,size,color='#ffdfb1',font='monospace'){c.textAlign='center';c.font='bold '+size+'px '+font;c.fillStyle=color;c.fillText(str,x,y)}
const road=z=>37*sin(z/115)+13*cos(z/67)+5*sin(z/48)
const slope=z=>37/115*cos(z/115)-13/67*sin(z/67)+5/48*cos(z/48)
function scenery(Y){
 let night=moon>.5, shift=slope(dist)*.19, sx=W*(.285-shift),sy=Y-H*(.068+.19*abs(cos(t*tau/540+1.25)))
 rect(grad(0,Y,...palette.slice(0,4)),0,0,W,Y+2)
 let glow=c.createRadialGradient(sx,sy,1,sx,sy,H*.37)
 glow.addColorStop(0,'rgba(255,244,183,'+(.88-.65*moon)+')');glow.addColorStop(1,'#ffb35a00')
 rect(glow,0,0,W,Y)
 disc(night?'#f4f6ff':'#fffacd',sx,sy,H*(.033-.011*moon))
 c.globalAlpha=moon;if(moon)for(let i=0;i<180;i++)disc('#fff9',rand(i)*W,rand(i+17)*Y,rand(i+3)*1.3)
 c.globalAlpha=1-moon*.55;c.globalAlpha=1;for(let j=0;j<4;j++){
 let pts=[-5,Y+2],color=palette[4+j]
 for(let x=-5;x<W+6;x+=4){
 let u=x/W+shift*(1+j*.14),p=u*16+j*4+dist*(.0007+j*.00034)
 let high=forest*(.23+.09*cos(p*.53))+(1-forest)*(.025+.26*min(1,max(0,(u-.32)*2))+.12*max(0,1-u*5))
 let h=high*(.76+.18*sin(p)+.1*cos(2.4*p)+.04*sin(8*p)+.015*cos(23*p)+.012*sin(48*p)+.006*sin(98*p))-.039*j
 pts.push(x,Y-H*max(0,h))
 }
 shape(color,...pts,W+5,Y+2)
 if(snow>.01&&j<2){
  c.save()
  c.clip()
  c.globalAlpha=snow*.9
  let edge=[]
  for(let n=2;n<pts.length;n+=2){
   let x=pts[n],y=pts[n+1],h=max(0,Y-y-H*(.14+.012*cos(x*.065)+.014*rand(n)))
   edge.push(x,y+h*(.6+.1*sin(x*.13)))
  }
  shape(grad(0,Y,'#e0e6eb','#efedf1','#65829a'),-5,0,...edge,W+8,0)
  for(let n=4;n<edge.length-4;n+=2){
   let x=edge[n],y=edge[n+1],height=y-pts[n+1]
   if(height>0&&pts[n+1]>pts[n-1])shape('#3e567745',x,pts[n+1],x+height*.48,y+rand(n)*height*.2,x+height*.22,y)
  }
  c.restore()
 }
 }
 rect(grad(Y,H*.25,...palette.slice(8,11)),0,Y,W,H*.35)
 for(let i=0;i<600;i++){
 let k=rand(i),x=rand(i+83)*W,y=Y+H*.27*k*k
 rect(abs(x-sx)<W*(.025+k*.12)*rand(i+7)?'#fff5bcaa':'#fff6ed44',x,y,W*(.002+rand(i+21)*.021),.5+k*1.6+sin(t*3+i)*.45)
 }
 for(let i=0;i<6;i++){
 let x=W*(.32+.019*i-shift)+sin(t*.19+i)*18,y=H*(.205+.012*sin(i*2)+i*.009),h=3*sin(t*2+i)
 line('#513d50',1.5,x-7,y-h,x,y+2,x+7,y-h)
 }
}
function world(){
 let a=road(dist),b=slope(dist),base=elevation(dist),tilt=grade(dist)
 function pos(z){let k=F/z;return [W*.5+k*(road(dist+z)-a-b*z-lane),Y+k*((outside?3.35:1.85)+base+tilt*z-elevation(dist+z)),k]}
 let old=pos(550)
 // Close the distant shoreline below the last projected section.
 let horizon=Y+F*tilt
 shape(palette[12],old[0]-6*old[2],old[1],W,old[1],W,horizon+H*.012,old[0]-6*old[2],horizon+H*.012)
 if(forest>.4)rect(palette[12],0,max(horizon,old[1]),W,H*.05)
 for(let i=floor((dist+550)/2);i>=0;i--){
 let z=i*2-dist;if(z<=.45)break
 let [x,y,k]=pos(z),[u,v,l]=old
 function strip(left,right,color){
 let edge=y>=v?.5:-.5;shape(color,u+l*left,v-edge,u+l*right,v-edge,x+k*right,y+edge,x+k*left,y+edge)
 }
 let f=blendAt(i*2),woods=land[route]*(1-f)+land[nextRoute]*f
 strip(-5.3-115*woods*woods,-3.6,palette[12])
 strip(-5.4,-3.5,palette[11])
 strip(3.55,650,palette[11])
 strip(4.5,650,palette[12])
 strip(-3.78,3.78,'#655867')
 strip(-3.54,3.54,i%2?'#514c5a':'#534d5b')
 pavement(i,x,y,k,u,v,l,z)
 strip(-3.5,-3.39,'#eee8d78a');strip(3.39,3.5,'#eee8d78a')
 if(i%5<2)strip(-.068,.068,'#ffe2a1ad')
 if(k>8){
 for(let j=0;j<10;j++){let q=x+(rand(i*10+j)-.5)*6.7*k
 rect('#ffdbbb18',q,y,k*.022,k*.007)}
 }
 if(k>3&&woods>.25){
  for(let side of [-1,1]){
   let far=x+side*k*(12+rand(i+9)*19),size=k*(6+rand(i+42)*13)*smooth((woods-.25)*2)
   if(far>-size*.3&&far<W+size*.3)trees(far,y,size,i)
  }
 }
 if(i%2===0){
 for(let sign of woods>.25?[-1,1]:[1]){
 let scale=(3+rand(i)*9)*(sign<0?smooth((woods-.25)*2):1)*(.72+.28*cos(i*.026)),px=x+sign*k*(6+rand(i+5)*6)
 if(px+k*scale*.3>0&&px-k*scale*.3<W){
  halo(px+.04*scale*k,y,scale*k*.37,scale*k*.043,'#0c1826',.59)
  trees(px,y,k*scale,i/2)
 }
 }}
 if(i%15===0&&k>2)lamp(x,y,k)
 if(i%3===0){
 if(i%27===0 && cos(i*.021)>.05){
 halo(x+10*k,y,k*3.4,k*.44,'#101722',.68)
 if(nightfall>.38)halo(x+10*k,y-1.3*k,3*k,2.1*k,'#ffb35a',.42)
 c.save();c.translate(x+10*k,y);c.scale(k,k)
 shape('#885752',-1.6,0,-2.65,-.42,-2.65,-2.49,-1.6,-2.3)
 shape('#673539',-2,-2.3,-2.9,-2.43,-1.2,-3.65,0,-3.7)
 rect('#887769',-1.6,-2.3,3.2,2.3)
 rect('#c78c66',-1.6,-2.3,3.2,.19)
 rect('#874739',.96,-3.55,.29,1.22)
 shape('#443737',-2,-2.3,0,-3.7,2,-2.3)
 rect('#694339',-.33,-1.34,.66,1.34)
 for(let w of [-1.1,.65]){rect('#fff0cb',w-.07,-1.63,.64,.89);rect(nightfall>.38?'#ffcd68':'#3e5a69',w,-1.56,.5,.75);rect('#fff0cb',w+.23,-1.56,.04,.75);rect('#fff0cb',w,-1.25,.5,.04)}
 c.restore()
 }
 rect('#423b46',x-4.45*k,y-.84*k,.14*k,.84*k)
 rect('#ffe1ac',x-4.45*k,y-.84*k,.14*k,.11*k)
 rect('#b5bdbe',x+4.05*k,y-.74*k,.13*k,.74*k)
 rect('#302a38',x+4.05*k,y-.66*k,.13*k,.2*k)
 }
 for(let h of [.43,.76]){
 shape('#583e43',x-4.4*k,y-k*h,u-4.4*l,v-l*h,u-4.4*l,v-l*(h+.105),x-4.4*k,y-k*(h+.105))
 line('#f9c48e',max(.5,k*.022),x-4.4*k,y-k*(h+.105),u-4.4*l,v-l*(h+.105))
 }
 if(i%24===0){
 let px=x-5*k,py=y-7*k,[nx,ny,nk]=pos(z+48)
 rect('#45333a',px-.08*k,py,.16*k,7*k)
 rect('#45333a',px-.82*k,py+.36*k,k*1.64,.1*k)
 for(let j of [-.68,.68]){
 c.strokeStyle='#422e3b';c.lineWidth=max(.7,.012*k);c.beginPath();c.moveTo(px+j*k,py+.24*k)
 c.quadraticCurveTo((px+j*k+nx+(j-5)*nk)/2,(py+.24*k+ny-6.76*nk)/2+nk*2,nx+(j-5)*nk,ny-6.76*nk);c.stroke()
 rect('#362e38',px+(j-.046)*k,py+.22*k,.092*k,.17*k)
 }}
 old=[x,y,k];if(y>H*3)break
 }
}
function cockpit(){
 const chrome=grad(H*.66,H*.27,'#fff2c4','#998376','#423b46','#e7c39c','#534045')
 const paint=['#d7c6a9','#962e22','#184b46'][car]
 shape('#211e28',0,H*.605,W*.15,H*.63,W*.45,H*.615,W*.86,H*.632,W,H*.59,W,H,0,H)
 shape(paint,0,H*.618,W*.16,H*.635,W*.48,H*.62,W*.88,H*.64,W,H*.599,W,H*.7,0,H*.7)
 for(let i=0;i<2;i++){
 c.save();if(i){c.translate(W,0);c.scale(-1,1)}
 shape('#191923',0,H*.16,W*.106,H*.672,0,H*.7)
 line('#b17a61',4,0,H*.16,W*.106,H*.672);c.restore()
 }
 if(!car){
 c.save();c.translate(W*.51,H*.618);c.scale(H/900,H/900)
 line('#342b31',3,0,-12,0,3);disc('#564443',0,-20,11);disc('#ffe4b2',0,-20,9)
 line('#443844',2,0,-29,0,-20,-8,-15);line('#443844',2,0,-20,8,-15);c.restore()
 }
 const y=H*.662
 rect(grad(y,H*.35,'#59403d','#221f26','#14151c','#090d15'),0,y,W,H*.4)
 rect('#c38d68',0,y,W,2)
 rect(chrome,0,H*.768,W,H*.011)
 rect(car===1?'#29242a':car===2?'#6c3823':'#864932',0,H*.779,W,H*.092)
 for(let i=0;i<32;i++)rect('#140b1625',0,H*(.779+rand(i)*.092),W,rand(i)*2)
 rect(chrome,0,H*.871,W,H*.012)
 rect(grad(H*.66,H*.27,'#06132235','#04091088','#07142622','#030611b0'),0,H*.66,W,H*.34)
 if(dirt.naturalWidth){c.globalAlpha=.045;c.drawImage(dirt,0,H*.67,W,H*.35);c.globalAlpha=1}
 c.save()
 let scale=min(H/890,W/770)
 c.translate(W*(W<H?.5:.414),min(H*.948,H*.66+scale*244));c.scale(scale,scale)
 rect('#15151d',-233,-210,466,220,85)
 function dial(x,y,r,value,limit,unit){
 c.save();c.translate(x,y)
 disc('#0d0e16',0,0,r+6);disc(grad(-r,r*2,'#ffecbf','#423b42','#ac9386'),0,0,r+3)
 disc(grad(-r,r*2,'#3f3840','#13141b'),0,0,r)
 c.scale(r/74,r/74)
 for(let i=0;i<=40;i++){
 let a=-.8*PI+i*.04*PI,p=sin(a),q=-cos(a)
 line('#ffe3b4',i%4?1:2,p*66,q*66,p*(i%4?61:56),q*(i%4?61:56))
 if(!(i%4))label(Math.round(i*limit/40),p*46,q*46,11)
 }
 label(unit,0,28,10)
 c.rotate((value/limit-.5)*1.6*PI)
 shape('#ff7844',-3,13,0,-60,3,13);disc('#ffdbab',0,0,7);disc('#504245',0,0,4)
 c.restore()
 }
 if(car===1){for(let j=-2;j<=2;j++)dial(j*91,-105+abs(j)*11,j?42:52,[motion.fuel,motion.oil,motion.kph,motion.needle/1000,motion.temp][j+2],[1,6,260,8,120][j+2],['FUEL','bar','km/h','×1000','°C'][j+2])}
 else{
 dial(-91,-99,71,motion.kph,240,'km/h');dial(91,-99,71,motion.needle/1000,8,'RPM ×1k')
 dial(0,-153,29,motion.fuel*10,10,'FUEL')
 }
 if(car!==1){label(Math.round(Math.abs(speed))+'',0,-86,18);label('km/h',0,-72,9)}
 c.rotate(turn)
 let rim=car===0?grad(-244,490,'#96877a','#e4dac3','#7c7368','#caba9e'):car===1?'#29262b':grad(-244,490,'#a86835','#441809','#bf7036')
 for(let i of [-1,1]){
 shape('#b39e87',0,-15,232*i,-82,235*i,-58,0,24)
 line('#433539',5,63*i,-18,207*i,-61)
 }
 if(car)shape('#8c8079',-25,0,25,0,14,244,-14,244)
 for(let [r,w,col] of [[244,34,'#1a151c'],[244,26,rim],[250,3,'#fff0c47a'],[233,3,'#24191990'],[52,6,'#a48e79']]){
 c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 disc(rim,0,0,49);disc('#28262c',0,0,34)
 if(!car){for(let i=0;i<3;i++){c.rotate(tau/3);shape('#ead7b7',-4,2,0,-30,4,2)}}
 else label(car===1?'911':'AR',0,6,18)
 c.restore()
 if(W>H*1.25){
 c.save();c.translate(W*.78,H*.726);c.scale(scale,scale)
 label(models[car].split(' ·')[0],0,6,22,'#eccda6','Georgia')
 for(let j of [-1,1]){disc('#ad8972',j*169,0,32);disc('#161820',j*169,0,29)
 for(let i=-3;i<=3;i++)line('#564644',3,j*169-19,i*6,j*169+19,i*6)}
 c.restore()
 }
}
const keys=new Set()
function automatic(v){if(!v&&passenger)ride(false);auto=v;$('mode').textContent=v?'Autopilot':'Manual';$('auto').classList.toggle('active',v)}
$('auto').onclick=()=>automatic(!auto)
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ';$('pause').title=paused?'Resume':'Pause'}
const menu=$('menu')
function options(title,items,current,choose){
 menu.innerHTML='<h2>'+title+'</h2>'
 items.forEach((s,i)=>{let b=document.createElement('button');b.textContent=s;b.classList.toggle('active',i===current);b.onclick=()=>{choose(i);menu.close()};menu.append(b)})
 let b=document.createElement('button');b.textContent='Close';b.onclick=()=>menu.close();menu.append(b);menu.showModal();menu.querySelector('.active')?.focus()
}
$('model').textContent=models[0]
let garageRequest=0
async function selectVehicle(i,rotate=false){
 const token=++garageRequest
 cycleCars=rotate
 if(i>=5){$('loading').textContent='Loading '+models[i]+'…';$('loading').hidden=false}
 try{
  if(i>=5)await window.prepareCar(i)
  if(token!==garageRequest)return
  window.syncWorld?.()
  $('directions').style.display=i>=3?'flex':'none'
  changeAt=0;car=i;controls();$('model').textContent=models[i]
  $('loading').hidden=true
  if(i<3)$('place').textContent=routes[route]
 }catch(error){
  if(token!==garageRequest)return
  console.error(error);$('loading').hidden=false;$('loading').textContent='The car could not be loaded. Choose it again in the garage.'
 }
}
function rotateGarage(){selectVehicle(car===models.length-1?3:car+1,true)}
$('car').onclick=()=>{
 if(window.showroom){window.showroom.open(car);return}
 const order=[0,1,2]
 options('Garage',[...order.map(i=>models[i]+(i<3?' · 2D':'')),'Auto-rotate cars'],cycleCars?order.length:order.indexOf(car),i=>{
  if(i===order.length){cycleCars=true;garageRequest++;$('loading').hidden=true}
  else selectVehicle(order[i])
 })
}
$('route').onclick=()=>car>=3?window.tour():options('Scenery',routes,route,chooseRoute)
$('help').onclick=()=>{
 options('Sit back and drive',[],0)
 menu.insertAdjacentHTML('beforeend','<a style="color:#ffcb86" target="_blank" rel="noopener" href="https://github.com/DavidSAkbulut/euro-road-trip/blob/main/CREDITS.md">Model sources and licences ↗</a>')
 menu.querySelector('h2').insertAdjacentHTML('afterend','<p>Switch on the autopilot, start the radio and enjoy the view. The road never ends.</p><p>W / ↑　Accelerate<br>S / ↓　Brake, then hold for reverse<br>A D / ← →　Steer<br>Q / E　Turn left / right at the next junction<br>C　Outside → driver → passenger<br>Drag　Look around<br>Home　Centre view<br>H　Horn, hold for longer<br>M　Driving sounds<br>L　Low beam / off<br>LL　High beam<br>O　Autopilot<br>Space　Pause<br>V　Wipers<br>F　Full screen<br>R　Radio<br>N　Next station</p><p>The passenger sits on the right, in the rear when available. The arrow keys switch to manual driving. Press LIST on the radio to search for stations or add your own music.</p>')
}
menu.onclick=e=>{if(e.target===menu)menu.close()}
const music=$('music'),files=document.createElement('input')
files.type='file';files.accept='audio/*';files.multiple=true
const map={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'}
function press(k){automatic(false);keys.add(k)}
onkeydown=e=>{
 if(menu.open||e.ctrlKey||e.altKey||e.metaKey)return
 let k=map[e.code]||e.code
 if(k.startsWith('Arrow')){e.preventDefault();press(k)}
 let id={KeyO:'auto',Space:'pause',KeyR:'play',KeyN:'next'}[k]
 if(id){e.preventDefault();if(!e.repeat)$(id).click()}
}
onkeyup=e=>keys.delete(map[e.code]||e.code)
onblur=()=>keys.clear()
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.key)
}
let last=performance.now()
const transition=document.createElement('canvas').getContext('2d')
let clearOverlay=true
function frame(now){
 let elapsed=document.hidden?0:min(2,(now-last)/1000);last=now
 driveSound.update()
 if(document.body.classList.contains("inGarage")){if(!document.hidden)window.showroom?.render(now);requestAnimationFrame(frame);return}
 if(document.hidden){requestAnimationFrame(frame);return}
 if(!paused&&!menu.open){
 while(elapsed>0){let dt=min(1/90,elapsed);elapsed-=dt;t+=dt
 motion.step(dt)
 }
 const trip=Math.round(Math.abs(speed))+' km/h  ·  '+(motion.odometer/1000).toFixed(2)+' km'+(W>900?'  ·  '+drivetrain.label+'  '+Math.round(drivetrain.rpm/10)*10+' rpm':'')
 if($('trip').textContent!==trip)$('trip').textContent=trip
 }
 climate();
 if(window.renderDrive?.()){
  const precipitation=window.underCover<=.5&&(rain>=.03||snow>0)
  if(clearOverlay)c.clearRect(0,0,W,H)
  if(precipitation){snowflakes();rainfall()}
  clearOverlay=precipitation
  requestAnimationFrame(frame);return
 }
 clearOverlay=true
 $('radio').hidden=false
 $('radio').classList.toggle('mounted',!outside)
 if(!outside)$('radio').style.setProperty('--mount','translate('+Math.min(W*.71,W-300*Math.min(.94,W/850,H/630))+'px,'+H*.742+'px) scale('+Math.min(.94,W/850,H/630)+')')
 scenery(Y+F*grade(dist));skyLayer();world();mist()
 if(moon)rect('rgba(0,12,35,'+moon*.45+')',0,0,W,H)
 snowflakes()
 if(!outside)rainfall()
 function drawVehicle(){outside?chaseCar():cockpit()}
 if(changeAt&&t>=changeAt&&t-changeAt<2.8){
  let current=car,alpha=smooth((t-changeAt)/2.8)
  const screen=c
  if(transition.canvas.width!==c.canvas.width||transition.canvas.height!==c.canvas.height){
   transition.canvas.width=c.canvas.width;transition.canvas.height=c.canvas.height
  }
  transition.resetTransform();transition.drawImage(screen.canvas,0,0)
  transition.setTransform(screen.getTransform())
  c=transition;drawVehicle();c=screen
  car=previousCar;drawVehicle();car=current
  c.save();c.resetTransform();c.globalAlpha=alpha;c.drawImage(transition.canvas,0,0);c.restore()
 }else drawVehicle()
 if(outside)rainfall()
 finish()
 requestAnimationFrame(frame)
}
addEventListener('load',()=>requestAnimationFrame(frame))
