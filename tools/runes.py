# วงอักขระโบราณ (เส้นทองบาง ๆ) → public/ui/runes.svg
import math
G=[[(2,0,2,16),(2,2,9,6),(2,7,9,11)],[(1,0,1,16),(1,0,9,6),(9,6,9,16)],[(2,0,2,16),(2,4,8,8),(8,8,2,12)],[(1,16,1,0),(1,0,9,8),(1,8,9,16)],[(2,0,2,16),(2,0,8,4),(8,4,2,8),(2,8,9,16)],[(8,2,2,8),(2,8,8,14)],[(1,0,9,16),(9,0,1,16)],[(2,0,2,16),(2,0,8,4),(8,4,2,8)],[(1,0,1,16),(9,0,9,16),(1,5,9,11)],[(5,0,5,16),(2,6,8,10)],[(5,0,5,16)],[(5,0,5,16),(5,0,0,5),(5,0,10,5)],[(2,0,2,16),(2,0,8,4),(8,4,2,8),(2,8,8,12),(8,12,2,16)],[(1,16,1,0),(1,0,5,6),(5,6,9,0),(9,0,9,16)],[(2,0,2,16),(2,0,8,6)],[(5,1,9,7),(9,7,5,13),(5,13,1,7),(1,7,5,1)],[(1,16,5,9),(5,9,9,16),(5,9,1,4),(1,4,5,0),(5,0,9,4),(9,4,5,9)],[(1,0,1,16),(9,0,9,16),(1,0,9,16),(9,0,1,16)]]
o=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -500 1000 1000" fill="none" stroke="#eec069" stroke-linecap="round" stroke-linejoin="round">']
c=lambda r,w,a,d='':o.append(f'<circle r="{r}" stroke-width="{w}" opacity="{a}"{f" stroke-dasharray=\"{d}\"" if d else ""}/>')
c(488,2.4,.9);c(478,1,.6);c(398,1.6,.8);c(388,.8,.55,'2 9');c(300,1,.5);c(292,.8,.4,'14 8 3 8')
P=[]
n=36
for i in range(n):
    a=2*math.pi*i/n; g=G[(i*7+i//5)%len(G)]; s=3.1
    for x0,y0,x1,y1 in g:
        q=[]
        for x,y in ((x0,y0),(x1,y1)): u=(x-5)*s; v=438+(8-y)*s; q.append((u*math.cos(a)+v*math.sin(a),-v*math.cos(a)+u*math.sin(a)))
        P.append(f'M{q[0][0]:.1f} {q[0][1]:.1f}L{q[1][0]:.1f} {q[1][1]:.1f}')
o.append(f'<path stroke-width="3.6" d="{"".join(P)}"/>')
T=''.join(f'M{math.sin(a)*388:.1f} {-math.cos(a)*388:.1f}L{math.sin(a)*(366 if i%6 else 340):.1f} {-math.cos(a)*(366 if i%6 else 340):.1f}' for i in range(72) for a in [2*math.pi*i/72]); o.append(f'<path stroke-width="1.6" opacity=".7" d="{T}"/>')
for k,(m,r) in enumerate(((8,388),(8,300))):
    p=[(math.sin(2*math.pi*(i*3%m)/m+(.3927 if k else 0))*r,-math.cos(2*math.pi*(i*3%m)/m+(.3927 if k else 0))*r) for i in range(m)]; o.append(f'<path stroke-width="1.3" opacity="{.42 if k==0 else .3}" d="M{"L".join(f"{x:.1f} {y:.1f}" for x,y in p)}Z"/>')
o.append('</svg>'); s=''.join(o); open('/home/claude/round-table-game/public/ui/runes.svg','w').write(s); print(len(s))
