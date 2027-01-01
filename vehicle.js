function chaseCar(){
 const s=min(H*.00135,W*.00205)
 c.save();c.translate(W*.5,H*.795);c.scale(s,s);c.rotate(-turn*.034)
 const coupe=car===1,spider=car===2
 const body=car===0?['#ecf0f3','#899aa3','#314354','#0e1721']:coupe?['#ffb482','#de471c','#8b160d','#330d0c']:['#7ab3a4','#145d59','#093332','#041419']
 const chrome=grad(-26,22,'#202633','#e1ecef','#767f81','#101722','#484951')
 halo(0,-4,177,38,'#03060a',1)
 for(let sign of [-1,1]){
  rect('#090c10',sign*86-16,-54,32,58,8)
  rect('#394244',sign*86-13,-3,26,2)
  line('#11171f',4,sign*70,-85,sign*107,-89)
  rect(chrome,sign*108-11,-97,22,12,5)
  halo(sign*76,15,28,12,'#fc2506',rain*.8)
 }
 function panel(color,start,...curves){
  c.beginPath();c.moveTo(...start);for(let p of curves)c.bezierCurveTo(...p);c.fillStyle=color;c.fill()
 }
 panel(grad(-143,80,...body),[-102,-66],[-64,-131,-70,-139,0,-140],[70,-139,64,-131,102,-66])
 panel(grad(-135,57,'#101c28','#587180','#101820'),[-77,-88],[-54,-130,-65,-132,0,-133],[65,-132,54,-130,77,-88])
 for(let i of [-1,1])rect('#10161d',i*35-16,-108,32,24,7)
 if(!spider){
  for(let i=0;i<6;i++)line('#c9dfef38',.7,-57-i*2,-126+i*6,57+i*2,-126+i*6)
 }else rect('#151d21',-78,-96,156,15,6)
 panel(grad(-92,80,...body),[-102,-20],[-130,-112,-75,-89,0,-89],[75,-89,130,-112,102,-20],[82,-6,-82,-6,-102,-20])
 for(let j of [-1,1]){
  line('#0a111954',1,j*72,-85,j*62,-67,j*66,-39)
  line('#ffffff70',1,j*74,-85,j*64,-67,j*68,-39)
 }
 if(coupe){
  for(let i=0;i<7;i++)rect('#14141a',-45,-82+3*i,90,1.9)
  rect('#590d0a',-104,-56,208,15,2)
 }else line('#ffffff78',1,-61,-64,61,-64)
 for(let sign of [-1,1]){
  const x=sign*84,brake=keys.has(motion.reverse?'ArrowUp':'ArrowDown')
  rect('#0c1015',x-21,-57,42,18,8)
  rect(grad(-55,14,'#ffb568','#fc2a0a','#a00902'),x-19,-55,38,14,7)
  halo(x,-48,brake?66:34,brake?46:20,'#ff2405',brake?1:.64)
  rect(brake?'#fffddb':'#ff9676',x-13,-52,26,3,2)
  rect(chrome,x-8,-20,16,10,4);rect('#0a0a0b',x-6,-18,12,7,3)
 }
 rect(chrome,-109,-30,218,14,6)
 rect('#10141b',-32,-47,64,20,3);rect('#e9e4ce',-30,-45,60,16,2)
 rect('#0f3785',-30,-45,6,16)
 label(['SL 1955','S 911','AR 1966'][car],3,-33,11,'#17202b')
 label(['✇','P O R S C H E','Alfa Romeo'][car],0,-50,car?8:13,'#fff0cf')
 c.restore()
}
