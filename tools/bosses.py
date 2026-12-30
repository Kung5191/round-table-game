import numpy as np,cv2,sys,ast,os
from PIL import Image
from scipy import ndimage as ND
OUT='/home/claude/round-table-game/public/map/'
ADD={}
PURE={'bridge':34,'bell':30,'light':36,'lake':20,'throne':17}
FACE=[(415,150),(1285,145),(2145,228),(480,905),(1190,880),(2080,1050)]; HERE=[0,0] # ตัวไม่มีควันรอบตัว ใช้เส้นขอบล้วน ๆ ค่า = ความมืดที่ถือว่าเป็นพื้นหลัง
def find(a,L,m,k):
    # ตัวจริง = พื้นที่ที่ปิดล้อมด้วยเส้นขอบ (ไม่ใช่ดำสนิทที่ต่อกับขอบภาพ) และโมเดลเห็นว่าเป็นตัว
    dark=L<13; lab,n=ND.label(dark); bd=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}; out=np.isin(lab,list(bd))
    body=((m>.5)&~out); body=ND.binary_closing(body,iterations=3)&~(out&(m<.92)); 
    if k in PURE:
        d=ND.binary_opening(L<PURE[k],iterations=3); l5,n5=ND.label(d); bb=set(np.unique(np.concatenate([l5[0],l5[-1],l5[:,0],l5[:,-1]])))-{0}; idx=range(1,n5+1); area=ND.sum(d,l5,idx); mean=ND.mean(L,l5,idx); g5=np.zeros(n5+1,bool); g5[1:]=(area>500)&(np.asarray(mean)<(22 if k=='light' else 9))
        if k=='throne': # หน้าในฮู้ดดำสนิทตั้งใจ ไม่ใช่ช่องว่าง
            P=FACE if L.shape[0]<1500 else [(925,390)]
            for fx,fy in P:
                y,x=int(fy-HERE[1]),int(fx-HERE[0])
                if 0<=y<L.shape[0] and 0<=x<L.shape[1]:
                    q=l5[max(0,y-46):y+47,max(0,x-40):x+41]; g5[np.unique(q)]=False
        g5[list(bb)]=True; g5[0]=False
        body=~ND.binary_dilation(g5[l5],iterations=2); body=ND.binary_opening(body,iterations=5); l6,n6=ND.label(body); z6=ND.sum(body,l6,range(1,n6+1)); g6=np.zeros(n6+1,bool); g6[1:]=z6>2600; body=g6[l6]&(L>0); h=ND.binary_fill_holes(body)&~body; l7,n7=ND.label(h); g7=np.zeros(n7+1,bool)
        if n7: g7[1:]=ND.sum(h,l7,range(1,n7+1))<300
        body|=g7[l7]
        if k=='throne' and L.shape[0]<1500: # แสงและสายฟ้าสีม่วงให้โปร่ง เหลือทึบเฉพาะมือ
            full=ND.binary_fill_holes(body)
            for fx,fy in FACE:
                y,x=int(fy-HERE[1]),int(fx-HERE[0])
                if 0<=y<L.shape[0] and 0<=x<L.shape[1]: body[max(0,y-55):y+80,max(0,x-42):x+42]|=full[max(0,y-55):y+80,max(0,x-42):x+42]
            skin=(L>95)&((L-a.min(2))<L*.34); skin=ND.binary_opening(ND.binary_closing(skin,iterations=2),iterations=2)
            for bx0,by0,bx1,by1 in ((1975,0,2320,130),(1975,130,2118,170),(2196,130,2320,170),(0,800,352,1449),(352,880,424,960),(352,1096,398,1290)):
                x0,x1,y0,y1=[int(v) for v in (max(0,bx0-HERE[0]),bx1-HERE[0],max(0,by0-HERE[1]),by1-HERE[1])]
                if x1>x0 and y1>y0 and (HERE[0]>1500)==(bx0>1500) and (HERE[1]>400)==(by0>400): body[y0:y1,x0:x1]&=skin[y0:y1,x0:x1]
            if HERE[0]<500 and HERE[1]>400: # ท่ายิงสายฟ้า: ตีเส้นรอบตัวเอง เพราะแสงม่วงกลืนชุด
                off=np.array([-HERE[0],724-HERE[1]]); PO=[(446,152),(430,128),(414,96),(446,72),(510,66),(520,130),(548,172),(612,188),(648,262),(612,300),(600,350),(668,452),(810,480),(810,700),(335,700),(338,628),(352,600),(366,555),(371,505),(384,480),(404,461),(436,436),(458,408),(472,374),(452,338),(446,322),(420,318),(352,416),(341,412),(337,372),(322,320),(304,300),(296,258),(330,252),(392,238),(428,214),(452,196)]
                IN=[(452,150),(515,140),(560,190),(612,200),(630,255),(600,280),(590,350),(640,440),(700,530),(640,600),(560,610),(420,570),(385,560),(388,500),(420,455),(462,415),(480,372),(462,330),(440,318),(420,310),(350,404),(330,320),(312,268),(392,246),(436,218),(458,190)]
                def pol(P): q=np.zeros(L.shape,np.uint8); cv2.fillPoly(q,[(np.array(P)+off).astype(np.int32)],1); return q>0
                raw=~ND.binary_dilation(g5[l5],iterations=2); hand=skin&~pol([(0,330),(300,330),(300,724),(0,724)]); body=(pol(PO)&ND.binary_opening(raw,iterations=2))|pol(IN)|hand
        if k=='throne' and L.shape[0]<1500 and HERE[0]>1500 and HERE[1]<400: # ท่าชูมือ: ช่องระหว่างแขนมีแสงม่วง ตีเส้นรอบตัวเอง
            PO=[(1945,254),(1965,232),(1990,204),(2030,178),(2040,172),(2046,150),(2058,125),(2068,95),(2093,60),(2106,70),(2110,98),(2118,118),(2100,128),(2080,134),(2070,154),(2063,172),(2066,186),(2062,232),(2078,238),(2090,245),(2106,247),(2114,222),(2121,205),(2119,186),(2121,148),(2150,132),(2165,150),(2180,153),(2206,164),(2196,190),(2190,206),(2191,243),(2215,236),(2222,238),(2230,230),(2227,200),(2230,180),(2238,174),(2224,152),(2208,140),(2178,118),(2178,95),(2185,70),(2203,60),(2230,90),(2234,120),(2246,150),(2256,172),(2277,180),(2312,228),(2338,274),(2305,283),(2264,302),(2253,330),(2235,352),(2215,372),(2203,372),(2208,402),(2052,402),(2064,350),(2057,342),(2043,308),(1995,277)]
            q=np.zeros(L.shape,np.uint8); cv2.fillPoly(q,[(np.array(PO)-np.array(HERE)).astype(np.int32)],1); Y,X=np.mgrid[0:L.shape[0],0:L.shape[1]]; Y=Y+HERE[1]; X=X+HERE[0]; crown=(Y<188)&(X>2116)&(X<2208); hands=(Y<172)&~crown
            up=(q>0)&np.where(crown,L>52,np.where(hands,skin,True)); body=np.where(Y<400,up,body)
        return body
    if k in ADD: # แขนขาที่โมเดลมองไม่เห็น แต่สว่างและมีลายชัด
        q=ND.binary_closing(L>ADD[k],iterations=5)&~out; q=ND.binary_opening(q,iterations=4); l2,n2=ND.label(q); z2=ND.sum(q,l2,range(1,n2+1)); g2=np.zeros(n2+1,bool); g2[1:]=z2>2600; body|=ND.binary_dilation(g2[l2],iterations=3)&~out
    if k=='forest': # หมอกโปร่ง ไม่ใช่ตัว: ขนหมาป่าสว่างกว่าหมอกเสมอ
        body&=cv2.GaussianBlur(L,(0,0),7)>59; body=ND.binary_opening(body,iterations=6)
    h=ND.binary_fill_holes(body)&~body; l3,n3=ND.label(h)
    if n3:
        idx=range(1,n3+1); area=ND.sum(h,l3,idx); mm=ND.mean(m,l3,idx); g3=np.zeros(n3+1,bool); g3[1:]=(area<260)|(np.asarray(mm)>.5); body|=g3[l3]
    # ช่องว่างดำสนิทที่ถูกล้อมไว้ (ในขดหนวด ใต้แขน) และโมเดลไม่คิดว่าเป็นตัว
    deep=ND.binary_opening(L<9,iterations=3); l4,n4=ND.label(deep)
    if n4:
        idx=range(1,n4+1); area=ND.sum(deep,l4,idx); mm=np.asarray(ND.mean(m,l4,idx)); g4=np.zeros(n4+1,bool); g4[1:]=(area>420)&(mm<(.97 if k in ('light','lake') else .6)); body&=~ND.binary_dilation(g4[l4],iterations=3)
    
    lab,n=ND.label(body); sz=ND.sum(body,lab,range(1,n+1)); keep=np.zeros(n+1,bool); keep[1:]=sz>1500; return keep[lab]
def matte(rgb,mask,edge,k=''):
    a=rgb.astype(np.float32); L=a.max(2); body=find(a,L,mask.astype(np.float32)/255,k)
    solid=cv2.GaussianBlur(body.astype(np.float32),(0,0),.8)
    # ควัน แสง ประกาย: ถอดดำออกเป็นความโปร่งใส
    soft=np.clip((L-9)/150,0,1)**.82; A=np.maximum(solid,soft)
    A*=edge; col=np.where(A[...,None]>.01,a/np.maximum(np.maximum(solid,np.clip((L)/255*1.05,.02,1)),.05)[...,None]*1,0)
    k=np.clip(solid,0,1)[...,None]; un=np.clip(a/np.maximum(soft,.06)[...,None],0,255); col=a*k+un*(1-k)
    return np.dstack([np.clip(col,0,255),A*255]).astype(np.uint8),body
def feather(h,w,l,t,r,b,n=46):
    e=np.ones((h,w),np.float32); rx=np.linspace(0,1,n)
    if l: e[:,:n]*=rx
    if r: e[:,-n:]*=rx[::-1]
    if t: e[:n]*=rx[:,None]
    if b: e[-n:]*=rx[::-1,None]
    return e
def sheet(k,H=560):
    im=np.asarray(Image.open(f's_{k}.png').convert('RGB')); mk=np.asarray(Image.open(f'm_s_{k}.png').convert('L')); cells=ast.literal_eval(open(f'c_{k}.txt').read()); F=[]
    for (x0,y0,x1,y1) in cells:
        HERE[:]=[x0,y0]; h,w=y1-y0,x1-x0; f,b=matte(im[y0:y1,x0:x1],mk[y0:y1,x0:x1],feather(h,w,1,1,1,1,30),k); ys,xs=np.nonzero(b); lo=int(np.percentile(ys,99.7)); F.append([f,b,lo,x0,y0])
    # แนวนอน: หาระยะระหว่างช่องจากท่ายืนรอสองท่าที่ตัวเหมือนกัน
    g=[cv2.cvtColor(f[0][...,:3],cv2.COLOR_RGB2GRAY).astype(np.float32)*(f[1]) for f in F[:2]]; hh=min(a.shape[0] for a in g); P=[np.zeros((hh,1000),np.float32) for _ in g]
    for a,q in zip(g,P): q[:,:min(1000,a.shape[1])]=a[:hh,:1000]
    low=slice(int(hh*.35),hh); (dx,dy),_=cv2.phaseCorrelate(P[0][low],P[1][low]); pitch=F[1][3]-F[0][3]+dx
    cx0=np.nonzero(F[0][1])[1].mean()+F[0][3]; c=[cx0+pitch*(i%3) for i in range(6)]; base=[F[0][2],F[0][2]+dy]+[f[2] for f in F[2:]]
    L=max(c[i]-F[i][3]-np.nonzero(F[i][0][...,3]>40)[1].min() for i in range(6)); R=max(np.nonzero(F[i][0][...,3]>40)[1].max()+F[i][3]-c[i] for i in range(6)); half=min(max(L,R)+8,560)
    T=max(base[i]-np.nonzero(F[i][0][...,3]>40)[0].min() for i in range(6))+6; B=min(34,max(F[i][0].shape[0]-base[i] for i in range(6)))
    cw,ch=int(half*2),int(T+B); S=H/ch if ch>H else 1; w,h=int(cw*S),int(ch*S); O=Image.new('RGBA',(w*3,h*2)); FR=[]
    for i,(f,b,lo,x0,y0) in enumerate(F):
        q=Image.new('RGBA',(cw,ch)); q.paste(Image.fromarray(f),(int(round(half-(c[i]-x0))),int(round(T-base[i])))); a=np.array(q).astype(np.float32); al=a[...,3:4]/255; a[...,:3]*=al; r=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); z=r[...,3:4]/255; r[...,:3]=np.where(z>.004,r[...,:3]/np.maximum(z,.004),0); fr=Image.fromarray(np.clip(r,0,255).astype(np.uint8)); FR.append(fr); O.paste(fr,(i%3*w,i//3*h))
    O.save(OUT+f'kf-{k}.webp',quality=84,method=6,alpha_quality=88,exact=False)
    print(k,'cell',w,h,'pitch',round(pitch),'dy',round(dy,1),'base%',round(B*S/h,3),os.path.getsize(OUT+f'kf-{k}.webp')//1024,'KB',flush=True); return w,h,round(B*S/h,4)
def single(k,H=620):
    im=np.asarray(Image.open(f'b_{k}.png').convert('RGB')); mk=np.asarray(Image.open(f'm_b_{k}.png').convert('L')); h,w=im.shape[:2]; HERE[:]=[0,0]; f,b=matte(im,mk,feather(h,w,1,1,1,1,30),k); ys,xs=np.nonzero(f[...,3]>60); f=f[ys.min():ys.max()+1,xs.min():xs.max()+1].astype(np.float32); s=min(H/f.shape[0],H/f.shape[1]); al=f[...,3:4]/255; f[...,:3]*=al; r=cv2.resize(f,(int(f.shape[1]*s),int(f.shape[0]*s)),interpolation=cv2.INTER_AREA); z=r[...,3:4]/255; r[...,:3]=np.where(z>.004,r[...,:3]/np.maximum(z,.004),0); q=Image.fromarray(np.clip(r,0,255).astype(np.uint8)); q.save(OUT+f'b-{k}.webp',quality=84,method=6); return q
if __name__=='__main__' and len(sys.argv)>2: print(sheet(sys.argv[1]))
elif __name__=='__main__':
    ks=sys.argv[1].split(','); R={}
    for k in ks: R[k]=sheet(k); single(k)
    print(R)
