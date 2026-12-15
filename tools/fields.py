"""Render the five arena scores and six looping environmental beds."""
from score import add, drum, env, filt, midi, noise, note, np, pi, R, rng, save, sin, space, tsec
# Tempo, tonic, harmonic movement, kick pattern in sixteenths, motif indices
scores = {
 'network': (154,29,[0,1,0,-2,0,1,5,1],[0,3,6,8,9,14],[0,0,1,3,2,0,1,0]),
 'frozen': (124,35,[0,-4,-2,-5,0,3,-4,-2],[0,7,10],[3,1,2,0,3,4,2,1]),
 'celestial': (136,31,[0,3,5,7,0,-4,-2,7],[0,4,8,11,14],[0,2,3,4,3,2,3,1]),
 'drowned': (108,33,[0,-2,-5,-4,0,3,-2,-5],[0,6,9,15],[2,1,3,0,1,0,2,1]),
 'singularity': (172,30,[0,0,1,-4,0,5,1,-2],[0,3,10,13],[4,3,2,1,0,1,3,2])
}
def score(name):
 bpm,key,roots,kicks,seq=scores[name]
 beat=60/bpm
 music=np.zeros((round(R*beat*4*24),2));perc=music.copy()
 kit={k:drum(k) for k in ('kick','snare','tom','hat','open')}
 for bar in range(24):
  at=4*bar*beat;root=key+roots[bar%8]
  chord=[root+12,root+19,root+24,root+(28 if roots[bar%8] in (-4,-2,1,3) else 27),root+31]
  sparse=8<=bar<12
  for i,n in enumerate(chord[:4]):
   add(music,at-.43,note(n,4*beat+.83,'pad'),.042,(-1)**i*.62)
  if bar%2==0 or name=='celestial':
   for n in (chord[0],chord[1]):
    add(music,at,note(n,beat*3.5,'horn'),.105 if name=='celestial' else .061)
  for j,index in enumerate(seq):
   hit=at+j*.5*beat
   if sparse and j%3:continue
   if j%2==0 or name=='network':
    t=tsec(beat*(.44 if name=='network' else .9));p=t*midi(root)
    bass=np.tanh(1.55*sin(p+.16*sin(2*p)*np.exp(-10*t))+.47*sin(2*p)+.19*sin(3*p))
    if name=='network':bass=np.tanh(3*bass+.7*sin(p*4))
    add(music,hit,bass*env(t,.006,2.4),.33)
   pitch=chord[index]+(12 if bar>=16 or name=='frozen' else 0)
   if name=='drowned' and j%2==1:hit+=beat*.1
   if name in ('frozen','drowned'):
    voice=note(pitch,1.7,'chime')
   else:
    t=tsec(beat*.65);p=t*midi(pitch)
    voice=filt(np.tanh(2*sin(p+.24*sin(p*2.005)*np.exp(-8*t))+.48*sin(p*2.992)),2300)*env(t,.009,7)
   for echo,g in enumerate((.185,.067,.032)):
    add(music,hit+echo*beat*.75,voice,g,(-1)**(echo+j)*.45)
  for j in range(16):
   hit=at+j*beat*.25
   if sparse and j>0:continue
   if j in kicks:add(perc,hit,kit['kick'],.81)
   if j in ([8] if name in ('network','drowned') else [4,12]):add(perc,hit,kit['snare'],.45)
   if j%2==0 or bar>=16:add(perc,hit,kit['hat'],.09 if j%4==2 else .035,.22)
   if bar%4==3 and j in [7,10,12,14,15]:add(perc,hit,kit['tom'],.37,j/12-.7)
   if bar%4==0 and j==0:add(perc,hit,kit['open'],.13,-.3)
  if bar%8==7:
   t=tsec(4*beat);add(music,at,noise(t,700,4800)*np.sin(pi*t/(4*beat))**4,.068)
 t=np.arange(len(music))/R
 save(name,space(music,.32,True)*(1-.48*np.exp(-14*(t%beat)))[:,None]+space(perc,.12,True),.84)
def ambience(name):
 key=scores[name][1] if name in scores else 38
 m=np.zeros((16*R,2))
 for j in range(8):
  t=tsec(5);swell=np.sin(pi*t/5)**2
  air=noise(t,70,{'frozen':2400,'drowned':380,'network':740}.get(name,1100))
  add(m,2*j,air*swell,.054,(-1)**j*.8)
  add(m,2*j,sin(midi(key+12)*t+.25*sin(.3*t))*swell,.055)
  if name=='drowned':
   for k in range(9):
    u=tsec(.2);add(m,2*j+rng.random(),sin((rng.uniform(300,900)+990*u)*u)*env(u,.012,28),.072,rng.uniform(-1,1))
  elif name=='network':
   for k in range(4):
    u=tsec(.19);add(m,2*j+k*.5,(sin(115*u)+noise(u,500,5000)*.23)*env(u,.006,34),.17,(-1)**k*.6)
  elif name=='singularity':
   add(m,2*j,swell*sin(t*midi(key+19)+4*sin(t*.21)),.12,(-1)**j*.75)
  elif name=='frozen':
   add(m,2*j,swell*sin(560*t+12*sin(.28*t)),.034,(-1)**j*.55)
   add(m,2*j+rng.random(),note(key+48+j%3*5,1.8,'chime'),.057)
  elif j%2==0:
   add(m,2*j,note(key+(19 if name=='celestial' else 31)+[0,7,5,3][j//2],4,'chime'),.21,(-1)**(j//2)*.5)
 save('air-'+name,space(m,.65,True),.7)
if __name__=='__main__':
 for name in ['citadel',*scores]:
  if name!='citadel':score(name)
  ambience(name)
  print(name,flush=True)
