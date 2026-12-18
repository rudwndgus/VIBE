import numpy as np
from PIL import Image
np.random.seed(21)
N=1024
y,x=np.mgrid[:N,:N]/N
def noise(w,h):
 a=np.random.randn(h,w).astype('f')
 b=np.pad(a,3,mode='wrap')
 return np.asarray(Image.fromarray(b).resize((N,N),Image.Resampling.BICUBIC,box=(3,3,w+3,h+3)))
a=sum(noise(i,int(i*2.1))*((i/4)**-.9) for i in [4,8,16,32,64,128,256])
dx,dy=[np.roll(a,1,i)-np.roll(a,-1,i) for i in (1,0)]
c=sum(noise(i,i)*.65**j for j,i in enumerate([15,32,64,128,256,512]))
Image.fromarray(np.clip(np.stack([128+dx/dx.std()*39,128+dy/dy.std()*39,128+c*41],2),0,255).astype('uint8')).save('assets/swell.png')
a=noise(80,4)*4+noise(240,6)*8+noise(512,9)*6+noise(700,80)*4+noise(1024,1024)*6+noise(8,3)*6
a+=np.sin(1400*x+8*noise(12,2))*3
Image.fromarray(np.clip(a[:,:,None]+np.array([161,94,51]),0,255).astype('uint8')).save('assets/teak.jpg',quality=94)
from scipy.ndimage import gaussian_filter as blur
def periodic(data,n):
 return blur(data,n,mode="wrap")
def norm(v):return (v-v.mean())/v.std()
def field(size):return norm(periodic(np.random.randn(N,N),size))
h=field(21)+field(11)*.19+field(6)*.034
py,px=np.gradient(h)
acc=0
for scale in [16,17,18]:
 u=(N*x+norm(px)*scale)%N
 v=(N*y+norm(py)*scale)%N
 acc+=np.histogram2d(v.ravel(),u.ravel(),bins=N,range=[[0,N],[0,N]])[0]/3
caustic=periodic(acc,1.35)
rock=field(44)+field(10)*.54+field(3)*.42+field(.5)*.28
reef=np.clip((rock+.45)*2.4,0,1)
grain=field(1)*.18+field(5)*.2+field(20)*.42+field(64)*.6
Image.fromarray(np.clip(np.stack([caustic*57,reef*175+rock*15+35,grain*54+120],2),0,255).astype('uint8')).save('assets/light.png')
Image.fromarray(np.clip(195+grain*32+field(2)*20+field(.5)*20+field(10)*12,45,255).astype('uint8')).resize((512,512)).save('assets/stone.jpg',quality=95)
leaves=norm(field(1)*.35+field(3)*.63+field(7)*.41+field(19)*.23)
Image.fromarray(np.clip(159+leaves*66,40,255).astype('uint8')).resize((256,256)).save('assets/leaves.jpg',quality=94)
