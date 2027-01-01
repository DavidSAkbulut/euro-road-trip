import * as T from 'three'
import {snowfall} from './snowfall.js'

// Working windscreen wipers, wet glass and outdoor rain for the 3D cars.
// The windscreen is measured from each model's own glass, so the blades follow
// its real position, slope and curvature. All units are metres in car space.
const FIRST_ANGLE=.05,SWEEP=1.72,SEGMENTS=14
// The driver's eye: world.js stores its distance behind the car's centre as -z.
const DEFAULT_EYE=[-.34,1.07,-.24]
const eyeOf=body=>{const [x,y,z]=body.userData.eye||DEFAULT_EYE;return [x,y,-z]}
// Models whose windscreen needs help: the material that holds it, the lowest height
// that belongs to it, or the whole surface read off the surrounding frame. "clear"
// marks panes that were exported opaque and would otherwise black out the road.
const hints={
 3:{material:/^glass$/,floor:.95},
 6:{floor:.93},
 12:{material:/^Material$/,clear:true},
 19:{material:/^brake_glass_[19]$/,floor:.8,clear:true},
 22:{material:/^ZAZ965$/,atlas:[-.01,.262,-.01,.2015],floor:.88,clear:true,visor:[.08,1.15,-.55,.41,1.245,-.535],c:[-.72,.15,.66,0],mid:1.113,low:.94,high:1.28,half:.48},
 29:{material:/^lambert1$/,floor:.93,clear:true,merged:true}
}
// The Stirling Moss has only two small wind deflectors: nothing to wipe.
hints[34]={open:true,c:[.1,0,.5,0],mid:.95,low:.9,high:1,half:.6}
// Used when a model has no separate glass mesh to measure.
const fallback=eye=>({c:[eye[2]-.8,.25,1.1,0],mid:eye[1]+.06,low:eye[1]-.17,high:eye[1]+.27,half:.6})
const isGlass=m=>m&&!Array.isArray(m)&&(m.transparent||/windshield|windscreen|glass/i.test(m.name||''))

function solve(rows,values){
 const n=rows[0].length
 const a=Array.from({length:n},(_,i)=>[
  ...Array.from({length:n},(_,j)=>rows.reduce((s,r)=>s+r[i]*r[j],i===j?1e-6:0)),
  rows.reduce((s,r,k)=>s+r[i]*values[k],0)
 ])
 for(let i=0;i<n;i++){
  let pivot=i
  for(let j=i+1;j<n;j++)if(Math.abs(a[j][i])>Math.abs(a[pivot][i]))pivot=j
  ;[a[i],a[pivot]]=[a[pivot],a[i]]
  for(let j=0;j<n;j++){
   if(j===i)continue
   const f=a[j][i]/a[i][i]
   for(let k=i;k<=n;k++)a[j][k]-=f*a[i][k]
  }
 }
 return a.map((row,i)=>row[n]/row[i])
}
const depthAt=(f,x,y)=>{const v=y-f.mid;return f.c[0]+f.c[1]*x*x+f.c[2]*v+f.c[3]*v*v}

// Sample the raked glass ahead of the driver and fit z(x,y) through it. Side
// windows, lamp covers and dial glasses fall out through their angle or position.
function measure(body,hint={}){
 const eye=eyeOf(body),samples=[]
 if(hint.c)return {...hint,eye}
 const pane=m=>hint.material?hint.material.test(m.name):isGlass(m)
 body.updateWorldMatrix(true,true)
 const inverse=body.matrixWorld.clone().invert(),[a,b,c,n,e]=Array.from({length:5},()=>new T.Vector3())
 body.traverse(o=>{
  if(!o.isMesh||!pane(o.material))return
  const matrix=inverse.clone().multiply(o.matrixWorld),pos=o.geometry.attributes.position,index=o.geometry.index
  const count=index?index.count:pos.count,at=i=>index?index.getX(i):i
  for(let i=0;i<count;i+=3){
   a.fromBufferAttribute(pos,at(i)).applyMatrix4(matrix)
   if(a.y<(hint.floor??0)||a.z>eye[2]-.12||a.z<eye[2]-1.7||a.y<eye[1]-.4||a.y>eye[1]+.65)continue
   b.fromBufferAttribute(pos,at(i+1)).applyMatrix4(matrix);c.fromBufferAttribute(pos,at(i+2)).applyMatrix4(matrix)
   n.subVectors(b,a).cross(e.subVectors(c,a))
   const area=n.length()*.5
   if(area<1e-7)continue
   n.divideScalar(area*2)
   if(Math.abs(n.x)>.7||Math.abs(n.z)<.12||-n.y/n.z<.12)continue
   // Large flat panes need several samples to describe their full extent.
   const steps=Math.min(8,Math.ceil(Math.sqrt(area)/.06)),w=area/(steps*steps)
   for(let u=0;u<steps;u++)for(let v=0;v<steps;v++){
    let p=(u+.5)/steps,q=(v+.5)/steps
    if(p+q>1){p=1-p;q=1-q}
    samples.push({x:a.x+(b.x-a.x)*p+(c.x-a.x)*q,y:a.y+(b.y-a.y)*p+(c.y-a.y)*q,z:a.z+(b.z-a.z)*p+(c.z-a.z)*q,w})
   }
  }
 })
 const total=list=>list.reduce((s,p)=>s+p.w,0)
 if(total(samples)<.12)return {...fallback(eye),eye,area:total(samples)}
 const mid=samples.reduce((s,p)=>s+p.y*p.w,0)/total(samples)
 let kept=samples,fitted
 for(const limit of [.16,.07,.035,0]){
  fitted=solve(kept.map(p=>[1,p.x*p.x,p.y-mid,(p.y-mid)**2].map(v=>v*Math.sqrt(p.w))),kept.map(p=>p.z*Math.sqrt(p.w)))
  const next=limit?samples.filter(p=>Math.abs(depthAt({c:fitted,mid},p.x,p.y)-p.z)<limit):kept
  if(total(next)<.1)break
  kept=next
 }
 const sum=total(kept)
 function quantile(key,q){
  const sorted=kept.map(p=>[key(p),p.w]).sort((a,b)=>a[0]-b[0])
  let seen=0
  for(const [value,w] of sorted){seen+=w;if(seen>=sum*q)return value}
  return sorted.at(-1)[0]
 }
 return {c:fitted,mid,low:quantile(p=>p.y,.01),high:quantile(p=>p.y,.99),half:quantile(p=>Math.abs(p.x),.985),eye,area:sum}
}

// Give opaque windscreens real glass. A pane merged into the bodywork is cut out
// along the measured surface first.
function clearGlass(body,hint,f){
 const glass=new T.MeshStandardMaterial({color:0x1b2622,transparent:true,opacity:.16,roughness:.08,metalness:.2,depthWrite:false,side:T.DoubleSide})
 const panes=[]
 body.updateWorldMatrix(true,true)
 body.traverse(o=>{if(o.isMesh&&hint.material.test(o.material.name))panes.push(o)})
 if(!hint.merged&&!hint.atlas){for(const o of panes)o.material=glass;return}
 const inverse=body.matrixWorld.clone().invert(),v=new T.Vector3()
 for(const o of panes){
  const g=o.geometry,pos=g.attributes.position,matrix=inverse.clone().multiply(o.matrixWorld)
  const index=g.index?g.index.array:Uint32Array.from({length:pos.count},(_,i)=>i),on=new Uint8Array(pos.count)
  const folded=new Uint8Array(pos.count),q=hint.visor
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(matrix)
   // Sun visors modelled in the lowered position would hide the sky: fold them away.
   if(q)folded[i]=Math.abs(v.x)>q[0]&&Math.abs(v.x)<q[3]&&v.y>q[1]&&v.y<q[4]&&v.z>q[2]&&v.z<q[5]?1:0
   if(hint.atlas){
    // All panes share one patch of the texture atlas.
    const [u0,u1,v0,v1]=hint.atlas,uv=g.attributes.uv,a=uv.getX(i),b=uv.getY(i)
    on[i]=v.y>hint.floor&&a>u0&&a<u1&&b>v0&&b<v1?1:0
    continue
   }
   on[i]=Math.abs(v.x)<f.half+.01&&v.y>f.low-.01&&v.y<f.high+.01&&Math.abs(depthAt(f,v.x,v.y)-v.z)<.02?1:0
  }
  const cut=[],rest=[]
  for(let i=0;i<index.length;i+=3)if(!(folded[index[i]]&&folded[index[i+1]]&&folded[index[i+2]]))(on[index[i]]&&on[index[i+1]]&&on[index[i+2]]?cut:rest).push(index[i],index[i+1],index[i+2])
  if(!cut.length)continue
  const part=list=>{
   const geo=new T.BufferGeometry()
   for(const name in g.attributes)geo.setAttribute(name,g.attributes[name])
   geo.setIndex(list);return geo
  }
  const pane=new T.Mesh(part(cut),glass)
  pane.matrixAutoUpdate=false;pane.matrix.copy(matrix);body.add(pane);o.geometry=part(rest)
 }
}

// The lower edge of many screens is curved. Seen from the driver's seat, how far up
// must the blades rest so that no part of them lies below the glass, inside the car?
function sillOf(body,hint,f,surface){
 const panes=[],ray=new T.Raycaster(),eye=new T.Vector3(...f.eye).applyMatrix4(body.matrixWorld),p=new T.Vector3()
 body.updateWorldMatrix(true,true)
 body.traverse(o=>{if(o.isMesh&&o.visible&&!o.userData.lamp&&(isGlass(o.material)||hint.material?.test(o.material.name)))panes.push(o)})
 const covered=(x,s)=>{
  surface.place(x,s,.01,p).applyMatrix4(body.matrixWorld).sub(eye)
  ray.far=p.length()+.3;ray.set(eye,p.normalize());return ray.intersectObjects(panes,false).length>0
 }
 let sill=0
 for(const pivot of surface.pivots)for(const k of [0,.15,.3,.5,.7,.95]){
  const x=pivot+surface.radius*k*Math.cos(FIRST_ANGLE),rest=surface.radius*k*Math.sin(FIRST_ANGLE)
  for(let s=0;s<.08;s+=.005)if(covered(x,s+rest)){sill=Math.max(sill,s&&s+.012);break}
 }
 return sill
}
// Geometry helpers on the fitted surface; s is the distance measured up the glass.
function surfaceOf(f,sill=0){
 const slope=f.c[2],rise=1/Math.hypot(1,slope),height=(f.high-f.low)/rise
 function place(x,s,lift,out){
  const y=f.low+s*rise,zx=2*f.c[1]*x,zy=slope+2*f.c[3]*(y-f.mid),n=1/Math.hypot(zx,zy,1)
  return out.set(x+zx*n*lift,y+zy*n*lift,depthAt(f,x,y)-n*lift)
 }
 const radius=Math.min(height*.93-sill,f.half*.92)
 const pivots=[-f.half*.84,-f.half*.84+Math.max(f.half*.86,radius*.94)]
 return {place,height,radius,pivots,rise,sill}
}

// Move the model's own parked wipers into separate meshes, so that they can make
// way for the moving pair while driving and remain in place in the garage.
function splitParked(body,f,lift=.085){
 const parked=[],inverse=body.matrixWorld.clone().invert(),v=new T.Vector3(),jobs=[]
 const zone=new T.Box3(new T.Vector3(-f.half,f.low-.1,depthAt(f,0,f.low)-.25),new T.Vector3(f.half,f.high,depthAt(f,0,f.high)+.3))
 body.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||Array.isArray(o.material))return
  let named=false
  for(let p=o;p&&p!==body;p=p.parent)named||=/[wv]iper/i.test(p.name)
  named||=/[wv]iper/i.test(o.material.name||'')
  if(named){parked.push(o);return}
  if(isGlass(o.material)||!o.geometry.index)return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  const matrix=inverse.clone().multiply(o.matrixWorld)
  if(o.geometry.boundingBox.clone().applyMatrix4(matrix).intersectsBox(zone))jobs.push([o,matrix])
 })
 if(parked.length)return parked
 // A parked wiper is a separate piece that lies wholly within a thin layer over
 // the glass or just below it. Anything joined to the bodywork leaves that layer.
 for(const [o,matrix] of jobs){
  const g=o.geometry,pos=g.attributes.position,index=g.index.array
  const near=new Uint8Array(pos.count),parent=new Uint32Array(pos.count),joins=new Map()
  const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(matrix);parent[i]=i
   const slope=f.c[2]+2*f.c[3]*(v.y-f.mid),gap=(depthAt(f,v.x,v.y)-v.z)/Math.hypot(1,slope,2*f.c[1]*v.x)
   if(!zone.containsPoint(v))continue
   near[i]=Math.abs(v.x)<f.half*.95&&v.y>f.low-.06&&v.y<f.high-.05&&gap>-.004&&gap<lift?1:0
   const key=Math.round(v.x*2e3)+','+Math.round(v.y*2e3)+','+Math.round(v.z*2e3)
   parent[i]=joins.get(key)??i;joins.set(key,parent[i])
  }
  for(let i=0;i<index.length;i+=3){
   const root=find(index[i]);parent[find(index[i+1])]=root;parent[find(index[i+2])]=find(root)
  }
  const whole=new Map()
  for(let i=0;i<index.length;i++)if(!near[index[i]])whole.set(find(index[i]),false)
  const moving=[],fixed=[]
  for(let i=0;i<index.length;i+=3)(whole.get(find(index[i]))===false?fixed:moving).push(index[i],index[i+1],index[i+2])
  if(!moving.length)continue
  const part=list=>{
   const geo=new T.BufferGeometry()
   for(const name in g.attributes)geo.setAttribute(name,g.attributes[name])
   geo.setIndex(list);return geo
  }
  const piece=new T.Mesh(part(moving),o.material)
  piece.name='ParkedWiper';piece.matrixAutoUpdate=false;piece.matrix.copy(matrix)
  body.add(piece);parked.push(piece)
  o.geometry=part(fixed)
 }
 return parked
}
export function rigWipers(body,id){
 if(body.userData.wipers)return body.userData.wipers
 const hint=hints[id]||{},fit=measure(body,hint),parked=hint.open?[]:splitParked(body,fit,hint.lift)
 if(hint.clear)clearGlass(body,hint,fit)
 const surface=surfaceOf(fit,hint.open?0:sillOf(body,hint,fit,surfaceOf(fit)))
 body.userData.wipers={fit,surface,parked}
 return body.userData.wipers
}

const wetVertex=`
attribute vec2 sheet;varying vec2 vSheet;
void main(){vSheet=sheet;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const wetFragment=`
uniform float uTime,uRain,uSnow,uPhase,uPeriod,uRadius,uLight,uResting,uSill;uniform vec2 uPivots,uSize;
varying vec2 vSheet;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// Seconds since a blade last cleaned this point; large where none reaches.
float dryFor(vec2 p){
 float age=9.;
 for(int i=0;i<2;i++){
  vec2 d=p-vec2(i==0?uPivots.x:uPivots.y,uSill);
  float r=length(d),a=(atan(d.y,d.x)-${FIRST_ANGLE.toFixed(3)})/${SWEEP.toFixed(3)};
  if(r>uRadius||r<uRadius*.24||a<0.||a>1.)continue;
  float q=acos(1.-2.*a)/6.28318;
  age=min(age,min(fract(uPhase-q),fract(uPhase+q))*uPeriod+uResting);
 }
 return age;
}
vec2 drops(vec2 p,float cell,float age,float seed){
 vec2 id=floor(p/cell),f=fract(p/cell)-.5;
 float h=hash(id+seed),life=uTime*(.11+.16*h)+h*7.,turn=floor(life);
 vec2 jitter=vec2(hash(id+seed+turn*1.7),hash(id+seed+9.1+turn*2.3))-.5;
 float born=hash(id+seed+3.3+turn);
 float size=(.1+.27*born*born)*smoothstep(0.,.12,fract(life))*(1.-smoothstep(.86,1.,fract(life)));
 float visible=step(born*.9+.1,min(1.,age*.62)*(.35+.65*uRain));
 vec2 d=f-jitter*.44;d.y*=.86;
 float body=(1.-smoothstep(size*.72,size,length(d)))*visible;
 float shine=(1.-smoothstep(0.,size*.42,length(d-vec2(-.26,.34)*size)))*visible;
 float rim=clamp(.5-d.y/max(size,.01)*.5,0.,1.);
 return vec2(body*(.35+.45*rim),shine*body);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
// Flakes that land on the glass, stick for a moment and melt.
float landed(vec2 p,float cell,float age,float seed){
 vec2 id=floor(p/cell),f=fract(p/cell)-.5;
 float h=hash(id+seed),life=uTime*(.16+.2*h)+h*7.,turn=floor(life),t=fract(life);
 vec2 jitter=vec2(hash(id+seed+turn*1.9),hash(id+seed+5.7+turn*2.9))-.5;
 float born=hash(id+seed+2.1+turn),size=(.2+.2*born)*(1.-.6*t*t);
 vec2 d=f-jitter*.3;
 float a=atan(d.y,d.x)+h*6.28,arms=.86+.14*cos(a*6.),r=size*(arms+.75*(noise(p*520.+seed)-.5));
 float visible=step(born*.85+.06,min(1.,age*.6)*(.25+.75*uSnow))*smoothstep(0.,.03,t)*(1.-smoothstep(.55,1.,t));
 return (1.-smoothstep(r*.55,r,length(d)))*visible;
}
// Snow that gathers where no blade reaches, and on the whole pane once they rest.
float gathered(vec2 p,float age){
 float rim=min(uSize.x-abs(p.x),min(p.y+.01,uSize.y-p.y)),pile=0.;
 for(int i=0;i<2;i++){
  vec2 d=p-vec2(i==0?uPivots.x:uPivots.y,uSill);float over=length(d)-uRadius;
  if(d.y>.02)pile=max(pile,smoothstep(-.001,.004,over)*(1.-smoothstep(.006,.03,over)));
 }
 float grain=noise(p*70.)*.5+noise(p*190.)*.3+noise(p*520.)*.2;
 float cover=step(8.9,age)*(.12+.5*(1.-smoothstep(.0,.09,rim))+.4*pile);
 cover=max(cover,.52*smoothstep(1.6,9.,age));
 return smoothstep(1.-cover,1.18-cover,grain+.12)*uSnow;
}
void main(){
 float age=dryFor(vSheet);
 vec2 a=drops(vSheet,.017,age,1.),b=drops(vSheet+.31,.0095,age,17.);
 vec2 m=max(a,b*.8);
 float film=(1.-smoothstep(0.,.35,age))*.05+step(2.,age)*.05;
 float across=vSheet.x/uSize.x,foot=uSill*1.25*(1.-across*across)-(uSill>0.?0.:.03);
 vec2 edge=smoothstep(vec2(0.),vec2(.05,uSill>0.?.008:.03),vec2(uSize.x-abs(vSheet.x),min(vSheet.y-foot,uSize.y-vSheet.y)));
 vec3 tone=mix(vec3(.16,.2,.24),vec3(.72,.81,.88),clamp(m.x*.7+m.y,0.,1.))*uLight+m.y*.5*uLight;
 float water=clamp(m.x*.62+m.y*.5+film,0.,.85)*min(1.,uRain*3.),ice=0.;
 if(uSnow>.03)ice=clamp(max(max(landed(vSheet,.03,age,3.),landed(vSheet+.17,.017,age,29.)*.85),gathered(vSheet,age)),0.,1.)*.9;
 vec3 white=vec3(.86,.9,.95)*(.82+.18*noise(vSheet*420.))*uLight;
 float whole=ice+water*(1.-ice);
 gl_FragColor=vec4(mix(tone,white,ice/max(whole,.001)),whole*edge.x*edge.y);
 #include <colorspace_fragment>
}`
const rainVertex=`
attribute vec4 seed;uniform float uTime,uTravel,uSpeed;varying float vFade;
void main(){
 vec3 p=vec3((seed.x-.5)*30.,mod(seed.y*9.-uTime*(8.+seed.x*2.),9.)-.6,mod(seed.z*34.+uTravel,34.)-29.);
 // Keep the streaks out of the car itself.
 if(abs(p.x)<1.15&&p.z>-2.5)p.x=sign(p.x+.0001)*(1.15+abs(p.x));
 p+=seed.w*vec3(0.,.3,-min(.55,uSpeed*.026));
 vec4 view=modelViewMatrix*vec4(p,1.);
 vFade=smoothstep(1.,3.,-view.z)*(1.-smoothstep(16.,30.,-view.z))*(.5+.5*seed.y);
 gl_Position=projectionMatrix*view;
}`
const rainFragment=`
uniform float uRain,uLight;varying float vFade;
void main(){gl_FragColor=vec4(vec3(.62,.72,.8)*uLight,vFade*uRain*.5);
 #include <colorspace_fragment>
}`

// A rectangular bar that is re-laid on the curved glass for every blade angle.
function bar(material){
 const geometry=new T.BufferGeometry(),index=[]
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array((SEGMENTS+1)*12),3).setUsage(T.DynamicDrawUsage))
 for(let i=0;i<SEGMENTS;i++)for(let j=0;j<4;j++){
  const a=i*4+j,b=i*4+(j+1)%4;index.push(a,b,a+4,b,b+4,a+4)
 }
 index.push(0,2,1,0,3,2)
 const e=SEGMENTS*4;index.push(e,e+1,e+2,e,e+2,e+3)
 geometry.setIndex(index)
 const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false
 return mesh
}
const point=new T.Vector3()
function lay(mesh,surface,pivot,angle,from,to,width,low,high){
 const position=mesh.geometry.attributes.position,cos=Math.cos(angle),sin=Math.sin(angle)
 for(let i=0;i<=SEGMENTS;i++){
  const k=i/SEGMENTS,r=from+(to-from)*k,half=width(k)*.5,[a,b]=[low(k),high(k)]
  ;[[-half,a],[half,a],[half,b],[-half,b]].forEach(([side,lift],j)=>{
   surface.place(pivot+r*cos-side*sin,surface.sill+r*sin+side*cos,lift,point)
   position.setXYZ(i*4+j,point.x,point.y,point.z)
  })
 }
 position.needsUpdate=true
 mesh.geometry.computeVertexNormals()
}
export function windscreen(root){
 const group=new T.Group();group.visible=false;root.add(group)
 const rubber=new T.MeshStandardMaterial({color:0x0b0c0d,roughness:.72,side:T.DoubleSide})
 const steel=new T.MeshStandardMaterial({color:0x2c2e30,roughness:.38,metalness:.6,side:T.DoubleSide})
 const pairs=[0,1].map(()=>{
  const blade=bar(rubber),arm=bar(steel),hub=new T.Mesh(new T.SphereGeometry(.01,12,8),steel)
  group.add(blade,arm,hub);return {blade,arm,hub}
 })
 const shared={uTime:{value:0},uRain:{value:0},uLight:{value:1}}
 const wet=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:wetVertex,fragmentShader:wetFragment,
  uniforms:{...shared,uRain:{value:0},uSnow:{value:0},uResting:{value:0},uSill:{value:0},uPhase:{value:0},uPeriod:{value:1.4},uRadius:{value:.4},uPivots:{value:new T.Vector2()},uSize:{value:new T.Vector2()}}})
 const COLS=24,ROWS=12,sheet=new T.Mesh(new T.PlaneGeometry(1,1,COLS,ROWS),wet)
 sheet.geometry.setAttribute('sheet',new T.BufferAttribute(new Float32Array((COLS+1)*(ROWS+1)*2),2))
 sheet.renderOrder=-1;sheet.frustumCulled=false;group.add(sheet)
 const COUNT=1100,seeds=new Float32Array(COUNT*8)
 for(let i=0;i<COUNT;i++){
  const s=[Math.random(),Math.random(),Math.random()]
  seeds.set([...s,0,...s,1],i*8)
 }
 const streaks=new T.BufferGeometry()
 streaks.setAttribute('position',new T.BufferAttribute(new Float32Array(COUNT*6),3))
 streaks.setAttribute('seed',new T.BufferAttribute(seeds,4))
 const rainMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:rainVertex,fragmentShader:rainFragment,
  uniforms:{...shared,uTravel:{value:0},uSpeed:{value:0}}})
 const downpour=new T.LineSegments(streaks,rainMaterial)
 downpour.frustumCulled=false;downpour.visible=false;root.add(downpour)
 const snowing=snowfall(root)
 let current=null,phase=0,drawn=-1,resting=0
 function fitSheet({fit,surface}){
  const {position,sheet:coords}=sheet.geometry.attributes,half=fit.half*1.06,top=surface.height*1.06
  for(let j=0,n=0;j<=ROWS;j++)for(let i=0;i<=COLS;i++,n++){
   const x=(i/COLS*2-1)*half,s=-.03+(top+.03)*j/ROWS
   surface.place(x,s,.002,point);position.setXYZ(n,point.x,point.y,point.z);coords.setXY(n,x,s)
  }
  position.needsUpdate=coords.needsUpdate=true
  wet.uniforms.uSize.value.set(half,top);wet.uniforms.uRadius.value=surface.radius;wet.uniforms.uSill.value=surface.sill
  wet.uniforms.uPivots.value.fromArray(surface.pivots)
 }
 function pose(surface){
  const angle=FIRST_ANGLE+SWEEP*(.5-.5*Math.cos(phase*Math.PI*2)),R=surface.radius
  pairs.forEach(({blade,arm,hub},i)=>{
   const pivot=surface.pivots[i]
   lay(blade,surface,pivot,angle,R*.24,R,()=>.008,()=>.003,k=>.012+.004*Math.sin(Math.PI*k))
   lay(arm,surface,pivot,angle,0,R*.62,k=>.011-.004*k,k=>.013+.009*Math.sin(Math.PI*k),k=>.02+.011*Math.sin(Math.PI*k))
   surface.place(pivot,surface.sill,.012,hub.position)
  })
 }
 // Call each frame while driving; call with no car to hand the model back.
 return function update(car3d,{dt=0,time=0,rain=0,snow=0,wiping=rain>.03,boom=1,day=1,travel=0,speed=0}={}){
  if(current&&current!==car3d)for(const o of current.userData.wipers.parked)o.visible=true
  group.visible=!!car3d
  downpour.visible=!!car3d&&boom<.5&&rain>.03
  if(!car3d){current=null;snowing(null);return}
  const rig=rigWipers(car3d,car)
  snowing(car3d,rig.fit,{time,snow,boom,day,travel,speed})
  if(current!==car3d){current=car3d;phase=0;drawn=-1;fitSheet(rig);for(const o of rig.parked)o.visible=false}
  if(rig.fit.open){group.visible=false}
  group.position.copy(car3d.position);group.quaternion.copy(car3d.quaternion)
  const wetness=Math.max(rain,snow*.4),period=wetness>.03?2.5-1.15*Math.min(1,wetness):1.6
  // When switched off, finish the stroke and rest at the base of the glass.
  if(wiping||phase>0){
   const next=phase+dt/period
   phase=next>=1?(wiping?next%1:0):next
  }
  // A parked blade clears nothing, so drops gather over the whole pane again.
  resting=phase>0?resting*Math.exp(-dt*2.5):Math.min(9,resting+dt)
  if(phase!==drawn){pose(rig.surface);drawn=phase}
  shared.uTime.value=time;shared.uRain.value=Math.min(1,rain);shared.uLight.value=.2+.8*day
  wet.uniforms.uRain.value=Math.min(1,wetness);wet.uniforms.uSnow.value=Math.min(1,snow);wet.uniforms.uPhase.value=phase;wet.uniforms.uResting.value=resting;wet.uniforms.uPeriod.value=period
  sheet.visible=boom<.15&&wetness>.03
  rainMaterial.uniforms.uTravel.value=travel%34;rainMaterial.uniforms.uSpeed.value=speed/3.6
 }
}
