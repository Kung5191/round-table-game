import json,re,shutil
a=json.load(open('/home/claude/map/atlas.json')); f='/home/claude/round-table-game/public/trek.js'; s=open(f,encoding='utf8').read()
j=json.dumps(a,separators=(',',':')); j=re.sub(r'"(\w+)":',r'\1:',j).replace('.0,',',').replace('.0]',']')
s=re.sub(r'  const KIT = \{.*?\};\n',lambda m:'  const KIT = '+j+';\n',s,count=1,flags=re.S); open(f,'w',encoding='utf8').write(s)
for k in a: shutil.copy(f'/home/claude/map/out/k-{k}.webp','/home/claude/round-table-game/public/map/')
print(len(a),len(j))
