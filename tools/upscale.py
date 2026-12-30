import torch,cv2,numpy as np,torch.nn as nn,torch.nn.functional as F,time,sys
torch.set_num_threads(2)
class RDB(nn.Module):
    def __init__(s,n=64,g=32):
        super().__init__(); s.conv1=nn.Conv2d(n,g,3,1,1); s.conv2=nn.Conv2d(n+g,g,3,1,1); s.conv3=nn.Conv2d(n+2*g,g,3,1,1); s.conv4=nn.Conv2d(n+3*g,g,3,1,1); s.conv5=nn.Conv2d(n+4*g,n,3,1,1); s.r=nn.LeakyReLU(.2,True)
    def forward(s,x):
        a=s.r(s.conv1(x)); b=s.r(s.conv2(torch.cat((x,a),1))); c=s.r(s.conv3(torch.cat((x,a,b),1))); d=s.r(s.conv4(torch.cat((x,a,b,c),1))); return s.conv5(torch.cat((x,a,b,c,d),1))*.2+x
class RRDB(nn.Module):
    def __init__(s): super().__init__(); s.rdb1,s.rdb2,s.rdb3=RDB(),RDB(),RDB()
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*.2+x
class Net(nn.Module):
    def __init__(s):
        super().__init__(); s.conv_first=nn.Conv2d(3,64,3,1,1); s.body=nn.Sequential(*[RRDB() for _ in range(6)]); s.conv_body=nn.Conv2d(64,64,3,1,1); s.conv_up1=nn.Conv2d(64,64,3,1,1); s.conv_up2=nn.Conv2d(64,64,3,1,1); s.conv_hr=nn.Conv2d(64,64,3,1,1); s.conv_last=nn.Conv2d(64,3,3,1,1); s.r=nn.LeakyReLU(.2,True)
    def forward(s,x):
        f=s.conv_first(x); f=f+s.conv_body(s.body(f)); f=s.r(s.conv_up1(F.interpolate(f,scale_factor=2))); f=s.r(s.conv_up2(F.interpolate(f,scale_factor=2))); return s.conv_last(s.r(s.conv_hr(f)))
n=Net(); d=torch.load('anime6b.pth',map_location='cpu',weights_only=True); n.load_state_dict(d.get('params_ema',d)); n.eval()
im=cv2.imread(sys.argv[1])[:,:,::-1].astype('float32')/255; h,w=im.shape[:2]; T,P=224,12; out=np.zeros((h*4,w*4,3),'float32'); t0=time.time()
X=torch.from_numpy(np.pad(im,((P,P),(P,P),(0,0)),'reflect').copy()).permute(2,0,1)[None]
with torch.inference_mode():
    for y in range(0,h,T):
        for x in range(0,w,T):
            q=n(X[:,:,y:min(y+T,h)+2*P,x:min(x+T,w)+2*P])[0].permute(1,2,0).numpy()[P*4:-P*4,P*4:-P*4]; out[y*4:y*4+q.shape[0],x*4:x*4+q.shape[1]]=q
        print(y,round(time.time()-t0),flush=True)
cv2.imwrite(sys.argv[2],(out.clip(0,1)*255).round().astype('uint8')[:,:,::-1]); print('DONE')
