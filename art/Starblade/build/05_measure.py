import numpy as np,sys,json
from PIL import Image
p=sys.argv[1];d=Image.open('Design.png').convert('RGB');out=Image.new('RGB',(3600,1024),'white');log={}
for i,(x,n) in enumerate([(286,'front'),(682,'side'),(1081,'back')]):
 a=d.crop((x-279,0,x+218,1024) if i==0 else (x-191,0,x+118,1024) if i==1 else (x-210,0,x+261,1024))
 ref=Image.new('RGB',(600,1024),'white');ref.paste(a,([21,109,90][i],0))
 img=Image.open('review/'+p+'_'+n+'.png').crop((212,0,812,1024))
 from scipy.ndimage import binary_fill_holes,binary_closing
 mask=binary_fill_holes(binary_closing(np.array(ref).min(axis=2)<239,iterations=2));mm=np.array(img)[:,:,3]>127
 log[n]=round((mask&mm).sum()/(mask|mm).sum(),4)
 out.paste(ref,(i*1200,0));out.paste(img,(i*1200+600,0),img)
out.resize((1440,410)).save('review/'+p+'-compare.jpg',quality=95);print(log);json.dump(log,open('review/'+p+'-iou.json','w'))
