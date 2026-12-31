# ชีตจิบิแบบคมชัด: python3 heroes-hd.py up <งานพัก>  แล้ว  python3 heroes-hd.py pack <งานพัก>
# up   = ขยายทุกเฟรมจาก public/anim/*_sheet_lite.webp ด้วย realesr-animevideov3 (tools/sr.py) ตัดเฉพาะส่วนที่มีภาพ
# pack = เรียงเฟรมที่ตัดแล้วลงชีต public/anim/hd/<ตัว>_<ท่า>.webp และจดตำแหน่งไว้ที่ public/anim/hd.json
import sys,os,glob,json,time,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from scipy import ndimage as N
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public'); A=ROOT+'/anim/'; FW,FH=352,220; mode,TMP=sys.argv[1:3]
K=lambda st: 3 if st=='idle' else 2
def up():
    import sr; from multiprocessing import current_process
    L=sorted(glob.glob(A+'*_sheet_lite.webp'),key=lambda f:['idle','walk','attack','victory','sprint','flinch'].index(f.split('/')[-1].split('_')[1])); part=[int(v) for v in sys.argv[3].split('/')] if len(sys.argv)>3 else [0,1]; t0=time.time(); n=0
    import torch; torch.set_num_threads(1 if part[1]>1 else 2)
    for f in L[part[0]::part[1]]:
        kit,st=f.split('/')[-1].split('_')[:2]; D=f'{TMP}/{kit}_{st}'; 
        if os.path.exists(D+'/done'): continue
        os.makedirs(D,exist_ok=True); im=np.array(Image.open(f).convert('RGBA')); cols=im.shape[1]//FW; k=K(st)
        for i in range(cols*(im.shape[0]//FH)):
            c=im[i//cols*FH:i//cols*FH+FH,i%cols*FW:i%cols*FW+FW]; al=c[:,:,3]; m=al>8
            if not m.any(): continue
            m=N.binary_opening(m,np.ones((2,2)))|(al>90); ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]
            if not len(ys): continue
            y0,y1,x0,x1=max(0,ys[0]-2),min(FH,ys[-1]+3),max(0,xs[0]-2),min(FW,xs[-1]+3); Y0,Y1,X0,X1=max(0,y0-8),min(FH,y1+8),max(0,x0-8),min(FW,x1+8)
            a=c[Y0:Y1,X0:X1].astype('float32')/255; q=a[:,:,3]; idx=N.distance_transform_edt(q<=.5,return_distances=False,return_indices=True) if (q>.5).any() else None
            rgb=a[:,:,:3]; 
            if idx is not None: rgb=rgb*q[:,:,None]+rgb[idx[0],idx[1]]*(1-q[:,:,None])
            R=sr.up4(rgb); Q=sr.up4(np.repeat(q[:,:,None],3,2)).mean(2); o=Image.fromarray((np.dstack([R,Q])*255).round().astype('uint8')).resize(((X1-X0)*k,(Y1-Y0)*k),Image.LANCZOS)
            o.crop(((x0-X0)*k,(y0-Y0)*k,(x1-X0)*k,(y1-Y0)*k)).save(f'{D}/{i}_{x0}_{y0}.png',compress_level=1); n+=1
        open(D+'/done','w').write('1'); print(kit,st,n,round(time.time()-t0),flush=True)
def pack():
    EDGE={k:[int(v) for v in s.split(',')] for k,s in re.findall(r'(\w+_\w+): \[([\d, ]+)\]',re.search(r'const EDGE = \{.*?\};',open(ROOT+'/hero-anim.js').read(),re.S).group(0))}
    os.makedirs(A+'hd',exist_ok=True); J={}; tot=0
    for D in sorted(d for d in glob.glob(TMP+'/*_*') if os.path.isdir(d)):
        nm=os.path.basename(D); st=nm.split('_')[1]; k=K(st); F=[]
        for f in glob.glob(D+'/*.png'):
            i,x,y=[int(v) for v in os.path.basename(f)[:-4].split('_')]; m=Image.open(f)
            if nm in EDGE: # ไล่จางขอบที่แสงยาวชนกรอบ
                b,c,d,e=EDGE[nm]; Y,X=np.mgrid[0:m.height,0:m.width]; X=X/k+x; Y=Y/k+y; g=np.ones_like(X,dtype='float32')
                for v,n in ((Y,b),(FW-X,c),(FH-Y,d),(X,e)): 
                    if n: u=np.clip(v/n,0,1); g*=np.where(u<.45,u/.45*.58,.58+(u-.45)/.55*.42)
                a=np.array(m); a[:,:,3]=(a[:,:,3]*g).astype('uint8'); m=Image.fromarray(a)
            F.append((i,x,y,m))
        area=sum(m.width*m.height for *_,m in F); W=min(4000,max(max(m.width for *_,m in F)+2,int((area*1.12)**.5*1.1))); F.sort(key=lambda q:-q[3].height); X=Y=H=0; P=[]
        for i,x,y,m in F:
            if X+m.width+2>W: X=0; Y+=H+2; H=0
            P.append((i,x,y,m,X,Y)); X+=m.width+2; H=max(H,m.height)
        S=Image.new('RGBA',(W,Y+H)); M={}
        for i,x,y,m,X,Y in P: S.paste(m,(X,Y)); M[i]=[X,Y,m.width,m.height,x,y]
        a=np.array(S); a[a[:,:,3]==0]=0; S=Image.fromarray(a); S.save(f'{A}hd/{nm}.webp',quality={'idle':72,'walk':66}.get(st,50),alpha_quality={'idle':80,'walk':80}.get(st,60),method=6); n=max(M)+1; J[nm]=[k,[M.get(i,[0,0,0,0,0,0]) for i in range(n)]]; z=os.path.getsize(f'{A}hd/{nm}.webp'); tot+=z; print(nm,S.size,z//1024,'KB')
    json.dump(J,open(A+'hd.json','w'),separators=(',',':')); print(len(J),tot//1024,'KB json',os.path.getsize(A+'hd.json')//1024)
up() if mode=='up' else pack()
