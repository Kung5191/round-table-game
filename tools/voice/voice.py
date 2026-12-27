# เสียงเล่าภาษาไทย + ทำให้ลึกลับ: พูดช้า ทุ้ม ก้อง มีเสียงกระซิบซ้อน
import numpy as np,warnings; warnings.filterwarnings('ignore')
from scipy.signal import resample_poly,fftconvolve,butter,sosfilt,stft,istft
from pythaitts import TTS
SR=24000; M=TTS(pretrained='makham_paradee').model
def raw(parts,speed,gap):
    o=[]
    for p in parts:
        if isinstance(p,(int,float)): o.append(np.zeros(int(p*SR),'float32')); continue
        M.speed=speed; a=M.generate(p); i=np.where(abs(a)>.012)[0]; a=a[max(0,i[0]-600):i[-1]+1800]; o+= [a,np.zeros(int(gap*SR),'float32')]
    return np.concatenate(o)
def down(a,st): # ลดเสียงด้วยการเล่นช้าลง (โทนใหญ่ขึ้นเหมือนตัวใหญ่ขึ้น)
    r=2**(-st/12); n=1000; return resample_poly(a,n,int(round(n*r))).astype('float32')
def hush(a): # เสียงกระซิบ: เก็บรูปปาก แต่เปลี่ยนเสียงสายเสียงเป็นลมหายใจ
    f,t,Z=stft(a,SR,nperseg=512,noverlap=384); from scipy.ndimage import gaussian_filter1d as g; E=np.exp(g(np.log(abs(Z)+1e-5),7,axis=0)); r=np.random.default_rng(3); N=np.exp(2j*np.pi*r.random(Z.shape)); w=np.clip(f/900,.12,1)[:,None]; _,x=istft(E*N*w,SR,nperseg=512,noverlap=384); x=x[:len(a)]; return np.pad(x,(0,len(a)-len(x))).astype('float32')
def ir(sec,lp,seed): r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; x=r.standard_normal(n)*np.exp(-t*6.9/sec); x[:int(.018*SR)]=0; return sosfilt(butter(2,[180,lp],'bp',fs=SR,output='sos'),x)/9
def norm(a,p=.9): return a*(p/max(1e-6,abs(a).max()))
def eq(a,lo=90): return sosfilt(butter(2,lo,'hp',fs=SR,output='sos'),a).astype('float32')
def comp(a): e=np.sqrt(fftconvolve(a**2,np.ones(720)/720,'same').clip(0)+1e-7); return a*(.16/np.maximum(e,.05))**.45
def style(parts,k):
    st,sp,wh,wet,sec,gap=dict(A=(2.6,1.02,.16,.17,1.7,.34),B=(1.2,.96,.62,.22,1.5,.42),C=(4.6,1.12,.22,.26,2.6,.40))[k]
    a=raw(parts,sp,gap); v=down(a,st); 
    if k=='C': b=down(raw(parts,sp*.74*1.0,gap*.8),4.6+7) ; n=min(len(v),len(b)); 
    x=norm(comp(eq(v)))*(1 if k!='B' else .62)+norm(comp(hush(v)))*wh
    if k=='C': # ซ้อนเสียงต่ำหนึ่งช่วงใต้เสียงหลัก (เลื่อนความถี่ลงโดยเวลาเท่าเดิม)
        f,t,Z=stft(v,SR,nperseg=2048,noverlap=1536); Y=np.zeros_like(Z); m=Z.shape[0]; idx=(np.arange(m)*.5).round().astype(int); np.add.at(Y,idx,Z); _,y=istft(Y,SR,nperseg=2048,noverlap=1536); y=np.pad(y[:len(v)],(0,max(0,len(v)-len(y)))); x=x+.4*norm(y)
    x=np.concatenate([x,np.zeros(int(sec*SR*.8))]); w=fftconvolve(x,ir(sec,3600,5))[:len(x)]; return norm(x*(1-wet*.5)+norm(w)*wet*1.6,.86).astype('float32')
NAMES={'ทายถูก':'tʰaːj˧.tʰuːk̚˨˩','ทายผิด':'tʰaːj˧.pʰit̚˨˩','เมอร์ลิน':'mɤː˧.lin˧','มอร์กานา':'mɔː˧.kaː˧.naː˧','กวินิเวียร์':'kwiʔ˦˥.niʔ˦˥.wia̯˧','แอคโคลอน':'ʔɛːk̚˦˥.kʰoː˧.lɔːn˧','เพอร์ซิวัล':'pʰɤː˧.siʔ˦˥.wan˧','ทายตัว':'tʰaːj˧.tua̯˧','เอกเตอร์':'ʔeːk̚˦˥.tɤː˥˩','การ์กอยล์':'kaː˧.kɔːj˧','แลนสล็อต':'lɛːn˧.sa˨˩.lɔt̚˨˩','เบดิเวียร์':'beː˧.diʔ˨˩.wia̯˧'}
M.set_custom_dict({k:'/'+v+'/' for k,v in NAMES.items()})
