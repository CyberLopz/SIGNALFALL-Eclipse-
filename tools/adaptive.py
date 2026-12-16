"""Render the synchronized Eclipse arrangements. Run from project root."""
from fields import scores
from collapse import guitar
from score import R, np, add, drum, env, filt, midi, noise, note, pi, rng, sin, space, tsec
from functools import lru_cache
import subprocess

citadel = (148,36,[0,0,-4,-2,0,0,1,-5,-4,-4,-2,-2,0,0,-5,-5],
           [0,3,6,9,12,14],[0,2,3,2,1,3,2,1])
kit={k:drum(k) for k in ['kick','hat','snare','tom','open']}
@lru_cache(None)
def choir(n,duration):
    # Two slightly detuned voices through three vowel formants, with a breath onset.
    t=tsec(duration)
    x=0
    for cents in [-.006,.005]:
        f=midi(n)*(1+cents)
        p=f*t+.045*sin(t*5.1)+.037*sin(t*3.9)+rng.random()
        for k in range(1, min(30,int(4600/f))):
            w=sum(a*np.exp(-((k*f-peak)/width)**2) for peak,width,a in
                  [(720,180,1),(1150,200,.69),(2750,420,.26)])
            x+=sin(k*p)*(.09+w)/k**.65
    x+=.034*noise(t,1500,5000)*np.exp(-12*t)
    return x/(.01+x.std())*np.sin(pi*t/duration)**.85

def export(name,stem,x,rms,loop=True):
    x=space(x,{'mist':.47,'drive':.13,'metal':.21,'heart':.27,'win':.35}[stem],loop)
    if not loop:
        x*=np.minimum(1,np.arange(len(x))[::-1,None]/(.94*R))
    x=np.tanh(x*rms/np.std(x))*.89
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-',
                    '-c:a','libmp3lame','-b:a','160k',f'dist/audio/score/{name}-{stem}.mp3'],
                   input=x.astype('<f4').tobytes(),check=True)

def compose(name,parts):
    bpm,key,roots,hits,motif=parts
    b=60/bpm
    mist,drive,metal,heart=[np.zeros((round(R*4*b*len(roots)),2)) for _ in range(4)]
    t=tsec(.45)
    lub=(sin(58*t+1.04*(1-np.exp(-38*t)))+.5*sin(121*t)+.21*noise(t,100,680))*env(t,.017,12)
    t=tsec(1.6)
    cymbal=noise(t,3100,14800)*env(t,.002,2.5)
    for bar,delta in enumerate(roots):
        at=bar*4*b
        root=key+delta
        third=4 if (delta in (-4,-2,1,3) or name=='citadel' and delta==-5) else 3
        chord=[root+12,root+19,root+24,root+24+third,root+31]
        for i,n in enumerate(chord[:4]):
            add(mist,at-.5*b,note(n,b*5,'pad'),.068,(-1)**i*.62)
        # Fragment the theme into a sparse, wide stereo call and response.
        for j in [0,3,5,7]:
            n=chord[motif[j]]+(12 if name in ('frozen','drowned') else 0)
            for delay,vol in [(0,.21),(.75,.081),(1.5,.036)]:
                add(mist,at+(j/2+delay)*b,note(n,2,'chime'),vol,(-1)**j*(.5-delay*.66))
        for j in [0,2,3.5]:
            add(mist,at+j*b,note(root,b*(1.9 if j==0 else .5),'bass'),.21)
        if bar%4==3:
            t=tsec(3*b)
            add(mist,at+b,noise(t,460,3400)*np.sin(t*pi/(3*b))**3,.038,.36)
        # Clipped, detuned bass stabs and tuned floor toms.
        for j in hits:
            t=tsec(.68*b);p=midi(root)*t
            hit=np.tanh(3.1*(sin(p+.31*sin(p*3)*np.exp(-14*t))+.46*sin(p*2.013)+.22*sin(3*p)))
            add(drive,at+j*b/4,filt(hit,1850)*env(t,.004,4),.32)
            add(drive,at+j*b/4,kit['kick'],.55)
        for j in (0,3,6,8,11,14):
            add(drive,at+j*b/4,kit['tom'],.47 if j%4==0 else .26,(-1)**j*.36)
        for j in (4,12):
            add(drive,at+j*b/4,kit['snare'],.39)
        for j in range(8):
            add(drive,at+j*b/2,kit['hat'],.084 if j%2 else .036,.41)
        # Wide palm-muted doubles with rising brass answers.
        riff=sorted(set(hits+[0,6,8,12,14]+([15,13] if bar%4==3 else [])))
        for j,end in zip(riff,riff[1:]+[16]):
            for side in (-1,1):
                pitch=root+(12 if root<33 else 0)+(7 if j==14 and bar%2 else 0)
                add(metal,at+b*j/4+(.009 if side==1 else 0),
                    guitar(pitch,(end-j)*b*.239,side,int(end-j<3)),.27,side*.91)
            add(metal,at+b*j/4,kit['kick'],.48)
        for j in (0,2):
            add(metal,at+j*b,note(chord[motif[(bar+j)%8]],2*b,'horn'),.21)
        for j in range(8):
            add(metal,at+j*b/2,kit['open' if j%2==0 else 'hat'],.087,.3)
        add(metal,at+2*b,kit['snare'],.67)
        if bar%2==0:add(metal,at,cymbal,.134,-.47)
        if bar%4==3:
            for j in range(4):
                add(metal,at+(3+.25*j)*b,kit['tom'],.45,(j-1.5)*.42)
        # A double heartbeat, distant two-tone alarm and open vowel choir.
        for j in [0,2]:
            for dt,g in [(0,.88),(.39,.61)]:add(heart,at+(j+dt)*b,lub,g)
        for i,n in enumerate([root+19,root+24,root+24+third]):
            add(heart,at-.45*b,choir(n,b*4.9),.106,(i-1)*.68)
        if bar%2==0:
            t=tsec(2*b);f=midi(key+36)
            add(heart,at,(sin(t*f-6*sin(t/(b*2)))+.2*sin(t*2*f))*np.sin(t*pi/(2*b))**2,.091,.4)
    for layer,x,rms in [('mist',mist,.21),('drive',drive,.32),('metal',metal,.38),('heart',heart,.33)]:
        export(name,layer,x,rms)
    # Resolve the arena motif to its major tonic, with a natural tail.
    win=np.zeros((round((9*b+2.5)*R),2))
    for j,degree in enumerate(motif):
        n=key+[19,24,28,31,36][degree]
        add(win,j*b/2,note(n,1.35,'chime'),.29,(-1)**j*.4)
        if j%2==0:add(win,j*b/2,note(n-12,.94,'horn'),.26)
    for j,shift in [(0,-4),(2,-2),(4,0)]:
        root=key+shift
        duration=4.55 if j==4 else 2*b+.22
        for i,delta in enumerate([12,19,24,28,31]):
            add(win,j*b,note(root+delta,duration,'horn'),.182,(i-2)*.32)
            if i>=2:add(win,j*b,choir(root+delta,duration),.079,(i-3)*.63)
        add(win,j*b,kit['kick'],.78)
        add(win,j*b,cymbal,.155)
        add(win,j*b,note(root,duration,'bass'),.39)
    for j in range(4):add(win,(3+.25*j)*b,kit['tom'],.46,.25*j-.4)
    for j,n in enumerate([24,28,31,36,43]):add(win,(4+.37*j)*b,note(key+n,2.2,'chime'),.29,.16*j-.34)
    export(name,'win',win,.31,False)
    print(name,flush=True)
if __name__=='__main__':
    for name,parts in dict(citadel=citadel,**scores).items():compose(name,parts)
