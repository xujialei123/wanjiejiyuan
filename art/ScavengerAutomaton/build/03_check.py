"""Re-import the GLBs into an empty scene and verify structure, foot contact and clipping."""
import sys,os
from pathlib import Path
import bpy,numpy as np
P=Path(__file__).resolve().parents[1];sys.path.insert(0,str(P.parent/'common'));sys.dont_write_bytecode=True
import glbcheck as G
LEGS=['FL','FR','HL','HR'];PHASE={'FL':0,'HR':.1,'FR':.5,'HL':.6}
S=lambda *n,pred=None:(lambda parts:G.sub(parts,n,pred))
isleg=lambda n,pre=('Lower','Foot'):(lambda p,i:p.dom[i] in [a+'.'+n for a in pre])
def stance(n):
 fs=[f for f in range(25) if (f/24+PHASE[n])%1<.55];out=[]
 for f in fs:
  if out and out[-1][1]==f-1:out[-1][1]=f
  else:out.append([f,f])
 return out
allf=lambda e:{n:[(0,e)] for n in LEGS}
contact={'Idle':allf(60),'Hit':allf(18),'Move':{n:stance(n) for n in LEGS},'Attack':{'HL':[(0,48)],'HR':[(0,48)],'FL':[(0,8),(24,36),(48,48)],'FR':[(0,8),(24,36),(48,48)]},'Death':allf(14)}
track={}
def extra(rig,c,f):
 a=G.bpos(rig,'SOCKET_attack');track.setdefault(c,[]).append(a.copy())
 return {'attack_socket_fwd_cm':-a.y*100,'attack_socket_z_cm':a.z*100}
head=S('Head','Jaw',pred=lambda p,i:p.dom[i] in ('Head','Jaw'))
cfg=dict(glb=P/'ScavengerAutomaton.glb',bones=['Root','Body','Chest','Neck','Head','Jaw','Tail0','Tail3','Gear.L','Gear.R']+[a+'.'+n for n in LEGS for a in ('Upper','Lower','Foot')],
 sockets=['SOCKET_'+k for k in ('ground','head','chest','attack')],clips={'Idle':60,'Move':24,'Attack':48,'Hit':18,'Death':54},
 feet={n:('Legs',isleg(n,('Foot',))) for n in LEGS},contact=contact,always_contact=['Idle','Move','Attack','Hit'],
 pairs=[('head','frontlegs',head,S('Legs',pred=lambda p,i:p.dom[i].endswith(('.FL','.FR')))),
        ('lowerlegs','torso',S('Legs',pred=lambda p,i:p.dom[i].startswith(('Lower','Foot'))),S('Torso','Armor')),
        ('leftlegs','rightlegs',S('Legs',pred=lambda p,i:p.dom[i].endswith('L')),S('Legs',pred=lambda p,i:p.dom[i].endswith('R'))),
        ('frontlegs','hindlegs',S('Legs',pred=lambda p,i:p.dom[i][-2]=='F'),S('Legs',pred=lambda p,i:p.dom[i][-2]=='H')),
        ('tail','legs',S('Tail'),S('Legs'))],
 limits={'headxfrontlegs':100,'lowerlegsxtorso':200,'leftlegsxrightlegs':0,'frontlegsxhindlegs':50,'tailxlegs':0},
 focus={'Attack':[16,24],'Move':[6]},extra=extra,tol=.012)
out=Path(os.environ.get('CHECK_OUT',P/'review/check.json'))
R,rig,acts=G.run(cfg)
if track:
 tr=track['Attack'];sp=[(tr[i]-tr[i-1]).length*30 for i in range(1,len(tr))]
 R['attack']={'contact_frame':24,'contact_time_s':.8,'socket_at_contact_m':[round(v,3) for v in tr[24]],'peak_speed_frame':1+int(np.argmax(sp)),'peak_speed_m_s':round(max(sp),2)}
 # whole-mesh ground penetration
 parts=[G.Part(o) for o in bpy.context.scene.objects if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers)]
 for c in cfg['clips']:
  a,b=G.use(rig,acts[c]);lo=9
  for f in range(a,b+1,2):
   bpy.context.scene.frame_set(f);lo=min(lo,min(float(p.coords()[:,2].min()) for p in parts))
  R['clips'][c]['mesh_min_z_mm']=round(lo*1000,1)
  if lo<-.03:R['errors'].append(f'{c}: mesh below ground {lo:.3f}')
if (P/'ScavengerAutomaton_LOD1.glb').exists():
 L,_,_=G.run(dict(cfg,glb=P/'ScavengerAutomaton_LOD1.glb',measure=False))
 R['lod1']={k:L[k] for k in ('file','bones','sockets','meshes','triangles','clips','errors')};R['lod1']['ratio']=round(L['triangles']/R['triangles'],3)
 if L['errors'] or L['triangles']>R['triangles']*.6:R['errors'].append('LOD1 invalid')
R['passed']=not R['errors'];G.save(R,out)
if not R['passed']:sys.exit(1)
