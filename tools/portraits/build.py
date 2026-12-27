# สร้างภาพและแผนที่การขยับของตัวละครใหม่: python3 tools/portraits/build.py <โฟลเดอร์ภาพต้นฉบับ> [ชื่อตัวละคร ...]
# ภาพต้นฉบับชื่อ <ตัวละคร>.png สัดส่วน 2:3 (กว้างอย่างน้อย 1200) ตำแหน่งตาและคางอ่านจากตาราง FACE ใน public/live.js
# ถ้าเปลี่ยนภาพ ให้แก้ FACE ใน live.js และจุดพลิ้ว/จุดเรืองแสงใน marks.py ให้ตรงกับภาพใหม่ก่อน
# ต้องมี: pip install numpy scipy opencv-python-headless pillow onnxruntime และโมเดล isnet-anime.onnx กับ isnet-general-use.onnx
# (https://github.com/danielgatis/rembg/releases/tag/v0.0.0) วางไว้ข้างไฟล์นี้
import json, math, os, re, sys
import cv2, numpy as np, onnxruntime as ort
from PIL import Image
from scipy import ndimage as nd
from marks import M

HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.join(HERE, '..', '..', 'public')
FACE = {k: json.loads(v) for k, v in re.findall(r'^    (\w+): (\[\[.*\]),$', open(os.path.join(PUB, 'live.js'), encoding='utf8').read(), re.M)}
W, H = 400, 600
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
yy, xx = np.mgrid[0:H, 0:W].astype('float32')


def pred(s, im, mean):
    w0, h0 = im.size; k = 1024 / max(w0, h0); w, h = int(w0 * k), int(h0 * k); x, y = (1024 - w) // 2, (1024 - h) // 2
    c = Image.new('RGB', (1024, 1024)); c.paste(im.resize((w, h), Image.LANCZOS), (x, y))
    a = ((np.asarray(c).astype('float32') / 255) - mean).transpose(2, 0, 1)[None].astype('float32')
    o = s.run(None, {s.get_inputs()[0].name: a})[0][0, 0]; o = (o - o.min()) / (o.max() - o.min() + 1e-6)
    return np.asarray(Image.fromarray((o * 255).astype('uint8')).crop((x, y, x + w, y + h)).resize((W, H), Image.LANCZOS)).astype('float32') / 255


def stroke(pts,r,w0,w1,soft=.45):
    P=[(x*W/10,y*H/10) for x,y in pts]; r*=W/10; seg=[math.dist(a,b) for a,b in zip(P,P[1:])]; tot=sum(seg) or 1; out=np.zeros((H,W),'float32'); acc=0
    for (a,b,l) in zip(P,P[1:],seg):
        dx,dy=b[0]-a[0],b[1]-a[1]; t=np.clip(((xx-a[0])*dx+(yy-a[1])*dy)/(l*l+1e-6),0,1); d=np.hypot(xx-a[0]-t*dx,yy-a[1]-t*dy); w=w0+(w1-w0)*(acc+t*l)/tot
        out=np.maximum(out,w*(1-ss(r*soft,r*1.35,d))); acc+=l
    return out
def key(im,k):
    r,g,b=im[...,0],im[...,1],im[...,2]; mx=im.max(2); mn=im.min(2)
    return {'glow':ss(.62,.9,mx),'blue':ss(.1,.3,b-r)*ss(.5,.8,b),'warm':ss(.12,.4,r-b)*ss(.62,.92,r),'red':ss(.22,.45,r-np.maximum(g,b))*ss(.4,.75,r),'violet':ss(.06,.25,(r+b)/2-g)*ss(.5,.82,b),'sat':ss(.2,.45,mx-mn)*ss(.5,.8,mx)}[k]


def main(folder, names):
    nets = [(ort.InferenceSession(os.path.join(HERE, f), providers=['CPUExecutionProvider']), m) for f, m in (('isnet-anime.onnx', np.array([.485, .456, .406])), ('isnet-general-use.onnx', .5))]
    for n in names or FACE:
        hi = Image.open(os.path.join(folder, n + '.png')).convert('RGB').resize((1200, 1800), Image.LANCZOS); im = np.asarray(hi.resize((W, H), Image.LANCZOS)).astype('float32') / 255
        m = np.maximum(*[pred(s, hi, k) for s, k in nets])
        b = nd.binary_closing(np.pad(m > .45, 12), iterations=7)[12:-12, 12:-12]
        b = nd.binary_fill_holes(np.vstack([b, nd.binary_closing(np.pad(b[-3:].any(0), 40), iterations=30)[40:-40][None]]))[:-1]
        lab, c = nd.label(b)
        if c > 1: b = lab == 1 + int(np.argmax(nd.sum(b, lab, range(1, c + 1))))
        blur = lambda a, s: cv2.GaussianBlur(a.astype('float32'), (0, 0), s)
        man = np.maximum(ss(.25, .75, m) * blur(nd.binary_dilation(b, iterations=4), 2), nd.binary_erosion(b, iterations=2) * blur(b, 1.6))
        sw, en = np.zeros((H, W), 'float32'), np.zeros((H, W), 'float32')
        for p, r, a, z in M[n]['s']: sw = np.maximum(sw, stroke(p, r, a, z))
        for p, r, k, w in M[n]['e']: en = np.maximum(en, stroke(p, r, w, w, .6) * key(im, k))
        l, r = FACE[n][0], FACE[n][1]; ex, ey, d = (l[0] + r[0]) / 2 * W, (l[1] + r[1]) / 2 * H, math.hypot((l[0] - r[0]) * W, (l[1] - r[1]) * H)
        sw = blur(sw, 4) * ss(1.05, 1.5, np.hypot((xx - ex) / d, (yy - ey - d * .45) / (d * 1.15)))  # ใบหน้าต้องนิ่ง
        q = (np.round(np.clip(np.stack([man, sw, blur(en, 1.3)], 2), 0, 1) * 51) * 5).astype('uint8')
        Image.fromarray(q).save(f'{PUB}/live/{n}-m.webp', lossless=True, method=6); hi.save(f'{PUB}/live/{n}.webp', quality=80, method=6)
        hi.resize((640, 960), Image.LANCZOS).save(f'{PUB}/story/{n}.webp', quality=78, method=6)
        x, y = int(min(max(ex * 3 - 310, 0), 580)), int(max(0, ey * 3 - 282)); hi.crop((x, y, x + 620, y + 640)).resize((360, 372), Image.LANCZOS).save(f'{PUB}/cast/{n}.webp', quality=82, method=6)
        print(n)


if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
