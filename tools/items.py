# ตัดไอคอนของยุคกลาง 12 ชิ้นออกจากพื้นดำ → ui/items.webp (4×3 ช่อง)
import numpy as np,cv2
from PIL import Image,ImageOps
from scipy import ndimage as ND
im=np.asarray(ImageOps.exif_transpose(Image.open('/mnt/user-data/uploads/57aa224f-image.jpg')).convert('RGB')).astype('float32'); H,W=im.shape[:2]; print(W,H); C=160; O=Image.new('RGBA',(C*4,C*3))
for i in range(12):
    x0,y0=int(i%4*W/4),int(i//4*H/3); a=im[y0:y0+H//3,x0:x0+W//4]; L=a.max(2); big=cv2.resize(a,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC).clip(0,255); L=big.max(2)
    glow=i in(2,5); dark=L<(26 if not glow else 60); lab,n=ND.label(dark); bd=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}; ar=ND.sum(dark,lab,range(1,n+1)); mn=np.asarray(ND.mean(L,lab,range(1,n+1))); k=np.zeros(n+1,bool); k[1:]=(ar>350)&(mn<7); k[list(bd)]=True; body=~k[lab]; body=ND.binary_opening(body,iterations=2); l2,m=ND.label(body); z=ND.sum(body,l2,range(1,m+1)); g=np.zeros(m+1,bool); g[1:]=z>600; body=g[l2]
    s=cv2.GaussianBlur(body.astype('float32'),(0,0),.9); soft=np.clip((L-8)/150,0,1)**.85*(1 if glow else 0)*np.clip(1-ND.distance_transform_edt(~body)/26,0,1); A=np.maximum(s,soft); un=np.clip(big/np.maximum(soft,.06)[...,None],0,255); col=big*s[...,None]+un*(1-s[...,None])*(1 if glow else 0); f=np.dstack([col,A*255]); ys,xs=np.nonzero(body); f=f[max(0,ys.min()-10):ys.max()+11,max(0,xs.min()-10):xs.max()+11]
    sc=(C-6)/max(f.shape[:2]); al=f[...,3:]/255; f[...,:3]*=al; r=cv2.resize(f,(int(f.shape[1]*sc),int(f.shape[0]*sc)),interpolation=cv2.INTER_AREA); q=r[...,3:]/255; r[...,:3]=np.where(q>.004,r[...,:3]/np.maximum(q,.004),0); p=Image.fromarray(np.clip(r,0,255).astype('uint8')); O.paste(p,(i%4*C+(C-p.width)//2,i//4*C+(C-p.height)//2))
P='/home/claude/round-table-game/public/ui/items.webp'; O.save(P,quality=88,method=6,alpha_quality=92); import os; print(os.path.getsize(P)//1024,'KB')
b=Image.new('RGBA',(C*8,C*3),(70,36,26,255)); b.alpha_composite(O); d=Image.new('RGBA',O.size,(228,206,160,255)); d.alpha_composite(O); b.paste(d,(C*4,0)); b.convert('RGB').save('/tmp/it.png')
