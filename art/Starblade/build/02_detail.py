# Bespoke orbital surface, jaw, layered iris, swept hair and fittings
layer('Face','Head')
fr=[(25,8,15,-3),(36,32,39,0),(55,43,54,0),(70,42,56,1),(79,41,56,2),(84,40,55,2),(90,39,54,2),(95,38,54,2),(99,37,54,3),(104,36,54.3,4),(107,34,54,5),(111,32,53,6),(116,30,53,7),(120,27,52,8),(124,24,51,9),(129,19,49,10),(134,13,47,12),(139,7,44,19),(140,4,42,28)]
def surface(x,z):
 i=next((i for i in range(1,len(fr)) if fr[i][0]>=z),len(fr)-1)
 a,b=fr[i-1],fr[i];t=cl((z-a[0])/(b[0]-a[0]))
 w,f,c=[a[k]*(1-t)+b[k]*t for k in (1,2,3)]
 u=min(1,abs(x)/w)
 return c+(f-c)*max(0,1-u*u)**.31+max(0,1-u**2)*(10*exp(-((z-104)/6)**2-(x/4.1)**2)+3.8*exp(-((z-96)/11)**2-(x/4.)**2)-1.2*exp(-((z-89)/5)**2-((abs(x)-17)/11)**2))
rows=[]
for z,w,f,c in fr:
 rows.append([(w*sin(i*tau/56),surface(w*sin(i*tau/56),z) if cos(i*tau/56)>=0 else c+(f-c)*cos(i*tau/56),z) for i in range(56)])
grid(rows,skin,True,True,None,True)
def trace(points,r,col,s=1,pad=.9):
 cord([(s*x,surface(x,z)+pad,z) for x,z in points],r,col,6)
def panel(p,col,s=1,pad=1):
 poly([(s*x,surface(x,z)+pad,z) for x,z in p],col)
for s in [-1,1]:
 egg(s*39,1,97,8,7,14,skin)
 egg(s*40,6,97,5,3,9,'e48e74')
 cord([(s*36,6,102),(s*40,10,96),(s*44,8,91)],[1,1.9,1],skin)
 cord([(s*40,5,107),(s*41,5,113),(s*41,6,119)],.94,gold)
 diamond(s*41,6,119,3.5,6,ruby)
 # Sharp upper eyelid and tapered lashes seated on the curved face.
 for i in range(13):
  def eye(t,h):
   x=7+22*t;z=91-4.8*t+(-2.1 if not h else 5)*sin(pi*t)**.73
   return (s*x,surface(x,z)+1.1,z)
  a=i/13;b=(i+1)/13
  poly([eye(a,0),eye(b,0),eye(b,1),eye(a,1)],'fff8f3')
 x=16.4;z=89.83;y=surface(x,z)+1.48
 for radius,depth,col in [(4.21,.03,'1a253f'),(3.59,.45,'0b76bc'),(2.92,.7,'29cdfe'),(1.89,1,'092349')]:
  egg(s*x,y+depth,z,radius,.58,radius*.94,col,14)
 egg(s*x-1.15,y+1.7,z-1.1,1.07,.42,.94,white,9)
 egg(s*x+.88,y+1.6,z+2,.56,.34,.43,white,8)
 trace([(5,92),(9,89.4),(15,87.2),(22,85.8),(28,85.3),(32,83.6)],[.17,.85,1.23,1.38,1,.09],black,s,3.1)
 trace([(12,94),(19,94.1),(25,91.7),(29,87)],[.11,.52,.57,.2],'713e42',s,1.6)
 trace([(5,86),(10,84.5),(19,80),(27,78),(32,79)],[.51,2,2.48,1.35,.12],'5e4862',s,1.85)
 trace([(6,85),(15,81),(24,78.3),(29,78.4)],[.2,.77,.69,.12],vio,s,3)
 trace([(2,108),(4,107.7),(5.3,106.9)],[.12,.43,.08],'ab6252',s)
trace([(-12,116.7),(-8,116.6),(-3,116.5),(1,116.8),(6,116.5),(10,116),(12,115.7)],[.18,.64,.61,.42,.6,.49,.12],'71323a')
trace([(-5,120),(0,120.45),(4,120)],[.05,.74,.1],'ec9e83')
trace([(-3,119.4),(0,119.4),(2,119.3)],[.08,.44,.06],'ffe7ce')
layer('Hair','Head')
loft([(15,0,-8,9,10),(23,0,-8,34,36),(42,0,-9,50,53),(59,0,-10,52,55),(82,0,-17,49,42),(103,0,-24,41,33),(134,0,-27,21,18)],vio,32)
def lock(points,width,normal,color=hair):
 path=list(map(Vector,points));lines=[];rim=[];stripe=[]
 for i in range(10):
  t=i/9;u=1-t
  v=u**3*path[0]+3*t*u*u*path[1]+3*u*t*t*path[2]+t**3*path[3]
  axis=unit((path[1]-path[0])*u*u+2*(path[2]-path[1])*t*u+(path[3]-path[2])*t*t)
  a=unit(axis.cross(Vector(normal)));b=a.cross(axis).normalized()
  r=width*(.02+(.57*u+sin(pi*t)**.78)*(.7+.19*u))
  row=[v+a*(r*x)+b*(r*h) for x,h in [(-1,0),(-.62,.31),(-.23,.46),(.14,.51),(.69,.29),(1,0),(0,-.38)]]
  lines.append(row);rim.append(row[0]);stripe.append(row[2]+b*.16)
 grid(lines,[vio,'beb2ce',color,'f5effc','d3cbe1','9787a8','7c7196'],True,True,None,True)
 cord(rim,[.17,.38,.54,.52,.49,.46,.38,.29,.19,.04],'776584',4)
 cord(stripe[2:7],[.09,.39,.67,.42,.05],white,4)
for s in [-1,1]:
 for i in range(6):
  z=23+12*i
  lock([(s*9,10,z),(s*46,20,z-10),(s*44,-24,z+34),(s*(60+9*sin(i)), -50,z+9)],11-i*.44,(s*.85,.49,.3))
 for i in range(5):
  x=(i+.31)*9
  lock([(s*6,17,28),(s*x,-13,2+i*1.7),(s*(x+16),-65,21+i*4),(s*(x+4),-65,66+i*6)],12,(s*.25,-.74,-.84))
  lock([(s*13,-17,29),(s*(x+7),-63,16+i*3),(s*(x+14),-75,60+i*6),(s*(x+10),-48,80+i*6)],9,(s*.53,-1,0))
  lock([(s*x*.44,-26,22),(s*x,-68,44),(s*(x+8),-62,91),(s*(x-3),-40,143-i*7)],12, (s*.38,-1,.08))
 for i in range(3):
  lock([(s*12,20,30+i*8),(s*46,39,44),(s*(48+i*4),11,71),(s*(35+i*7),16-i*10,113-i*8)],8,(s*.65,.74,0))
 for i in range(3):
  lock([(s*12,29,30+i*10),(s*29,59,43+i*8),(s*42,38,62+i*9),(s*(58+i*3),0,51+i*15)],8,(s*.5,1,.1))
lock([(8,27,32),(-19,51,5),(-40,24,34),(-51,-2,23)],11,(0,1,-.4))
lock([(11,22,33),(-6,30,10),(-24,22,31),(-28,3,10)],7,(0,1,-.5))
lock([(6,35,37),(-24,50,17),(-44,27,58),(-60,18,47)],10,(0,1,0))
lock([(10,40,41),(-15,62,19),(-27,52,73),(-49,22,75)],10,(0,1,0))
lock([(11,43,42),(-11,70,25),(-35,52,63),(-37,34,95)],9,(0,1,0))
lock([(9,51,45),(-10,67,27),(-24,69,65),(-11,62,88)],10,(0,1,0))
lock([(12,49,41),(-2,58,43),(-13,74,63),(4,65,94)],6.5,(0,1,0))
lock([(9,46,42),(24,63,17),(43,48,62),(39,28,90)],9,(0,1,0))
lock([(13,49,44),(23,63,39),(33,57,73),(25,55,81)],5,(0,1,0))
lock([(12,14,28),(-12,22,-5),(-34,-22,33),(-48,-26,13)],7,(0,1,-1))
lock([(8,38,44),(12,64,11),(-45,40,29),(-42,21,17)],5,(0,1,-1))
lock([(10,51,41),(26,61,24),(49,36,42),(56,10,30)],6,(0,1,-.4))
# Embroidered tailored jacket follows the chest over its full circumference
layer('Coat','Chest')
for s in [-1,1]:
 rows=[];wts=[]
 for i,(z,x,y,w,d) in enumerate(trunk[1:9],1):
  a=[0,.54,.55,.49,.43,.41,.44,.42,.46][i]
  rows.append([(s*(w+2.1)*sin(t),y+(d+2.3)*cos(t),z) for t in [a+(pi-a)*j/16 for j in range(17)]])
  wts.append(tw[i])
 grid(rows,iv,False,True,wts)
 for j,col,r in [(0,gold,3.3),(1,bronze,.95),(13,gold,1.25)]:
  cord([row[j] for row in rows],r,col,7,wts)
 cord([(s*29,60,213),(s*21,66,241),(s*7,68,266),(s*15,62,278),(s*19,63,324)],1.8,gold,6,['Chest']*3+['Spine']*2)
 cord([(s*27,10,140),(s*53,1,149),(s*43,15,174)],[3,4,2],gold)
 poly([(s*22,5,135),(s*52,0,148),(s*42,30,184),(s*23,26,166)],iv)
 cord([(s*61,21,164),(s*49,57,188),(s*17,70,205),(0,70,211)],3,darkred)
 cord([(s*58,23,160),(s*47,47,177),(s*25,60,191),(0,65,199)],4.6,red)
 cord([(s*62,-27,177),(s*44,-56,206),(0,-64,221)],7,darkred)
 cord([(s*57,-36,192),(s*44,-58,221),(0,-63,248),(0,-49,271)],2.4,gold)
egg(0,54,195,39,16,18,darkred);egg(0,61,208,16,14,20,gold);diamond(0,73,208,14,20)
diamond(0,68,249,5,12)
egg(0,-59,241,10,9,14,bronze);diamond(0,-67,241,8,15)
layer('Belt','Pelvis')
for z in [337,355,369]:
 cord(oval(z,0,10,67,56,37)+[(0,66,z)],1.94,gold)
diamond(0,73,353,16,18,steel)
for s in [-1,1]:diamond(s*34,62,352,5,7,bronze)
for s in [-1,1]:
 cord([(s*62,26,331),(s*52,47,351),(s*34,57,371),(s*4,69,388)],[7,8,8,8],black,8)
 cord([(s*62,30,333),(s*51,51,353),(s*33,62,373),(s*4,75,390)],1.7,gold)
# star chart on asymmetric tabard
layer('Tabard','Apron')
tab=[];wt=[]
for i in range(9):
 t=i/8
 tab.append([(-15-14*t+(54+41*t)*k/8,72+18*t+5*sin(k*pi/8),368+(238-66*k/8)*t) for k in range(9)])
 wt.append(blend('Pelvis','Apron',cl(t*3)))
grid(tab,blue,False,True,wt)
for j in [0,8]:cord([r[j] for r in tab],2.6,gold,6,wt)
cord(tab[-1],3,gold)
stars=[(-12,91,565),(6,94,539),(32,94,516),(5,93,491),(33,90,458)]
cord(stars,.85,light,5)
for x,y,z in stars:diamond(x,y,z,2,4,light)
for s in [-1,1]:
 q=side(s)
 layer('Lamellae','Arm'+q)
 egg(s*89,0,194,37,38,31,steel)
 cord([(s*66,21,204),(s*81,32,176),(s*81,5,157),(s*79,-31,179),(s*70,-31,208)],3.7,gold)
 for i in range(3):
  rows=[];x=89+10*i;z=158+32*i
  for k in range(5):
   t=k/4;row=[]
   for j in range(21):
    a=2*pi*j/20;front=cos(a);out=sin(a)
    row.append((s*(x+8*t+(10+30*t-1*i)*out),front*(18+31*t-i*2),z+(39-8*out+8*abs(front))*t+4*out))
   rows.append(row)
  grid(rows,[white,steel,steel,shade,iv],False,False)
  cord(rows[-1],3.9,bronze,7);cord([(x,y,z-2.6) for x,y,z in rows[-1]],2.62,light)
  cord([r[0] for r in rows],1.9,gold)
 layer('Cuffs','Elbow'+q)
 for j in range(2):
  row=oval(365+j*31,s*(151+14*j),14+6*j,28-7*j,29-7*j)
  row=[(x,y,z-(x*s-151-j*14)*.59) for x,y,z in row]
  if not j:a=row
  else:grid([a,row],steel,True,False)
  cord(row+[row[0]],3,gold,6)
 egg(174*s,35,425,10,8,20,bronze);diamond(174*s,42,425,10,23,bronze)
 cord([(s*166,37,405),(s*173,37,425),(s*189,31,451)],2,gold)
 layer('Knee','Shin'+q)
 x=s*57
 egg(x,33,701,28,14,32,bronze);diamond(x,47,701,26,37,steel)
 for z in [731,751]:
  cord([(x+s*u,5+31*cos(u/31*pi*.5),z+22*(1-abs(u)/31)) for u in range(-30,31,5)],2.8,gold)
 cord([(s*66+21*sin(a),22*cos(a),916+10*cos(a)) for a in [i*tau/16 for i in range(17)]],2.7,gold)
 cord([(x,36,774),(s*63,26,836),(s*66,19,891)],1.25,bronze)
layer('Sword','Grip.R')
# Blade points along the fist axis, steel bevel and a cyan channel on both flats
def sword(u,w,h):return (-177+w,27+u,478+h)
cord([sword(-82,0,0),sword(69,0,0)],9,nav,12)
for k in range(12):cord([sword(-78+k*12,0,0),sword(-75+k*12,0,0)],9.5,gold if k in [0,11] else blue,10)
cord([sword(-107,0,0),sword(-85,0,0),sword(-74,0,0)],[1,17,8],gold,8)
for s in [-1,1]:
 cord([sword(60,0,s*t) for t in [0,32,57,81]],[19,12,9,1],gold,8)
 for k in [-1,1]:
  cord([sword(u,k*7,s*h) for u,h in [(76,7),(56,32),(65,55),(57,81)]],[6,6,3,.1],light,6)
  poly([sword(57,k*20,0),sword(80,k*13,s*14),sword(105,k*10,0)],gem)
 rows=[]
 for u,w in [(76,23),(103,20),(127,26),(152,18),(575,12),(610,8),(654,.1)]:
  rows.append([sword(u,s*d*w/20,t*w) for t,d in [(-1,0),(-.75,5),(-.2,7),(0,7.2),(.2,7),(.75,5),(1,0)]])
 grid(rows,[white,steel,deep,gem,steel,white],False,False)
if 'rig' not in sys.argv:del parts['Sword']
