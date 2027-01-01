import * as T from 'three'

// Calibration in each source model's original coordinates. Forward in Euro Road Trip is -Z.
const profiles=[
 null, // Slot 5 is modelled in saloon.js.
 {file:'red_classic_car',length:5.02,angle:Math.PI,eye:[-.4,1.11,-.24],rear:[.86,.68,2.38]},
 {file:'triumph_spitfire_mkiii',length:3.82,angle:Math.PI,eye:[-.31,1.02,-.48],rear:[.57,.519,1.86]},
 {file:'free_2cv_charleston_1986',length:3.85,angle:0,eye:[-.33,1.28,-.11],rear:[.53,.56,1.81]},
 {file:'ford_mustang_john_bowe_1969__www.vecarz.com',length:4.68,angle:Math.PI,eye:[-.36,.97,-.34],rear:[.75,.65,2.25]},
 {file:'chevrolet_camaro__www.vecarz.com',length:4.57,angle:Math.PI,eye:[-.36,1.08,-.2],rear:[.69,.7,2.21]},
 {file:'mercedes-benz_300sl_gullwing__www.vecarz.com',length:4.52,angle:Math.PI/2,eye:[-.345,1.021,-.51],rear:[.65,.55,2.11]},
 // Added cars (id>=12) load through buildGeneric: no bespoke geometry surgery.
 {file:'free_volkswagen_beetle_1957',length:4.07,angle:Math.PI,eye:[-.33,1.16,-.06],rear:[.52,.62,1.72]}, // id 12  CC-BY Velrifea
 {file:'bmw_507',length:4.38,angle:Math.PI,eye:[-.34,1.03,-.3],rear:[.62,.58,2.05]},                   // id 13  CC-BY hsevencg
 {file:'bmw_2002ti',length:4.22,angle:-Math.PI/2,eye:[-.34,1.08,.04],rear:[.63,.6,2]},             // id 14  CC-BY Kemal Çolak
 {file:'4x4_toyota_bj',length:4.1,angle:Math.PI,eye:[-.43,1.56,-.48],rear:[.66,.78,2]},              // 15 CC-BY Configcars
 {file:'mazda_rx-7_1992__www.vecarz.com',length:4.3,angle:Math.PI,eye:[-.37,.98,-.26],rear:[.66,.6,2.1]}, // 16 CC-BY vecarz
 {file:'mini_cooper_mk1',length:3.05,angle:0,eye:[.31,1.07,-.2],rear:[.5,.62,1.4]},               // 17 CC-BY Ivan_WSK
 {file:'chevrolet_camaro_1975__hq_3d_model',length:4.95,angle:Math.PI,eye:[-.44,1.04,-.28],rear:[.68,.62,2.3]}, // 18 CC-BY Q.SARDOR
 {file:'shelby_cobra_427',length:3.89,angle:Math.PI,eye:[-.36,.98,-.42],rear:[.6,.52,1.75]},         // 19 CC-BY DRIVER-FIRE
 {file:'cadillac_el_dorado_biarritz__www.vecarz.com',length:5.7,angle:Math.PI,eye:[-.42,1.06,.02],rear:[.78,.6,2.7]}, // 20 CC-BY vecarz
 {file:'vaz-2101_1970-1980',length:4.07,angle:Math.PI,eye:[-.37,1.09,.1],rear:[.6,.62,1.95]},     // 21 CC-BY zhe_kan
 {file:'old_soviet_russian_car',length:3.33,angle:Math.PI,eye:[-.305,1.065,.12],rear:[.47,.46,1.56]},    // 22 CC-BY Serjogasan
 {file:'ferrari_250_gto_1962',length:4.33,angle:Math.PI,eye:[-.34,1,-.36],rear:[.64,.56,2.05]},   // 23 CC-BY Jayakrishnan
 {file:'ford_ltd_wagon',length:5.6,angle:-Math.PI/2,eye:[-.38,1.14,.17],rear:[.74,.62,2.6]},       // 24 CC-BY Andras Pall
 {file:'1965_ford_mustang_convertible',length:4.61,angle:Math.PI,eye:[-.34,1.03,.0],rear:[.7,.6,2.2]}, // 25 CC-BY Kristian LaGrange
 {file:'fiat_nuova_500f',length:2.97,angle:Math.PI,eye:[-.29,1.08,-.02],rear:[.46,.6,1.35]},         // 26 CC-BY freeReef
 {file:'fiat_1300',length:4,angle:-Math.PI/2,eye:[-.34,1.1,.1],rear:[.6,.62,1.9]},               // 27 CC-BY 3DDomino
 {file:'fiat_850_spider',length:3.78,angle:0,eye:[-.31,.98,-.2],rear:[.56,.54,1.75]},         // 28 CC-BY Lucas Soler
 {file:'mgb_gt',length:3.95,angle:Math.PI,eye:[-.33,1.05,-.3],rear:[.58,.58,1.85]},                  // 29 CC-BY Ulysse Mauger
 {file:'low_poly_car_-_chevrolet_c10_pickup_1963',length:4.9,angle:Math.PI,eye:[-.36,1.48,.1],rear:[.66,.7,2.3]}, // 30 CC-BY tedpermana
 {file:'low_poly_car_-_cadillac_75_sedan_1953',length:5.8,angle:Math.PI,eye:[-.39,1.29,.58],rear:[.78,.62,2.7]},   // 31 CC-BY tedpermana
 {file:'low_poly_car_-_chrysler_saratoga_1960',length:5.5,angle:Math.PI,eye:[-.42,1.12,.38],rear:[.74,.6,2.6]}   // 32 CC-BY tedpermana
]
const jobs=new Map()
export function releaseClassic(id){jobs.delete(id)}
const vector=new T.Vector3()
function partition(mesh,id,container,radiusScale,moving){
 const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
 const index=geometry.index,positions=geometry.attributes.position
 const lists=[[],[],[],[],[]]
 const centers=id===11?[[2.762,.565,.496],[-.918,.565,.496]]:
  id===9?[[140.26,29.77,29.77],[-129.214,29.77,29.77]]:
  id===10?[[143.95,31.39,31.39],[-127.19,31.39,31.39]]:
  id===6?[[220.5,-38.78,47.21],[-178.57,-38.78,47.21]]:
  id===7?[[1.27,.313,.325],[-1.145,.297,.325]]:[[206.3,-8.07,32.4],[-47.7,-8.07,32.4]]
 // Classify connected pieces of the one-piece red car so the body remains intact.
 const flags=new Uint8Array(positions.count)
 if(id===6){
  const joins=new Map(),parent=new Uint32Array(positions.count)
  function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
  for(let i=0;i<positions.count;i++){
   vector.fromBufferAttribute(positions,i)
   const key=vector.toArray().map(n=>Math.round(n*100)).join()
   parent[i]=joins.get(key)??i;joins.set(key,i)
  }
  for(let i=0;i<index.count;i+=3){
   const a=find(index.getX(i));parent[find(index.getX(i+1))]=a;parent[find(index.getX(i+2))]=a
  }
  const parts=new Map()
  for(let i=0;i<positions.count;i++){
   const j=find(i)
   if(!parts.has(j))parts.set(j,new T.Box3())
   parts.get(j).expandByPoint(vector.fromBufferAttribute(positions,i))
  }
  for(const [j,box] of parts){
   const p=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3())
   if(Math.abs(p.x)<83||s.y>97||s.z>97)continue
   centers.forEach(([z,y],k)=>{
    if(Math.hypot(p.z-z,p.y-y)<44)flags[j]=1+k*2+Number(p.x>0)
   })
  }
  for(let i=0;i<positions.count;i++)flags[i]=flags[find(i)]
 }else{
  for(let i=0;i<positions.count;i++){
   vector.fromBufferAttribute(positions,i)
   flags[i]=id===11?1+Number(vector.x<.6)*2+Number(vector.z>0):1+Number(vector.z<(id===8?80:0))*2+Number(vector.x>0)
  }
 }
 for(let i=0;i<index.count;i+=3)lists[flags[index.getX(i)]].push(index.getX(i),index.getX(i+1),index.getX(i+2))
 lists.forEach((indices,k)=>{
  if(!indices.length)return
  const part=new T.BufferGeometry()
  for(const name in geometry.attributes)part.setAttribute(name,geometry.attributes[name])
  part.setIndex(indices)
  const piece=new T.Mesh(part,mesh.material)
  piece.receiveShadow=true
  if(k===0){container.add(piece);return}
  const [z,y,r]=centers[Math.floor((k-1)/2)],pivot=new T.Group()
  if(id===11)pivot.position.set(z,y,0)
  else pivot.position.set(0,y,z)
  const lateral=id===11?'z':'x'
  let low=Infinity,high=-Infinity
  for(const i of indices){
   const value=lateral==='x'?positions.getX(i):positions.getZ(i)
   low=Math.min(low,value);high=Math.max(high,value)
  }
  pivot.position[lateral]=(low+high)*.5
  const centre=pivot.position.clone().applyAxisAngle(new T.Vector3(0,1,0),profiles[id-5].angle).multiplyScalar(radiusScale)
  pivot.userData.axle={x:centre.x,z:centre.z,y:pivot.position.y,scale:radiusScale}
  piece.position.copy(pivot.position).negate()
  container.add(pivot);pivot.add(piece)
  moving.push([pivot,0,r*radiusScale*(id===8||id===11?1:-1),id===11?'z':'x'])
 })
 mesh.visible=false
}
// Generic loader for added cars (id>=12). Keeps the source GLB intact (static
// wheels), only adjusting materials whose names clearly state their type, and
// mirrors the shell/space/body scaffolding the bespoke path builds.
function buildGeneric(scene,config){
 const shell=new T.Group(),space=new T.Group(),moving=[],finishes=[],brakes=[],signals=[],seen=new Set()
 scene.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(scene,true),center=bounds.getCenter(new T.Vector3())
 const dim=bounds.getSize(new T.Vector3()),scale=config.length/Math.max(dim.x,dim.z)
 // Some exporters (e.g. Sketchfab) give every material the same junk name, so the
 // material name carries no type information. Detect that and leave the source
 // materials exactly as authored (they already render correctly) instead of
 // mis-tagging bodywork as glass, which turns the whole car into a ghost.
 const allMats=new Set()
 scene.traverse(o=>{if(o.isMesh&&o.material)allMats.add(o.material)})
 const labels=[...allMats].map(m=>(m.name||'').toLowerCase())
 const trustSource=allMats.size>1&&labels.filter(n=>/glass/.test(n)).length/allMats.size>.5
 scene.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=false;o.receiveShadow=true
  const m=o.material
  if(!m||seen.has(m))return
  seen.add(m)
  if(trustSource){
   // Broken export (everything tagged glass): just force every panel opaque so the
   // car is solid instead of a translucent ghost. Roadster screens stay fine.
   if(m.transparent||('transmission' in m&&m.transmission>0)){
    m.transparent=false;m.opacity=1;m.depthWrite=true;if('transmission' in m)m.transmission=0
   }
   return
  }
  const name=(m.name||'').toLowerCase()
  const thin=m.transparent&&(m.opacity<.94||m.transmission>0)
  if(thin||/glass|window|windshield|windscreen|screen|vitre|cristal/.test(name)){
   m.transparent=true;m.opacity=.3;m.depthWrite=false;m.roughness=.08;m.metalness=.22
  }else if(m.transparent&&!/light|lamp|glow|decal|sticker|shadow|lens/.test(name)){
   // Force opaque any body panel a bad exporter flagged transparent (ghost car).
   m.transparent=false;m.opacity=1;m.depthWrite=true;if('transmission' in m)m.transmission=0
  }
  if(/chrome|chromium|krom/.test(name)){m.metalness=.95;m.roughness=.18}
  if(/\btire\b|\btyre\b|lastik|rubber|tread/.test(name)){m.metalness=0;m.roughness=.85;m.color&&m.color.multiplyScalar(.6)}
  if(/paint|carpaint|car_paint|\bbody\b|boya|kaporta|lack/.test(name)){
   m.metalness=Math.max(m.metalness??0,.4);m.roughness=Math.min(m.roughness??1,.28)
   if('clearcoat' in m){m.clearcoat=1;m.clearcoatRoughness=.12}
   finishes.push(m)
  }
  if(/tail|rear.?light|redglass|red_?light|stop|brake/.test(name)&&m.emissive){
   m.emissive.set(0xff1505);m.emissiveIntensity=.03;brakes.push(m)
  }
 })
 space.add(scene);space.position.set(-center.x,-bounds.min.y,-center.z)
 shell.add(space);shell.rotation.y=config.angle;shell.scale.setScalar(scale)
 const body=new T.Group();body.add(shell)
 body.userData.eye=config.eye;body.userData.length=config.length;body.userData.bones=[]
 body.updateMatrixWorld(true)
 // Brake + indicator bulbs on the rear bodywork; z auto-snaps to the surface.
 const ray=new T.Raycaster()
 for(const side of [-1,1]){
  const [x,y,z]=config.rear
  for(const direction of [false,true]){
   if(!direction&&brakes.length)continue
   const bulb=new T.Mesh(new T.SphereGeometry(1,10,6),new T.MeshStandardMaterial({emissive:direction?0xff7d00:0xff1200,color:0x550500}))
   bulb.scale.set(.058,.034,.027)
   const height=y+(direction?.066:0)
   ray.set(new T.Vector3(x*side,height,4),new T.Vector3(0,0,-1))
   const hit=ray.intersectObject(shell,true).find(h=>h.object.visible&&h.point.z>1)
   bulb.position.set(x*side,height,hit?hit.point.z+.006:z)
   body.add(bulb)
   if(direction){signals.push(bulb);bulb.visible=false}
   else brakes.push(bulb.material)
  }
 }
 return {body,moving,brakes,signals,finishes}
}
export function fetchClassic(id,loader){
 if(jobs.has(id))return jobs.get(id)
 if(id===5){
  const job=import('./saloon.js').then(({saloon})=>saloon()).catch(error=>{jobs.delete(id);throw error})
  jobs.set(id,job)
  return job
 }
 const config=profiles[id-5]
 const job=loader.loadAsync('./assets/garage/'+config.file+'.glb').then(({scene})=>{
  if(id>=12)return buildGeneric(scene,config)
  const shell=new T.Group(),space=new T.Group(),moving=[],bones=[],finishes=[]
  scene.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(scene,true),center=bounds.getCenter(new T.Vector3())
  const dim=bounds.getSize(new T.Vector3()),scale=config.length/Math.max(dim.x,dim.z)
  const targets=[]
  scene.traverse(o=>{
   if(!o.isMesh)return
   o.receiveShadow=true
   const m=o.material
   if(id===8&&o.name.startsWith('2cvWindshield'))o.visible=false
   if(id===8&&!/windshield|glass/i.test(m.name)){
    m.transparent=false;m.depthWrite=true;m.opacity=1;m.side=T.DoubleSide
    m.alphaTest=m.name.startsWith('Grid')?.32:0
    m.metalness=.38;m.roughness=.54
    m.color.setScalar(1.4)
   }
   if(/windows|windshield|windowglass|greenglass|clearglass|300sl_glass/i.test(m.name)){
    m.transparent=true;m.opacity=.26;m.depthWrite=false;m.roughness=.1;m.metalness=.22
   }else if(m.transparent&&id!==6&&m.name!=='glass'){
    m.transparent=false;m.alphaTest=.32
   }
   // A thin amber lens sits over an opaque reflector. Screen-space
   // transmission here would redraw the entire landscape for a few pixels.
   if(m.name==='orangeglass'&&m.transmission>0){
    m.transmission=0;m.transparent=true;m.opacity=.83;m.depthWrite=false
    m.alphaTest=0;m.roughness=.19;m.metalness=.22
   }
   if(id===6){m.depthWrite=true;m.side=T.FrontSide;m.forceSinglePass=true}
   if(id>=9&&/carpaint|300sl_paintjob/.test(m.name)){
    m.roughness=.225;m.metalness=.53
    finishes.push(m)
   }
   if(id>=9&&/^chrome/.test(m.name)){m.metalness=.94;m.roughness=.17}
   if(id>=9&&/^(tire|rim|material_15|brakedisk)/.test(m.name))targets.push(o)
   if(m.name==='300sl_wheels')targets.push(o)
   if(/^(material|carbody|C1pbr)$|civil_car_01$/i.test(m.name))finishes.push(m)
   if(id===6||id===7&&['Object_14','Object_15','Object_41'].includes(o.name)||id===8&&m.name==='Wheels')targets.push(o)
  })
  // The Bowe windshield banner shares a paint mesh with the shell.
  if(id===9){
   const paint=scene.getObjectByName('Object_60'),geo=paint.geometry,indices=geo.index.array
   const banner=geo.clone(),first=7326*3,end=7441*3
   banner.setIndex(new T.BufferAttribute(indices.slice(first,end),1))
   geo.setIndex([...indices.slice(0,first),...indices.slice(end)])
   const visor=new T.Mesh(banner,paint.material)
   visor.name='MustangVisor';paint.add(visor)
  }
  for(const target of targets)partition(target,id,space,scale,moving)
  space.add(scene);space.position.set(-center.x,-bounds.min.y,-center.z)
  shell.add(space);shell.rotation.y=config.angle;shell.scale.setScalar(scale)
  const body=new T.Group();body.add(shell)
  if(id===9)body.userData.visor=scene.getObjectByName('MustangVisor')
  body.userData.eye=config.eye
  body.userData.length=config.length
  body.userData.bones=bones
  const brakes=[],signals=[]
  body.updateMatrixWorld(true)
  const ray=new T.Raycaster()
  if(id>=9)scene.traverse(o=>{if(o.isMesh&&/^redglass/.test(o.material.name)){
   o.material.emissive.set(0xff1003);brakes.push(o.material)
  }})
  for(const side of [-1,1]){
   const [x,y,z]=config.rear
   for(const direction of [false,true]){
    if(!direction&&brakes.length&&id>=9&&id!==11)continue
    const bulb=new T.Mesh(new T.SphereGeometry(1,10,6),new T.MeshStandardMaterial({emissive:direction?0xff7d00:0xff1200,color:0x550500}))
    bulb.scale.set(.058,.034,.027)
    const height=y+(direction?.066:0)
    ray.set(new T.Vector3(x*side,height,4),new T.Vector3(0,0,-1))
    const hit=ray.intersectObject(shell,true).find(h=>h.object.visible&&h.point.z>1)
    bulb.position.set(x*side,height,hit?hit.point.z+.006:z)
    body.add(bulb)
    if(direction){signals.push(bulb);bulb.visible=false}
    else brakes.push(bulb.material)
   }
  }
  return {body,moving,brakes,signals,finishes}
 }).catch(error=>{jobs.delete(id);throw error})
 jobs.set(id,job)
 return job
}
