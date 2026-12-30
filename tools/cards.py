# รูปบนการ์ดกลางทางและสมบัติ 17 ชิ้น → map/road.webp (4×5 ช่อง ลำดับตาม INFO ใน road.js)
import numpy as np,cv2,os
from PIL import Image,ImageOps
from scipy import ndimage as ND
U='/mnt/user-data/uploads/'; C=240; O=Image.new('RGBA',(C*4,C*5))
A=np.asarray(ImageOps.exif_transpose(Image.open(U+'85e5ede2-image.jpg')).convert('RGB')).astype('float32'); B=np.asarray(ImageOps.exif_transpose(Image.open(U+'897495a2-image.jpg')).convert('RGB')).astype('float32'); print(A.shape,B.shape)
# [ภาพ, แถว, คอลัมน์, ช่องปลายทาง, มีแสงฟุ้ง, ความสว่างที่ถือว่าเป็นตัว]
M=[(0,0,0,0,0,58),(0,0,1,1,0,26),(0,0,2,14,0,34),(0,1,0,2,1,84),(0,1,1,3,2,999),(0,1,2,4,0,26),(0,2,0,15,0,26),(0,2,1,12,0,26),(0,2,2,13,1,70),(1,0,0,5,1,95),(1,0,1,6,0,52),(1,0,2,7,1,100),(1,0,3,16,1,66),(1,1,0,8,1,100),(1,1,1,9,1,60),(1,1,2,10,1,62),(1,1,3,11,0,46)]
for s,r,c,d,g,th in M:
    im=(A,B)[s]; nr,nc=((3,3),(2,4))[s]; h,w=im.shape[0]//nr,im.shape[1]//nc; a=im[r*h:r*h+h,c*w:c*w+w]; k=2 if max(a.shape[:2])<500 else 1; a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC).clip(0,255); L=a.max(2)
    if d==3: body=np.zeros(L.shape,bool)
    else:
        dark=L<th; lab,n=ND.label(dark); bd=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}; ar=ND.sum(dark,lab,range(1,n+1)); mn=np.asarray(ND.mean(L,lab,range(1,n+1))); K=np.zeros(n+1,bool); K[1:]=(ar>500)&(mn<(34 if d==16 else 8)); K[list(bd)]=True; body=~K[lab]; body=ND.binary_opening(body,iterations=3 if g else 2); l2,m=ND.label(body); z=ND.sum(body,l2,range(1,m+1)); q=np.zeros(m+1,bool); q[1:]=z>(700 if d==16 else 6000 if g else 500); body=q[l2]
        if d==5: # ผนึก: อักขระและโซ่ปล่อยเป็นแสง เหลือทึบเฉพาะตราครั่งกับโซ่
            body=ND.binary_fill_holes(ND.binary_opening(body,iterations=5))
    sol=cv2.GaussianBlur(body.astype('float32'),(0,0),.9); soft=np.clip((L-9)/165,0,1)**.85*(1 if g else 0)
    if g==1: soft*=np.clip(1-ND.distance_transform_edt(~body)/(150*k),0,1)
    e=np.ones(L.shape,'float32'); nn=int(18*k); rx=np.linspace(0,1,nn); e[:nn]*=rx[:,None]; e[-nn:]*=rx[::-1,None]; e[:,:nn]*=rx; e[:,-nn:]*=rx[::-1]; al=np.maximum(sol,soft*e); un=np.clip(a/np.maximum(soft,.06)[...,None],0,255) if g else a; col=a*sol[...,None]+un*(1-sol[...,None]); f=np.dstack([col,al*255]); ys,xs=np.nonzero(al>.3); f=f[max(0,ys.min()-6):ys.max()+7,max(0,xs.min()-6):xs.max()+7]
    sc=(C-8)/max(f.shape[:2]); t=f[...,3:]/255; f[...,:3]*=t; q=cv2.resize(f,(max(1,int(f.shape[1]*sc)),max(1,int(f.shape[0]*sc))),interpolation=cv2.INTER_AREA); z=q[...,3:]/255; q[...,:3]=np.where(z>.004,q[...,:3]/np.maximum(z,.004),0); p=Image.fromarray(np.clip(q,0,255).astype('uint8')); O.paste(p,(d%4*C+(C-p.width)//2,d//4*C+(C-p.height)//2))
P='/home/claude/round-table-game/public/map/road.webp'; O.save(P,quality=88,method=6,alpha_quality=90); print(os.path.getsize(P)//1024,'KB')
b=Image.new('RGBA',(C*8,C*5),(36,46,80,255)); b.alpha_composite(O); d=Image.new('RGBA',O.size,(120,40,30,255)); d.alpha_composite(O); b.paste(d,(C*4,0)); b.convert('RGB').resize((1440,900)).save('/tmp/cd.png')
