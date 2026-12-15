"""Foil and legendary reveal bank. Run python tools/foil.py from the project root."""
from score import np,sin,pi,tsec,add,env,space,save,midi,note,noise,drum,rng,R
# Short impulses with decaying resonances group into gathers as foil is pulled.
def film(name,d,clusters,gain):
    out=np.zeros((len(tsec(d)),2))
    for at,dur,pan,weight in clusters:
        t=tsec(dur)
        pressure=np.interp(t,np.linspace(0,dur,13),rng.uniform(.04,1,13))
        base=noise(t,1600,9500)*.12+noise(t,550,1200)*.08
        add(out,at,base*pressure*np.sin(pi*t/dur)**.4,weight,pan)
        for j in range(int(dur*570)):
            u=rng.random()
            f=rng.uniform(920,5600)
            k=tsec(rng.uniform(.005,.029))
            a=rng.random()**3
            tick=noise(k,900,15700)*.78+.2*sin(f*k+6*k*k*f)+.28*sin(k*f*.38)
            add(out,at+u*dur,tick*env(k,.00016,rng.uniform(160,550)),a*weight*pressure[int(len(t)*u)]*.77,pan*.72+rng.uniform(-.26,.26))
    save(name,space(out,.048),gain)
film('foil-grip',.55,[(.001,.097,-.27,.81),(.066,.2,.11,1),(.27,.12,-.07,.43)],.64)
film('foil-tension',.62,[(0,.16,-.15,.74),(.10,.16,.03,1),(.2,.2,.17,.89),(.37,.19,-.22,.82)],.69)
film('foil-rip',1.1,[(0,.075,-.54,1.35),(.044,.18,-.42,.76),(.14,.19,-.18,1),(.26,.21,.16,.84),(.389,.13,.4,1.12),(.49,.082,.66,1.85),(.564,.145,.4,.52),(.734,.17,.29,.32)],.96)
m=np.zeros((len(tsec(1.5)),2))
for i in [-1,1]:
    t=tsec(.63)
    v=noise(t,140,920)*.22+noise(t,1200,6000)*.06
    add(m,.1,v*(np.sin(pi*t/.63)**2),.6,i)
t=tsec(.76)
add(m,0,(sin(51*t+3.3*(1-np.exp(-51*t)))+.52*noise(t,130,3400))*env(t,.001,13),.8)
add(m,.012,noise(t,3700,12500)*env(t,.001,86),.4)
save('foil-release',space(m,.28),.86)
# A 720 ms lift into an open D minor add9 chord and glass harmonics.
m=np.zeros((len(tsec(5.1)),2))
for p in [-1,1]:
    t=tsec(.72)
    lift=(sin(64*t+52*t*t)+.28*sin(221*t+220*t*t)+.55*noise(t,610,6700))
    add(m,0,lift*(t/.72)**2.5,.235,p)
    t=tsec(2.94)
    add(m,.72,noise(t,5100,14000)*env(t,.003,2.9),.13,p)
    add(m,.72,noise(t,90,510)*env(t,.0007,4.6),.36,p)
add(m,.72,drum('kick'),1.15)
t=tsec(3.8)
add(m,.72,(sin(t*36.71)+sin(t*73.42)*.65)*env(t,.014,1.55),.71)
for j,n in enumerate([38,45,50,57,64,65,69]):
    add(m,.59,note(n,3.5,'horn')*env(tsec(3.5),.13,1.1),.29,(j%3-1)*.64)
for j,n in enumerate([74,81,86,88,93,89,86,81,76,74]):
    add(m,.72+.084*j,note(n,2.7,'chime'),.46*.92**j,np.cos(j*2.4)*.71)
for j in range(66):
    t=tsec(.45)
    add(m,.72+rng.uniform(0,2.13),sin(midi(rng.choice([98,101,105,110,112,117]))*t)*env(t,.005,13),.063,rng.uniform(-.95,.95))
save('foil-legend',space(m,.53),.97)
