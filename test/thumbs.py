# ถ่ายภาพปกตัวละครใหม่หลังแก้ public/cast3d.js
# 1) cp test/thumbs.html public/_t.html  2) PORT=3100 node server.js  3) python3 test/thumbs.py  4) ลบ public/_t.html
# ต้องมี: pip install playwright pillow และ Chrome
import sys,json,base64,io,os
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
ACT={'knight':3.0,'gawain':3.0,'dagonet':3.0,'guinevere':2.62,'galahad':4.6,'meleagant':3.0,'morgana':4.6}
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','cast')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(device_scale_factor=2); pg.goto('http://localhost:3100/_t.html'); pg.wait_for_function('window.ready',timeout=20000)
    ims=[]; tot=0
    for r in pg.evaluate('window.roles'):
        pg.evaluate('([a,b])=>window.go([a],b,620,640,620)',['c:'+r,ACT.get(r,4.6)])
        im=Image.open(io.BytesIO(base64.b64decode(pg.evaluate("[...document.querySelectorAll('#g img')].at(-1).src").split(',')[1]))).convert('RGB')
        W,H=im.size; w=int(W*.63); h=int(w*124/120); x=int(W*.165); y=int(H*(.0 if r in('merlin','oberon','mordred','galahad','vortigern','claudas') else .04))
        im=im.crop((x,y,x+w,y+h)).resize((336,347),Image.LANCZOS); g=Image.effect_noise(im.size,22).convert('RGB'); im=Image.blend(im,ImageChops.overlay(im,g),.25); f=f'{out}/{r}.webp'; im.save(f,quality=82,method=6); tot+=os.path.getsize(f); ims.append(im)
    b.close()
print(tot//1024,'KB')
