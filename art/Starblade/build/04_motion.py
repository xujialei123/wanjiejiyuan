# Rig and motion. Poses are solved in armature space (Blender axes: -Y forward, +Z up, +X = character left)
# and baked to FK keys. Positive X rotation leans an upright bone forward.
import numpy as np
ad=bpy.data.armatures.new('Starblade_Rig');rig=bpy.data.objects.new('CH_Starblade',ad);C.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(n,p,a,b):
 e=ad.edit_bones.new(n);e.head=pos(a);e.tail=pos(b)
 if p:e.parent=ad.edit_bones[p]
bone('Root',None,(0,0,993),(0,0,947))
bone('Pelvis','Root',(0,8,436),(0,10,347))
bone('Spine','Pelvis',(0,10,347),(0,6,258))
bone('Chest','Spine',(0,6,258),(0,0,142))
bone('Head','Chest',(0,0,142),(0,0,49))
chains={}
def cmid(cols,t,s):return sum((coatcol(c,t,s) for c in cols),Vector())/len(cols)
for s in [-1,1]:
 q=side(s)
 bone('Arm'+q,'Chest',jt('sh',s),jt('el',s))
 bone('Elbow'+q,'Arm'+q,jt('el',s),jt('wr',s))
 bone('Twist'+q,'Elbow'+q,jt('el',s).lerp(jt('wr',s),.5),jt('wr',s))
 bone('Hand'+q,'Elbow'+q,jt('wr',s),jt('gr',s))
 g=jt('gr',s);bone('Grip'+q,'Hand'+q,g,g+gaxis()*43)
 bone('Thigh'+q,'Pelvis',jt('hip',s),jt('kn',s))
 bone('Shin'+q,'Thigh'+q,jt('kn',s),jt('an',s))
 bone('Foot'+q,'Shin'+q,jt('an',s),(s*76,90,975))
 for nm,cols in (('CoatF',FRONT),('CoatB',BACK)):
  a,b,c=cmid(cols,.08,s),cmid(cols,.55,s),cmid(cols,1,s)
  bone(nm+q,'Pelvis',a,b);bone(nm+'2'+q,nm+q,b,c);chains[nm+q]=(nm+'2'+q,'Pelvis')
bone('Apron','Pelvis',tabp(.5,.08),tabp(.5,.55));bone('Apron2','Apron',tabp(.5,.55),tabp(.5,1));chains['Apron']=('Apron2','Pelvis')
for j,(pts,_) in enumerate(TAILS):
 bone('Tail%d'%j,'Chest',spline(pts,.1),spline(pts,.57));bone('Tail%dB'%j,'Tail%d'%j,spline(pts,.57),spline(pts,1));chains['Tail%d'%j]=('Tail%dB'%j,'Chest')
for key,parent,v in [('head','Head',(0,0,9)),('chest','Chest',(0,65,217)),('blade_tip','Grip.R',sword(BLADE[1],0,0)),('blade_base','Grip.R',sword(BLADE[0],0,0)),('weapon','Grip.R',sword(0,0,0)),('ground','Root',(0,0,993))]:
 bone('SOCKET_'+key,parent,v,(v[0],v[1],v[2]-10))
bpy.ops.object.mode_set(mode='OBJECT')
for ob in objects:
 ob.parent=rig;mo=ob.modifiers.new('Skin','ARMATURE');mo.object=rig
 assert all(g.name in ad.bones for g in ob.vertex_groups),[g.name for g in ob.vertex_groups if g.name not in ad.bones]
 assert all(abs(sum(g.weight for g in v.groups)-1)<1e-3 for v in ob.data.vertices)
sc.render.fps=30;sc.frame_start=1;sc.frame_end=30
rig.animation_data_create()

ORDER=[b.name for b in ad.bones]
RH={b.name:b.head_local.copy() for b in ad.bones};RT={b.name:b.tail_local.copy() for b in ad.bones}
PAR={b.name:(b.parent.name if b.parent else None) for b in ad.bones}
LEN={n:(RT[n]-RH[n]).length for n in ORDER}
def rot(x=0,y=0,z=0):
 return Quaternion((0,0,1),radians(z))@Quaternion((0,1,0),radians(y))@Quaternion((1,0,0),radians(x))
def V(x,f,z):return Vector((x,-f,z))   # metres, f = forward
def frame(a,b):
 a=a.normalized();b=(b-a*b.dot(a)).normalized();c=a.cross(b)
 return Matrix((a,b,c)).transposed().to_quaternion()
def align(a0,b0,a1,b1):return frame(a1,b1)@frame(a0,b0).inverted()
class Pose:
 def __init__(s):s.W={'Root':Quaternion()};s.H={'Root':RH['Root'].copy()}
 def head(s,n):p=PAR[n];return s.H[p]+s.W[p]@(RH[n]-RH[p])
 def fk(s,n,q=None):s.H[n]=s.head(n);s.W[n]=s.W[PAR[n]]@(q or Quaternion())
 def put(s,n,w):s.H[n]=s.head(n);s.W[n]=w
 def at(s,n,p):return s.H[n]+s.W[n]@(p-RH[n])
 def tail(s,n):return s.at(n,RT[n])
def ik(P_,up,lo,target,pole,rest_pole):
 h=P_.head(up);L1,L2=LEN[up],LEN[lo];d=target-h;D=max(.05,min(d.length,(L1+L2)*.9995));ax=d.normalized()
 pl=(pole-ax*pole.dot(ax)).normalized();al=(D*D+L1*L1-L2*L2)/(2*D)
 k=h+ax*al+pl*sqrt(max(0,L1*L1-al*al));e=h+ax*D
 a0=RH[lo]-RH[up];b0=RT[lo]-RH[lo]
 n0=a0.cross(rest_pole).normalized();n1=ax.cross(pl).normalized()
 P_.put(up,align(a0,n0,k-h,n1));P_.put(lo,align(b0,n0,e-k,n1))
 return e
# sole samples per foot
SOLE={sd:[v.copy() for v in parts['Shoes'][0] if (v.x>0)==(sd>0) and v.z<.03][::3] for sd in (-1,1)}
def leg(P_,sd,off,pitch=0,yaw=0,pole=None):
 """off: metres offset of the planted foot; pitch>0 lifts the heel about the toe, pitch<0 lifts the toe about the heel."""
 q=side(sd);F='Foot'+q;a0=RH[F]
 piv=pos((sd*78,95,993)) if pitch>0 else pos((sd*68,-25,993))
 w=rot(pitch,0,yaw);ank=piv+w@(a0-piv)+off
 low=min((ank+w@(v-a0)).z for v in SOLE[sd]);ank.z+=off.z-low
 ik(P_,'Thigh'+q,'Shin'+q,ank,pole or rot(0,0,yaw)@V(sd*.12,1,0),V(0,1,0))
 P_.put(F,w)
F0=(RH['Hand.R']-RH['Elbow.R']).normalized();B0=vec(gaxis()).normalized()
def twist_of(rel):
 proj=Vector((rel.x,rel.y,rel.z)).dot(F0);a=2*atan2(proj,rel.w);return (a+pi)%tau-pi
def swordarm(P_,grip,bdir,pole,maxdev=30,maxtw=80):
 """Place the fist at `grip` and aim the blade toward `bdir`, limited to a natural wrist range."""
 bdir=bdir.normalized();off=RH['Grip.R']-RH['Hand.R']
 ik(P_,'Arm.R','Elbow.R',grip,pole,V(0,-1,0))
 for it in range(4):
  E=P_.W['Elbow.R'];nat=E@B0;fore=E@F0
  # forearm twist that brings the neutral blade closest to the target
  a=nat-fore*nat.dot(fore);b=bdir-fore*bdir.dot(fore)
  tw=0.
  if b.length>1e-3:
   tw=a.angle(b)*(1 if a.cross(b).dot(fore)>0 else -1)
   w=cl(b.length/.35);tw=max(-radians(maxtw),min(radians(maxtw),tw))*w
   if abs(tw)>0 and a.angle(b)>radians(150):tw*=cl((pi-a.angle(b))/radians(30))
  T=E@Quaternion(F0,tw);sw=(T@B0).rotation_difference(bdir)
  if degrees(sw.angle)>maxdev:sw=Quaternion().slerp(sw,maxdev/degrees(sw.angle))
  Q=sw@T
  if it<3:ik(P_,'Arm.R','Elbow.R',grip-Q@off,pole,V(0,-1,0))
 P_.W['Elbow.R']=P_.W['Elbow.R']@Quaternion(F0,tw*.3)
 P_.fk('Twist.R',Quaternion(F0,tw*.5))
 P_.put('Hand.R',Q);P_.fk('Grip.R')
def freearm(P_,wr,pole,bend=0):
 ik(P_,'Arm.L','Elbow.L',wr,pole,V(0,-1,0));P_.fk('Hand.L',rot(bend));P_.fk('Grip.L')
# ---- cloth: per-chain samples pushed out of body capsules ----
def samples(groups,b1,b2,n=70):
 out=[]
 for g in groups:
  v,_,_,w=parts[g]
  for p,wt in zip(v,w):
   if isinstance(wt,dict) and wt.get(b1,0)+wt.get(b2,0)>.5:out.append((p,wt))
 step=max(1,len(out)//n);out=out[::step]
 return out
CS={}
for c,(c2,par) in chains.items():
 sm=samples(['Longcoat','Lining','Tabard','Scarf'],c,c2)
 pts=np.array([p for p,_ in sm]);w1=np.array([w.get(c,0) for _,w in sm]);w2=np.array([w.get(c2,0) for _,w in sm]);w0=np.clip(1-w1-w2,0,1)
 CS[c]=(pts,w0[:,None],w1[:,None],w2[:,None])
def M(q):return np.array(q.to_matrix())
def xf(pts,h,w,n):return (pts-np.array(RH[n]))@M(w).T+np.array(h)
def segd(pts,a,b):
 a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((pts-a)@d)/(d@d),0,1);return np.linalg.norm(pts-(a+t[:,None]*d),axis=1)
def capsules(P_,kind):
 cs=[]
 for sd in (-1,1):
  q=side(sd);h,k,a=P_.H['Thigh'+q],P_.H['Shin'+q],P_.H['Foot'+q]
  pad=.02 if kind=='apron' else 0
  cs+=[(h.lerp(k,.25),k,.088+pad),(k,a,.07+pad),(a,P_.tail('Foot'+q),.06+pad)]
  if kind!='none':
   cs+=[(P_.H['Arm'+q],P_.H['Elbow'+q],.065),(P_.H['Elbow'+q],P_.H['Hand'+q],.055),(P_.H['Hand'+q],P_.tail('Hand'+q),.05)]
 if kind=='tail':
  cs+=[(P_.H['Pelvis'],P_.tail('Chest'),.15)]
  for c in ('CoatF.R','CoatB.R','CoatF.L','CoatB.L'):cs.append((P_.H[c],P_.tail(c[:-2]+'2'+c[-2:]),.11))
 return cs
def pen(pts,cs,base=None):
 d=np.array([np.maximum(0,r-segd(pts,a,b)) for a,b,r in cs])
 if base is not None:d=np.maximum(0,d-base)
 return d
def cloth_eval(P_,c,r1,r2):
 c2,par=chains[c];pts,w0,w1,w2=CS[c]
 h1=P_.head(c);h2=h1+r1@(RH[c2]-RH[c])
 return xf(pts,P_.H[par],P_.W[par],par)*w0+xf(pts,h1,r1,c)*w1+xf(pts,h2,r2,c2)*w2
BASE={}
_rest=Pose()
for n in ORDER[1:]:_rest.fk(n)
for c in chains:
 if not c.startswith('Tail'):BASE[c]=pen(CS[c][0],capsules(_rest,'coat'))
def solve_cloth(P_,c,want,want2,prev=None):
 """want: desired (pitch, roll) degrees in the parent's yaw frame. Search nearby for clearance."""
 c2,par=chains[c];kind='tail' if c.startswith('Tail') else 'apron' if c=='Apron' else 'coat'
 cs=capsules(P_,kind);base=BASE.get(c)
 yawq=Quaternion((0,0,1),P_.W[par].to_euler('XYZ').z)
 def R(p,r):return yawq@rot(p,r)
 best=None
 rng=range(-60,61,10) if kind!='tail' else range(-40,81,10)
 rr=range(-30,31,10)
 for dp in rng:
  for dr in rr:
   p,r=want[0]+dp,want[1]+dr
   r1=R(p,r);r2=R(p+want2[0],r+want2[1])
   pts=cloth_eval(P_,c,r1,r2);d=pen(pts,cs,base)
   cost=(d**2).sum()*4000+((dp/10)**2+(dr/10)**2)*.02+np.maximum(0,.03-pts[:,2]).sum()*50
   if prev is not None:cost+=(((p-prev[0])/10)**2+((r-prev[1])/10)**2)*.03
   if best is None or cost<best[0]:best=(cost,p,r)
 return best[1],best[2]
def apply_cloth(P_,c,p,r,want2):
 c2,par=chains[c];yawq=Quaternion((0,0,1),P_.W[par].to_euler('XYZ').z)
 P_.put(c,yawq@rot(p,r));P_.put(c2,yawq@rot(p+want2[0],r+want2[1]))
def cr(frames,vals,f):
 if f<=frames[0]:return vals[0]
 if f>=frames[-1]:return vals[-1]
 i=next(i for i in range(len(frames)-1) if f<=frames[i+1])
 x=(f-frames[i])/(frames[i+1]-frames[i]);p=lambda j:vals[min(len(vals)-1,max(0,j))]
 return p(i)+.5*x*((p(i+1)-p(i-1))+x*(2*p(i-1)-5*p(i)+4*p(i+1)-p(i+2)+x*(3*(p(i)-p(i+1))+p(i+2)-p(i-1))))
def cyc(tab,u):
 n=len(tab);x=(u%n);i=int(x);t=x-i;p=lambda j:tab[j%n]
 a,b,c,d=p(i-1),p(i),p(i+1),p(i+2)
 return b+.5*t*((c-a)+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
def torso(P_,off,pel,sp,ch,hd):
 P_.H['Pelvis']=RH['Pelvis']+off;P_.W['Pelvis']=rot(*pel)
 P_.fk('Spine',rot(*sp));P_.fk('Chest',rot(*ch));P_.fk('Head',rot(*hd))
def bdir(yaw,pitch):
 # yaw 0 = forward, +yaw toward character left; pitch +up
 y,p=radians(yaw),radians(pitch);return V(sin(y)*cos(p),cos(y)*cos(p),sin(p))
def idle_body(P_,t):
 b=sin(t)
 torso(P_,V(.006*sin(t),0,-.025-.004*b),(2,0,-6),(1+.8*b,0,2),(0+.8*b,0,4),(-2+1*b,0,0))
def idle_limbs(P_,t):
 b=sin(t)
 leg(P_,1,V(.03,.06,0),0,8);leg(P_,-1,V(-.03,-.05,0),0,-14)
 swordarm(P_,V(-.36,.10,.98+.006*b),bdir(-22,-38+1.5*b),V(-.3,-1,0),35,50)
 freearm(P_,V(.34,.06,.94+.006*b),V(.5,-1,0),-8)
def idle_cloth(t):
 return {'CoatF.L':((-3,-3),(0,0)),'CoatF.R':((0,3),(0,0)),'CoatB.L':((4+sin(t),-2),(2,0)),'CoatB.R':((5+sin(t),2),(2,0)),'Apron':((-8+sin(t),0),(2,0)),
  'Tail0':((8+3*sin(t),0),(4*sin(t-1),0)),'Tail1':((10+3*sin(t+1),0),(4*sin(t),0))}
# run foot path: forward offset, lift, pitch. Frames 0-5 stance at constant speed.
RUNF=[.26,.16,.06,-.04,-.14,-.24,-.32,-.38,-.38,-.32,-.20,-.05,.10,.22,.29,.30]
RUNL=[0,0,0,0,0,0,.05,.14,.24,.30,.30,.26,.20,.13,.07,.03]
RUNP=[-8,0,0,4,14,28,45,62,70,66,52,34,16,2,-8,-10]
def body(name,f,end):
 P_=Pose();u=f/end;t=u*tau
 if name=='Idle':
  idle_body(P_,t);idle_limbs(P_,t);return P_,idle_cloth(t)
 if name=='Run':
  c=cos(t)  # +1 when right foot lands
  bob=-.06-.02*cos(2*t-.9)
  torso(P_,V(-.015*sin(t),.03,bob),(12,2*sin(t),7*c),(8,0,-7*c),(6,-1*sin(t),-8*c),(-18,0,8*c))
  for sd in (-1,1):
   i=(f+(8 if sd>0 else 0))%16
   leg(P_,sd,V(-sd*.045,RUNF[i],RUNL[i]),RUNP[i],sd*4,V(sd*.08,1,0))
  sw=cos(t-.3)  # right arm back when right foot forward
  ch=P_.H['Chest']
  swordarm(P_,ch+V(-.36,.24-.06*sw,-.24-.02*sw),bdir(-22-4*sw,-8+5*sw),V(-.5,-.8,-.6),maxtw=45)
  freearm(P_,ch+V(.30,.16+.15*sw,-.22+.08*sw),V(.3,-1,-.4),-10)
  b2=sin(2*t-1.2)
  cl_={'CoatF.L':((-18+12*c,-10),(10+6*b2,0)),'CoatF.R':((-18-12*c,10),(10+6*b2,0)),
       'CoatB.L':((30+5*b2+6*c,-6),(10+6*b2,0)),'CoatB.R':((30+5*b2-6*c,6),(10+6*b2,0)),
       'Apron':((-46+6*b2,0),(12+6*b2,0)),'Tail0':((55+6*b2,-10),(8*sin(2*t-2),0)),'Tail1':((45+6*sin(2*t-2),-6),(8*sin(2*t-3),0))}
  return P_,cl_
 # Slash: guard -> wind-up over the right shoulder -> diagonal cut (contact f=18) -> follow-through -> recover
 fr=[0,6,12,15,18,21,26,34,44]
 K=lambda *v:cr(fr,v,f)
 tw=K(0,-22,-48,-30,18,42,46,18,0)
 ln=K(0,2,-2,8,16,18,16,7,0)
 fw=K(0,-.03,-.07,.04,.16,.20,.19,.08,0)
 dn=K(.025,.05,.08,.10,.14,.15,.14,.07,.025)
 sx=K(0,-.02,-.04,0,.03,.04,.04,.02,0)
 torso(P_,V(sx,fw,-dn),(2+ln*.4,0,-6+tw*.3),(1+ln*.3,0,2+tw*.35),(ln*.3,0,4+tw*.35),(-2-ln*.7,0,-tw*.75))
 st=cl((f-11)/6)*(1-cl((f-28)/12));st_s=st*st*(3-2*st)
 lift=.07*sin(pi*st) if 0<st<1 else 0
 leg(P_,1,V(.03+.03*st_s,.06+.30*st_s,lift),0,8+6*st_s)
 heel=K(0,0,0,4,16,20,18,6,0)
 leg(P_,-1,V(-.03,-.05,0),max(0,heel),-14+tw*.3)
 ch=P_.H['Chest']
 # grip relative to chest, in world axes
 gx=K(-.36,-.42,-.36,-.44,-.26,.06,.14,-.22,-.36)
 gf=K(.10,.14,.06,.30,.50,.44,.38,.22,.10)
 gz=K(-.40,-.10,.24,.18,-.04,-.20,-.26,-.34,-.40)
 yaw=K(-22,-60,-130,-110,-40,40,70,10,-22)
 pit=K(-38,10,45,35,0,-28,-34,-40,-38)
 px=K(-.3,-.8,-1,-1,-.9,-.7,-.6,-.5,-.3);pf=K(-1,-.8,-.3,-.2,-.2,-.3,-.4,-.8,-1);pz=K(0,-.5,-.6,-.4,-.3,-.4,-.5,-.4,0)
 g=ch+V(gx,gf,gz)
 if f in (0,end):g=V(-.36,.10,.98)
 else:
  w=min(1,min(f,end-f)/6);g=V(-.36,.10,.98).lerp(g,w)
 swordarm(P_,g,bdir(yaw,pit),V(px,pf,pz),35,50)
 lx=K(.34,.28,.18,.26,.36,.36,.36,.37,.34);lf=K(.06,.25,.38,.25,.02,-.14,-.12,.04,.06);lz=K(-.44,-.28,-.16,-.20,-.26,-.30,-.31,-.33,-.44)
 w=min(1,min(f,end-f)/6);freearm(P_,V(.34,.06,.94).lerp(ch+V(lx,lf,lz),w),V(.5,-1+.5*w,-.8*w),-8)
 e=K(0,.2,.4,.6,1,1,.9,.4,0);e=max(0,e)
 base=idle_cloth(0)
 cl_={'CoatF.L':((-3-30*e,-3-10*e),(8*e,0)),'CoatF.R':((14*e,3+12*e),(6*e,0)),'CoatB.L':((4+14*e,-2-8*e),(2+8*e,0)),'CoatB.R':((5+22*e,2+8*e),(2+8*e,0)),
      'Apron':((-8-34*e,0),(2+10*e,0)),'Tail0':((8+30*e,0),(6*e,0)),'Tail1':((10+26*e,0),(6*e,0))}
 return P_,cl_
CLIPS=[('Idle',72),('Run',16),('Slash',44)]
actions=[]
basis={b.name:b.matrix_local.to_quaternion() for b in ad.bones}
for name,end in CLIPS:
 frames=[body(name,f,end) for f in range(end+1)]
 sol={c:[] for c in chains}
 order=[c for c in chains if not c.startswith('Tail')]+[c for c in chains if c.startswith('Tail')]
 for c in order:
  prev=None;raw=[]
  for f,(P_,cl_) in enumerate(frames):
   if name=='Idle' and f%6 and f!=end:raw.append(prev);continue
   prev=solve_cloth(P_,c,*cl_[c],prev);raw.append(prev)
  if name=='Idle':
   raw=[tuple(raw[f//6*6][k]+(raw[min(end,f//6*6+6)][k]-raw[f//6*6][k])*(f%6)/6 for k in (0,1)) for f in range(end+1)]
  arr=np.array(raw,float)
  if name=='Run':
   a=arr[:end];sm=sum(np.roll(a,k,0)*w for k,w in ((-2,1),(-1,2),(0,3),(1,2),(2,1)))/9;sm=np.vstack([sm,sm[:1]])
  else:
   pad=np.pad(arr,((2,2),(0,0)),mode='edge');sm=sum(pad[k:k+end+1]*w for k,w in enumerate((1,2,3,2,1)))/9
   sm[0]=sm[-1]=arr[0]
  for f,(P_,cl_) in enumerate(frames):apply_cloth(P_,c,sm[f][0],sm[f][1],cl_[c][1])
 action=bpy.data.actions.new(name);action.use_fake_user=True;actions.append(action)
 rig.animation_data.action=action
 last={}
 for f,(P_,_) in enumerate(frames):
  for n in ORDER[1:]:
   if n not in P_.W:P_.fk(n)
   if n.startswith('SOCKET') or n.startswith('Grip'):continue
   pb=rig.pose.bones[n];loc=P_.W[PAR[n]].inverted()@P_.W[n];q=basis[n].inverted()@loc@basis[n]
   if n in last and last[n].dot(q)<0:q.negate()
   last[n]=q.copy();pb.rotation_quaternion=q;pb.keyframe_insert('rotation_quaternion',frame=f+1,group=n)
  pb=rig.pose.bones['Pelvis'];pb.location=basis['Pelvis'].inverted()@(P_.H['Pelvis']-RH['Pelvis']);pb.keyframe_insert('location',frame=f+1,group='Pelvis')
 for fc in action.fcurves:
  for key in fc.keyframe_points:key.interpolation='LINEAR'
 print('BAKED',name,flush=True)
rig.animation_data.action=actions[0];sc.frame_set(1);sc.frame_end=73
bpy.ops.object.select_all(action='DESELECT')
for ob in [rig]+objects:ob.select_set(True)
ad.display_type='OCTAHEDRAL';rig.show_in_front=False
sc.timeline_markers.new('Slash contact in action',frame=19)
rig['contact_Slash']=19
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.shading.color_type='VERTEX';area.spaces.active.region_3d.view_location=(0,0,.94);area.spaces.active.region_3d.view_distance=3.2
   area.spaces.active.region_3d.view_rotation=Quaternion((1,0,0),pi/2)
   area.spaces.active.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Starblade.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(P/'Starblade.glb'),use_selection=True,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=False,export_skins=True,export_morph=True,export_morph_normal=False,export_all_influences=False,export_yup=True,export_optimize_animation_size=True,export_extras=True)
print('RIGGED',len(ad.bones),len(objects),sum(sum(len(f.vertices)-2 for f in ob.data.polygons) for ob in objects))
