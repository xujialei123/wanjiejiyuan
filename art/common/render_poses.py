"""Render selected action frames from a .blend with Workbench.
blender -b file.blend -P render_poses.py -- OUTDIR SIZE SCALE CENTER_Z Action:frame:yawdeg ..."""
import bpy,sys,math,os
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:];out,size,scale,cz=a[0],int(a[1]),float(a[2]),float(a[3])
os.makedirs(out,exist_ok=True)
sc=bpy.context.scene;rig=next(o for o in sc.objects if o.type=='ARMATURE');cam=sc.camera
sc.render.resolution_x=sc.render.resolution_y=size;cam.data.ortho_scale=scale
sc.display.render_aa='5'
for spec in a[4:]:
 n,f,y=spec.split(':');f=int(f);y=math.radians(float(y))
 if n=='Bind':rig.data.pose_position='REST'
 else:
  rig.data.pose_position='POSE';rig.animation_data.action=bpy.data.actions[n];sc.frame_set(f+1)
 t=Vector((0,0,cz));cam.location=t+Vector((math.sin(y)*6,-math.cos(y)*6,0));cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=os.path.join(out,spec.replace(':','_')+'.png');bpy.ops.render.render(write_still=True)
