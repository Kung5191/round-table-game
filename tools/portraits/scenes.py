"""สร้างภาพและแผนที่การขยับของฉากภารกิจ 10 ฉาก
ใช้: python3 scenes.py <โฟลเดอร์ภาพต้นฉบับ 3:2 ชื่อ light.png bridge.png ...> <model-small.onnx ของ MiDaS v2.1> <โฟลเดอร์ public>
ต้องมี: opencv-python numpy pillow onnxruntime   โมเดล: https://github.com/isl-org/MiDaS/releases/tag/v2_1
แผนที่ (q-<ฉาก>-m.webp): แดง=ใกล้ไกล เขียว=ผิวน้ำหรือผ้าที่พลิ้ว น้ำเงิน=แสงไฟ
ทำเสร็จแล้วให้รัน layers.py ต่อ เพื่อแยกสิ่งของที่ขยับได้ออกจากฉากหลัง"""
import sys,cv2,numpy as np,onnxruntime as ort
from PIL import Image
SRC,MODEL,OUT=sys.argv[1:4]
net=ort.InferenceSession(MODEL,providers=['CPUExecutionProvider'])
def depth(n):
    im=(cv2.imread(f'{SRC}/{n}.png')[:,:,::-1].astype('float32')/255)**.6 # ภาพมืด ยกแสงให้โมเดลเห็นรูปทรง
    x=(cv2.resize(im,(256,256),interpolation=cv2.INTER_AREA)-[.485,.456,.406])/[.229,.224,.225]
    d=net.run(None,{net.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('float32')})[0][0]
    lo,hi=np.percentile(d,1),np.percentile(d,99); d=cv2.resize(np.clip((d-lo)/(hi-lo),0,1),(600,400),interpolation=cv2.INTER_CUBIC)
    g=cv2.resize(cv2.cvtColor((im*255).astype('uint8'),cv2.COLOR_RGB2GRAY),(600,400)).astype('float32')/255
    def gf(I,p,r,e):
        b=lambda a:cv2.blur(a,(r,r)); mI,mp=b(I),b(p); a=(b(I*p)-mI*mp)/(b(I*I)-mI*mI+e); c=mp-a*mI; return b(a)*I+b(c)
    return np.clip(gf(g,d.astype('float32'),15,1e-3),0,1).astype('float32')
N='light bridge letter forest tunnel bell dragon gate throne lake'.split()
W,H=768,512
Y,X=np.mgrid[0:H,0:W].astype('float32'); X/=W; Y/=H
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def poly(p,b=9):
    m=np.zeros((H,W),'float32'); cv2.fillPoly(m,[(np.array(p)*[W,H]).astype('int32')],1.); return cv2.GaussianBlur(m,(0,0),b/2) if b else m
blob=lambda x,y,rx,ry,k=.25:1-ss(1-k,1+k,np.sqrt(((X-x)/rx)**2+((Y-y)/ry)**2))
GLOW={'light':(.62,.95),'bridge':(.5,.8),'letter':(.6,.92),'forest':(.5,.85),'tunnel':(.55,.88),'bell':(.55,.88),'dragon':(.55,.9),'gate':(.5,.85),'throne':(.5,.85),'lake':(.62,.92)}
def build(n):
    im=cv2.imread(f'{SRC}/{n}.png').astype('float32')/255; sm=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA); b,g,r=[sm[:,:,i] for i in range(3)]; v=sm.max(2); sat=v-sm.min(2)
    d=cv2.resize(depth(n),(W,H))
    if n=='bridge':
        arch=poly([(.23,.95),(.27,.72),(.36,.56),(.5,.5),(.64,.56),(.73,.72),(.79,.95),(.79,1),(.23,1)]); d=d*(1-arch)+.12*arch; d=np.maximum(d,.62*poly([(0,.4),(1,.4),(1,.52),(0,.52)])); d*=1-.75*poly([(.33,0),(.75,0),(.75,.36),(.33,.36)],40)
    if n=='gate': d=.05+.5*poly([(.12,1),(.12,.33),(.2,.1),(.36,.1),(.36,.22),(.64,.22),(.64,.1),(.8,.1),(.88,.33),(.88,1)],14)*(1-ss(.62,.72,Y))+.95*ss(.6,.85,Y)
    if n=='throne': d*=1-.8*blob(.5,.25,.14,.24); d=np.maximum(d,.5*blob(.5,.52,.07,.2))
    if n=='lake': d=np.maximum(d,.55*blob(.5,.5,.03,.32))
    d=cv2.GaussianBlur(np.clip(d,0,1),(0,0),3)
    lo,hi=GLOW[n]; warm=ss(.12,.32,r-b); cool=ss(.1,.3,np.minimum(b,g)-r)
    e=ss(lo,hi,v)*np.maximum(warm,cool*.9)
    if n=='light': e=np.maximum(e,blob(.57,.075,.03,.07)); e=np.maximum(e*(Y<.38),e*blob(.67,.56,.06,.16)); beam=poly([(.54,.05),(.54,.14),(.05,.3),(.05,.07)],16)*ss(.1,.3,r-b); e=np.maximum(e,beam*.85)
    if n=='forest': ray=poly([(.49,0),(.56,0),(.6,.5),(.45,.5)],30); e=np.maximum(e,ray*.5*ss(.25,.6,v))
    if n=='tunnel': e=np.maximum(e,blob(.5,.56,.09,.16,.6)*.6*ss(.3,.7,v))
    if n=='bell': e=np.maximum(e*(Y>.42),.5*blob(.815,.17,.06,.1)*ss(.4,.8,v))
    if n=='throne': e=np.maximum(e,blob(.5,.25,.115,.17)*ss(.3,.7,v)*.8)
    if n=='letter': e=np.maximum(e*(X<.33),ss(.5,.85,v)*blob(.56,.1,.1,.14)*.5)
    if n=='lake': e=np.maximum(e*blob(.5,.62,.1,.45,.5),blob(.5,.45,.012,.17,.5)); e=np.maximum(e,.5*ss(.6,.9,v)*(Y>.6))
    if n=='gate': e=np.maximum(e*(1-.8*ss(.1,.35,.3-np.abs(Y-.17))*(np.abs(X-.5)>.36)),0)
    if n=='gate': e=np.maximum(e,.3*poly([(.4405,.665),(.4405,.43),(.46,.362),(.50,.342),(.54,.362),(.5605,.43),(.5605,.665)],4))
    e=np.clip(cv2.GaussianBlur(e.astype('float32'),(0,0),1.6),0,1)
    w=np.zeros((H,W),'float32')
    if n=='light': w=ss(.46,.56,Y)*(1-poly([(.30,1.02),(.345,.88),(.40,.65),(.47,.42),(.52,.38),(.62,.4),(.73,.5),(.82,.6),(.9,.73),(.93,.79),(.82,.8),(.79,.84),(.87,1.02)],10))
    if n=='light': w=w*(1-.9*poly([(.17,.80),(.205,.75),(.21,.63),(.28,.60),(.33,.72),(.325,.90),(.25,.915),(.19,.89)],14))
    if n=='tunnel': w=poly([(0,.83),(.3,.755),(.43,.735),(.57,.735),(.7,.755),(1,.83),(1,1.02),(0,1.02)],16)
    if n=='lake': w=poly([(0,.72),(.22,.64),(.5,.585),(.8,.605),(1,.68),(1,1.02),(0,1.02)],14)*(1-.9*poly([(.735,.56),(.74,.67),(.8,.7),(.96,.7),(.97,.54),(.9,.62),(.78,.62)],8))
    if n=='throne': w=sum(poly(q,8)*ss(a,b,Y) for q,a,b in (([(.135,0),(.212,0),(.196,.47),(.115,.47)],.05,.5),([(.265,.13),(.33,.2),(.325,.52),(.27,.52)],.15,.5),([(.785,0),(.865,0),(.885,.5),(.805,.5)],.05,.5),([(.675,.2),(.735,.13),(.735,.52),(.675,.52)],.15,.5)))
    out=np.dstack([e,np.clip(w,0,1),d]); return (out*255+.5).astype('uint8') # BGR
for n in N:
    im=Image.open(f'{SRC}/{n}.png').convert('RGB')
    im.resize((1800,1200),Image.LANCZOS).save(f'{OUT}/live/q-{n}.webp',quality=80,method=6); im.resize((840,560),Image.LANCZOS).save(f'{OUT}/story/q-{n}.webp',quality=78,method=6)
    Image.fromarray(build(n)[:,:,::-1]).resize((512,512),Image.LANCZOS).save(f'{OUT}/live/q-{n}-m.webp',quality=88,method=6); print(n)
