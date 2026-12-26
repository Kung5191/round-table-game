# ถ่ายภาพตัวละครพื้นใสสำหรับเรื่องราวเปิดเกม (public/story) หลังแก้ public/cast3d.js
# 1) cp test/thumbs.html public/_t.html  2) PORT=3100 node server.js  3) python3 test/cuts.py  4) ลบ public/_t.html
import base64,io,os
from PIL import Image
from playwright.sync_api import sync_playwright
REST={'nimue','oberon','percival','minion','assassin','bedivere','galahad','guinevere'}  # ท่าพัก นอกนั้นถ่ายตอนออกท่า
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','story'); os.makedirs(out,exist_ok=True)
JS="""async([r,t])=>{const M=await import('/scene3d.js');const h=document.getElementById('h');h.style.width='560px';h.style.height='660px';M.mount(h,'x:'+r,t);M.mount(h,'x:'+r,t);const d=h.querySelector('canvas').toDataURL('image/png');M.stop();return d}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(device_scale_factor=2); pg.goto('http://localhost:3100/_t.html'); pg.wait_for_function('window.ready',timeout=20000)
    for r in pg.evaluate('window.roles'):
        im=Image.open(io.BytesIO(base64.b64decode(pg.evaluate(JS,[r,4.6 if r in REST else 3.0]).split(',')[1]))).convert('RGBA')
        im.resize((520,613),Image.LANCZOS).save(f'{out}/{r}.webp',quality=80,alpha_quality=85,method=6)
    b.close()
