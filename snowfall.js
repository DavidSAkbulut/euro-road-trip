import * as T from 'three'

// Snow outside the 3D cars, seen from a seat: real flakes around the car that the
// roof and the doors hide. None of them exists between the windscreen and the boot.
const COUNT=4200,SPAN=34
const vertex=`
attribute vec4 seed;attribute vec2 corner;
uniform float uTime,uTravel,uSpeed,uSnow;uniform vec4 uScreen;uniform vec3 uCabin;
varying vec2 vCorner;varying float vFade;
void main(){
 float fall=uTime*(.8+.9*seed.w)+seed.y*9.;
 vec3 p=vec3((seed.x-.5)*26.+.35*sin(uTime*(.6+seed.w)+seed.y*40.),8.4-mod(fall,9.),mod(seed.z*${SPAN}.+uTravel,${SPAN}.)-29.);
 // uScreen: the windscreen's depth, slope, middle height and the roof; uCabin: half width, tail, margin.
 float front=uScreen.x+uScreen.y*(min(p.y,uScreen.w)-uScreen.z)-uCabin.z;
 bool indoors=abs(p.x)<uCabin.x&&p.y<uScreen.w&&p.z>front&&p.z<uCabin.y;
 // A moving flake leaves a short smear.
 p.z-=step(0.,corner.y)*min(.16,uSpeed*.005);
 vec4 view=modelViewMatrix*vec4(p,1.);
 view.xy+=corner*(.015+.022*seed.w*seed.w)*(.75+.05*min(20.,-view.z));
 vCorner=corner;
 vFade=indoors||seed.w>.25+.75*uSnow?0.:smoothstep(.5,1.5,-view.z)*(1.-smoothstep(20.,30.,-view.z))*(.65+.35*seed.y);
 gl_Position=vFade>0.?projectionMatrix*view:vec4(0.,0.,2.,1.);
}`
const fragment=`
uniform float uLight;varying vec2 vCorner;varying float vFade;
void main(){
 float soft=1.-smoothstep(.35,1.,length(vCorner));if(soft<.01)discard;
 gl_FragColor=vec4(vec3(.93,.96,1.)*uLight,soft*vFade*.95);
 #include <colorspace_fragment>
}`
export function snowfall(root){
 const seeds=new Float32Array(COUNT*16),corners=new Float32Array(COUNT*8),index=[]
 for(let i=0;i<COUNT;i++){
  const s=Array.from({length:4},Math.random)
  ;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach((at,j)=>{seeds.set(s,i*16+j*4);corners.set(at,i*8+j*2)})
  const a=i*4;index.push(a,a+1,a+2,a,a+2,a+3)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(COUNT*12),3))
 geometry.setAttribute('seed',new T.BufferAttribute(seeds,4))
 geometry.setAttribute('corner',new T.BufferAttribute(corners,2))
 geometry.setIndex(index)
 const uniforms={uTime:{value:0},uTravel:{value:0},uSpeed:{value:0},uSnow:{value:0},uLight:{value:1},uScreen:{value:new T.Vector4()},uCabin:{value:new T.Vector3()}}
 const flakes=new T.Mesh(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment,uniforms}))
 flakes.name='Snowfall';flakes.frustumCulled=false;flakes.visible=false;root.add(flakes)
 return function update(car3d,fit,{time=0,snow=0,boom=1,day=1,travel=0,speed=0}={}){
  flakes.visible=!!car3d&&boom<.5&&snow>.03
  if(!flakes.visible)return
  flakes.position.copy(car3d.position);flakes.quaternion.copy(car3d.quaternion)
  const length=car3d.userData.length||4.4
  uniforms.uScreen.value.set(fit.c[0],Math.max(0,fit.c[2]),fit.mid,fit.high+.4)
  uniforms.uCabin.value.set(1.15,length/2+.15,.12)
  uniforms.uTime.value=time;uniforms.uTravel.value=travel%SPAN;uniforms.uSpeed.value=Math.abs(speed)/3.6
  uniforms.uSnow.value=Math.min(1,snow);uniforms.uLight.value=.25+.75*day
 }
}
