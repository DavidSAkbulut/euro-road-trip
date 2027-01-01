// Gameplay calibrations, not measured manufacturer data. Ratios in rpm per km/h.
function tune(base,mass,front,grip,steer,spring,damping,roll,drive,torque,idle,redline,gears,cyl,bank,timbre){
 return {base,mass,front,grip,steer,spring,damping,roll,drive,torque,idle,redline,gears,cyl,bank,timbre}
}
const chassis=[
 tune(2.4,1300,.51,.85,.16,1.42,.63,.009,'R',260,760,6400,[130,77,51,34],6,.12,.48), // 300 SL
 tune(2.27,1080,.4,.92,.13,1.6,.69,.007,'R',215,880,6900,[149,92,65,47,36],6,.37,.69),
 tune(2.25,990,.53,.83,.17,1.29,.58,.011,'R',145,820,6500,[158,98,68,51,39],4,.19,.64),
 tune(2.27,1190,.395,1.02,.113,1.78,.7,.006,'R',345,900,6800,[109,67,45,31],6,.41,.8), // 930
 tune(2.65,1485,.42,1.14,.085,2.1,.76,.004,'R',535,1050,9000,[133,94,71,55,45,36,29],8,.05,.97),
 tune(3.35,1940,.57,.72,.24,1.05,.44,.014,'R',290,610,4100,[92,53,31],8,.73,.22),
 tune(3.1,1700,.54,.79,.205,1.19,.51,.012,'R',310,680,4800,[114,70,48,32],6,.29,.32),
 tune(2.11,765,.52,.86,.14,1.48,.57,.010,'R',102,850,6200,[159,101,70,48],4,.25,.72),
 tune(2.4,585,.62,.68,.23,.94,.39,.019,'F',39,830,5900,[198,114,71,48],2,.58,.54),
 tune(2.74,1435,.558,.955,.151,1.62,.59,.0087,'R',510,805,6650,[115,77,55,39],8,.86,.42), // Mustang
 tune(2.74,1610,.531,1.04,.126,1.85,.72,.0066,'R',565,710,6500,[121,81,58,43,33,26],8,.68,.56),
 tune(2.4,1295,.505,.88,.156,1.45,.64,.0085,'R',275,750,6400,[131,78,50,34],6,.14,.5),
 tune(2.7,790,.43,.7,.2,1.05,.46,.015,'R',95,780,4800,[150,92,63,43],4,.42,.33),     // 12 VW Beetle 1957
 tune(2.5,1330,.52,.9,.14,1.5,.6,.009,'R',240,720,5600,[135,85,60,42],8,.3,.6),       // 13 BMW 507
 tune(2.3,990,.48,.95,.13,1.45,.62,.009,'R',177,850,6400,[150,95,66,47],4,.22,.62),   // 14 BMW 2002 tii
 tune(3.2,1900,.55,.7,.22,1.15,.5,.013,'R',210,600,4200,[110,66,42,29],6,.5,.3),      // 15 Toyota BJ 4x4
 tune(2.4,1260,.52,1.08,.1,1.9,.74,.006,'R',294,1000,8000,[140,95,70,54,42],2,.1,.85),// 16 Mazda RX-7
 tune(2.3,650,.63,.82,.16,1.3,.55,.012,'F',70,900,6000,[160,100,70,50],4,.3,.5),      // 17 Mini Cooper
 tune(2.9,1650,.54,.82,.17,1.3,.54,.011,'R',330,650,5200,[120,74,50,34],8,.72,.3),    // 18 Camaro 1975
 tune(2.6,1150,.49,1,.12,1.7,.66,.008,'R',490,750,6000,[125,82,58,42],8,.8,.6),       // 19 Shelby Cobra 427
 tune(3.3,2150,.58,.72,.2,1,.45,.013,'F',380,560,4600,[100,62,40,28],8,.66,.25),      // 20 Cadillac Eldorado
 tune(2.5,955,.5,.8,.17,1.25,.55,.011,'R',89,800,5600,[150,95,66,47],4,.28,.4),       // 21 VAZ-2101 Lada
 tune(2.02,665,.41,.7,.2,1.1,.46,.014,'R',55,800,4800,[165,100,66,47],4,.45,.45),      // 22 ZAZ-965
 tune(2.55,880,.47,1.12,.095,2,.78,.005,'R',300,1100,7500,[140,98,74,56,44],12,.6,.9),// 23 Ferrari 250 GTO
 tune(3.1,1900,.56,.74,.19,1.05,.46,.012,'R',300,580,4800,[108,66,44,30],8,.6,.28),   // 24 Ford LTD Wagon
 tune(2.75,1380,.55,.9,.15,1.55,.6,.009,'R',380,720,6200,[125,80,56,40],8,.7,.5),     // 25 Mustang 1965
 tune(2.4,500,.38,.68,.22,1,.42,.017,'R',30,900,5400,[170,108,72,50],2,.6,.5),        // 26 Fiat 500F
 tune(2.4,950,.5,.82,.16,1.3,.56,.011,'R',72,820,5800,[155,98,68,48],4,.25,.5),       // 27 Fiat 1300
 tune(2.35,720,.42,.9,.13,1.5,.62,.009,'R',52,950,6400,[160,102,72,52],4,.2,.62),     // 28 Fiat 850 Spider
 tune(2.4,1080,.5,.88,.15,1.45,.6,.01,'R',130,780,5800,[150,95,66,47],4,.25,.55),     // 29 MGB GT
 tune(3,1750,.57,.74,.19,1.1,.48,.012,'R',260,600,4800,[110,68,44,30],8,.62,.3),      // 30 Chevy C10 pickup
 tune(3.3,2100,.58,.72,.2,1,.45,.013,'R',300,560,4600,[102,62,40,28],8,.64,.26),      // 31 Cadillac 75
 tune(3.1,1800,.56,.74,.19,1.05,.47,.012,'R',280,580,4800,[108,66,44,30],8,.6,.28),   // 32 Chrysler Saratoga
 tune(2.3,1100,.52,1.05,.12,1.85,.72,.007,'R',420,850,7800,[140,92,66,50,40],6,.4,.72),// 33 Nissan Fairlady Z
 tune(2.7,1550,.49,1.16,.1,2,.76,.005,'R',820,700,7000,[118,76,55,42,32],8,.55,.75),  // 34 Mercedes SLR Stirling Moss
 tune(3.3,2150,.58,.72,.2,1,.45,.013,'F',380,560,4600,[100,62,40,28],8,.66,.25),      // 35 Cadillac Eldorado
 tune(2.5,1010,.53,.86,.16,1.35,.56,.01,'R',124,850,6000,[150,96,67,49,40],4,.27,.46) // 36 Tofaş Şahin 1.6
]
const drivetrain={
 // Shown on the displays: R, or the forward gear.
 get label(){return motion.reverse?'R':'D'+(this.gear+1)},
 id:-1,gear:0,rpm:800,shift:0,throttle:0,boost:0,
 step(p,dt,demand){
  const ratios=p.gears,kph=Math.abs(speed)
  if(this.id!==car){
   this.id=car;this.gear=0;this.shift=this.throttle=this.boost=0
   while(this.gear<ratios.length-1&&kph*ratios[this.gear]>p.redline*.55)this.gear++
   this.rpm=Math.max(p.idle,kph*ratios[this.gear])
  }
  this.throttle+=(demand-this.throttle)*(1-Math.exp(-dt/(demand>this.throttle?.15:.074)))
  const gas=this.throttle
  this.shift=Math.max(0,this.shift-dt)
  const rpm=ratios[this.gear]*kph
  if(motion.reverse){if(this.gear){this.gear=0;this.shift=.24}}
  else if(!this.shift){
   const next=ratios[this.gear+1],prev=ratios[this.gear-1]
   if(next&&rpm>p.redline*(.48+.46*gas)){this.gear++;this.shift=car===4?.09:p.cyl===8?.42:.31}
   else if(prev&&rpm<p.redline*(.2+.22*gas)&&prev*kph<p.redline*(.46+.43*gas)){
    this.gear--;this.shift=.24
   }
  }
  const ratio=ratios[this.gear]
  const target=Math.min(p.redline,Math.max(p.idle+gas*890,kph*ratio))
  this.rpm+=(target-this.rpm)*(1-Math.exp(-dt/(this.shift?.087:.12)))
  const rev=this.rpm/p.redline
  this.boost+=(gas*Math.min(1,Math.max(0,(rev-.32)*5))-this.boost)*(1-Math.exp(-dt/.48))
  const torque=p.torque*(1-.79*(rev-.63)**2)*(car===3?.67+.33*this.boost:1)
  return torque*ratio*.377*.88/p.mass*(this.shift?.24:1)*(rev>.997?0:1)
 }
}
