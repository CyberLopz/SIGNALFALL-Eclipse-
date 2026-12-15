"""Short metal-on-composite dice impacts, played at each actual bounce."""
from score import *
t=tsec(.68)
m=np.zeros((len(t),2))
for at,g,ratio in [(0,1,1),(.019,.3,1.34),(.047,.12,.92)]:
 u=tsec(.49)
 click=noise(u,1350,12800)*env(u,.0003,172)*.52
 body=(sin(148*u+.25*(1-np.exp(-230*u)))+.48*sin(312*u))*env(u,.0006,47)
 edge=sum(sin(f*u*ratio)*env(u,.0005,d)*v for f,d,v in [(714,45,.29),(1176,39,.35),(1810,54,.36),(3303,73,.24),(4991,86,.18)])
 add(m,at,click+body+edge,g)
save('dice-hit',space(m,.18),.91)
m=np.zeros((round(R*1.25),2))
for at,F in [(0,110),(.09,165),(.126,220)]:
 u=tsec(1)
 add(m,at,(sin(F*u)+.37*sin(F*2.006*u)+.35*sin(4*F*u))*env(u,.013,4.1),.35)
add(m,0,drum('kick')[:R],.59)
save('dice-lock',space(m,.25),.88)
