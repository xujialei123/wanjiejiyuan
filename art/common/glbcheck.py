"""Shared re-import checker for the standalone samples.
Imports a GLB into an empty Blender scene and measures structure, foot contact and interpenetration."""
import bpy,json,os
import numpy as np
from mathutils.bvhtree import BVHTree

def load(path):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 sc=bpy.context.scene;sc.render.fps=30
 bpy.ops.import_scene.gltf(filepath=str(path))
 rig=next(o for o in sc.objects if o.type=='ARMATURE')
 meshes={}
 for o in sc.objects:
  if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers):
   meshes[o.name.split('_')[2]]=o
 acts={}
 for a in bpy.data.actions:
  acts[a.name.split('|')[-1]]=a
 if rig.animation_data:
  for t in rig.animation_data.nla_tracks:t.mute=True
 return rig,meshes,acts

def tris(o):
 o.data.calc_loop_triangles();return len(o.data.loop_triangles)

class Part:
 def __init__(s,o):
  s.o=o;me=o.data;me.calc_loop_triangles()
  s.T=np.array([t.vertices[:] for t in me.loop_triangles],dtype=np.int32)
  names={g.index:g.name for g in o.vertex_groups}
  s.dom=[names[max(v.groups,key=lambda g:g.weight).group] if v.groups else '' for v in me.vertices]
  s.rest=np.array([v.co[:] for v in me.vertices])
 def coords(s):
  dg=bpy.context.evaluated_depsgraph_get();e=s.o.evaluated_get(dg);me=e.to_mesh()
  c=np.empty(len(me.vertices)*3,dtype=np.float32);me.vertices.foreach_get('co',c);e.to_mesh_clear()
  c=c.reshape(-1,3);m=np.array(s.o.matrix_world);return c@m[:3,:3].T+m[:3,3]

class Sub:
 """Subset of triangles from one or more parts."""
 def __init__(s,items):s.items=items  # list of (Part, tri mask)
 def tree(s,cache):
  V=[];T=[];n=0
  for p,mask in s.items:
   c=cache[p];t=p.T[mask] if mask is not None else p.T
   V.append(c);T.append(t+n);n+=len(c)
  V=np.vstack(V);T=np.vstack(T)
  return BVHTree.FromPolygons(V.tolist(),T.tolist(),all_triangles=True)
def sub(parts,names,pred=None):
 it=[]
 for n in names:
  p=parts[n];mask=None
  if pred:
   vm=np.array([pred(p,i) for i in range(len(p.rest))]);mask=vm[p.T].all(axis=1)
  it.append((p,mask))
 return Sub(it)

def use(rig,act):
 rig.animation_data.action=act
 if hasattr(rig.animation_data,'action_slot') and act.slots:rig.animation_data.action_slot=act.slots[0]
 a,b=act.frame_range;return int(round(a)),int(round(b))

def bpos(rig,n):return rig.matrix_world@rig.pose.bones[n].head
def bdelta(rig,n):
 pb=rig.pose.bones[n];return pb.matrix.to_quaternion()@pb.bone.matrix_local.to_quaternion().inverted()

def run(cfg):
 """cfg keys: glb, out, bones, sockets, clips{name:frames}, morphs, feet{label:(part,pred)},
 contact{clip:{label:[(f0,f1),...]}} frames where that foot must be planted, pairs[(a,b,SubA,SubB)],
 extra(rig,clip,f)->dict, limits."""
 rig,meshes,acts=load(cfg['glb'])
 R={'file':os.path.basename(str(cfg['glb'])),'errors':[]}
 err=R['errors'].append
 bones=[b.name for b in rig.data.bones]
 R['bones']=len(bones);R['sockets']=sorted(b for b in bones if b.startswith('SOCKET_'))
 for b in cfg['bones']+cfg['sockets']:
  if b not in bones:err('missing bone '+b)
 if 'Root' in bones and rig.data.bones['Root'].parent:err('Root has a parent')
 R['meshes']=len(meshes);R['triangles']=sum(tris(o) for o in meshes.values())
 morphs=sorted({k.name for o in meshes.values() if o.data.shape_keys for k in o.data.shape_keys.key_blocks[1:]})
 R['morphs']=morphs
 for m in cfg.get('morphs',[]):
  if m not in morphs:err('missing morph '+m)
 R['clips']={}
 for c,n in cfg['clips'].items():
  if c not in acts:err('missing clip '+c);continue
  a,b=use(rig,acts[c]);R['clips'][c]={'frames':b-a,'seconds':round((b-a)/30,3)}
  if b-a!=n:err(f'clip {c} length {b-a} != {n}')
 parts={n:Part(o) for n,o in meshes.items()}
 rig.data.pose_position='REST';bpy.context.view_layer.update()
 rest={p:p.coords() for p in parts.values()}
 allz=np.concatenate([c[:,2] for c in rest.values()]);R['height_m']=round(float(allz.max()),3);R['rest_min_z_m']=round(float(allz.min()),4)
 if 'SOCKET_ground' in bones:
  g=rig.matrix_world@rig.data.bones['SOCKET_ground'].head_local
  if g.length>1e-3:err('SOCKET_ground not at origin')
 if cfg.get('measure',True) and not R['errors']:
  feet={k:(parts[p],np.array([pred(parts[p],i) for i in range(len(parts[p].rest))])) for k,(p,pred) in cfg['feet'].items()}
  pairs=[(a,b,fa(parts),fb(parts)) for a,b,fa,fb in cfg['pairs']]
  base={f'{a}x{b}':len(A.tree(rest).overlap(B.tree(rest))) for a,b,A,B in pairs}
  R['rest_overlaps']=base
  tol=cfg.get('tol',.01)
  need={p for p,_ in feet.values()}|{p for *_,A,B in pairs for S in (A,B) for p,_ in S.items}
  step=cfg.get('step',1)
  for c in cfg['clips']:
   a,b=use(rig,acts[c]);rig.data.pose_position='POSE'
   C=R['clips'][c];minz=9;gap=0;planted=0;worst={k:[0,-1] for k in base};frames_hit={k:0 for k in base};extra={};allmin=9;anyc=0
   for f in range(b-a+1):
    bpy.context.scene.frame_set(a+f)
    full=f%step==0 or f in cfg.get('focus',{}).get(c,[])
    cache={p:p.coords() for p in (need if full else {p for p,_ in feet.values()})}
    zs={k:float(cache[p][m][:,2].min()) for k,(p,m) in feet.items()}
    minz=min(minz,*zs.values())
    if min(zs.values())<tol:anyc+=1
    for k,rngs in cfg['contact'].get(c,{}).items():
     if any(x<=f<=y for x,y in rngs):
      planted+=1;gap=max(gap,abs(zs[k]))
    if 'extra' in cfg:
     for k,v in cfg['extra'](rig,c,f).items():extra.setdefault(k,[]).append(v)
    if full:
     trees={}
     for na,nb,A,B in pairs:
      for S in (A,B):
       if S not in trees:trees[S]=S.tree(cache)
      k=f'{na}x{nb}';o=max(0,len(trees[A].overlap(trees[B]))-base[k])
      if o>worst[k][0]:worst[k]=[o,f]
      if o>cfg.get('hit',10):frames_hit[k]+=1
      if f in cfg.get('focus',{}).get(c,[]):C.setdefault('focus',{}).setdefault(str(f),{})[k]=o
     if f in cfg.get('focus',{}).get(c,[]):C['focus'][str(f)]['feet_z_mm']={k:round(v*1000,1) for k,v in zs.items()}
   C['foot_min_z_mm']=round(minz*1000,1);C['planted_samples']=planted;C['planted_max_gap_mm']=round(gap*1000,1);C['frames_with_contact']=anyc
   C['clip_max']={k:{'tri_pairs':v[0],'frame':v[1],'frames_over_%d'%cfg.get('hit',10):frames_hit[k]} for k,v in worst.items()}
   for k,v in extra.items():C[k]={'min':round(min(v),1),'max':round(max(v),1),'mean':round(sum(v)/len(v),1)}
   if minz<-tol:err(f'{c}: foot below ground {minz:.3f}')
   if gap>tol:err(f'{c}: planted foot gap {gap:.3f}')
   if c in cfg.get('always_contact',[]) and anyc<b-a+1:err(f'{c}: no foot on ground in some frames')
   for k,lim in cfg.get('limits',{}).items():
    if worst[k][0]>lim:err(f'{c}: {k} overlap {worst[k][0]} > {lim}')
 R['passed']=not R['errors']
 return R,rig,acts

def save(R,path):
 open(path,'w').write(json.dumps(R,indent=1,ensure_ascii=False)+'\n')
 print(json.dumps(R,ensure_ascii=False))
