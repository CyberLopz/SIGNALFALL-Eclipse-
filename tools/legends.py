"""Eclipse signature voice motifs and combat stems. Run from root with Flite-enabled FFmpeg."""
from score import *
import json
voices=[
 (13,"I am the last wall.","slt",.975,36,7),
 (14,"Access denied.","awb",.77,38,-2),
 (15,"Face the sun.","slt",.94,48,12),
 (37,"Catch me if you can.","slt",1.05,57,-6),
 (38,"Hear your own demise.","kal16",.79,34,-1),
 (39,"Your signal is mine.","rms",.88,41,-7),
 (61,"Sink beneath the roots.","awb",.78,32,-5),
 (62,"The deep remembers.","rms",.72,31,-12),
 (63,"Breathe in the abyss.","slt",.84,45,-3),
 (85,"My children return.","slt",.9,50,7),
 (86,"The song begins.","awb",.98,43,5),
 (87,"All channels open.","slt",.96,53,4),
 (121,"Sleep can wait.","slt",1,56,-5),
 (133,"Let there be sound.","rms",.91,46,12),
 (134,"One death was not enough.","kal16",.92,44,1),
 (135,"I rewrite your fate.","awb",1,49,-8),
 (141,"I was the first.","kal16",.87,39,6),
 (153,"Let it all fall.","rms",1,33,-6),
 (0,"This day never was.","awb",.86,37,-11)]
# Single, centered dialogue take. No chorus, oscillator, pitch doubling or distortion.
def dialogue(x,n):
 from scipy.ndimage import uniform_filter1d
 from scipy.signal import sosfiltfilt
 x=sosfiltfilt(butter(2,70,'highpass',fs=R,output='sos'),x)
 # Give Sable a clear, deliberate cadence. Leave Griever's lower register intact.
 # Emphasize the last word without pushing the consonants into the limiter.
 u=np.linspace(0,1,len(x))
 pace=np.interp(u,[0,.15,.4,.63,.73,1],
     [1,.98,.945,.97,.95,.94] if n==135 else [1,1.02,.99,.97,.96,.965])
 x=np.interp(np.arange(0,len(x)),np.cumsum(1/pace)-1,x)
 x+=.35*filt(x,1850,'highpass')-.14*filt(filt(x,490),260,'highpass')
 level=np.sqrt(np.maximum(0,uniform_filter1d(x*x,round(.046*R))))
 x/=np.percentile(level,88)+1e-8
 x/=np.maximum(1,level/(np.percentile(level,57)+1e-8))**.55
 x*=np.interp(np.linspace(0,1,len(x)),[0,.53,.75,1],[1,1,1.22,1.1])
 return x*.89/np.max(abs(x))
meta={}
for i,(n,line,voice,rate,key,step) in enumerate(voices):
 raw=subprocess.check_output(['ffmpeg','-v','error','-f','lavfi','-i',f"flite=text='{line}':voice={voice}",'-ar',str(R),'-ac','1','-f','f32le','-'])
 x=np.frombuffer(raw,dtype='<f4')
 edges=np.nonzero(abs(x)>.006)[0];x=x[max(edges[0]-800,0):edges[-1]+1]
 rate=max(rate,len(x)/(R*1.96))
 m=np.zeros((round(R*2.78),2))
 spoken=n in (135,153)
 if spoken:
  x=dialogue(x,n)
  add(m,.29,x*env(np.arange(len(x))/R,.004,0),1)
 for offset,pitch,gain,pan in [] if spoken else [(.29,1,1,0),(.33,.969,.215,-.62),(.36,1.025,.17,.68),(.49,1,.125,.35)]:
  u=np.interp(np.arange(0,len(x),rate*pitch),np.arange(len(x)),x)
  t=np.arange(len(u))/R
  v=np.tanh(u*4.7)*(1+.16*sin((23+i*2)*t))
  if n==13 and pan:gain*=.52
  add(m,offset,v*env(t,.006,0),gain,pan)
 m=space(m,.032 if spoken else .135)
 motif=np.zeros_like(m)
 t=tsec(1.8)
 add(motif,0,np.tanh(sin(midi(key-12)*t+3*(1-np.exp(-22*t)))+.32*noise(t,190,1950)*np.exp(-9*t))*env(t,.006,4),.91)
 for j in range(3):
  add(motif,[0,.135,1.94][j],note(key+[0,step,12+step][j],.8,['horn','bass','chime'][(i+j)%3]),[.43,.26,.23][j],(j-1)*.6)
 add(motif,1.84,drum('tom')[:int(R*.8)],.59)
 motif=space(motif,.29)
 if spoken:
  # Leave the onset and closing impact audible but keep the score under the words.
  g=np.interp(np.arange(len(m))/R,[0,.18,.28,1.53,1.79,2.78],[.44,.39,.095,.095,.39,.26])
  save('summon-'+str(n),m+motif*g[:,None],.93)
 else:save('summon-'+str(n),m+.7*motif,.93)
 save('finish-'+str(n),motif[:int(1.19*R)]*np.linspace(1,0,int(1.19*R))[:,None],.88)
 meta[n]=[line,i,round((len(x)/rate/R+.68)*1000)]
with open('dist/legends.js','w') as f:f.write('const legends = '+json.dumps(meta,indent=1)+';\n')
beat=60/148
for name in ['peril','critical','siren','implode','fracture']:
 m=np.zeros((round(beat*16*R),2))
 if name=='peril':
  kit={k:drum(k) for k in ['tom','kick','snare','hat']}
  for j in range(64):
   if j%8 in (0,2,3,6):add(m,j*beat/4,kit['tom' if j%4 else 'kick'],.7,.28*(-1)**(j//2))
   if j%8==4:add(m,j*beat/4,kit['snare'],.42)
   if j%2==0:add(m,j*beat/4,kit['hat'],.14,.56*(-1)**(j//2))
  m=space(m,.15,True)
 elif name=='critical':
  t=tsec(.38)
  for j in range(8):
   for dt,g in [(0,1),(.166,.66)]:add(m,j*beat*2+dt,(sin(60*t+.77*(1-np.exp(-55*t)))+.33*sin(122*t)+.12*noise(t,180,800))*env(t,.012,14),g)
   if j%4==0:
    a=tsec(1.46);add(m,j*beat*2,(sin(430*a-12*sin(1.6*a))+.27*sin(860*a))*np.sin(pi*a/1.46)**2,.095)
 elif name=='siren':
  t=tsec(1.65);add(m,0,sin(322*t-11*sin(1.24*t))*np.sin(pi*t/1.65)**2,.39)
  m=space(m,.29)[:R*2]
 else:
  t=tsec(.72)
  add(m,0,(noise(t,100,2900)+sin(70*t+150*t*t))*(t/.72)**2,.31)
  add(m,.72,drum('kick'),1.1)
  for k in range(26):
   t=tsec(.46);add(m,.68+rng.random()*.42,noise(t,1700 if name=='fracture' else 85,10000)*env(t,.001,22),.165,rng.uniform(-1,1))
  add(m,.72,note(29 if name=='implode' else 43,1.3,'horn'),.53)
  m=space(m,.28)[:int(R*2.3)]
  m[-5000:]*=np.linspace(1,0,5000)[:,None]
 save(name,m,.64 if name=='siren' else .92)
