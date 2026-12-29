import {clamp,glow,star,palette,shards,cut,seal} from './astral.js'
const {sin,cos,PI}=Math,tau=2*PI
function facet(c,fill,...v){
 c.fillStyle=fill;c.beginPath();c.moveTo(v[0],v[1])
 for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1])
 c.closePath();c.fill()
}
function ribbon(c,points,width,hue){
 c.beginPath();c.moveTo(...points[0])
 for(let i=1;i<points.length;i++)c.lineTo(...points[i])
 c.strokeStyle=hue;c.lineWidth=width;c.stroke()
}
function prism(c,k,h,w){
 const [ink,mid,hi]=palette[k]
 facet(c,ink,0,-h,-w,-h*.34,-w*.53,0,w*.53,0,w,-h*.29)
 facet(c,mid,0,-h,-w,-h*.34,0,-h*.14,w,-h*.29)
 facet(c,hi,0,-h,0,-h*.14,w*.45,-h*.23)
 facet(c,hi,-w,-h*.34,0,-h*.14,-w*.32,0)
}
function feather(c,x,y,theta,L,hue){
 c.save();c.translate(x,y);c.rotate(theta)
 c.fillStyle=hue;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(L*.19,-L*.28,L,-L*.28)
 c.quadraticCurveTo(L*.5,-L*.1,L*.42,0);c.lineTo(L*.5,-L*.07)
 c.quadraticCurveTo(L*.21,L*.05,0,0);c.fill();c.restore()
}
export function invocation(c,p,s,key,cheap){
 const {id,t,charge}=p.cast
 if(!s.ultimate&&!s.cost)return
 const reach=s.reach,active=s.frames[0],q=clamp(t/active),u=clamp(t/s.end)
 const fade=clamp((s.end-t)/9),pulse=q*fade
 const [dark,tint,hot]=palette[key]
 c.save()
 c.globalAlpha*=fade
 if(s.ultimate||id==='rail'||id==='crush'){
  // Converging sparks stop arriving on the first contact frame.
  const n=cheap?5:13
  for(let i=0;i<n;i++){
   const h=(i*.382+t*.043+charge*.012)%1,theta=i*2.39+q*1.1,r=(1-h*h)*177
   if(q<1){
    const x=cos(theta)*r,y=-94+sin(theta)*r*.68
    cut(c,x,y,6+12*h,theta,key,.46)
   }
  }
 }
 if(p.job==='tech'&&(id==='rail'||id==='laser'||s.ultimate)){
  const heat=charge/40
  for(let i=0;i<3;i++){
   c.save();c.translate(108+i*26,-90+sin(u*8+i)*5);c.scale(.34,1);c.rotate(-t*.12+i+heat*2)
   const rad=24+i*11+heat*16
   for(let j=0;j<6;j++){
    c.rotate(PI/3)
    facet(c,j%2?'#ffcd70':'#81ecff',rad,0,rad+4,-13,rad+10,1,rad,13)
   }
   c.restore()
  }
  if(s.ultimate)for(const d of [-1,1]){
   const h=93+114*sin(u*PI),x=115+63*d+q*27,y=-h-31*d
   c.save();c.translate(x,y);seal(c,0,0,49,'gold',t*.06)
   c.rotate(.49);facet(c,'#222747',-48,-12,7,-14,46,-7,44,7,6,14,-48,12)
   facet(c,'#ffb251',-37,-10,11,-11,0,0,-29,-3)
   cut(c,14,0,36,0,'blade',.48)
   if(t>active&&t<43)cut(c,118,0,76,0,'gold',.9)
   c.restore()
  }
 }else if(p.job==='shade'&&(s.ultimate||id==='execute'||id==='ambit')){
  const R=(s.ultimate?107:53)*pulse
  c.translate(reach*.52,-144)
  glow(c,0,0,R*1.6,R*1.6,'blood',.82)
  c.beginPath();c.arc(0,0,R,0,tau);c.fillStyle='#380929ce';c.fill()
  c.fillStyle='#ff4879';c.beginPath();c.arc(0,0,R,-1.35,1.49)
  c.bezierCurveTo(R*.99,R*.28,R*.96,-R*.5,R*.21,-R*.98);c.fill()
  for(let i=0;i<(cheap?4:9);i++){
   const a=t*.067+i*2.4,r=R*(1.19+i%3*.22)
   feather(c,r*cos(a),r*sin(a)*.94,a+2.2,21+9*sin(i+t*.05),i%2?'#ff9086':'#b72057')
  }
 }else if(p.job==='blade'&&s.ultimate){
  const n=p.route==='heavy'?3:7
  for(let j=0;j<n;j++){
   const f=(j-(n-1)/2)/n,a=f*1.86
   c.save();c.translate(212+f*455,-179-108*cos(a)+clamp((t-35)/10)*164)
   c.rotate(a+PI+.36);c.scale(pulse,pulse)
   prism(c,key,p.route==='heavy'?137:98,p.route==='heavy'?18:10)
   cut(c,0,0,23,0,'gold',.43);star(c,0,9,10,'gold',a)
   c.restore()
  }
 }else if(p.job==='mage'&&s.ultimate){
  for(let i=0;i<(cheap?3:6);i++){
   const a=i*PI/3+t*.071,h=1-clamp((t-26)/15)
   const x=232+cos(a)*208*h,y=-164+sin(a)*68*h
   c.save();c.translate(x,y);c.rotate(a)
   prism(c,i%2?'ice':'mage',35*pulse,9*pulse)
   star(c,0,0,10,'gold',-a);c.restore()
  }
 }else if(p.job==='soul'&&s.ultimate){
  // A horned guardian forms behind the caster.
  c.translate(211,-125-69*sin(u*PI));c.scale(pulse,pulse)
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   facet(c,'#083d53cd',0,-44,65,-71,48,-12,30,27,0,54)
   facet(c,tint,0,-27,64,-69,25,-1,0,33)
   facet(c,'#23596f',0,-9,39,-6,57,25,11,14,0,36)
   cut(c,18,3,14,-.38,'gold',.78)
   for(let j=0;j<4;j++)feather(c,25,8+j*4,-1.12+.31*j,109+sin(u*6)*28-j*11,j%2?'#bafdef':'#38d5aa')
   c.restore()
  }
  star(c,0,-18,18,'gold',u)
 }else if(p.job==='saint'&&(id==='aegis'||s.ultimate)){
  c.translate(120,-90);c.scale(pulse,pulse)
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   for(let i=0;i<8;i++)feather(c,17,0,-1.2+i*.23+sin(u*6)*.16,166-i*10,i%2?'#ffe196bd':'#fff7daef')
   c.restore()
  }
  cut(c,0,-15,112,PI/2,'gold',.97);cut(c,0,-41,70,0,'gold',.87)
 }
 c.restore()
}
export function aftermath(c,s,e,u,key,cheap){
 if(!s.cost&&!s.ultimate)return
 const end=e.value===s.frames.length-1
 if(!end&&!s.charge)return
 const [ink,mid,hi]=palette[key],w=s.reach
 c.save()
 if(s.fx==='beam'||s.fx==='gun'){
  const points=[]
  for(let i=0;i<=15;i++)points.push([91+i*(w-91)/15,-10+sin(11*i+u*30)*(8+13*sin(PI*i/15))])
  ribbon(c,points,5,mid+'91');ribbon(c,points,1.5,hi)
 }else if(s.burn||s.freeze||s.charge||s.fx==='earth'||s.lift||e.type==='plunge'){
  const n=cheap?4:s.ultimate?11:7
  for(let i=0;i<n;i++){
   const a=clamp((u-i*.025)*1.25),height=sin(PI*a)*(.58+.42*cos(i*4)**2)*(s.ultimate?202:128)
   c.save();c.translate((i+.58)*w/n,68)
   c.rotate(.37*sin(i*3.8)+.22)
   if(s.burn)feather(c,0,0,-1.15,height,i%2?'#ff6b2899':'#ffb350b0')
   else prism(c,key,height,13*sin(a*PI))
   c.restore()
  }
 }else if(s.fx==='holy'||s.fx==='heal'||s.fx==='jade'){
  for(let j=0;j<(cheap?5:15);j++){
   const a=j*2.39
   feather(c,w*.52+w*.46*sin(a+u),52-(u*178+j*17)%230,a+u*6,28-j*.48,hi+'df')
  }
 }else if(!cheap){
  const step=minAspect(u)
  for(let j=0;j<3;j++){
   const x=w*(.3+j*.24),y=-74+j*59
   cut(c,x,y,126*step,(j%2?-.49:.49),key,.81*(1-u))
  }
 }
 if(s.ultimate){
  c.translate(w*.48,5)
  const scale=1-(1-u)**4
  c.scale(1,.32);c.beginPath();c.arc(0,0,scale*w*.82,0,tau)
  c.strokeStyle=hi+'ba';c.lineWidth=(1-u)*7;c.stroke()
 }
 c.restore()
}
const minAspect=u=>sin(PI*clamp(u*1.55))
