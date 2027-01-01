import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Original 1946 touring saloon. Dimensions are metres, nose faces -Z.
export function saloon(){
 const body=new T.Group(),moving=[],signals=[],V=T.Vector3,pi=Math.PI
 const metal=(color,roughness=.32,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
 const enamel=color=>new T.MeshPhysicalMaterial({color,roughness:.24,metalness:.34,clearcoat:1,clearcoatRoughness:.14,side:T.DoubleSide})
 const paint=enamel(0x146168),roof=enamel(0xf1dfb8),chrome=metal(0xe4e4de,.19,.91)
 const leather=metal(0x783c25,.62),black=metal(0x161719,.78),wood=metal(0x622810,.32),ivory=metal(0xffe6bd)
 const glass=metal(0x648481,.13,.33);glass.transparent=true;glass.opacity=.2;glass.depthWrite=false;glass.forceSinglePass=true
 const lamp=metal(0xfff9d1,.15),stop=metal(0xad1006,.19),amber=metal(0xff7c13,.24)
 lamp.emissive.set(0xffe6b5);stop.emissive.set(0xff1200);amber.emissive.set(0xff6600)
 lamp.emissiveIntensity=.1;stop.emissiveIntensity=.1
 const parts=new Map()
 function add(m,geo,x=0,y=0,z=0,parent){
  if(parent){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o
  }
  geo.translate(x,y,z)
  if(!parts.has(m))parts.set(m,[])
  parts.get(m).push(geo)
 }
 function oval(m,x,y,z,w,h,d,parent){
  return add(m,new T.SphereGeometry(1,28,16).scale(w,h,d),x,y,z,parent)
 }
 function box(m,x,y,z,w,h,d){add(m,new T.BoxGeometry(w,h,d),x,y,z)}
 function pipe(m,r,pts,parent){
  const curve=new T.CatmullRomCurve3(pts.map(p=>new V(...p)))
  add(m,new T.TubeGeometry(curve,Math.max(4,pts.length*4),r,8,false),0,0,0,parent)
 }
 const pow=(x,p)=>Math.sign(x)*Math.abs(x)**p
 function surface(m,n,k,point){
  const g=new T.BufferGeometry(),v=[],idx=[]
  for(let i=0;i<=k;i++)for(let j=0;j<=n;j++){
   const a=v.length/3
   v.push(...point(j/n,i/k))
   if(i&&j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();add(m,g)
 }
 // Cross sections describe z, half width, sill and crown height.
 function loft(m,sections,power=.56){
  const curves=[1,2,3].map(q=>new T.CatmullRomCurve3(sections.map(a=>new V(a[0],a[q],0)),false,'catmullrom',.36))
  surface(m,52,sections.length*5,(u,v)=>{
   const a=u*pi*2,[w,l,h]=curves.map(c=>c.getPoint(v))
   const x=w.y*pow(Math.cos(a),power)
   const cut=m===paint?.28*T.MathUtils.smoothstep(w.x,-.49,-.27)*(1-T.MathUtils.smoothstep(w.x,1.14,1.57))*(1-T.MathUtils.smoothstep(Math.abs(x),.65,.764)):0
   return [x,(l.y+h.y-cut+(h.y-cut-l.y)*pow(Math.sin(a),power))*.5,w.x]
  })
 }
 loft(paint,[[-2.39,.005,.55,.57],[-2.34,.43,.37,.82],[-2.12,.544,.28,.96],[-1.42,.58,.24,1.025],[-.91,.68,.23,1.05],[-.63,.8,.23,1.07],[.15,.81,.23,1.065],[.87,.79,.24,1.065],[1.56,.69,.27,1.06],[2.04,.66,.28,.986],[2.29,.605,.315,.84],[2.394,.46,.39,.66],[2.42,.003,.48,.5]],.44)
 loft(roof,[[-.432,.01,1.526,1.54],[-.38,.54,1.51,1.594],[-.24,.682,1.512,1.641],[.36,.717,1.51,1.679],[.985,.696,1.49,1.637],[1.25,.626,1.44,1.558],[1.35,.405,1.425,1.496],[1.37,.001,1.449,1.45]],.64)
 // Split windscreen, side windows and curved rear quarter pillars.
 for(const s of [-1,1]){
  const wind=(u,v)=>[s*u*(.737-v*.096),1.032+.51*v,-.795+.396*v+.106*u]
  const side=(u,v)=>[s*(.752-.092*v+.014*Math.sin(u*pi)),1.035+(.51-.04*u)*v,(-.69+.38*v)*(1-u)+(1.46-.33*v)*u]
  const rear=(u,v)=>[s*u*(.59-.083*v),1.008+.466*v,1.884-.599*v-.095*u*u]
  for(const sheet of [wind,side,rear]){
   surface(glass,12,6,sheet)
   for(const v of [0,1])pipe(chrome,.019,[0,.25,.5,.75,1].map(u=>sheet(u,v)))
   for(const u of [0,1])pipe(roof,.028,[0,.5,1].map(v=>sheet(u,v)))
  }
  surface(roof,12,9,(u,v)=>{
   const p=side(1,v),q=rear(1,v)
   return p.map((a,i)=>a+(q[i]-a)*u+(i===0?s*.038*Math.sin(u*pi):0))
  })
  pipe(paint,.039,[0,.5,1].map(v=>side(.514,v)))
  pipe(chrome,.012,[0,.5,1].map(v=>side(.17,v)))
  pipe(chrome,.021,[[s*.48,.86,-2.14],[s*.617,.985,-1.15],[s*.794,1.009,-.61],[s*.809,1.01,.07],[s*.798,1.009,.8],[s*.698,.98,1.65],[s*.55,.88,2.1]])
  for(const z of [-.57,.415,1.235]){
   pipe(black,.005,[[s*.762,1.035,z],[s*.806,.876,z],[s*.811,.57,z],[s*.796,.298,z]])
  }
  for(const z of [.22,.64]){
   oval(chrome,s*.816,.918,z,.035,.02,.092)
   oval(black,s*.807,.898,z,.013,.022,.08)
  }
  box(black,s*.829,.235,0,.24,.082,2.51)
  pipe(chrome,.018,[[s*.944,.246,-1.06],[s*.955,.25,0],[s*.944,.246,1.06]])
  for(const z of [-1.52,1.485]){
   const front=z<0
   // Swept pontoon over an open wheel arch.
   surface(paint,28,74,(u,v)=>{
    const dz=(v-.5)*1.78,a=pi*2*u
    const width=.326*Math.sqrt(Math.max(.0001,1-pow(dz/.89,3.8)*Math.sign(dz)))
    const bottom=.283+Math.sqrt(Math.max(0,.448**2-dz*dz))+.085*Math.max(0,1-(dz/.48)**6)
    const top=.54+(front?.436:.392)*Math.sqrt(1-(2*v-1)**2)
    return [s*(.691+width*pow(Math.cos(a),.68)),(bottom+top+(top-bottom)*pow(Math.sin(a),.65))/2,z+dz]
   })
   const wheel=new T.Group()
   wheel.position.set(.819*s,.391,z);body.add(wheel)
   wheel.userData.axle={x:wheel.position.x,y:.391,z,scale:1}
   const ring=(m,r,d,x)=>add(m,new T.TorusGeometry(r,d,14,54).rotateY(pi/2),s*x,0,0,wheel)
   ring(black,.294,.098,0);ring(ivory,.293,.038,.064)
   ring(chrome,.222,.012,.098)
   add(paint,new T.CylinderGeometry(.231,.231,.188,48).rotateZ(pi/2),0,0,0,wheel)
   oval(chrome,s*.101,0,0,.049,.166,.166,wheel)
   oval(paint,s*.149,0,0,.009,.047,.047,wheel)
   for(let i=0;i<6;i++)add(black,new T.SphereGeometry(1,9,6).scale(.004,.014,.014),s*.095,Math.cos(i*pi/3)*.19,Math.sin(i*pi/3)*.19,wheel)
   moving.push([wheel,0,.391,'x'])
  }
  oval(paint,s*.725,.707,-2.089,.201,.198,.242)
  oval(chrome,s*.725,.717,-2.267,.166,.165,.082)
  oval(lamp,s*.725,.717,-2.302,.137,.137,.061)
  oval(chrome,s*.772,.655,2.245,.096,.151,.117)
  oval(stop,s*.772,.646,2.289,.071,.11,.087)
  const blink=new T.Group();body.add(blink);blink.visible=false;blink.material=amber
  oval(amber,s*.772,.715,2.346,.058,.04,.034,blink)
  oval(amber,s*.73,.506,-2.306,.063,.042,.034,blink);signals.push(blink)
  for(const end of [-1,1])oval(chrome,s*.525,.384,end*2.449,.044,.155,.057)
  pipe(chrome,.014,[[s*.735,1.062,-.512],[s*.901,1.137,-.54],[s*.982,1.167,-.55]])
  oval(chrome,s*.982,1.17,-.55,.087,.086,.026)
  const reflector=metal(0xbdcccf,.1,.84)
  reflector.name=s<0?'mirrorLeft':'mirrorRight'
  add(reflector,new T.CircleGeometry(.076,40),s*.982,1.17,-.523,body)
 }

 // Chrome grille, ribbed bumpers and deck ornament.
 for(const s of [-1,1]){
  pipe(chrome,.057,[[-.956,.369,2.185*s],[-.84,.369,2.389*s],[-.42,.369,2.445*s],[0,.369,2.459*s],[.42,.369,2.445*s],[.84,.369,2.389*s],[.956,.369,2.185*s]])
 }
 oval(black,0,.652,-2.324,.517,.29,.098)
 for(let i=-5;i<=5;i++){
  const w=.498*Math.sqrt(1-(i/6)**2)
  pipe(chrome,.014,[[-w,.65+i*.046,-2.35],[-w*.57,.65+i*.046,-2.416],[0,.65+i*.046,-2.435],[w*.57,.65+i*.046,-2.416],[w,.65+i*.046,-2.35]])
 }
 oval(chrome,0,.667,-2.437,.022,.278,.018)
 pipe(chrome,.012,[[0,.902,-2.28],[0,.98,-2.077],[0,1.044,-1.34],[0,1.065,-.794]])
 oval(chrome,0,.986,-2.124,.024,.044,.155)
 pipe(chrome,.016,[[-.52,.766,2.261],[-.32,.765,2.334],[0,.753,2.374],[.32,.765,2.334],[.52,.766,2.261]])
 oval(chrome,0,.755,2.374,.093,.069,.021)
 oval(paint,0,.755,2.396,.061,.043,.012)
 // Fluted walnut veneer, sealed under a satin finish.
 wood.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 grainPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrainPos=position;')
  shader.fragmentShader='varying vec3 grainPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   float line=grainPos.y*475.+4.*sin(grainPos.x*12.+grainPos.y*16.)+2.*sin(grainPos.x*31.);
   diffuseColor.rgb*=.79+.085*sin(line)+.12*sin(.47*line)+.06*sin(2.24*line);
  `)
 }
 const plaque=document.createElement('canvas');plaque.width=512;plaque.height=128
 const ctx=plaque.getContext('2d')
 ctx.fillStyle='#10181c';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#e7e1c5';ctx.lineWidth=5;ctx.strokeRect(5,5,502,118)
 ctx.fillStyle='#fff4d8';ctx.textAlign='center';ctx.font='bold 92px Georgia';ctx.fillText('ERT  1946',256,96,460)
 const plate=metal(0xffffff);plate.map=new T.CanvasTexture(plaque);plate.map.colorSpace=T.SRGBColorSpace
 add(plate,new T.PlaneGeometry(.51,.128),0,.567,2.435)
 add(plate,new T.PlaneGeometry(.445,.111).rotateY(pi),0,.367,-2.52)
 // Upholstery and curved dashboard.
 for(const z of [.715,1.315]){
  oval(leather,0,.996,z,.698,.215,.132)
  for(let i=-8;i<=8;i++)oval(leather,i*.074,1.022,z-.091,.045,.147,.045)
 }
 oval(wood,0,1.04,-.479,.785,.135,.198)
 box(wood,0,1.019,-.315,1.405,.292,.095)
 for(const y of [.949,1.168])pipe(chrome,.008,[[-.705,y,-.294],[0,y,-.257],[.705,y,-.294]])
 for(const x of [-.115,.15,.25,.35,.45,.55]){
  oval(chrome,x,1.021,-.251,.019,.019,.015)
  oval(ivory,x,1.021,-.236,.014,.014,.014)
 }
 const steering=new T.Group();body.add(steering)
 steering.position.set(-.356,.908,-.061);steering.rotation.x=-.31
 steering.scale.setScalar(.91)
 const rotor=new T.Group();steering.add(rotor)
 add(ivory,new T.TorusGeometry(.212,.014,14,80),0,0,0,rotor)
 add(chrome,new T.TorusGeometry(.132,.004,8,56),0,0,.018,rotor)
 for(const a of [-pi/2,.12,pi-.12]){
  for(const off of [-.007,.007])pipe(chrome,.004,[[0,0,.024],[.109*Math.cos(a)+off,.109*Math.sin(a)+off,.016],[.211*Math.cos(a)+off,.211*Math.sin(a)+off,0]],rotor)
 }
 oval(chrome,0,0,.024,.052,.052,.022,rotor)
 oval(paint,0,0,.045,.036,.036,.008,rotor)
 body.userData.steer=turn=>rotor.rotation.z=-turn
 body.userData.eye=[-.356,1.352,-.35]
 body.userData.frontLights=[lamp];body.userData.length=5.04
 // Batch static trim per finish. Wheels and controls stay independent.
 for(const [m,list] of parts){
  if(!m.map)for(const g of list)g.deleteAttribute('uv')
  const geo=mergeGeometries(list)
  const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;body.add(mesh)
 }
 return {body,moving,signals,finishes:[paint,chrome,roof],brakes:[stop]}
}
