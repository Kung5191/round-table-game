# ขยายภาพอนิเมะ 4 เท่าด้วย realesr-animevideov3 (เร็ว นิ่งระหว่างเฟรม)
import torch,numpy as np,torch.nn as nn,torch.nn.functional as F,time
# โมเดล: https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-animevideov3.pth
class Net(nn.Module):
    def __init__(s,n=16):
        super().__init__(); L=[nn.Conv2d(3,64,3,1,1),nn.PReLU(64)]
        for _ in range(n): L+=[nn.Conv2d(64,64,3,1,1),nn.PReLU(64)]
        L.append(nn.Conv2d(64,48,3,1,1)); s.body=nn.Sequential(*L); s.up=nn.PixelShuffle(4)
    def forward(s,x): return s.up(s.body(x))+F.interpolate(x,scale_factor=4,mode='nearest')
import os
def load():
    n=Net(); d=torch.load(os.environ.get('SR_MODEL','/tmp/sr/animevideov3.pth'),map_location='cpu',weights_only=True); n.load_state_dict(d.get('params',d)); return n.eval().to(memory_format=torch.channels_last)
N=None
def up4(a): # a: H×W×3 float 0..1
    global N; N=N or load()
    with torch.inference_mode(): y=N(torch.from_numpy(np.ascontiguousarray(a.transpose(2,0,1)))[None].to(memory_format=torch.channels_last))
    return y[0].clamp(0,1).numpy().transpose(1,2,0)
