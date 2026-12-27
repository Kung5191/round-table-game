"""แยกสิ่งของที่ขยับได้ออกจากฉากภารกิจ แล้ววาดฉากหลังส่วนที่ถูกบังขึ้นใหม่ (เรือ เกวียน กา คนเดิน ประตูเหล็ก ระฆัง นกพิราบ บานประตู ดาบ)
ใช้: python3 layers.py <โฟลเดอร์ภาพฉาก 1800x1200 ชื่อ light.png bridge.png ...> <big-lama.pt> <โฟลเดอร์ public>
ต้องมี: opencv-python numpy pillow torch   โมเดล: https://github.com/advimman/lama (ฉบับ TorchScript big-lama.pt)
ได้ q-<ฉาก>.webp (ฉากหลัง) q-<ฉาก>-s.webp (ชิ้นส่วน) และพิมพ์ตารางตำแหน่งสำหรับ SPR ใน public/live.js"""
import cv2,numpy as np,json,os,sys,tempfile,torch,warnings
from PIL import Image
warnings.filterwarnings('ignore')
from torch.jit._serialization import load
W,H=1800,1200
SRC,MODEL,OUT=sys.argv[1:4]; LAY=tempfile.mkdtemp()
P={
'light':{'ship':[(.176,.795),(.205,.785),(.214,.652),(.256,.684),(.276,.618),(.287,.618),(.286,.70),(.321,.738),(.314,.80),(.313,.866),(.322,.893),(.30,.905),(.25,.902),(.21,.895),(.197,.86)]},
'bridge':{'g1':[(.279,.425),(.291,.385),(.295,.364),(.303,.366),(.31,.40),(.313,.405),(.307,.415),(.31,.437),(.295,.442)],
 'w1':[(.319,.375),(.328,.345),(.338,.338),(.40,.342),(.412,.36),(.415,.395),(.413,.43),(.404,.447),(.332,.447),(.326,.42),(.32,.40)],
 'h1':[(.409,.395),(.42,.388),(.44,.392),(.45,.375),(.456,.374),(.463,.39),(.45,.402),(.448,.42),(.449,.446),(.413,.446),(.41,.42)],
 'g2':[(.456,.43),(.468,.395),(.473,.373),(.481,.375),(.487,.40),(.492,.412),(.483,.42),(.487,.445),(.47,.445)],
 'w2':[(.487,.38),(.492,.36),(.505,.348),(.57,.355),(.578,.368),(.584,.385),(.578,.41),(.576,.44),(.566,.45),(.502,.45),(.494,.42),(.488,.405)],
 'h2':[(.574,.405),(.585,.394),(.603,.398),(.612,.385),(.618,.385),(.625,.40),(.612,.413),(.609,.43),(.611,.45),(.575,.45),(.574,.42)],
 'g3':[(.636,.435),(.65,.40),(.654,.381),(.663,.383),(.668,.405),(.676,.417),(.664,.42),(.666,.45),(.643,.45)],
 'r1':[(.621,.545),(.632,.528),(.646,.54),(.644,.562),(.632,.57),(.622,.56)],'r2':[(.653,.575),(.66,.56),(.674,.572),(.675,.598),(.66,.605),(.653,.59)]},
'forest':{'f1':[(.347,.70),(.356,.688),(.367,.70),(.371,.73),(.384,.76),(.391,.81),(.399,.822),(.399,.868),(.387,.868),(.387,.888),(.378,.908),(.35,.918),(.337,.907),(.308,.89),(.324,.83),(.33,.76)],
 'f2':[(.411,.68),(.424,.657),(.435,.68),(.441,.71),(.45,.73),(.457,.74),(.457,.787),(.446,.787),(.446,.803),(.435,.818),(.42,.822),(.407,.803),(.396,.797),(.404,.76),(.409,.71)],
 'f3':[(.459,.66),(.47,.639),(.48,.66),(.485,.69),(.493,.703),(.497,.72),(.497,.737),(.484,.74),(.48,.747),(.47,.759),(.461,.747),(.448,.74),(.457,.70)]},
'tunnel':{'figs':[(.414,.778),(.419,.72),(.427,.692),(.436,.686),(.445,.70),(.449,.68),(.457,.648),(.467,.648),(.474,.668),(.482,.66),(.483,.605),(.498,.605),(.498,.668),(.49,.69),(.496,.69),(.505,.682),(.514,.71),(.527,.778)]},
'bell':{'bell':[(.46,.128),(.508,.128),(.53,.165),(.567,.185),(.588,.225),(.596,.32),(.61,.44),(.632,.50),(.667,.555),(.675,.60),(.655,.64),(.59,.667),(.495,.678),(.40,.667),(.33,.64),(.309,.60),(.318,.555),(.355,.49),(.376,.43),(.386,.32),(.386,.225),(.402,.185),(.44,.165)]},
'lake':{'sw':[(.493,.232),(.505,.232),(.506,.32),(.528,.338),(.529,.352),(.51,.358),(.514,.50),(.514,.612),(.484,.612),(.484,.50),(.488,.358),(.464,.36),(.465,.338),(.492,.33)],
 'rf':[(.484,.612),(.514,.612),(.514,.80),(.51,.845),(.53,.855),(.53,.87),(.507,.872),(.506,.99),(.492,.99),(.49,.872),(.464,.87),(.465,.853),(.488,.845),(.484,.80)]},
}
DOVE=[(.255,.49,.335,.60),(.268,.355,.335,.45),(.326,.28,.374,.34),(.592,.24,.655,.32),(.64,.34,.712,.48),(.672,.505,.722,.57),(.742,.545,.83,.67),(.654,.64,.745,.768),(.325,.65,.38,.738),(.562,.66,.606,.742)]
BIG=[(0,.632),(.04,.655),(.07,.695),(.09,.73),(.115,.706),(.137,.712),(.147,.735),(.136,.748),(.126,.79),(.112,.82),(.106,.845),(.101,.87),(.112,.9),(.08,.917),(.02,.908),(.018,.885),(.052,.845),(.053,.80),(.018,.763),(0,.735)]
def pm(p,grow=0):
    m=np.zeros((H,W),'uint8'); cv2.fillPoly(m,[(np.array(p)*[W,H]).round().astype('int32')],255)
    if grow: m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(grow*2+1,)*2))
    return m
def cut(im,p,it=4,grow=7):
    m=pm(p); g=np.full((H,W),cv2.GC_BGD,'uint8'); g[pm(p,grow)>0]=cv2.GC_PR_BGD; g[m>0]=cv2.GC_PR_FGD; k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)); g[cv2.erode(m,k)>0]=cv2.GC_FGD
    x,y,w,h=cv2.boundingRect(pm(p,40)); s=np.s_[y:y+h,x:x+w]; a=g[s].copy(); cv2.grabCut(im[s],a,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK)
    o=np.zeros((H,W),'uint8'); o[s]=np.where((a==1)|(a==3),255,0); n,l,st,_=cv2.connectedComponentsWithStats(o)
    if n>2: keep=1+np.argsort(-st[1:,4])[:1]; big=st[keep[0],4]; o=np.where(np.isin(l,[i for i in range(1,n) if st[i,4]>big*.02]),255,0).astype('uint8')
    return cv2.GaussianBlur(o,(0,0),1.3)
def dove(im,b):
    x0,y0,x1,y1=[int(v*d) for v,d in zip(b,(W,H,W,H))]; c=im[y0:y1,x0:x1].astype(int); mn,mx=c.min(2),c.max(2); warm=c[:,:,2]-c[:,:,0]; t=max(95,np.percentile(mn,86)*.72); a=((mn>t)&(warm<12)).astype('uint8')*255
    a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((5,5))); n,l,st,ce=cv2.connectedComponentsWithStats(a)
    if n<2: return None
    i=1+np.argmax(st[1:,4]); a=np.where(l==i,255,0).astype('uint8'); h=cv2.findContours(a,cv2.RETR_EXTERNAL,2)[0]; cv2.drawContours(a,h,-1,255,-1)
    o=np.zeros((H,W),'uint8'); o[y0:y1,x0:x1]=a; return cv2.GaussianBlur(o,(0,0),1.1)
lama=load(MODEL,map_location='cpu').eval(); torch.set_num_threads(2)
def fill(im,mask):
    s=cv2.resize(im,(1200,800),interpolation=cv2.INTER_AREA); m=(cv2.resize(mask,(1200,800),interpolation=cv2.INTER_AREA)>8).astype('float32')
    with torch.inference_mode(): o=lama(torch.from_numpy(s[:,:,::-1].copy()).permute(2,0,1)[None].float()/255,torch.from_numpy(m)[None,None])[0].permute(1,2,0).numpy()
    o=cv2.resize((o.clip(0,1)*255).astype('uint8')[:,:,::-1],(W,H),interpolation=cv2.INTER_CUBIC); a=cv2.GaussianBlur(mask.astype('float32')/255,(0,0),2)[:,:,None]; return (im*(1-a)+o*a).astype('uint8')
def atlas(n,im,ms):
    """รวมสไปรต์ในภาพเดียว"""
    items=[]; 
    for k,m in ms.items():
        x,y,w,h=cv2.boundingRect((m>6).astype('uint8')); x=max(0,x-2);y=max(0,y-2);w=min(W-x,w+4);h=min(H-y,h+4); items.append([k,x,y,w,h,m])
    items.sort(key=lambda i:-i[4]); AW=max(1024,max(i[3] for i in items)+4); X=Y=R=0; pos={}
    for k,x,y,w,h,m in items:
        if X+w+3>AW: X=0; Y+=R+3; R=0
        pos[k]=(X,Y); X+=w+3; R=max(R,h)
    AH=Y+R; A=np.zeros((AH,AW,4),'uint8'); J={}
    for k,x,y,w,h,m in items:
        u,v=pos[k]; a=m[y:y+h,x:x+w]; c=im[y:y+h,x:x+w].copy(); core=(a>200).astype('uint8')
        c=cv2.inpaint(c,((a>3)&(a<=200)).astype('uint8'),3,cv2.INPAINT_TELEA) if min(w,h)>8 and core.any() else c
        A[v:v+h,u:u+w,:3]=c; A[v:v+h,u:u+w,3]=a; J[k]=[round(q,5) for q in (u/AW,v/AH,w/AW,h/AH,x/W,y/H,w/W,h/H)]
    cv2.imwrite(f'{LAY}/{n}-s.png',A); return J
J={}
for n in ['light','bridge','forest','tunnel','bell','gate','lake']:
    im=cv2.imread(f'{SRC}/{n}.png'); ms={k:cut(im,p) for k,p in P.get(n,{}).items()}; g=9
    if n=='lake': ms={k:cv2.GaussianBlur(pm(p),(0,0),2.2) for k,p in P[n].items()}; g=26
    if n=='bell':
        for i,b in enumerate(DOVE):
            d=dove(im,b)
            if d is not None: ms[f'd{i}']=d
        ms['d9b']=cut(im,BIG); g=8
    if n=='tunnel':
        L=im.max(2).astype('float32'); reg=pm([(.424,.40),(.45,.355),(.503,.335),(.556,.355),(.582,.40),(.582,.52),(.424,.52)]); a=np.clip((cv2.GaussianBlur(L,(0,0),22)*.8-L)/14,0,1)*255; ms['bars']=cv2.GaussianBlur(np.where(reg>0,a,0).astype('uint8'),(0,0),.9)
    u=np.zeros((H,W),'uint8')
    for k,m in ms.items(): u=np.maximum(u,cv2.dilate((m>40).astype('uint8')*255,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(g*2+1,)*2)))
    if n=='gate':
        arch=[(.4405,.665),(.4405,.43),(.446,.39),(.46,.362),(.48,.347),(.50,.342),(.52,.347),(.54,.362),(.555,.39),(.5605,.43),(.5605,.665)]; m=cv2.GaussianBlur(pm(arch),(0,0),1.2); half=np.zeros_like(m); half[:,:int(.5015*W)]=255
        ms={'dl':np.minimum(m,half),'dr':np.minimum(m,255-half)}; yy,xx=np.mgrid[0:H,0:W].astype('float32'); r=np.sqrt(((xx/W-.5)/.075)**2+((yy/H-.60)/.34)**2); t=np.clip(1-r,0,1)[:,:,None]; gold=np.array([60,150,255])*(1-t)+np.array([215,245,255])*t; a=m[:,:,None]/255.; bg=(im*(1-a)+gold*a).astype('uint8')
    else: bg=fill(im,u)
    cv2.imwrite(f'{LAY}/{n}-b.png',bg); J[n]=atlas(n,im,ms); print(n,list(J[n]),flush=True)
# กาในห้องจดหมาย
im=cv2.imread(f'{SRC}/letter.png'); p=[(.442,.478),(.445,.462),(.475,.415),(.492,.365),(.515,.325),(.525,.302),(.54,.30),(.552,.308),(.564,.322),(.55,.325),(.549,.36),(.54,.41),(.528,.442),(.538,.468),(.52,.47),(.497,.47),(.496,.443),(.48,.45),(.466,.485)]
m=cut(im,p); u=cv2.dilate((m>40).astype('uint8')*255,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15))); cv2.imwrite(f'{LAY}/letter-b.png',fill(im,u)); J['letter']=atlas('letter',im,{'raven':m})
# ตามังกร (วาดเพิ่ม)
w,h=150,110; S=4; yy,xx=np.mgrid[0:h*S,0:w*S].astype('float32'); xx=(xx/S-w/2);yy=(yy/S-h/2); a=np.deg2rad(-31); X=xx*np.cos(a)+yy*np.sin(a); Y=-xx*np.sin(a)+yy*np.cos(a)
al=np.clip((1-(X/21)**2)*9.5-np.abs(Y),0,1.5)/1.5; r=np.sqrt((X/20)**2+(Y/9)**2); slit=np.clip(1-np.abs(X)/(3.0*np.sqrt(np.clip(1-(Y/9.5)**2,0,1))+.3),0,1)*(np.abs(Y)<9)
col=np.dstack([40+120*np.clip(1-r,0,1),150+100*np.clip(1-r*.8,0,1),np.full_like(r,255)])*(1-.96*np.clip(slit*1.6,0,1))[:,:,None]
halo=np.exp(-((X/40)**2+(Y/26)**2)*2.2)*.75; alpha=np.maximum(al,halo*(1-al)); c=col*al[:,:,None]+np.array([20,110,255])*(1-al)[:,:,None]
e=np.dstack([c,alpha*255]).clip(0,255).astype('uint8'); e=cv2.resize(e,(w,h),interpolation=cv2.INTER_AREA); A=np.zeros((112,256,4),'uint8'); A[:h,:w]=e; cv2.imwrite(f'{LAY}/dragon-s.png',A)
J['dragon']={'eye':[0,0,round(w/256,5),round(h/112,5),round(.6885-w/2/W,5),round(.5228-h/2/H,5),round(w/W,5),round(h/H,5)]}
# คนลึกลับในท้องพระโรง ใช้ร่างจากฉากป่า
f=cv2.imread(f'{LAY}/forest-s.png',-1); u,v,sw,sh,x,y,pw,ph=J['forest']['f2']; q=f[int(v*f.shape[0]):int((v+sh)*f.shape[0]),int(u*f.shape[1]):int((u+sw)*f.shape[1])]
A=np.zeros((q.shape[0],256,4),'uint8'); A[:,:q.shape[1]]=q; cv2.imwrite(f'{LAY}/throne-s.png',A); J['throne']={'who':[0,0,round(q.shape[1]/256,5),1,.5-pw/2,.93-ph,pw,ph]}
for n in J:
    if os.path.exists(f'{LAY}/{n}-b.png'): Image.open(f'{LAY}/{n}-b.png').convert('RGB').save(f'{OUT}/live/q-{n}.webp',quality=80,method=6)
    Image.open(f'{LAY}/{n}-s.png').save(f'{OUT}/live/q-{n}-s.webp',quality=84,alpha_quality=88,method=6)
print(json.dumps(J,separators=(',',':')))
