import * as T from 'three'

// German number plates for the whole garage: B (Berlin), SA and the model year.
export const years={0:1955,1:1973,2:1966,3:1975,4:2011,5:1946,6:1959,7:1967,8:1986,9:1969,10:1968,11:1955,12:1957,13:1957,14:1971,15:1974,16:1992,17:1961,18:1975,19:1965,20:1959,21:1970,22:1962,23:1962,24:1977,25:1965,26:1965,27:1962,28:1968,29:1967,30:1963,31:1953,32:1960,33:1971,34:2009,35:1959,36:1991}
// [rear, front]: x, y, width, height of the plate that the model already carries, two lines?
const places={
 3:[[0,.53,.48],[0,.375,.49]],4:[[0,.6,.46],[0,.33,.46]],5:[[0,.567,.52],[0,.367,.46]],6:[[0,.42,.46],[0,.33,.37]],
 7:[[0,.56,.43],[0,.418,.44]],8:[[0,.576,.48,.12],[0,.418,.48]],9:[[0,.385,.42],[0,.34,.46]],10:[[0,.44,.46],[0,.33,.46]],
 11:[[0,.42,.46],[0,.3,.46]],12:[[0,.56,.52,.13],[0,.43,.3,.17,true]],13:[[0,.588,.48,.12],[0,.297,.5,.15]],14:[[0,.6,.46,.1],[0,.38,.46]],
 15:[[-.3,.89,.36,.22,true],[0,.56,.54]],16:[[0,.444,.29,.17,true],[0,.468,.44,.15]],17:[[0,.526,.54,.145],[0,.22,.54,.14]],18:[[0,.66,.46,.13],[0,.41,.46]],
 19:[[0,.42,.42],[0,.27,.42]],20:[[0,.29,.46,.145],[0,.26,.46,.16]],21:[[0,.58,.3,.18,true],[0,.304,.5]],22:[[0,.52,.44],[0,.3,.44]],
 23:[[0,.52,.46],[0,.28,.44]],24:[[0,.49,.46],[0,.43,.46]],25:[[0,.427,.32,.185,true],[0,.297,.32,.185,true]],26:[[0,.54,.46,.125],[0,.27,.44]],
 27:[[0,.64,.48,.12],[0,.375,.46,.11]],28:[[0,.32,.44],[0,.3,.44]],29:[[0,.526,.52,.12],[0,.283,.52,.12]],30:[[0,.535,.54,.16],[0,.4,.54,.12]],
 31:[[0,.611,.5,.12],[0,.334,.5,.12]],32:[[0,.54,.4,.095],[0,.353,.42,.09]],33:[[-.002,.597,.3,.177,true],[0,.3,.46]],34:[[0,.62,.5],[0,.4,.46]],
 35:[[0,.29,.46,.145],[0,.26,.46,.16]],36:[[0,.618,.48],[0,.452,.48]]
}
function drawn(year,double){
 const c=document.createElement('canvas'),W=c.width=double?680:1040,H=c.height=double?400:220,g=c.getContext('2d')
 g.fillStyle='#f4f4ef';g.fillRect(0,0,W,H)
 const band=double?74:92
 g.fillStyle='#0a3a9c';g.fillRect(0,0,band,H)
 g.fillStyle='#f6cf1c'
 for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.arc(band*.54+Math.sin(a)*band*.27,H*(double?.2:.32)-Math.cos(a)*band*.27,4.2,0,7);g.fill()}
 g.fillStyle='#fff';g.textAlign='center';g.font=`bold ${band*.62}px Arial`;g.fillText('D',band*.54,H*(double?.44:.86))
 g.strokeStyle='#111';g.lineWidth=9;g.beginPath();g.roundRect(5,5,W-10,H-10,20);g.stroke()
 g.fillStyle='#101010'
 const write=(s,x,y,size,width)=>{g.font=`bold ${size}px "Arial Narrow","Liberation Sans Narrow",Arial`;g.textAlign='left';g.fillText(s,x,y,width)}
 const seals=(x,y,s)=>{
  for(const [dy,color,rim] of [[-.52,'#e08a1e','#5c3a10'],[.52,'#c9ccd0','#54585d']]){
   g.fillStyle=color;g.strokeStyle=rim;g.lineWidth=3;g.beginPath();g.arc(x,y+dy*s,s*.44,0,7);g.fill();g.stroke()
  }
  g.fillStyle='#101010'
 }
 if(double){write('B',230,172,172,110);seals(405,112,74);write('SA '+year,98,362,172,545)}
 else{write('B',122,183,206,118);seals(300,110,86);write('SA',372,183,206,230);write(String(year),640,183,206,366)}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
const ray=new T.Raycaster(),from=new T.Vector3(),way=new T.Vector3()
export function fitPlates(body,id){
 const spots=places[id]
 if(!spots)return
 body.updateMatrixWorld(true)
 const origin=body.matrixWorld,frame=new T.MeshStandardMaterial({color:0x0c0d0e,roughness:.6})
 spots.forEach(([x,y,w,cover=0,double=false],k)=>{
  const dir=k?-1:1,h=w*(double?400/680:220/1040)
  const depth=(px,py)=>{
   from.set(px,py,dir*5).applyMatrix4(origin);way.set(0,0,-dir).transformDirection(origin)
   ray.set(from,way);ray.far=4.2
   const hit=ray.intersectObject(body,true).find(i=>i.object.visible&&!i.object.userData.lamp)
   return hit?5-hit.distance:null
  }
  const low=[],high=[]
  for(let u=-.48;u<.49;u+=.08){low.push(depth(x+u*w,y-h*.45));high.push(depth(x+u*w,y+h*.45))}
  const best=list=>{const v=list.filter(z=>z!==null);return v.length?Math.max(...v):null}
  const a=best(low),b=best(high),z=Math.max(a??-1,b??-1)
  if(z<0)return
  const plate=new T.Group()
  const lean=a!==null&&b!==null?Math.atan2(a-b,h*.84):0
  plate.position.set(x,y,dir*((Math.abs(lean)<.5&&a!==null&&b!==null?(a+b)/2:z)+.014));if(dir<0)plate.rotation.y=Math.PI
  plate.rotateX(Math.abs(lean)<.5?-lean:0)
  const back=new T.Mesh(new T.BoxGeometry(w+.012,Math.max(h+.012,cover),.012),frame)
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:drawn(years[id],double),roughness:.42,metalness:.05}));face.position.z=.0068
  plate.add(back,face);plate.userData.plate=true;body.add(plate)
 })
}
