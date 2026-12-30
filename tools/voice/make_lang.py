# เสียงเล่าภาษาอังกฤษและจีน (Kokoro v1.0): python make_lang.py <en|zh> lines.json <โฟลเดอร์ voice/en> <โฟลเดอร์โมเดล> [เฉพาะรหัส,คั่นด้วยจุลภาค]
# ไม่แตะไฟล์เสียงไทยใน voice/ ซึ่งเจ้าของเกมทำเอง
import sys,json,os,re,subprocess,warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
from scipy.signal import resample_poly,fftconvolve,butter,sosfilt
from kokoro_onnx import Kokoro
SR=24000; l,src,O,MD=sys.argv[1:5]; only=set(sys.argv[5].split(',')) if len(sys.argv)>5 else None
K=Kokoro(f'{MD}/en.onnx',f'{MD}/en.bin'); os.makedirs(O,exist_ok=True)
if l=='zh':
    from misaki import zh; G=zh.ZHG2P()
def say(t):
    if l=='en': a,_=K.create(t if re.search(r'[.!?]$',t) else t+'.',voice='bm_george',speed=.95,lang='en-gb')
    else:
        p=G(t if re.search(r'[。！？]$',t) else t+'。'); p=p[0] if isinstance(p,tuple) else p; p=p.translate(str.maketrans('，。！？、：；',',.!?,:;')); a,_=K.create(p,voice='zm_yunjian',speed=.95,is_phonemes=True)
    i=np.where(abs(a)>.012)[0]; return a[max(0,i[0]-400):i[-1]+1400].astype('float32')
def down(a,st): r=2**(-st/12); return resample_poly(a,1000,int(round(1000*r))).astype('float32')
def ir(sec,lp,seed): r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; x=r.standard_normal(n)*np.exp(-t*6.9/sec); x[:int(.018*SR)]=0; return sosfilt(butter(2,[180,lp],'bp',fs=SR,output='sos'),x)/9
norm=lambda a,p=.9: a*(p/max(1e-6,abs(a).max()))
TEACH=re.compile(r'^(c-|h\d|t\d)'); L=json.load(open(src)); T={}
P=f'{O}/t.js'
if only and os.path.exists(P): T=json.loads(re.search(r'= (\{.*\});',open(P,encoding='utf8').read()).group(1))
for n,parts in L.items():
    if n in ('i0','s8') or (only and n not in only): continue
    t=bool(TEACH.match(n)); wet,sec,st,gap=(.05,.7,.4,.22) if t else (.15,1.5,1.1,.3); r=2**(-st/12); xs=[np.zeros(int(.05*SR),'float32')]; at=[]; pos=.05
    for p in parts: a=down(say(p),st); at.append(round(pos,2)); xs+=[a,np.zeros(int(gap*SR),'float32')]; pos+=len(a)/SR+gap
    x=norm(sosfilt(butter(2,80,'hp',fs=SR,output='sos'),np.concatenate(xs))); d=round(len(x)/SR-gap*.6,2); x=np.concatenate([x,np.zeros(int(sec*SR*.5))]); w=fftconvolve(x,ir(sec,3600,5))[:len(x)]; x=x*(1-wet*.5)+norm(w)*wet*1.5; f=int(.25*SR); x[-f:]*=np.linspace(1,0,f)
    sf.write(f'/tmp/_{l}.wav',norm(x,.86).astype('float32'),SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'/tmp/_{l}.wav','-af','loudnorm=I=-17.5:TP=-1.2:LRA=11','-ar','24000','-ac','1','-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0',f'{O}/{n}.mp3'],check=True); T[n]=[d,at]
    open(P,'w',encoding='utf8').write('// สร้างอัตโนมัติจาก tools/voice/make_lang.py\nconst VOICE_T = '+json.dumps(T,separators=(',',':'))+';\n')
print(len(T),round(sum(v[0] for v in T.values())),'s',sum(os.path.getsize(f'{O}/{f}') for f in os.listdir(O))//1024,'KB')
