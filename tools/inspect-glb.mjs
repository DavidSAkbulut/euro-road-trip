#!/usr/bin/env node
// Euro Road Trip · GLB/glTF inspector for fast garage calibration.
// Reads ONLY the glTF JSON (accessor min/max + node transforms), so it works on
// DRACO/meshopt-compressed files too. No three.js, no buffer decoding required.
//
//   node tools/inspect-glb.mjs assets/garage/yourcar.glb
//
// Prints overall bounding box in the file's own units, a suggested `length` and
// `angle` for garage.js profiles, plus material and node names so you know which
// materials need tweaking and whether wheels are individually named.
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'

const file=process.argv[2]
if(!file){console.error('Usage: node inspect-glb.mjs <file.glb|file.gltf>');process.exit(1)}

function loadGltf(path){
 const buf=readFileSync(path)
 if(path.toLowerCase().endsWith('.gltf'))return {json:JSON.parse(buf.toString('utf8'))}
 // GLB: 12-byte header then chunks.
 const magic=buf.readUInt32LE(0)
 if(magic!==0x46546C67)throw new Error('Not a GLB (bad magic)')
 let off=12,json=null
 while(off<buf.length){
  const len=buf.readUInt32LE(off),type=buf.readUInt32LE(off+4)
  const data=buf.subarray(off+8,off+8+len)
  if(type===0x4E4F534A)json=JSON.parse(data.toString('utf8'))
  off+=8+len
 }
 if(!json)throw new Error('No JSON chunk in GLB')
 return {json}
}

// --- tiny 4x4 column-major matrix math (glTF convention) ---
const ident=()=>[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
function mul(a,b){ // a*b
 const o=new Array(16).fill(0)
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k]
 return o
}
function fromTRS(t=[0,0,0],r=[0,0,0,1],s=[1,1,1]){
 const [x,y,z,w]=r, x2=x+x,y2=y+y,z2=z+z
 const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2
 const [sx,sy,sz]=s
 return [
  (1-(yy+zz))*sx,(xy+wz)*sx,(xz-wy)*sx,0,
  (xy-wz)*sy,(1-(xx+zz))*sy,(yz+wx)*sy,0,
  (xz+wy)*sz,(yz-wx)*sz,(1-(xx+yy))*sz,0,
  t[0],t[1],t[2],1]
}
function nodeMatrix(n){
 if(n.matrix)return n.matrix.slice()
 return fromTRS(n.translation,n.rotation,n.scale)
}
function apply(m,p){
 const [x,y,z]=p
 return [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]]
}

const {json}=loadGltf(file)
const accessors=json.accessors||[]
const meshes=json.meshes||[]
const nodes=json.nodes||[]
const scene=json.scenes?.[json.scene??0]||{nodes:(nodes.map((_,i)=>i))}

const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
const matNames=new Set(),meshNames=new Set(),wheelish=[]
let prims=0,missingMinMax=0

function expand(world,acc){
 const {min,max}=acc
 if(!min||!max){missingMinMax++;return}
 for(let cx=0;cx<2;cx++)for(let cy=0;cy<2;cy++)for(let cz=0;cz<2;cz++){
  const p=apply(world,[cx?max[0]:min[0],cy?max[1]:min[1],cz?max[2]:min[2]])
  for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
 }
}
function walk(idx,parent){
 const n=nodes[idx];if(!n)return
 const world=mul(parent,nodeMatrix(n))
 const name=n.name||''
 if(/wheel|tire|tyre|rim|rad|ruota|roue/i.test(name))wheelish.push(name)
 if(n.mesh!=null){
  const m=meshes[n.mesh]
  if(m?.name)meshNames.add(m.name)
  for(const pr of m?.primitives||[]){
   prims++
   if(pr.material!=null&&json.materials?.[pr.material])matNames.add(json.materials[pr.material].name||('material_'+pr.material))
   const posIdx=pr.attributes?.POSITION
   if(posIdx!=null&&accessors[posIdx])expand(world,accessors[posIdx])
  }
 }
 for(const c of n.children||[])walk(c,world)
}
for(const r of scene.nodes)walk(r,ident())

const dim=[hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]]
const [dx,dy,dz]=dim
const longAxis=dx>=dz?'X':'Z'
// In Euro Road Trip forward is -Z, so the long axis should lie on Z.
const angle=longAxis==='X'?'Math.PI/2':'0'
const realLength=4.4 // typical classic-car length; tune per model
const ext=json.extensionsUsed||[]
const draco=ext.includes('KHR_draco_mesh_compression')
const meshopt=ext.includes('EXT_meshopt_compression')

const f=n=>Number.isFinite(n)?n.toFixed(3):String(n)
console.log('\n=== '+basename(file)+' ===')
const a=json.asset||{}
const extras=a.extras||{}
console.log('generator:',a.generator||'(none)')
if(a.copyright)console.log('copyright:',a.copyright)
if(extras.title||extras.author||extras.license||extras.source){
 console.log('sketchfab :',[extras.title,extras.author,extras.license].filter(Boolean).join('  ·  '))
 if(extras.source)console.log('source url:',extras.source)
}else if(!a.copyright)console.log('license   : (no embedded author/license metadata — verify on Sketchfab)')
console.log('primitives:',prims,draco?'(DRACO)':'',meshopt?'(meshopt)':'',missingMinMax?`[${missingMinMax} prims missing min/max]`:'')
console.log('bbox min : ['+lo.map(f).join(', ')+']')
console.log('bbox max : ['+hi.map(f).join(', ')+']')
console.log('size XYZ : ['+dim.map(f).join(', ')+']   (in file units)')
console.log('long axis:',longAxis,'-> suggested profile angle:',angle)
console.log('center   : ['+[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2].map(f).join(', ')+']')
console.log('\nSuggested garage.js profile (tune length/eye/rear after viewing):')
console.log(" {file:'"+basename(file).replace(/\.(glb|gltf)$/i,'')+"',length:"+realLength+",angle:"+angle+",eye:[-.35,1.05,-.3],rear:[.7,.6,2.2]},")
console.log('\nmaterials ('+matNames.size+'): '+[...matNames].join(', '))
console.log('mesh names ('+meshNames.size+'): '+[...meshNames].slice(0,40).join(', ')+(meshNames.size>40?' …':''))
console.log('wheel-like node names ('+wheelish.length+'): '+(wheelish.length?wheelish.join(', '):'(none — wheels will be static unless geometry is split)'))
console.log('')
