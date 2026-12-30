# 拾荒傀 Scavenger Automaton. Procedural build in metres.
# Authoring coordinates (x, f, z): x = creature left, f = forward, z = up. Blender: (x, -f, z).
import bpy,bmesh,os,sys,math,random
from math import sin,cos,pi,tau,radians,sqrt,atan2,exp
from mathutils import Vector,Quaternion,Matrix
from pathlib import Path
P=Path(__file__).resolve().parents[1];os.chdir(P)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.unit_settings.system='METRIC'
C=bpy.data.collections.new('MO_Scavenger');sc.collection.children.link(C)
# Proportion pass: shorten and bulk the torso, enlarge the head, thicken the legs.
def warp(v,kind='body'):
 x,f,z=v
 if kind=='none':return Vector((x,-f,z))
 if kind=='head':
  k=1.26;return Vector((x*k,-(.42+(f-.48)*k*.95),.84+(z-.86)*k))
 if kind in LEGS:
  c=LEGS[kind]['ank'];k=1.4;return Vector((c.x+(x-c.x)*k,-((c.y+(f-c.y)*k)),z))
 if kind=='tail':return Vector((x,-(f+.12),z+.04))
 return Vector((x*1.14,-(f*.78),.80+(z-.80)*1.12))
KIND=['body']
def pos(v):return warp(v,KIND[0])
def V(*a):return Vector(a if len(a)==3 else a[0])
def cl(t):return max(0.,min(1.,t))
def rgb(h):return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
iron='3c3644';iron2='524a5a';iron3='2a2632';dark='1e1a24';joint='2e2a34';brass='c48a34';brass2='e0b04c';bronze='7a4c24'
ivory='f2e2c0';ivory2='d2be96';rose='c45c64';rose2='9a3c4a';eye='ff7a12';eye2='ffd056';violet='9a38f0';violet2='d4a4ff';violet3='5c22b4'
teal='18c4a4';teal2='8aedd8';teal3='0e746c';stone='b49a74';stone2='8c7658';stone3='c8b08c';rope='6e4e30';mouth='4e1824'
parts={};owner='Body';group='Body'
def layer(g,b):
 global group,owner
 group,owner=g,b
def mesh(v,f,col,smooth=False,w=None):
 a,b,d,ww=parts.setdefault(group,([],[],[],[]));n=len(a)
 a.extend(pos(p) for p in v)
 for i,face in enumerate(f):
  b.append(tuple(n+j for j in face));d.append((col if isinstance(col,str) else col[i%len(col)],smooth))
 ww.extend(w if w else [owner]*len(v))
def grid(rows,col,loop=True,smooth=False,caps=True,wt=None):
 n=len(rows[0]);m=len(rows);f=[];c=[]
 for i in range(m-1):
  for j in range(n if loop else n-1):
   k=i*n+j;l=i*n+(j+1)%n;f.append((k,l,l+n,k+n));c.append(col(i,j) if callable(col) else col if isinstance(col,str) else col[(i+j)%len(col)])
 if caps and loop:
  c0=c[0];f+= [tuple(range(n-1,-1,-1)),tuple(range((m-1)*n,m*n))];c+=[c0,c0]
 mesh([p for r in rows for p in r],f,c,smooth,[w for w in wt for _ in range(n)] if wt else None)
def basis(ax):
 ax=V(ax).normalized();u=ax.orthogonal().normalized();return ax,u,ax.cross(u)
def tube(pts,r,col,n=10,smooth=True,wt=None,flat=1.0,up=None):
 pts=[V(p) for p in pts];rows=[];u=None
 for i,p in enumerate(pts):
  ax=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
  if u is None:u=(V(up)-ax*V(up).dot(ax)).normalized() if up else ax.orthogonal().normalized()
  b=ax.cross(u).normalized();u=b.cross(ax).normalized()
  rr=r[i] if isinstance(r,(list,tuple)) else r
  rows.append([p+u*(rr*flat*cos(t*tau/n))+b*(rr*sin(t*tau/n)) for t in range(n)])
 grid(rows,col,True,smooth,True,wt)
def ball(c,r,col,n=12,m=7,smooth=True,jit=0,seed=0):
 c=V(c);r=V(r) if not isinstance(r,(int,float)) else V(r,r,r);R=random.Random(seed);rows=[]
 for i in range(m+1):
  e=-pi/2+.08+(pi-.16)*i/m
  rows.append([c+V(r.x*cos(e)*cos(t*tau/n),r.y*cos(e)*sin(t*tau/n),r.z*sin(e))*(1+R.uniform(-jit,jit)) for t in range(n)])
 grid(rows,col,True,smooth)
def crystal(c,ax,l,r,cols,n=6):
 c=V(c);ax,u,v=basis(ax)
 ring=lambda h,k:[c+ax*h+(u*cos(t*tau/n)+v*sin(t*tau/n))*r*k for t in range(n)]
 grid([ring(-l*.5,.05),ring(-l*.1,1),ring(l*.15,.9),ring(l*.5,.03)],cols)
def gear(c,ax,R,th,teeth,col,hub=None,spin=0):
 c=V(c);ax,u,v=basis(ax);n=teeth*4
 def ring(h,k,tooth=True):
  return [c+ax*h+(u*cos(t*tau/n+spin)+v*sin(t*tau/n+spin))*R*(k if not tooth else (1.0 if t%4 in (1,2) else .84)) for t in range(n)]
 grid([ring(-th/2,0),ring(th/2,0)],col)
 grid([ring(-th*.62,.62,False),ring(th*.62,.62,False)],dark)
 for k in range(4):
  a=k*pi/2+spin+.4;d=u*cos(a)+v*sin(a)
  tube([c+d*R*.1,c+d*R*.7],R*.08,col,4,False,flat=1,up=None)
  tube([c+ax*th*.6+d*R*.15,c+ax*th*.6+d*R*.68],R*.07,col,4,False)
 if hub:crystal(c+ax*th*.6,ax,R*.7,R*.36,hub)
def disc(c,ax,R,th,col,n=14,smooth=False):
 c=V(c);ax=V(ax).normalized();tube([c-ax*th/2,c+ax*th/2],R,col,n,smooth)
def bez(p,t):
 p=[V(q) for q in p];u=1-t;return p[0]*u**3+p[1]*3*t*u*u+p[2]*3*u*t*t+p[3]*t**3

# ---------------- skeleton layout ----------------
J={'Body':((0,-.40,.74),(0,-.05,.78)),'Chest':((0,-.05,.78),(0,.36,.84)),'Neck':((0,.36,.84),(0,.52,.86)),'Head':((0,.52,.86),(0,.92,.78)),'Jaw':((0,.60,.72),(0,.92,.64))}
LEGS={}
for s,q in ((1,'L'),(-1,'R')):
 LEGS['F'+q]=dict(hip=V(s*.36,.28,.62),knee=V(s*.38,.38,.37),ank=V(s*.38,.30,.12),par='Chest',s=s,front=True)
 LEGS['H'+q]=dict(hip=V(s*.35,-.36,.62),knee=V(s*.38,-.25,.37),ank=V(s*.38,-.36,.12),par='Body',s=s,front=False)
TAIL=[V(.03,-.66,.80),V(.08,-.86,.86),V(.12,-1.00,.98),V(.10,-1.02,1.12),V(.06,-.94,1.24)]
GEAR=V(.40,.12,.86)

# ---------------- torso ----------------
# (f, centre z, half width, half height)
TOR=[(-.70,.78,.06,.05),(-.64,.79,.20,.18),(-.52,.80,.30,.25),(-.34,.81,.32,.26),(-.12,.82,.32,.26),(.08,.84,.36,.29),(.26,.86,.37,.30),(.40,.86,.31,.26),(.50,.85,.20,.17),(.55,.84,.08,.07)]
def tor(f):
 for a,b in zip(TOR,TOR[1:]):
  if f<=b[0]:
   t=cl((f-a[0])/(b[0]-a[0]));return [a[k]+(b[k]-a[k])*t for k in (1,2,3)]
 return list(TOR[-1][1:])
def tp(f,a,g=0):
 z,w,h=tor(f);return V((w+g)*sin(a),f,z+(h+g)*cos(a))
def tw(f):
 t=cl((f+.2)/.3);return {'Body':1-t,'Chest':t}
layer('Torso','Body')
fs=[-.70+i*1.25/20 for i in range(21)]
grid([[tp(f,k*tau/24) for k in range(24)] for f in fs],dark,True,True,True,[tw(f) for f in fs])
# overlapping armour bands
layer('Armor','Body')
BANDS=[(-.66,-.44),(-.47,-.22),(-.25,.02),(-.01,.24),(.21,.44)]
for i,(f0,f1) in enumerate(BANDS):
 owner='Body' if i<2 else 'Chest' if i>2 else {'Body':.5,'Chest':.5}
 g=.025+.006*i;A=2.15
 prof=[(f0,g+.03),(f0+.03,g+.035),(f0+.035,g+.025),(f1-.03,g*.6),(f1,g*.4)]
 rows=[[tp(f,-A+2*A*k/16,gg) for k in range(17)] for f,gg in prof]
 inner=[[tp(f,-A+2*A*k/16,-.01) for k in range(17)] for f in (f1,f0)]
 grid(rows+[inner[0],inner[1],rows[0]],lambda r,k:brass if r==0 else (iron3 if r>=4 else (iron2 if (k//2+i)%2 else iron)),False)
 for k in range(-3,4):
  ball(tp(f0+.07,k*.55,g+.03),.014,brass2,6,3)
 # dorsal spike
 fm=(f0+f1)/2;b=tp(fm,0,g);L=.13+.025*i
 tube([b-V(0,0,.03),b+V(0,-.02,L*.4),b+V(0,-.07,L*.8),b+V(0,-.13,L)],[.055,.045,.025,.003],[brass,brass2,bronze],6,False,flat=.6,up=(1,0,0))
# belly plates
owner={'Body':.5,'Chest':.5}
for i in range(5):
 f=-.45+i*.17
 grid([[tp(ff,pi-0.9+1.8*k/8,gg) for k in range(9)] for ff,gg in ((f,.02),(f+.14,.012),(f+.14,-.01),(f,-.01),(f,.02))],lambda r,k:iron3 if r==0 else dark,False)
# brass straps along the flanks
for s in (1,-1):
 for f0,f1,o in ((-.6,-.2,'Body'),(-.1,.42,'Chest')):
  owner=o;tube([tp(f0+(f1-f0)*k/6,s*.75,.05) for k in range(7)],.014,bronze,5)
# flywheels
for s,q in ((1,'L'),(-1,'R')):
 layer('Gears','Chest')
 c=V(s*GEAR.x,GEAR.y,GEAR.z)
 disc(c-V(s*.04,0,0),(1,0,0),.19,.08,iron3,16)
 owner='Gear.'+q
 gear(c+V(s*.02,0,0),(s,0,0),.17,.05,12,brass,[violet,violet2,violet3])
# scavenged stone bundle on the rump
layer('Cargo','Body')
R=random.Random(3)
for i,(x,f,z,r) in enumerate([(-.12,-.66,.86,.10),(.11,-.68,.88,.11),(0,-.72,.78,.10),(-.05,-.62,.99,.09),(.13,-.60,.99,.07),(-.17,-.70,.74,.07),(.16,-.72,.76,.07)]):
 ball((x,f,z),(r,r*.85,r*.9),[stone,stone2,stone3],7,4,False,.18,i)
crystal((.02,-.76,.92),(.1,-.8,.6),.24,.05,[teal,teal2,teal3])
crystal((-.1,-.77,.90),(-.5,-.8,.3),.15,.035,[teal,teal3,teal2])
crystal((.12,-.78,.84),(.6,-.7,.2),.13,.03,[teal2,teal,teal3])
for zz in (.80,.93):
 tube([(.22*cos(a),-.66+.13*sin(a),zz+.02*sin(2*a)) for a in [k*tau/16 for k in range(17)]],.012,rope,5)
for s in (1,-1):tube([(s*.2,-.62,.9),tp(-.5,s*1.1,.05),tp(-.3,s*1.2,.05)],.014,rope,5)

# ---------------- head ----------------
layer('Head','Chest');KIND[0]='head'
tube([(0,.38,.84),(0,.50,.86),(0,.60,.86)],[.2,.19,.17],joint,14,True,['Chest',{'Chest':.5,'Neck':.5},'Neck'])
owner='Head'
# skull sections (f, zc, w, h)
HD=[(.48,.90,.13,.15),(.54,.91,.23,.25),(.64,.91,.28,.26),(.74,.87,.26,.23),(.86,.81,.19,.16),(.98,.76,.14,.12),(1.08,.73,.10,.09)]
def hd(f):
 for a,b in zip(HD,HD[1:]):
  if f<=b[0]:
   t=cl((f-a[0])/(b[0]-a[0]));return [a[k]+(b[k]-a[k])*t for k in (1,2,3)]
 return list(HD[-1][1:])
def hp(f,a,g=0):
 z,w,h=hd(f);return V((w+g)*sin(a),f,z+(h+g)*cos(a))
grid([[hp(f,k*tau/16) for k in range(16)] for f,*_ in HD],lambda i,j:iron if (j//2)%2 else iron3)
# helmet shell
A=1.75
sh=[(.50,.03),(.56,.045),(.66,.05),(.76,.04),(.86,.03),(.93,.015)]
rows=[[hp(f,-A+2*A*k/12,g) for k in range(13)] for f,g in sh]
grid(rows+[[hp(f,-A+2*A*k/12,-.01) for k in range(13)] for f in (.93,.50)]+[rows[0]],lambda r,k:iron3 if r>=5 else (iron2 if k%4<2 else iron),False)
tube(rows[0],.016,brass,5);tube([r[0] for r in rows],.014,brass,5);tube([r[-1] for r in rows],.014,brass,5);tube(rows[-1],.012,brass,5)
# forehead crest
tube([hp(f,0,g+.005) for f,g in sh],[.024,.036,.044,.036,.022,.005],[brass,brass2],5,False,flat=1.15,up=(0,0,1))
crystal(hp(.78,0,.06),(0,.55,.85),.22,.042,[brass,brass2,bronze],4)
# snout
ball((0,1.04,.75),(.13,.10,.095),rose,12,6)
disc((0,1.11,.75),(0,1,.08),.095,.042,rose2,12)
disc((0,1.02,.76),(0,1,.1),.132,.024,bronze,12)
for s in (1,-1):ball((s*.04,1.057,.77),(.02,.01,.03),mouth,8,4)
for s in (1,-1):
 # eye socket and glowing eye
 e=hp(.80,s*.92,.03);o=V(s*.75,.65,.1).normalized();tg=V(-s*.65,.75,-.35).normalized()
 tube([e-tg*.07,e,e+tg*.07],[.012,.05,.012],dark,8,False)
 tube([e-tg*.055+o*.025,e+o*.035,e+tg*.055+o*.025],[.006,.032,.006],eye,8,False)
 tube([e-tg*.025+o*.055,e+o*.06,e+tg*.025+o*.055],[.004,.015,.004],eye2,6,False)
 # angry brow
 tube([hp(.72,s*.95,.07),hp(.80,s*.72,.08),hp(.87,s*.62,.05)],[.02,.032,.015],[brass,bronze],5,False)
 # ear
 b=hp(.60,s*.75,.03)
 tube([b,b+V(s*.06,-.03,.16),b+V(s*.09,-.09,.32)],[.092,.074,.004],[iron2,iron],6,False,flat=.42,up=(0,1,0))
 tube([b+V(s*.01,.03,.03),b+V(s*.05,-.01,.15),b+V(s*.08,-.06,.28)],[.052,.042,.003],dark,5,False,flat=.28,up=(0,1,0))
 # cheek gear
 gear((s*.30,.68,.88),(s,0,0),.132,.04,12,brass,[violet,violet2,violet3])
 disc((s*.305,.68,.88),(1,0,0),.03,.03,brass2,8)
 disc((s*.25,.68,.88),(1,0,0),.07,.06,iron3,10)
 # upper teeth
 for k in range(3):
  f=.80+k*.06;p=V(s*(.13-k*.015),f,.70-k*.005);tube([p,p+V(0,.005,-.05)],[.016,.002],ivory,5,False)
layer('Jaw','Jaw')
JW=[(.60,.71,.15,.05),(.70,.68,.16,.06),(.82,.66,.12,.05),(.93,.665,.09,.04),(.99,.68,.07,.03)]
grid([[V(w*sin(k*tau/12),f,z+h*cos(k*tau/12)) for k in range(12)] for f,z,w,h in JW],lambda i,j:mouth if cos(j*tau/12)>.6 else (iron3 if i%2 else iron))
tube([V(0,.66,.625),V(0,.82,.612),V(0,.95,.63)],[.03,.03,.01],brass,4,False)
for s in (1,-1):
 # tusks
 pts=[bez([(s*.09,.86,.66),(s*.25,1.02,.63),(s*.29,1.06,.80),(s*.21,1.01,.96)],k/8) for k in range(9)]
 tube(pts,[.068*(1-k/8.3)+.003 for k in range(9)],[ivory,ivory2,ivory],8,True)
 tube(pts[:2],[.068,.064],bronze,8,False)
# ---------------- legs ----------------
for n,L in LEGS.items():
 s=L['s'];h,k,a=L['hip'],L['knee'],L['ank'];KIND[0]=n
 layer('Legs','Upper.'+n)
 ball(h,.14,joint,12,6)
 tube([h,h.lerp(k,.5),k],[.12,.11,.08],iron3,10)
 tube([h+V(s*.02,0,.06),h.lerp(k,.35)+V(s*.03,0,0),h.lerp(k,.75)+V(s*.02,0,0)],[.10,.145,.10],[iron,iron2,iron],10,False)
 tube([h.lerp(k,.70)+V(s*.02,0,0),h.lerp(k,.80)+V(s*.02,0,0)],[.108,.10],brass,10,False)
 owner='Lower.'+n
 disc(k,(1,0,0),.085,.17,joint,12)
 disc(k+V(s*.09,0,0),(1,0,0),.06,.02,brass,10)
 disc(k+V(s*.10,0,0),(1,0,0),.025,.02,iron2,8)
 tube([k,k.lerp(a,.5),a],[.075,.07,.06],iron3,10)
 tube([k.lerp(a,.2),k.lerp(a,.45),k.lerp(a,.7)],[.085,.095,.075],[iron,iron2],8,False)
 tube([k.lerp(a,.68),k.lerp(a,.76)],[.082,.078],brass,8,False)
 d=-.08
 tube([k+V(0,d,-.02),a+V(0,d*.7,.03)],.018,'8e8a9a',6)
 tube([k+V(0,d,-.02),k.lerp(a,.45)+V(0,d*.85,0)],.028,bronze,6,False)
 crystal(k+V(0,.085,0),(0,0,1),.15,.06,[brass,brass2,bronze],4)
 owner='Foot.'+n
 ball(a,.07,joint,10,5)
 tube([a+V(0,0,.0),V(a.x,a.y+.02,.06)],[.075,.10],iron3,10,False)
 for t in (-1,1):
  c=V(a.x+t*.052,a.y+.04,0)
  rows=[[c+V(.05*kk*cos(j*tau/8+pi/8),.12*kk*sin(j*tau/8+pi/8)+o,z) for j in range(8)] for z,kk,o in ((0,1,0),(.03,1,0),(.08,.8,-.02),(.11,.5,-.04))]
  grid(rows,lambda i,j:'5a463c' if i==0 else ('7a6456' if j%2 else '6a564a'))
# ---------------- tail ----------------
layer('Tail','Tail0');KIND[0]='tail'
def tailp(t):
 u=cl(t)*4;i=min(3,int(u));return TAIL[i].lerp(TAIL[i+1],u-i)
for i in range(12):
 t=(i+.5)/12;owner='Tail%d'%min(3,i//3);p=tailp(t);d=(tailp(t+.03)-tailp(t-.03)).normalized()
 r=.078-.022*t
 tube([p-d*.025,p,p+d*.025],[r*.8,r,r*.8],iron2 if i%2 else joint,8,False)
owner='Tail3'
e=TAIL[-1];d=(TAIL[-1]-TAIL[-2]).normalized()
tube([e-d*.02,e+d*.03],[.03,.05],brass,8,False)
crystal(e+d*.10,d,.16,.04,[violet,violet2,violet3])
for k in range(3):
 _,u,v=basis(d);o=u*cos(k*tau/3)+v*sin(k*tau/3);tube([e+o*.03,e+d*.08+o*.05,e+d*.13+o*.035],[.012,.01,.002],brass2,4,False)
KIND[0]='body'
exec((P/'build/02_rig.py').read_text('utf-8'))
