# Meshes, rig, procedural animation and export.
import numpy as np
mat=bpy.data.materials.new('Scavenger | scrap');mat.use_nodes=True
nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.6
attr=nt.nodes.new('ShaderNodeVertexColor');attr.layer_name='Tint';nt.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
objects=[];cache={}
for g,(v,f,d,w) in parts.items():
 me=bpy.data.meshes.new(g);me.from_pydata(v,[],f);me.update()
 ob=bpy.data.objects.new('MO_Scavenger_'+g+'_LOD0',me);C.objects.link(ob);objects.append(ob);me.materials.append(mat)
 color=me.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
 for face,(col,smooth) in zip(me.polygons,d):
  face.use_smooth=smooth;c=cache.get(col) or cache.setdefault(col,(*rgb(col),1))
  for k in face.loop_indices:color.data[k].color=c
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
 acc={}
 for i,wt in enumerate(w):
  for b,val in ({wt:1} if isinstance(wt,str) else wt).items():
   if val>0:acc.setdefault((b,round(val,5)),[]).append(i)
 for (b,val),ids in acc.items():(ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b)).add(ids,val,'REPLACE')

ad=bpy.data.armatures.new('Scavenger_Rig');rig=bpy.data.objects.new('MO_Scavenger',ad);C.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
def kind(n):
 n=n.split('SOCKET_')[-1]
 if n in ('Root','ground'):return 'none'
 if n in ('Head','Jaw','head','attack'):return 'head'
 if n.startswith('Tail'):return 'tail'
 if '.' in n and n.split('.')[1] in LEGS:return n.split('.')[1]
 return 'body'
def bone(n,p,a,b,ka=None):
 e=ad.edit_bones.new(n);e.head=warp(a,ka or kind(n));e.tail=warp(b,'head' if n=='Neck' else kind(n))
 if p:e.parent=ad.edit_bones[p]
bone('Root',None,(0,0,0),(0,0,.1))
par=None
for n,(a,b) in J.items():bone(n,par or 'Root',a,b);par=n
for n,L in LEGS.items():
 bone('Upper.'+n,L['par'],L['hip'],L['knee']);bone('Lower.'+n,'Upper.'+n,L['knee'],L['ank']);bone('Foot.'+n,'Lower.'+n,L['ank'],L['ank']+V(0,.14,-.1))
for i in range(4):bone('Tail%d'%i,'Tail%d'%(i-1) if i else 'Body',TAIL[i],TAIL[i+1])
for s,q in ((1,'L'),(-1,'R')):bone('Gear.'+q,'Chest',(s*GEAR.x,GEAR.y,GEAR.z),(s*(GEAR.x+.1),GEAR.y,GEAR.z))
for k,p,v in [('ground','Root',(0,0,0)),('head','Head',(0,.68,1.22)),('chest','Chest',(0,.50,.72)),('attack','Head',(0,1.08,.76))]:
 bone('SOCKET_'+k,p,v,(v[0],v[1],v[2]+.05))
bpy.ops.object.mode_set(mode='OBJECT')
for ob in objects:
 ob.parent=rig;ob.modifiers.new('Skin','ARMATURE').object=rig
 assert all(g.name in ad.bones for g in ob.vertex_groups)

ORDER=[b.name for b in ad.bones];RH={b.name:b.head_local.copy() for b in ad.bones};RT={b.name:b.tail_local.copy() for b in ad.bones}
PAR={b.name:(b.parent.name if b.parent else None) for b in ad.bones};LEN={n:(RT[n]-RH[n]).length for n in ORDER}
def W3(*a):
 a=a if len(a)==3 else a[0];return Vector((a[0],-a[1],a[2]))
def rot(x=0,y=0,z=0):return Quaternion((0,0,1),radians(z))@Quaternion((0,1,0),radians(y))@Quaternion((1,0,0),radians(x))
class Pose:
 def __init__(s):s.W={'Root':Quaternion()};s.H={'Root':RH['Root'].copy()}
 def head(s,n):p=PAR[n];return s.H[p]+s.W[p]@(RH[n]-RH[p])
 def fk(s,n,q=None):s.H[n]=s.head(n);s.W[n]=s.W[PAR[n]]@(q or Quaternion())
 def put(s,n,w):s.H[n]=s.head(n);s.W[n]=w
def frame(a,b):
 a=a.normalized();b=(b-a*b.dot(a)).normalized();return Matrix((a,b,a.cross(b))).transposed().to_quaternion()
def ik(Q,up,lo,target,pole,rest_pole):
 h=Q.head(up);L1,L2=LEN[up],LEN[lo];d=target-h;D=max(.08,min(d.length,(L1+L2)*.999));ax=d.normalized()
 pl=(pole-ax*pole.dot(ax)).normalized();al=(D*D+L1*L1-L2*L2)/(2*D);k=h+ax*al+pl*sqrt(max(0,L1*L1-al*al));e=h+ax*D
 a0=RH[lo]-RH[up];b0=RT[lo]-RH[lo];n0=a0.cross(rest_pole).normalized();n1=ax.cross(pl).normalized()
 Q.put(up,frame(k-h,n1)@frame(a0,n0).inverted());Q.put(lo,frame(e-k,n1)@frame(b0,n0).inverted())
SOLE={n:np.array([v[:] for v,w in zip(parts['Legs'][0],parts['Legs'][3]) if w=='Foot.'+n and v.z<.005])-np.array(RH['Foot.'+n]) for n in LEGS}
# sparse body samples for ground clamping in Death
SAMP={}
for g,(v,_,_,w) in parts.items():
 for p,wt in list(zip(v,w))[::2]:
  b=wt if isinstance(wt,str) else max(wt,key=wt.get);SAMP.setdefault(b,[]).append((p-RH[b])[:])
SAMP={b:np.array(a) for b,a in SAMP.items()}
def leg(Q,n,off=(0,0,0),pitch=0,free=None,pole_k=1):
 L=LEGS[n];F='Foot.'+n;rp=W3(0,1,0)
 pole=Q.W[L['par']]@(rp+Vector((L['s']*.85*pole_k,0,0)))
 if free is None:
  w=rot(pitch);a=RH[F]+W3(*off);low=(SOLE[n]@np.array(w.to_matrix()).T)[:,2].min();a.z=off[2]-low
 else:
  w,a=free
 ik(Q,'Upper.'+n,'Lower.'+n,a,pole,rp);Q.put(F,w)
def cr(fr,vals,f):
 if f<=fr[0]:return vals[0]
 if f>=fr[-1]:return vals[-1]
 i=next(i for i in range(len(fr)-1) if f<=fr[i+1]);x=(f-fr[i])/(fr[i+1]-fr[i]);p=lambda j:vals[min(len(vals)-1,max(0,j))]
 return p(i)+.5*x*((p(i+1)-p(i-1))+x*(2*p(i-1)-5*p(i)+4*p(i+1)-p(i+2)+x*(3*(p(i)-p(i+1))+p(i+2)-p(i-1))))
def ease(fr,vals,f):
 if f<=fr[0]:return vals[0]
 for i in range(len(fr)-1):
  if f<=fr[i+1]:
   x=(f-fr[i])/(fr[i+1]-fr[i]);x=x*x*(3-2*x);return vals[i]+(vals[i+1]-vals[i])*x
 return vals[-1]
def body(Q,off=(0,0,0),pitch=0,roll=0,yaw=0,chest=(0,0,0),neck=(0,0,0),head=(0,0,0),jaw=0,tail=(0,0),tph=0,gear=0):
 Q.H['Body']=RH['Body']+W3(*off);Q.W['Body']=rot(pitch,roll,yaw)
 Q.fk('Chest',rot(*chest));Q.fk('Neck',rot(*neck));Q.fk('Head',rot(*head));Q.fk('Jaw',rot(jaw))
 for i in range(4):Q.fk('Tail%d'%i,rot(tail[0],0,tail[1]*sin(tph-i*.8)))
 for q in 'LR':Q.fk('Gear.'+q,rot(gear))
REST=-.04
CONTACT=24
PHASE={'FL':0,'HR':.1,'FR':.5,'HL':.6};DUTY=.55;STRIDE=.30
def pose(name,f,end):
 Q=Pose();u=f/end;t=u*tau
 if name=='Idle':
  b=sin(t)
  body(Q,(0,0,REST+.012*b),1*b,0,0,(-1.5*b,0,0),(2*sin(t+1),0,5*sin(t)),(3*sin(2*t),0,4*sin(t)),4+4*max(0,sin(2*t)),(4*b,10),t,360*u)
  for n in LEGS:leg(Q,n)
 elif name=='Move':
  body(Q,(.015*sin(t),0,REST+.042+.018*cos(2*t)),2*sin(2*t),3*sin(t),2*sin(t),(1.5*sin(2*t+1),-2*sin(t),-2*sin(t)),(3*sin(2*t+2),0,0),(-3*sin(2*t+2),0,0),5,(6,12),t,720*u)
  for n,ph in PHASE.items():
   p=(u+ph)%1
   L=LEGS[n]
   if p<DUTY:leg(Q,n,(L['s']*.03,STRIDE/2-STRIDE*p/DUTY,0))
   else:
    x=(p-DUTY)/(1-DUTY);e=x*x*(3-2*x)
    lat=L['s']*(.18+.06*sin(pi*x));fwd=-STRIDE/2+STRIDE*e+(.05 if L['front'] else .02)*sin(pi*x)
    leg(Q,n,(lat,fwd,.26*sin(pi*x)),26*sin(pi*x))
 elif name=='Attack':
  # 0-16 wind-up (crouch, rear up), 16-24 slam, 24 contact, 24-48 recovery
  fr=[0,8,16,20,24,28,36,48];K=lambda *v:cr(fr,v,f)
  body(Q,(0,K(0,-.06,-.12,-.02,.14,.12,.05,0),REST+K(0,-.05,.04,.08,-.06,-.05,-.02,0)),K(0,4,-20,-12,7,6,3,0),0,0,
       (K(0,4,-8,-4,6,4,1,0),0,0),(K(0,4,-10,-4,4,3,1,0),0,0),(K(0,6,-14,-6,6,5,2,0),0,0),max(0,K(4,10,30,28,0,6,4,4)),(K(0,10,20,10,-15,-10,0,0),8),t*2,720*ease([0,48],[0,1],f))
  lift=max(0,K(0,0,.26,.30,0,0,0,0));fwd=K(0,0,.02,.14,.16,.16,.16,0)
  back=.06*sin(pi*cl((f-36)/12)) if 36<f<48 else 0
  for n,L in LEGS.items():
   if L['front']:leg(Q,n,(0,fwd,lift+back),25*cl(lift/.2) if f<24 else 0)
   else:leg(Q,n)
 elif name=='Hit':
  fr=[0,3,7,12,18];K=lambda *v:cr(fr,v,f);e=K(0,1,.7,.2,0)
  body(Q,(0,-.07*e,REST-.06*e),-4*e,3*e,-4*e,(-3*e,0,-5*e),(-10*e,0,-10*e),(-12*e,8*e,-8*e),4+22*max(0,e),(-15*e,10*e),t*2,90*u)
  for n in LEGS:leg(Q,n)
 elif name=='Death':
  fr=[0,5,14,24,34,40,54];K=lambda *v:ease(fr,v,f)
  fall=K(0,0,.1,.35,1,1,1)
  body(Q,(K(0,0,0,0,.05,.25,.25,.25),K(0,-.06,-.06,-.05,-.05,-.05,-.05),REST+K(0,-.05,-.10,-.16,-.30,-.28,-.30)),K(0,-4,3,4,2,2,2),K(0,3,4,20,78,74,76),K(0,-5,0,5,8,8,8),
       (K(0,-3,5,6,2,1,1),0,K(0,0,2,-2,0,0,0)),(K(0,-10,8,8,6,4,4),0,K(0,-8,2,-3,10,8,8)),(K(0,-12,8,10,8,6,6),0,K(0,0,-3,4,2,0,0)),K(4,25,15,20,26,22,24),(K(0,-15,-16,-26,-34,-32,-32),K(0,10,6,-2,6,4,4)),t,K(0,40,90,110,120,120,120))
  for n,L in LEGS.items():
   F='Foot.'+n;s=L['s']
   m=cl((fall-.1)/.6)
   # keep the original airborne collapse, then fold the legs once the body is down
   down=cl((fall-.92)/.08)
   limp=Q.head('Upper.'+n)+Q.W[L['par']]@(Vector((s*(.10-.03*down),-.10+.04*down if L['front'] else .12-.04*down,-.44+.12*down)))
   a=RH[F].lerp(limp,m)
   leg(Q,n,free=(Quaternion().slerp(Q.W[L['par']],m),a),pole_k=1.22+ .1*down if fall>.98 else 1)
  # keep the whole body resting on the ground
  low=min((a@np.array(Q.W[b].to_matrix()).T)[:,2].min()+Q.H[b].z for b,a in SAMP.items())
  dz=max(0,-low) if fall<.9 else -low
  for b in Q.H:
   if b!='Root':Q.H[b]=Q.H[b]+Vector((0,0,dz))
 return Q
CLIPS=[('Idle',60),('Move',24),('Attack',48),('Hit',18),('Death',54)]
sc.render.fps=30;rig.animation_data_create();acts=[]
B={b.name:b.matrix_local.to_quaternion() for b in ad.bones}
for name,end in CLIPS:
 act=bpy.data.actions.new(name);act.use_fake_user=True;acts.append(act);rig.animation_data.action=act;last={}
 for f in range(end+1):
  Q=pose(name,f,end)
  for n in ORDER[1:]:
   if n.startswith('SOCKET'):continue
   pb=rig.pose.bones[n];q=B[n].inverted()@(Q.W[PAR[n]].inverted()@Q.W[n])@B[n]
   if n in last and last[n].dot(q)<0:q.negate()
   last[n]=q.copy();pb.rotation_quaternion=q;pb.keyframe_insert('rotation_quaternion',frame=f+1,group=n)
  pb=rig.pose.bones['Body'];pb.location=B['Body'].inverted()@(Q.H['Body']-RH['Body']);pb.keyframe_insert('location',frame=f+1,group='Body')
 for fc in act.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
rig.animation_data.action=acts[0];sc.frame_start=1;sc.frame_end=61;sc.frame_set(1)
sc.timeline_markers.new('Attack contact',frame=CONTACT+1);rig['contact_Attack']=CONTACT+1
sc.render.engine='BLENDER_WORKBENCH';sh=sc.display.shading;sh.light='STUDIO';sh.studio_light='paint.sl';sh.studiolight_intensity=1.35;sh.color_type='VERTEX';sh.show_cavity=True;sh.cavity_type='BOTH'
sc.view_settings.view_transform='Standard';sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
cam=bpy.data.objects.new('ReviewCam',bpy.data.cameras.new('Orthographic'));C.objects.link(cam);sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=2.8
cam.location=(0,-6,.7);cam.rotation_euler=(pi/2,0,0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='DESELECT')
for o in [rig]+objects:o.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'ScavengerAutomaton.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(P/'ScavengerAutomaton.glb'),use_selection=True,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=False,export_skins=True,export_yup=True,export_optimize_animation_size=True,export_extras=True)
print('RIGGED',len(ad.bones),len(objects),sum(sum(len(f.vertices)-2 for f in o.data.polygons) for o in objects))
