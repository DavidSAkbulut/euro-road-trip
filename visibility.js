import * as T from 'three'

// A conservative envelope around the driver's forward frustum in body space.
// Reject only triangles wholly outside one half-space. Retained indices refer
// to the exact GLB vertex buffers, including normals, tangents and UVs.
const views=new WeakMap()
export function dropView(body){
 for(const p of views.get(body)||[])p.cabin.dispose()
 views.delete(body)
}
const point=new T.Vector3(),matrix=new T.Matrix4(),inverse=new T.Matrix4()
function bits(v,eye){
 const depth= -eye[2]-v.z+.04
 const x=v.x-eye[0],y=v.y-eye[1]
 return (depth<0?1:0)|(x>1.62*depth?2:0)|(x< -1.62*depth?4:0)|
        (y>.77*depth?8:0)|(y< -.9*depth?16:0)
}
export async function prepareView(body){
 const eye=body.userData.eye
 if(!eye)return
 body.updateWorldMatrix(true,true)
 const relative=body.matrixWorld.clone().invert(),jobs=[],parts=[]
 body.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.morphTargetInfluences||o.children.length||Array.isArray(o.material)||/^mirror/.test(o.material.name))return
  const g=o.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  if(g.index?.count>2400&&g.drawRange.count===Infinity)jobs.push([o,relative.clone().multiply(o.matrixWorld)])
 })
 let started=performance.now()
 for(const [object,transform] of jobs){
  const full=object.geometry,pos=full.attributes.position,index=full.index.array
  const mask=new Uint8Array(pos.count)
  for(let i=0;i<pos.count;i++)mask[i]=bits(point.fromBufferAttribute(pos,i).applyMatrix4(transform),eye)
  const out=new index.constructor(index.length)
  let count=0
  for(let j=0;j<index.length;j+=3){
   const a=index[j],b=index[j+1],c=index[j+2]
   if(mask[a]&mask[b]&mask[c])continue
   out[count++]=a;out[count++]=b;out[count++]=c
  }
  if(count<index.length*.92){
   const cabin=new T.BufferGeometry()
   for(const name in full.attributes)cabin.setAttribute(name,full.attributes[name])
   cabin.setIndex(new T.BufferAttribute(out.slice(0,count),1))
   cabin.boundingBox=full.boundingBox
   if(!full.boundingSphere)full.computeBoundingSphere()
   cabin.boundingSphere=full.boundingSphere
   parts.push({object,full,cabin})
  }
  if(performance.now()-started>5){
   await new Promise(resolve=>setTimeout(resolve,0));started=performance.now()
  }
 }
 views.set(body,parts)
}
export function forwardView(camera,body){
 const parts=views.get(body)
 if(!parts?.length)return null
 inverse.copy(body.matrixWorld).invert()
 matrix.multiplyMatrices(inverse,camera.matrixWorld).multiply(camera.projectionMatrixInverse)
 // A convex envelope contains the frustum iff it contains all eight corners.
 for(let i=0;i<8;i++){
  point.set(i&1?1:-1,i&2?1:-1,i&4?1:-1).applyMatrix4(matrix)
  if(bits(point,body.userData.eye))return null
 }
 for(const p of parts)p.object.geometry=p.cabin
 return parts
}
