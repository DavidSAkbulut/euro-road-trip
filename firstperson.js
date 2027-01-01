import * as T from 'three'

// Through the driver's own eyes the head, neck and chest are not drawn: they sit
// where the camera is and would otherwise stand in the picture. Arms and lap stay.
export function ownBody({root,bone}){
 const trunk=new Set(),whole=[],done=new Set(),own={value:0}
 bone.Chest.traverse(o=>{if(o.isBone)trunk.add(o)})
 for(const side of ['Left','Right'])bone[side+'Arm'].traverse(o=>trunk.delete(o))
 root.traverse(o=>{
  if(!o.isMesh)return
  if(!o.isSkinnedMesh){
   let p=o.parent;while(p&&!p.isBone)p=p.parent
   if(!p||trunk.has(p))whole.push(o)
   return
  }
  const {skinIndex,skinWeight,position}=o.geometry.attributes,share=new Float32Array(position.count)
  let most=0
  for(let i=0;i<position.count;i++){
   for(let k=0;k<4;k++)if(!trunk.has(o.skeleton.bones[skinIndex.getComponent(i,k)]))share[i]+=skinWeight.getComponent(i,k)
   most=Math.max(most,share[i])
  }
  if(most<.5){whole.push(o);return}
  o.geometry.setAttribute('limb',new T.BufferAttribute(share,1))
  // Sleeves and hands often share one material; it must be changed only once.
  for(const m of [o.material].flat())if(!done.has(m)){done.add(m);cut(m,own)}
 })
 return {show(seenByDriver){own.value=seenByDriver?1:0;for(const o of whole)o.visible=!seenByDriver}}
}
function cut(material,own){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer)
  shader.uniforms.uOwn=own
  shader.vertexShader='attribute float limb;varying float vLimb;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLimb=limb;')
  shader.fragmentShader='uniform float uOwn;varying float vLimb;\n'+shader.fragmentShader.replace(/void main\(\)\s*\{/,found=>found+'\nif(uOwn>.5&&vLimb<.5)discard;')
 }
 material.customProgramCacheKey=function(){return key.call(this)+'|limbs'}
 material.needsUpdate=true
}
