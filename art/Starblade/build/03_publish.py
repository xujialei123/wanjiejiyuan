import bmesh
mat=bpy.data.materials.new('Starblade | enamel');mat.use_nodes=True
nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.63
attr=nt.nodes.new('ShaderNodeVertexColor');attr.layer_name='Tint';nt.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
objects=[]
for g,(v,f,d,w) in parts.items():
 me=bpy.data.meshes.new(g);me.from_pydata(v,[],f);me.update()
 ob=bpy.data.objects.new('CH_Starblade_'+g+'_LOD0',me);C.objects.link(ob);objects.append(ob)
 me.materials.append(mat)
 color=me.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
 for face,(col,smooth) in zip(me.polygons,d):
  face.use_smooth=smooth
  for k in face.loop_indices:color.data[k].color=(*rgb(col),1)
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
 for i,wt in enumerate(w):
  for bone,val in ({wt:1} if isinstance(wt,str) else wt).items():
   if val>0:(ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone)).add([i],val,'REPLACE')
sc.render.engine='BLENDER_WORKBENCH'
sh=sc.display.shading;sh.light='STUDIO';sh.color_type='VERTEX';sh.show_cavity=True;sh.cavity_type='BOTH';sh.show_object_outline=False
sc.view_settings.view_transform='Standard';sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100;sc.render.resolution_x=sc.render.resolution_y=1024
cam=bpy.data.objects.new('ReviewCam',bpy.data.cameras.new('Orthographic'));C.objects.link(cam);sc.camera=cam
cam.data.type='ORTHO';cam.data.ortho_scale=S*1024
def view(a,t=pos((0,0,512))):
 cam.location=t+Vector((sin(a)*5,-cos(a)*5,0));cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler()
bpy.context.preferences.filepaths.save_version=0
view(0)
if 'rig' in sys.argv:exec((P/'build/04_motion.py').read_text('utf-8-sig'))
else:
 mode='block' if 'block' in sys.argv else 'form'
 bpy.ops.wm.save_as_mainfile(filepath=str(P/('build/'+mode+'.blend')))
 for n,a in [('front',0),('side',-pi/2),('back',pi),('angle',.64)]:
  view(a);sc.render.filepath=str(P/('review/'+mode+'_'+n+'.png'));bpy.ops.render.render(write_still=True)
 view(.18,pos((0,0,90)));cam.data.ortho_scale=180*S;sc.render.resolution_x=sc.render.resolution_y=560
 sc.render.filepath=str(P/('review/'+mode+'_face.png'));bpy.ops.render.render(write_still=True)
