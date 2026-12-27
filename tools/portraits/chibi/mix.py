# ชุดผสม: หัวจากแผ่นหนึ่ง ตัวจากอีกแผ่น ย้อมผม ผิว ตา โลหะ และผ้าสีเข้มใหม่ ใช้เติมให้ครบระหว่างรอภาพวาดจริง
import sys; from atlas4 import *
def lum(q): return q[:,:,2]*.3+q[:,:,1]*.59+q[:,:,0]*.11
def ramp(L,R):
    xs=[r[0] for r in R]; return np.dstack([np.interp(L,xs,[r[1][c] for r in R]) for c in (2,1,0)])
def lay(q,m,t): m=np.clip(m,0,1)[:,:,None]; q[:,:,:3]=q[:,:,:3]*(1-m)+t*m
soft=lambda m,s=.8: cv2.GaussianBlur(m.astype('float32'),(0,0),s)
def hsv(q): return cv2.cvtColor(q[:,:,:3].clip(0,255).astype('uint8'),cv2.COLOR_BGR2HSV).astype('float32')
def hair(q,R):
    b,g,r=q[:,:,0],q[:,:,1],q[:,:,2]; L=lum(q); m=(q[:,:,3]>90)&(r>g*1.08)&(g>=b*.98)&(r-b>12)&(r-b<82)&(r<172)&(L>18)&(b/np.maximum(r,1)>.30)&(b/np.maximum(r,1)<.78)
    m=cv2.morphologyEx(m.astype('uint8'),cv2.MORPH_OPEN,np.ones((3,3))); n,l,s,_=cv2.connectedComponentsWithStats(m); keep=np.isin(l,[i for i in range(1,n) if s[i][4]>260]); keep=cv2.dilate(keep.astype('uint8'),np.ones((3,3)))&(q[:,:,3]>60)&(r<185)&(r-b<95); lay(q,soft(keep),ramp(L,R))
def skin(q,sk,to):
    b,g,r=q[:,:,0],q[:,:,1],q[:,:,2]; br,gr=b/np.maximum(r,1),g/np.maximum(r,1); m=(r>135)&(br>.52)&(br<.80)&(gr>.70)&(gr<.918)&(gr-br>.045); m=cv2.morphologyEx(m.astype('uint8'),cv2.MORPH_CLOSE,np.ones((3,3))); k=lum(q)/ (sk@np.array([.11,.59,.3])); lay(q,soft(m),np.dstack([k**1.12*to[2],k**1.06*to[1],k*to[0]]))
def eyes(q,pv,f,c):
    m=np.zeros(q.shape[:2],'float32')
    for i in (0,2): cv2.ellipse(m,(int(pv[0]+f[i]),int(pv[1]+f[i+1]+1)),(14 if i==0 else 11,18),0,0,360,1,-1)
    b,g,r=q[:,:,0],q[:,:,1],q[:,:,2]; L=lum(q); w=m*((r-b>14)&(L<205)); lay(q,soft(w),ramp(L,[(0,(12,10,16)),(40,tuple(v*.28 for v in c)),(110,c),(200,tuple(min(255,v*1.5+40) for v in c))]))
def hue(q,lo,hi,smin,vmin,to,st=1,vt=1,smax=256):
    # ย้ายช่วงสี (องศา OpenCV 0–180) ไปสีใหม่ คงแสงเงาเดิม
    H=hsv(q); h=H[:,:,0]; m=((h>=lo)&(h<=hi)) if lo<=hi else ((h>=lo)|(h<=hi)); m=m&(H[:,:,1]>=smin)&(H[:,:,1]<smax)&(H[:,:,2]>=vmin)&(q[:,:,3]>40); T=H.copy(); T[:,:,0]=to; T[:,:,1]=np.clip(H[:,:,1]*st,0,255); T[:,:,2]=np.clip(H[:,:,2]*vt,0,255); lay(q,soft(m),cv2.cvtColor(T.astype('uint8'),cv2.COLOR_HSV2BGR).astype('float32'))
def dark(q,c):
    # หนังหรือเกล็ดสีดำ → สี c
    b,g,r=q[:,:,0],q[:,:,1],q[:,:,2]; L=lum(q); m=(np.maximum(np.maximum(r,g),b)-np.minimum(np.minimum(r,g),b)<34)&(L>22)&(L<120)&(q[:,:,3]>60); lay(q,soft(m),ramp(L,[(0,(8,6,8)),(35,tuple(v*.32 for v in c)),(80,c),(150,tuple(min(255,v*1.7+20) for v in c))]))
HAIR=dict(black=[(0,(10,8,10)),(40,(34,30,34)),(75,(76,68,74)),(130,(158,146,154))],blonde=[(0,(60,34,12)),(30,(150,98,34)),(62,(226,172,78)),(120,(255,232,158))],white=[(0,(70,66,80)),(30,(150,148,166)),(62,(222,222,232)),(120,(255,255,255))],lilac=[(0,(52,34,78)),(30,(122,92,168)),(62,(190,160,226)),(120,(238,222,255))],ginger=[(0,(58,20,8)),(30,(142,56,18)),(62,(214,98,34)),(120,(255,176,96))],teal=[(0,(8,40,46)),(30,(20,98,104)),(62,(54,164,160)),(120,(170,236,220))])
def build(n):
    d=MIX[n]; A=cut(d['head']); B=cut(d['body']); C=cut(d['prop']) if d.get('prop') else B; O={k:A[k] for k in ('h0','hb','h1','h2','hx')}; O['f']=A['f']; O['sk']=A['sk']
    for k in O:
        if k[0]!='h': continue
        q,t=O[k]; 
        if d.get('hair'): hair(q,HAIR[d['hair']])
        for h in d.get('hh',[]): hue(q,*h)
        if d.get('skin'): skin(q,A['sk'],d['skin'])
        if d.get('eye') and k in ('h0',): eyes(q,t,A['f'],d['eye'])
        if d.get('hd'): dark(q,d['hd'])
    if d.get('skin'): O['sk']=np.array(d['skin'][::-1],'float32')
    for k in ('body','arm','leg','leg2','cape'):
        q,t=O.setdefault(k,B[k]); 
        if d.get('skin'): skin(q,B['sk'],d['skin'])
        for h in d.get('bh',[]): hue(q,*h)
        if d.get('bd'): dark(q,d['bd'])
    if d.get('prop'):
        O['prop']=C['prop']; 
        for h in d.get('ph',[]): hue(O['prop'][0],*h)
        if d.get('pd'): dark(O['prop'][0],d['pd'])
    O['_']=B['_']; O['keep']=1; return O
GOLD=(12,32,70,60)
MIX=dict(
 captain=dict(head='bard',hair='black',skin=(150,98,66),eye=(70,170,120),hh=[(165,9,150,20,112,.75,.62)],body='rogue',bd=(122,74,44),bh=[(0,180,0,120,22,1,1,40)],prop='rogue',ph=[(0,180,0,120,22,1,1,40)]),
 sun=dict(head='griffin',hair='white',skin=(142,92,60),eye=(150,96,30),body='magem',bh=[(165,12,90,20,13,1.05,1.25)],prop='healer'),
 ronin=dict(head='dragon',hair='black',eye=(120,130,150),hd=(150,30,38),body='dragon',bd=(150,30,38),prop='rogue'),
 dancer=dict(head='phoenix',hair='ginger',skin=(226,164,116),eye=(60,180,150),hh=[(165,8,110,20,140,.8,1)],body='magef',bh=[(150,14,40,60,140,1.2,.95)],prop=None),
 rose=dict(head='healer',hair='blonde',eye=(80,130,225),hh=[GOLD+(172,.55,1.05)],body='phoenix',bh=[(165,8,110,20,168,.62,1.25),GOLD+(172,.5,1.05)],prop='frost'),
 star=dict(head='magef',hair='lilac',eye=(150,96,220),hh=[(150,178,40,60,125,1,1)],body='moon',prop='healer'))
if __name__=='__main__':
    old=json.load(open('atlas.json'))
    for n in sys.argv[1:] or MIX: old[n]=pack(n,build(n),True)
    json.dump(old,open('atlas.json','w'),separators=(',',':'))
