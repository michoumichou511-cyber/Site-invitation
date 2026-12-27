"""Gilet d'enfant en velours bleu nuit brodé d'or, vu de face, plein écran. Unité : 1 = 1000 px d'une image 1080x2340.
blender -b --factory-startup -t 4 -P gilet.py -- <gauche|droite|chemise|panneau|bouton> <échelle %> <échantillons> <sortie.png>"""
import bpy,sys,math,random
import numpy as np
from mathutils import Vector,noise
A=sys.argv[sys.argv.index('--')+1:];QUOI,ECH,SPP,OUT=A[0],int(A[1]),min(int(A[2]),22),A[3]
W,H=1.08,2.34
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
rnd=random.Random(5);TAU=math.tau
# ---------- matières
def mat(n):
  m=bpy.data.materials.new(n);m.use_nodes=True;return m,m.node_tree,m.node_tree.nodes['Principled BSDF']
def velours():
  m,t,b=mat('velours');N=t.nodes;L=t.links
  tc=N.new('ShaderNodeTexCoord')
  g=N.new('ShaderNodeTexNoise');g.inputs['Scale'].default_value=5.5;g.inputs['Detail'].default_value=5;g.inputs['Roughness'].default_value=.55
  f=N.new('ShaderNodeTexNoise');f.inputs['Scale'].default_value=420;f.inputs['Detail'].default_value=2
  im=N.new('ShaderNodeTexImage');im.image=bpy.data.images.load('D:/louloua-archives/costume3d/velours-%s2.png'%('d' if QUOI in('droite','arche') else 'g'));im.image.colorspace_settings.name='Non-Color';im.extension='MIRROR'
  mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1/1.4,1/2.6,1);mp.inputs['Location'].default_value=(.5,.05,0);L.new(tc.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],im.inputs[0])
  L.new(tc.outputs['Object'],g.inputs[0]);L.new(tc.outputs['Object'],f.inputs[0])
  r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.10;r.color_ramp.elements[1].position=.95;r.color_ramp.elements.new(.45).color=(.0085,.0165,.058,1)
  r.color_ramp.elements[0].color=(.0028,.0052,.020,1);r.color_ramp.elements[2].color=(.030,.054,.155,1)
  L.new(im.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
  b.inputs['Roughness'].default_value=.95;b.inputs['Specular IOR Level'].default_value=.12
  b.inputs['Sheen Weight'].default_value=1;b.inputs['Sheen Roughness'].default_value=.38;b.inputs['Sheen Tint'].default_value=(.30,.42,.86,1)
  bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=.0022
  L.new(f.outputs[0],bp.inputs['Height'])
  h=N.new('ShaderNodeTexNoise');h.inputs['Scale'].default_value=26;h.inputs['Detail'].default_value=6;h.inputs['Roughness'].default_value=.65;L.new(tc.outputs['Object'],h.inputs[0])
  b2=N.new('ShaderNodeBump');b2.inputs['Strength'].default_value=.5;b2.inputs['Distance'].default_value=.007;L.new(h.outputs[0],b2.inputs['Height']);L.new(bp.outputs[0],b2.inputs['Normal']);L.new(b2.outputs[0],b.inputs['Normal']);return m
def orr(n='or',c=(.80,.53,.20),r=.34):
  m,t,b=mat(n);N=t.nodes;L=t.links;b.inputs['Metallic'].default_value=1
  x=N.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=30;tc=N.new('ShaderNodeTexCoord');L.new(tc.outputs['Object'],x.inputs[0])
  k=N.new('ShaderNodeValToRGB');k.color_ramp.elements[0].color=(c[0]*.72,c[1]*.66,c[2]*.6,1);k.color_ramp.elements[1].color=(min(1,c[0]*1.12),c[1]*1.12,c[2]*1.15,1);k.color_ramp.elements[0].position=.3;k.color_ramp.elements[1].position=.7
  L.new(x.outputs[0],k.inputs[0]);L.new(k.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=r;return m
def coton():
  m,t,b=mat('coton');N=t.nodes;L=t.links;b.inputs['Base Color'].default_value=(.80,.765,.70,1);b.inputs['Roughness'].default_value=.9;b.inputs['Sheen Weight'].default_value=.2
  tc=N.new('ShaderNodeTexCoord');w=[]
  for d in('X','Y'):
    v=N.new('ShaderNodeTexWave');v.bands_direction=d;v.inputs['Scale'].default_value=95;v.inputs['Distortion'].default_value=1.2;L.new(tc.outputs['Object'],v.inputs[0]);w.append(v)
  a=N.new('ShaderNodeMath');a.operation='MULTIPLY';L.new(w[0].outputs[1],a.inputs[0]);L.new(w[1].outputs[1],a.inputs[1])
  bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.25;bp.inputs['Distance'].default_value=.002;L.new(a.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal']);return m
VEL,OR,OR2,COT=velours(),orr(),orr('or-clair',(.96,.66,.27),.27),coton()
# ---------- relief du tissu
def relief(x,y):
  a=noise.noise(Vector((x*1.5+3,y*.75,1.7)))*.040+noise.noise(Vector((x*4+7,y*1.6,4.1)))*.010
  return a+.045*math.exp(-((abs(x)-.27)/.22)**2)
CIBLE={'velours':[],'or':[],'clair':[],'coton':[]}
# ---------- courbes
def ech(p,pas):
  p=np.asarray(p,float);d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];n=max(2,int(d[-1]/pas)+1);s=np.linspace(0,d[-1],n)
  return np.c_[np.interp(s,d,p[:,0]),np.interp(s,d,p[:,1])],d[-1]
def normales(p):
  t=np.gradient(p,axis=0);t/=np.hypot(*t.T)[:,None]+1e-9;return np.c_[-t[:,1],t[:,0]]
TUBES={}
def tube(pts3,r,m='or'):
  TUBES.setdefault((m,round(r,5)),[]).append(pts3)
def corde(p,r=.0052,m='or',brins=2,z0=0,pas=None,rel=True):
  """Cordonnet : brins torsadés posés sur le velours."""
  pas=pas or r*5.2;q,_=ech(p,pas/9);n=normales(q);s=np.arange(len(q))*TAU/9
  z=np.array([relief(x,y) for x,y in q]) if rel else np.zeros(len(q))
  for k in range(brins):
    f=s+k*TAU/brins;c=q+n*(np.cos(f)*r*.52)[:,None]
    tube(np.c_[c,z+z0+r*.7+np.sin(f)*r*.52],r*.62,m)
def couche(p,nb=3,r=.0036,e=.0066,m='or',ferme=None):
  """Fils couchés côte à côte, comme le mejboud : volute épaisse et brillante."""
  q,_=ech(p,.006);n=normales(q);L=len(q);t=np.linspace(0,1,L)
  k=1-np.clip((t-.72)/.28,0,1)*.55 if ferme is None else ferme(t)
  for i in range(nb):corde(q+n*((i-(nb-1)/2)*e*k)[:,None],r,m)
def spirale(cx,cy,R,r,tours,a0,sens=1):
  t=np.linspace(0,1,70);a=a0+sens*t*tours*TAU;rr=R*(r/R)**t;return np.c_[cx+rr*np.cos(a),cy+rr*np.sin(a)]
def bez(*P,n=40):
  P=np.array(P,float);t=np.linspace(0,1,n)[:,None];return (1-t)**3*P[0]+3*(1-t)**2*t*P[1]+3*(1-t)*t*t*P[2]+t**3*P[3]
def perle(x,y,r=.0085,m='clair',z0=0):
  CIBLE.setdefault('perles',[]).append((x,y,relief(x,y)+r*.6+z0,r,m))
def feuille(x,y,a,L,l,m='or'):
  """Feuille au passé plat : fils serrés en travers, contour de cordonnet."""
  c,s=math.cos(a),math.sin(a);R=lambda u,v:(x+c*u-s*v,y+s*u+c*v)
  n=int(L/.0055);w=lambda t:l*math.sin(math.pi*min(1,t**.8))**.85
  for i in range(1,n):
    t=i/n
    for sg in(1,-1):
      a0=R(t*L,0);b0=R(min(1.0,t+.10)*L,sg*w(t));q,_=ech([a0,b0],.004)
      z=np.array([relief(*u) for u in q])+.0035+.0075*np.sin(np.linspace(.5,math.pi,len(q)));tube(np.c_[q,z],.0031,m)
  t=np.linspace(0,1,40)
  corde([R(k*L,w(k)*1.06) for k in t],.0034,'clair',z0=.002);corde([R(k*L,-w(k)*1.06) for k in t],.0034,'clair',z0=.002)
  corde([R(k*L*.86,0) for k in t],.0034,"clair",z0=.007)
# ---------- galon : dessin en (longueur, écart au bord), posé le long du bord
def galon(bord,cote,ecart=0,coins=True):
  p,L=ech(bord,.004);n=normales(p)*cote;D=np.arange(len(p))*(L/(len(p)-1))
  # normales lissées dans les virages
  k=np.ones(41)/41;nn=np.c_[[np.convolve(np.pad(n[:,i],20,'edge'),k,'valid') for i in(0,1)]].T;nn/=np.hypot(*nn.T)[:,None]
  def P(st):
    st=np.asarray(st,float);s=st[:,0];e=st[:,1]
    return np.c_[np.interp(s,D,p[:,0])+np.interp(s,D,nn[:,0])*e,np.interp(s,D,p[:,1])+np.interp(s,D,nn[:,1])*e]
  S=np.linspace(0,L,int(L/.01))
  li=lambda e:P(np.c_[S,np.full(len(S),e)])
  corde(li(.004),.0095,'clair',3);corde(li(.024),.0045)
  corde(li(.036),.0045)
  corde(li(.158),.0045);corde(li(.170),.0075,'clair',3)
  m=.097;amp=.022;la=L/max(1,round(L/.200))
  couche(P(np.c_[S,m+amp*np.sin(S/la*TAU)]),2,.0034,.0062)
  for i in range(int(round(2*L/la))):
    sc=(i+.5)*la/2;up=1 if i%2==0 else -1
    # volute logée dans chaque creux de la tige
    c=(sc,m-up*.020);sp=spirale(c[0],c[1],.031,.006,1.35,math.pi*(.5 if up<0 else -.5)+math.pi+.9*up,up)
    if sc-.04>0 and sc+.04<L:
      couche(P(sp),2,.0032,.0058);pt=P([c])[0];perle(*pt,.0072)
      d=P([(sc-.045*1,m+up*.010),(sc-.030,m-up*.044)]);a=math.atan2(*(d[1]-d[0])[::-1]);feuille(*P([(sc+.047,m-up*.006)])[0],a,.036,.0085)
  for s in np.arange(.02,L,.024):
    q=P([(s,.184)])[0];perle(*q,.0046,'or')
  return P
# ---------- motif de poitrine : palmette et volutes
def palmette(cx,cy,k=1,sens=1):
  T=lambda pts:[(cx+sens*k*x,cy+k*y) for x,y in pts]
  tige=bez((0,-.30),(.07,-.16),(-.07,-.02),(0,.14));couche(T(tige),4,.0036,.0066,ferme=lambda t:1-.45*t)
  def br(y0,dx,dy,R,s,tours=1.25):
    e=(s*dx,y0+dy);q=bez((0,y0),(s*dx*.15,y0+dy*.75),(s*dx*.55,y0+dy*1.25),e,n=30)
    a0=math.pi/2;sp=spirale(e[0],e[1]-R,R,R*.17,tours,a0,-s);couche(T(np.r_[q[:-1],sp]),3,.0036,.0066);
    perle(*T([(e[0],e[1]-R)])[0],.0095*k)
    f=bez(*[(0,y0),(s*dx*.15,y0+dy*.75),(s*dx*.55,y0+dy*1.25),e],n=30)[17]
    a=math.atan2(dy,s*dx)+s*.55
    feuille(*T([f])[0],a if sens>0 else math.pi-a,.062*k,.015*k)
  for y0,dx,dy,R in((-.25,.115,.075,.044),(-.11,.098,.085,.038),(.03,.075,.075,.030)):
    for s in(1,-1):br(y0,dx,dy,R,s)
  for a,l in((90,.105),(52,.085),(128,.085),(20,.060),(160,.060)):
    b=math.radians(a);feuille(*T([(0,.145)])[0],b if sens>0 else math.pi-b,l*k,l*.2*k,'or')
  perle(*T([(0,.145)])[0],.016*k);
  for x,y in((0,.275),(.055,.262),(-.055,.262),(0,-.335),(.032,-.325),(-.032,-.325)):perle(*T([(x,y)])[0],.0088*k)
# ---------- boutons tressés et brandebourgs
def bouton(x,y,r=.030,z0=.03):
  z=relief(x,y)+z0;CIBLE.setdefault('perles',[]).append((x,y,z,r*.93,'or'))
  t=np.linspace(0,TAU*5,520)
  for k in range(1):
    lat=1.12*np.sin(t*7/5);lon=t+.4;c=np.cos(lat);p=np.c_[x+r*c*np.cos(lon),y+r*np.sin(lat)*.96,z+r*c*np.sin(lon)]
    for d in(-1,0,1):
      q=p.copy();nm=np.gradient(p,axis=0);nm/=np.linalg.norm(nm,axis=1)[:,None];rad=(p-[x,y,z])/r;b=np.cross(nm,rad);tube(q+b*d*.0042+rad*.002,.0027,'clair')
def brandebourg(y,cote):
  s=cote;x0=s*.022;z0=.012
  for d in(-.0085,.0085):corde([(x0,y+d),(s*.175,y+d*1.1)],.0052,'clair',3,z0)
  for a in(0,1,-1):  # trèfle au bout
    c=(s*(.182+.040*(a==0)),y+a*.025);corde(spirale(c[0],c[1],.019,.019,1.05,math.pi if s>0 else 0),.0050,'clair',3,z0);
  perle(s*.186,y,.011,z0=z0)
  if s>0:  # ganse, côté droit, passée autour du bouton
    t=np.linspace(-.5,TAU+.5-TAU,1);b=bez((x0,y+.010),(-.030,y+.052),(-.062,y+.040),(-.062,y));c=bez((-.062,y),(-.062,y-.040),(-.030,y-.052),(x0,y-.010));corde(np.r_[b,c[1:]],.0055,'clair',3,.020)
# ---------- panneaux
YV=1.72;BOUTONS=(1.60,1.44,1.28,1.12)
def bord(s):
  haut=bez((s*.245,2.50),(s*.235,2.18),(s*.09,1.90),(s*.006,YV+.02),n=60);droit=np.c_[np.full(30,s*.004),np.linspace(YV,.46,30)]
  bas=bez((s*.004,.44),(s*.006,.24),(s*.07,.105),(s*.24,.085),n=50);hem=np.c_[np.linspace(s*.26,s*.66,20),np.full(20,.083)]
  q,_=ech(np.r_[haut,droit,bas,hem],.008);k=np.hanning(15);k/=k.sum()
  return np.c_[[np.convolve(np.pad(q[:,i],7,'edge'),k,'valid') for i in(0,1)]].T
def tissu(poly,m,nom,ep=.012):
  """Remplit un contour puis le subdivise et l'épouse au relief."""
  import bmesh
  x0,y0=poly.min(0);x1,y1=poly.max(0);pas=.011;nx,ny=int((x1-x0)/pas)+2,int((y1-y0)/pas)+2
  me=bpy.data.meshes.new(nom);bm=bmesh.new();c=bpy.data.curves.new(nom,'CURVE');c.dimensions='2D';c.fill_mode='BOTH'
  sp=c.splines.new('POLY');sp.points.add(len(poly)-1);sp.use_cyclic_u=True
  for i,(x,y) in enumerate(poly):sp.points[i].co=(x,y,0,1)
  o=bpy.data.objects.new(nom,c);S.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();tm=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o)
  bm.from_mesh(tm);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
  for ax,a,b in((0,x0,x1),(1,y0,y1)):
    for v in np.arange(a+pas,b,pas*1.6):
      no=[0,0,0];no[ax]=1;co=[0,0,0];co[ax]=v;bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no)
  for v in bm.verts:v.co.z=relief(v.co.x,v.co.y)
  bmesh.ops.recalc_face_normals(bm,faces=bm.faces);
  if sum(f.normal.z for f in bm.faces)<0:bmesh.ops.reverse_faces(bm,faces=bm.faces)
  bm.to_mesh(me)
  for p in me.polygons:p.use_smooth=True
  o=bpy.data.objects.new(nom,me);S.collection.objects.link(o);me.materials.append(m)
  if ep:
    so=o.modifiers.new('e','SOLIDIFY');so.thickness=ep;so.offset=-1
  return o
MOUCHES=[(x+(.05 if j%2 else 0),y) for j,y in enumerate(np.arange(.24,2.30,.115)) for x in(.27,.37,.47) if not(.98<y<1.80 and True) and not(.23<y<.74) and x+(.05 if j%2 else 0)>.235+max(0,(y-1.72)*.42)]
def demi(s):
  b=bord(s);poly=np.r_[b,[(s*.66,2.50)]];tissu(poly,VEL,'demi');galon(b,-1 if s<0 else 1) if False else galon(b,1 if s>0 else -1)
  palmette(s*.385,1.36,.98,s);palmette(s*.40,.47,.66,s);[perle(s*x,y,.0065) for x,y in MOUCHES]
  for y in BOUTONS:
    brandebourg(y,s)
    if s<0:bouton(-.035,y)
def chemise():
  global relief
  r0=relief
  def relief(x,y):return .016*math.sin(x*21+noise.noise(Vector((x*2,y*1.3,0)))*3)*(.35+abs(x)*2)+noise.noise(Vector((x*3,y*1.2,9)))*.02-.07
  tissu(np.array([(-.7,-.1),(.7,-.1),(.7,2.5),(-.7,2.5)]),COT,'fond',0)
  r1=relief
  def relief(x,y):return r1(x,y)*.4-.022
  tissu(np.array([(-.045,-.1),(.045,-.1),(.045,2.17),(-.045,2.17)]),COT,'patte',.010)
  for s in(-1,1):
    b=bez((0,2.135),(s*.10,2.14),(s*.185,2.20),(s*.235,2.33));h=bez((s*.250,2.44),(s*.20,2.33),(s*.11,2.265),(s*.006,2.255));tissu(np.r_[b,h][::s],COT,'col',.03)
    corde(b+[0,.014],.0024,'coton',2,.032);corde(h-[0,.014],.0024,'coton',2,.032)
    corde([(s*.036,-.1),(s*.036,2.12)],.0026,'coton',2,.012)
    for e in(.066,.080):corde([(s*e,-.1),(s*e,2.10)],.0026,'coton',2,.012)
  for y in(2.05,1.93,1.81):
    for a in(-1,1):couche([(0,y),(a*.030,y)],2,.0026,.0052,'coton')
    CIBLE.setdefault('perles',[]).append((0,y,.012,.0125,'coton'))
  relief=r0
  for s in(-1,1):
    o=tissu(np.r_[bord(s),[(s*.66,2.50)]],VEL,'ombre');o.visible_camera=False
def papier():
  m,t,b=mat('papier');N=t.nodes;L=t.links;b.inputs['Base Color'].default_value=(.86,.80,.69,1);b.inputs['Roughness'].default_value=.9
  f=N.new('ShaderNodeTexNoise');f.inputs['Scale'].default_value=60;f.inputs['Detail'].default_value=8;f.inputs['Roughness'].default_value=.7;bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.22;bp.inputs['Distance'].default_value=.004;L.new(f.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal']);return m
def cartouche(w,h,c,e=0):
  # coins rentrants, comme une étiquette de couturier
  P=[];w-=e;h-=e;c=c+0*e
  for sx,sy in((1,1),(-1,1),(-1,-1),(1,-1)):
    a=np.linspace(0,1,14)*math.pi/2;q=[(sx*(w-c*math.cos(t)),sy*(h-c*math.sin(t))) for t in a]
    P+=q if sx*sy<0 else q[::-1]
  return np.array(P)
def etiquette():
  global relief
  relief=lambda x,y:0
  y0=.735;C=cartouche(.335,.285,.05);tissu(C+[0,y0],papier(),'etiquette',.010)
  for e,r in((.022,.0020),(.032,.0011)):
    q=cartouche(.335,.285,.05,e)+[0,y0];q=np.r_[q,q[:1]];z=np.full(len(q),.0005);tube(np.c_[q,z],r,'clair')
  # oeillet et cordon jusqu'au dernier bouton
  t=np.linspace(0,TAU,40);tube(np.c_[.017*np.cos(t),y0+.232+.017*np.sin(t),np.full(40,.003)],.005,'clair')
  for s in(-1,1):
    q,_=ech(bez((s*.004,y0+.236),(s*.030,1.02),(s*.045-.02,1.05),(-.035+s*.034,1.125)),.001);n=normales(q)
    for k in range(3):
      f=np.arange(len(q))*TAU/26+k*TAU/3;c=q+n*(np.cos(f)*.0028)[:,None];tube(np.c_[c,.022+np.sin(f)*.0028],.0034,'clair')
def carton():
  global relief
  relief=lambda x,y:0
  tissu(cartouche(.475,.90,.075),papier(),'carton',.008)
  for e,r in((.026,.0026),(.040,.0013)):
    q=cartouche(.475,.90,.075,e);q=np.r_[q,q[:1]];tube(np.c_[q,np.full(len(q),.0005)],r,'clair')
def panneau():
  tissu(np.array([(-.7,-.1),(.7,-.1),(.7,2.2),(-.7,2.2)]),VEL,'fond',0)
  galon(np.array([(-.68,.05),(.68,.05)]),1)
  palmette(0,.62,1.12,1);palmette(-.345,.50,.84,-1);palmette(.345,.50,.84,1)
  for x,y in((0,1.03),(-.17,.88),(.17,.88),(-.345,.83),(.345,.83),(-.50,.90),(.50,.90)):perle(x,y,.0075)
def arche():
  tissu(np.array([(-.7,-.1),(.7,-.1),(.7,2.2),(-.7,2.2)]),VEL,'fond',0)
  a=np.r_[bez((-.47,-.1),(-.47,.4),(-.47,.8),(-.47,1.10)),bez((-.47,1.12),(-.47,1.46),(-.22,1.62),(0,1.76)),bez((0,1.76),(.22,1.62),(.47,1.46),(.47,1.12)),bez((.47,1.10),(.47,.8),(.47,.4),(.47,-.1))]
  q,_=ech(a,.008);k=np.hanning(9);k/=k.sum();galon(np.c_[[np.convolve(np.pad(q[:,i],4,'edge'),k,'valid') for i in(0,1)]].T[:,:],1)

# ---------- décors propres à la fête : musiciens, brandebourgs, coins de carte
def simple(n,c,r=.5,metal=0,grain=0,ech=(1,1,1),c2=None,vernis=0):
  m,t,b=mat(n);N=t.nodes;L=t.links;b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=vernis;b.inputs['Coat Roughness'].default_value=.18
  tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=ech;L.new(tc.outputs['Object'],mp.inputs[0])
  x=N.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=7;x.inputs['Detail'].default_value=9;x.inputs['Roughness'].default_value=.62;L.new(mp.outputs[0],x.inputs[0])
  k=N.new('ShaderNodeValToRGB');k.color_ramp.elements[0].position=.34;k.color_ramp.elements[1].position=.68;k.color_ramp.elements[0].color=(*(c2 or [v*.7 for v in c]),1);k.color_ramp.elements[1].color=(*c,1);L.new(x.outputs[0],k.inputs[0]);L.new(k.outputs[0],b.inputs['Base Color'])
  if grain:
    bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=grain;bp.inputs['Distance'].default_value=.003;L.new(x.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
  return m
def tour(profil,m,nom,n=96):
  """Pièce tournée autour de z : profil = [(rayon, z)]."""
  P=np.array(profil,float);k=len(P);a=np.linspace(0,TAU,n,endpoint=False);v=[(r*math.cos(t),r*math.sin(t),z) for t in a for r,z in P]
  f=[(i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+j+1,i*k+j+1) for i in range(n) for j in range(k-1)]
  me=bpy.data.meshes.new(nom);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(nom,me);S.collection.objects.link(o);me.materials.append(m)
  import bmesh
  b=bmesh.new();b.from_mesh(me);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me)
  for p in me.polygons:p.use_smooth=True
  e=o.modifiers.new('a','EDGE_SPLIT');e.split_angle=.7;return o
def musiciens():
  tissu(np.array([(-.7,-.1),(.7,-.1),(.7,2.2),(-.7,2.2)]),simple('satin',(.013,.026,.085),.42,0,.12,(2,.35,1),(.007,.014,.050)),'etoffe',0)
  Y=np.linspace(-.1,2.1,90)
  for x0 in(-.475,.475):
    for d,r,m in((-.016,.0030,'or'),(0,.0058,'clair'),(.016,.0030,'or')):corde(np.c_[np.full(90,x0+d),Y],r,m,2)
  bois=simple('noyer',(.20,.085,.030),.38,0,.10,(1.5,1.5,14),(.075,.028,.010),.5);peau=simple('peau',(.88,.70,.46),.6,0,.08,(.8,.8,1),(.74,.55,.33));henne=simple('henne',(.20,.045,.016),.7)
  R=.335;c=(.085,.47)
  o=tour([(R,.0),(R+.022,.0),(R+.024,.10),(R+.016,.112),(R-.002,.114),(R-.006,.108)],bois,'cadre',160);o.location=(*c,.02);o.rotation_euler=(.03,-.02,0)
  o=tour([(0,.1105),(R*.5,.1105),(R*.9,.111),(R+.001,.1135),(R+.014,.108),(R+.0265,.090),(R+.0265,.078)],peau,'peau',160);o.location=(*c,.02);o.rotation_euler=(.03,-.02,0)
  z=.1345;cer=lambda r,n=200:[(c[0]+r*math.cos(t),c[1]+r*math.sin(t),z+(r*math.sin(t))*.03+(r*math.cos(t))*.02) for t in np.linspace(0,TAU,n)]
  for r,e in((.292,.0030),(.280,.0014),(.118,.0026),(.108,.0013)):TUBES.setdefault(('henne',e),[]).append(np.array(cer(r)))
  for k in range(12):
    a=k*TAU/12;t=np.linspace(0,1,30)
    for s in(1,-1):
      for ra,rb,l in((.122,.262,.026),(.020,.100,.015)):
        rr=ra+(rb-ra)*t;w=s*l*np.sin(np.pi*t);x=rr*np.cos(a)-w*np.sin(a);y=rr*np.sin(a)+w*np.cos(a);TUBES.setdefault(('henne',.0022),[]).append(np.c_[c[0]+x,c[1]+y,z+y*.03+x*.02])
    b=a+TAU/24;x,y=.246*math.cos(b),.246*math.sin(b);CIBLE.setdefault('perles',[]).append((c[0]+x,c[1]+y,z-.002+y*.03+x*.02,.0070,'henne'))
  for k in range(28):
    a=k*TAU/28;CIBLE.setdefault('perles',[]).append((c[0]+(R+.026)*math.cos(a),c[1]+(R+.026)*math.sin(a),.106,.0085,'clair'))
  # ghaïta : corps conique en olivier, pavillon évasé, bagues de laiton, anche
  bo2=simple('olivier',(.36,.175,.060),.34,0,.08,(9,9,1.2),(.13,.050,.016),.6);lai=orr('laiton',(.92,.62,.25),.24);noir=simple('trou',(.010,.006,.004),.9)
  E=bpy.data.objects.new('ghaita',None);S.collection.objects.link(E)
  def g(p,m,n):o=tour(p,m,n,72);o.parent=E;return o
  g([(.020,0),(.021,.10),(.0235,.30),(.028,.44),(.037,.53),(.056,.60),(.083,.645),(.090,.652),(.088,.656),(.078,.648),(.048,.60),(.02,.5)],bo2,'corps')
  for z0,r in((0,.0225),(.105,.0238),(.41,.0288),(.50,.0350)):g([(r-.003,z0-.011),(r+.0035,z0-.009),(r+.0055,z0),(r+.0035,z0+.009),(r-.003,z0+.011)],lai,'bague')
  g([(.083,.640),(.093,.645),(.0955,.652),(.092,.659),(.084,.657)],lai,'bord');g([(.0,-.028),(.030,-.028),(.031,-.025),(.031,-.022),(.0,-.022)],lai,'disque');g([(.0075,-.075),(.0075,0)],lai,'tuyau');g([(.0,-.125),(.010,-.125),(.008,-.09),(.0045,-.072)],peau,'anche')
  for i in range(7):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.0072,depth=.012,location=(0,.0232+.0012*i*.35,.145+i*.037));h=bpy.context.object;h.rotation_euler=(math.pi/2,0,0);h.data.materials.append(noir);h.parent=E
  E.rotation_euler=(0,0,0);d=Vector((-.60,.62,-.035)).normalized();q=d.to_track_quat('Z','Y');E.rotation_mode='QUATERNION'
  # les trous regardent le ciel
  best=min((( (q@__import__('mathutils').Quaternion((0,0,1),a))@Vector((0,1,0))).z*-1,a) for a in np.linspace(0,TAU,180));E.rotation_quaternion=q@__import__('mathutils').Quaternion((0,0,1),best[1]);E.location=(.33,.185,.186);E.scale=(1.12,1.12,1.12)
def brandebourgs():
  global relief
  tissu(np.array([(-.7,-.1),(.7,-.1),(.7,2.2),(-.7,2.2)]),VEL,'fond',0)
  for y in(1.735,.165):
    n0={k:len(v) for k,v in TUBES.items()};p0=len(CIBLE.get('perles',[]))
    for s in(-1,1):
      brandebourg(y,s)
      couche([(s*x,yy) for x,yy in bez((.225,y),(.27,y+.055),(.33,y+.05),(.36,y))],3)
      couche(spirale(s*.365,y-.026,.028,.006,1.3,math.pi/2,-s),3);perle(s*.365,y-.026,.009)
      feuille(s*.372,y+.008,.35 if s>0 else math.pi-.35,.07,.016);feuille(s*.285,y+.040,1.0 if s>0 else math.pi-1.0,.05,.012)
    bouton(-.035,y);
    k=1.0
  for x in(-.505,.505):
    corde([(x,-.1),(x,2.1)],.0075,'clair',3);corde([(x-.016,-.1),(x-.016,2.1)],.0036);corde([(x+.016,-.1),(x+.016,2.1)],.0036)
def coins():
  global relief
  relief=lambda x,y:0
  for s in(-1,1):
    # une branche le long du haut, une le long du côté, nées du coin
    for q0,fl in((lambda u,v:(s*(.485-u),.325-v),0),(lambda u,v:(s*(.485-v),.325-u),1)):
      g=(1,.92)[fl];T=lambda q:[q0(x*g,y*g) for x,y in q]
      couche(T(bez((.0,.0),(.09,.035),(.17,-.018),(.265,.012))),3)
      m=(-s if fl==0 else s)
      for x,y,R,sg,a in((.075,.050,.030,1,-math.pi/2),(.165,.036,.025,1,-math.pi/2)):
        t=np.linspace(0,1,70);an=a+t*1.35*TAU;rr=R*(.18)**t;couche(T(np.c_[x+rr*np.cos(an),y+rr*np.sin(an)]),3);perle(*T([(x,y)])[0],.0078)
      for x,y,a,l in((.265,.012,.1,.060),(.215,.004,.95,.045),(.120,.012,.8,.040),(.205,.000,-.55,.034)):
        p,q=T([(x,y),(x+.01*math.cos(a),y+.01*math.sin(a))]);feuille(*p,math.atan2(q[1]-p[1],q[0]-p[0]),l,l*.25)
      for x,y in((.345,.022),(.285,.050),(.120,.092)):perle(*T([(x,y)])[0],.006)
    perle(s*.485,.325,.017)
def coton_plis():
  """Coton blanc de la chemise : plis cousus et rangs de piqûres, sans ombre du gilet."""
  global relief
  relief=lambda x,y:.020*abs(math.sin(x*26))**.6+noise.noise(Vector((x*2.5,y*.8,3)))*.012
  tissu(np.array([(-.7,-.1),(.7,-.1),(.7,2.2),(-.7,2.2)]),COT,'fond',0)
  for k in range(-5,6):
    x=k*math.pi/26
    for d in(-.012,.012):
      for y in np.arange(-.08,2.1,.022):corde([(x+d,y),(x+d,y+.014)],.0024,'coton',2,.002)
def chemin():
  """Le lieu : un fil d'or cousu mène à un repère brodé ; l'aiguille est encore piquée au bout."""
  tissu(np.array([(-.7,-.1),(.7,-.1),(.7,2.2),(-.7,2.2)]),simple('drap',(.030,.060,.185),.9,0,.5,(9,60,1),(.016,.034,.115)),'drap',0)
  cx,cy,R=0,1.52,.150
  t=np.radians(np.linspace(-38,218,90));haut=np.c_[cx+R*np.cos(t),cy+R*np.sin(t)];pt=(cx,cy-.330)
  g=bez(tuple(haut[-1]),(cx-.085,cy-.17),(cx-.022,cy-.24),pt);d=bez(pt,(cx+.022,cy-.24),(cx+.085,cy-.17),tuple(haut[0]))
  tout=np.r_[haut,g[1:],d[1:]];corde(tout,.0095,'clair',3);n=lambda k:np.c_[cx+(tout[:,0]-cx)*k,cy-.03+(tout[:,1]-cy+.03)*k];couche(n(.90),2,.0034,.0062);corde(n(.80),.0040,'clair')
  for k in range(14):
    a=k*TAU/14+.22;l=.052;feuille(cx+.058*math.cos(a),cy+.058*math.sin(a),a,l,.0125)
  q=np.linspace(0,TAU,60);corde(np.c_[cx+.050*np.cos(q),cy+.050*np.sin(q)],.0055,'clair',3);bouton(cx,cy,.036,.012)
  feuille(cx,cy-.150,-math.pi/2,.105,.022)
  # points avant : un point dessus, un point dessous
  ch=np.r_[bez((0,1.150),(.02,1.06),(.16,1.075),(.27,1.10)),bez((.27,1.10),(.47,1.145),(.50,.985),(.30,.955))[1:],bez((.30,.955),(.05,.925),(-.18,1.05),(-.33,.965))[1:],bez((-.33,.965),(-.47,.885),(-.38,.765),(-.20,.775))[1:]]
  p,L=ech(ch,.002);pas=20;i=0
  while i+pas<len(p):corde(p[i:i+int(pas*.68)],.0062,'clair',3,.001);i+=pas
  perle(0,1.176,.011)
  # l'aiguille et son fil
  a0=np.array((-.20,.775));u=np.array((.985,.17));u/=np.hypot(*u);k=np.linspace(0,1,40);ac=orr('acier',(.80,.82,.86),.16);globals().__setitem__('ACIER',ac)
  A=a0+[.055,.0];o=tour([(.0002,0),(.0042,.05),(.0058,.16),(.0060,.235),(.0045,.262),(.0002,.268)],ac,'aiguille',40);o.location=(A[0]+.268*u[0],A[1]+.268*u[1],.052);o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector((-u[0],-u[1],-.05)).to_track_quat('Z','Y')
  corde(bez((A[0]+.012,A[1]+.004),(A[0]-.03,A[1]+.03),(a0[0]+.02,a0[1]+.012),tuple(a0),n=30),.0040,'clair',2,.022)
  for x,y,r in((-.40,1.62,.008),(.40,1.62,.008),(-.30,1.78,.006),(.30,1.78,.006),(-.44,1.36,.006),(.44,1.36,.006),(-.25,1.30,.007),(.25,1.30,.007),(0,1.80,.009),(-.46,1.80,.005),(.46,1.80,.005),(-.10,1.86,.005),(.10,1.86,.005)):perle(x,y,r)
CX,CY,CW,CH=0,H/2,W,H
if QUOI=='gauche':demi(-1);CX,CW=-.5*(W/2)+.035,W/2+.07
elif QUOI=='droite':demi(1);CX,CW=.5*(W/2)-.035,W/2+.07
elif QUOI=='chemise':chemise()
elif QUOI=='etiquette':etiquette();CX,CY,CW,CH=0,.80,.76,.76
elif QUOI=='carton':carton();CX,CY,CW,CH=0,0,1.0,1.86
elif QUOI in('panneau','arche'):CY,CH=.95,1.9;panneau() if QUOI=='panneau' else arche()
elif QUOI in('musiciens','brandebourgs','chemin','coton_plis'):CY,CH=.95,1.9;globals()[QUOI]()
elif QUOI=='coins':coins();CX,CY,CW,CH=0,.18,1.08,.36
elif QUOI=='bouton':
  relief=lambda x,y:0;bouton(0,0,.03,.03);CX=CY=0;CW=CH=.09
# ---------- maillages
def finir():
  M={'or':OR,'clair':OR2,'coton':COT,'henne':bpy.data.materials.get('henne')}
  for (m,r),L in TUBES.items():
    c=bpy.data.curves.new('fil','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=1;c.resolution_u=1
    for p in L:
      sp=c.splines.new('POLY');sp.points.add(len(p)-1);sp.points.foreach_set('co',np.c_[p,np.ones(len(p))].astype('f4').ravel())
      sp.use_smooth=True
    o=bpy.data.objects.new('fil',c);S.collection.objects.link(o);c.materials.append(M[m])
  bs={}
  for x,y,z,r,m in CIBLE.get('perles',[]):
    if m not in bs:
      bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=14,radius=1,location=(0,0,-9));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(M[m]);bs[m]=o.data;bpy.data.objects.remove(o)
    o=bpy.data.objects.new('perle',bs[m]);o.location=(x,y,z);o.scale=(r,r,r*.85);S.collection.objects.link(o)
finir()
# ---------- lumière : une grande fenêtre en haut à gauche, un débouchage doux
def aire(loc,taille,e,c,cible=(0,1.2,0)):
  l=bpy.data.lights.new('l','AREA');l.size=taille;l.energy=e;l.color=c;o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=(Vector(cible)-Vector(loc)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o)
dx=CX if QUOI=='bouton' else 0;c0=(0,CY,0) if QUOI in('bouton','carton','panneau','arche','etiquette','musiciens','brandebourgs','coins','chemin','coton_plis') else (0,1.2,0)
aire((-1.9,c0[1]+1.9,1.9),1.1,62,(1,.90,.76),c0);aire((2.4,c0[1]-.6,2.6),2.6,20,(.72,.82,1),c0)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.80,1);w.node_tree.nodes['Background'].inputs[1].default_value=.16
ca=bpy.data.cameras.new('c');ca.type='ORTHO';ca.ortho_scale=max(CW,CH);o=bpy.data.objects.new('c',ca);o.location=(CX,CY,4);S.collection.objects.link(o);S.camera=o
S.render.engine='CYCLES';S.cycles.samples=SPP;S.cycles.use_denoising=True;S.cycles.device='CPU';S.cycles.max_bounces=5;S.render.film_transparent=True;S.render.threads_mode='FIXED';S.render.threads=4
S.render.resolution_x=round(CW*1000);S.render.resolution_y=round(CH*1000)
if QUOI=='bouton':S.render.resolution_x=S.render.resolution_y=200
S.render.resolution_percentage=ECH;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.55
S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.filepath=OUT
print('fils',sum(len(p) for L in TUBES.values() for p in L));bpy.ops.render.render(write_still=True)
