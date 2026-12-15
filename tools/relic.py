"""Relic box mechanical lock, lift and pickup. Run from project root."""
from score import np,sin,pi,tsec,add,env,space,save,midi,note,noise,drum,rng
def stereo(d):
    return np.zeros((len(tsec(d)),2))
def catch(m,at,pan,g):
    t=tsec(.74)
    add(m,at,(noise(t,2600,13300)*.47+noise(t,470,1150)*.62)*env(t,.00045,53),g,pan)
    for f in (183,426,865,2187,3390):
        add(m,at,sin(f*t)*env(t,.001,7+f/470),g*.18,pan)
    add(m,at+.027,sin(t*86+1.4*(1-np.exp(-65*t)))*env(t,.001,17),g,pan)
m=stereo(3.7)
for at,p,g in [(0,-.52,.8),(.092,.52,.8),(.245,0,.48),(.42,0,1.1)]:
    catch(m,at,p,g)
for p in [-1,1]:
    t=tsec(.81)
    add(m,0,(.32*noise(t,170,1410)+sin(t*(71+p)+t*t*147)+sin(t*148+t*t*301)*.45)*np.sin(pi*t/.81)**2,.22,p)
    t=tsec(1.64)
    add(m,.43,noise(t,310,6900)*env(t,.26,2.6),.32,p)
    add(m,.64,noise(t,90,490)*env(t,.018,3.6),.47,p)
    add(m,.67,note(50,2.8,'pad'),.12,p)
add(m,.66,drum('kick'),1.04)
t=tsec(2.4)
add(m,.66,(sin(t*36.71)+.6*sin(t*73.42)+.25*sin(t*146.84))*env(t,.006,2),.65)
for i,n in enumerate([62,69,74,76,81]):
    add(m,.81+i*.079,note(n,2.4,'chime'),.24,(-1)**i*.55)
save('foil-unlock',space(m,.46),.94)
m=stereo(1.9)
for p in [-1,1]:
    t=tsec(.55)
    add(m,0,(noise(t,130,1650)*.52+noise(t,1400,8300)*.13+sin(160*t-78*t*t))*(np.sin(pi*t/.55)**2),.26,p)
catch(m,.397,0,.62)
add(m,.408,note(74,1.42,'chime'),.27)
add(m,.42,drum('tom')[:len(tsec(1.4))],.52)
save('foil-pick',space(m,.33),.84)
# The three hover voices share the weight of the latch. Saturated low mids
# carry their character on phone speakers when the sub bass drops out.
def hover(edition):
    m=stereo(.78)
    t=tsec(.57)
    mass={'e1':73.42,'ft':82.41,'rw':55.0}[edition]
    p=t*mass+2.35*(1-np.exp(-46*t))
    body=np.tanh(1.3*sin(p)+.49*sin(2*p+.012)+.31*sin(3*p+.11)+.13*sin(4*p))
    add(m,.009,body*env(t,.006,10),dict(e1=.44,ft=.24,rw=.16)[edition])
    # Two quiet transients from opposite sides of the seal.
    t=tsec(.14)
    add(m,0,(noise(t,510,3200)+.35*noise(t,2900,6800))*env(t,.0005,89),.18 if edition=="e1" else .065,-.22)
    add(m,.018,noise(t,190,1190)*env(t,.001,63),.24 if edition=="e1" else .066,.23)
    if edition=='e1':
        for k,at in enumerate([.002,.024,.039]):
            t=tsec(.29)
            latch=sin((377-k*72)*t+1.7*(1-np.exp(-110*t)))+.67*noise(t,360,1730)
            add(m,at,latch*env(t,.0005,49),.22-.04*k,.35*(k-1))
        t=tsec(.48)
        add(m,.017,np.tanh(1.74*sin(123*t+.34*sin(52*t)))*env(t,.007,12),.29)
    elif edition=='ft':
        t=tsec(.39)
        packet=np.interp(t,[0,.042,.045,.076,.079,.122,.126,.155,.158,.39],[.8,1,.02,.02,1,.85,.03,.03,.93,.1])
        grit=noise(t,320,2050)*.37+noise(t,1420,4770)*.123
        carrier=sin(t*229-76*t*t+.36*sin(62*t)+.036*noise(t,90,910))
        add(m,0,np.tanh((carrier+grit)*1.65)*packet*env(t,.002,4.7),.39)
        add(m,.076,grit*env(t,.002,16),.31,.47)
        add(m,.157,sin(104*t+.26*sin(61*t))*env(t,.005,17),.14)
    else:
        t=tsec(.47)
        for pan in [-1,1]:
            breath=noise(t,363,940)*.62+noise(t,1250,4290)*.24
            add(m,0,breath*np.exp(-abs(t-.134)*14)*env(t,.033,1.6),.33,pan*.81)
            add(m,.04,sin(185*t-79*t*t+.12*sin(33*t)+pan*.008)*env(t,.098,6),.203,pan*.71)
        add(m,.136,noise(t,180,535)*env(t,.001,19),.23)
        add(m,.126,sin(t*57+1.45*(1-np.exp(-35*t)))*env(t,.008,10),.41)
    for pan in [-1,1]:
        t=tsec(.52)
        add(m,0,(noise(t,120,590)+noise(t,530,2300)*.24)*env(t,.025,11),.105,pan*.8)
    m=space(m,{'e1':.16,'ft':.23,'rw':.42}[edition])
    m*=np.minimum(1,(.78-tsec(.78))[:,None]*8)
    save('foil-hover-'+edition,m,.56)
for edition in ('e1','ft','rw'):
    hover(edition)
