import * as T from 'three'

// The two hair meshes are rigidly weighted to Head. Generate in bind space
// once, then let the same bone carry both the silhouette and the fine hairs.
export function groomAdam(scene){
 const patches=[]
 scene.traverse(o=>{if(/^Wolf3D_(Hair|Beard)$/.test(o.material?.name))patches.push(o)})
 if(!patches.length)return
 const positions=[],colors=[],normals=[],index=[]
 let seed=501
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const v=()=>new T.Vector3(),a=v(),b=v(),c=v(),n=v(),root=v(),flow=v(),across=v(),tmp=v()
 for(const mesh of patches){
  const beard=mesh.material.name.endsWith('Beard')
  const g=mesh.geometry,{position,normal}=g.attributes,idx=g.index.array
  const m=mesh.material
  m.color.setHex(beard?0x35241e:0x30201c)
  m.roughness=beard?.94:.82
  m.normalScale.setScalar(beard?.32:.46)
  const tone=new Float32Array(position.count*3)
  for(let i=0;i<position.count;i++){
   root.fromBufferAttribute(position,i)
   const w=Math.abs(root.x)
   const cheek=beard?T.MathUtils.smoothstep(root.y,1.63,1.70)*T.MathUtils.smoothstep(w,.022,.066):0
   const fade=beard?cheek:1-T.MathUtils.smoothstep(root.y,1.68,1.77)
   const value=.78+fade*1.05+.19*Math.sin(root.x*151+root.y*95)
   if(beard&&w>.032&&root.z>.05){
    const edge=T.MathUtils.smoothstep(root.y+.658*root.z,1.725,1.742)
    position.setX(i,root.x-Math.sign(root.x)*edge*.0025)
    position.setZ(i,root.z-edge*.0015)
   }
   tone.set([value,value*.97,value*.93],3*i)
  }
  g.setAttribute('color',new T.BufferAttribute(tone,3))
  m.vertexColors=true
  for(let i=0;i<idx.length;i+=3){
   const ia=idx[i],ib=idx[i+1],ic=idx[i+2]
   a.fromBufferAttribute(position,ia);b.fromBufferAttribute(position,ib);c.fromBufferAttribute(position,ic)
   const area=tmp.crossVectors(b.sub(a),c.sub(a)).length()*.5
   const count=Math.floor(area*(beard?205000:72000)+random())
   for(let j=0;j<count;j++){
    const u=Math.sqrt(random()),s=u*random(),t=u-s
    root.copy(a).addScaledVector(b,s).addScaledVector(c,t)
    n.fromBufferAttribute(normal,ia).multiplyScalar(1-u)
     .addScaledVector(tmp.fromBufferAttribute(normal,ib),s)
     .addScaledVector(tmp.fromBufferAttribute(normal,ic),t).normalize()
    const {x,y,z}=root,side=Math.sign(x)
    const top=T.MathUtils.smoothstep(y,1.747,1.817)
    const wave=Math.sin(180*x+95*z+50*y)*.14
    const lip=beard&&z>.108&&y>1.653&&Math.abs(x)<.04
    if(beard)flow.set(lip?side*.95:-side*.22+wave,-1,lip?-.08:-.25)
    else flow.set(-.56*top+wave,-1+1.24*top,-.25-.82*top)
    flow.addScaledVector(n,-n.dot(flow)).normalize()
    across.crossVectors(n,flow).normalize()
    flow.addScaledVector(across,(random()-.5)*(beard?.68:.27)).normalize()
    const len=(beard?(lip?.0035:.005):.006+.008*top)*(.46+random()*.83)
    const width=(beard?.00028:.00042)*(.45+random()*.85)
    const lift=len*(.09+random()*.115),color=(.42+random()**3*2.55)*(beard?1:.87)
    const start=positions.length/3
    for(let k=0;k<3;k++){
     const f=k*.5
     for(const sign of [-1,1]){
      tmp.copy(root).addScaledVector(flow,len*f).addScaledVector(n,.00009+lift*(k===1?1:k===2?.65:0))
       .addScaledVector(across,width*(1-.97*f)*sign+wave*len*f*f)
      positions.push(tmp.x,tmp.y,tmp.z);normals.push(n.x,n.y,n.z)
      const shade=color*(.66+.34*f)
      colors.push(.049*shade,.025*shade,.015*shade)
     }
    }
    for(let k=start;k<start+4;k+=2)index.push(k,k+2,k+1,k+1,k+2,k+3)
   }
  }
 }
 const base=patches[0],joint=base.geometry.attributes.skinIndex.getX(0)
 const geo=new T.BufferGeometry()
 for(const [name,data] of Object.entries({position:positions,normal:normals,color:colors}))geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
 geo.setIndex(index)
 geo.applyMatrix4(base.skeleton.boneInverses[joint].clone().multiply(base.bindMatrix))
 const strands=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide,envMapIntensity:.35}))
 strands.name='Adam strands'
 base.skeleton.bones[joint].add(strands)
 return strands
}
