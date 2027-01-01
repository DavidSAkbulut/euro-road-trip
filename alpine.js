import {countries,tours,leg} from './europe.js'
import {landmarks} from './landmarks.js'
import {houseStyle} from './houses.js'
import * as T from 'three'

// Six linked corridors. // same world transform, so a side road meets the spline at the same elevation.
export const alpineBase=3360,segment=480,total=tours[0].length*leg
let tour=tours[0]
const stages=[0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,7,8,8,9,9]
const secondLegs=[
 [2,1,1,8,2,2,4,4,3,4,5,5,6,6,7,5,7,8,8,9,2],
 [0,0,8,9,2,1,3,1,4,7,5,5,6,6,4,7,7,2,9,8,8],
 [9,9,1,2,8,3,3,4,7,4,5,5,6,6,7,7,8,8,2,1,2],
 [0,0,8,1,2,9,2,3,4,4,7,5,6,6,5,7,7,1,8,3,9]
]
const levels=[0,3,5,10,14,22,32,36,49,66,79,91,94,91,86,72,56,42,33,23,11,0]
const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=x=>clamp(x)**2*(3-2*clamp(x))
const seed=i=>{const s=Math.sin(i*81.3+4.47)*43652.13;return s-Math.floor(s)}
export const swiss=(axis,base,start)=>axis===0&&base===alpineBase&&start>=-total&&start<0
export const exitAt=z=>z>=0||z<=-total||Math.round(-z/segment)%5===0
export function stage(m){
 const section=Math.max(0,Math.min(total/segment-1,Math.floor(m/segment))),country=tour[Math.floor(section/105)],n=section%105,k=n%21
 const region=countries[country],code=region.code
 const pattern=(Math.floor(n/21)+country)%5
 const id=code==='DE'&&k<2?2:(secondLegs[pattern-1]||stages)[k]
 const coast=!!region.sea&&(id===0||k<2||code==='NO'&&k>16)
 const village=!coast&&(id===3||id===9)
 const motorway=!!region.motorway&&k>=3&&k<8
 const valley=!!region.flat
 return {n,k,id,title:region.labels[coast?0:id],country,region,code,motorway,coast,meadow:valley&&(id===2||id===7),lake:coast||id===0||id===6,village:village&&!motorway,bridge:!coast&&!region.low&&(k===4||k===9||k===16),tunnel:!valley&&(k===8||k===14),pass:!valley&&(id===5||id===6),forest:!coast&&(id===1||id===8||code==='DE'&&k<3)}
}
// Cardinal spline interpolated between survey stations at 120 m intervals.
function cat(a,b,c,d,u){return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))}
const survey=()=>Array.from({length:total/120+3},(_,i)=>{
 const index=i-1,j=index/4,k=(j%21+21)%21,s=Math.floor(k)
 const h=levels[s]+(levels[s+1]-levels[s])*(k-s)
 const part=stage(index*120)
 const amp=(part.motorway?6:[12,19,21,9,17,30,18,24,16,10][part.id])*part.region.bend
 return [amp*(.67*Math.sin(index*1.03)+.85*(seed(index)-.5)),h*part.region.rise+2.7*Math.min(1,part.region.rise*4)*(seed(index+510)-.5)]
})
let points=survey()
// Lay the road through another set of countries. Returns whether anything changed.
export function setTour(i){
 if(tour===tours[i])return false
 tour=tours[i];points=survey();return true
}
// Where a country begins: the current drive when it passes through, else its own.
export function locate(country){
 const own=tours.findIndex(t=>t.includes(country)),index=tour.includes(country)?tours.indexOf(tour):own
 return {tour:index,metres:tours[index].indexOf(country)*leg}
}
export function profile(m){
 if(m<=0||m>=total)return [0,0]
 const q=m/120,i=Math.floor(q),u=q-i
 const limit=ramp(Math.min(m,total-m)/160)
 const sample=j=>cat(points[i][j],points[i+1][j],points[i+2][j],points[i+3][j],u)*limit
 return [sample(0),sample(1)]
}
export function alpinePoint(x,z,h,bend,hill){
 const width=Math.abs(x-alpineBase),m=-z
 if(width>=460||m<=0||m>=total)return null
 const [shift,elev]=profile(m),mix=ramp((460-width)/230)*ramp(Math.min(m,total-m)/80)
 return new T.Vector3(x+shift*mix+bend(z)*(1-mix),h+hill(x)+elev*mix+hill(z)*(1-mix),z+bend(x))
}
const lavender=new T.MeshStandardMaterial({color:0x78628e,roughness:.96})
const crops=new T.MeshStandardMaterial({color:0x8c8a47,roughness:.98})
const fieldColours=new Map()
const cropRows=s=>{
 if(s.region.crops&&!fieldColours.has(s.code))fieldColours.set(s.code,s.region.crops.map(color=>new T.MeshStandardMaterial({color,roughness:.95})))
 return fieldColours.get(s.code)
}
const stone=new T.DodecahedronGeometry(1,1)
const concrete=new T.MeshStandardMaterial({color:0x77766c,roughness:.93})
const timber=new T.MeshStandardMaterial({color:0x51342b,roughness:.8})
const chalk=new T.MeshStandardMaterial({color:0xeee7d7})
const ribbon=new T.MeshStandardMaterial({color:0x9ca5a5,metalness:.48,roughness:.46})
const panes=new T.MeshStandardMaterial({color:0x354956,metalness:.42,roughness:.18})
const lake=new T.MeshStandardMaterial({color:0x244e52,roughness:.27,metalness:.1,side:T.DoubleSide})
const reflection={value:null}
const lakeTime={value:0}
lake.onBeforeCompile=shader=>{
 shader.uniforms.alpineSky=reflection
 shader.uniforms.lakeTime=lakeTime
 shader.vertexShader='varying vec3 lakeWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlakeWorld=position;')
 shader.fragmentShader='varying vec3 lakeWorld; uniform sampler2D alpineSky; uniform float lakeTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  vec2 q=lakeWorld.xz;
  float swell=sin(dot(q,vec2(.17,.48)))+.39*sin(dot(q,vec2(.53,-.37)));
  float ripples=.006*sin(dot(q,vec2(1.06,2.4))+swell*3.+lakeTime*1.1)+.004*sin(dot(q,vec2(-.43,5.1))+swell-lakeTime*1.7);
  reflected.x+=.004*swell;
  reflected.y+=ripples;
  vec2 st=vec2(atan(reflected.z,reflected.x)*.15915494+.5,asin(clamp(reflected.y,-1.,1.))*.31830988+.5);
  vec3 mountain=texture2D(alpineSky,st).rgb;
  float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
  outgoingLight=mix(outgoingLight,mountain*vec3(.51,.68,.73),.25+.62*edge);
  #include <opaque_fragment>`)
}
export function reflectSky(texture,time=0){reflection.value=texture;lakeTime.value=time}
export function buildAlps(options){for(const _ of streamAlps(options)){} }
export function* streamAlps({start,block,at,instance,box,cube,field,rock,snowMat,light,lettering,facades,roof,gable,sea,walls,tufts}){
 const s=stage(-start-1),n=s.n
 const rnd=i=>seed(i+n*991+s.country*657)
 
 const warm=!!s.region.warm,nordic=s.code==='NO',leafy=!!s.region.leafy
 // The landmark of a village stands on a plot of its own.
 const lot=(d,side)=>s.village&&side>0&&d>208&&d<268
 const hills=s.region.hills,calm=Math.min(1,(hills??32)/10)
 const cut=(d)=>Math.max(0,Math.min(1,(Math.min(d,480-d)-18)/62))
 const gorge=d=>s.bridge?Math.sin(Math.PI*cut(d)/2)**2:0
 const point=(d,x,y)=>at(d,x,y-(2.35*Math.sin(2*Math.PI*x/480)**2+1.1*Math.sin(3*Math.PI*x/480)**2))
 function* mesh(material,cols,evaluate,step=5,scale=7,from=0,to=480){
  const coords=[],uv=[],indices=[]
  for(let d=from;d<=to;d+=step)for(let col=0;col<=cols;col++){
   if(!col&&(d-from)%(12*step)===0)yield
   const p=evaluate(d,col/cols),i=coords.length/3
   coords.push(p.x,p.y,p.z);if(material===lake)uv.push(p.x/1700,p.z/1700);else uv.push(col*2/scale,(start+d)/scale)
   if(d>from&&col)indices.push(i-cols-2,i-1,i,i-cols-2,i,i-cols-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals();geo.userData.own=true
  const obj=new T.Mesh(geo,material);obj.receiveShadow=true;block.add(obj)
 }
 function ground(d,x){
  const a=Math.abs(x),m=-start-d,cutout=ramp(Math.min(d,480-d)/34)
  const waterline=Math.min(s.k%2?d:480-d,480)
  const valley=s.lake&&x<0?-ramp((a-5)/10)*21*ramp(waterline/32):0
  const slope=(s.village?.02:s.meadow?.04:s.pass?.25:s.coast?.27:.16)*(x<0?.35:1)
  const hill=(Math.sin(m*.032+a*.13)*1.6+Math.sin(m*.113+a*.52)*.46+slope*a)*calm*ramp((a-8)/28)*cutout
  const bank=s.forest?cutout*ramp((a-5.7)/7)*(1.02+.72*Math.sin(m*.084+x*.63)+.19*Math.sin(m*.68+x)):0
  return -.055+hill+bank+valley-31*gorge(d)
 }
 for(const side of [-1,1]){
  const shore=s.lake&&side<0
  const terrain=s.pass?(s.region.dry?rock:snowMat):field
  yield* mesh(terrain,19,(d,u)=>{const x=side*((s.motorway?8.24:4.24)+u*(s.motorway?44:48));return point(d,x,ground(d,x))},4)
  // Two independent depth bands, displaced in world space, below the sky.
  if(!shore){
   yield* mesh(s.pass||s.tunnel||s.coast?rock:terrain,16,(d,u)=>{
    const x=side*(52+u*104),m=d+start
    const ridge=(s.tunnel?88:s.pass?64:s.meadow?Math.min(6,hills??6):s.coast?(nordic?76:36):hills?hills:side>0?32:14)*(1+.28*Math.sin(m*.029)+.13*Math.sin(m*.081+u*5))
    const y=ground(d,side*52)+cut(d)*(Math.sin(u*2.7)*ridge+u*(rnd(d+u)*6-3))
    return point(d,x,y-.22)
   },6)
  }
  if(s.tunnel){
   // Continuous mountain shell above the bore. The portal itself stays clear.
   yield* mesh(rock,18,(d,u)=>{
    const envelope=ramp((Math.min(d,480-d)-83)/55)
    const x=side*(6.25+u*52)
    const y=ground(d,x)+(12+22*Math.sin(u*2.7)+3*Math.sin(d*.076+u*9)+rnd(d+u)*2)*envelope
    return point(d,x,y-.41)
   },4)
   yield* mesh(rock,8,(d,u)=>{
    const slope=ramp((Math.min(d,480-d)-104)/45)
    return point(d,side*u*6.28,7.92+slope*(4+Math.sin(d*.052)+rnd(d+u)*.67))
   },4,7,104,380)
  }
  if(shore||s.bridge){
   yield* mesh(lake,2,(d,u)=>{
    const p=point(d,side*u*460,0)
    p.y=shore?(s.id===0||s.coast?-2.7:78*s.region.rise):p.y-20
    return p
   },8,1000)
  }
  if(tufts&&!s.tunnel&&!s.bridge&&!s.pass&&!s.village){
   const verge= s.motorway?8.53:4.53
   for(let d=14;d<466;d+=1.35){
    const r=rnd(d+side)
    if(r<.12)continue
    const x=side*(verge+r*.88),p=point(d,x,ground(d,x)-.065)
    ;(block.userData.grasses??=[]).push({p,h:.17+r*.29,r})
    if(s.forest&&rnd(d*3+side)>.36){
     const x2=x+side*(1.22+r*3.1)
     block.userData.grasses.push({p:point(d,x2,ground(d,x2)-.08),h:.38+.49*r,r:1-r})
    }
   }
  }
  for(let d=14;d<469;d+=4){
   if(d%48===14)yield
   const rail=s.motorway||s.bridge||shore||s.pass||s.id===7
   if(rail){
    box(ribbon,d,side*(s.motorway?8.1:4.11),.41,.095,.85,.1)
    box(ribbon,d+2,side*(s.motorway?8.1:4.11),.68,.145,.22,4.26)
   }else if(!s.village&&d%16===14&&!(s.tunnel&&d>102&&d<386)){
    box(chalk,d,side*4.06,.43,.13,.86,.12);box(timber,d,side*4.06,.71,.14,.15,.13)
   }
   if(s.bridge&&gorge(d)>.02){
    box(concrete,d,side*(s.motorway?4.2:2.25),-.81,s.motorway?8.4:4.5,1.19,4.42)
    if(d%32===14)box(concrete,d,side*2.12,-17,1.62,33,2.1)
    continue
   }
   if(s.tunnel&&d>102&&d<386){
    box(rock,d,side*5.25,2.7,1.68,6.1,4.55)
    box(concrete,d,side*2.82,5.87,5.76,.81,4.55)
    box(rock,d,side*3.1,7.3,6.3,2.45,4.55)
    for(let i=0;i<5;i++){
     const a=(i+.5)*Math.PI/10,x=side*(2.5+1.9*Math.cos(a)),y=3.63+1.9*Math.sin(a)
     box(concrete,d,x,y,.68,.67,4.54)
    }
    if(d%16===14)box(light,d,side*1.68,5.30,.24,.14,2.25)
    if(d%8===6)box(chalk,d,side*4.4,.78,.06,.12,3.8)
   }
   if(s.village&&d>22&&d<456){
    if(d%32===14&&side===1){
     box(concrete,d,5.88,2.77,.13,5.5,.13)
     box(concrete,d,5.31,5.49,1.26,.105,.15)
     box(light,d,4.79,5.39,.45,.12,.27)
    }
    const offset=(d+18)%32
    if(offset>4&&offset<28&&rnd(Math.floor((d+18)/32)+side*71)>.3){
     box(timber,d,side*6.28,.56,.14,1.14,.14)
     for(const y of [.46,.91])box(timber,d+2,side*6.28,y,.08,.105,4.09)
    }
   }
   if(s.village&&d%32===14&&d>32&&d<448&&!lot(d,side)&&rnd(d*3+side)>.24){
    const x=side*(14+rnd(d+side)*5),levels=3,h=8.7+rnd(d*5+side)*1.5
    const pos=point(d,x,-.18),dir=at(d+1,0).sub(at(d,0))
    const yaw=Math.atan2(dir.x,dir.z)+.17*(rnd(d*13+side)-.5)
    function part(m,a,y,z,w,ht,l,geo=cube){
     const q=new T.Vector3(a*side,y,z).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(pos)
     instance(geo,m,q,w,ht,l,yaw)
    }
    const house=houseStyle(s.code,roof)
    const style=nordic?3:warm?(rnd(d+side*7)>.24?2:1):rnd(d+side*7)>.49?1:0
    const path=Math.abs(x)-10.85
    box(concrete,d,side*(5.85+path*.5),.015,path+.42,.16,2.35)
    part(timber,0,h-.05,0,12.02,.24,14.02)
    part(concrete,0,-.52,0,10.12,1.42,12.12)
    if(house)part(house.wall,0,h*.5,0,10,h,12)
    else part(walls?.material||facades[style],0,h*.5,0,10,h,12,walls?.styles[style])
    if(!house)for(const a of [-5.04,5.04]){
     part(timber,a,h*.5,5.88,.14,h,.14)
     part(timber,a,h*.5,-5.88,.14,h,.14)
     part(timber,a,h-.12,0,1.96,.21,13.93)
    }
    if(!house)for(const level of [.376,.696]){
     for(let j=0;j<4;j++)part(style===0?timber:chalk,-5.11,h*level,(j-1.5)*2.97,.25,.115,1.61)
    }
    part(house?.roof||(nordic?concrete:roof),0,h,0,12,house?.rise??(warm?3.4:7),14,gable)
    part(timber,-5.35,h-.35,0,1,.48,13)
    for(let i=1;i<levels&&style===0&&!house;i++){
     part(timber,-5.65,h*i/3,0,1.7,.22,11)
     part(timber,-6.5,h*i/3+.83,0,.09,.26,11)
     for(let q=-5;q<=5;q++)part(timber,-6.5,h*i/3+.43,q,.09,.89,.09)
    }
    part(concrete,2,h+1.35,2,.75,3.8,.82)
    part(timber,2,h+3.3,2,.92,.17,.99)
   }
   if(!shore&&!s.tunnel&&!s.village&&!s.meadow&&rnd(d*3+side)>(s.coast?.53:.84)){
    const a=side*((s.motorway?11:8)+rnd(d)*13),r=.28+rnd(d+side)*(s.pass?2.45:1.04)
    instance(stone,rock,point(d,a,ground(d,a)),r*(.8+rnd(d+43)),r*(.52+.66*rnd(d+74)),r*.92,d)
   }
   if(!shore&&!s.pass&&!s.tunnel&&!s.village&&!s.meadow&&rnd(d+side)>(s.forest?.07:.66)){
    const z=d+rnd(d*181+side)*2.8
    const x=side*((s.motorway?11:s.forest?8.2:7)+rnd(d*2+side*13)*(s.forest?7:15)),p=point(z,x,ground(z,x)-.47)
    if(s.forest||!warm&&rnd(d+side*3)>.32){
     const r=rnd(d*7+side*127),species=leafy?(r<.12?0:r<.24?1:2):r<.63?0:r<.85?1:2
     ;(block.userData.stands??=[]).push({p,species,h:10+rnd(d*421+side)*(species===0?11:7),r,near:true})
    }else{
    const obj=new T.Object3D(),k=.65+rnd(d+7)*.91
    obj.position.copy(p);obj.rotation.y=d;obj.scale.set(k,k*1.17,k);obj.updateMatrix()
    block.userData.trees.push({x:p.x,z:p.z,matrix:obj.matrix,kind:Math.floor(4*rnd(d*4)),hue:.8+rnd(d)*.27})
    }
   }
   if(!shore&&!s.pass&&!s.tunnel&&!s.meadow&&rnd(d*3+side)>(s.forest?.18:.47)){
    const x=side*((s.motorway?10:s.village?7.34:6)+rnd(d+2)*2.15),p=point(d,x,ground(d,x)-.27)
    ;(block.userData.stands??=[]).push({p,species:2,h:.72+rnd(d+side*135)*2.1,r:rnd(d+side*7),shrub:true})
   }
   if(!s.forest&&!s.village&&!s.pass&&!s.tunnel&&!shore&&rnd(d-1)>.81){
    const p=point(d,side*((s.motorway?8.88:4.88)+rnd(d+side)*.99),-.32)
    const obj=new T.Object3D();obj.position.copy(p);obj.rotation.y=d
    obj.scale.set(.14,.059+.052*rnd(d*3),.13);obj.updateMatrix()
    block.userData.trees.push({x:p.x,z:p.z,matrix:obj.matrix,kind:2,hue:1,low:true})
   }
  }
 }
 // Distant tree lines and stands use crossed cutouts from the species atlas.
 for(const side of [-1,1]){
  if(side<0&&s.lake||s.tunnel||s.pass||s.bridge)continue
  const interval=s.meadow?16:s.forest?2:3
  for(let d=19;d<464;d+=interval)for(let band=0;band<(s.forest?4:2);band++){
   if(!band&&(d-19)%(interval*24)===0)yield
   const r=rnd(d*31+band+side*517)
   if(r<.21)continue
   if(s.forest&&band===1&&r>.41){
    const x=side*(8.1+9*r),z=d+rnd(d*44+side)
    ;(block.userData.stands??=[]).push({p:point(z,x,ground(z,x)-.41),species:r>.77?0:2,h:2.4+rnd(z)*4.5,r:rnd(d*9+side)})
   }
   const cypress=warm&&band===0
   if(lot(d,side)&&(cypress||leafy)||cypress&&s.village&&s.region.dry&&r<.72||s.meadow&&s.region.low&&side>0&&r<.86)continue
   const x=side*(cypress?(s.village?8:10)+r*2:(s.village?28:10)+band*9+r*11)
   const z=d+r*2,p=point(z,x,ground(z,x)-.46)
   const species=cypress?3:leafy?(r<.32?1:2):warm?1:nordic||s.code==='AT'||r<.61?0:r<.78?1:2
   ;(block.userData.stands??=[]).push({p,species,h:(cypress?7:10)+rnd(97+d+band)*9,r})
  }
 }
 if(s.meadow||s.code==='FR'&&s.k===1){
  for(let row=0;row<14;row++){
   yield
   const off=12+row*1.55
   for(let d=40;d<440;d+=8){
    const q=point(d,off,ground(d,off)),dir=point(d+1,off,ground(d+1,off)).sub(q)
    instance(cube,s.code==='FR'?lavender:cropRows(s)?.[Math.floor(row/(s.region.low?2:5))%cropRows(s).length]??crops,q,1.08,s.code==='NL'?.56:.86,8.35,Math.atan2(dir.x,dir.z))
   }
  }
 }
 landmarks({s,block,rock,instance,cube,gable,rnd,place:(d,x)=>point(d,x,ground(d,x)),direction:d=>at(d+1,0).sub(at(d,0)),clear:side=>!(s.lake&&side<0)})
 const label=s.title
 box(lettering(label,s.code+'   ·   '+(s.motorway?'Autobahn':s.region.name),s.region.sign),406,s.motorway?10:5.73,2.16,3.45,1.15,.095)
 for(const x of s.motorway?[9,11]:[4.8,6.6])box(ribbon,406,x,.99,.085,2.05,.085)
}
