# กรอบปีกทอง: ภาพต้นฉบับพื้นดำ → ui/fr.webp (9 ส่วน มุมละ 352 px) + ui/fr-star.webp + ui/fr-gem.webp
import numpy as np, cv2, os
from PIL import Image, ImageOps
P='/home/claude/round-table-game/public/ui/'
a=np.asarray(ImageOps.exif_transpose(Image.open('/mnt/user-data/uploads/7360bdde-image.jpg')).convert('RGB')).astype('float32')
def cut(a):
    m=a.max(2); al=np.clip((m-10)/62,0,1)
    hole=cv2.morphologyEx((al>.35).astype('uint8'),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))).astype('float32'); al=np.maximum(al,cv2.GaussianBlur(hole,(0,0),.8)*.92)
    c=np.where(al[...,None]>.02,a/np.maximum(np.clip(m/62,.35,1),.35)[...,None]*np.clip(m/62,.35,1)[...,None],a)
    return np.dstack([np.clip(c*1.06,0,255),al*255]).astype('uint8')
r=cut(a); L,T,R,B=62,62,962,962; S=352
def clean(x0,y0,w,h): return r[y0:y0+h,x0:x0+w]
E_=32
o=np.zeros((S*2+E_,S*2+E_,4),'uint8')
o[:S,:S]=clean(L,T,S,S); o[:S,-S:]=clean(R-S,T,S,S); o[-S:,:S]=clean(L,B-S,S,S); o[-S:,-S:]=clean(R-S,B-S,S,S)
o[:S,S:S+E_]=clean(418,T,E_,S); o[-S:,S:S+E_]=clean(418,B-S,E_,S); o[S:S+E_,:S]=clean(L,418,S,E_); o[S:S+E_,-S:]=clean(R-S,418,S,E_)
# เส้นขอบบน-ล่าง-ซ้าย-ขวา: ใช้ค่าเฉลี่ยเพื่อให้ยืดแล้วเนียน
o[:S,S:S+E_]=o[:S,S:S+E_].mean(1,keepdims=True); o[-S:,S:S+E_]=o[-S:,S:S+E_].mean(1,keepdims=True); o[S:S+E_,:S]=o[S:S+E_,:S].mean(0,keepdims=True); o[S:S+E_,-S:]=o[S:S+E_,-S:].mean(0,keepdims=True)
Image.fromarray(o).save(P+'fr.webp',quality=88,method=6,alpha_quality=92)
Image.fromarray(r[70:162,466:558]).save(P+'fr-star.webp',quality=90); Image.fromarray(r[884:938,484:540]).save(P+'fr-gem.webp',quality=90)
for k in ('fr','fr-star','fr-gem'): print(k,Image.open(P+k+'.webp').size,os.path.getsize(P+k+'.webp')//1024,'KB')
bg=Image.new('RGBA',(1400,760),(60,40,34,255)); bg.alpha_composite(Image.fromarray(o).resize((700,700)),(20,20)); bg.alpha_composite(Image.fromarray(r[62:414,62:414]).resize((640,640)),(745,40)); bg.convert('RGB').save('/tmp/hero/fr_t.png')
