"""สร้างฟอนต์ของเกมจาก Playpen Sans Thai (SIL OFL 1.1)
ใช้: npm i @fontsource/playpen-sans-thai แล้ว python3 fonts.py <โฟลเดอร์ files ของแพ็กเกจนั้น> <โฟลเดอร์ public/fonts>
ต้องมี: fonttools brotli
แต่ละหน้าที่ใช้ความหนาและขนาดต่างกัน ปรับที่ตาราง ROLE: ขนาด 0.82 = ตัวอักษรเล็กลงเหลือ 82% ในขนาด px เท่าเดิม"""
import sys,os
from fontTools.ttLib import TTFont
from fontTools import subset
SRC,OUT=sys.argv[1:3]
ROLE={'head':(800,.84),'ui':(600,.9),'read':(500,1),'read-bold':(700,1)}
LATIN=[*range(0x20,0x7f),*range(0xa0,0x100),0x2013,0x2014,*range(0x2018,0x201b),*range(0x201c,0x201f),0x2026,0x2039,0x203a,0x2212]
THAI=[*range(0xe01,0xe3b),*range(0xe3f,0xe5c)]
for role,(w,k) in ROLE.items():
    for part,chars,feat in (('thai',THAI,['calt','ccmp','rlig','kern','dist','mark','mkmk']),('latin',LATIN,['ccmp','kern','dist','mark','mkmk'])):
        f=TTFont(f'{SRC}/playpen-sans-thai-{part}-{w}-normal.woff2'); o=subset.Options(); o.layout_features=feat; o.hinting=False; o.name_IDs=['*']; o.notdef_outline=True
        s=subset.Subsetter(o); s.populate(unicodes=chars); s.subset(f)
        # กึ่งกลางบรรทัดให้ตรงกับปุ่มและป้าย
        f['hhea'].ascent=1100; f['hhea'].descent=-400; f['hhea'].lineGap=0; t=f['OS/2']; t.sTypoAscender=1100; t.sTypoDescender=-400; t.sTypoLineGap=0; t.usWinAscent=1363; t.usWinDescent=400
        f['head'].unitsPerEm=round(1000/k); f.flavor='woff2'; p=f'{OUT}/{role}-{part}.woff2'; f.save(p); print(p,os.path.getsize(p)//1024,'KB')
