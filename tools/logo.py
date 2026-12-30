# ตราชื่อเกม: ดาบปีกทอง (ภาพ) + ตัวอักษรจาก logo.svg เดิม → public/logo.webp, logo-full.webp
import re, base64, io, numpy as np, cv2, sys
from PIL import Image
from playwright.sync_api import sync_playwright as P
R='/home/claude/round-table-game/'; SRC='/tmp/hero/sword.png'
a=np.asarray(Image.open(SRC).convert('RGB')).astype('float32'); m=a.max(2)
h=(m>34).astype('uint8'); h=cv2.morphologyEx(h,cv2.MORPH_CLOSE,np.ones((5,5),'uint8')); n,l,s,_=cv2.connectedComponentsWithStats(h); h=(l==1+s[1:,4].argmax()).astype('uint8')
f=np.zeros((h.shape[0]+2,h.shape[1]+2),'uint8'); g=h.copy(); cv2.floodFill(g,f,(0,0),1); solid=np.maximum(h,1-g) # อุดรูด้านใน
sf=cv2.GaussianBlur(cv2.erode(solid,np.ones((3,3),'uint8')).astype('float32'),(0,0),.8)
glow=np.clip((m-6)/110,0,1)*.8*(1-sf); al=np.maximum(sf,glow); c=np.where((sf>.5)[...,None],a,np.clip(a/np.maximum(al,.05)[...,None],0,255))
w=Image.fromarray(np.dstack([c,al*255]).clip(0,255).astype('uint8')); w=w.resize((w.width*2,w.height*2),Image.LANCZOS); b=io.BytesIO(); w.save(b,'png'); u='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
K=1.45; X=510-378*K; Y=520-465*K
top=-62
import subprocess
old=subprocess.run(['git','show','ab89007:public/logo-full.svg'],cwd=R,capture_output=True,text=True).stdout; defs=old[old.index('<defs>'):old.index('</defs>')+7]; body=old[old.index('</defs>')+7:]; let=body[body.index('<path d="M66 1012'):]; line=let[let.index('<path d="M100 1578'):let.index('</svg>')]; let=let[:let.index('<path d="M100 1578')]
def svg(full,H): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {top} 1020 {H}" width="100%" height="100%">{defs}<image href="{u}" x="{X}" y="{Y}" width="{756*K}" height="{1344*K}"/>{let}</svg>'
with P() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    H=1770; W_=816; pg=br.new_page(viewport={'width':W_,'height':round(W_*H/1020)}); pg.set_content(f'<style>*{{margin:0}}body{{width:100vw;height:100vh;background:none}}</style>{svg(0,H)}'); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/hero/logo.png',omit_background=True); br.close()
q=Image.open('/tmp/hero/logo.png'); q.save(R+'public/logo.webp',quality=90,method=6,alpha_quality=95); print(q.size)
o=Image.new('RGBA',(q.width*2,q.height),(15,8,6,255)); o.alpha_composite(q); Image.Image.paste(o,(110,86,80,255),(q.width,0,q.width*2,q.height)); o.alpha_composite(q,(q.width,0)); o.convert('RGB').resize((o.width*3//5,o.height*3//5)).save('/tmp/hero/logo_t.png')
