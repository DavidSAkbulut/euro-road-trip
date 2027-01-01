import * as T from 'three'
import {prefetch} from './quality.js'
import {fileOf} from './garage.js'

const fleet=[
 [9,'Ford','Mustang','JOHN BOWE   /   1969','Mustang'],
 [11,'Mercedes-Benz','300 SL','GULLWING   /   COUPÉ','300 SL'],
 [10,'Chevrolet','Camaro','AMERICAN MUSCLE','Camaro'],
 [7,'Triumph','Spitfire','MK III   /   ROADSTER','Spitfire'],
 [8,'Citroën','2CV','CHARLESTON   /   1986','2CV'],
 [6,'Classic','Red Classic','CABRIOLET','Red Classic'],
 [5,'Classic','1946','TOURING SEDAN   /   1946','1946'],
 [3,'Porsche','911 Turbo','TYPE 930   /   1975','911 Turbo'],
 [4,'Ferrari','458 Italia','SPIDER   /   V8','458 Italia'],
 [12,'Volkswagen','Beetle','TYP 1   /   1957','Beetle'],
 [13,'BMW','507','ROADSTER   /   1957','507'],
 [14,'BMW','2002 tii','NEUE KLASSE   /   1971','2002 tii'],
 [15,'Toyota','Land Cruiser','BJ   ·   4×4','Land Cruiser'],
 [16,'Mazda','RX-7','FD   /   1992','RX-7'],
 [17,'Mini','Cooper','MK I   /   1961','Cooper Mk1'],
 [18,'Chevrolet','Camaro','1975','Camaro 75'],
 [19,'Shelby','Cobra 427','ROADSTER','Cobra 427'],
 [20,'Cadillac','Eldorado','BIARRITZ','Eldorado'],
 [21,'Lada','VAZ-2101','ЖИГУЛИ   /   1970','VAZ-2101'],
 [22,'Soviet','Classic Car','CCCP','Soviet'],
 [23,'Ferrari','250 GTO','1962','250 GTO'],
 [24,'Ford','LTD Wagon','STATION WAGON','LTD Wagon'],
 [25,'Ford','Mustang','CONVERTIBLE   /   1965','Mustang 65'],
 [26,'Fiat','Nuova 500','F   /   1965','500 F'],
 [27,'Fiat','1300','BERLINA','1300'],
 [28,'Fiat','850 Spider','1968','850 Spider'],
 [29,'MG','MGB GT','COUPÉ','MGB GT'],
 [30,'Chevrolet','C10','PICKUP   /   1963','C10 Pickup'],
 [31,'Cadillac','75 Sedan','1953','Caddy 75'],
 [32,'Chrysler','Saratoga','1960','Saratoga'],
 [33,'Nissan','Fairlady Z','S30   /   1971','Fairlady Z'],
 [34,'Mercedes-Benz','SLR','STIRLING MOSS   /   2009','SLR'],
 [35,'Cadillac','Eldorado','BIARRITZ   /   PINK','Pink Eldorado'],
 [36,'Tofaş','Şahin','1.6   /   1991','Şahin']
]
export function createBay(renderer,bodies,root,prepare,environment,paints){
 const room=new T.Scene(),lens=new T.PerspectiveCamera(36,1,.04,90)
 room.background=new T.Color(0x040810)
 room.fog=new T.FogExp2(0x101727,.031)
 const unit=new T.BoxGeometry()
 const material=(color,roughness=.56,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const luminous=(color,factor=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(factor)})
 function box(m,x,y,z,w,h,d){
  const o=new T.Mesh(unit,m);o.scale.set(w,h,d);o.position.set(x,y,z);room.add(o);return o
 }
 const dark=material(0x151b21),iron=material(0x33373f,.37,.7),wall=material(0x555962,.9)
 const aqua=luminous(0x55dfff,3),white=luminous(0xdceaff,4),orange=luminous(0xff4821,3)
 const markings=material(0xb29454,.67)
 const loader=new T.TextureLoader()
 function texture(file,n){
  const map=loader.load('./textures/'+file+'.webp',()=>dirty=true)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(n,n);return map
 }
 let dirty=true
 wall.map=texture('grime',2);wall.map.colorSpace=T.SRGBColorSpace
 const concrete=texture('asphalt',5);concrete.colorSpace=T.SRGBColorSpace
 const floor=new T.MeshStandardMaterial({color:0x393e47,map:concrete,roughness:.31,metalness:.34,normalMap:texture('asphalt_n',5),normalScale:new T.Vector2(.16,.16)})
 const mirror=new T.WebGLRenderTarget(768,432,{type:T.HalfFloatType,depthBuffer:true})
 const reflectionCamera=new T.PerspectiveCamera()
 const screen={value:new T.Vector2()}
 floor.onBeforeCompile=shader=>{
  shader.uniforms.uMirror={value:mirror.texture}
  shader.uniforms.uScreen=screen
  shader.fragmentShader='uniform sampler2D uMirror; uniform vec2 uScreen;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uv=gl_FragCoord.xy/uScreen;
   uv.y=1.-uv.y;
   float wobble=texture2D(map,vMapUv*1.6).r;
   uv+=vec2(normal.x,normal.y)*.019+vec2(0.,wobble*.02);
   vec3 refl=vec3(0.);
   for(int i=-3;i<=3;i++)refl+=texture2D(uMirror,uv+vec2(0.,float(i)*.005)).rgb;
   outgoingLight+=min(refl/7.,vec3(1.7))*(.12+wobble*.28);
   #include <opaque_fragment>
  `)
 }
 const slab=box(floor,0,-.055,0,50,.1,50)
 for(let x=-15;x<=15;x+=3)box(dark,x,.001,0,.012,.003,30)
 for(let z=-15;z<=15;z+=3)box(dark,0,.001,z,30,.003,.012)
 for(const x of [-3.6,3.6])box(markings,x,.004,0,.072,.005,11)
 for(let n=-13;n<=13;n++){
  const stripe=box(markings,n*.39,.006,4.7,.19,.006,.56);stripe.rotation.y=.6
 }
 box(dark,0,6,0,35,.2,35)
 for(const sign of [-1,1]){
  box(wall,0,2.9,sign*10,34,6,.35)
  box(wall,sign*12,2.9,0,.35,6,20)
  for(const x of [-7,0,7]){
   box(dark,x,2.24,sign*9.73,6.6,4.48,.2)
   for(let j=0;j<28;j++)box(iron,x,.13+j*.15,sign*9.61,6.15,.048,.083)
   box(sign>0?aqua:orange,x,4.42,sign*9.52,5.6,.062,.1)
  }
  for(const z of [-8,-4,0,4,8]){
   box(wall,sign*6.6,2.9,z,.8,6,.84)
   box(dark,sign*6.6,.82,z,.84,1.64,.89)
   for(let h of [.25,.63,1.01,1.39])box(markings,sign*6.6,h,z,.88,.14,.91)
   box(sign>0?aqua:orange,sign*6.15,3.06,z,.09,2.7,.085)
   box(iron,0,5.53,z,23,.57,.37)
   for(const x of [-3,3])box(white,x,5.21,z,3.8,.046,.16)
  }
  for(let i=0;i<4;i++)box(iron,sign*(4+i*.31),5.02,0,.19,.19,21)
  for(let j=0;j<8;j++){
   const lamp=box(sign>0?aqua:orange,sign*9,2.3,-7+j*2,.09,3.8,.052)
   lamp.rotation.x=-.44
  }
  for(const z of [-6.4,6.4]){
   box(white,sign*3.47,2.45,z,.069,3.7,.07)
   for(let n=0;n<3;n++)box(iron,sign*4.8,.24+.46*n,z,1.9,.4,.92)
  }
 }
 const shade=new T.CanvasTexture(surface(128,128,g=>{
  let r=g.createRadialGradient(64,64,10,64,64,64)
  r.addColorStop(0,'#000');r.addColorStop(.64,'#000d');r.addColorStop(1,'#0000')
  g.fillStyle=r;g.fillRect(0,0,128,128)
 }))
 const contact=box(new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.01,0,3.25,.004,6.35)
 function lamp(color,x,y,z,power){
  const l=new T.PointLight(color,power,18,2);l.position.set(x,y,z);room.add(l)
 }
 lamp(0xffe6bb,-2,4,-3,44);lamp(0x68d8ff,4.7,2,1,39)
 lamp(0xff4924,-4.7,1,2.3,25);lamp(0xc8e7ff,0,4,4,42)
 room.add(new T.HemisphereLight(0xc9dcfb,0xb7a893,.52))
 const capture=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const probe=new T.CubeCamera(.15,40,capture);probe.position.y=1.1
 slab.visible=false;contact.visible=false;probe.update(renderer,room)
 room.environment=capture.texture;room.environmentIntensity=1.7
 slab.visible=true;contact.visible=true
 let angle=.98,zoom=1,spin=0,drag=null,selected=0,current=null,serial=0,last=0,ready=false
 const pad=n=>String(n).padStart(2,'0')
 const buttons=[]
 fleet.forEach(([id,maker,name,detail,short],i)=>{
  let b=document.createElement('button');b.innerHTML='<small>'+pad(i+1)+'</small>'+short
  b.onclick=()=>choose(i);$('cars').append(b);buttons.push(b)
 })
 const oldMaps=new Map()
 function putBack(){
  if(!current)return
  root.add(current);current.visible=false;current=null
  for(const [m,[envMap,intensity]] of oldMaps){m.envMap=envMap;m.envMapIntensity=intensity;m.needsUpdate=true}
  oldMaps.clear()
 }
 async function choose(i){
  const request=++serial
  selected=(i+fleet.length)%fleet.length
  const [id,maker,name,detail]=fleet[selected]
  buttons.forEach((b,k)=>b.classList.toggle('selected',k===selected))
  buttons[selected].scrollIntoView({block:'nearest',inline:'nearest'})
  $('maker').textContent=maker.toUpperCase();$('carName').textContent=name
  $('edition').textContent=detail;$('bayCount').textContent=pad(selected+1)+' / '+pad(fleet.length)
  $('bayMessage').textContent='Preparing the car…';$('launch').disabled=true;ready=false
  try{
   await prepare(id)
   if(request!==serial)return
   putBack()
   current=bodies[id-3];room.add(current);current.visible=true;current.position.y=0;current.rotation.set(0,0,0)
   current.userData.steer?.(0)
   if(current.userData.visor)current.userData.visor.visible=true
   current.traverse(n=>{if(n.userData.axle){n.visible=true;n.position.y=n.userData.axle.y;n.rotation.y=0}})
   current.traverse(n=>{
    if(!n.isMesh||!paints.includes(n.material)||oldMaps.has(n.material))return
    const m=n.material;oldMaps.set(m,[m.envMap,m.envMapIntensity])
    m.envMap=capture.texture;m.envMapIntensity=1.45;m.needsUpdate=true
   })
   angle=.97;spin=0;zoom=1;ready=true;dirty=true
   $('bayMessage').textContent='';$('launch').disabled=false
   prefetch([1,-1].map(n=>fileOf(fleet[(selected+n+fleet.length)%fleet.length][0])).filter(Boolean))
  }catch(error){if(request===serial)$('bayMessage').textContent='The car could not be loaded. Choose it again.';console.error(error)}
 }
 let rotate=false
 $('rotateCars').onclick=()=>{
  rotate=!rotate
  $('rotateCars').setAttribute('aria-pressed',String(rotate))
  $('rotateCars').textContent='Auto-rotate cars · '+(rotate?'On':'Off')
 }
 function open(id){
  document.body.classList.add('inGarage');keys.clear()
  choose(Math.max(0,fleet.findIndex(row=>row[0]===id)))
 }
 function launch(id){
  ++serial;putBack()
  document.body.classList.remove('inGarage')
  paused=false;$('pause').textContent='Ⅱ';$('pause').title='Pause'
  outside=true;controls();automatic(true)
  selectVehicle(id,rotate);window.syncWorld()
 }
 $('launch').onclick=()=>{if(ready)launch(fleet[selected][0])}
 $('prevCar').onclick=()=>choose(selected-1);$('nextCar').onclick=()=>choose(selected+1)
 $('oldMode').onclick=()=>options('Classic 2D',models.slice(0,3),car,id=>launch(id))
 const canvas=renderer.domElement
 canvas.onpointerdown=e=>{
  if(!document.body.classList.contains('inGarage'))return
  canvas.setPointerCapture(e.pointerId);drag=e.clientX;spin=0
 }
 canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.009;drag=e.clientX;dirty=true}}
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onwheel=e=>{if(document.body.classList.contains('inGarage')){zoom=max(.8,min(1.4,zoom+e.deltaY*.0007));dirty=true}}
 addEventListener('keydown',e=>{
  if(menu.open||!document.body.classList.contains('inGarage')||e.ctrlKey||e.altKey||e.metaKey)return
  e.stopImmediatePropagation()
  if(e.repeat||e.target.dataset?.driver&&/^(Enter|Space|Tab)$/.test(e.code))return
  if(e.code==='ArrowRight'||e.code==='KeyD')choose(selected+1)
  if(e.code==='ArrowLeft'||e.code==='KeyA')choose(selected-1)
  if(e.code==='Enter'||e.code==='Space'){e.preventDefault();$('launch').click()}
 },true)
 let size=''
 function render(now){
  if(size!==W+'x'+H){
   size=W+'x'+H;dirty=true
   renderer.setPixelRatio(min(devicePixelRatio,1.25,Math.sqrt(2350000/(W*H))))
   renderer.setSize(W,H,false)
   renderer.getDrawingBufferSize(screen.value)
   lens.aspect=W/H;lens.updateProjectionMatrix()
  }
  if(!dirty&&now-last<33)return
  const delta=min(.1,(now-last)/1000);last=now
  if(drag===null){spin+=delta;angle+=delta*.042*cos(spin*.18)}
  const distance=zoom*max(6.7,10.45/lens.aspect)
  lens.position.set(sin(angle)*distance,1.3+distance*.062,-cos(angle)*distance)
  // Narrow windows push the camera back into the pillars: leave out what stands between it and the car.
  lens.near=max(.04,distance-5.4)
  lens.lookAt(0,.84,0);lens.setViewOffset(W,H,W>H?-.025*W:0,-.025*H,W,H)
  renderer.toneMappingExposure=1.1
  reflectionCamera.copy(lens);reflectionCamera.position.y*=-1
  reflectionCamera.lookAt(0,-.84,0)
  slab.visible=false;contact.visible=false
  renderer.setRenderTarget(mirror);renderer.render(room,reflectionCamera)
  renderer.setRenderTarget(null);slab.visible=true;contact.visible=true
  renderer.render(room,lens);dirty=false
 }
 return {open,render}
}
