# ตัดชิ้นส่วนที่ขยับได้จากฉากชุดใหม่ (ผู้ใช้ส่งมา 30 ธ.ค.) และเติมพื้นหลังด้านหลังชิ้นส่วน
import sys; NAMES=sys.argv[1:]; sys.argv=['x','__none__']; import os; os.chdir('/home/claude/scenes'); src=open('layers.py').read().split("if __name__=='__main__':")[0]; exec(src); OLD=json.load(open('lay/s.json')); os.chdir('/home/claude/scenes2')
old=lambda n,k:(lambda f,q:f[int(round(q[1]*f.shape[0])):int(round((q[1]+q[3])*f.shape[0])),int(round(q[0]*f.shape[1])):int(round((q[0]+q[2])*f.shape[1]))])(cv2.imread(f'/home/claude/scenes/lay/{n}-s.png',-1),OLD[n][k])
def piece(im,m):
    x,y,w,h=cv2.boundingRect((m>6).astype('uint8')); x=max(0,x-2);y=max(0,y-2);w=min(W-x,w+4);h=min(H-y,h+4); a=m[y:y+h,x:x+w]; c=im[y:y+h,x:x+w].copy(); core=(a>200).astype('uint8')
    if min(w,h)>8 and core.any(): c=cv2.inpaint(c,((a>3)&(a<=200)).astype('uint8'),3,cv2.INPAINT_TELEA)
    return np.dstack([c,a]),x/W,y/H
def reuse(n,k,dy=0): q=OLD[n][k]; o=old(n,k); return cv2.resize(o,(int(round(q[6]*W)),int(round(q[7]*H))),interpolation=cv2.INTER_AREA),q[4],q[5]+dy
def pack(n,items):
    it=sorted(items.items(),key=lambda i:-i[1][0].shape[0]); AW=max(1024 if len(it)>1 or it[0][1][0].shape[1]>256 else 256,max(i[1][0].shape[1] for i in it)+4); X=Y=R=0; pos={}
    for k,(c,x,y) in it:
        h,w=c.shape[:2]
        if X+w+3>AW: X=0; Y+=R+3; R=0
        pos[k]=(X,Y); X+=w+3; R=max(R,h)
    AH=Y+R; A=np.zeros((AH,AW,4),'uint8'); J={}
    for k,(c,x,y) in it: u,v=pos[k]; h,w=c.shape[:2]; A[v:v+h,u:u+w]=c; J[k]=[round(q,5) for q in (u/AW,v/AH,w/AW,h/AH,x,y,w/W,h/H)]
    cv2.imwrite(f'lay/{n}-s.png',A); return J
grow=lambda ms,g:np.max([cv2.dilate((m>40).astype('uint8')*255,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(g*2+1,)*2)) for m in ms],0)
Q=dict(P); J={}
Q['light']={'ship':[(.172,.798),(.198,.795),(.203,.782),(.207,.67),(.196,.65),(.206,.65),(.256,.682),(.274,.622),(.281,.612),(.288,.62),(.29,.69),(.322,.735),(.315,.80),(.314,.866),(.324,.893),(.30,.905),(.25,.905),(.215,.90),(.196,.892),(.186,.86)]}
def do(n):
    im=cv2.imread(f'hi/{n}.png'); it={}
    if n=='light': m={'ship':cut(im,Q[n]['ship'])}; bg=fill(im,grow(m.values(),9))
    if n=='bridge':
        m={k:cut(im,p) for k,p in Q[n].items() if k[0]!='g'}; bg=fill(im,grow(m.values(),9)); it={k:reuse(n,k) for k in ('g1','g2','g3')}
    if n=='letter': m={}; bg=im; it={'raven':reuse(n,'raven',-.014)}
    if n=='forest': m={}; bg=im; it={k:reuse(n,k) for k in ('f1','f2','f3')}
    if n=='tunnel':
        L=im.max(2).astype('float32'); reg=pm([(.418,.41),(.44,.37),(.468,.345),(.503,.332),(.538,.345),(.565,.37),(.587,.41),(.587,.525),(.418,.525)]); a=np.clip((cv2.GaussianBlur(L,(0,0),24)*.86-L)/12,0,1)*255; b=np.where(reg>0,a,0).astype('uint8'); nl,lb,stt,_=cv2.connectedComponentsWithStats((b>60).astype('uint8')); b[~np.isin(lb,[i for i in range(1,nl) if stt[i,4]>6000])]=0; m={'bars':cv2.GaussianBlur(b,(0,0),.9)}; bg=fill(im,grow(m.values(),7)); it={'figs':reuse(n,'figs')}
    if n=='dragon': m={}; bg=im; it={'eye':reuse(n,'eye')}
    if n=='gate':
        arch=[(.4295,.6645),(.4295,.45),(.436,.40),(.455,.358),(.478,.341),(.4995,.336),(.521,.341),(.544,.358),(.563,.40),(.5695,.45),(.5695,.6645)]; dl=[(.434,.662),(.434,.45),(.441,.40),(.457,.367),(.476,.352),(.4963,.349),(.4963,.505),(.4963,.662)]; dr=[(.5045,.662),(.5045,.349),(.523,.352),(.543,.367),(.559,.40),(.5655,.45),(.5655,.662)]
        m={k:cv2.GaussianBlur(pm(p),(0,0),1.1) for k,p in (('dl',dl),('dr',dr))}; ma=cv2.GaussianBlur(pm(arch),(0,0),1.6); yy,xx=np.mgrid[0:H,0:W].astype('float32'); r=np.sqrt(((xx/W-.5)/.078)**2+((yy/H-.60)/.34)**2); t=np.clip(1-r,0,1)[:,:,None]; gold=np.array([50,140,250])*(1-t)+np.array([215,245,255])*t; a=ma[:,:,None]/255.; bg=(im*(1-a)+gold*a).astype('uint8')
    if n=='lake':
        sw=[(.4925,.226),(.5055,.226),(.5075,.24),(.505,.325),(.523,.339),(.534,.343),(.532,.354),(.512,.353),(.5105,.40),(.509,.50),(.508,.612),(.4905,.612),(.4895,.50),(.488,.40),(.4865,.353),(.468,.355),(.464,.345),(.476,.339),(.4935,.325),(.4915,.24)]; rf=[(.487,.612),(.512,.612),(.513,.72),(.511,.80),(.508,.838),(.49,.838),(.487,.80),(.485,.72)]
        m={'sw':cv2.GaussianBlur(pm(sw),(0,0),1.6),'rf':cv2.GaussianBlur(pm(rf),(0,0),3)}; bg=fill(im,grow(m.values(),24))
    if n=='throne': m={}; bg=im; it={'who':reuse(n,'who')}
    if n=='bell':
        B=[(500,165),(500,137),(545,130),(548,72),(575,75),(610,68),(655,68),(690,80),(715,105),(755,140),(755,165),(800,180),(850,210),(890,250),(910,290),(920,380),(935,480),(960,600),(985,690),(1030,760),(1085,830),(1125,890),(1148,950),(1152,980),(1140,1010),(1080,1040),(960,1072),(800,1092),(640,1098),(480,1092),(330,1072),(190,1042),(130,1010),(115,985),(118,960),(145,905),(200,820),(260,735),(300,640),(320,550),(330,470),(338,380),(345,300),(370,250),(410,210),(460,180)]
        m={'bell':cv2.GaussianBlur(pm([(.27+x/1267*.44,.10+y/1152*.60) for x,y in B]),(0,0),1.3)}; bg=fill(im,grow(m.values(),9)); it={k:reuse(n,k) for k in OLD[n] if k!='bell'}
    for k,v in m.items(): it[k]=piece(im,v)
    cv2.imwrite(f'lay/{n}-b.png',bg); J[n]=pack(n,it); print(n,list(J[n]),flush=True)
J=json.load(open('lay/s.json')) if NAMES else {}
for n in NAMES or 'light bridge letter forest tunnel bell dragon gate throne lake'.split(): do(n)
json.dump(J,open('lay/s.json','w'))
o=np.zeros((3*400,4*600,3),'uint8')
for i,n in enumerate(J): o[i//4*400:i//4*400+400,i%4*600:i%4*600+600]=cv2.resize(cv2.imread(f'lay/{n}-b.png'),(600,400),interpolation=cv2.INTER_AREA)
for i,n in enumerate(('light','bridge','tunnel','lake')):
    s=cv2.imread(f'lay/{n}-s.png',-1); k=min(590/s.shape[1],390/s.shape[0]); s=cv2.resize(s,None,fx=k,fy=k,interpolation=cv2.INTER_AREA).astype('float32'); a=s[:,:,3:]/255; o[800:800+s.shape[0],i*600:i*600+s.shape[1]]=s[:,:,:3]*a+np.array([70,70,130])*(1-a)
cv2.imwrite('/tmp/pl.png',o)
