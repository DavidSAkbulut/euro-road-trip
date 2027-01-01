import * as T from 'three'
import {asset} from './quality.js'

// Share a single GPU texture across the four architectural styles.
export function villageWalls(loader) {
 const atlas=loader.load(asset('scenery/walls.webp'))
 atlas.colorSpace=T.SRGBColorSpace
 atlas.anisotropy=8
 const material=new T.MeshStandardMaterial({map:atlas,roughness:.84})
 const styles=Array.from({length:4},(_,i)=>{
  const geometry=new T.BoxGeometry()
  const uv=geometry.attributes.uv
  for(let j=0;j<uv.count;j++){
   uv.setXY(j,(i%2+.012+uv.getX(j)*.976)*.5,(1-(i>>1)+.012+uv.getY(j)*.976)*.5)
  }
  return geometry
 })
 return {material,styles}
}

// Reuse a single meadow tuft silhouette, varying blade direction and colour.
export function vergeMaterial(){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=128
 const ctx=canvas.getContext('2d')
 let state=43
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<860;i++){
  const x=12+random()*488,y=129-(18+random()**2*99)*Math.sin(Math.PI*x/512)**.38
  const dx=(random()-.46)*52
  const g=ctx.createLinearGradient(x,128,x,y)
  g.addColorStop(0,'#2c341c')
  g.addColorStop(1,['#988b54','#9b9f5e','#b3ad68','#69763d','#5f6b3b'][i%5])
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-2,128)
  ctx.quadraticCurveTo(x,96,x+dx,y);ctx.quadraticCurveTo(x+3,96,x+2,128);ctx.fill()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.42})
}
