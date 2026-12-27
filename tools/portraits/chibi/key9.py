import cv2,numpy as np,sys
V=[]
for n in sys.argv[2:]:
    im=cv2.imread(n+'.png').astype('float32'); BG=np.median(np.concatenate([im[2:40,2:1798:7].reshape(-1,3),im[1170:1198,2:1798:7].reshape(-1,3)]),0); print(n,'bg',BG)
    ex=im[:,:,1]-np.maximum(im[:,:,2],im[:,:,0]); bg=BG[1]-max(BG[0],BG[2]); a=1-np.clip(ex/bg,0,1); a=np.clip((a-.12)/.80,0,1)
    k=np.maximum(a,.05)[:,:,None]; F=np.clip((im-BG*(1-a[:,:,None]))/k,0,255); F[:,:,1]=np.minimum(F[:,:,1],np.maximum(F[:,:,2],F[:,:,0]))
    o=np.dstack([F,a*255]).clip(0,255).astype('uint8'); cv2.imwrite(n+'-k.png',o)
    c,l,s,_=cv2.connectedComponentsWithStats((a>.3).astype('uint8')); S=sorted([tuple(int(v) for v in s[i]) for i in range(1,c) if s[i][4]>1500],key=lambda x:(x[1]>450,x[0])); print(n,[x[:4] for x in S])
    v=np.full_like(im,(90,60,40)); v=v*(1-a[:,:,None])+o[:,:,:3]*a[:,:,None]; v=cv2.resize(v,(1000,667),interpolation=cv2.INTER_AREA).astype('uint8')
    for x in range(0,1000,50): cv2.line(v,(x,0),(x,667),(255,255,255) if x%100==0 else (150,150,150),1)
    for y in range(0,667,50): cv2.line(v,(0,y),(1000,y),(255,255,255) if y%100==0 else (150,150,150),1)
    for x in range(0,1000,100): cv2.putText(v,str(x),(x+2,12),0,.4,(0,255,255),1)
    for y in range(100,667,100): cv2.putText(v,str(y),(2,y-3),0,.4,(0,255,255),1)
    V.append(v)
cv2.imwrite(sys.argv[1],np.vstack(V))
