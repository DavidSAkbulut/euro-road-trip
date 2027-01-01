import * as T from 'three'
import {asset} from './quality.js'

// Trees beyond the near 3D belt share four atlas regions. Matrices and
// colours are reused on each update and no per-tree draw calls are issued.
export function createTreeBelt(scene,loader){
 const tuft=new T.PlaneGeometry(1,1).translate(0,.5,0)
 const cover=loader.load(asset('scenery/understory.webp'))
 cover.colorSpace=T.SRGBColorSpace;cover.anisotropy=4
 const leaves=new T.MeshLambertMaterial({map:cover,side:T.DoubleSide,alphaTest:.31})
 const quadrant=new T.InstancedBufferAttribute(new Float32Array(768*2),2)
 tuft.setAttribute('tile',quadrant)
 leaves.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 tile;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv=tile+uv*.492+.004;
   vColor.rgb*=mix(vec3(.32,.38,.32),vec3(.76,.84,.71),smoothstep(.0,.8,uv.y));
  `)
 }
 const grass=new T.InstancedMesh(tuft,leaves,768)
 grass.setColorAt(0,new T.Color())
 grass.frustumCulled=false;grass.receiveShadow=true;grass.count=0
 grass.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(grass)
 const texture=loader.load(asset('scenery/fir/main.webp'))
 texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=4
 const material=new T.MeshBasicMaterial({map:texture,alphaTest:.47,side:T.DoubleSide})
 // Tapered crossed crowns retain depth around the trunks at close range.
 // The same UVs on distant trees avoid switching species at the LOD boundary.
 const crowns=[[0,392],[397,946],[950,1546]].map(([a,b])=>{
  const vertices=[],uv=[],indices=[]
  for(let plane=0;plane<3;plane++){
   const angle=plane*Math.PI/3
   for(let j=0;j<=5;j++){
    const y=j/5,r=.5*(b-a)/887*(j===0?.34:j===5?.49:1)
    for(const side of [-1,1]){
     const x=side*r
     vertices.push(x*Math.cos(angle),y-.015+.018*Math.sin(j*4+plane)*y*(1-y),x*Math.sin(angle))
     uv.push(((a+b)*.5+x*887)/1774,y)
    }
    const v=vertices.length/3-2
    if(j)indices.push(v-2,v-1,v,v,v-1,v+1)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
  const mesh=new T.InstancedMesh(geo,material,150)
  mesh.renderOrder=-2
  mesh.count=0;mesh.castShadow=true;mesh.frustumCulled=false;mesh.setColorAt(0,new T.Color())
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);return mesh
 })
 // Crown cards supply twig detail. Tapered boles retain parallax and
 // directional lighting at the verge, including a flared root collar.
 const bark=loader.load('./textures/bark.webp')
 bark.wrapS=bark.wrapT=T.RepeatWrapping;bark.colorSpace=T.SRGBColorSpace;bark.anisotropy=4
 const profile=[[1.66,0],[1.24,.105],[1,.23],[.87,.59],[.54,1]].map(([r,y])=>new T.Vector2(r,y))
 const stem=new T.LatheGeometry(profile,12),uvStem=stem.attributes.uv
 for(let i=0;i<uvStem.count;i++)uvStem.setY(i,stem.attributes.position.getY(i)*3.1)
 const trunks=new T.InstancedMesh(stem,new T.MeshLambertMaterial({map:bark,color:0x9a8676}),150)
 trunks.count=0;trunks.frustumCulled=false;trunks.receiveShadow=true;trunks.castShadow=true
 trunks.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(trunks)
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
   #include <color_vertex>
   float top=smoothstep(.04,.77,uv.y);
   float variation=sin(instanceMatrix[3].x*5.3+instanceMatrix[3].z*.14);
   vColor.rgb*=mix(vec3(.39,.45,.51),vec3(.99,1.,1.02),top)
             *vec3(.96+.15*variation,.98+.04*variation,.98-.09*variation);
  `)
 }
 const shade=document.createElement('canvas');shade.width=shade.height=64
 const c=shade.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'rgba(9,14,9,.62)');g.addColorStop(.4,'rgba(12,21,13,.29)');g.addColorStop(1,'rgba(15,18,9,0)')
 c.fillStyle=g;c.fillRect(0,0,64,64)
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),450)
 shadow.frustumCulled=false;scene.add(shadow)
 const tree=new T.Object3D(),color=new T.Color()
 const groups=[[0,392],[397,946],[950,1546],[1552,1774]].map(([a,b])=>{
  const plane=new T.PlaneGeometry((b-a)/887,1)
  plane.translate(0,.485,0)
  const uv=plane.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,(a+uv.getX(i)*(b-a))/1774)
  const mesh=new T.InstancedMesh(plane,material,800)
  mesh.count=0;mesh.frustumCulled=false
  mesh.setColorAt(0,color);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh);return mesh
 })
 function clump(p,r,h,tile,angle){
  if(grass.count>765)return
  const w=h*(tile===3?2.45:1.75)*(.94+.33*r)
  tree.position.copy(p)
  tree.scale.set(w,h,1)
  color.setRGB(.63+r*.2,.75+r*.15,.66+r*.22).multiplyScalar(tile===1?.58:tile===3?.65:.77)
  for(const a of [-.61,.61]){
   const i=grass.count++
   tree.rotation.y=angle+a;tree.updateMatrix()
   grass.setMatrixAt(i,tree.matrix);grass.setColorAt(i,color)
   quadrant.setXY(i,tile%2*.5,tile>1?0:.5)
  }
 }
 const all=[...groups,...crowns]
 return (chunks,eye,dir,quality,day)=>{
  shadow.count=grass.count=trunks.count=0
  for(const g of all)g.count=0
  for(const block of chunks.values()){
   if(!block.visible)continue
   for(const {p,h,r} of block.userData.grasses||[]){
    const dx=p.x-eye.x,dz=p.z-eye.z,rr=dx*dx+dz*dz
    if(rr>2704||dx*dir.x+dz*dir.z<-12)continue
    clump(p,r,h*Math.min(1,(2704-rr)/850),h>.5&&r<.6?2:3,r*3.1)
   }
   for(const {matrix,x,z,low} of block.userData.trees){
    if(low||shadow.count>=450)continue
    const rr=(x-eye.x)**2+(z-eye.z)**2
    if(rr>2704)continue
    const radius=matrix.elements[5]*Math.min(1,(2704-rr)/950)
    tree.position.set(x,matrix.elements[13]+.77,z)
    tree.rotation.y=0;tree.scale.set(4.5*radius,1,5.3*radius)
    tree.updateMatrix();shadow.setMatrixAt(shadow.count++,tree.matrix)
   }
   for(const {p,species,h,r,shrub,near} of block.userData.stands||[]){
    const dx=p.x-eye.x,dz=p.z-eye.z,rr=dx*dx+dz*dz
    const depth=dx*dir.x+dz*dir.z
    if(shrub&&rr>3900||rr>90000*quality||depth<(outside?-23:-115)||rr>18000&&r<.4)continue
    if(!window.freelook&&depth>0&&rr>3.9*(depth+16)**2)continue
    if(shrub){
     clump(p,r,h*.84*Math.min(1,(3900-rr)/975),r<.4?0:r<.81?1:2,Math.atan2(dx,dz))
     if(shadow.count<450){
      tree.position.copy(p);tree.position.y+=.31;tree.rotation.y=0;tree.scale.set(h*1.17,1,h)
      tree.updateMatrix();shadow.setMatrixAt(shadow.count++,tree.matrix)
     }
     continue
    }
    const close=near&&rr<4900
    const g=close?crowns[species]:groups[species],n=g.count
    if(n===g.instanceMatrix.count)continue
    tree.position.copy(p);tree.rotation.y=close?r*6.28:Math.atan2(dx,dz)
    const extent=r<.4?18000:90000*quality
    const visibleHeight=h*Math.min(1,(extent-rr)/(.35*extent))
    tree.scale.set(visibleHeight*(.84+.28*r),visibleHeight,close?visibleHeight*(.84+.28*r):1);tree.updateMatrix()
    g.setMatrixAt(n,tree.matrix)
    color.setRGB(.72+r*.21,.80,.85+r*.16).multiplyScalar((.12+day*.97)*(near?.84+r*.37:.53+.43*r))
    g.setColorAt(n,color);g.count++
    if(close&&trunks.count<150){
     const radius=(.011+.004*r)*h
     tree.rotation.y=r*37;tree.scale.set(radius,h*.4,radius)
     tree.updateMatrix();trunks.setMatrixAt(trunks.count++,tree.matrix)
    }
    if(rr<3600&&shadow.count<450){
     tree.position.y=p.y+.49;tree.rotation.y=0;tree.scale.set(h*.45,1,h*.5)
     tree.updateMatrix();shadow.setMatrixAt(shadow.count++,tree.matrix)
    }
   }
  }
  trunks.visible=trunks.count>0;trunks.instanceMatrix.needsUpdate=true
  quadrant.needsUpdate=grass.instanceColor.needsUpdate=true
  grass.visible=grass.count>0;grass.instanceMatrix.needsUpdate=true
  shadow.instanceMatrix.needsUpdate=true
  for(const g of all){
   g.visible=g.count>0
   if(g.visible){g.instanceMatrix.needsUpdate=true;g.instanceColor.needsUpdate=true}
  }
 }
}
