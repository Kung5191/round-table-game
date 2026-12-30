# ตัดคีย์เฟรมสัตว์เทพ 6 ท่า ลงแผ่น map/kb-<ชื่อ>.webp ทุกช่องวางจุดยึดตรงกัน
import numpy as np,cv2,os,sys,json
from PIL import Image
from scipy import ndimage as ND
OUT='/home/claude/round-table-game/public/map/'
# ขอบช่อง (x0,y0,x1,y1) และจุดยึด (กลางลำตัว, พื้น) ของแต่ละท่า ในพิกัดภาพต้นฉบับ
B=725; b=395
S={
'dragon':dict(th=46,H=470,c=[(0,0,800,B),(806,0,1621,B),(1622,0,2576,B),(0,B,866,1449),(868,B,1852,1449),(1854,B,2576,1449)],a=[(470,668),(1264,668),(2130,668),(420,1376),(1220,1376),(2160,1376)]),
'phoenix':dict(th=60,H=470,c=[(0,0,840,720),(850,0,1690,720),(1690,0,2576,720),(0,720,780,1449),(790,720,1720,1449),(1722,720,2576,1449)],a=[(470,690),(1290,690),(2200,800),(440,1410),(1310,1410),(2190,1410)]),
'fox':dict(th=92,H=430,c=[(0,0,450,392),(452,0,860,392),(862,0,1344,392),(0,b,428,756),(432,b,926,756),(928,b,1344,756)],a=[(232,362),(690,362),(1130,372),(250,716),(676,716),(1150,716)]),
'cdragon':dict(th=46,H=360,c=[(0,0,440,392),(462,0,900,392),(920,0,1344,392),(0,b,456,756),(470,b,900,756),(920,b,1344,756)],a=[(232,356),(690,356),(1120,356),(220,716),(680,716),(1110,700)]),
'cphoenix':dict(th=60,H=360,c=[(0,0,430,384),(470,0,900,384),(930,0,1344,384),(0,386,446,756),(480,386,900,756),(920,386,1344,756)],a=[(240,360),(690,360),(1130,360),(248,722),(700,722),(1110,706)]),
'cfox':dict(th=92,H=360,c=[(0,0,430,392),(470,0,880,392),(900,0,1344,392),(0,b,446,756),(452,b,900,756),(920,b,1344,756)],a=[(250,360),(690,360),(1120,360),(250,720),(690,720),(1110,708)]),
'egg':dict(th=30,H=400,c=[(0,0,440,376),(442,0,886,376),(888,0,1344,376),(0,378,440,756),(442,378,890,756),(892,378,1344,756)],a=[(231,360),(671,360),(1109,360),(231,722),(671,722),(1109,722)]),
}
def matte(k,a,i,th,sc):
    L=a.max(2); dk=ND.binary_opening(L<11,iterations=1); lab,n=ND.label(dk); ar=ND.sum(dk,lab,range(1,n+1)); bd=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}; K=np.zeros(n+1,bool); K[1:]=ar>260*sc; K[list(bd)]=True; out=K[lab]
    T0=np.full(L.shape,float(th))
    if k=='egg': T0[:int(188*sc)]=84
    if i==5 and k in('cdragon','cphoenix','cfox','dragon'): T0[:]=max(th,{'cdragon':84,'cphoenix':96,'cfox':104,'dragon':64}[k])
    if k=='dragon' and i==2: T0[:]=66
    core=ND.binary_closing(L>T0,iterations=int(3*sc)+1); l2,m=ND.label(core); z=ND.sum(core,l2,range(1,m+1)); g=np.zeros(m+1,bool); g[1:]=z>2600*sc*sc; body=ND.binary_opening(g[l2]&~out,iterations=int(3*sc))
    h=ND.binary_fill_holes(body)&~body; l3,n3=ND.label(h)
    if n3: s3=ND.sum(h,l3,range(1,n3+1)); mL=np.asarray(ND.mean(L,l3,range(1,n3+1))); q=np.zeros(n3+1,bool); q[1:]=(s3<700*sc*sc)|(mL>(60 if 'fox' in k else 40)); body|=q[l3]&~out
    if k=='egg' and i==4: # แสงแฉกเป็นแสงล้วน ทึบเฉพาะรังกับเปลือกล่าง
        Y=np.arange(L.shape[0])[:,None]; body&=(Y>172*sc)|(L>235)
    if k=='egg' and i==5: body&=(np.arange(L.shape[0])[:,None]>140*sc)
    if k=='dragon' and i==2: body=ND.binary_opening(body,iterations=6)
    if k=='fox' and i in(4,5): body=ND.binary_opening(body,iterations=int(5*sc))
    if k=='dragon' and i==4: # เปลวไฟเป็นแสง
        X=np.arange(L.shape[1])[None,:]; body&=(X<int(760*sc/1.0) if False else X<760)
    s=cv2.GaussianBlur(body.astype('float32'),(0,0),.8); soft=np.clip((L-9)/150,0,1)**.85; e=np.ones(L.shape,'float32'); nn=int(14*sc)+4; r=np.linspace(0,1,nn); e[:nn]*=r[:,None]; e[-nn:]*=r[::-1,None]; e[:,:nn]*=r; e[:,-nn:]*=r[::-1]
    A=np.maximum(s,soft*e); un=np.clip(a/np.maximum(soft,.06)[...,None],0,255); return np.dstack([np.clip(a*s[...,None]+un*(1-s[...,None]),0,255),A*255]).astype('float32'),body
def sheet(k):
    d=S[k]; im=np.asarray(Image.open(f'{k}.png').convert('RGB')).astype('float32'); sc=1.0 if im.shape[1]<2000 else 1.6; F=[]
    for i,((x0,y0,x1,y1),(ax,ay)) in enumerate(zip(d['c'],d['a'])): f,bd=matte(k,im[y0:y1,x0:x1],i,d['th'],sc); F.append([f,bd,ax-x0,ay-y0])
    # จัดท่ายืนรอสองท่าให้ซ้อนกันพอดี (ดูจากขาและลำตัวล่าง)
    if k!='egg':
        P=[]
        for f,bd,ax,ay in F[:2]:
            g=cv2.cvtColor(np.clip(f[...,:3],0,255).astype('uint8'),cv2.COLOR_RGB2GRAY).astype('float32')*bd; q=np.zeros((900,1100),'float32'); X0=int(550-ax); Y0=int(700-ay); h,w=g.shape; sx,sy=max(0,-X0),max(0,-Y0); tx,ty=max(0,X0),max(0,Y0); ww,hh=min(w-sx,1100-tx),min(h-sy,900-ty); q[ty:ty+hh,tx:tx+ww]=g[sy:sy+hh,sx:sx+ww]; P.append(q)
        lo=slice(int(700-110*sc),int(700+14*sc)) if k!='phoenix' else slice(300,560); (dx,dy),rs=cv2.phaseCorrelate(P[0][lo],P[1][lo]); 
        if abs(dx)<60*sc and abs(dy)<20*sc: F[1][2]+=dx; F[1][3]+=dy
        print(k,'align',round(dx,1),round(dy,1),round(rs,2))
    v=lambda f:np.nonzero(f[...,3]>36); L=max(ax-v(f)[1].min() for f,_,ax,_ in F); R=max(v(f)[1].max()-ax for f,_,ax,_ in F); T=max(ay-v(f)[0].min() for f,_,_,ay in F); D=max(6,max(v(f)[0].max()-ay for f,_,_,ay in F)); half=int(max(L,R)+4); cw,ch=2*half,int(T+D+8); s=d['H']/ch; w,h=int(cw*s),d['H']; O=Image.new('RGBA',(w*3,h*2)); 
    for i,(f,_,ax,ay) in enumerate(F):
        q=np.zeros((ch,cw,4),'float32'); X0=int(round(half-ax)); Y0=int(round(T+4-ay)); H0,W0=f.shape[:2]; sx,sy=max(0,-X0),max(0,-Y0); tx,ty=max(0,X0),max(0,Y0); ww,hh=min(W0-sx,cw-tx),min(H0-sy,ch-ty); q[ty:ty+hh,tx:tx+ww]=f[sy:sy+hh,sx:sx+ww]; al=q[...,3:]/255; q[...,:3]*=al; r=cv2.resize(q,(w,h),interpolation=cv2.INTER_AREA); z=r[...,3:]/255; r[...,:3]=np.where(z>.004,r[...,:3]/np.maximum(z,.004),0); O.paste(Image.fromarray(np.clip(r,0,255).astype('uint8')),(i%3*w,i//3*h))
    O.save(OUT+f'kb-{k}.webp',quality=84,method=6,alpha_quality=88); a=np.asarray(O.crop((0,0,w,h)))[...,3]; ys,xs=np.nonzero(a>90); M=[w,h,round((D+4)*s/h,4),round(ys.min()/h,3),round(xs.min()/w,3),round(xs.max()/w,3)]; print(k,M,os.path.getsize(OUT+f'kb-{k}.webp')//1024,'KB',flush=True); return M
if __name__=='__main__':
    J=json.load(open('meta.json')) if os.path.exists('meta.json') else {}
    for k in sys.argv[1:] or S: J[k]=sheet(k)
    json.dump(J,open('meta.json','w'))
    W=0; rows=[]
    for k in sys.argv[1:] or S:
        m=Image.open(OUT+f'kb-{k}.webp').convert('RGBA'); w,h=m.width//3,m.height//2; r=Image.new('RGBA',(w*6,h),(96,70,60,255)); [r.alpha_composite(m.crop((i%3*w,i//3*h,i%3*w+w,i//3*h+h)),(i*w,0)) for i in range(6)]; t=1500/r.width; rows.append(r.convert('RGB').resize((1500,int(h*t))))
    o=Image.new('RGB',(1500,sum(r.height for r in rows))); y=0
    for r in rows: o.paste(r,(0,y)); y+=r.height
    o.save('/tmp/kbv.png'); print(o.size)
