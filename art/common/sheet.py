"""Compose review renders into one labelled JPEG sheet.
python sheet.py OUT.jpg COLS CELL_W image[=label] ..."""
import sys,os
from PIL import Image,ImageDraw,ImageFont
def font(n):
 for f in ('/usr/share/fonts/truetype/wqy/wqy-microhei.ttc','C:/Windows/Fonts/msyh.ttc','/System/Library/Fonts/PingFang.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'):
  if os.path.exists(f):return ImageFont.truetype(f,n)
 return ImageFont.load_default()
def sheet(out,cols,w,items,h=None):
 ims=[Image.open(p).convert('RGBA') for p,_ in items]
 h=h or max(round(i.height*w/i.width) for i in ims)
 S=Image.new('RGB',(cols*w,h*((len(ims)+cols-1)//cols)),(38,52,80));d=ImageDraw.Draw(S);F=font(max(14,w//16))
 for k,(i,(_,lab)) in enumerate(zip(ims,items)):
  s=min(w/i.width,(h-30)/i.height);i=i.resize((round(i.width*s),round(i.height*s)),Image.LANCZOS)
  x,y=k%cols*w,k//cols*h;S.paste(i,(x+(w-i.width)//2,y+30),i);d.text((x+8,y+5),lab,fill=(240,216,165),font=F)
 S.save(out,quality=88)
if __name__=='__main__':
 it=[(a.split('=')[0],a.split('=')[1] if '=' in a else os.path.basename(a)[:-4]) for a in sys.argv[4:]]
 sheet(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),it)
