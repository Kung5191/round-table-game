# สร้างเสียงเล่าทุกบท + ตารางเวลา: python make.py lines.json <โฟลเดอร์ voice> <แบบเสียง A|B|C> [new]
# new = ทำเฉพาะบทที่ยังไม่มีไฟล์ (บทที่แก้ข้อความ ให้ลบไฟล์ mp3 เดิมก่อน)
import sys,json,os,re,subprocess
from voice import *
import soundfile as sf
P=dict(A=(2.6,1.02,.16,.17,1.7,.30),B=(1.2,.96,.62,.22,1.5,.36),C=(4.6,1.12,.22,.26,2.4,.34),
    T=(2.0,1.0,.05,.07,.8,.24)) # T = เสียงสอนเล่น: คนเดียวกัน แต่พูดชัดและก้องน้อยลง
TEACH=re.compile(r'^(c-|h\d|t\d)')
def chant(parts,k):
    st,sp,wh,wet,sec,gap=P[k]; r=2**(-st/12); xs=[];at=[];pos=0.0; pre=.05
    M.speed=sp
    for p in parts:
        a=M.generate(p); i=np.where(abs(a)>.012)[0]; a=a[max(0,i[0]-500):i[-1]+1500]; at.append(round(pos/r+pre,2)); g=np.zeros(int(gap*SR),'float32'); xs+=[a,g]; pos+=(len(a)+len(g))/SR
    v=down(np.concatenate([np.zeros(int(pre*r*SR),'float32')]+xs),st); x=norm(comp(eq(v)))*(1 if k!='B' else .62)+norm(comp(hush(v)))*wh
    if k=='C':
        f,t,Z=stft(v,SR,nperseg=2048,noverlap=1536); Y=np.zeros_like(Z); idx=(np.arange(Z.shape[0])*.5).round().astype(int); np.add.at(Y,idx,Z); _,y=istft(Y,SR,nperseg=2048,noverlap=1536); y=np.pad(y[:len(v)],(0,max(0,len(v)-len(y)))); x=x+.4*norm(y)
    talk=len(x)/SR-gap*.6; x=np.concatenate([x,np.zeros(int(sec*SR*.55))]); w=fftconvolve(x,ir(sec,3600,5))[:len(x)]; x=x*(1-wet*.5)+norm(w)*wet*1.6; f=int(.25*SR); x[-f:]*=np.linspace(1,0,f); return norm(x,.86).astype('float32'),at,round(talk,2)
if __name__=='__main__':
    L=json.load(open(sys.argv[1])); O=sys.argv[2]; k=sys.argv[3]; os.makedirs(O,exist_ok=True); T={}; new=len(sys.argv)>4
    if new: T={k:v for k,v in json.loads(re.search(r'= (\{.*\});',open(f'{O}/t.js',encoding='utf8').read()).group(1)).items() if k in L and os.path.exists(f'{O}/{k}.mp3')}
    for f in os.listdir(O):
        if f.endswith('.mp3') and f[:-4] not in T: os.remove(f'{O}/{f}')
    for n,parts in L.items():
        if n in T: continue
        x,at,d=chant(parts,'T' if TEACH.match(n) else k); sf.write('/tmp/tts/o.wav',x,SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/tts/o.wav','-ac','1','-c:a','libmp3lame','-b:a','48k','-write_xing','0','-id3v2_version','0',f'{O}/{n}.mp3'],check=True); T[n]=[d,at]
    open(f'{O}/t.js','w',encoding='utf8').write('// สร้างอัตโนมัติจาก tools/voice: ความยาวเสียงเล่า และวินาทีที่แต่ละวรรคเริ่ม\nconst VOICE_T = '+json.dumps(T,separators=(',',':'))+';\n')
    print(len(T),'บท',round(sum(v[0] for v in T.values())),'วินาที',sum(os.path.getsize(f'{O}/{f}') for f in os.listdir(O))//1024,'KB'); print({k:v for k,v in T.items() if k[0] in 'sd'})
