# Orthographic design pixels, x=0 at front centre 286, depth positive towards viewer. 993 sole.
import bpy,math,os,sys,json
from math import *
from mathutils import Vector,Quaternion,Matrix
from pathlib import Path
P=Path(__file__).resolve().parents[1];os.chdir(P)
bpy.ops.wm.open_mainfile(filepath=str(P/'build/calibration.blend'))
sc=bpy.context.scene
for c in sc.collection.children:c.hide_render=True;c.hide_viewport=True
C=bpy.data.collections.new('CH_Starblade');sc.collection.children.link(C)
S=1.86/983
def pos(v):return Vector((v[0]*S,-v[1]*S,(993-v[2])*S))
def vec(v):return Vector((v[0],-v[1],-v[2]))
def unit(v):return Vector(v).normalized()
def mix(a,b,t):return Vector(a).lerp(Vector(b),t)
def cl(t):return max(0,min(1,t))
def rgb(h):return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
nav='2c2944';blue='3c3958';ink='161226';black='1a1626';gold='e6b24a';light='ffe7a4';bronze='8c5228';iv='f6eadc';shade='d8c4b8';steel='d8dae8';white='fffefb';hair='f4f0fa';vio='a89bb8';red='b42840';darkred='6e1830';ruby='ff3d55';gem='1ad4ff';deep='0e5eae';skin='f8cba8';lip='b4544a'
parts={};owner='Pelvis';group='Body'
def mesh(v,f,col,smooth=True,weights=None):
 a,b,d,w=parts.setdefault(group,([],[],[],[]));n=len(a)
 a.extend(pos(p) for p in v)
 for i,face in enumerate(f):
  b.append(tuple(n+j for j in face));d.append((col if isinstance(col,str) else col[i%len(col)],smooth))
 w.extend(weights if weights else [owner]*len(v))
def grid(rows,col,loop=True,smooth=True,weights=None,caps=False):
 n=len(rows[0]);f=[];m=len(rows)
 for i in range(m-1):
  for j in range(n if loop else n-1):
   k=i*n+j;l=i*n+(j+1)%n;f.append((k,l,l+n,k+n))
 if caps:f.extend([tuple(range(n-1,-1,-1)),tuple(range((m-1)*n,m*n))])
 mesh(sum(rows,[]),f,col,smooth,[w for w in weights for _ in range(n)] if weights else None)
def oval(z,x,y,w,d,n=24):
 return [(x+w*sin(t*tau/n),y+d*cos(t*tau/n),z) for t in range(n)]
def loft(rows,col,n=24,wt=None,smooth=True):
 grid([oval(*r,n=n) for r in rows],col,True,smooth,wt,True)
def egg(x,y,z,a,b,c,col,n=16):
 loft([(z+c*sin(t),x,y,a*cos(t),b*cos(t)) for t in [-1.53,-1.23,-.92,-.55,-.28,0,.28,.55,.92,1.23,1.53]],col,n)
def cord(p,r,col,n=7,wt=None,smooth=True):
 rows=[];u=None
 for i,v in enumerate(p):
  axis=unit(Vector(p[min(i+1,len(p)-1)])-Vector(p[max(0,i-1)]))
  if u is None:u=axis.orthogonal()
  b=axis.cross(u).normalized();u=b.cross(axis).normalized()
  radius=r[i] if isinstance(r,list) else r
  rows.append([Vector(v)+radius*(u*cos(t*tau/n)+b*sin(t*tau/n)) for t in range(n)])
 grid(rows,col,True,smooth,wt,True)
def poly(p,col):
 mesh(p,[tuple(range(len(p)))],col,False)
def diamond(x,y,z,w,h,col=gem):
 for scale,offset,colors in [(1.23,0,[gold,bronze,gold,light]),(1,2,[deep,col,white,col])]:
  a=w*scale;b=h*scale
  mesh([(x,y+offset,z-b),(x+a,y+offset,z),(x,y+offset,z+b),(x-a,y+offset,z),(x,y+offset+5,z)],[(i,(i+1)%4,4) for i in range(4)],colors,False)
def blend(a,b,t):return {a:1-t,b:t}
def side(s):return '.L' if s>0 else '.R'
def layer(g,b):
 global group,owner
 group,owner=g,b
# ---- v2 helpers: splines, two-sided cloth, faceted plates ----
lining='2a2742';lining2='221f36';ivory2='efe0d2';steel2='c4c6d8';navy2='242038'
def spline(pts,t):
 pts=[Vector(p) for p in pts];n=len(pts)-1;u=cl(t)*n;i=min(n-1,int(u));x=u-i
 p=lambda j:pts[max(0,min(n,j))]
 a,b,c,d=p(i-1),p(i),p(i+1),p(i+2)
 return b+.5*x*((c-a)+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)))
def along(pts,t):
 pts=[Vector(p) for p in pts];n=len(pts)-1;u=cl(t)*n;i=min(n-1,int(u));return pts[i].lerp(pts[i+1],u-i)
def interp(tab,z):
 # tab rows (z, ...); linear interpolation
 if z<=tab[0][0]:return tab[0][1:]
 for a,b in zip(tab,tab[1:]):
  if z<=b[0]:
   t=(z-a[0])/(b[0]-a[0]);return tuple(p+(q-p)*t for p,q in zip(a[1:],b[1:]))
 return tab[-1][1:]
def wmix(*pairs):
 d={}
 for b,v in pairs:
  if v>1e-4:d[b]=d.get(b,0)+v
 s=sum(d.values());return {b:v/s for b,v in d.items()}
def sheet(rows,col,wf=None,smooth=False):
 # open grid with per-vertex weights wf(i,j,p) and per-face colour col(i,j) or str
 n=len(rows[0]);f=[];c=[]
 for i in range(len(rows)-1):
  for j in range(n-1):
   k=i*n+j;f.append((k,k+1,k+n+1,k+n));c.append(col(i,j) if callable(col) else col)
 mesh([p for r in rows for p in r],f,c,smooth,[wf(i,j,p) for i,r in enumerate(rows) for j,p in enumerate(r)] if wf else None)
def normals(rows,inside):
 m,n=len(rows),len(rows[0]);out=[]
 for i in range(m):
  r=[]
  for j in range(n):
   p=Vector(rows[i][j]);a=Vector(rows[i][min(n-1,j+1)])-Vector(rows[i][max(0,j-1)]);b=Vector(rows[min(m-1,i+1)][j])-Vector(rows[max(0,i-1)][j])
   nn=a.cross(b);nn=nn.normalized() if nn.length>1e-6 else Vector((0,1,0))
   if nn.dot(p-Vector(inside(p)))<0:nn=-nn
   r.append(nn)
  out.append(r)
 return out
def cloth(rows,outer,inner,wf=None,inside=lambda p:(0,10,p[2]),th=2.5,smooth=False,edge=gold):
 rows=[[Vector(p) for p in r] for r in rows];N=normals(rows,inside)
 inn=[[p-n*th for p,n in zip(r,q)] for r,q in zip(rows,N)]
 sheet(rows,outer,wf,smooth);sheet(inn,inner,wf,smooth)
 m,n=len(rows),len(rows[0])
 for idx in [[(i,0) for i in range(m)],[(i,n-1) for i in range(m)],[(m-1,j) for j in range(n)]]:
  sheet([[rows[i][j],inn[i][j]] for i,j in idx],edge,(lambda a,b,p,idx=idx:wf(idx[a][0],idx[a][1],p)) if wf else None)
 return rows,N
def trim(rows,N,idx,r,col,wf=None,lift=.6,n=5):
 cord([rows[i][j]+N[i][j]*lift for i,j in idx],r,col,n,[wf(i,j,rows[i][j]) for i,j in idx] if wf else None)
def plate(outline,center,depth,cols,back=None,normal=(0,1,0),wf=None):
 # faceted shield: outline ring raised to a centre ridge
 nrm=unit(normal);c=Vector(center);o=[Vector(p) for p in outline];n=len(o)
 v=o+[c+nrm*depth]+([c-nrm*depth*.4] if back else [])
 f=[(i,(i+1)%n,n) for i in range(n)];cc=[cols[i%len(cols)] for i in range(n)]
 if back:f+=[((i+1)%n,i,n+1) for i in range(n)];cc+=[back]*n
 mesh(v,f,cc,False,wf)
def ring_at(tab,z,s,grow=0,n=20,dz=None):
 x,y,w,d=interp(tab,z);out=[]
 for k in range(n):
  a=k*tau/n;out.append((s*(x+(w+grow)*sin(a)),y+(d+grow)*cos(a),z+(dz(a) if dz else 0)))
 return out
def band(tab,z,s,h,grow,col,dz=None,wt=None,n=20):
 grid([ring_at(tab,z-h,s,grow*.3,n,dz),ring_at(tab,z,s,grow,n,dz),ring_at(tab,z+h,s,grow*.3,n,dz)],col,True,False,[wt]*3 if wt else None)

# ---------------- body ----------------
layer('Tunic','Chest')
trunk=[(137,0,1,25,23),(166,0,0,53,39),(181,0,0,84,47),(207,0,1,88,57),(235,0,4,78,60),(263,0,10,70,57),(304,0,18,57,50),(326,0,18,56,48),(350,0,18,58,48),(392,0,16,70,50),(425,0,12,74,50),(457,0,8,55,39)]
tw=['Chest']*5+[blend('Chest','Spine',.4),'Spine','Spine',blend('Spine','Pelvis',.72)]+['Pelvis']*3
loft(trunk,nav,32,tw)
loft([(113,0,0,22,21),(146,0,0,24,22),(176,0,0,32,28)],skin,24,[blend('Head','Chest',.25),'Chest','Chest'])
loft([(140,0,2,28,30),(171,0,2,34,34),(195,0,2,47,38)],ink)
# rest joints shared with the rig
J=dict(sh=(89,0,200),el=(126,0,318),wr=(172,6,452),gr=(176,10,482),hip=(42,12,428),kn=(56,12,690),an=(66,2,925))
def jt(k,s):x,y,z=J[k];return Vector((s*x,y,z))
# grip axis: blade leaves the fist tilted 58 degrees down the forearm line
GA=radians(58)
def gaxis():return Vector((0,cos(GA),sin(GA)))
def sword(u,w,h):
 g=jt('gr',-1);a=gaxis();n=Vector((0,sin(GA),-cos(GA)))  # n points toward the thumb/wrist side
 return tuple(g+a*u+Vector((w,0,0))-n*h)
armT=[(180,86,0,15,17),(196,90,0,30,30),(225,97,0,30,31),(265,106,0,27,28),(300,112,0,26,25),(318,120,0,28,27),(335,126,1,28,27),(365,141,2,23,23),(395,152,4,18,18)]
legT=[(388,36,14,32,36),(420,38,14,35,40),(467,41,14,34,40),(525,45,14,32,40),(608,50,14,30,38),(640,54,14,30,35),(652,55,14,33,37),(666,55,13,29,33),(685,56,12,30,33),(711,57,8,29,31),(740,58,6,27,29)]
bootT=[(735,58,6,31,35),(760,59,5,31,35),(790,60,3,28,33),(820,62,3,23,29),(850,63,3,20,26),(875,64,3,18.5,24),(892,65,3,22,27),(906,65,3,19.5,24),(925,66,5,21,28),(940,67,8,21,30)]
for s in (-1,1):
 q=side(s);arm='Arm'+q;el='Elbow'+q;hand='Hand'+q;th='Thigh'+q;shin='Shin'+q;foot='Foot'+q
 layer('Sleeves',arm)
 loft([(z,x*s,y,w,d) for z,x,y,w,d in armT],iv,20,[arm]*4+[blend(arm,el,.25),blend(arm,el,.6),blend(arm,el,.9)]+[el]*2)
 layer('Gauntlet',el)
 loft([(z,x*s,y,w,d) for z,x,y,w,d in [(385,148,3,21,21),(410,158,5,17,17),(435,167,6,15,15),(456,172,6,17,18)]],nav,16,[el,blend(el,'Twist'+q,.5),'Twist'+q,blend('Twist'+q,hand,.5)])
 layer('Gloves',hand)
 if s<0:
  # closed fist wrapped around the grip axis
  g=jt('gr',-1);a=gaxis();up=Vector((0,sin(GA),-cos(GA)))
  cord([jt('wr',-1)-Vector((2,0,8)),Vector(sword(-6,-6,-16)),Vector(sword(0,-12,-4))],[15,16,12],nav,12)
  for k in range(4):
   u=-15+k*10;r=12.2
   pts=[sword(u,-r*cos(t)-1,r*sin(t)) for t in [radians(v) for v in (-70,-20,30,80,130,175,205)]]
   cord(pts,[5.6,5.8,5.8,5.6,5.4,5,3.5],nav if k%2 else navy2,8)
  cord([sword(4,-10,-18),sword(16,2,-15),sword(22,11,-6),sword(20,12,3)],[7,6.5,5.5,3.5],blue,8)
  cord([sword(-20,-15,-8),sword(0,-17,-6),sword(18,-15,-6)],[4,6,4],blue,6)
 else:
  egg(180,8,474,15,19,27,nav)
  for j in range(4):
   y=-5+j*8.5;z=500+5*sin(j*.9)
   cord([(186-j,y,478),(191-j*.5,y,z),(185,y+2,z+17),(176,y+4,z+24-(5 if j in(0,3) else 0))],[5,5,4.3,3],nav)
  cord([(170,20,464),(161,24,482),(162,25,499)],[8,6.5,4],blue)
 layer('Breeches',th)
 loft([(z,x*s,y,w,d) for z,x,y,w,d in legT],nav,20,[th]*6+[blend(th,shin,.15),blend(th,shin,.35),blend(th,shin,.6),blend(th,shin,.9),shin])
 layer('Boots',shin)
 rows=[ring_at(bootT,742,s,1,20,lambda a:-14*cos(2*a))]+[ring_at(bootT,z,s) for z,*_ in bootT[1:]]
 grid(rows,nav,True,True,[shin]*9+[blend(shin,foot,.5)],True)
 layer('Shoes',foot)
 # shoe: horizontal sections (z, heel y, toe y, half width)
 def shoe(secs,col,n=20,smooth=True):
  rr=[]
  for z,y0,y1,w in secs:
   r=[]
   for k in range(n):
    a=k*tau/n;c,sn=cos(a),sin(a)
    y=(y0+y1)/2+(y1-y0)/2*math.copysign(abs(c)**.8,c)
    ww=w*(.82 if c<0 else 1.0) if y1-y0>80 else w
    r.append((s*(68+max(0,y)*.13+ww*math.copysign(abs(sn)**.85,sn)),y,z))
   rr.append(r)
  grid(rr,col,True,smooth,None,True)
 shoe([(922,-24,32,20),(934,-27,42,22),(946,-30,58,24),(958,-31,80,26),(970,-31,102,28),(982,-31,110,29)],nav)
 shoe([(980,-31,12,23),(993,-31,12,23)],ink,smooth=False)
 shoe([(978,8,40,21),(984,8,40,21)],ink,smooth=False)
 shoe([(982,34,111,30),(993,38,111,30)],ink,smooth=False)
 shoe([(977,32,112,30.5),(984,34,112,30.5)],gold,smooth=False)
 shoe([(975,-32,12,24),(981,-32,12,24)],bronze,smooth=False)
 shoe([(968,84,102,20),(975,80,110,26),(982,78,112,28)],gold,smooth=False)

# ---------------- longcoat: four tailored panels + lining skirt ----------------
layer('Longcoat','Pelvis')
def coatw(b1,b2,t):
 if t<.3:return blend('Pelvis',b1,cl(t/.3))
 return blend(b1,b2,cl((t-.35)/.4))
# columns: (top, mid, hem) in |x|, y, z
FRONT=[((40,66,372),(125,-10,808)),((53,58,372),(147,-34,770)),((62,42,372),(165,-56,742)),((67,18,372),(175,-78,718)),((66,-8,372),(128,-78,752))]
BACK=[((2,-38,372),(42,-126,811)),((18,-37,372),(64,-142,787)),((34,-33,372),(84,-148,765)),((50,-25,372),(100,-126,738)),((62,-10,372),(106,-98,720))]
def coatcol(c,t,s):
 a,d=[Vector((s*p[0],p[1],p[2])) for p in c]
 p=a.lerp(d,t)
 if abs(c[0][0])<20:p.x=s*(abs(c[0][0])+(c[1][0]-c[0][0])*cl((t-.2)/.8)**.8)
 o=unit((p.x,p.y-10,0));return p+o*(3*sin(pi*t))
NT=14
def panelrows(cols,s,sub=3):
 rows=[]
 for i in range(NT+1):
  t=i/NT;cs=[coatcol(c,t,s) for c in cols];r=[]
  for k in range(len(cs)-1):
   for j in range(sub):r.append(cs[k].lerp(cs[k+1],j/sub))
  r.append(cs[-1]);rows.append(r)
 return rows
coatcols={}
for s in (-1,1):
 q=side(s)
 for nm,cols in (('CoatF',FRONT),('CoatB',BACK)):
  b1,b2=nm+q,nm+'2'+q;coatcols[nm+q]=cols
  rows=panelrows(cols,s);wf=lambda i,j,p,b1=b1,b2=b2:coatw(b1,b2,i/NT)
  n=len(rows[0])
  # gold hem band is part of the surface so it stays crisp
  hem=[r for r in rows];last=rows[-1];prev=rows[-2]
  rows=rows[:-1]+[[a.lerp(b,.62) for a,b in zip(prev,last)],last]
  wf=lambda i,j,p,b1=b1,b2=b2:coatw(b1,b2,min(1,i/NT))
  R,N=cloth(rows,(lambda i,j:gold if i==NT-1 else (iv if (j//3)%2==0 else ('e4d2c6' if i>NT*.55 else 'efe0d4'))),lining,wf,lambda p:(0,-10,p[2]))
  for j in (0,n-1):trim(R,N,[(i,j) for i in range(len(R))],2.6,gold,wf)
  trim(R,N,[(i,6) for i in range(2,NT)],1.1,'d9b27a',wf)
  # angular hem ornament
  o=[(NT-5,1),(NT-3,3),(NT-2,2),(NT-1,4)] if nm=='CoatF' else [(NT-4,1),(NT-2,3),(NT-1,2)]
  trim(R,N,o,2.2,gold,wf,1)
  if nm=='CoatF':trim(R,N,[(NT-4,8),(NT-2,10),(NT-1,9)],2.0,gold,wf,1)
 # lining skirt behind the legs, visible through the openings
 layer('Lining','Pelvis')
 for nm,a0,a1,cols in (('CoatF',.62,1.75,6),('CoatB',1.6,pi,8)):
  rows=[]
  for i in range(9):
   t=i/8;r=[]
   for j in range(cols):
    f=j/(cols-1);a=a0+f*(a1-a0)
    w=64+t*50;d=(56+t*44) if cos(a)>0 else (46+t*64)
    if nm=='CoatB':w-=2;d-=2
    y=12-t*10+d*cos(a)
    # the side front hem is the lining, which sits ahead of the coat
    if nm=='CoatF' and cos(a)>0.35:y+=18*cl((t-.5)/.5)**1.3
    r.append((s*w*sin(a),y,384+t*(322+(14 if j%2 else 0)+(6 if nm=='CoatF' and j<3 else 0))))
   rows.append(r)
  sheet(rows,lambda i,j:lining if j%2 else lining2,lambda i,j,p,q=q,nm=nm:coatw(nm+q,nm+'2'+q,i/8*.8))
 layer('Longcoat','Pelvis')
layer('Sash','Pelvis')
loft([(330,0,18,60,52),(352,0,18,64,54),(374,0,18,70,55)],black)
layer('Scarf','Chest')
loft([(152,0,-2,36,32),(162,0,-6,60,50),(180,0,-6,68,60),(200,0,0,52,60),(212,0,24,20,30)],red)
# scarf tails: centreline (x,y,z) and half width
TAILS=[([(-48,-48,180),(-60,-62,225),(-74,-72,270),(-100,-84,315),(-145,-98,360),(-190,-110,408),(-214,-118,456),(-226,-122,500),(-218,-114,522)],[10,16,19,21,24,24,20,11,1]),
       ([(-50,-52,178),(-72,-68,225),(-104,-88,268),(-146,-110,305),(-186,-126,340),(-214,-134,378),(-228,-138,415),(-234,-140,455)],[9,14,16,18,20,18,10,1])]
def tailw(j,t):
 if t<.3:return blend('Chest','Tail%d'%j,cl(t/.3))
 return blend('Tail%d'%j,'Tail%dB'%j,cl((t-.4)/.35))
for j,(pts,ws) in enumerate(TAILS):
 rows=[];M=22;K=6
 for i in range(M+1):
  t=i/M;c=spline(pts,t);ax=unit(spline(pts,t+.02)-spline(pts,t-.02))
  u=t*(len(ws)-1);k=min(len(ws)-2,int(u));w=ws[k]+(ws[k+1]-ws[k])*(u-k)
  ac=unit(Vector((.72,.70,0)));ac=unit(ac-ax*ac.dot(ax));nn=ax.cross(ac)
  rows.append([c+ac*(w*(2*m/K-1))+nn*(5*sin(m/K*pi*2+t*5)*min(1,w/12)) for m in range(K+1)])
 wf=lambda i,jj,p,j=j:tailw(j,i/M)
 col=lambda i,jj,j=j:gold if i in (M-7,) else (('d4334c' if jj<3 else red) if j==0 else (red if jj<3 else '8a1830'))
 R,N=cloth(rows,col,lambda i,jj:gold if i==M-7 else darkred,wf,lambda p:(p[0]+50,p[1]+50,p[2]),2,True,gold)
 trim(R,N,[(i,0) for i in range(8,M+1)],1.5,gold,wf,0,4);trim(R,N,[(i,K) for i in range(8,M+1)],1.5,gold,wf,0,4)
 trim(R,N,[(M-6,3),(M-5,4),(M-3,3),(M-5,2),(M-6,3)],1.6,light,wf,1.2,4)
exec((P/'build/02_detail.py').read_text('utf-8-sig'))
exec((P/'build/03_publish.py').read_text('utf-8-sig'))
