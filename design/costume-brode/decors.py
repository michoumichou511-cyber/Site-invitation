from photo import *
V=R+'design/references/voyage/';T=R+'public/themes/costume-brode/';W=1080
PAP=np.array([206,226,238],'f4') # ivoire BVR
def rd2(f,x0,y0,x1,y1,w=W):
  p=rd(V+f)[y0:y1,x0:x1];return cv2.resize(p,(w,round(p.shape[0]*w/p.shape[1])),interpolation=cv2.INTER_AREA)
def rampe(n):r=np.linspace(0,1,n);return r*r*(3-2*r)
def ivoire(p,f=.55):
  """Papier jaune -> ivoire plus frais, pour s'accorder au bleu nuit."""
  lab=cv2.cvtColor(np.clip(p,0,255).astype('uint8'),cv2.COLOR_BGR2LAB).astype('f4');b=lab[...,2]-128;L=lab[...,0]
  k=np.clip((L-120)/60,0,1)*np.clip(1-abs(lab[...,1]-130)/14,0,1)*np.clip(1-(b-26)/12,0,1)
  lab[...,2]=128+b*(1-f*.62*k);lab[...,0]=L+(255-L)*.16*k;return cv2.cvtColor(np.clip(lab,0,255).astype('uint8'),cv2.COLOR_LAB2BGR).astype('f4')
def assombrir(q,m,k=.62):return q*(1-m[...,None]*(1-k))
def rdA(f,k=1):
  i=Image.open('D:/louloua-archives/costume3d/'+f).convert('RGBA')
  if k!=1:i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS)
  a=np.array(i).astype('f4');return a[...,2::-1].copy(),a[...,3]/255
def papier_clair(c,cible=(196,222,238)):
  """Le rendu sort gris : remonte le papier vers un ivoire chaud, garde ombres et or."""
  hsv=cv2.cvtColor(np.clip(c,0,255).astype('uint8'),cv2.COLOR_BGR2HSV);m=((hsv[...,1]<60)&(hsv[...,2]>95)).astype('f4');ref=np.median(c[m>0],axis=0)
  k=cv2.GaussianBlur(m,(0,0),1.5)[...,None];q=np.clip(c*(np.array(cible,'f4')/ref),0,250);return c*(1-k)+q*k
def svA(c,a,f,q=80):sv(np.dstack([c,a*255]),T+f,q)
def fondre_bas(p,n,coul):
  r=rampe(n)[:,None,None];p=p.copy();p[-n:]=p[-n:]*(1-r)+np.array(coul,'f4')*r;return p
NUIT=(30,14,7)
def carte():
  p=rdw(R+'public/canva/circoncision/carte.webp');n,m=nuit(p)
  z=np.zeros(m.shape,'f4');z[1310:,:770]=1;m=m*cv2.GaussianBlur(z,(0,0),3)
  q=ivoire(p*(1-m[...,None])+n*m[...,None]*.68)
  # papier rallongé pour les téléphones longs : la bande vide est étirée, puis son grain est refait
  b=q[480:1260];b=cv2.resize(cv2.GaussianBlur(b,(0,0),3),(W,1200),interpolation=cv2.INTER_CUBIC)+grain(1200,W,1.3)
  r=rampe(60)[:,None,None];b[:60]=q[480:540]*(1-r)+b[:60]*r;b[-60:]=b[-60:]*(1-r)+q[1200:1260]*r
  o=np.concatenate([q[:480],b,q[1260:]])
  # l'arche dorée du haut (déjà vue sur d'autres modèles) disparaît sous le même papier ; deux coins brodés la remplacent
  hp=cv2.resize(cv2.GaussianBlur(q[480:900],(0,0),4),(W,760),interpolation=cv2.INTER_CUBIC)[::-1]+grain(760,W,1.3);k=rampe(160)[:,None,None];hp[-160:]=hp[-160:]*(1-k)+o[600:760]*k;o[:760]=hp
  c,a=rdA('o.png');sv(pose(o,np.clip(c*1.1,0,255),a,0,34,.35,(5,8)),T+'carte.webp',56)
def programme():
  p=rdw(R+'public/canva/circoncision/page.webp');n,m=nuit(p);m=cv2.dilate(m,np.ones((5,5)));z=np.zeros(m.shape,'f4');z[1500:1790,45:275]=1;cv2.circle(z,(52,1763),58,0,-1);m=m*cv2.GaussianBlur(z,(0,0),3);y0=slice(1650,1790);x0=slice(105,275);s0=p[y0,x0];mm=np.clip((62-s0.max(2))/22,0,1)[...,None];p[y0,x0]=s0*(1-mm)+s0.mean(2,keepdims=True)*mm*np.array([1.25,.95,.85],'f4')
  q=ivoire(p*(1-m[...,None])+n*m[...,None]*.68)
  bas=cv2.resize(q[1440:1920,:800],(W,648),interpolation=cv2.INTER_CUBIC);bas=cv2.addWeighted(bas,1.35,cv2.GaussianBlur(bas,(0,0),2.2),-.35,0)
  H=1944;pap=cv2.resize(cv2.GaussianBlur(q[480:1380],(0,0),4),(W,H),interpolation=cv2.INTER_CUBIC)+grain(H,W,1.3)
  k=rampe(150)[:,None,None];d=bas[:8].mean((0,1))-pap[H-648:H-640].mean((0,1));o=pap+d*np.linspace(0,1,H)[:,None,None]
  o[H-648:H-498]=o[H-648:H-498]*(1-k)+bas[:150]*k;o[H-498:]=bas[150:]
  # galon de velours posé en travers, en haut
  g=GAL;h=g.shape[0];a=np.ones((h+3,W+80),'f4');a[-3:]=np.linspace(1,0,3)[:,None];g=np.concatenate([g,g[-3:]]);g=np.concatenate([g[:,:40],g,g[:,-40:]],1)
  o=pose(o,g,a,-40,-6,.6,(6,14));sv(o,T+'programme.webp',60)
def allonge(p,y0,y1,H):
  """Étire la bande vide y0..y1 pour atteindre la hauteur H (tissu à fils verticaux : la couture ne se voit pas)."""
  n=H-(p.shape[0]-(y1-y0));m=cv2.resize(p[y0:y1],(W,n),interpolation=cv2.INTER_CUBIC);return np.concatenate([p[:y0],m,p[y1:]])
def youyou():
  """Bendir et ghaïta posés sur l'étoffe : le texte et le micro au-dessus."""
  p=np.clip(rdA('m.png')[0]*np.array([1.0,1.06,1.10],'f4')*1.08,0,255);sv(allonge(p,300,900,2052),T+'musiciens.webp',66)
def lieu():
  """Le chemin cousu en haut ; en bas le drap s'assombrit sous le texte."""
  p=np.clip(rdA('h.png')[0]*1.06,0,255);p=allonge(p,1250,1850,2052);h=p.shape[0];r=rampe(520);k=np.ones(h,'f4');k[1120:1640]=1-r*.55;k[1640:]=.45
  sv(p*k[:,None,None],T+'chemin.webp',66)
def reponse():
  """Carton d'ivoire posé sur le coton blanc de la chemise, plis et piqûres visibles autour."""
  z=cv2.resize(rdA('t.png')[0],(W,1944),interpolation=cv2.INTER_CUBIC);z=z/np.percentile(z.reshape(-1,3),90,axis=0);z=np.clip(z,0,1.12)*np.array([222,206,196],'f4')
  c,a=rdA('k.png',.945);c=papier_clair(c);c=cv2.resize(c,(c.shape[1],1800));a=cv2.resize(a,(a.shape[1],1800));sv(pose(np.clip(z,0,250),c,a,(W-c.shape[1])//2,72,.7,(10,20)),T+'reponse.webp',68)
if __name__=='__main__':
  q=sys.argv[1:] or['carte','programme','youyou','lieu','reponse','gilet','panneau','brandebourgs']
  if 'programme' in q or 'panneau' in q:P,_=rdA('p.png');GAL=P[1652:1855]
  for f in('carte','programme','youyou','lieu','reponse'):
    if f in q:globals()[f]()
  if 'panneau' in q:sv(P[200:1652],T+'palmettes.webp',46)
  if 'brandebourgs' in q:sv(np.clip(rdA('n.png')[0]*1.05,0,255),T+'brandebourgs.webp',62)
  if 'gilet' in q:
    for f,n in(('g','gauche'),('d','droite')):c,a=rdA(f+'.png');o=cv2.GaussianBlur((c[...,2]>c[...,0]*.9).astype('f4'),(0,0),2.5);o=np.clip(o*2.2,0,1)[...,None];c=cv2.GaussianBlur(c,(0,0),1.6)*(1-o)+c*o;L=(492,round(2340*492/610));c=cv2.resize(np.clip(c*1.08,0,255),L,interpolation=cv2.INTER_AREA);a=cv2.resize(a,L,interpolation=cv2.INTER_AREA);svA(c,a,n+'.webp',39)
    c,_=rdA('c.png',1080/756);c=c*(np.array([222,236,244],'f4')/np.percentile(c.reshape(-1,3),93,axis=0));c=235*(1-np.exp(-c/150))*1.12;sv(cv2.resize(c,(760,1647),interpolation=cv2.INTER_AREA),T+'chemise.webp',62)
    c,a=rdA('e.png');c=papier_clair(c,(203,228,242));s=cv2.GaussianBlur(np.roll(a,(16,6),(0,1)),(0,0),11)*.55;t=a+s*(1-a);svA(c*(a/np.maximum(t,1e-3))[...,None],t,'etiquette.webp',76)
    c,a=rdA('b.png',.6);svA(c*1.12,a,'bouton.webp',80)
  if 'og' in q:
    c=rdw(T+'chemise.webp');c=cv2.resize(c,(W,2340))
    for n,x in(('gauche',0),('droite',W-610)):
      i=np.array(Image.open(T+n+'.webp').convert('RGBA')).astype('f4');i=cv2.resize(i,(610,2340),interpolation=cv2.INTER_CUBIC);c=pose(c,i[...,2::-1],np.clip(i[...,3]/255,0,1),x,0,0)
    sv(cv2.resize(c[648:1215],(1200,630),interpolation=cv2.INTER_CUBIC),T+'og.jpg',84)
