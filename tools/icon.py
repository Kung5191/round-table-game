# ไอคอนแอป: ตราเกม (ดาบปีกทอง + ชื่อเกม) บนพื้นหนังแดงเลือดหมู → icon-180/192/512.png, icon-mask-512.png, icon-48.png
import re, base64, io, numpy as np, cv2, subprocess
from PIL import Image
from playwright.sync_api import sync_playwright as P
R='/home/claude/round-table-game/'
src=open('/tmp/hero/logo.py').read(); src=src[:src.index('with P() as p:')]; exec(src)
rn=open(R+'public/ui/runes.svg').read(); rn=rn[rn.index('>')+1:rn.rindex('</svg>')]
def icon(x0,y0,s,ring): return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {s} {s}" width="1024" height="1024">{defs}<defs><radialGradient id="bgg" gradientUnits="userSpaceOnUse" cx="510" cy="{y0+s*.46}" r="{s*.74}"><stop offset="0" stop-color="#8a3420"/><stop offset=".42" stop-color="#4a1811"/><stop offset="1" stop-color="#120705"/></radialGradient></defs>
<rect x="{x0}" y="{y0}" width="{s}" height="{s}" fill="url(#bgg)"/><g transform="translate(510 {y0+s*.5}) scale({s*.00098*ring})" fill="none" stroke="#eec069" stroke-linecap="round" opacity=".34">{rn}</g>
<image href="{u}" x="{X}" y="{Y}" width="{756*K}" height="{1344*K}"/>{let}</svg>'''
with P() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=br.new_page(viewport={'width':1024,'height':1024})
    for n,(x0,y0,s) in {'a':(-70,340,1160),'mask':(-250,165,1520)}.items():
        pg.set_content(f'<style>*{{margin:0}}</style>{icon(x0,y0,s,1)}'); pg.wait_for_timeout(300); pg.screenshot(path=f'/tmp/hero/ic_{n}.png')
    br.close()
a=Image.open('/tmp/hero/ic_a.png').convert('RGB'); k=Image.open('/tmp/hero/ic_mask.png').convert('RGB')
for z in (180,192,512,48): a.resize((z,z),Image.LANCZOS).save(R+f'public/icon-{z}.png',optimize=True)
k.resize((512,512),Image.LANCZOS).save(R+'public/icon-mask-512.png',optimize=True)
# ตัวอย่างบนพื้นจอมือถือ ขนาดจริง ๆ (มุมโค้งแบบ iPhone)
o=Image.new('RGB',(1180,540),(200,214,222))
def rnd(m,z):
    m=m.resize((z,z),Image.LANCZOS); q=Image.new('L',(z*4,z*4),0)
    from PIL import ImageDraw; ImageDraw.Draw(q).rounded_rectangle((0,0,z*4-1,z*4-1),z*4*.225,fill=255); return m,q.resize((z,z),Image.LANCZOS)
for x,z,m in ((20,500,a),(560,188,a),(780,120,a),(930,60,a),(1010,48,a),(560,188,k)):
    i,q=rnd(m,z); o.paste(i,(x,20 if m is a else 260),q)
o.save('/tmp/hero/ic_t.png')
