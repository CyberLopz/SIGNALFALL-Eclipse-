"""Eclipse: original stereo score and sound bank. Run from repo root.
Requires NumPy, SciPy and FFmpeg. 32 bars, 96 bpm, D minor."""
import numpy as np, subprocess, os
from scipy.signal import butter,sosfilt,fftconvolve
R=44100
rng=np.random.default_rng(625)
pi=np.pi
def filt(x,hz,b='lowpass'):
 return sosfilt(butter(2,hz,b,fs=R,output='sos'),x)
def tsec(d):return np.arange(round(d*R))/R
def midi(n):return 440*2**((n-69)/12)
def sin(p):return np.sin(2*pi*p)
def noise(t,lo,hi):
 x=filt(filt(rng.normal(size=len(t)),hi),lo,'highpass')
 return x/(x.std()+1e-8)
def env(t,a=.003,d=5):return np.minimum(1,t/a)*np.exp(-t*d)*np.minimum(1,(t[-1]-t)*40)
def note(n,l,kind):
 t=tsec(l);f=midi(n);p=f*t
 if kind=='bass':
  return np.tanh(1.35*sin(p)+.36*sin(p*2+.16*sin(p*4))+.29*sin(p*3.002)+.24*sin(p*4)*np.exp(-14*t))*env(t,.008,2)
 if kind=='pad':
  x=sum((sin(p*k*(1+det)+rng.random())/k**1.3) for det in [-.005,.003,.008] for k in range(1,6))
  return x*np.sin(pi*t/l)**.9
 if kind=='chime':
  return (sin(p+.17*sin(2.01*p))*np.exp(-2*t)+.3*sin(p*2.006)*np.exp(-3*t)+.19*sin(p*3.97)*np.exp(-9*t)+.23*sin(p*5.99)*np.exp(-20*t))*env(t,.003,1)
 if kind=='horn':
  x=sum(sin(p*k*(1+q)+.07*sin(4*t)*k)/k for q in [-.006,.002,.009] for k in range(1,7))
  return np.tanh(x)*env(t,.16,.63)
def drum(name):
 t=tsec(1.5)
 if name=='kick':return np.tanh(1.8*sin(47*t+2.2*(1-np.exp(-55*t)))+.5*noise(t,1200,5500)*np.exp(-180*t))*env(t,.001,9)
 if name=='snare':return (sin(187*t+1.1*(1-np.exp(-60*t)))*np.exp(-17*t)+.38*noise(t,700,9100)*np.exp(-13*t)+.19*noise(t,400,4300)*np.exp(-6*t))*env(t,.001,.4)
 if name=='tom':return (sin(78*t+.8*(1-np.exp(-25*t)))+.15*noise(t,520,1700)*np.exp(-25*t))*env(t,.002,7)
 return noise(t,5900,14800)*env(t,.002,45 if name=='hat' else 9)
def space(m,wet=.18,wrap=False):
 t=tsec(2.8);out=m.copy()
 for i in range(2):
  ir=noise(t,250,5800)*env(t,.04,2.9);ir[:1100]=0;ir/=np.linalg.norm(ir)
  y=fftconvolve(m[:,i],ir)*wet
  out[:,i]+=y[:len(m)]
  if wrap:out[:len(y)-len(m),i]+=y[len(m):]
 return out
def save(name,x,gain=.9):
 x=np.tanh(x);x=x*gain/max(.01,np.max(abs(x)))
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','192k','dist/audio/'+name+'.mp3'],input=x.astype('<f4').tobytes(),check=True)
def add(m,start,s,g=1,pan=0):
 a=np.array([np.sqrt(1-pan),np.sqrt(1+pan)])*g
 i=round(start*R)%len(m);l=min(len(s),len(m)-i)
 m[i:i+l]+=s[:l,None]*a
 if l<len(s):m[:len(s)-l]+=s[l:,None]*a
def sfx():
 for key in ['tap','draw','select','heal','turn','deploy','strike','blast','break','rush','charge','victory','defeat','deny','magic']:
  dur={'tap':.33,'draw':.47,'select':.78,'victory':4,'defeat':4,'charge':2.5,'rush':.6}.get(key,1.85)
  t=tsec(dur);m=np.zeros((len(t),2))
  def layer(x,g,p=0):add(m,0,x,g,p)
  if key in ('turn','select','tap','heal','magic','victory','defeat','deny'):
   notes={'tap':[86],'select':[69,81],'heal':[62,69,74,77,81],'magic':[57,69,72,76,81],'turn':[50,57,65,69],'victory':[38,50,57,62,65,69,74,76,81],'defeat':[38,45,50,53,52,49],'deny':[45,42]}[key]
   for i,n in enumerate(notes):
    at=i*(.165 if dur>3 else .064)
    add(m,at,note(n,dur-at,'chime'),.3 if key!='tap' else .19,(-1)**i*.35)
   if dur>3:
    for n in notes[0:4]: layer(note(n,dur,'horn'),.28)
   layer(noise(t,2300,9900)*env(t,.0006,120),.18)
   layer(sin(190*t+.7*sin(35*t))*env(t,.002,32),.31)
  if key in ('draw','rush','charge'):
   for i in (-1,1):
    f=t/dur
    layer(noise(t,250,6400 if key=='draw' else 2100)*np.sin(pi*f)**(6 if key!='charge' else 2)*(.22+.16*sin(2*f*i)),.35,i*.8)
    layer(sin((93+i)*t+210*dur*f**3+.26*sin(120*t))*np.sin(pi*f)**3,.27,i*.67)
   if key=='charge':layer(sin(37*t)*env(t,.12,.8),.75)
  if key in ('deploy','strike','blast','break','victory','defeat'):
   layer(drum('kick'),.94)
   layer(sin(39*t+3.7*(1-np.exp(-16*t)))*env(t,.002,4),.7)
   layer(noise(t,50,300)*env(t,.005,5),.36)
   layer(noise(t,1500,8700)*env(t,.001,36),.45)
   if key!='deploy':
    layer(noise(t,360,3600)*env(t,.002,9 if key=='strike' else 5),.36)
    layer(sin(62*t+9*(1-np.exp(-36*t))+.17*sin(144*t))*env(t,.004,6),.49)
   if key in ['blast','break','strike']:
    for j in range(23):
     at=rng.uniform(.02,.55);z=tsec(.6);f=rng.uniform(560,5500)
     add(m,at,(sin(z*f+3*sin(z*91))+.45*noise(z,3500,9600))*env(z,.001,35),.12*np.exp(-3*at),rng.uniform(-.95,.95))
   else:
    for f in (294,440,587,880):layer(sin(t*f+.09*sin(87*t))*env(t,.009,5),.12)
  m=space(m,.28);m*=np.minimum(1,(dur-t[:,None])*9)
  save(key,m,{'tap':.17,'draw':.28,'select':.3,'deny':.35,'charge':.58}.get(key,.85))
def score():
 b=.625;N=round(128*b*R);m=np.zeros((N,2));beat=m.copy()
 drums={k:drum(k) for k in ['tom','hat','open','kick','snare']}
 seq=[(38,[53,57,64,65]),(34,[53,57,60,62]),(29,[48,55,57,64]),(36,[52,55,62,64])]
 for bar in range(32):
  pos=bar*4*b;sec=bar//8;root,notes=seq[bar//2%4]
  if bar%8==7:root,notes=33,[52,55,58,61]
  for j,n in enumerate(notes):
   add(m,pos-.5,note(n,4*b+1,'pad'),.047,(-1)**j*.62)
  if bar%2==0:
   for n in [root+12,root+19]:add(m,pos,note(n,3.2,'horn'),.094)
  for j in range(8):
   at=pos+j*b/2
   if sec!=2 or bar%8>=4 or j in (0,3,6):
    add(m,at,note(root+(12 if j==7 and bar%2 else 0),b*.46,'bass'),[.34,.21,.28,.29,.34,.23,.3,.22][j])
   if bar%8 in [1,3,4,5,6,7] or sec==3:
    n=notes[[0,1,3,2,1,3,2,1][j]]+(12 if sec in [1,3] else 0)
    for k,v in enumerate([.095,.04,.022]):add(m,at+k*b*.75,note(n,1.15,'chime'),v,(-1)**(j+k)*.54)
   if sec!=2 or bar%8>=4:
    add(beat,at,drums['hat' if j%4!=3 else 'open'],.024 if j%2==0 else .049,(-1)**j*.42)
    if j in ([0,3,5] if sec==0 else [0,2,4,6]):add(beat,at,drums['kick'],.64)
    if j in [2,6]:add(beat,at,drums['snare'],.4)
    if bar%4==3 and j>=5:add(beat,at,drums['tom'],.28,(j-6)*.6)
  if bar%8==7:
   t=tsec(2.5);add(m,pos,noise(t,650,5900)*(t/2.5)**3,.095)
  if sec in [1,2,3]:
   melody=[(74,76),(77,81),(72,69),(65,69),(72,76),(77,72),(67,74),(73,69)][bar%8]
   for j,n in enumerate(melody):add(m,pos+j*b*2,note(n-12,1.7,'horn'),.072,.2*(-1)**j)
 t=np.arange(N)/R
 m=space(m,.39,True)*(1-.39*np.exp(-11*(t%b)))[:,None]+space(beat,.105,True)
 save('eclipse',m,.8)
if __name__=='__main__': sfx();score()

