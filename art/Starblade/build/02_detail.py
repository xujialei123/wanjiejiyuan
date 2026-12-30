# Bespoke orbital surface, jaw, layered iris, swept hair and fittings
layer('Face','Head')
fr=[(25,8,15,-3),(36,32,39,0),(55,43,54,0),(70,42,56,1),(79,41,56,2),(84,40,55,2),(90,39,54,2),(95,38,54,2),(99,37,54,3),(104,36,54.3,4),(107,34,54,5),(111,32,53,6),(116,30,53,7),(120,27,52,8),(124,24,51,9),(129,19,49,10),(134,13,47,12),(139,7,44,19),(140,4,42,28)]
def surface(x,z):
 i=next((i for i in range(1,len(fr)) if fr[i][0]>=z),len(fr)-1)
 a,b=fr[i-1],fr[i];t=cl((z-a[0])/(b[0]-a[0]))
 w,f,c=[a[k]*(1-t)+b[k]*t for k in (1,2,3)]
 u=min(1,abs(x)/w)
 return c+(f-c)*max(0,1-u*u)**.31+max(0,1-u**2)*(10*exp(-((z-104)/6)**2-(x/4.1)**2)+3.8*exp(-((z-96)/11)**2-(x/4.)**2)-1.2*exp(-((z-89)/5)**2-((abs(x)-17)/11)**2))
rows=[]
for z,w,f,c in fr:
 rows.append([(w*sin(i*tau/56),surface(w*sin(i*tau/56),z) if cos(i*tau/56)>=0 else c+(f-c)*cos(i*tau/56),z) for i in range(56)])
grid(rows,skin,True,True,None,True)
def trace(points,r,col,s=1,pad=.9):
 cord([(s*x,surface(x,z)+pad,z) for x,z in points],r,col,6)
def panel(p,col,s=1,pad=1):
 poly([(s*x,surface(x,z)+pad,z) for x,z in p],col)
for s in [-1,1]:
 egg(s*39,1,97,8,7,14,skin)
 egg(s*40,6,97,5,3,9,'e48e74')
 cord([(s*36,6,102),(s*40,10,96),(s*44,8,91)],[1,1.9,1],skin)
 cord([(s*40,5,107),(s*41,5,113),(s*41,6,119)],.94,gold)
 diamond(s*41,6,119,3.5,6,ruby)
# ---- expressive features. Each expression re-evaluates the same topology. ----
EXPR={'Basis':dict(close=0,brow=0,squint=0,open=0,smile=0),
      'Blink':dict(close=1,brow=.25,squint=0,open=0,smile=0),
      'Determined':dict(close=0,brow=1,squint=1,open=0,smile=-.5),
      'Shout':dict(close=0,brow=1.15,squint=.6,open=1,smile=0),
      'Smile':dict(close=.12,brow=-.5,squint=0,open=.22,smile=1)}
def features(close,brow,squint,open,smile):
 for s in [-1,1]:
  def ez(t,h):
   base=91-4.8*t;arc=sin(pi*t)**.73
   top=base-2.1*arc+squint*(2.6*(1-t)+.6)*min(1,arc*2+.3);bot=base+5*arc-squint*1.3*arc-max(0,smile)*1.2*arc
   shut=base+3.2*arc
   return (top+(shut-top)*close) if not h else (bot+(shut-bot)*close)
  def eye(t,h):
   x=7+22*t;z=ez(t,h);return (s*x,surface(x,z)+1.1,z)
  for i in range(13):
   a=i/13;b=(i+1)/13
   poly([eye(a,0),eye(b,0),eye(b,1),eye(a,1)],'fff8f3')
  x=16.4;z=89.83;y=surface(x,z)+1.48;t=(x-7)/22
  lo,hi=ez(t,0),ez(t,1);sq=cl((hi-lo)/6.6);zc=z+((lo+hi)/2-z)*(1-sq) if close or squint or smile>0 else z
  zc=z if not(close or squint or smile>0) else (lo+hi)/2
  k=max(.02,sq) if (close or squint or smile>0) else 1
  sink=-4*close
  for radius,depth,col in [(4.21,.03,'1a253f'),(3.59,.45,'0b76bc'),(2.92,.7,'29cdfe'),(1.89,1,'092349')]:
   egg(s*x,y+depth+sink,zc,radius,.58,radius*.94*k,col,14)
  egg(s*x-1.15,y+1.7+sink,zc-1.1*k,1.07,.42,.94*k,white,9)
  egg(s*x+.88,y+1.6+sink,zc+2*k,.56,.34,.43*k,white,8)
  L=[(5,92),(9,89.4),(15,87.2),(22,85.8),(28,85.3),(32,83.6)]
  trace([(px,pz+(ez(cl((px-7)/22),0)-(91-4.8*cl((px-7)/22)-2.1*sin(pi*cl((px-7)/22))**.73))*(.6 if px>29 else 1)) for px,pz in L],[.17,.85,1.23,1.38,1,.09],black,s,3.1)
  trace([(px,pz+(ez(cl((px-7)/22),1)-(91-4.8*cl((px-7)/22)+5*sin(pi*cl((px-7)/22))**.73))) for px,pz in [(12,94),(19,94.1),(25,91.7),(29,87)]],[.11,.52,.57,.2],'713e42',s,1.6)
  bd=lambda px:brow*(4.2-7.0*(px-5)/27) if brow>0 else brow*(3.5-2*(px-5)/27)
  trace([(px,pz+bd(px)) for px,pz in [(5,86),(10,84.5),(19,80),(27,78),(32,79)]],[.51,2,2.48,1.35,.12],'5e4862',s,1.85)
  trace([(px,pz+bd(px)) for px,pz in [(6,85),(15,81),(24,78.3),(29,78.4)]],[.2,.77,.69,.12],vio,s,3)
  trace([(2,108),(4,107.7),(5.3,106.9)],[.12,.43,.08],'ab6252',s)
 # mouth: lip line plus an interior that sits under the skin when closed
 def mz(x):
  u=x/12;return 116.6-smile*3.2*u*u+ (0.0)
 W=12+2.2*smile-1.5*open*(1-max(0,smile))
 def gap(u):return open*9.5*max(0,1-u*u)**.6
 us=[-1+2*i/12 for i in range(13)]
 hide=0 if open>0 else -3
 def mp(u,v,pad):
  x=u*W;z=mz(u*12)-open*1.2+gap(u)*v;return (x,surface(x,z)+pad+hide,z)
 grid([[mp(u,0,.9) for u in us],[mp(u,.5,1.0) for u in us],[mp(u,1,.9) for u in us]],'5a1c28',False,False)
 grid([[mp(u*.92,.02,1.3) for u in us],[mp(u*.92,.26,1.3) for u in us]],'fff8f0',False,False)
 grid([[mp(u*.6,.62,1.25) for u in us],[mp(u*.6,.95,1.25) for u in us]],'c8606a',False,False)
 trace([(u*W,mz(u*12)-open*1.2) for u in us],[.18]+[.6]*11+[.18],'71323a')
 trace([(u*W,mz(u*12)-open*1.2+gap(u)) for u in us],[.1]+[.45 if open else .2]*11+[.1],'71323a',1,.8+hide*.5)
 dz=open*8.3
 trace([(-5,120+dz),(0,120.45+dz),(4,120+dz)],[.05,.74,.1],'ec9e83')
 trace([(-3,119.4+dz),(0,119.4+dz),(2,119.3+dz)],[.08,.44,.06],'ffe7ce')
f0=len(parts['Face'][0]);features(**EXPR['Basis']);f1=len(parts['Face'][0])
shapes={}
for nm,e in EXPR.items():
 if nm=='Basis':continue
 keep=parts['Face'];parts['Face']=([],[],[],[]);features(**e);shapes[nm]=parts['Face'][0];parts['Face']=keep
 assert len(shapes[nm])==f1-f0
layer('Hair','Head')
hair='ece6f4'
loft([(18,0,0,10,14),(25,0,1,32,42),(40,0,1,46,54),(58,0,0,49,57),(80,0,-10,47,45),(102,0,-18,40,33),(122,0,-20,28,20),(134,0,-18,16,10)],'a79cbd',28)
HC=Vector((-3,5,68))
def scalp(az,el,r=1.0):
 # az 0 = front, +az toward +x; el 90 = top
 a,e=radians(az),radians(el)
 return HC+Vector((49*cos(e)*sin(a),60*cos(e)*cos(a),-49*sin(e)))*r
def lock(points,width,normal=None,color=hair,n=9):
 path=list(map(Vector,points));lines=[];rim=[]
 for i in range(n):
  t=i/(n-1);u=1-t
  v=u**3*path[0]+3*t*u*u*path[1]+3*u*t*t*path[2]+t**3*path[3]
  axis=unit((path[1]-path[0])*u*u+2*(path[2]-path[1])*t*u+(path[3]-path[2])*t*t)
  nr=Vector(normal) if normal else (v-HC)
  a=unit(axis.cross(nr));b=a.cross(axis).normalized()
  r=width*(.02+min(1,.6+t*3)*(1-t**1.5)**1.1*1.05)
  row=[v+a*(r*x)+b*(r*h) for x,h in [(-1,0),(-.55,.32),(-.1,.52),(.45,.36),(1,0),(.4,-.3),(-.4,-.3)]]
  lines.append(row);rim.append(row[0])
 grid(lines,['b3a8c6','ddd6ea',color,'fbf8ff','c9c0da','8a7fa2','7c7196'],True,False,None,True)
 cord(rim,[.15]+[.5]*(n-3)+[.3,.03],'7d6c8c',3)
import random
R_=random.Random(7)
def tuft(az0,el0,az1,el1,w,lift=.12,flick=.18,curl=0,r0=.9):
 w*=1.22;lift*=.5;flick*=.62
 # lock travelling over the scalp and flicking outward at the tip
 p0=scalp(az0,el0,r0);p1=scalp(az0+(az1-az0)*.35,el0+(el1-el0)*.3,1+lift)
 p2=scalp(az0+(az1-az0)*.75,el0+(el1-el0)*.8,1+lift*.8);p3=scalp(az1,el1+curl,1+lift+flick)
 lock([p0,p1,p2,p3],w)
# nape and back layers, lowest first
for i in range(9):
 az=110+i*17.5;j=R_.uniform(-4,4)
 tuft(az+j,25,az+j*1.5,-62+abs(i-4)*4+R_.uniform(-4,4),12,.06,.10+R_.uniform(0,.08),0,.92)
for i in range(10):
 az=100+i*17.8;j=R_.uniform(-5,5)
 tuft(az-8,50,az+j,-36+R_.uniform(-6,6),12.5,.10,.16+R_.uniform(0,.1),6)
for i in range(11):
 az=85+i*19;j=R_.uniform(-6,6)
 tuft(az-15,72,az+j,-12+R_.uniform(-7,7),12.5,.13,.2+R_.uniform(0,.12),10)
for i in range(10):
 az=70+i*24;j=R_.uniform(-8,8)
 tuft(az-40,84,az+j,14+R_.uniform(-6,8),12,.13,.2+R_.uniform(0,.1),12)
# crown spikes swept toward the character's right
for i in range(9):
 az=i*40+10
 tuft(20+i*8,55,az+150 if az<90 else az,48+R_.uniform(-6,8),11,.12,.16+R_.uniform(0,.1),4)
for p,w in [([(14,20,30),(0,22,8),(-22,10,14),(-32,-6,8)],8),([(10,10,28),(4,-6,6),(-8,-24,10),(-14,-36,9)],8),([(16,30,34),(18,34,12),(8,26,10),(2,14,9)],7),
            ([(-10,10,34),(-34,10,18),(-46,0,34),(-56,-10,28)],8),([(10,0,30),(30,-4,16),(42,-14,30),(48,-22,30)],8)]:
 lock(p,w)
# side spikes
for s in (-1,1):
 ext=1.06 if s<0 else .96
 for i,(z0,z1,x1,y1) in enumerate([(36,50,56,-6),(46,70,57,-10),(58,90,54,-12),(70,104,46,-4),(80,118,38,-14)]):
  lock([(s*22,14,z0),(s*48*ext,16,z0+2),(s*50*ext,y1+6,z1+4),(s*(x1+6)*ext,y1,z1-2)],11)
 # sideburn in front of the ear
 lock([(s*30,30,50),(s*48,34,66),(s*44,22,92),(s*38,16,116)],7)
 lock([(s*34,20,56),(s*50,22,74),(s*47,14,96),(s*46,8,106)],6)
# bangs parted at +x, swept across to -x
for p,w in [([(14,36,30),(-4,62,26),(-26,62,50),(-34,52,84)],11),([(16,40,34),(4,66,34),(-12,68,58),(-14,62,86)],10),
            ([(12,34,28),(-14,58,22),(-40,54,40),(-50,36,62)],11),([(18,44,38),(12,68,42),(4,70,66),(-3,64,92)],7),
            ([(8,30,26),(-20,50,18),(-46,44,30),(-58,22,44)],10),([(20,40,36),(30,64,40),(36,62,62),(34,50,88)],9),
            ([(18,34,30),(36,58,30),(48,50,50),(50,34,72)],10),([(22,46,40),(26,68,48),(26,66,66),(22,60,80)],6),
            ([(6,44,40),(-8,68,44),(-22,66,66),(-24,58,80)],6)]:
 lock([(a,b+5,c) for a,b,c in p],w*1.4,(0,1,-.2))
for p,w in [([(24,30,34),(40,54,40),(44,50,64),(40,40,90)],11),([(10,30,30),(-30,50,30),(-46,44,56),(-46,30,84)],11),([(20,36,30),(30,60,36),(40,58,56),(44,44,80)],9),([(0,40,36),(-20,62,44),(-30,60,70),(-28,52,92)],8)]:
 lock(p,w,(0,1,-.2))
# Embroidered tailored jacket follows the chest over its full circumference
layer('Coat','Chest')
TT=[(z,y,w,d) for z,x,y,w,d in trunk]
def onT(a,z,g=2.5):
 y,w,d=interp(TT,z);return ( (w+g)*sin(a),y+(d+g)*cos(a),z)
def twz(z):
 if z<250:return 'Chest'
 if z<300:return blend('Chest','Spine',cl((z-250)/50))
 return blend('Spine','Pelvis',cl((z-330)/40))
for s in [-1,1]:
 rows=[];wts=[]
 for i,(z,x,y,w,d) in enumerate(trunk[1:9],1):
  a=[0,.50,.50,.44,.40,.38,.40,.40,.42][i]
  rows.append([(s*(w+2.1)*sin(t),y+(d+2.3)*cos(t),z) for t in [a+(pi-a)*j/16 for j in range(17)]])
  wts.append(tw[i])
 grid(rows,iv,False,True,wts)
 for j,col,r in [(0,gold,3.0),(1,bronze,.95),(14,gold,1.25)]:
  cord([row[j] for row in rows],r,col,7,wts)
 def orn(pts,r=2.2,col=gold):
  P_=[spline([(a,z,0)],i/14) for i in range(15)]
  cord([onT(s*p.x,p.y,3.2) for p in P_],r,col,5,[twz(p.y) for p in P_])
 orn([(.62,205),(.85,222),(.78,240),(.62,236),(.66,226)])
 orn([(.8,238),(.62,262),(.5,300),(.52,335)],2.4)
 orn([(2.3,215),(2.55,250),(2.95,275),(3.1,300),(3.1,335)],2.6)
 orn([(.26,225),(.3,270),(.3,330)],1.6)
 # standing collar
 cr=[[(s*(28+16*f)*sin(a),1+(28+6*f)*cos(a),168-f*(52-16*max(0,cos(a)))) for a in [.75+(pi-.75)*j/10 for j in range(11)]] for f in (0,1)]
 grid(cr,nav,False,True);cord(cr[0],2.2,gold,6);cord(cr[1],2.2,gold,6);cord([cr[0][0],cr[1][0]],2.2,gold,6);cord([cr[0][-1],cr[1][-1]],2.2,gold,6)
 cord([(s*61,21,164),(s*49,52,188),(s*17,64,205),(0,64,211)],3,darkred)
 cord([(s*58,23,160),(s*47,44,177),(s*25,55,191),(0,60,199)],4.6,red)
 cord([(s*62,-27,172),(s*44,-56,200),(0,-62,214)],7,darkred)
 cord([(s*50,-40,166),(s*30,-58,184),(0,-62,192)],5,red)
 cord([(s*10,33,146),(s*10,37,170)],1.2,gold,4)
egg(0,50,195,39,14,18,darkred);egg(0,56,208,16,12,20,gold);diamond(0,66,208,14,20)
diamond(0,69,252,5,12)
# back emblem
def bdiamond(x,y,z,w,h,col=gem):
 for scale,offset,colors in [(1.3,0,[gold,bronze,gold,light]),(1,2,[deep,col,white,col])]:
  a=w*scale;b=h*scale
  mesh([(x,y-offset,z-b),(x+a,y-offset,z),(x,y-offset,z+b),(x-a,y-offset,z),(x,y-offset-5,z)],[(i,(i+1)%4,4) for i in range(4)],colors,False)
bdiamond(0,-60,250,7,14)
egg(-52,-56,186,10,9,11,gold)
layer('Belt','Pelvis')
for z,w,d in [(334,62,54),(371,71,57)]:
 cord(oval(z,0,18,w,d,37)+[(0,18+d,z)],1.9,gold)
diamond(0,76,353,15,17,steel)
for s in [-1,1]:diamond(s*32,68,352,5,7,bronze)
# diagonal strap
st=[onT(a,350+(1.6-a)*22,6) for a in [1.9-i*.25 for i in range(15)]]
cord(st,7,black,8);cord([onT(a,343+(1.6-a)*22,11) for a in [1.9-i*.25 for i in range(15)]],1.5,gold,5)
st=[onT(a,350+(a-1.4)*16,6) for a in [1.6+i*.25 for i in range(13)]]
cord(st,7,black,8)
# back coat emblem
bdiamond(0,-54,425,6,16,gold)
# star chart on asymmetric tabard
layer('Tabard','Apron')
def tabp(k,t,lift=0):
 x=(-14-16*t)*(1-k)+(36+32*t)*k;zb=610-68*k
 return Vector((x,70+12*t+5*sin(k*pi)-6*(k-.5)**2*4*t+lift,370+(zb-370)*t))
def tabw(t):return coatw('Apron','Apron2',t)
tab=[[tabp(k/8,i/12) for k in range(9)] for i in range(13)]
wf=lambda i,j,p:tabw(i/12)
R,N=cloth(tab,lambda i,j:gold if i==11 else ('3a3760' if j%4<2 else '33305a'),'221f38',wf,lambda p:(0,0,p[2]),2.5,True)
for j in [0,8]:trim(R,N,[(i,j) for i in range(13)],2.6,gold,wf)
def tline(pts,r,col,lift=1.2):
 cord([tabp(k,t,lift) for k,t in pts],r,col,4,[tabw(t) for k,t in pts])
tline([(.08,.05),(.08,.9),(.92,.9),(.92,.05)],.9,gold)
tline([(.55+.37*cos(a),.97-.3*sin(a)) for a in [pi-i*pi/16 for i in range(9)]],2.2,gold)
tline([(.55+.28*cos(a),.97-.23*sin(a)) for a in [pi-i*pi/16 for i in range(9)]],1,gold)
stars=[(.25,.88),(.45,.74),(.72,.70),(.42,.6),(.7,.45)]
tline(stars,.8,light)
for k,t in stars:
 p=tabp(k,t,1.5);owner=tabw(t);diamond(p.x,p.y,p.z,2.4,4.5,light)
# hanging pendant
owner=blend('Pelvis','Apron',.5)
cord([(-34,72,372),(-38,76,420),(-40,78,470)],2,gold,5)
owner='Apron'
diamond(-40,79,478,6,9,gold);diamond(-40,79,502,9,16,gem)
for s in [-1,1]:
 q=side(s)
 # ---- pauldrons: pointed layered lames ----
 layer('Pauldrons','Arm'+q)
 pw=blend('Chest','Arm'+q,.6);owner=pw
 def lame(top,bot,cols,ridge=6,n=12,m=4,edge=3.0):
  # top/bot are functions of u in [-1,1] (front..back) giving (x,y,z)
  rows=[]
  for i in range(m+1):
   t=i/m;r=[]
   for j in range(n+1):
    u=-1+2*j/n;a,b=Vector(top(u)),Vector(bot(u));p=a.lerp(b,t)
    out=unit((p.x-70,p.y,-10));p=p+out*ridge*(1-.6*abs(u))*sin(pi*t)
    r.append(Vector((s*p.x,p.y,p.z)))
   rows.append(r)
  R,N=cloth(rows,lambda i,j:cols[(j*len(cols))//n],'6f6c88',None,lambda p:(s*70,0,p[2]+10),3,False)
  trim(R,N,[(m,j) for j in range(n+1)],edge,gold,None,.8,6)
  trim(R,N,[(i,n//2) for i in range(m+1)],1.8,gold,None,1,5)
  return R
 egg(s*86,0,204,24,28,22,steel2)
 def arc(cx,rx,ry,z,drop,tip=0,pw_=1.0,span=2.3):
  def f(u):
   a=u*span;k=(1-abs(u))
   return (cx+rx*cos(a)+tip*k**3,ry*sin(a),z+drop*k**pw_)
  return f
 SC=[steel2,steel,white,white,steel,steel2]
 lame(arc(88,18,36,204,0),arc(94,22,42,232,-10,7,1.2),SC,6)
 lame(arc(84,18,38,178,0),arc(92,24,46,208,-14,8,1.15),SC,6)
 def capT(u):
  a=u*2.4;return (66+12*cos(a),28*sin(a),184-26*(1-abs(u))**2.2)
 def capB(u):
  a=u*2.4;k=1-abs(u);return (84+26*cos(a)+6*k**4,50*sin(a),210+4*k**2)
 lame(capT,capB,SC,8,m=5)
 cord([(s*72,0,190),(s*76,0,170),(s*80,0,154)],[10,6,.5],gold,6,smooth=False)
 cord([(s*104,0,196),(s*114,0,194),(s*122,0,190)],[8,5,.5],gold,6,smooth=False)
 layer('Cuffs','Elbow'+q)
 cT=[(350,135,1,29,29),(398,153,4,21,21)]
 c0=ring_at(cT,362,s,1,16,lambda a:-14*max(0,sin(a))**2);c1=ring_at(cT,398,s,1,16,lambda a:6*cos(2*a))
 grid([c0,c1],[white,steel],True,False);cord(c0+[c0[0]],2.8,gold,6);cord(c1+[c1[0]],2.8,gold,6)
 cord([c0[4],c1[4]],1.8,gold,5);cord([c0[0],c1[0]],1.8,gold,5)
 owner='Twist'+q
 plate([(s*158,22,402),(s*176,24,424),(s*176,24,448),(s*156,22,426)],(s*166,24,425),5,[gold,bronze,gold,light],bronze)
 plate([(s*186,6,404),(s*190,18,428),(s*194,6,456),(s*190,-6,428)],(s*191,6,430),5,[gold,bronze,gold,light],bronze,(s,0,0))
 band([(430,165,6,16,16),(450,170,6,17,18)],442,s,4,3,gold)
 # ---- knee guard: tall kite shield ----
 layer('Knee','Shin'+q)
 x=s*58
 K=[(0,662),(20,680),(32,694),(18,716),(0,752),(-18,716),(-32,694),(-20,680)]
 def kp(u,z,sc_=1,l=0):
  u*=sc_;z=700+(z-700)*sc_;return (x+u,44-abs(u)*.55+l-(max(0,z-700))*.08,z)
 plate([kp(u,z,1.1,-2) for u,z in K],kp(0,698,1,6),8,[gold,bronze],bronze)
 plate([kp(u,z,.95,2) for u,z in K],kp(0,698,1,8),9,[white,steel,steel2,'e4e6f4',steel2,steel,white,'e4e6f4'])
 cord([kp(0,668,1,4),kp(0,698,1,18),kp(0,744,1,4)],1.3,steel2,4)
 band(bootT,742,s,4,4,gold,lambda a:-14*cos(2*a))
 band(bootT,762,s,2.5,3,bronze,lambda a:-10*cos(2*a))
 plate([(x,42,752),(x+8,40,764),(x,41,782),(x-8,40,764)],(x,42,765),5,[gold,light],bronze)
 cord([(s*(interp(bootT,z)[0]),interp(bootT,z)[1]+interp(bootT,z)[3]+.5,z) for z in (784,820,850,875)],1.3,'6a6690',4)
 layer('Shoes','Foot'+q)
 band(bootT,934,s,4.5,4,gold,lambda a:-12*cos(a),blend(shin,foot,.7))
layer('Sword','Grip.R')
# Blade leaves the fist along gaxis(); the fist sits just behind the guard.
cord([sword(-78,0,0),sword(44,0,0)],8,nav,12)
for k in range(10):cord([sword(-74+k*12,0,0),sword(-71+k*12,0,0)],8.6,gold if k in [0,9] else blue,10)
cord([sword(-104,0,0),sword(-84,0,0),sword(-74,0,0)],[1,15,8],gold,8)
G=-22
for s in [-1,1]:
 cord([sword(62+G+t*.25,0,s*t) for t in [0,26,46,64]],[17,11,8,1],gold,8)
 for k in [-1,1]:
  cord([sword(u+G+h*.25,k*7,s*h*.8) for u,h in [(76,7),(56,32),(65,55),(57,81)]],[6,6,3,.1],light,6)
  poly([sword(57+G,k*18,0),sword(80+G,k*12,s*14),sword(105+G,k*9,0)],gem)
 rows=[]
 for u,w in [(76,23),(103,20),(127,26),(152,18),(575,12),(610,8),(654,.1)]:
  rows.append([sword(u+G,s*d*w/20,t*w) for t,d in [(-1,0),(-.75,5),(-.2,7),(0,7.2),(.2,7),(.75,5),(1,0)]])
 grid(rows,[white,steel,deep,gem,steel,white],False,False)
BLADE=(75+G,654+G)
if 'rig' not in sys.argv:del parts['Sword']
