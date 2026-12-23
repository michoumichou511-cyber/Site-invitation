/** Façade détaillée : enduit, briques, fenêtres en profondeur, volets, balcons, portes, faïence, lumière précalculée. */
export const FACADE = `
float zg=floor(vU.z+.5),g=mod(zg,16.),ht=floor(zg/16.),r=vU.w,k=vI.w,pierre=step(1.1,k)*step(k,1.3),imm=step(.25,k)*step(k,.75);
vec2 uv=vU.xy;vec3 lit=vec3(0.),nW=normalize(vN);bh=0.;brillant=0.;
float on=smoothstep(vI.z,vI.z+.035,uLum)*step(.1,fract(r*17.3)),d=length(vViewPosition),nue=(step(.03,k)*step(k,.07)+step(.53,k)*step(k,.57))*step(d,8.8),pres=1.-smoothstep(14.,34.,d);
vec3 teinte=mix(vec3(.80,.775,.72),vec3(.74,.75,.75),step(.66,fract(r*3.7)));teinte=mix(teinte,vec3(.77,.66,.50),step(.86,fract(r*5.3))*(1.-step(.9,k)));teinte=mix(teinte,vec3(.70,.51,.31),pierre);
vec3 ph=T(0.,uv+r*7.,3.4)*.5+T(0.,uv.yx*.93+r*3.,8.7)*.5;float lp=dot(ph,LU)/.155;
float gros=nn(uv*.21+r*40.)*.6+nn(uv*.9+r*9.)*.4;
vec3 mur=teinte*mix(1.,lp,.30)*(.80+.30*gros);bh=lp*.0008;
float vieux=(1.-imm*.75)*(1.-step(.9,k));
if(g<.5||g>7.5&&g<8.5){
  float hs=max(0.,uv.y-1.);
  if(pierre>.5&&nW.y<.02&&uv.y<ht+30.){vec2 b=vec2(uv.x/.95+.5*floor(uv.y/.42),uv.y/.42),f=abs(fract(b)-.5);float j=smoothstep(.44,.49,max(f.x*1.04,f.y));mur*=(.86+.26*hh(floor(b)))*(1.-j*.35);bh-=j*.0012;}
  // enduit tombé : on voit la brique et la pierre
  float ec=nn(uv*.33+r*31.)*.62+nn(uv*1.5+r*5.)*.38+.16*(1.-smoothstep(0.,4.5,hs))+.05*step(.5,fract(r*9.1));float me=smoothstep(.70,.725,ec)*vieux;
  vec3 br=T(1.,uv+r*3.,2.6);mur=mix(mur,br*1.25,me);bh+=mix(0.,(dot(br,LU)-.3)*.004-.0018,me);mur*=1.-.35*smoothstep(.685,.70,ec)*(1.-me)*vieux;
  // coulures d'eau et pied de mur sali
  float cou=smoothstep(.52,.86,nn(vec2(uv.x*1.6,uv.y*.13)+r*7.))*smoothstep(0.,6.,uv.y);mur*=1.-cou*.34*(1.-pierre*.4);
  mur=mix(mur,T(2.,uv,3.)*.75,.55*exp(-hs*1.1)*(.4+.6*gros));
}
diffuseColor.rgb=mur;
if(g<.5){
  vec3 D=vec3(nW.z,0.,-nW.x),Vd=normalize(vW-cameraPosition);vec2 of=vec2(dot(Vd,D),Vd.y)/max(.12,-dot(Vd,nW));
  vec2 cel=mix(vec2(2.9,3.3),vec2(2.7,3.4),imm);float y0=mix(1.3,4.7,imm);vec2 c=vec2(uv.x,uv.y-y0)/cel,id=floor(c),f=(fract(c)-.5)*cel;float al=hh(id+floor(r*997.)*.37),a2=hh(id*1.7+floor(r*431.)*.21);
  vec2 t=mix(mix(vec2(.24,.32),vec2(.40,.58),step(.62,al)),vec2(.50,.98),imm);if(pierre>.5)t=vec2(.32,1.);float arc=max(step(.62,al)*(1.-imm)*step(k,.1),pierre);
  float ok=step(0.,id.y)*max(step(.44,al),imm)*step(y0+(id.y+.5)*cel.y+t.y+.55,ht)*(1.-nue);if(k>.9&&k<1.1)ok*=step(id.y,.5)*step(.35,a2);
  float aa=fwidth(uv.x)*.6+.002;
  #define SD(p) max(abs(p.x)-t.x,mix(abs(p.y)-t.y,max(-p.y-t.y,length(vec2(p.x,max(0.,p.y-t.y+t.x)))-t.x),arc))
  float a=SD(f);
  if(ok>.5){
    float enc=(1.-smoothstep(.10,.10+aa,a))*step(0.,a);diffuseColor.rgb=mix(diffuseColor.rgb,teinte*mix(.98,1.12,imm)*(.85+.2*lp),enc);
    float ombre=exp(-max(0.,a)*5.)*.22;diffuseColor.rgb*=1.-ombre;
    diffuseColor.rgb*=1.-.45*smoothstep(.09,.0,abs(f.y+t.y+.13))*step(abs(f.x),t.x+.16); // ombre sous l'appui
    vec3 cv=al<.4?vec3(.075,.20,.34):al<.62?vec3(.10,.24,.20):vec3(.20,.105,.055);cv=mix(cv,vec3(.07,.21,.36),step(.6,fract(r*13.)));
    float ferme=imm*step(.70,a2);
    if(a<aa){
      vec2 fi=f+of*.26;float b=SD(fi);vec3 int0;float vis=0.;
      if(b>0.){int0=teinte*(.42+.2*step(0.,fi.y));lit+=vec3(1.,.55,.22)*on*step(.45,al)*(1.-ferme)*.32;}
      else{ vec2 m=min(abs(vec2(fi.x,fi.y-t.y*.28)),abs(vec2(abs(fi.x)-t.x,abs(fi.y)-t.y)));float men=1.-smoothstep(.028,.028+aa,min(m.x,m.y));
        vec2 ch=f+of*1.7;vec3 feu=mix(vec3(1.,.50,.17),vec3(1.,.74,.42),a2);float lu=.30+.9*exp(-dot(ch-vec2(a2-.5,.5),ch-vec2(a2-.5,.5))*.8);
        float rid=smoothstep(.30,.36,abs(fi.x)/t.x+.2*sin(a2*30.))*.55*(.8+.2*sin(fi.x*70.));lu*=1.-rid*.55;lu*=1.-.6*smoothstep(.0,.05,.32-length(ch-vec2(.9*a2-.4,-.75)))*step(.75,fract(al*31.)); // silhouette
        lu*=.85+.15*nn(vec2(uT*1.4+al*50.,al*9.));int0=vec3(.020,.024,.032);lit+=feu*lu*on*step(.40,al)*(1.-men)*(1.-ferme)*1.7;int0=mix(int0,cv*1.1,men);brillant=.75*(1.-men);}
      if(ferme>.5){vec2 q=f;float lat=fract(q.y/.075);int0=cv*(.55+.65*lat)*(1.-.7*smoothstep(.02,.0,abs(q.x)))*(1.-.5*step(t.x-.06,abs(q.x))*0.);bh=lat*.0012*pres;brillant=0.;}
      float gri=(1.-imm)*step(al,.62)*(1.-pierre);vec2 ba=abs(fract(f/.13)-.5);float bar=gri*(1.-smoothstep(.09,.13,min(ba.x,ba.y)))*pres;int0*=1.-bar*.9;lit*=1.-bar;
      diffuseColor.rgb=mix(diffuseColor.rgb,int0,1.-smoothstep(-aa,aa,a));
    } else if(imm>.5&&ferme<.5){ float sx=abs(f.x)-t.x-.05;if(sx>0.&&sx<.50&&abs(f.y)<t.y){float lat=fract(f.y/.075),cad=max(step(sx,.05),max(step(.45,sx),max(step(t.y-.06,abs(f.y)),step(abs(f.y),.04))));diffuseColor.rgb=cv*mix(mix(.95,.5+.7*lat,pres),1.15,cad)*(.8+.4*lp*.6);bh=mix(lat*.0012*pres,.0016,cad);}else if(sx>=.5&&sx<.6&&abs(f.y+.03)<t.y)diffuseColor.rgb*=.6; }
    lit+=vec3(1.,.52,.2)*on*step(.45,al)*(1.-ferme)*step(aa,a)*.14*exp(-max(0.,a)*2.2);
    // balcon en fer forgé
    if(imm>.5&&(id.y==0.||fract(r*23.)>.6&&id.y==1.)){ float bx=abs(f.x)-.95,by=f.y+t.y;if(bx<0.&&by>-.12&&by<.95){float bar=by<0.?1.:max(1.-smoothstep(.10,.16,abs(fract(f.x/.11)-.5)),max(step(.9,by),step(by,.05)));float vol=(1.-smoothstep(.16,.22,abs(length(vec2(fract(f.x/.44)-.5,(by-.45)/.44))-.32)))*step(0.,by);bar=max(bar,vol*.8);bar*=mix(.55,1.,pres);diffuseColor.rgb=mix(diffuseColor.rgb,by<0.?teinte*.7:vec3(.022,.024,.028),bar);lit*=1.-bar*.85;} }
  }
  if(nue>.5){}else if(imm>.5){ float n=mod(uv.y-4.55,3.4);if(uv.y>4.2&&uv.y<ht-1.2){float b=step(n,.20);diffuseColor.rgb=mix(diffuseColor.rgb,teinte*1.08,b);diffuseColor.rgb*=1.-.38*step(3.24,n);}
    if(uv.y<4.3&&uv.y>.9){ float x=mod(uv.x,3.9)-1.95,y=uv.y-1.;float s=max(abs(x)-1.25,max(-y,length(vec2(x,max(0.,y-1.55)))-1.25));vec3 pi=teinte*.85*(.9+.2*lp);pi*=1.-.3*step(.92,fract(uv.y/.5));diffuseColor.rgb=mix(diffuseColor.rgb,pi,.8);
      if(s<0.){vec2 e=vec2(x,y)+of*1.2;float bt=hh(vec2(floor(uv.x/3.9),floor(r*77.)));diffuseColor.rgb=vec3(.05,.04,.035);if(bt<.35){diffuseColor.rgb=mix(vec3(.10,.16,.20),vec3(.17,.14,.11),step(.18,bt))*(.6+.6*fract(y/.11));}else lit+=vec3(1.,.62,.28)*on*(.35+.9*exp(-length(e-vec2(0.,2.1))*1.1))*(.6+.6*hh(floor(e*vec2(3.,2.2))+r*50.));}
      else diffuseColor.rgb*=1.-.3*exp(-s*9.); } }
  else if(k<.3){ // porte de bois cloutée dans son encadrement de pierre
    float x=(fract(uv.x/8.1+r)-.5)*8.1,y=uv.y-1.;float s=max(abs(x)-.62,max(-y-2.,length(vec2(x,max(0.,y-1.75)))-.62));if(y<3.2){ if(s<0.){vec3 bo=T(5.,vec2(x,y),1.5);diffuseColor.rgb=bo*mix(vec3(.42,.22,.12),vec3(.16,.30,.34),step(.72,fract(r*41.)))*(1.-.6*smoothstep(.03,.0,abs(x)));bh=dot(bo,LU)*.004;vec2 cl=abs(fract(vec2(x,y)/.21)-.5);float c0=1.-smoothstep(.10,.16,length(cl));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.22,.10),c0*pres);}
      else if(s<.2){diffuseColor.rgb=vec3(.60,.56,.49)*(.8+.3*lp);bh+=.002;diffuseColor.rgb*=1.-.4*smoothstep(.17,.2,s);} lit+=vec3(1.,.52,.2)*on*exp(-max(0.,length(vec2(x,y-2.8))-.1)*1.5)*.5; } }
}else if(g<1.5||g>5.5&&g<6.5){ // terrasses : terre cuite, chaux ou chape
  float c=fract(r*7.7);vec3 tc=T(3.,uv,2.6),ch=teinte*(.62+.5*T(2.,uv+r*5.,4.).g*1.3),gx=T(2.,uv+r*9.,3.4)*.78;
  vec3 s=(c<.26||k>2.5||imm>.5&&c<.45)?mix(tc,vec3(dot(tc,LU)),.32)*(.72+.5*hh(floor(uv/.26)))*1.6:c<.80?ch:gx;if(k>1.9&&k<2.1)s=ch;if(k>.8&&k<1.4)s=mix(ch,teinte,.6);
  float sale=nn(uv*.45+r*20.)*.5+nn(uv*1.9+r*4.)*.3+nn(uv*6.)*.2;s*=1.12-sale*.55;if(g>5.5)s=teinte*(.66+.34*lp);diffuseColor.rgb=s;bh=dot(tc,LU)*.006;
}else if(g<2.5){vec3 bo=T(5.,uv.yx*vec2(1.,1.),1.8);diffuseColor.rgb=bo*vec3(.60,.33,.18);bh=dot(bo,LU)*.003;if(k>1.5){vec2 q=abs(fract(vec2(uv.x,uv.y)/.16)-.5);float tr=step(.33,max(q.x,q.y));diffuseColor.rgb*=mix(.25,1.,tr);lit+=diffuseColor.rgb*vec3(1.,.56,.26)*on*1.3;}}
else if(g<3.5){float o=fract(uv.y/.34),v=sin(uv.x*6.2832/.26);diffuseColor.rgb=mix(vec3(.46,.17,.085),vec3(.30,.10,.05),hh(floor(vec2(uv.x/.26,uv.y/.34))))*(.55+.45*o)*(.8+.25*v);bh=(v*.5+o)*.003*pres;}
else if(g<4.5){diffuseColor.rgb=vec3(.80,.55,.20);brillant=.8;}
else if(g<5.5){ // mur de cour, soubassement de faïence
  float hs=uv.y,z=smoothstep(.0,.02,1.45-mod(hs-1.2,5.2));if(k>1.5){vec2 q=fract(uv/.42)-.5;float a=atan(q.y,q.x),l=length(q);vec3 fa=mix(vec3(.80,.76,.66),mix(vec3(.05,.20,.17),vec3(.06,.10,.26),step(0.,sin(a*2.))),step(.2,abs(sin(a*4.)))*step(l,.47));diffuseColor.rgb=mix(diffuseColor.rgb,fa,z*step(1.2,hs));brillant=.5*z;}
  if(k<1.5){float x=mod(uv.x,2.7)-1.35,y=mod(uv.y-1.2,3.5);vec3 D=vec3(nW.z,0.,-nW.x),Vd=normalize(vW-cameraPosition);vec2 of=vec2(dot(Vd,D),Vd.y)/max(.15,-dot(Vd,nW));float s=max(abs(x)-.92,length(vec2(x,max(0.,y-1.7)))-.92),aa=fwidth(uv.x)*.6+.002;
    if(uv.y<ht-1.6){vec2 e=vec2(x,y)+of*1.1;vec3 fd=mur*vec3(1.,.55,.22)*on*(.25+1.5*exp(-length(e-vec2(0.,2.))*1.0));float po=step(abs(e.x),.45)*step(e.y,2.);fd*=1.-.75*po;float bal=step(1.,uv.y-4.)*step(y,.95)*max(step(.88,y),step(fract(x/.13),.42));fd*=1.-bal*.8;float in_=1.-smoothstep(-aa,aa,s);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*exp(-max(s,0.)*8.)),vec3(.03,.024,.02),in_);lit+=fd*in_*1.15;}}
  lit+=diffuseColor.rgb*vec3(1.,.52,.20)*on*(.20+1.3*exp(-abs(mod(hs-1.2,5.2)-3.)*.55))*(k>1.5?1.5:.42);}
else if(g<7.5){vec2 q=abs(fract(uv/.9)-.5);diffuseColor.rgb=(k>1.5?vec3(.68,.66,.62):T(3.,uv,2.)*1.1)*(1.-.4*smoothstep(.47,.5,max(q.x,q.y)));brillant=.35;lit+=diffuseColor.rgb*vec3(1.,.55,.23)*on*(k>1.5?.45:.30);}
else if(g<8.5){if(k>1.5)lit+=mur*vec3(1.,.58,.27)*on*.34;}
else if(g<9.5){vec2 q=fract(uv/.36)-.5,w=abs(q);float l=length(q),a=atan(q.y,q.x);vec3 fa=mix(vec3(.78,.74,.63),vec3(.55,.32,.09),step(l,.42)*step(.0,sin(a*8.)));fa=mix(fa,vec3(.05,.11,.27),step(l,.17)+step(.40,min(w.x,w.y)));fa=mix(fa,vec3(.76,.70,.56),step(l,.07));diffuseColor.rgb=mix(vec3(.36,.30,.25),fa,pres)*(.8+.3*gros);brillant=.6;if(k>1.5)lit+=diffuseColor.rgb*vec3(1.,.6,.3)*on*.55;}
else if(g<10.5){float v=sin(uv.x*6.2832/.24);diffuseColor.rgb=vec3(.045,.17,.11)*(.7+.4*v);bh=v*.003*pres;brillant=.6;}
else if(g<11.5){diffuseColor.rgb=vec3(.66,.60,.52)*(.8+.3*nn(uv*3.+r*50.));if(k<1.5&&k>1.1)diffuseColor.rgb*=nW.y>.5?1.:.42;bh=sin((uv.x*2.+uv.y*3.)*6.)*.0012*pres;brillant=.3;if(k>1.5)lit+=diffuseColor.rgb*vec3(1.,.55,.24)*on*.6;}
else{ // horloge du minaret
  vec2 q=vec2(mod(uv.x,5.9)-2.95,uv.y-ht);q.y=mod(uv.y,1000.);float yb=uv.y-(floor(uv.y));vec2 c=vec2(uv.x-2.95,uv.y-20.3);float l=length(c),aa=.02;vec3 fa=T(1.,uv,3.)*vec3(.5,.36,.26);fa=mix(fa,vec3(.80,.77,.70),step(max(abs(c.x),abs(c.y)),1.75));fa=mix(fa,vec3(.86,.84,.78),step(l,1.45));float an=atan(c.x,c.y);fa*=1.-.9*step(1.36,l)*step(l,1.45);fa*=1.-.85*step(1.05,l)*step(l,1.3)*step(.86,cos(an*12.));fa*=1.-.95*step(abs(c.x*.5-c.y*.86),.06)*step(l,.85)*step(0.,c.x);fa*=1.-.95*step(abs(c.x),.05)*step(0.,c.y)*step(l,1.2);diffuseColor.rgb=fa;lit+=fa*vec3(1.,.75,.45)*on*step(l,1.45)*.9; }
// lumière précalculée : ciel visible et lanternes de la rue
vec2 lu=(vW.xz+nW.xz*.07)/70.+.5;vec3 l1=texture2D(tL1,lu).rgb,l2=texture2D(tL2,lu).rgb;float hs=max(0.,uv.y-1.);
if(nW.y>.5&&g!=7.||g>4.5&&g<7.5)ao=mix(.25,1.,l2.g);else ao=hs<4.?mix(l1.r,l1.g,hs/4.):hs<9.?mix(l1.g,l1.b,(hs-4.)/5.):mix(l1.b,1.,clamp((hs-9.)/5.,0.,1.));
if(g>1.5&&g<4.5||g>7.5&&uv.y>ht)ao=1.;ao=mix(.16,1.,ao);
if(nW.y<.5&&(g<.5||g>7.5&&g<9.5))lit+=diffuseColor.rgb*vec3(1.,.50,.19)*l2.r*3.4*exp(-pow((hs-2.4)/3.4,2.))*smoothstep(vI.z,vI.z+.035,uLum);
if(pierre>.5)lit+=diffuseColor.rgb*vec3(1.,.60,.28)*smoothstep(vI.z,vI.z+.05,uLum)*.50*(1.-.5*smoothstep(0.,26.,hs))*(1.-.86*smoothstep(.5,.9,nW.y)); // illumination du monument
if(k>.9&&k<1.1)lit+=diffuseColor.rgb*vec3(1.,.72,.45)*smoothstep(vI.z,vI.z+.05,uLum)*.20;
if(k>2.5)lit*=1.+uPalais*.8;`;
