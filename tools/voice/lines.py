# ดึงข้อความที่ต้องพูดจากตัวเกม (เปิดเซิร์ฟเวอร์ไว้ก่อน): python3 lines.py http://localhost:3100/ lines.json
import sys,json
from playwright.sync_api import sync_playwright
JS="""()=>{const L={};for(const[k,v]of Object.entries(Voice.LINES))L[k]=v;for(const [len,deep] of [[10,true],[5,true],[10,false]]){const g={o:{len,road:1,deep},P:Array(7),ne:3,cast:[]};Story.SCENES.forEach(s=>{if(s.all)return;L[Story.vid(s,g)]=Story.parts(s,g).map(x=>x[0])})}L.s8=['คืนนี้ ทุกคนนั่งล้อมโต๊ะตัวเดียวกัน','บางคนในนั้น คือคนทรยศ','และหนึ่งในใบหน้าเหล่านี้ คือคุณ'];
Art.QUEST.forEach((q,i)=>{const f=Duel.FOE[q.k];L['d'+i]=[q.d,'ระวัง '+f[0]]});for(const[k,[a,b]]of Object.entries(Story.FROM)){const n=k.replace('>','-');L['l'+n+'-1']=[a];L['l'+n+'-0']=[b]}return L}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(); g.on('pageerror',lambda e:print('E',e)); g.goto(sys.argv[1]); g.wait_for_timeout(500); L=g.evaluate(JS); json.dump(L,open(sys.argv[2],'w'),ensure_ascii=False,indent=1); print(len(L),'บท',sum(len(''.join(v)) for v in L.values()),'ตัวอักษร')
