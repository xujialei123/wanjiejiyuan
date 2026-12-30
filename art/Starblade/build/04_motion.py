# Anatomical FK in world space, evaluated on a single deform rig. In-place loops at 30 fps.
ad=bpy.data.armatures.new('Starblade_Rig');rig=bpy.data.objects.new('CH_Starblade',ad);C.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(n,p,a,b):
 e=ad.edit_bones.new(n);e.head=pos(a);e.tail=pos(b)
 if p:e.parent=ad.edit_bones[p]
bone('Root',None,(0,0,993),(0,0,947))
bone('Pelvis','Root',(0,0,436),(0,0,347))
bone('Spine','Pelvis',(0,0,347),(0,0,258))
bone('Chest','Spine',(0,0,258),(0,0,142))
bone('Head','Chest',(0,0,142),(0,0,49))
for s in [-1,1]:
 q=side(s)
 bone('Arm'+q,'Chest',(s*89,0,197),(s*129,2,311))
 bone('Elbow'+q,'Arm'+q,(s*129,2,311),(s*177,23,450))
 bone('Hand'+q,'Elbow'+q,(s*177,23,450),(s*177,27,481))
 bone('Grip'+q,'Hand'+q,(s*177,27,478),(s*177,70,478))
 bone('Thigh'+q,'Pelvis',(s*42,0,428),(s*56,8,685))
 bone('Shin'+q,'Thigh'+q,(s*56,8,685),(s*66,0,918))
 bone('Foot'+q,'Shin'+q,(s*66,0,918),(s*73,84,973))
 bone('Coat'+q,'Pelvis',(s*52,0,363),(s*125,-20,734))
bone('Apron','Pelvis',(0,63,360),(0,79,550))
for j in range(2):bone('Tail'+str(j),'Chest',(-55,-30,183),(-237,-114,512-j*90))
for key,parent,v in [('head','Head',(0,0,9)),('chest','Chest',(0,65,217)),('blade_tip','Grip.R',sword(654,0,0)),('blade_base','Grip.R',sword(75,0,0)),('weapon','Grip.R',sword(0,0,0)),('ground','Root',(0,0,993))]:
 bone('SOCKET_'+key,parent,v,(v[0],v[1],v[2]-10))
bpy.ops.object.mode_set(mode='OBJECT')
for ob in objects:
 ob.parent=rig;mo=ob.modifiers.new('Skin','ARMATURE');mo.object=rig
 assert all(g.name in ad.bones for g in ob.vertex_groups)
 assert all(abs(sum(g.weight for g in v.groups)-1)<1e-4 for v in ob.data.vertices)
sc.render.fps=30
sc.frame_start=1;sc.frame_end=30
rig.animation_data_create()
def rot(x=0,y=0,z=0):
 return Quaternion((0,0,1),radians(z))@Quaternion((0,1,0),radians(y))@Quaternion((1,0,0),radians(x))
def pose(name,f,end):
 u=f/end;t=u*tau
 a={};dy=0;dx=0;shift=0
 def set(n,x=0,y=0,z=0):a[n]=rot(x,y,z)
 if name=='Idle':
  breath=sin(t)
  set('Spine',1.2*breath,0,4);set('Chest',-1.2+.9*breath,0,7);set('Head',1.4*breath,0,-6)
  set('Arm.R',4,6,0);set('Elbow.R',-18,4);set('Hand.R',9,0,-23)
  set('Arm.L',2,-8);set('Elbow.L',-14,-6)
  for j in range(2):set('Tail'+str(j),5+sin(t+j)*3,-2*sin(t+j),0)
  for s in [-1,1]:set('Coat'+side(s),1.5+sin(t+s),-s*2)
  set('Apron',-5+sin(t))
 elif name=='Run':
  # Contact, load, toe-off, flight and passing pose. Hip height is solved below.
  keys=[[-33,14,-10],[-25,27,0],[-15,31,0],[-5,27,1],[7,22,7],[21,16,18],[30,19,34],[30,39,51],[21,64,65],[3,86,69],[-19,95,62],[-40,91,48],[-52,77,29],[-56,57,9],[-51,32,-7],[-41,16,-13]]
  set('Pelvis',-4,2*sin(t),-8*cos(t))
  set('Spine',-10,1.7*sin(t),14*cos(t));set('Chest',-4,0,9*cos(t));set('Head',13,0,-11*cos(t))
  for s in [-1,1]:
   q=side(s);i=(f+(8 if s==1 else 0))%16;ang,knee,foot=keys[i]
   set('Thigh'+q,ang+4,-s*3,s*3)
   set('Shin'+q,knee)
   set('Foot'+q,foot-ang-knee)
   swing=cos(t+(pi if s>0 else 0)-.42)
   set('Arm'+q,23+47*swing,-s*8,4*s)
   set('Elbow'+q,-54-12*(1-swing),-s*4,0)
   if s<0:set('Hand.R',34+18*swing,4,-34)
   set('Coat'+q,36+13*sin(2*t-.3)+s*7*cos(t),-s*13,0)
  set('Apron',-31-9*cos(2*t-.6),-8*sin(t))
  for j in [0,1]:set('Tail'+str(j),58+7*sin(2*t-j),-8+4*cos(t+j),21)
  dx=6*sin(t);dy=-12+22*sin(2*t+.55)
 elif name=='Slash':
  # Keyed combat beats. Shoulder, elbow, wrist, torso and hip peak on different frames.
  frames=[0,5,10,13,16,18,21,25,31,38,44]
  def k(*values):
   i=next((i for i in range(len(frames)-1) if f<=frames[i+1]),len(frames)-2)
   x=(f-frames[i])/(frames[i+1]-frames[i])
   p=lambda j:values[min(len(values)-1,max(0,j))]
   return p(i)+.5*x*((p(i+1)-p(i-1))+x*(2*p(i-1)-5*p(i)+4*p(i+1)-p(i+2)+x*(3*(p(i)-p(i+1))+p(i+2)-p(i-1))))
  A=k(0,-12,-45,-52,-9,40,68,58,23,1,0)
  l=k(0,8,21,27,19,25,32,26,17,6,0)
  shift=k(0,-14,-36,-42,6,65,83,76,50,13,0)
  dx=k(0,-5,-26,-22,6,21,29,24,19,4,0)
  dy=l
  set('Pelvis',-l*.21,-dx*.15,A*.3);set('Spine',-l*.24,-dx*.09,A*.38+4);set('Chest',-1.2-l*.19,0,A*.32+3)
  set('Head',l*.49,dx*.12,-6-A*.76)
  set('Arm.R',k(4,1,-22,-42,-65,-82,-60,-45,-34,-7,4),k(6,22,55,62,23,-10,-25,-17,-4,5,6),-A*.16)
  set('Elbow.R',k(-18,-36,-78,-76,-37,-10,-9,-19,-32,-24,-18),4)
  set('Hand.R',k(9,10,23,36,31,5,16,23,18,12,9),0,k(-23,-40,-49,-44,-28,1,23,28,0,-14,-23))
  set('Arm.L',k(2,-23,-48,-51,-5,47,59,45,20,9,2),-8-l*.3)
  set('Elbow.L',-14-l*.98,-6)
  for s in [-1,1]:
   q=side(s);e=sin(pi*u)**2
   step=cl((f-4)/11)*cl((40-f)/13)
   set('Thigh'+q,-l*.73+s*step*21,-s*step*6,-A*.24)
   set('Shin'+q,l*1.41)
   set('Foot'+q,-l*.47-s*step*21)
   set('Coat'+q,1.5+e*20,-s*(2+e*13),-A*.49)
  set('Apron',-5-34*sin(pi*u)**2,3*sin(t),-A*.27)
  for j in [0,1]:set('Tail'+str(j),5+40*sin(pi*u)**2+3*sin(t+j),-2*sin(t+j),-A*.68)
 # Align blade to authored world-space arc by rotating the wrist, so grip and fingers remain a single chain.
 if name=='Idle':target=rot(31+1.6*breath,0,-50)
 if name=='Run':target=rot(26+11*cos(t-.42),-6,-27+8*sin(t))
 if name=='Slash':target=rot(k(31,0,-44,-63,-37,-7,19,36,15,21,31),k(0,-10,-25,-45,-65,-72,-62,-48,-20,-10,0),k(-50,-71,-108,-112,-60,4,62,81,43,-33,-50))
 parent=Quaternion()
 for n in ['Pelvis','Spine','Chest','Arm.R','Elbow.R']:parent=parent@a.get(n,Quaternion())
 a['Hand.R']=parent.inverted()@target
 if name=='Slash':
  # Analytic two-link solve in rig space. Keep rear boot planted; lead boot steps out and returns.
  pelvis=a['Pelvis'];origin=ad.bones['Pelvis'].head_local
  for s in [-1,1]:
   q=side(s);T=ad.bones['Thigh'+q];B=ad.bones['Shin'+q]
   hip=origin+pelvis@(T.head_local-origin)+Vector((dx*S,-shift*S,-dy*S))
   reach=step if s>0 else 0
   ankle=B.tail_local+Vector((s*32*reach,-139*reach,24*sin(pi*reach)))*S
   line=ankle-hip;D=min(line.length,T.length+B.length-.00002)
   axis=line.normalized();pole=Vector((s*.26,-1,0));pole=(pole-axis*pole.dot(axis)).normalized()
   along=(D*D+T.length**2-B.length**2)/(2*D)
   knee=hip+axis*along+pole*sqrt(max(0,T.length**2-along**2))
   upper=(T.tail_local-T.head_local).rotation_difference(knee-hip)
   lower=(B.tail_local-B.head_local).rotation_difference(ankle-knee)
   a['Thigh'+q]=pelvis.inverted()@upper
   a['Shin'+q]=upper.inverted()@lower
   a['Foot'+q]=lower.inverted()@rot(0,0,7*reach)
 for pb in rig.pose.bones:
  basis=pb.bone.matrix_local.to_quaternion()
  pb.rotation_quaternion=basis.inverted()@a.get(pb.name,Quaternion())@basis
  pb.location=(0,0,0)
 root=rig.pose.bones['Pelvis']
 root.location=root.bone.matrix_local.to_quaternion().inverted()@Vector((dx*S,-shift*S,-dy*S))
 bpy.context.view_layer.update()
 if name in ('Run','Slash'):
  z=min((rig.pose.bones['Foot'+side(s)].matrix@ad.bones['Foot'+side(s)].matrix_local.inverted()@pos((s*75,y,993))).z for s in [-1,1] for y in [-37,98])
  fly=max(0,-cos(t*2-.8))**4*.048 if name=='Run' else 0
  root.location+=root.bone.matrix_local.to_quaternion().inverted()@Vector((0,0,fly-z))
 for pb in rig.pose.bones:
  if pb.name in a:pb.keyframe_insert('rotation_quaternion',frame=f+1,group=pb.name)
 root.keyframe_insert('location',frame=f+1)
actions=[]
for name,end in [('Idle',72),('Run',16),('Slash',44)]:
 action=bpy.data.actions.new(name);action.use_fake_user=True;actions.append(action)
 rig.animation_data.action=action
 for f in range(end+1):pose(name,f,end)
 for fc in action.fcurves:
  for key in fc.keyframe_points:key.interpolation='LINEAR'
rig.animation_data.action=actions[0];sc.frame_set(1);sc.frame_end=73
for pb in rig.pose.bones:
 if pb.name not in ['Pelvis']:pb.location=(0,0,0)
bpy.ops.object.select_all(action='DESELECT')
for ob in [rig]+objects:ob.select_set(True)
ad.display_type='OCTAHEDRAL';rig.show_in_front=False
sc.timeline_markers.new('Slash contact in action',frame=19)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.shading.color_type='VERTEX';area.spaces.active.region_3d.view_location=(0,0,.94);area.spaces.active.region_3d.view_distance=3.2
   area.spaces.active.region_3d.view_rotation=Quaternion((1,0,0),pi/2)
   area.spaces.active.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Starblade.blend'))
bpy.ops.export_scene.gltf(filepath=str(P/'Starblade.glb'),use_selection=True,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=False,export_skins=True,export_all_influences=False,export_yup=True,export_optimize_animation_size=False)
print('RIGGED',len(ad.bones),len(objects),sum(sum(len(f.vertices)-2 for f in ob.data.polygons) for ob in objects))
