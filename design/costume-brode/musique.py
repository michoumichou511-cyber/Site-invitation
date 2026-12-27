"""Air original pour « Costume brodé » : oud, qanun, derbouka et riq, tout en synthèse (aucun échantillon). 96 bpm, sol nahawand -> 80 s."""
import numpy as np,subprocess,sys
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100;R=np.random.default_rng(8);BPM=100;T=60/BPM;BAR=4*T
def corde(f,d,force=.8,brillance=.5,decl=.9965,pos=.18):
  """Karplus-Strong accordé (retard fractionnaire), attaque de plectre."""
  n=int(d*SR);P=SR/f-.5;N=int(P);fr=P-N;N=max(N,2)
  b=R.uniform(-1,1,N+1);k=int(1+(1-brillance)*7);b=np.convolve(np.r_[b,b],np.ones(k)/k,'same')[:N+1]
  c=int(N*pos)+1;b=b-np.roll(b,c)*.8;b/=abs(b).max()+1e-9
  o=np.zeros(n+N+2);o[:N+1]=b*force
  # récurrence par blocs de N échantillons
  i=N+1
  while i<n+N+1:
    j=min(i+N-1,n+N+1);s=np.arange(i,j);y=(1-fr)*o[s-N]+fr*o[s-N-1];y1=(1-fr)*o[s-N-1]+fr*o[np.maximum(s-N-2,0)];o[s]=decl*(.5*y+.5*y1);i=j
  o=o[:n];o*=np.minimum(1,np.arange(n)/40);t=int(.03*SR);o[-t:]*=np.linspace(1,0,t);return o
def boite(x,q):
  y=x.copy()*.55
  for f,g in q:y+=sosfilt(butter(2,[f*.82/(SR/2),f*1.2/(SR/2)],'band',output='sos'),x)*g
  return y
L=int(84*SR);mix=np.zeros((L,2));env=np.zeros(L)
def pose(x,t,g=1,pan=0):
  i=int(t*SR)
  if i>=L or i<0:return
  x=x[:L-i];a=(pan+1)*np.pi/4;mix[i:i+len(x),0]+=x*g*np.cos(a);mix[i:i+len(x),1]+=x*g*np.sin(a)
hz=lambda m:440*2**((m-69)/12)
def dum(g=1):
  n=int(.42*SR);t=np.arange(n)/SR;f=72+48*np.exp(-t*38);return g*(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9.5)+R.normal(0,.12,n)*np.exp(-t*120))
def tek(g=1,f=2100):
  n=int(.12*SR);t=np.arange(n)/SR;x=R.normal(0,1,n);x=sosfilt(butter(2,[f*.6/(SR/2),f*1.9/(SR/2)],'band',output='sos'),x);return g*(x*np.exp(-t*62)*1.1+.5*np.sin(2*np.pi*410*t)*np.exp(-t*48))
def riq(g=1):
  n=int(.16*SR);t=np.arange(n)/SR;x=sum(np.sin(2*np.pi*f*t+p) for f,p in((6100,0),(7430,1),(8890,2),(5230,.4)));return g*.16*(x+R.normal(0,1.3,n))*np.exp(-t*34)
def oud(m,t,d,g=1,pan=-.12):
  h=R.normal(0,.006);x=boite(corde(hz(m),d+.5,.8*g,.42+.2*g),[(190,.5),(420,.35),(950,.2)]);pose(x,t+h,.62,pan)
def qanun(m,t,d,g=1,pan=.3):
  for c,dt in((0,0),(.05,.004)):pose(corde(hz(m+c),d+.9,.5*g,.85,.9978,.1),t+dt+R.normal(0,.004),.30,pan)
# sol nahawand ; degrés -> notes
G=[55,57,58,60,62,63,66,67,69,70,72,74,75,78,79]
def ph(s):return [(None if a=='-' else int(a),float(b)) for a,b in(x.split(':') for x in s.split())]
A=ph('4:.5 7:1 7:.5 6:.5 7:.5 8:.5 6:.5 7:1.5 4:.5 5:.5 4:.5 3:.5 4:.5 5:.5 3:1 3:.5 2:.5 3:.5 4:.5 2:.5 1:.5 2:.5 0:1 2:.5 4:.5 1:.5 0:.5')
B=ph('7:.5 9:1 9:.5 8:.5 9:.5 10:.5 8:.5 7:.5 8:.5 9:.5 7:.5 8:1.5 -:.5 6:.5 8:1 8:.5 7:.5 8:.5 9:.5 7:.5 6:.5 5:.5 4:.5 5:.5 4:2')
C=ph('11:.5 10:.5 9:.5 10:.5 9:.5 8:.5 7:1 9:.5 8:.5 7:.5 8:.5 7:.5 6:.5 4:1 7:.5 5:.5 4:.5 3:.5 5:.5 4:.5 3:.5 2:.5 4:.5 2:.5 1:.5 1:.5 0:2')
print([sum(x[1] for x in p) for p in(A,B,C)])
def joue(p,t,inst,oct=0,g=1,orne=True):
  for a,d in p:
    if a is not None:
      m=G[a]+oct
      if inst is oud and orne and d>=1:  # rappel de plectre, geste du oud
        inst(m,t,d*T*.5,g)
        for k in range(1,int(d*4)):inst(m,t+k*T/4,T*.3,g*.42)
      else:inst(m,t,d*T,g)
      if orne and d>=1 and R.random()<.45:inst(m+(2 if (m+2)%12 in(7,9,10,0,2,3,6) else 1),t-.055,.09,g*.35)
    t+=d*T
def basse(t,notes,g=.8):
  for i,m in enumerate(notes):
    oud(m-12,t+i*BAR,1.6*T,g*.8,-.3);oud(m-5 if i%2 else m,t+i*BAR+2*T,T,g*.45,-.3)
def rythme(t,bars,g=1,plein=True):
  for b in range(bars):  # maqsoum : D T - T D - T -
    for q,k in((0,'d'),(.5,'t'),(1.5,'t'),(2,'d'),(3,'t')):pose(dum(g*.72) if k=='d' else tek(g*.42),t+b*BAR+q*T+R.normal(0,.004),1,.08)
    if plein:
      for q in(1,2.5,2.75,3.5,3.75):pose(tek(g*.15,2900),t+b*BAR+q*T+R.normal(0,.005),1,.2)
      for q in range(8):pose(riq(g*(.5 if q%2 else .28)),t+b*BAR+q*T/2+.004,1,-.35)
t=.3;b=[43+12,51,48+0,55]
# introduction : oud seul
for i,(m,d) in enumerate(((55,1),(62,.5),(67,1.5),(66,.5),(67,.5),(70,1),(69,.5),(67,.5),(62,2))):
  oud(m,t+sum(x[1] for x in((55,1),(62,.5),(67,1.5),(66,.5),(67,.5),(70,1),(69,.5),(67,.5),(62,2))[:i])*T,d*T,.8)
t+=8*T
H={'A':(55,55,60,55),'B':(58,57,62,62),'C':(55,62,60,55)}
plan=[('A',.55,0),('A',.9,1),('B',.95,1),('A',1,1),('C',1,1),('B',1,1),('C',1,1),('A',.7,0)]
for n,(s,g,pl) in enumerate(plan):
  p=dict(A=A,B=B,C=C)[s];d=sum(x[1] for x in p);assert d==16,(s,d)
  joue(p,t,oud,0,.85);basse(t,H[s],.75)
  if n>=2 and n<7:joue(p,t,qanun,12,.75 if s!='A' else .5,False)
  rythme(t,4,g*.8,bool(pl));t+=16*T
for i,m in enumerate((55,62,67,70,74,79)):oud(m,t+i*.07,2.8,.8);
pose(dum(.6),t);fin=t+3.4;print('durée',fin)
# réverbération de cour, compression douce
n=int(1.5*SR);tt=np.arange(n)/SR;ir=np.stack([R.normal(0,1,n)*np.exp(-tt*4.6) for _ in(0,1)],1);ir=sosfilt(butter(2,[250/(SR/2),5200/(SR/2)],'band',output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
W=np.stack([fftconvolve(mix[:,i],ir[:,i])[:L] for i in(0,1)],1);x=mix+W*.22
x=x[:int(fin*SR)];x/=np.abs(x).max()*.55;x=np.tanh(x*1.05);f=int(2.2*SR);x[-f:]*=np.linspace(1,0,f)[:,None]**1.5;x*=.86/np.abs(x).max()
import wave
w=wave.open('air.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
