import {prepareView,forwardView,dropView} from './visibility.js'
import {repairs} from './paving.js'
import {villageWalls} from './details.js'
import {rigWheel,cockpitHardware} from './cockpit.js'
import {rigWipers,windscreen} from './wipers.js'
import {createTraffic} from './crash.js'
import {countries,leg,skyFor} from './europe.js'
import {createTreeBelt} from './woodland.js'
import {reflectSky,alpineBase,swiss,streamAlps,alpinePoint,stage,exitAt,total,setTour,locate} from './alpine.js'
import {panoramaLibrary} from './scenery.js'
import {instruments} from './instruments.js'
import {createBay} from './showroom.js'
import * as T from 'three'
import {eyelids} from './eyelids.js'
import {driverSeat,driverPicker,savedDriver} from './people.js'
import {fetchClassic,releaseClassic} from './garage.js'
import {rigLamps} from './lamps.js'
import {fitPlates} from './plates.js'
import {asset,isLite,onUpgrade,steady} from './quality.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from './assets/DRACOLoader.js'
import {HDRLoader} from './assets/HDRLoader.js'

const V=T.Vector3, group=()=>new T.Group(), mat=p=>new T.MeshStandardMaterial(p)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.045,1500)
const renderer=new T.WebGLRenderer({canvas:$('world3'),antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
scene.fog=new T.FogExp2(0xb9c7d0,.004)
const sun=new T.DirectionalLight(0xffeed9,2.1),sky=new T.HemisphereLight(0xcbe3ff,0x897863,1)
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:170})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.radius=2
sun.shadow.normalBias=.026;sun.shadow.bias=-.00015
scene.add(sun,sky,sun.target)
const gltf=new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('./assets/'))
const hdr=new HDRLoader(),tex=new T.TextureLoader()
function imageMap(name,data=false){
 const m=tex.load('./textures/'+name+'.webp')
 if(!data)m.colorSpace=T.SRGBColorSpace
 m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8
 return m
}
const asphaltMap=imageMap('asphalt'),normal=imageMap('asphalt_n',true),grassMap=imageMap('grass')
const tar=pbr('road_damaged_clean');tar.normalScale.set(.63,.63)
const verge=mat({map:grassMap,side:T.DoubleSide}),paint=mat({color:0xe9e5d7,roughness:.65,side:T.DoubleSide})
const steel=mat({color:0x858c90,metalness:.6,roughness:.39}),post=mat({color:0xd9d7cb})
const light=mat({color:0xffe6c1,emissive:0xffbf73}),black=mat({color:0x222729})
const red=mat({color:0x5c100b,emissive:0xff1602}),green=mat({color:0x00512f,emissive:0x00ff81})
const cube=new T.BoxGeometry()
function add(parent,geo,material,x=0,y=0,z=0){
 const obj=new T.Mesh(geo,material)
 obj.position.set(x,y,z);parent.add(obj);obj.receiveShadow=true;return obj
}
const sea=add(scene,new T.PlaneGeometry(4000,4000),mat({color:0x276478,normalMap:imageMap('puddle',true),normalScale:new T.Vector2(.1,.14),roughness:.26,metalness:.24}))
sea.material.normalMap.repeat.set(340,340);sea.rotation.x=-PI/2;sea.position.y=-6
const root=group();root.renderOrder=-5;scene.add(root)
const wheels=[],bodies=[],stops=[],indicators=[]
const paints=[],probeTarget=new T.WebGLCubeRenderTarget(64,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const probe=new T.CubeCamera(.35,95,probeTarget)
let probeTime=-10,previousSpeed=0
const fixedScale=Number(new URLSearchParams(location.search).get('scale')??1)
const locked=fixedScale>=.62&&fixedScale<=1
let scaleFactor=locked?fixedScale:.87,frameWindow=[],lastFrame=0,lastResize=0
function adaptQuality(){
 const now=performance.now(),delta=now-lastFrame
 lastFrame=now
 if(paused||menu.open||delta>300||delta<4||now-lastResize<3500)return
 frameWindow.push(delta)
 if(frameWindow.length<55)return
 frameWindow.sort((a,b)=>a-b)
 const typical=frameWindow[27],slow=frameWindow[48]
 frameWindow.length=0
 window.fpsMedian=Math.round(1000/typical)
 const target=typical>21||slow>35?max(.62,scaleFactor-.09):typical<17.5&&slow<19?min(1,scaleFactor+.05):scaleFactor
 if(!locked&&abs(target-scaleFactor)>.01){
  scaleFactor=target;lastResize=now;size=''
 }
}
const cabLight=new T.PointLight(0xffdfba,.026,1.05)
cabLight.position.set(-.31,1.12,-.14);root.add(cabLight)
const pools=Array.from({length:3},()=>{
 const lamp=new T.PointLight(0xffce98,60,17,1.8);scene.add(lamp);return lamp
})
const gauges=instruments(root)
const hardware=cockpitHardware(root,renderer,scene,camera)
const wipers=windscreen(root)
const driver=driverSeat(root,gltf),gaze=eyelids($('view'))
window.driverSeat=driver;driverPicker($('drivers'),driver.choose);driver.choose(savedDriver())
const haze={value:0}
// Integrate atmospheric density along the eye ray, with a denser layer near the ground.
function heightFog(m){
 m.onBeforeCompile=shader=>{
  shader.uniforms.uHaze=haze
  shader.vertexShader=shader.vertexShader.replace('#include <fog_pars_vertex>','#include <fog_pars_vertex>\nvarying vec3 vEye;').replace('#include <fog_vertex>','#include <fog_vertex>\nvEye = mvPosition.xyz;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_pars_fragment>','#include <fog_pars_fragment>\nvarying vec3 vEye; uniform float uHaze;').replace('#include <fog_fragment>',`
   float rayLen=length(vEye);
   vec3 dir=normalize(vEye*mat3(viewMatrix));
   float density=0.0;
   for(int k=0;k<3;k++){
    vec3 loc=cameraPosition+dir*rayLen*(float(k)+0.5)/3.;
    density+=exp(-max(0.,loc.y)*.105)*(.81+.19*sin(loc.x*.13+loc.z*.063));
   }
   float optical=rayLen*fogDensity*(.34+uHaze*density*.28);
   float scatter=pow(max(0.,dot(dir,normalize(vec3(-45.,48.,37.)))),9.);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.+.23*scatter),1.-exp(-optical*optical));
  `)
 }
}

function loadCar(model,porsche){
 const obj=model.scene
 obj.updateMatrixWorld(true)
 const rolling=[],lamps=[],signals=[],parts=[]
 obj.traverse(n=>{
  if(!porsche&&/^wheel_..$/.test(n.name))rolling.push([n,n.rotation.x,.353])
  if(!n.isMesh)return
  n.castShadow=false;n.receiveShadow=true
  let m=n.material
  if(porsche&&/^930_(rim|tire)$/.test(m.name))parts.push(n)
  if(m.name==='glass'||m.name==='Glass_Gray'){
   m.transparent=true;m.opacity=.27;m.depthWrite=false;m.roughness=.08;m.metalness=.25
  }
  if(m.name==='paint'||m.name==='Body_Color'){
   n.material=new T.MeshPhysicalMaterial({color:porsche?0x948069:0xa4150b,metalness:.56,roughness:.245,clearcoat:1,clearcoatRoughness:.13})
  }
  if(m.name==='paint'||m.name==='Body_Color')paints.push(n.material)
  if(m.name==='material_0'||m.name==='black'){m.color.set(0x242426);m.roughness=.63}
  if(m.name==='coat')n.visible=false
  if(porsche&&m.name==='930_lights_refraction'){
   n.material=mat({color:0xd9e4ed,roughness:.16,metalness:.22,transparent:true,opacity:.32,depthWrite:false})
  }
  if(m.name==='Taillight_Glass'){
   n.material=m.clone();lamps.push(n.material);n.material.emissive.set(0xff1a04)
  }
 })
 for(const n of parts){
  const center=new T.Box3().setFromObject(n).getCenter(new V())
  const pivot=group();pivot.position.copy(center);obj.add(pivot);pivot.attach(n)
  rolling.push([pivot,0,-.343])
 }
 if(porsche){obj.rotation.y=PI;obj.scale.setScalar(.91);obj.position.set(0,.029,.17)}
 const shell=group();shell.add(obj);root.add(shell)
 for(const side of [-1,1]){
  if(porsche){
   const glass=mat({color:0xe6e5d7,metalness:.47,roughness:.21,emissive:0xffe6b3,emissiveIntensity:.13})
   const reflector=add(shell,new T.SphereGeometry(1,32,16),glass,side*.648,.758,-1.906)
   reflector.scale.set(.105,.108,.038);reflector.rotation.x=.37
   ;(shell.userData.frontLights??=[]).push(glass)
  }
 }
 fitPlates(shell,porsche?3:4)
 const rear=rigLamps(shell,porsche?3:4,porsche?4.3:4.55);lamps.push(...rear.brakes);signals.push(...rear.signals)
 rigWheel(shell,porsche?3:4)
 bodies.push(shell);wheels.push(rolling);stops.push(lamps);indicators.push(signals)
}
const headlamps=[]
for(const side of [-1,1]){
 const lamp=new T.SpotLight(0xffefcf,500,65,.4,.7,1.7)
 lamp.position.set(side*.68,.66,-1.96);lamp.target.position.set(side*1.35,-.32,-18)
 root.add(lamp,lamp.target);headlamps.push(lamp)
}
const ao=new T.CanvasTexture(surface(128,128,g=>{
 const r=g.createRadialGradient(64,64,5,64,64,64);r.addColorStop(0,'#000e');r.addColorStop(.63,'#000a');r.addColorStop(1,'#0000')
 g.fillStyle=r;g.fillRect(0,0,128,128)
}))
const shadow=add(root,new T.PlaneGeometry(3.45,6.8),new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false}),0,.043,0)
shadow.rotation.x=-PI/2
// Bound the cost of the shadow pass independently of the car's interior mesh.
const shadowOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,transparent:true,opacity:0})
for(const [width,height,length,y,z] of [[1.82,.64,4.12,.46,0],[1.41,.45,2.13,.97,.17]]){
 const o=add(root,cube,shadowOnly,0,y,z)
 o.castShadow=true;o.scale.set(width,height,length)
}

// Grid coordinates in metres. The same transform is used for pavement, vehicles and props.
const span=480,wrap=x=>x-span*Math.round(x/span)
const bend=x=>15*sin(tau*x/span)**3+4*sin(2*tau*x/span)**3
const hill=x=>2.35*sin(tau*x/span)**2+1.1*sin(3*PI*x/span)**2
function point(x,z,h=0){return alpinePoint(x,z,h,bend,hill)??new V(x+bend(z),hill(x)+hill(z)+h,z+bend(x))}
function avenue(axis,base,d,off=0,h=0){
 return axis?point(d,base+off,h):point(base+off,d,h)
}
const chunks=new Map(),templates=[],traffic=[],treeMeshes=[]
const treeBark=mat({map:imageMap('bark'),color:0x9a8b7b}),leaves=mat({map:imageMap('leaves'),alphaToCoverage:true,alphaTest:.35,side:T.DoubleSide,color:0x71915e})
const carAtlas=imageMap('cars');carAtlas.flipY=false
const trafficBody=mat({map:carAtlas,roughness:.48,metalness:.22})
const walls=villageWalls(tex)
const facades=[]
for(const tint of ['#cfb699','#e4dfce','#a19685','#d49a73','#bda48a','#d7ccbd']){
 const style=facades.length
 const facade=surface(1024,1024,g=>{
  g.fillStyle=tint;g.fillRect(0,0,1024,1024)
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   let x=i*256+64,y=j*341+60
   g.fillStyle='#22180e22';g.fillRect(x-13,y-12,166,256)
   g.fillStyle='#e2d7bf';g.fillRect(x-14,y-14,156,244)
   g.fillStyle='#302c28';g.fillRect(x-2,y-2,132,220)
   const glass=g.createLinearGradient(0,y,0,y+216)
   const closed=rand(style*39+i+13*j)>.68
   glass.addColorStop(0,closed?'#aca593':'#44515a');glass.addColorStop(1,closed?'#605442':'#17232b')
   g.fillStyle=glass;g.fillRect(x,y,128,216)
   if(closed)for(let k=4;k<216;k+=7){g.fillStyle='#15161654';g.fillRect(x,y+k,128,2)}
   g.fillStyle='#cbc5b7';g.fillRect(x+61,y,6,216);g.fillRect(x,y+54,128,7)
   g.fillStyle='#302a23aa';g.fillRect(x,y,128,12);g.fillRect(x,y,9,216)
   g.fillStyle='#241d164c';g.fillRect(x-17,y+227,174,16)
   g.fillStyle='#f0e2c9';g.fillRect(x-18,y+215,164,13)
   if(style%2===1)for(const edge of [x-60,x+142]){
    g.fillStyle=style===3?'#3f5046':'#655346';g.fillRect(edge,y,46,216)
    g.fillStyle='#1717155c';for(let k=7;k<216;k+=8)g.fillRect(edge,y+k,46,3)
   }
  }
  g.globalAlpha=.085;g.drawImage(grain,0,0,1024,1024)
 })
 const map=new T.CanvasTexture(facade);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 facades.push(mat({map,roughness:.88}))
}
const places=['IT · Amalfi','DE · Autobahn','DE · Landstraße','CH · Grimselpass','AT · Großglockner','IT · Bolzano','DE · Munich Ring Road','CH · Alpine journey · 50.4 km']
const labels=['Salerno','München','Füssen','Grimselpass','Heiligenblut','Bolzano','München Ring']
function region(ax,b,s){if(swiss(ax,b,s))return 7;if(ax&&b>=-total&&b<=0&&(s===alpineBase||s+span===alpineBase))return 2;return ((-s/span-1+b/span+ax*2)%7+7)%7}
function pbr(name){
 function part(key){
  const m=tex.load(asset(name+'_'+key+'.webp'))
  onUpgrade(async()=>{
   const sharp=await tex.loadAsync('./assets/'+name+'_'+key+'.webp')
   m.dispose();m.image=sharp.image;m.needsUpdate=true
  })
  m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8
  if(key==='Diffuse')m.colorSpace=T.SRGBColorSpace
  return m
 }
 return mat({map:part('Diffuse'),normalMap:part('nor_gl'),roughnessMap:part('Rough'),bumpMap:part('Displacement'),bumpScale:.035,side:T.DoubleSide})
}
const rock=pbr('rock_face'),snowMat=pbr('snow_02'),field=pbr('aerial_grass_rock')
const awning=mat({color:0x9d1c10,roughness:.36}),amber=mat({color:0xffae21}),windowGlass=mat({color:0x31475a,metalness:.63,roughness:.16})
const signs=new Map()
function lettering(line,sub,color){
 const key=line+sub
 if(!signs.has(key)){
  const map=new T.CanvasTexture(surface(768,256,g=>{
   g.fillStyle=color;g.fillRect(0,0,768,256)
   g.strokeStyle='#f0f3eb';g.lineWidth=7;g.strokeRect(10,10,748,236)
   g.textAlign='center';g.fillStyle='#f4f3e7';g.font='bold 83px Arial';g.fillText(line,384,112,702)
   g.font='bold 58px Arial';g.fillText(sub,384,203,699)
  }))
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  signs.set(key,mat({map,roughness:.52}))
 }
 return signs.get(key)
}
function amenities(box,id){
 const country=['SS 163','A 8','B 17','CH 6','B 107','SS 12','A 99'][id]
 const blue=id===3?'#165c39':id===0||id===5?'#15503e':'#184d89'
 for(const side of [1,-1]){
  const distance=side===1?396:84,x=side*(id===1||id===6?11.2:7.45)
  for(const a of [-1,1])box(steel,distance,x+a,1.51,.075,3.04,.075)
  box(lettering('↑  '+labels[id],country+'   ·   '+(id===6?'Autobahnring':id===1?'Rasthof':'P  200 m'),blue),distance,x,3,4.6,1.53,.1)
 }
 if(id===6){
  for(const side of [-1,1]){
   for(let d=104;d<380;d+=4){
    const x=side*9.7
    box(matConcrete,d,x,.64,.32,1.35,4.4)
    box(windowGlass,d,x,2.1,.14,1.62,4.4)
    box(steel,d,x,1.5,.29,3.04,.17)
    if(d%32===8){
     const floors=1+floor(rand(d+side)*4)
     for(let level=0;level<floors;level++)box(facades[d%5],d,side*46,4.4+level*9.3,18,9.3,22)
    }
   }
   const gantry=side>0?175:310
   box(steel,gantry,side*8.9,3.5,.33,7,.35)
   box(steel,gantry,side*5,6.85,8,.3,.34)
   box(lettering('↑  A 99    Ring','München    ↗','#174988'),gantry,side*4.3,6.4,6.6,1.92,.49)
  }
  return
 }
 if(id===5||id===3)return
 const x=id===1?17:13
 const stop=id===0?'AREA DI SERVIZIO':id===4?'RASTSTATION':'RASTHOF'
 const slab=matConcrete
 for(let d=204;d<=276;d+=4)box(slab,d,x+3,-.08,2*x-3,.17,5.1)
 for(const dir of [-1,1]){
  for(let i=0;i<5;i++)box(paint,240+dir*(18+i*3),x+2,.065,5.2,.03,.095)
 }
 box(black,240,x,4.79,11.8,.28,23)
 box(awning,240,x,5.11,12,.48,23.2)
 box(amber,240,x,4.88,12.05,.075,23.26)
 box(light,240,x,4.615,11.6,.062,22.9)
 for(const n of [-1,1]){
  const d=240+n*6.6
  box(steel,d,x,2.4,.48,4.8,.48)
  box(post,d,x,.19,1.46,.32,5.3)
  for(const off of [-1.6,1.6]){
   box(awning,d+off,x,.94,.84,1.2,.76)
   box(post,d+off,x,1.81,.88,.62,.78)
   box(black,d+off,x,1.83,.91,.35,.72)
   box(amber,d+off,x,2.16,.94,.12,.87)
  }
 }
 box(post,240,x+11,2,8,4,26)
 box(windowGlass,240,x+6.92,1.69,.13,2.8,24)
 for(let n=-11;n<=11;n+=2)box(steel,240+n,x+6.8,1.62,.12,3,.12)
 box(awning,240,x+11,4.11,9,.44,27)
 box(post,262,x-4,3.72,.44,7.44,.45)
 box(lettering(stop,'P   •   WC   •   24 h','#932a1b'),262,x-4,7,5.1,1.7,.3)
 box(lettering('E5    1.79','DIESEL   1.69','#24323a'),262,x-4,5.41,3.3,1.35,.27)
}
const matConcrete=mat({map:asphaltMap,color:0x9b9b99,roughness:.9})
for(const material of [rock,snowMat,field,tar,treeBark,leaves,paint,sea.material,...facades])heightFog(material)

const skyUniforms={
 src:{value:null},dest:{value:null},fade:{value:1},gain:{value:1},mist:{value:new T.Color()},veil:{value:0}
}
const dome=add(scene,new T.SphereGeometry(880,40,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:skyUniforms,
 vertexShader:`varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D src,dest;uniform float fade,gain,veil;uniform vec3 mist;
 varying vec3 ray;
 void main(){
  vec3 dir=normalize(ray);
  vec2 st=vec2(atan(dir.z,dir.x)*.15915494+.5,asin(dir.y)*.31830988+.5);
  vec3 col=texture2D(dest,st).rgb;
  if(fade<1.)col=mix(texture2D(src,st).rgb,col,fade);
  col*=gain;
  float dusk=exp(-pow((gain-.51)*3.9,2.))*exp(-abs(dir.y)*3.);
  col=col*mix(vec3(1.),vec3(1.38,.8,.58),dusk)+vec3(.15,.048,.019)*dusk;
  float horizon=exp(-max(0.,dir.y+.018)*14.);
  col=mix(col,mist,min(.98,horizon*.52+veil));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
}))
dome.receiveShadow=false;dome.renderOrder=100
let jumpSky=false
const skies={}
const loadSky=panoramaLibrary(renderer,tex,hdr,skies)
function panorama(p,dt,day){
 dome.position.copy(p)
 const u=skyUniforms,id=window.region3
 const name=id===7?skyFor(stage(-d)):id===0?'coastal_rocks':id===3?'snow_field':id===4?'alps4':'kloppenheim_06'
 const upcoming=id===7?stage(-d-sign*350):null
 const preload=skyFor(upcoming)
 loadSky(name,env,u,preload)
 const next=skies[name]||u.dest.value||env
 if(u.dest.value!==next){
  u.src.value=u.dest.value||env;u.dest.value=next;u.fade.value=u.src.value===env||jumpSky?1:0;jumpSky=false
 }
 u.fade.value=min(1,u.fade.value+dt*(id===7?.18:.32))
 reflectSky(u.dest.value,t)
 u.gain.value=(.047+(id===7?1.23:.84)*day)*(1-.4*rain)
 u.mist.value.copy(scene.fog.color);u.veil.value=weatherMode===3?.58:.03+rain*.21
}
const pavement=mat({map:imageMap('paving'),normalMap:imageMap('paving_n',true),color:0x9f9e98,side:T.DoubleSide})
const curb=mat({map:asphaltMap,color:0xbbbab2,side:T.DoubleSide})
const gutter=mat({color:0x424340,roughness:.89,side:T.DoubleSide})
const gravel=mat({map:asphaltMap,color:0x95877a,side:T.DoubleSide})
const repairMap=repairs()
const rainAmount={value:0},flakes={value:0}
// Keep the same shader at tunnel entrances. Reject inactive lamps and
// out-of-range fragments before evaluating the physical lighting terms.
const localLights=T.ShaderChunk.lights_fragment_begin.replace(
 /((pointLight|spotLight) = \2s\[ i \];)([\s\S]*?RE_Direct\( directLight,[^;]*;)/g,
 (_,assign,name,body)=>assign+`{
   vec3 delta=${name}.position-geometryPosition;
   if(any(greaterThan(${name}.color,vec3(0.))) && (${name}.distance<=0. || dot(delta,delta)<${name}.distance*${name}.distance)){
    ${body}
   }
  }`)
function detail(m,tag,code){
 const fog=m.onBeforeCompile
 m.customProgramCacheKey=()=>tag
 m.onBeforeCompile=(shader,r)=>{
  fog(shader,r)
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',localLights)
  shader.uniforms.uDetail={value:asphaltMap}
  shader.uniforms.uSoil={value:grassMap}
  if(tag==='road'){
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.1*edgeDust-.09*tracks-.24*uRain*smoothstep(.22,.38,patches),.105,1.);
   `)
  }
  shader.uniforms.uPatch={value:repairMap}
  shader.uniforms.uRain=rainAmount
  shader.uniforms.uSnow=flakes
  shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position;')
  shader.fragmentShader='varying vec3 localPos; uniform sampler2D uDetail,uPatch,uSoil; uniform float uRain,uSnow;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+code)
 }
}
detail(tar,'road',`
 vec2 metres=vMapUv*8.;
 vec3 grain=texture2D(uDetail,vMapUv*4.6).rgb;
 float luma=dot(diffuseColor.rgb,vec3(.3,.55,.15));
 float wear=texture2D(uDetail,metres*vec2(.28,.025)).r;
 float rut=abs(mod(metres.x+.095*(wear-.28),1.82)-.91);
 float tracks=1.-smoothstep(.075,.46,rut+(wear-.2)*.34);
 float patches=texture2D(uDetail,localPos.xz*vec2(.048,.011)).g;
 float shoulder=abs(metres.x)-.46*(patches-.2)-.14*(grain.g-.21);
 float edgeDust=smoothstep(3.21,4.10,shoulder)*(1.-smoothstep(4.12,4.43,shoulder))+smoothstep(7.21,8.10,shoulder);
 float repair=texture2D(uPatch,vec2(.5+metres.x/16.,localPos.z/128.+localPos.x/131.)).r;
 float lineOffset=abs(abs(metres.x)-3.08+(wear-.2)*.11);
 float seam=1.-smoothstep(.005,.033+fwidth(lineOffset),lineOffset);
 diffuseColor.rgb=mix(vec3(luma*.96,luma,luma*1.02),vec3(.054)+grain*.32,.26);
 diffuseColor.rgb*=.71+.62*patches;
 diffuseColor.rgb+=edgeDust*vec3(.021,.017,.013);
 diffuseColor.rgb*=.89+wear*.5-tracks*(.19+.23*uRain);
 diffuseColor.rgb*=repair*(1.-seam*.41*clamp(.05/max(.0001,fwidth(lineOffset)),0.,1.));
 float oldLayer=smoothstep(.22,.38,patches+.27*wear);
 diffuseColor.rgb*=mix(vec3(1.02,1.01,.99),vec3(.82,.84,.86),oldLayer);
 diffuseColor.rgb*=mix(vec3(.84,.87,.9),vec3(1.09,1.08,1.04),smoothstep(.06,.45,patches));
 diffuseColor.rgb+=edgeDust*grain*vec3(.16,.131,.09);
 diffuseColor.rgb*=.69+1.01*grain.r;
 diffuseColor.rgb+=vec3(.024,.022,.018)*smoothstep(.25,.55,grain.g)*edgeDust;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.56,.58),uSnow*(.21+.53*edgeDust)*(1.-tracks));
`)
heightFog(gravel)
detail(gravel,'shoulder',`
 vec2 world=localPos.xz;
 float bits=texture2D(uDetail,world*.79).r;
 float soil=texture2D(uSoil,world*.31).g;
 float rim=fract(abs(vMapUv.x)*2.-.74);
 vec3 stones=vec3(.21,.173,.137)*(.31+bits*2.35);
 diffuseColor.rgb=mix(stones,vec3(.094,.108,.048)*(.39+1.6*soil),smoothstep(.22,.39,rim+soil*.21+bits*.12));
`)
detail(paint,'markings',`
 float chip=texture2D(uDetail,vMapUv*4.).r;
 float scuff=texture2D(uDetail,vMapUv*vec2(1.8,.4)).g;
 diffuseColor.rgb=diffuse*mix(.13,.84,smoothstep(.097,.365,chip+scuff*.22))*(.69+.67*scuff);
`)
paint.map=asphaltMap
detail(leaves,'canopy',`
 float leafHeight=smoothstep(.7,8.,localPos.y);
 diffuseColor.rgb*=mix(vec3(.22,.31,.21),vec3(1.12,1.04,.82),leafHeight);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.63,.66),uSnow*leafHeight*.7);
`)
detail(rock,'cliffs',`
 float patina=texture2D(uDetail,vMapUv*.16).r;
 float high=smoothstep(9.,34.,localPos.y+patina*12.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.58)*(.67+patina);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.79,.8),high*uSnow*.95);
`)
detail(field,'verge',`
 vec3 organic=texture2D(uSoil,localPos.xz*.19).rgb;
 float soil=texture2D(uDetail,localPos.xz*.053).r;
 float cover=texture2D(uSoil,localPos.xz*.071).g;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.175,.094)*(.44+organic.r),smoothstep(.23,.41,soil+.49*cover)*.55);
 diffuseColor.rgb*=.55+1.35*texture2D(uDetail,localPos.xz*.19).g;
 diffuseColor.rgb*=vec3(.42,.64,.34)*(.52+organic)*(.73+.91*texture2D(uDetail,localPos.xz*.043).g);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.7,.74),.65*uSnow);
`)
heightFog(walls.material)
detail(walls.material,'windows',`
 float floorY=fract(vMapUv.y*2.);
 float occlusion=smoothstep(.01,.21,floorY)*(1.-smoothstep(.88,1.,floorY));
 diffuseColor.rgb*=.57+.43*occlusion;
`)
const roof=mat({map:asphaltMap,color:0x713926,side:T.DoubleSide}),trim=mat({color:0xb8ac93})
detail(roof,'tile',`
 vec2 tile=localPos.zy*vec2(38.,22.);
 float row=floor(tile.y);
 float joint=fract(tile.x+.5*mod(row,2.));
 diffuseColor.rgb*=.64+.31*smoothstep(0.,.16,fract(tile.y))+.19*sin(6.283*joint);
`)
const gable=new T.BufferGeometry()
gable.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,0,.5,-.5,-.5,0,.5,.5,0,.5,0,.5,.5],3))
gable.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,0,0,1,1,1,.5,1],2))
gable.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4])
gable.computeVertexNormals()
// The same tree placement drives each level of detail.
const groves=[],belt=createTreeBelt(scene,tex)
const lastEye=new V(Infinity,0,0)
const up=new V(0,1,0)
function initWoodland(){
 for(let kind=0;kind<4;kind++)for(let level=0;level<3;level++){
  const group=treeMeshes[kind+level*4].map(([geometry,m])=>{
  const mesh=new T.InstancedMesh(geometry,m,512)
   mesh.castShadow=level<2;mesh.receiveShadow=level<2;mesh.frustumCulled=false
   mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.setColorAt(0,new T.Color());scene.add(mesh);return mesh
  })
  groves.push(group)
 }
}
const tint=new T.Color()
function woodland(p,dir){
 if(p.distanceToSquared(lastEye)<1.9&&abs(turn)<.45&&woodland.looking===window.freelook)return
 woodland.looking=window.freelook
 lastEye.copy(p)
 belt(chunks,p,dir,scaleFactor,1-moon)
 for(const pair of groves)for(const mesh of pair)mesh.count=0
 for(const block of chunks.values()){
  if(!block.visible)continue
  for(const item of block.userData.trees){
   const dx=item.x-p.x,dz=item.z-p.z,depth=dx*dir.x+dz*dir.z
   const rr=dx*dx+dz*dz
   if(depth< -55||block.userData.stands&&rr>(5200+2800*item.hue)*scaleFactor||rr>13800*scaleFactor||(!window.freelook&&abs(depth)>14&&depth*depth*3.4<rr)||item.low&&rr>2400)continue
   const lod=item.low?2:rr<36*scaleFactor?0:rr<315*scaleFactor?1:2
   if(rr>4900&&item.hue<.89&&!block.userData.stands)continue
   const pair=groves[item.kind*3+lod]
   if(pair[0].count===512)continue
   tint.setRGB(item.hue,1,.8+item.hue*.16)
   for(const mesh of pair){
    mesh.setMatrixAt(mesh.count,item.matrix);mesh.setColorAt(mesh.count,tint);mesh.count++
   }
  }
 }
 for(const pair of groves)for(const mesh of pair){
  mesh.visible=mesh.count>0
  if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
}
function* section(axis,base,start){
 const block=group(),batches=new Map(),temp=new T.Object3D()
 block.userData.trees=[]
 const at=(d,x,y=0)=>avenue(axis,base,start+d,x,y)
 const seed=axis*91+base*.32+start*.85
 const id=region(axis,base,start),town=id===5,city=town&&abs(start/span)%2===0
 const scenic=id===7?stage(-start-1):null
 const coast=id===0,wide=id===1||id===6||scenic?.motorway,mountain=id===3||id===4
 const edge=wide?8.35:4.35
 function instance(geo,m,pos,sx,sy,sz,a=0){
  if(!batches.has(m))batches.set(m,new Map())
  const byGeo=batches.get(m)
  if(!byGeo.has(geo))byGeo.set(geo,[])
  temp.position.copy(pos);temp.scale.set(sx,sy,sz);temp.rotation.set(0,a,0);temp.updateMatrix()
  byGeo.get(geo).push(temp.matrix.clone())
 }
 function box(m,d,x,y,w,h,l){
  const dir=at(d+.1,x).sub(at(d-.1,x))
  const center=at(d,x,y),yaw=Math.atan2(dir.x,dir.z)
  if(id===7&&l>3&&l<5){
   const tilt=-Math.atan2(dir.y,Math.hypot(dir.x,dir.z))
   temp.position.copy(center);temp.scale.set(w,h,l*Math.max(1,dir.length()*5))
   temp.rotation.set(tilt,yaw,0,'YXZ');temp.updateMatrix()
   if(!batches.has(m))batches.set(m,new Map([[cube,[]]]))
   if(!batches.get(m).has(cube))batches.get(m).set(cube,[])
   batches.get(m).get(cube).push(temp.matrix.clone())
  }else instance(cube,m,center,w,h,l,yaw)
 }
 function strip(m,left,right,dy,drop=0,skip=0,dashed=false){
  const verts=[],uv=[],indices=[]
  for(let d=skip;d<=span-skip;d+=2){
   let i=verts.length/3
   for(const x of [left,right]){
    const p=at(d,x,dy+(x===right?drop:0)-hill(x))
    verts.push(...p.toArray());uv.push(x/8,(d+start%2400)/8)
   }
   if(d>skip&&(!dashed||d%12<4))indices.push(i-2,i,i-1,i-1,i,i+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals();geo.userData.own=true
  add(block,geo,m)
 }
 strip(tar,-edge,edge,axis?.003:.006)
 yield
 // Edge stripes continue across joins except at actual side-road junctions.
 const junctionGap=scenic&&!exitAt(start)&&!exitAt(start+span)?0:10
 for(const x of [1-edge,edge-1.11])strip(paint,x,x+.115,.019,0,junctionGap)
 if(wide){
  for(const x of [-3.76,3.65])strip(paint,x,x+.11,.019,0,12,true)
  for(let n=18;n<span-16;n+=4){
   box(steel,n,0,.39,.14,.81,.14);box(steel,n+2,0,.76,.26,.27,4.35)
  }
 }else strip(paint,-.067,.067,.02,0,junctionGap,true)
 if(id===7){
  for(const side of [-1,1]){
   if(scenic.village){
    strip(gutter,side*3.89,side*4.09,.011,0,12)
    strip(curb,side*4.09,side*4.17,.011,.13,12)
    strip(pavement,side*4.17,side*6.09,.141,-.026,12)
    strip(curb,side*6.09,side*6.15,.115,-.23,12)
   }else strip(gravel,side*(edge-.45),side*(edge+.24),.009,-.071,2)
  }
  yield* streamAlps({start,block,at,instance,box,cube,field,rock,snowMat,light,lettering,facades,roof,gable,sea,walls,tufts:true})
 }else{
 amenities(box,id)
 for(const sign of [-1,1]){
  const cliff=coast&&sign<0
  const ground=id===3?snowMat:field
  if(town){
   strip(gutter,(edge-.37)*sign,edge*sign,.011,0,10)
   strip(curb,edge*sign,(edge+.065)*sign,.011,.147,10)
   strip(pavement,(edge+.065)*sign,12*sign,.158,-.038,10)
  }else{
   strip(gravel,(edge-.04)*sign,(edge+.64)*sign,-.007,-.04,10)
   strip(ground,(edge+.63)*sign,(edge+2)*sign,-.048,-.05,10)
  }
  strip(ground,(edge+2)*sign,25*sign,-.098,cliff?-14:0,10)
  if(!cliff&&!(axis&&base>=-total&&base<=0&&(start===alpineBase||start+span===alpineBase)))strip(ground,25*sign,180*sign,-.098,-.55,32)
  if(mountain||coast&&sign>0){
   const geo=new T.PlaneGeometry(408,1,136,18),pos=geo.attributes.position
   for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)+240,v=pos.getY(i)+.5
    const lift=(.61+.23*sin(u*.046+sign)+.12*sin(u*.127)+rand(i)*.10)*smooth((min(u,480-u)-36)/60)
    const height=(mountain?(sign===1?52:24):21)*lift
    const p=at(u,sign*((mountain?12:34)+v*40+rand(i)*3+3.1*sin(u*.062+v*6)),v*height-2.6)
    pos.setXYZ(i,p.x,p.y,p.z)
   }
   geo.attributes.uv.array.forEach((v,i,a)=>a[i]=v*(i%2?5:34))
   geo.computeVertexNormals();geo.userData.own=true
   add(block,geo,rock).castShadow=true
  }
  for(let d=10;d<span-9;d+=4){
   if(d%64===10)yield
   let r=rand(d+seed+sign*37)
   if(!town&&id!==3&&sign>0&&d>196&&d<284)continue
   if(cliff){
    box(steel,d,-4.84,.39,.11,.84,.12)
    box(steel,d+2,-4.84,.71,.12,.19,4.32)
   }else if(!town&&d%12===2){
    box(post,d,(edge+.42)*sign,.38,.12,.75,.12);box(black,d,(edge+.42)*sign,.61,.135,.16,.135)
   }
   if(!cliff){
    for(let j=0;j<(town?1:3);j++){
     let x=sign*(edge+2.55+j*6.9+rand(d+j+seed)*4.7),v=d+rand(d+j+seed+8)*3
     if(town){if(d%20!==2)continue;x=sign*6.1}
     else if(d%8!==2&&j!==0||r<.38&&j===0||j===2&&r<.47)continue
     if(v<abs(x)+10||v>span-abs(x)-10)continue
     const kind=floor(rand(d+j+81)*4),scale=town?.71:.55+rand(seed+d+j)*1.31
     const pos=at(v,x,-hill(x)-(town?0:.24))
     temp.position.copy(pos);temp.scale.set(scale,scale*(.86+.36*r),scale)
     temp.rotation.set(0,7*r,0);temp.updateMatrix()
     block.userData.trees.push({x:pos.x,z:pos.z,kind,matrix:temp.matrix.clone(),hue:.75+.51*rand(d-j*4+seed)})
     if(!town&&j===0&&d%8===2){
      for(let n=0;n<2;n++){
       const off=sign*(edge+.98+n*.43),q=at(v+n*.97,off,-hill(off)-.17)
       temp.position.copy(q);temp.scale.set(.27,.088+r*.088,.32)
       temp.updateMatrix()
       block.userData.trees.push({x:q.x,z:q.z,kind,matrix:temp.matrix.clone(),low:true,hue:.75+r*.4})
      }
     }
    }
   }
   if(town&&d%20===10&&d>=30&&d<=450){
    const type=floor(6*rand(51+d+sign+seed))
    const levels=1+floor(r*(city?3:2))
    const length=13+rand(73+d)*3,offset=17.8+1.1*rand(d+seed)
    // Keep details on the same local axis as the entrance.
    const facing=at(d+.1,0).sub(at(d-.1,0))
    const yaw=Math.atan2(facing.x,facing.z)
    const center=at(d,sign*offset,-hill(offset))
    function part(m,x,y,z,w,h,l,geo=cube){
     const pos=new V(sign*x,y,z).applyAxisAngle(up,yaw).add(center)
     instance(geo,m,pos,w,h,l,yaw)
    }
    const height=3.7+levels*9.3
    part(trim,0,1.35,0,12,4.7,length)
    part(windowGlass,-6.02,1.58,0,.1,2.95,length*.89)
    for(let n=-3;n<=3;n++)part(steel,-6.13,1.61,n*length*.145,.18,3.2,.12)
    part(black,-6.11,3.27,0,.28,.59,length)
    part(type%2?awning:windowGlass,-6.58,2.95,0,1.34,.16,length*.78)
    for(let n=0;n<levels;n++){
     part(facades[type],0,8.35+n*9.3,0,12,9.3,length)
     part(trim,0,3.74+n*9.3,0,12.27,.23,length+.23)
     if(type%3===0)for(let floor=0;floor<3;floor++){
      const y=3.7+n*9.3+floor*3.1
      part(trim,-6.57,y,0,1.33,.16,length*.55)
      for(const h of [.46,.91])part(steel,-7.2,y+h,0,.055,.065,length*.55)
      for(let j=-4;j<=4;j++)part(steel,-7.2,y+.46,j*length*.068,.055,.93,.055)
     }
    }
    part(trim,0,height,0,12.55,.33,length+.45)
    if(type<4){
     part(roof,0,height,0,13,6.6,length+.6,gable)
     part(trim,2.1,height+2.55,-4,.71,2.7,.76)
    }else part(steel,0,height+.49,0,9,.68,length-4)
   }
   if(sign===1&&d%36===10&&d>19&&d<460){
    box(steel,d,edge+.69,3.35,.105,6.7,.105);box(steel,d,edge-.2,6.67,1.9,.095,.095)
    box(light,d,edge-1.15,6.59,.66,.095,.29)
   }
  }
  const stop=(axis?sign<0:sign>0)?13:span-13
  box(steel,stop,sign*(edge+.33),1.85,.095,3.7,.095)
  box(black,stop,sign*(edge+.33),3.28,.45,1.09,.32)
  box(axis?green:red,stop,sign*(edge+.33),3.57,.23,.23,.34)
  box(axis?red:green,stop,sign*(edge+.33),3,.23,.23,.34)
 }
 }
 for(const [m,meshes] of batches)for(const [geo,matrices] of meshes){
  yield
  const o=new T.InstancedMesh(geo,m,matrices.length)
  matrices.forEach((v,i)=>o.setMatrixAt(i,v))
  o.castShadow=m===walls.material||geo===gable||geo===cube||geo.attributes.position.count>2400;o.receiveShadow=true;block.add(o)
 }
 // Static segments never change in their local coordinates.
 block.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false})
 scene.add(block);return block
}
let axis=0,base=alpineBase,d=-24,sign=-1,choice=0,corner=null
let lastDistance=0,lastTime=0,boom=1,heading=new V(0,0,-1),size=''
let env,evening,loaded=false
let locationKey='',pending=[],building=null
function loadChunks(){
 const s=floor(d/span)*span
 const current=region(axis,base,s)
 const key=[axis,base,s].join(':')
 if(key!==locationKey){
  locationKey=key
  $('place').textContent=current===7?stage(-d).code+' · '+stage(-d).title:places[current];window.region3=current
  const queue=[[axis,base,s]]
  for(const j of sign<0?[s,s+span]:[s+span,s]){
   queue.push([axis,base,j===s?s-span:s+span])
   if(axis||base!==alpineBase||exitAt(j))queue.push([1-axis,j,base-span],[1-axis,j,base])
  }
  building=null
  pending=queue.filter(args=>!chunks.has(args.join(':')))
  const wanted=new Set(queue.map(args=>args.join(':')))
  for(const [k,obj] of chunks){
   obj.visible=wanted.has(k)
   obj.userData.touched=obj.visible?t:-1
  }
  lastEye.x=Infinity
 }
 if(pending.length){
  const args=pending[0],urgent=args.join(':')===key
  if(!building)building=section(...args)
  const deadline=performance.now()+1.35
  // Only a teleport needs the current road synchronously. Prepare everything
  // beyond it across several frames while the approach is still out of view.
  do{
   const next=building.next()
   if(!next.done)continue
   const block=next.value
   block.userData.road=args;block.userData.touched=t
   chunks.set(args.join(':'),block);lastEye.x=Infinity
   pending.shift();building=null;break
  }while(urgent||performance.now()<deadline)
 }
 // Retain a small backtracking cache, release only one section per frame.
 for(const block of chunks.values()){
  const [a,b,start]=block.userData.road
  const gap=a===axis?Math.max(0,start-d,d-start-span):Math.abs(b-d)
  const behind=sign*(a===axis?start+span*.5-d:b-d)<0
  const limit=behind&&!corner?(outside?18:136):current===7&&a===axis?395:210
  const show=block.userData.touched!==-1&&gap<limit&&(a===axis?b===base:Math.abs(start+span*.5-base)<span)
  if(block.visible!==show){block.visible=show;lastEye.x=Infinity}
 }
 if(chunks.size>11){
  let expired
  for(const entry of chunks)if(entry[1].userData.touched===-1&&(!expired||entry[1].userData.touched<expired[1].userData.touched))expired=entry
  if(expired){
   const [key,obj]=expired
   scene.remove(obj);obj.traverse(n=>{if(n.isInstancedMesh)n.dispose();if(n.geometry?.userData.own)n.geometry.dispose()})
   chunks.delete(key)
  }
 }
}
function nextCrossing(){
 let j=sign>0?(floor(d/span)+1)*span:(Math.ceil(d/span)-1)*span
 if(!axis&&base===alpineBase)while(!exitAt(j))j+=sign*span
 return j
}
const crowd=createTraffic()
let signalStart=0,previousPulse=0
function selectTurn(dir){
 if(corner)return
 choice=choice===dir?0:dir
 signalStart=t;previousPulse=0
 $('goLeft').classList.toggle('active',choice<0);$('goRight').classList.toggle('active',choice>0)
}
$('goLeft').onclick=()=>selectTurn(-1);$('goRight').onclick=()=>selectTurn(1)
addEventListener('keydown',e=>{if(!menu.open&&!e.repeat&&['KeyQ','KeyE'].includes(e.code))selectTurn(e.code==='KeyQ'?-1:1)})
function pose(offset=0){
 return avenue(axis,base,d+offset*sign,lane*sign*(axis?1:-1))
}
function move(ds,dt){
 const crossing=nextCrossing(),gap=abs(d-crossing)
 const stop=window.region3!==7&&((t%24<12)!==!!axis)
 const safeSpeed=Math.sqrt((10-choice*lane)*(4.3-1.6*snow-.65*rain)*chassis[car].grip)*3.6
 window.turnLimit=corner?safeSpeed:choice?Math.sqrt(safeSpeed**2+2*3.1*max(0,gap-18)*3.6**2):Infinity
 window.cruiseCap=min(window.turnLimit,stop&&!corner&&gap>11&&gap<110?Math.sqrt(5*max(0,gap-12))*3.6:120)
 if(auto&&stop&&!corner&&gap>10&&gap-ds<14){ds=max(0,gap-13);speed=0;window.cruiseCap=0}
 if(choice&&!corner&&ds>=0&&gap<10+ds){
  ds=max(0,ds-gap+10)
  d=crossing-sign*10
  const exit=sign*choice*(axis?1:-1)
  const target=avenue(1-axis,crossing,base+exit*10,lane*exit*(axis?-1:1))
  const start=pose(),radius=10-choice*lane
  const into=pose(1).sub(start).normalize(),out=new V(axis?0:exit,0,axis?exit:0)
  const curve=new T.CubicBezierCurve3(start,start.clone().addScaledVector(into,.56*radius),target.clone().addScaledVector(out,-.56*radius),target)
  corner={u:0,curve,exit,crossing,lane}
  motion.slip=motion.yawRate=0
 }
 if(corner){
  const j=corner;j.u=min(1,max(0,j.u+ds/j.curve.getLength()))
  lane=j.lane
  motion.curve=choice/(10-choice*lane)
  heading.copy(j.curve.getTangentAt(j.u))
  const p=j.curve.getPointAt(j.u)
  if(j.u===1){
   axis=1-axis;sign=j.exit;d=base+sign*10;base=j.crossing;corner=null;selectTurn(0)
  }else if(!j.u&&ds<0)corner=null // Backed out of the junction again.
  return p
 }
 if(window.region3===7&&ds)ds*=4/pose(2).distanceTo(pose(-2))
 if(ds<0&&window.region3===7&&!axis){
  // There is no road behind the first metre of a drive.
  const room=sign<0?-6-d:d+total-6
  if(-ds>room){ds=-max(0,room);speed=0}
 }
 d+=sign*ds
 const dir=pose(2).sub(pose(-2)).normalize()
 motion.curve=pose(6).sub(pose(-2)).normalize().dot(new V(-dir.z,0,dir.x))*.5
 heading.lerp(dir,1-Math.exp(-dt*12)).normalize()
 return pose()
}
let face=0
function reflection(p){
 if(!outside||pending.length||t-probeTime<2.8)return
 if(face===0){
  probe.position.copy(p);probe.position.y+=1.3
  probe.coordinateSystem=renderer.coordinateSystem
  probe.updateCoordinateSystem();probe.updateMatrixWorld()
 }
 const active=bodies[car-3],seated=driver.seat.visible
 active.visible=false;shadow.visible=false;driver.seat.visible=false
 renderer.shadowMap.autoUpdate=false
 probeTarget.texture.mipmapsAutoUpdate=face===5
 renderer.setRenderTarget(probeTarget,face)
 renderer.render(scene,probe.children[face])
 renderer.setRenderTarget(null)
 renderer.shadowMap.autoUpdate=true
 active.visible=true;shadow.visible=true;driver.seat.visible=seated
 if(++face===6){
  probeTarget.texture.needsPMREMUpdate=true
  face=0;probeTime=t
  for(const body of paints){
   if(!body.envMap){body.envMap=probeTarget.texture;body.needsUpdate=true}
   body.envMapIntensity=.86
  }
 }
}
const clipMatrix=new T.Matrix4(),localClip=new T.Matrix4(),clipPlanes=new T.Frustum(),culled=[]
function clipCabin(camera,body){
 culled.length=0
 camera.updateMatrixWorld();body.updateWorldMatrix(true,true)
 clipMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 body.traverseVisible(obj=>{
  if(!obj.isMesh||obj.children.length||obj.isSkinnedMesh||obj.morphTargetInfluences||obj.isInstancedMesh)return
  const g=obj.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  localClip.multiplyMatrices(clipMatrix,obj.matrixWorld)
  clipPlanes.setFromProjectionMatrix(localClip)
  if(!clipPlanes.intersectsBox(g.boundingBox)){obj.visible=false;culled.push(obj)}
 })
 return culled
}
// In cars with a far wheel the driver leans forward and the camera goes along, in metres.
const LEAN={11:.17,20:.19,35:.18}
// Right rear eye points in body coordinates, forward of the rear headrests.
const rearSeats={
 3:[.21,1.14,.86],5:[.35,1.37,1.07],6:[.35,1.19,.96],8:[.29,1.27,.94],
 10:[.27,1.09,.97],12:[.27,1.16,.83],14:[.3,1.1,.94],15:[.35,1.68,1.15],
 17:[.28,1.08,.72],18:[.27,1.07,.97],20:[.37,1.07,.93],21:[.31,1.13,.91],
 22:[.26,1.15,.62],24:[.32,1.15,1.02],25:[.31,1.04,.98],26:[.25,1.05,.65],
 27:[.29,1.11,.88],29:[.27,1.04,.81],31:[.32,1.31,.76],32:[.33,1.12,.73],
 35:[.37,1.08,.97],36:[.14,1.19,.80]
}
function render3(){
 if(!loaded||car<3)return false
 adaptQuality()
 if(size!==W+'x'+H){
  size=W+'x'+H;renderer.setPixelRatio(scaleFactor*min(1.25,devicePixelRatio,Math.sqrt(1720000/(W*H))));renderer.setSize(W,H,false)
  camera.aspect=W/H;camera.fov=W<H?72:54;camera.updateProjectionMatrix()
 }
 let dt=min(.25,max(0,t-lastTime)),ds=dist-lastDistance
 lastDistance=dist;lastTime=t
 let p
 const steps=max(1,Math.ceil(abs(ds)/1.5))
 for(let i=0;i<steps;i++)p=move(ds/steps,dt/steps)
 const pulse=choice&&((t-signalStart)%.8)<.4?choice:0
 if(pulse!==previousPulse){driveSound.relay(!!pulse);previousPulse=pulse}
 loadChunks();woodland(p,heading)
 const highway=window.region3===1||window.region3===6||window.region3===7&&stage(-d).motorway
 window.laneAim=highway?5.42:1.75
 const merge=smooth((abs(wrap(d))-15)/90)
 window.laneBounds=highway?[1.38,2.85+3.52*merge]:[-2.85,2.85]
 if(highway)window.laneAim=1.75+3.67*smooth((abs(wrap(d))-30)/80)
 const alpine=window.region3===7?stage(-d):null
 if(!highway&&alpine){
  // The kerb or rail is at 4 metres.
  window.laneBounds=[-3.15,3.15]
 }
 window.roadEdge=highway||alpine&&(alpine.bridge||alpine.lake||alpine.pass||alpine.tunnel||alpine.id===7)?'rail':'verge'
 // Water to be heard beside the road: the sea, a lake, a stream under a bridge.
 window.waterside=alpine?alpine.coast?1:alpine.lake?.7:alpine.bridge?.35:0:0
 const wreck=auto&&crowd.obstacle(lane)
 if(wreck){
  // Steer around a wreck on the free side, slowly.
  if(Math.abs(wreck.lane-window.laneAim)<1.75)window.laneAim=wreck.lane>0?Math.max(window.laneBounds[0],wreck.lane-2.2):Math.min(window.laneBounds[1],wreck.lane+2.2)
  window.cruiseCap=min(window.cruiseCap,18+Math.max(0,wreck.gap-14)*1.1)
 }
 const bore=alpine?.tunnel?smooth((142-abs(abs(d%span)-240))/24):0
 window.underCover=bore
 // Read ahead to brake for the approaching bend, rather than holding cruise RPM.
 const ahead=pose(46).sub(pose(15)).normalize()
 const curvature=Math.abs(ahead.x*heading.z-ahead.z*heading.x)/30
 const target=alpine?.village?47:bore>.1?61:highway?109:alpine?.pass?69:alpine?.coast?75:87
 const grade=ahead.y*136
 window.gradeSlope=heading.y
 window.roadSpeed=Math.max(32,Math.min(target-grade-8*rain-12*snow,3.6*Math.sqrt((3.45-1.1*snow-.48*rain)/Math.max(curvature,.0001))))
 window.snowLevel=alpine?(alpine.pass&&!alpine.region.dry?.68:0):window.region3===3?1:window.region3===4?.36:0
 const index=car-3
 bodies[index].userData.steer?.(turn)
 driver.update(bodies[index],car,turn,boom<.5&&!passenger)
 const yaw=Math.atan2(-heading.x,-heading.z),pitch=Math.asin(heading.y)
 root.position.copy(p);root.rotation.set(pitch,yaw-motion.slip,0,'YXZ')
 const brake=motion.reverse?keys.has('ArrowUp')||speed>-.5&&!keys.has('ArrowDown'):keys.has('ArrowDown')||speed<4||speed<previousSpeed-3*dt
 previousSpeed=speed
 bodies.forEach((v,i)=>{
  v.visible=index===i
  if(!v.visible)return
  for(const [pivot] of wheels[i])if(pivot.userData.axle)pivot.visible=boom>.07
  if(v.userData.visor)v.userData.visor.visible=boom>.25
  v.position.y=motion.bounce
  v.rotation.set(motion.pitch,0,motion.roll,'YXZ')
  for(const [o,a,r,axis='x'] of wheels[i]){
   const axle=o.userData.axle
   if(axle){
    const {x,y,z,scale}=axle
    o.position.y=y+(z*motion.pitch-x*motion.roll-motion.bounce)/scale
    o.rotation.order='YXZ'
    o.rotation.y=z<0?-turn/14.2:0
   }
   o.rotation[axis]=a-dist/r
  }
  for(const [o,q,side] of v.userData.bones||[]){
   o.quaternion.copy(q);o.rotateY(side*dist/.405)
  }
  for(const m of v.userData.frontLights||[])m.emissiveIntensity=[.09,2.4,6][beam]
  for(const m of stops[i])m.emissiveIntensity=brake?1.7:.025+nightfall*.12
  indicators[i].forEach((lamp,j)=>{lamp.visible=pulse===(j%2?1:-1);lamp.material.emissiveIntensity=3})
 })
 for(const lamp of headlamps){
  lamp.intensity=[0,255,620][beam];lamp.distance=beam===2?115:52
  lamp.angle=beam===2?.22:.41
 }
 window.passBy=0
 const v=speed/3.6
 for(const hit of crowd.step(dt,{v,vl:v*Math.sin(motion.slip),lane,length:bodies[index].userData.length||4.4,mass:chassis[car].mass,grip:1-.26*rain-.54*snow,ghost:!!corner}))motion.strike(hit)
 for(let i=0;i<traffic.length;i++){
  const other=traffic[i],state=crowd.cars[i]
  if(!state){other.visible=false;continue}
  const along=d+sign*state.gap,off=state.lane*sign*(axis?1:-1)
  const pos=avenue(axis,base,along,off)
  const next=avenue(axis,base,along-sign,off)
  other.position.copy(pos);other.lookAt(next);other.rotateY(PI-state.yaw)
  other.visible=abs(wrap(along))>5&&!corner
  if(other.visible)window.passBy=Math.max(window.passBy,1/(1+((along-d)/8)**2))
 }
 boom=gaze(dt,outside)
 const side=new V(-heading.z,0,heading.x)
 const profile=bodies[index].userData
 let [seatX,seatY,seatZ]=profile.eye||[-.34,index===0?1.09:1.04,-.24]
 if(passenger){
  const rear=rearSeats[car]
  if(rear){seatX=rear[0];seatY=rear[1];seatZ=-rear[2]}
  else{seatX=-seatX+.05;seatZ-=car===4?-.13:.02}
 }else seatZ+=LEAN[car]??0
 let eye=p.clone().addScaledVector(heading,-(W<H?8.3:6.95)-((profile.length||4.4)-4.4)*.68).addScaledVector(side,-motion.slip*2.7)
 eye.y+=2.38+motion.bounce*.42+(seatY-1.09)*.8
 let inside=new V(seatX,seatY,-seatZ-motion.jolt).applyQuaternion(bodies[index].quaternion).add(bodies[index].position).applyQuaternion(root.quaternion).add(p)
 camera.position.lerpVectors(inside,eye,boom)
 const look=p.clone().addScaledVector(heading,14).addScaledVector(side,(seatX+motion.slip*12)*(1-boom)+motion.slip*2*boom)
 look.y-=(1-boom)*([5,8,10].includes(car)?1.84:car===11?1.74:.49)
 look.y+=motion.pitch*10*(1-boom)+.8-1.42*boom+(seatY-1.09)*(1-boom)
 camera.lookAt(look);camera.rotateZ(motion.roll*.46*(1-boom))
 if(passenger)camera.rotateY((rearSeats[car]?.26:1.02)*(1-boom))
 window.freelook=hardware.look(camera,dt,boom)
 gauges(boom,choice,bodies[index],!!pulse)

 cabLight.intensity=boom<.2?.091:.012
 const start=floor(d/span)*span
 for(let i=0;i<pools.length;i++){
  const n=Math.round((d-start-10)/36)+sign*i,local=10+n*36
  const gap=abs(local-240)
  pools[i].position.copy(avenue(axis,base,start+local,highway?7.2:3.2,6.39))
  if(bore>.1){
   const ceiling=Math.round((d-start-14)/16)*16+14+sign*i*16
   pools[i].position.copy(avenue(axis,base,start+ceiling,1.68,5.12))
   pools[i].intensity=ceiling<105||ceiling>382?0:72*bore
   continue
  }
  pools[i].intensity=alpine||local<20||local>460||gap<44?0:nightfall*94
 }
 sun.target.position.copy(p).addScaledVector(heading,17)
 sun.position.copy(sun.target.position).add(new V(-63,29+16*cos(t*.012),21))
 const day=1-moon,cloud=1-rain*.68
 sun.intensity=(day*cloud*3.35+.06)*(1-.94*bore)
 sky.intensity=(.18+day*.68)*(1-.78*bore)
 scene.environmentIntensity=.17+day*.69
 scene.backgroundIntensity=.084+day*(.82-.36*rain)
 scene.fog.color.set(0x97a4ad).multiplyScalar(.035+.78*day)
 haze.value=.38+rain*.49+snow*.32+(weatherMode===3?.48:0)
 scene.fog.density=(alpine?.00245:.0036)+rain*.003+snow*.002+(weatherMode===3?.016:0)
 renderer.toneMappingExposure=.92+moon*.37
 sea.position.x=p.x;sea.position.z=p.z;sea.material.normalMap.offset.x=t*.024
 verge.color.set(0x89995b).lerp(new T.Color(0xffffff),snow)
 verge.map=snow>.72?null:grassMap
 if(verge.userData.snow!==(snow>.72)){verge.userData.snow=snow>.72;verge.needsUpdate=true}
 leaves.color.set(0xb0b392);flakes.value=snow;rainAmount.value=rain
 tar.roughness=1-rain*.35;tar.color.setScalar(.74-rain*.33)
 light.emissiveIntensity=.1+nightfall*3+bore*4
 red.emissiveIntensity=t%24<12?2:0;green.emissiveIntensity=t%24>=12?2:0
 const junction=(choice<0?'←':choice>0?'→':'↑')+' '+Math.round(abs(d-nextCrossing()))+' m'
 if($('junction').textContent!==junction)$('junction').textContent=junction
 if(alpine){
  const name=alpine.code+' · '+alpine.title+'  '+((-d%leg)/1000).toFixed(1)+' km'
  if($('place').textContent!==name)$('place').textContent=name
 }
 panorama(p,dt,day);reflection(p)
 wipers(bodies[index],{dt,time:t,rain:rain*(1-bore),snow:snow*(1-bore),wiping:wiperMode===0||wiperMode===1&&Math.max(rain,snow*.4)*(1-bore)>.03,boom,day,travel:dist,speed})
 hardware(bodies[index],boom,scaleFactor,pulse)
 // Bound each static cabin part in its own local frame before submission.
 // Restore immediately so the garage and chase camera share intact models.
 const restore=boom<.05?clipCabin(camera,bodies[index]):null
 const parts=restore&&!passenger&&forwardView(camera,bodies[index])
 try{renderer.render(scene,camera)}finally{
  if(parts)for(const p of parts)p.object.geometry=p.full
  if(restore)for(const obj of restore)obj.visible=true
 }
 window.driveStats={gear:drivetrain.gear+1,needle:motion.needle,speedometer:motion.kph,fps:window.fpsMedian,country:alpine?.code,steering:turn,section:alpine?.n,metres:-d,bore,skies:Object.keys(skies),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,scale:scaleFactor,chunks:chunks.size,pending:pending.length}
 return true
}
async function warmRoad(){
 const idle=()=>new Promise(resolve=>{
  if(window.requestIdleCallback)requestIdleCallback(resolve,{timeout:160})
  else setTimeout(resolve,35)
 })
 const garageOpen=()=>document.body.classList.contains('inGarage')
 for(const m of [tar,field,rock,snowMat,pavement,treeBark,leaves,...facades]){
  for(const key of ['map','normalMap','roughnessMap','bumpMap']){
   const texture=m[key]
   if(!texture?.image)continue
   await idle()
   if(!garageOpen())return
   renderer.initTexture(texture)
  }
 }
 for(let i=0;i<7;i++){
  await idle()
  if(!garageOpen())return
  loadChunks()
 }
 woodland(pose(),heading)
 await renderer.compileAsync(scene,camera)
}
async function init(){
 // Show how far the first download has come.
 let shown=0
 T.DefaultLoadingManager.onProgress=(url,done,total)=>{
  if(window.showroom){T.DefaultLoadingManager.onProgress=undefined;return}
  shown=Math.max(shown,Math.round(done/Math.max(total,30)*100))
  $('bayMessage').textContent='Loading… '+Math.min(shown,99)+'%'+(isLite()?' · light version for your connection':'')
 }
 const [a,b,tree,cars,panorama]=await Promise.all([
  ...[asset('911.glb'),'./assets/ferrari.glb','./models/trees.glb','./models/cars.glb'].map(url=>steady(()=>gltf.loadAsync(url))),
  steady(()=>hdr.loadAsync(asset('alps_field.hdr')))
 ])
 loadCar(a,true);loadCar(b,false)
 for(let i=0;i<12;i++){
  const prefix=i<4?'':i<8?'far':'dot'
  treeMeshes.push(['bark','leaves'].map((name,j)=>[tree.scene.getObjectByName(prefix+name+i%4).geometry,j?leaves:treeBark]))
 }
 for(let i=0;i<4;i++){
  const g=group()
  add(g,cars.scene.getObjectByName('paint'+i).geometry,mat({color:[0x65727c,0x762420,0xcacac3,0x364252][i],metalness:.48,roughness:.27}))
  add(g,cars.scene.getObjectByName('rest'+i).geometry,trafficBody)
  const contact=shadow.clone()
  contact.position.y=.019;g.add(contact)
  g.children[0].castShadow=true;g.children[1].castShadow=true
  traffic.push(g);scene.add(g)
 }
 env=panorama;env.mapping=T.EquirectangularReflectionMapping
 scene.environment=env;skyUniforms.src.value=skyUniforms.dest.value=env;initWoodland()
 window.syncWorld=()=>{lastDistance=dist;lastTime=t;window.cruiseCap=95;size='';lastFrame=0;frameWindow.length=0}
 // Retain two recent imports plus the model being prepared. The two
 // built-in cars stay resident. Never evict the showroom or current car.
 const resident=new Map(),preparing=new Map()
 function makeRoom(){
  for(const [id,maps] of resident){
   if(resident.size<3)break
   const i=id-3,body=bodies[i]
   if(id===car||body.visible||body.parent!==root)continue
   const materials=new Set(),geometries=new Set()
   body.traverse(o=>{if(o.isMesh){materials.add(o.material);geometries.add(o.geometry)}})
   root.remove(body);dropView(body)
   for(const g of geometries)g.dispose()
   for(const map of maps)map.dispose()
   for(const m of materials)m.dispose()
   for(let j=paints.length-1;j>=0;j--)if(materials.has(paints[j]))paints.splice(j,1)
   delete bodies[i];delete wheels[i];delete stops[i];delete indicators[i]
   releaseClassic(id);resident.delete(id)
  }
 }
 window.prepareCar=async id=>{
  if(id<5)return
  if(resident.has(id)){
   const maps=resident.get(id);resident.delete(id);resident.set(id,maps);return
  }
  if(preparing.has(id))return preparing.get(id)
  const task=loadImport(id).finally(()=>preparing.delete(id))
  preparing.set(id,task)
  return task
 }
 async function loadImport(id){
  makeRoom()
  const {body,moving,brakes,signals,finishes}=await fetchClassic(id,gltf)
  const i=id-3
  if(bodies[i])return
  rigWheel(body,id)
  rigWipers(body,id)
  if(id>=12)await prepareView(body)
  const maps=new Set()
  body.traverse(node=>{
   if(!node.isMesh)return
   const m=node.material
   // Thin laminated panes and coloured lens covers: keep their specular,
   // tint and texture, composite once over the fully rendered background.
   if(m.transmission>0&&(m.transparent||/glass|window|cristal|windscreen|windshield|lens|turn_signal|surfaceShader1[12]/i.test(m.name))){
    if(!m.transparent)m.opacity=Math.max(.16,1-m.transmission)
    m.transparent=true;m.depthWrite=false;m.transmission=0
   }
   for(const v of Object.values(m))if(v?.isTexture)maps.add(v)
  })
  for(const map of maps){
   renderer.initTexture(map)
   await new Promise(resolve=>setTimeout(resolve,0))
  }
  await renderer.compileAsync(body,camera,scene)
  body.visible=false;root.add(body)
  bodies[i]=body;wheels[i]=moving;stops[i]=brakes;indicators[i]=signals
  paints.push(...new Set(finishes))
  resident.set(id,maps)
 }
 const alpineStarts=[24,1080,1980,2940,3860,4840,5800,6770,8230,9200]
 window.tour=()=>{
  const active=window.region3===7?stage(-d).country:-1
  options('European routes · 50.4 km each',[...countries.map(c=>c.code+' · '+c.name),'Starting points…','Short routes…'],active,i=>{
   if(i<countries.length)startCountry(i,24)
   else if(i===countries.length){
    const offset=locate(Math.max(0,active)).metres
    queueMicrotask(()=>options(countries[Math.max(0,active)].name,alpineStarts.map(m=>(m/1000).toFixed(1)+' km · '+stage(offset+m).title),-1,j=>startRoute(7,offset+alpineStarts[j])))
   }else queueMicrotask(()=>options('Short routes',places.slice(0,7),window.region3,j=>startRoute(j,24)))
  })
 }
 function startCountry(country,metres){
  const at=locate(country)
  if(setTour(at.tour)){
   // The road itself has changed: drop every section that was built along the old one.
   for(const block of chunks.values()){scene.remove(block);block.traverse(n=>{if(n.isInstancedMesh)n.dispose();if(n.geometry?.userData.own)n.geometry.dispose()})}
   chunks.clear();pending=[];building=null;locationKey=''
  }
  startRoute(7,at.metres+metres)
 }
 window.startCountry=startCountry
 function startRoute(i,metres){
  jumpSky=true
  sign=-1;axis=0;base=i===7?alpineBase:0;d=i===7?-metres:-span*i-41;corner=null;selectTurn(0)
  crowd.reset();motion.reset();window.turnLimit=Infinity;heading.set(0,0,-1);lane=1.77;window.region3=i
  window.cruiseCap=95;chooseRoute([0,4,3,1,1,2,4,1][i])
  heading.copy(pose(2).sub(pose(-2)).normalize())
 }
 loadSky('lake',env,skyUniforms)
 
 loaded=true;window.renderDrive=render3
 lastDistance=dist;lastTime=t
 car=3;outside=true;controls();$('model').textContent=models[car];$('loading').hidden=true
 $('route').title='European routes'
 $('directions').style.display='flex'
 window.showroom=createBay(renderer,bodies,root,window.prepareCar,env,paints)
 const openGarage=window.showroom.open.bind(window.showroom)
 window.showroom.open=id=>{hardware(null,1,scaleFactor);wipers(null);return openGarage(id)}
 const requestedCountry=new URLSearchParams(location.search).get('country')
 const startIndex=countries.findIndex(c=>c.code===requestedCountry)
 if(startIndex>=0)startCountry(startIndex,24)
 window.showroom.open(9)
 warmRoad().catch(err=>console.warn('Road preload',err))
}
init().catch(err=>{document.body.classList.remove("inGarage");console.error(err);$('loading').textContent='3D could not be loaded · Classic mode'})
