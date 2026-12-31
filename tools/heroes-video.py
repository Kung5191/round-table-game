# ชีตจิบิคมชัดจากวิดีโอต้นฉบับฉากเขียว 1080p: python3 heroes-video.py <โฟลเดอร์วิดีโอ> <งานพัก> [ตัว ...]  แล้ว  python3 heroes-hd.py pack <งานพัก>
# วิดีโอชื่อ <ตัว>.mp4 (มังกรมีสองไฟล์: dragon.mp4 กับ dragon2.mp4)  ท่ายืนเริ่มเฟรม 0 เดิน 36 โจมตี 84 ฉลอง 144 ทุก 2 เฟรม
# ตำแหน่งในกรอบ 352×220 ตรงกับชีตเดิมเป๊ะ (SHIFT ได้จากการเทียบภาพ) จึงแทนกันได้โดยไม่ต้องแก้โค้ดเกม
import sys,os,json,time; import cv2,numpy as np; from multiprocessing import Pool
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','anim','')
SHIFT={'archer':(-21.27,.68),'bard':(-16.38,-2.84),'bear':(5.59,7.71),'captain':(-16.37,-4.66),'cat':(-10.96,7.02),'dancer':(-18.92,10.06),'dragon':(-15.87,0),'frost':(-18.22,11.66),'griffin':(-10.26,6.81),'healer':(3.08,3.3),'lion':(-29.2,.95),'magef':(-9.05,-3.74),'magem':(-32.93,6.39),'moon':(-12.84,10.05),'phoenix':(-12.84,6.36),'pirate':(-10.27,1.87),'ranger':(-17.74,9.48),'rogue':(-12.14,5.13),'ronin':(-13.38,6.38),'rose':(-26.18,4.2),'scholar':(-7.21,9.09),'shaman':(-28.75,5.14),'smith':(-17.04,.94),'star':(-25.7,9.86),'sun':(-6.8,8.59)}
START={'idle':0,'walk':36,'attack':84,'victory':144}; DRAGON={'idle':('dragon',0),'attack':('dragon',52),'victory':('dragon',120),'walk':('dragon2',0),'sprint':('dragon2',80),'flinch':('dragon2',134)}
K=lambda st: 3 if st=='idle' else 2
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def key(f,near):
    """ตัดฉากเขียว: คืนสี (คูณความทึบแล้ว) กับความทึบ  near = บริเวณที่ชีตเดิมมีภาพ"""
    f=f.astype('float32'); B,G,R=f[:,:,0],f[:,:,1],f[:,:,2]; M=np.maximum(B,R); g=G-M; bg=np.median(f[4:60:4,4:-4:16].reshape(-1,3),0); gb=bg[1]-max(bg[0],bg[2])
    a=1-np.clip((g/gb-.03)/.92,0,1); sh=1-np.clip((g/np.maximum(G,1)-.2)/.5,0,1); w=ss(36,76,G)*(1-ss(150,200,M)); a=np.minimum(a,1-w*(1-sh)) # sh = เงาเขียวเข้มบนพื้น
    a=ss(.04,.97,a)*near; q=np.maximum(a,.06)[:,:,None]; F=np.clip((f-(1-q)*bg)/q,0,255); m=np.maximum(F[:,:,0],F[:,:,2]); u=np.clip(g/gb*5,0,1)*ss(20,90,F[:,:,2]-F[:,:,0]); F[:,:,1]=np.minimum(F[:,:,1],m*(1-(.12+.22*ss(.55,.9,1-F[:,:,0]/np.maximum(F[:,:,2],1)))*u)+2) # แสงสีเหลืองที่ติดเขียวจากฉาก ดึงกลับเป็นสีทอง
    lo=np.minimum(F[:,:,0],F[:,:,2]); F[:,:,1]=np.maximum(F[:,:,1],lo*np.clip(w*3*(1-a*.6),0,1)) # เงาบนพื้นไม่ให้เหลือคราบม่วง
    P=F*a[:,:,None]; hi=F.max(2); v=ss(.02,.2,g/gb)*ss(40,120,hi)*ss(.12,.4,(hi-F.min(2))/np.maximum(hi,1)) # ขอบแสง: เป็นแสงที่บวกเข้าไป ไม่ใช่สีหม่นที่บังพื้น
    v=np.maximum(v,ss(.02,.2,g/gb)*ss(40,120,hi)*(1-ss(.25,.6,a))); a=a*(1-v*(1-hi/255))
    return P,a
def job(t):
    src,out,kit=t; cv2.setNumThreads(1); n=0; states=list(DRAGON) if kit=='dragon' else list(START); want={}
    for st in states:
        v,s0=DRAGON[st] if kit=='dragon' else (kit,START[st]); s=cv2.imread(f'{A}{kit}_{st}_sheet_lite.webp',-1); c=s.shape[1]//352; os.makedirs(f'{out}/{kit}_{st}',exist_ok=True); [os.remove(e.path) for e in os.scandir(f'{out}/{kit}_{st}')]
        for i in range(c*(s.shape[0]//220)):
            al=s[i//c*220:i//c*220+220,i%c*352:i%c*352+352,3]
            if (al>8).sum()>50: want.setdefault(v,{}).setdefault(s0+2*i,[]).append((st,i,al))
    for v,W in want.items():
        cap=cv2.VideoCapture(f'{src}/{v}.mp4'); j=-1
        while True:
            ok,f=cap.read(); j+=1
            if not ok: break
            for st,i,al in W.get(j,[]):
                k=K(st); H=f.shape[0]; s=220/H; dx,dy=SHIFT[kit]
                # ชีตเดิม -> วิดีโอ เพื่อรู้ว่าตรงไหนมีตัวละคร
                m=cv2.dilate((al>10).astype('uint8')*255,np.ones((7,7),'uint8')); I=np.float32([[1/s,0,(.5-dx)/s-.5],[0,1/s,(.5-dy)/s-.5]]); near=cv2.warpAffine(cv2.GaussianBlur(m.astype('float32')/255,(0,0),1.8),I,(f.shape[1],H),flags=cv2.INTER_LINEAR)
                P,a=key(f,np.clip(near*1.5-.25,0,1)); z=s*k; T=np.float32([[z,0,(.5*s+dx)*k-.5],[0,z,(.5*s+dy)*k-.5]]); X=np.dstack([P,a*255]); sg=.42*(1/z**2-1)**.5
                X=cv2.warpAffine(cv2.GaussianBlur(X,(0,0),sg) if sg>.2 else X,T,(352*k,220*k),flags=cv2.INTER_CUBIC); a=np.clip(X[:,:,3],0,255); a[a<6]=0; C=np.clip(X[:,:,:3]/np.maximum(a,1)[:,:,None]*255,0,255); ys,xs=np.where(a>0)
                if len(ys)<50: continue
                x0,x1,y0,y1=xs.min()//k,xs.max()//k+1,ys.min()//k,ys.max()//k+1; cv2.imwrite(f'{out}/{kit}_{st}/{i}_{x0}_{y0}.png',np.dstack([C,a]).round().astype('uint8')[y0*k:y1*k,x0*k:x1*k],[cv2.IMWRITE_PNG_COMPRESSION,1]); n+=1
    return kit,n
if __name__=='__main__':
    src,out=sys.argv[1:3]; t=time.time()
    with Pool(2) as p:
        for k,n in p.imap_unordered(job,[(src,out,k) for k in sys.argv[3:] or SHIFT]): print(k,n,round(time.time()-t),flush=True)
