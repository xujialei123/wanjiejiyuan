"""Re-import Starblade.glb and Starblade_LOD1.glb into an empty scene and verify them.
blender -b --factory-startup --python-exit-code 1 -P build/06_check.py"""
import sys,math,os
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parents[1];sys.path.insert(0,str(P.parent/'common'));sys.dont_write_bytecode=True
import glbcheck as G
S=lambda *n,pred=None:(lambda parts:G.sub(parts,n,pred))
low=lambda p,i:p.rest[i][2]<.95          # below the hip attachment zone
legs=S('Breeches','Boots','Shoes','Knee',pred=low)
arms=S('Sleeves','Gauntlet','Gloves','Cuffs',pred=lambda p,i:p.rest[i][2]<1.38)
body=S('Tunic','Breeches','Boots','Face','Hair')
blade=S('Sword',pred=lambda p,i:p.rest[i][1]<p.rest[:,1].max()-.45)
def extra(rig,c,f):
 d=G.bpos(rig,'Head')-G.bpos(rig,'Pelvis')
 lean=math.degrees(math.atan2(-d.y,d.z))
 rel=G.bdelta(rig,'Elbow.R').inverted()@G.bdelta(rig,'Hand.R')
 b=rig.data.bones;ax=(b['Hand.R'].head_local-b['Elbow.R'].head_local).normalized()
 bend=math.degrees(ax.angle(rel@ax,0));tw=math.degrees(2*math.atan2(Vector((rel.x,rel.y,rel.z)).dot(ax),rel.w));tw=abs((tw+180)%360-180)
 return {'torso_lean_deg':lean,'wrist_bend_deg':bend,'wrist_twist_deg':tw}
both=lambda n:{'L':[(0,n)],'R':[(0,n)]}
cfg=dict(glb=P/'Starblade.glb',bones=['Root','Pelvis','Spine','Chest','Head','Arm.R','Elbow.R','Hand.R','Grip.R','Thigh.L','Shin.L','Foot.L','Thigh.R','Shin.R','Foot.R'],
 sockets=['SOCKET_'+k for k in ('ground','head','chest','weapon','blade_base','blade_tip')],
 clips={'Idle':72,'Run':16,'Slash':44},morphs=['Blink','Determined','Shout','Smile'],
 feet={'L':('Shoes',lambda p,i:p.rest[i][0]>0),'R':('Shoes',lambda p,i:p.rest[i][0]<0)},
 contact={'Idle':both(72),'Run':{'R':[(0,5),(16,16)],'L':[(8,13)]},'Slash':{'R':[(0,44)],'L':[(0,11),(17,28),(40,44)]}},
 always_contact=['Idle','Slash'],
 pairs=[('coat','legs',S('Longcoat'),legs),('lining','legs',S('Lining'),legs),('tabard','legs',S('Tabard'),legs),
        ('scarf','arms',S('Scarf',pred=lambda p,i:p.dom[i].startswith('Tail')),arms),('scarf','coat',S('Scarf',pred=lambda p,i:p.dom[i].startswith('Tail')),S('Longcoat')),
        ('blade','body',blade,body),('blade','coat',blade,S('Longcoat','Tabard')),('arms','coat',S('Gloves','Gauntlet'),S('Longcoat'))],
 limits={'coatxlegs':150,'liningxlegs':150,'tabardxlegs':150,'scarfxarms':150,'scarfxcoat':150,'bladexbody':0,'bladexcoat':50,'armsxcoat':150},
 focus={'Run':[3,9],'Slash':[17,20]},extra=extra,step=int(os.environ.get('CHECK_STEP','1')))
out=Path(os.environ.get('CHECK_OUT',P/'review/check.json'))
R,rig,acts=G.run(cfg)
if (P/'Starblade_LOD1.glb').exists() and 'CHECK_OUT' not in os.environ:
 L,_,_=G.run(dict(cfg,glb=P/'Starblade_LOD1.glb',measure=False,morphs=[]))
 R['lod1']={k:L[k] for k in ('file','bones','sockets','meshes','triangles','clips','errors')}
 R['lod1']['ratio']=round(L['triangles']/R['triangles'],3)
 if L['errors'] or L['triangles']>R['triangles']*.6:R['errors'].append('LOD1 invalid');R['passed']=False
G.save(R,out)
if not R['passed']:sys.exit(1)
