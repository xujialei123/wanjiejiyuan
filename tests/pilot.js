// Local QA input only. Works from public snapshots and never modifies a
// fighter or invents a position. The same inputs drive Chrome replays.
export function pilot(p,g,explore=false){
 if(!p.hp)return []
 if(g.open){
  const c=g.crystal
  if(!explore||!c)return ['d']
  const a=[],dx=c.x-p.x
  if(p.z>c.z+10)a.push('w')
  if(!c.hp){
   if(Math.abs(dx)>32)a.push(dx>0?'d':'a')
   return a
  }
  if(dx>151||dx>98&&p.face<0)a.push('d')
  else if(dx<78||p.face<0)a.push('a')
  else a.push('j')
  return a
 }
 const nearby=m=>Math.abs(m.x-p.x)+1.5*Math.abs(m.z-p.z)
 const m=g.mobs.filter(q=>q.hp>0).sort((a,b)=>nearby(a)-nearby(b))[0]
 if(!m)return []
 const inside=q=>Math.abs(p.x-(q.x??p.x))<=(q.rx??2000)+3&&Math.abs(p.z-q.z)<=(q.rz??38)+2
 const rune=g.runes?.find(a=>a.ttl<=8&&inside(a))
 const danger=g.mobs.find(x=>x.hp&&x.warn?.t<=8&&inside(x.warn))
 const floor=g.hazards.find(a=>a.ttl<=12&&inside(a))
 if(!p.h&&!p.safe){
  if(floor)return !p.dodge?['shift']:[' ']
  if(rune||danger){
   const dir=rune?.dir||(danger.x>p.x?1:-1)
   if(!p.guardCD&&(!p.cast||p.cast.hit))return [dir>0?'d':'a','f']
   if(!p.dodge)return ['shift']
  }
 }
 const dx=m.x-p.x,dz=m.z-p.z,d=Math.abs(dx)
 const ranged=['mage','soul','tech'].includes(p.job),keys=[]
 if(dx*p.face<0||d>(ranged?218:83))keys.push(dx>0?'d':'a')
 if(Math.abs(dz)>14)keys.push(dz>0?'s':'w')
 if(dx*p.face>=-17&&Math.abs(dz)<42){
  if(d<339&&p.star>=100)keys.push('v')
  if(d<(ranged?367:139))keys.push('l','k')
  if(d<(ranged?369:133))keys.push('j')
 }
 return keys
}
