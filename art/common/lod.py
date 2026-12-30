"""Build a reduced LOD1 GLB from a sample .blend. The .blend itself is not modified.
blender -b Sample.blend -P lod.py -- OUT.glb RATIO"""
import bpy,sys
out,ratio=sys.argv[sys.argv.index('--')+1:][:2];ratio=float(ratio)
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.parent==rig]
rig.data.pose_position='REST'
def count(o):o.data.calc_loop_triangles();return len(o.data.loop_triangles)
before=sum(count(o) for o in meshes)
for o in meshes:
 bpy.context.view_layer.objects.active=o
 if o.data.shape_keys:o.shape_key_clear()
 m=o.modifiers.new('Decimate','DECIMATE');m.ratio=ratio;m.use_collapse_triangulate=True
 with bpy.context.temp_override(object=o,active_object=o):
  bpy.ops.object.modifier_move_to_index(modifier=m.name,index=0);bpy.ops.object.modifier_apply(modifier=m.name)
 o.name=o.name.replace('_LOD0','_LOD1')
rig.data.pose_position='POSE'
bpy.ops.object.select_all(action='DESELECT')
for o in [rig]+meshes:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out,use_selection=True,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=False,export_skins=True,export_all_influences=False,export_yup=True,export_optimize_animation_size=True,export_extras=True)
print('LOD1',before,sum(count(o) for o in meshes))
