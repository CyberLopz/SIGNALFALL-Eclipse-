"""Eclipse II - Core Collapse. Original score, cabinet simulation and impacts."""
from score import *
from functools import lru_cache
from scipy.signal import iirpeak,lfilter
beat=60/148
def band(x,f,q):
 b,a=iirpeak(f,q,R);return lfilter(b,a,x)
@lru_cache(None)
def guitar(n,dur,pan,muted):
 t=tsec(dur);f=midi(n)*(1+pan*.0026)
 # Pick transient and two sympathetically-tuned strings, sharp at the attack.
 phase=f*t+.115*(1-np.exp(-t*36))+.0013*sin(6*t)
 raw=np.zeros_like(t)
 for r in [1,1.499,2.002]:
  for j in range(1,17):
   raw+=np.sin(j*1.04)*sin(phase*j*r+pan*.026*j)*np.exp(-(1.8+muted*16+j*1.55)*t)/j
 raw+=.26*noise(t,1400,4700)*np.exp(-155*t)
 x=np.tanh(6.4*filt(raw,85,'highpass'))
 x=filt(filt(x,5000),103,'highpass')
 x=x+.95*band(x,128,2.5)-.56*band(x,455,1.1)+.73*band(x,1680,2)+.42*band(x,3470,3)
 return x*np.minimum(1,t*800)*np.minimum(1,(t[-1]-t)*86)
def song():
 N=round(beat*4*48*R);rhythm=np.zeros((N,2));kit=rhythm.copy();wash=rhythm.copy()
 t=tsec(1.8);crash=noise(t,4200,15200)*env(t,.001,2.6)
 snare=np.tanh(1.3*sin(185*t+1.8*(1-np.exp(-82*t)))*np.exp(-15*t)+.68*noise(t,730,10300)*np.exp(-12*t)+.19*noise(t,330,4800)*np.exp(-5.5*t))*env(t,.0004,.4)
 kick=np.tanh(1.75*sin(52*t+2.1*(1-np.exp(-64*t)))+.82*noise(t,2000,7600)*np.exp(-147*t))*env(t,.0007,10)
 hat=drum('hat');ride=drum('open');tom=drum('tom')
 for bar in range(48):
  sec=bar//8; k=bar%8;pos=4*bar*beat
  root=[36,36,32,34,36,36,37,31][k] if sec in [0,2,4] else [32,32,34,34,36,36,31,31][k]
  voicing={36:[60,63,67,74],32:[56,60,63,67],34:[58,62,65,72],37:[61,65,68,72],31:[55,59,62,68]}[root]
  if sec in [0,2,4]:
   hits=[(0,3,0),(3,1.6,0),(6,1.4,0),(9,2,0),(12,1.6,0),(14,1.6,0)] if k%2==0 else [(0,1.6,0),(2,1.5,0),(5,1.6,0),(7,1.4,0),(10,2.3,7),(13,1.3,3),(15,1,1)]
   if sec==4:hits=[(0,4,0),(6,2,0),(11,1,0),(12,1,0),(14,1,1)]
  else:hits=[(0,5,0),(6,2,0),(8,5,0),(14,2,0)]
  if k==7:hits=[(0,2,0),(3,2,0),(6,2,0),(8,2,0),(10,1,0),(11,1,0),(12,2,0)]
  for i,d,delta in hits:
   at=pos+i*beat/4;dur=d*beat/4
   for side in [-1,1]:
    add(rhythm,at+(.009 if side>0 else 0),guitar(root+delta,dur,side,int(d<3)),.145 if sec!=3 else .06,side*.92)
   z=tsec(dur);bass=midi(root-12+delta)*z
   add(rhythm,at,np.tanh(1.1*sin(bass)+.56*sin(bass*2)+.23*sin(bass*3))*env(z,.003,.85),.36)
   if i!=8:add(kit,at,kick,.75)
  for j in range(8):
   at=pos+j*beat/2
   add(kit,at,ride if j%2==0 else hat,.066 if j%2==0 else .042,(-1)**j*.4)
   if j in ([2,6] if sec in [1,2,5] else [4]):add(kit,at,snare,.63)
   if k==7 and j>=5:
    add(kit,at,tom,.55,(j-6)*.7);add(kit,at+beat*.25,snare,.34)
   nn=voicing[[0,2,3,2,1,3,2,1][j]]
   if sec!=4:
    add(wash,at,note(nn,.55,'chime'),.142 if sec in [2,3] else .086,(-1)**j*.54)
    add(wash,at+.75*beat,note(nn,.48,'chime'),.043,(-1)**(j+1)*.62)
  if k in [0,4] or (sec==1 and k%2==0):add(kit,pos,crash,.135,.38)
  for idx,n in enumerate(voicing):add(wash,pos-.23,note(n-12,4*beat+.55,'pad'),.05,(-1)**idx*.64)
  if sec in [1,3,5]:
   n=[67,70,65,67,72,74,75,71][k]
   for shift in [-12,0]:add(wash,pos,note(n+shift,beat*4+.12,'horn'),.106)
  if k==7:
   z=tsec(beat*4);add(wash,pos,noise(z,980,8800)*(z/z[-1])**3,.145)
 mix=rhythm+space(wash,.33,True)+space(kit,.13,True)
 save('collapse',mix*1.32,.93)
def impact():
 for k,(name,base) in enumerate(zip(['rift','nova','shatter','pierce','vortex'],[52,40,65,76,46])):
  t=tsec(2.45);m=np.zeros((len(t),2))
  body=sin(base*t+3.3*(1-np.exp(-50*t)))
  for side in [-1,1]:
   top=noise(t,2600,12000)*np.exp(-23*t)
   steel=sum(sin((1+side*.003)*f*t+.15*sin(20*t))*np.exp(-d*t) for f,d in [(697,9),(1528,7),(2379,10),(4091,18)])
   sweep=sin(base*2*t+(12+k*3)*(1-np.exp(-20*t))+.18*sin(90*t))
   low=noise(t,70,425)*np.exp(-4*t)
   x=1.1*body*np.exp(-5*t)+.53*sweep*np.exp(-7*t)+.45*low+.35*top+.16*steel
   x+=noise(t,420,4500)*.31*np.exp(-9*t)
   if k in [1,4]:x+=np.tanh(3*sin(38*t+2.6*np.exp(-17*t)))*env(t,.085,3)*.54
   if k==2:x+=noise(t,2500,9500)*np.maximum(0,sin(41*t))*env(t,.003,6)*.42
   if k==3:x+=sin(240*t-58*np.exp(-28*t))*env(t,.002,6)*.44
   if k==4:x*=.62+.38*sin(33*t)
   add(m,0,x*env(t,.00055,.25),.85,side)
  add(m,.077,drum('kick'),.74)
  save(name,space(m,.26)*1.2,.96)
 t=tsec(.49);m=np.zeros((len(t),2));v=t/.49
 for j in [1,-1]:
  z=(noise(t,550,6700)*.24+sin((74+j*2)*t+37*v*v+.15*sin(40*t))*.55)*np.sin(pi*v)**2.6
  add(m,0,z,.82,j)
 save('slice',m,.78)
if __name__=="__main__":
 impact()
 song()
