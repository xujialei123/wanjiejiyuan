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
nav='25223c';blue='393652';ink='171329';black='21182b';gold='ecb964';light='fff0ac';bronze='a46338';iv='fff2e1';shade='c6adb1';steel='c7c9de';white='fffdf7';hair='e8e2f3';vio='978ba9';red='b11c39';darkred='64152e';ruby='ff3851';gem='11caff';deep='1466ac';skin='ffc99f';lip='a94f45'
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
layer('Tunic','Chest')
trunk=[(137,0,1,25,23),(166,0,0,53,39),(181,0,0,87,48),(207,0,1,92,59),(235,0,2,85,62),(263,0,0,73,54),(304,0,0,58,43),(326,0,0,61,44),(350,0,0,56,42),(392,0,0,71,50),(425,0,-2,74,51),(457,0,-3,55,39)]
trunk=[(z,x,y+cl((z-208)/94)*11,w,d+cl((z-200)/89)*6) for z,x,y,w,d in trunk]
tw=['Chest']*5+[blend('Chest','Spine',.4),'Spine','Spine',blend('Spine','Pelvis',.72)]+['Pelvis']*3
loft(trunk,nav,32,tw)
loft([(113,0,0,22,21),(146,0,0,24,22),(176,0,0,32,28)],skin,24,[blend('Head','Chest',.25),'Chest','Chest'])
loft([(135,0,0,30,27),(171,0,0,36,32),(195,0,0,47,38)],ink)
for s in (-1,1):
 q=side(s);arm='Arm'+q;el='Elbow'+q;hand='Hand'+q;th='Thigh'+q;shin='Shin'+q;foot='Foot'+q
 layer('Sleeves',arm)
 rows=[(178,86,0,15,17),(194,91,0,32,31),(225,99,1,33,33),(265,110,2,28,27),(295,123,2,24,24),(310,129,2,25,26),(320,132,4,28,28),(335,137,8,27,27),(365,154,13,23,23),(397,166,19,17,17)]
 loft([(z,x*s,y,w,d) for z,x,y,w,d in rows],iv,20,[arm]*4+[blend(arm,el,.23),blend(arm,el,.56),blend(arm,el,.87)]+[el]*3)
 layer('Gauntlet',el)
 loft([(z,x*s,y,w,d) for z,x,y,w,d in [(378,158,15,21,20),(395,166,18,19,19),(430,176,21,14,14),(452,178,23,19,17)]],nav,18)
 layer('Gloves',hand)
 egg(179*s,24,470,17,20,29,nav)
 for j in range(4):
  y=13+j*8;z=493+6*sin(j)
  cord([(s*(187-j*2),y,472),(s*190,y,z),(s*184,y+5,z+18),(s*175,y+10,z+20)],[5,5,4,3],nav)
 cord([(168*s,36,462),(160*s,39,479),(165*s,41,494)],[8,7,4],blue)
 layer('Breeches',th)
 leg=[(388,36,0,33,38),(420,39,0,40,50),(467,42,1,42,48),(525,48,2,38,42),(608,51,6,32,36),(643,54,7,30,32),(653,55,7,33,34),(666,55,8,29,31),(685,56,8,31,32),(711,57,6,30,32),(740,58,4,28,30)]
 loft([(z,x*s,y,w,d) for z,x,y,w,d in leg],nav,20,[th]*7+[blend(th,shin,.26),blend(th,shin,.55),blend(th,shin,.85),shin])
 layer('Boots',shin)
 loft([(z,x*s,y,w,d) for z,x,y,w,d in [(710,57,5,31,32),(743,59,3,33,35),(787,61,-1,31,36),(840,63,-2,22,26),(884,65,-2,18,20),(897,66,-2,22,23),(910,66,0,20,21),(939,68,1,23,24)]],nav,20,[shin]*7+[blend(shin,foot,.38),foot])
 layer('Shoes',foot)
 for z,h,col in [(918,57,nav),(969,11,gold),(980,12,ink)]:
  loft([(z+u*h,s*(68+9*f),3+26*f,21+8*f,26+43*f) for u,f in ([(0,.04),(.32,.17),(.56,.45),(.73,.86),(1,1)] if h==57 else [(0,1),(1,1)])],col)
 layer('Pauldrons',arm)
 for i in range(3):
  x=s*(89+11*i);z=157+i*33
  loft([(z,x,0,6,7),(z+17,x,0,26,26),(z+40,x+s*5,0,39-i*3,44-i*3)],steel,12,smooth=False)
layer('Head','Head')
faceRows=[(26,0,-5,19,21),(38,0,-4,37,40),(58,0,-3,44,49),(76,0,-3,42,50),(88,0,-3,39,48),(98,0,-2,38,47),(107,0,2,34,43),(116,0,7,29,38),(127,0,17,21,28),(137,0,28,10,15),(141,0,35,4,6)]
hairRows=[(13,0,-8,9,11),(25,0,-8,40,44),(46,0,-10,54,57),(68,0,-12,56,58),(95,0,-18,48,43),(122,0,-24,31,24),(138,0,-23,24,20)]
if 'block' in sys.argv:
 loft([(z,x,y+10,w,d) for z,x,y,w,d in faceRows],skin,36);loft(hairRows,hair)
layer('Longcoat','Pelvis')
for s in (-1,1):
 rows=[];weights=[]
 for i in range(13):
  t=i/12;row=[]
  for j in range(15):
   f=j/14;a=.44+.34*t+f*(pi-.46-.37*t)
   h=453-97*f-52*sin(pi*f)**2+45*exp(-((f-.80)*12)**2)
   row.append((s*(69+t*103+10*sin(t*pi))*sin(a),(61+t*78+5*sin(pi*t))*cos(a)+10-23*t*t,351+t*h))
  rows.append(row);weights.append(blend('Pelvis','Coat'+side(s),cl(t*3)))
 grid(rows,iv,False,True,weights)
 for j in (0,3,12,-1):cord([r[j] for r in rows],3,gold,6,weights)
 cord(rows[-1],3,gold,wt=[weights[-1]]*len(rows[-1]))
layer('Sash','Pelvis')
loft([(332,0,10,62,52),(354,0,10,66,55),(373,0,10,69,56)],black)
if 'block' in sys.argv:
 grid([[(-19,73,356),(36,73,356)],[(-29,84,606),(67,86,542)]],blue,False)
layer('Scarf','Chest')
loft([(152,0,0,36,31),(163,0,0,63,50),(181,0,3,69,57),(201,0,13,47,48),(212,0,35,19,27)],red)
for j in range(2):
 rows=[];wt=[]
 for i in range(13):
  t=i/12;w=13+14*sin(t*pi)
  x=-56-183*t-19*sin(pi*t)-j*22*t;z=177+(351-116*j)*t+sin(t*tau)*19
  rows.append([(x+k*w,-42-(96+25*j)*t-11*sin(t*7+k)+k*21,z+k*(-10+42*t*t)) for k in [-1,-.5,0,.5,1]])
  wt.append(blend('Chest','Tail'+str(j),cl(t*3)))
 grid(rows,darkred if j else red,False,True,wt)
 cord([r[0] for r in rows],1.8,gold,5,wt)
 cord(rows[-2],3.4,gold,wt=[wt[-2]]*5)
 cord(rows[-1],2.3,light,wt=[wt[-1]]*5)
if 'block' not in sys.argv:
 exec((P/'build/02_detail.py').read_text('utf-8-sig'))
exec((P/'build/03_publish.py').read_text('utf-8-sig'))
