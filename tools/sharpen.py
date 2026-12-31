# เพิ่มความคมของฉาก แมพ และบอส: python3 sharpen.py scenes|world|boss <โฟลเดอร์ต้นฉบับแบบไม่เสียคุณภาพ>
import sys,os,glob,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, sr
from PIL import Image
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public')+'/'; what=sys.argv[1]; src=sys.argv[2] if len(sys.argv)>2 else ''
def big(im,W,H,T=320,O=16): # ขยายเป็นตาราง กันหน่วยความจำล้น
    a=np.asarray(im.convert('RGB')).astype('float32')/255; h,w=a.shape[:2]; b=np.pad(a,((O,O),(O,O),(0,0)),'reflect'); out=np.zeros((h*4,w*4,3),'float32')
    for y in range(0,h,T):
        for x in range(0,w,T):
            t,l=min(T,h-y),min(T,w-x); out[y*4:(y+t)*4,x*4:(x+l)*4]=sr.up4(b[y:y+t+2*O,x:x+l+2*O])[O*4:(O+t)*4,O*4:(O+l)*4]
    return Image.fromarray((out*255).round().astype('uint8')).resize((W,H),Image.LANCZOS)
t0=time.time()
if what=='scenes':
    for f in sorted(glob.glob(src+'/*-b.png')):
        n=os.path.basename(f)[:-6]; m=big(Image.open(f),2700,1800); m.save(f'{P}live/q-{n}.webp',quality=80,method=6); print(n,m.size,os.path.getsize(f'{P}live/q-{n}.webp')//1024,'KB',round(time.time()-t0),flush=True)
if what=='world':
    m=big(Image.open(src),3200,3200); m.save(P+'map/world.webp',quality=78,method=6); print(m.size,os.path.getsize(P+'map/world.webp')//1024,'KB',round(time.time()-t0))
if what=='boss':
    for f in sorted(glob.glob(src+'/kf-*.webp')):
        im=Image.open(f).convert('RGBA'); W,H=int(im.width*1.4),int(im.height*1.4); m=big(im,W,H); a=big(Image.merge('RGB',[im.getchannel('A')]*3),W,H).convert('L'); m.putalpha(a); g=P+'map/'+os.path.basename(f); m.save(g,quality=80,alpha_quality=85,method=5); print(os.path.basename(f),m.size,os.path.getsize(f)//1024,'→',os.path.getsize(g)//1024,'KB',round(time.time()-t0),flush=True)
