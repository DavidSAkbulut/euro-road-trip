import * as T from 'three'
import {asset,steady} from './quality.js'

// Project to a latitude/longitude target. Blend the panorama's lateral
// overlap, and use the spherical HDR environment above/below the lake band.
export function panoramaLibrary(renderer,loader,hdr,skies){
 const cache=new Map()
 const quad=new T.PlaneGeometry(2,2),camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const scene=new T.Scene()
 const material=new T.ShaderMaterial({
  uniforms:{image:{value:null},sphere:{value:null},lake:{value:0},yaw:{value:0},offset:{value:0},vertical:{value:1}},
  vertexShader:'varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 st; uniform sampler2D image,sphere;uniform float lake,yaw,offset,vertical;
   void main(){
    float lat=(st.y-.5)*3.14159265;
    // Give the forward field of view more source pixels, keeping a continuous 360° wrap.
    float angle=(st.x-.25)*6.2831853;
    float lon=fract(st.x+yaw+.109*sin(angle));
    
    float v=mix(.5+offset+vertical*lat,.363+1.13*tan(clamp(lat,-.55,.97)),lake);
    vec3 base=texture2D(sphere,st).rgb;
    vec3 a=texture2D(image,vec2(.044+.956*lon,v)).rgb;
    vec2 px=1./vec2(textureSize(image,0));
    vec2 uv=vec2(.044+.956*lon,v);
    vec3 blur=.25*(texture2D(image,uv+vec2(px.x,0.)).rgb+texture2D(image,uv-vec2(px.x,0.)).rgb+texture2D(image,uv+vec2(0.,px.y)).rgb+texture2D(image,uv-vec2(0.,px.y)).rgb);
    vec3 c=max(a+(a-blur)*.65,vec3(0.));
    float seam=smoothstep(.967,1.,lon);
    c=mix(c,texture2D(image,vec2(.956*(lon-1.)+.044,v)).rgb,seam);
    float band=smoothstep(.01,.145,v)*(1.-smoothstep(.82,.995,v));
    gl_FragColor=vec4(mix(base,c,band),1.);
   }`
 })
 scene.add(new T.Mesh(quad,material))
 function request(name,env){
  if(cache.has(name))return
  const entry={target:null}
  cache.set(name,entry)
  const ai=name==='lake'||name==='pass'||name.length===2
  const job=steady(()=>ai?loader.loadAsync(asset('scenery/'+(name.length===2?name+'/main':'swiss/'+name)+'.webp')):hdr.loadAsync(asset(name+'.hdr')))
  job.then(texture=>{
   if(cache.get(name)!==entry){texture.dispose();return}
   if(ai){
    texture.colorSpace=T.SRGBColorSpace
    const width=renderer.capabilities.maxTextureSize>=4096&&innerWidth>1450?4096:2048
    const target=new T.WebGLRenderTarget(width,width/2,{depthBuffer:false})
    entry.target=target
    material.uniforms.image.value=texture;material.uniforms.sphere.value=env;material.uniforms.lake.value=name==='lake'?1:name==='de'?.42:0
    const [yaw,offset,vertical]=({at:[.38,0,.67],fr:[.48,0,.52],it:[.101,-.068,.78],no:[.25,-.032,.72],de:[.335,.127,.48],pass:[.29,-.035,.52]})[name]||[.30,0,.32]
    material.uniforms.yaw.value=yaw;material.uniforms.offset.value=offset;material.uniforms.vertical.value=vertical
    const old=renderer.getRenderTarget()
    renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(old)
    texture.dispose();material.uniforms.image.value=null;texture=target.texture
   }
   texture.wrapS=T.RepeatWrapping
   skies[name]=texture
  }).catch(err=>{cache.delete(name);console.warn(name,err)})
 }
 return function update(name,env,u,preload){
  request(name,env)
  if(preload&&skies[name])request(preload,env)
  if(u.fade.value<1)return
  for(const [key,item] of cache){
   if(key===name||key===preload||skies[key]===u.dest.value)continue
   if(item.target)item.target.dispose()
   else skies[key]?.dispose()
   delete skies[key];cache.delete(key)
  }
  u.src.value=u.dest.value
 }
}
