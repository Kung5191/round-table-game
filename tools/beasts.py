# ตัดสัตว์เทพร่างโต ไข่ และไข่ฟัก ออกจากพื้นดำ แล้ววางลงแผ่น beast.webp (4×2 ช่อง)
import numpy as np,cv2
from PIL import Image
from scipy import ndimage as ND
SET={'a_egg':(9,30,14),'a_hatch':(11,58,30),'a_dragon':(11,50,24),'a_phoenix':(11,82,46),'a_fox':(11,96,60)}
def cut(k):
    th,co,ho=SET[k]
    a=np.asarray(Image.open(f'{k}.png').convert('RGB')).astype('float32'); a=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA); L=a.max(2)
    dark=L<th; dark=ND.binary_opening(dark,iterations=1); lab,n=ND.label(dark); ar=ND.sum(dark,lab,range(1,n+1)); bd=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    # พื้นหลัง = ดำที่ต่อกับขอบภาพ และช่องดำใหญ่ที่ถูกล้อม (ใต้ท้อง ระหว่างขน)
    keep=np.zeros(n+1,bool); keep[1:]=ar>260; keep[list(bd)]=True; out=keep[lab]
    # เส้นขอบเข้มรอบตัว: ตัวจริงคือส่วนที่สว่างพอและต่อกันเป็นก้อนใหญ่
    core=(L>co);
    if k=='a_egg': core[:480]&=L[:480]>70
    core=ND.binary_closing(core,iterations=5 if k=='a_egg' else 3); lab2,m=ND.label(core); z=ND.sum(core,lab2,range(1,m+1)); g=np.zeros(m+1,bool); g[1:]=z>9000; body=g[lab2]&~out; body=ND.binary_opening(body,iterations=3)
    h=ND.binary_fill_holes(body)&~body; l3,n3=ND.label(h)
    if n3: s3=ND.sum(h,l3,range(1,n3+1)); mL=np.asarray(ND.mean(L,l3,range(1,n3+1))); q=np.zeros(n3+1,bool); q[1:]=(s3<900)|(mL>ho); body|=q[l3]&~out
    if k=='a_hatch':
        sat=(a[...,0]-a[...,2])/np.maximum(a[...,0],1); e=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)); egg=cv2.morphologyEx(body.astype('uint8'),cv2.MORPH_OPEN,e)>0; sh=ND.binary_opening(ND.binary_closing((sat>.5)&(L>70),iterations=2),iterations=3); l8,n8=ND.label(sh); r8=np.zeros(n8+1,bool); r8[1:]=ND.sum(sh,l8,range(1,n8+1))>140; body=ND.binary_dilation(egg,iterations=1)
    if k=='a_fox':
        l8,n8=ND.label(ND.binary_opening(body,iterations=5)); r8=np.zeros(n8+1,bool); r8[1:]=ND.sum(l8>0,l8,range(1,n8+1))>3000; body=ND.binary_dilation(r8[l8],iterations=2)&(L>14)
    solid=cv2.GaussianBlur(body.astype('float32'),(0,0),.9); soft=np.clip((L-8)/150,0,1)**.85; A=np.maximum(solid,soft); un=np.clip(a/np.maximum(soft,.06)[...,None],0,255); col=a*solid[...,None]+un*(1-solid[...,None])
    return np.dstack([np.clip(col,0,255),A*255]).astype('uint8')
def fit(f,c=512,m=8,base=None):
    ys,xs=np.nonzero(f[...,3]>50); f=f[ys.min():ys.max()+1,xs.min():xs.max()+1]; s=(c-2*m)/max(f.shape[:2]); a=f.astype('float32'); al=a[...,3:]/255; a[...,:3]*=al; r=cv2.resize(a,(int(f.shape[1]*s),int(f.shape[0]*s)),interpolation=cv2.INTER_AREA); z=r[...,3:]/255; r[...,:3]=np.where(z>.004,r[...,:3]/np.maximum(z,.004),0); q=Image.fromarray(np.clip(r,0,255).astype('uint8')); o=Image.new('RGBA',(c,c)); o.paste(q,((c-q.width)//2,(c-q.height)//2)); return o
if __name__=='__main__':
    P='/home/claude/round-table-game/public/map/beast.webp'; old=Image.open(P).convert('RGBA'); c0=old.width//4; C=480; O=Image.new('RGBA',(C*4,C*2))
    for i in (1,2,3): O.paste(old.crop((i*c0,0,i*c0+c0,c0)).resize((C,C),Image.LANCZOS),(i*C,0))
    for i,k in ((0,'a_egg'),(4,'a_hatch'),(5,'a_dragon'),(6,'a_phoenix'),(7,'a_fox')): O.paste(fit(cut(k),C),(i%4*C,i//4*C))
    O.save('/tmp/new/beast.webp',quality=86,method=6,alpha_quality=90); import os; print(old.size,O.size,os.path.getsize('/tmp/new/beast.webp')//1024,'KB')
    b=Image.new('RGBA',(C*4,C*4),(120,90,80,255)); b.alpha_composite(O,(0,0)); d=Image.new('RGBA',(C*4,C*2),(230,215,190,255)); d.alpha_composite(O); b.paste(d,(0,C*2)); b.convert('RGB').resize((1440,1440)).save('/tmp/bs.png')
