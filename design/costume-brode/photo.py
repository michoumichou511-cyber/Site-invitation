import sys;sys.path.insert(0,'D:/louloua-archives/invitations-harnais')
from velours import *
R='C:/Users/loulou/Site-invitation-ccr-d2267a67-rbmgy6/'
def nuit(p,sat=1.):
  """Velours et feutre bordeaux -> bleu nuit ; or, peau, papier et flammes gardés."""
  u=np.clip(p,0,255).astype('uint8');lab=cv2.cvtColor(u,cv2.COLOR_BGR2LAB).astype('f4');L,a,b=[lab[...,i]-(0 if i==0 else 128) for i in range(3)]
  # rouge franc : a* bien plus fort que b* (l'or et le papier ont b* >= a*)
  m=np.clip((a-b*.95-2)/7,0,1)*np.clip((a-6)/7,0,1)
  som=(L<34).astype('f4')*np.clip((a-2)/4,0,1);m=np.maximum(m,som*np.clip((a-b*.75)/4,0,1));m=cv2.GaussianBlur(m,(0,0),1)
  C=np.hypot(a,b)*sat;n=np.stack([L*1.02,128+C*.16,128-C*.62],-1)
  q=cv2.cvtColor(np.clip(n,0,255).astype('uint8'),cv2.COLOR_LAB2BGR).astype('f4');return p*(1-m[...,None])+q*m[...,None],m
def rdw(f):return cv2.cvtColor(np.array(Image.open(f).convert('RGB')),cv2.COLOR_RGB2BGR).astype('f4')
if __name__=='__main__':
  p=rdw(R+'public/canva/circoncision/carte.webp');q,m=nuit(p);cv2.imwrite('t1.png',q[1290:])
  p=rdw(R+'public/canva/circoncision/page.webp');q,m=nuit(p);cv2.imwrite('t2.png',q[960:])
