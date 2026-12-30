# ภาพหน้าแรก: ลบวงอักขระในภาพ (จะวาดวงที่หมุนได้แทน) + แผนที่การขยับ แดง=ใกล้ไกล เขียว=พลิ้ว น้ำเงิน=แสงไฟ
import cv2, numpy as np, os
from PIL import Image
P='/home/claude/round-table-game/public/'
im=cv2.imread('/tmp/hero/key.png'); h,w=im.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype('float32')
pm=np.maximum(np.asarray(Image.open('/tmp/hero/pm_bir.png').convert('L')),0).astype('float32')/255
cx,cy=662,362; r=np.hypot(X-cx,Y-cy); hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); body=cv2.dilate((pm>.25).astype('uint8'),np.ones((5,5),'uint8'))
ring=((r>132)&(r<202)&(body==0)&(Y<470)).astype('uint8')*255
cv2.imwrite('/tmp/hero/ringmask.png',ring)
if not os.path.exists('/tmp/hero/noring.png') or 1:
    import torch; from torch.jit._serialization import load; torch.set_num_threads(2); net=load('/home/claude/scenes2/big-lama.pt',map_location='cpu').eval()
    x0,y0,x1,y1=400,100,936,628 # เฉพาะบริเวณรอบวง
    s=im[y0:y1,x0:x1]; m=(ring[y0:y1,x0:x1]>8).astype('float32')
    with torch.inference_mode(): o=net(torch.from_numpy(s[:,:,::-1].copy()).permute(2,0,1)[None].float()/255,torch.from_numpy(m)[None,None])[0].permute(1,2,0).numpy()
    o=(o.clip(0,1)*255)[:,:,::-1]; a=cv2.GaussianBlur(ring.astype('float32')/255,(0,0),1.5)[y0:y1,x0:x1,None]; q=im.copy().astype('float32'); q[y0:y1,x0:x1]=q[y0:y1,x0:x1]*(1-a)+o*a; cv2.imwrite('/tmp/hero/noring.png',q)

# ---- ต่อล่างเป็นเงามืด แล้วขยายเป็น 1800×1200 ----
H2=896; W,Hh=2400,1600; F=W/w; q=cv2.resize(cv2.imread('/tmp/hero/up/noring4.png'),(W,round(h*F)),interpolation=cv2.INTER_AREA).astype('float32'); hh=q.shape[0]
# ตัวขยายภาพทำให้ม่านตาซีด: สีเอาจากภาพต้นฉบับทั้งภาพ และรอบดวงตาใช้ของต้นฉบับ
o0=cv2.resize(cv2.imread('/tmp/hero/noring.png'),(W,hh),interpolation=cv2.INTER_LANCZOS4); o1=np.clip(o0.astype('float32')+(o0.astype('float32')-cv2.GaussianBlur(o0.astype('float32'),(0,0),2))*.6,0,255)
l=cv2.cvtColor(q.clip(0,255).astype('uint8'),cv2.COLOR_BGR2LAB); lo=cv2.cvtColor(o0,cv2.COLOR_BGR2LAB); l[...,1:]=cv2.addWeighted(l[...,1:],.35,cv2.GaussianBlur(lo[...,1:],(0,0),1),.65,0); q=cv2.cvtColor(l,cv2.COLOR_LAB2BGR).astype('float32')
ey=np.zeros((hh,W),'float32'); [cv2.ellipse(ey,(round(ex*F),round(ez*F)),(round(13*F),round(7*F)),0,0,360,1,-1) for ex,ez in ((656,219),(691,218),(368,243),(395,242),(961,241),(990,243))]; ey=cv2.GaussianBlur(ey,(0,0),6)[...,None]; q=q*(1-ey)+o1*ey
ext=np.repeat(cv2.GaussianBlur(q,(0,0),25)[-1:],Hh-hh,0); big=np.vstack([q,ext]); yy=np.arange(Hh,dtype='float32')[:,None,None]/F
night=np.array([10,12,20],'float32'); f=np.clip((yy-600)/(H2-600),0,1); f=(f*f*(3-2*f)); f0=np.where(yy>h-60,np.clip((yy-(h-60))/60,0,1),0); sm=cv2.GaussianBlur(big,(0,0),28); big=big*(1-f0*.9)+sm*f0*.9; big=big*(1-f*.96)+night*f*.96
B=np.clip(big,0,255).astype('uint8')
Image.fromarray(B[:,:,::-1]).save(P+'live/q-home.webp',quality=82,method=6); # ภาพนิ่งสำรอง (เครื่องที่ภาพขยับไม่ได้ และระหว่างรอโหลด): ใส่วงอักขระเดิมจากภาพต้นฉบับกลับเข้าไป
k0=cv2.resize(cv2.imread('/tmp/hero/key.png'),(W,hh),interpolation=cv2.INTER_LANCZOS4).astype('float32'); rg=cv2.GaussianBlur(cv2.resize(ring.astype('float32')/255,(W,hh)),(0,0),4)[...,None]; b2=B.astype('float32').copy(); b2[:hh]=b2[:hh]*(1-rg)+k0*rg
Image.fromarray(b2.clip(0,255).astype('uint8')[:,:,::-1]).resize((1500,1000),Image.LANCZOS).save(P+'story/q-home.webp',quality=76,method=6)
# ---- แผนที่ ----
pad=lambda a:np.vstack([a,np.repeat(a[-1:],H2-h,0)]); g=lambda a,s:cv2.GaussianBlur(a.astype('float32'),(0,0),s)
g=lambda a,s:cv2.GaussianBlur(a.astype('float32'),(0,0),s)
who=np.where(X<500,.80,np.where(X>850,.80,1.)); who[(X>=430)&(X<=880)&(Y>480)]=1.
who=g(who,9); bgd=.05+.2*np.clip((Y-300)/456,0,1); R=np.where(g(pm,1.2)>.5,who,bgd); R=g(R,2.2)
def pol(*p): m=np.zeros((h,w),'uint8'); cv2.fillPoly(m,[np.array(p,'int32')],255); return m.astype('float32')/255
rampy=lambda a,b:np.clip((Y-a)/(b-a),0,1); rampx=lambda a,b:np.clip((X-a)/(b-a),0,1); G=np.zeros((h,w),'float32')
def add(m,k): global G; G=np.maximum(G,m*k)
add(pol((285,215),(345,205),(350,340),(232,375),(228,330)),rampy(200,335)*.85); add(pol((410,205),(440,240),(480,350),(425,340),(405,280)),rampy(200,335)*.85)
add(pol((190,430),(290,520),(250,756),(150,756),(150,560)),rampy(440,740)*np.clip((300-X)/110,0,1)); add(pol((430,560),(500,520),(480,756),(400,756)),rampy(480,740)*.8)
add(pol((505,490),(560,500),(545,756),(415,756)),rampy(490,750)*np.clip((560-X)/90,0,1)); add(pol((800,490),(850,500),(875,756),(800,756)),rampy(490,750)*rampx(800,850))
add(pol((1040,330),(1110,400),(1235,690),(1040,756),(1010,560)),rampy(360,640)*rampx(1020,1120)); add(pol((905,170),(1035,170),(1035,265),(985,240),(935,240),(905,275)),.32*np.clip(np.abs(X-968)/52,0,1)); add(pol((608,170),(740,170),(740,262),(715,262),(712,210),(632,210),(630,262),(608,262)),.34)
G=G*np.where(pm>.05,1,.55)
for x0,x1,y0,y1 in ((300,366,55,222),(980,1046,50,210),(474,516,160,300),(832,872,170,285)): add(((X>x0)&(X<x1)&(Y>y0)&(Y<y1)).astype('float32')*np.clip((Y-y0)/(y1-y0),0,1)*(pm<.1),.75)
G=g(G,4)
b,gg,r_=[im[...,i].astype('float32') for i in range(3)]; warm=np.clip((r_-185)/60,0,1)*np.clip((r_-b-45)/60,0,1)*(pm<.2)*(((X<200)|(X>1100))&(Y>300)); blue=np.clip((b-150)/80,0,1)*np.clip((b-r_-45)/60,0,1)*((X>140)&(X<535)&(Y>180)&(Y<600)); red=np.clip((r_-150)/70,0,1)*np.clip((r_-gg-70)/60,0,1)*((X>840)&(Y>220))
eye=np.zeros((h,w),'float32'); [cv2.circle(eye,c,5,1,-1) for c in ((958,241),(989,243))]; glass=np.clip((im.max(2).astype('float32')-120)/100,0,1)*(Y<300)*(pm<.2)*((abs(X-672)<110)|(X<110)|(X>1235))
Bl=np.clip(np.maximum.reduce([warm,blue*.8,red*.5,eye,glass*.3]),0,1); Bl=np.maximum(Bl,g(Bl,2)*1.3).clip(0,1)
M=np.dstack([pad(R),pad(G)*np.clip((H2-np.arange(H2,dtype='float32')[:,None])/140,0,1),pad(Bl)*(np.arange(H2)[:,None]<h-4)]); M=(cv2.resize(M.astype('float32'),(900,600),interpolation=cv2.INTER_AREA).clip(0,1)*255).astype('uint8'); Image.fromarray(M).save(P+'live/q-home-m.webp',quality=88,method=6)
for k in ('live/q-home.webp','story/q-home.webp','live/q-home-m.webp'): print(k,os.path.getsize(P+k)//1024,'KB')
o=Image.new('RGB',(1800,600)); o.paste(Image.fromarray(B[:,:,::-1]).resize((900,600)),(0,0)); o.paste(Image.fromarray(M),(900,0)); o.save('/tmp/hero/home_t.png')
