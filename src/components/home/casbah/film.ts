// Rendu « film », sur l'image à l'arrêt : flou d'arrière-plan, halo des lumières, couleur, grain. En mouvement, rien n'est ajouté.
import * as THREE from "three";

export function film(r: THREE.WebGLRenderer) {
  let cible: THREE.WebGLRenderTarget | null = null;
  const u = {
    image: { value: null as THREE.Texture | null },
    prof: { value: null as THREE.Texture | null },
    pas: { value: new THREE.Vector2() },
    force: { value: 0 },
    net: { value: 10 },
    flou: { value: 1 },
    uT: { value: 0 },
    pl: { value: new THREE.Vector2(0.1, 400) },
  };
  const sc = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  sc.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: u,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `varying vec2 v;uniform sampler2D image;uniform highp sampler2D prof;uniform vec2 pas,pl;uniform float force,net,flou,uT;
float loin(vec2 p){float z=textureLod(prof,p,0.).r*2.-1.;return 2.*pl.x*pl.y/(pl.y+pl.x-z*(pl.y-pl.x));}
float coc(float d){return clamp(((d-net)/d-.14)*flou,0.,1.);}
vec3 clair(vec3 c){return c*smoothstep(.55,.95,c.r)*smoothstep(.16,.45,c.r-c.b);}
void main(){
  vec3 c=textureLod(image,v,0.).rgb;float d=loin(v),k=coc(d)*force;
  if(k>.02){
    vec3 s=c;float n=1.;
    for(int i=0;i<14;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/14.)*k*9.;vec2 p=v+vec2(cos(a),sin(a))*q*pas;
      float e=loin(p),w=e<d-d*.06?coc(e):1.;s+=textureLod(image,p,k*1.6).rgb*w;n+=w;}
    c=s/n;
  }
  // halo : seules les lumières chaudes débordent (le papier et les murs blancs restent nets), un peu plus loin et plus rouge, comme sur la pellicule
  vec3 h=clair(textureLod(image,v,3.).rgb)*.30+clair(textureLod(image,v,4.5).rgb)*.30,r2=clair(textureLod(image,v,6.).rgb);
  vec3 f=1.-(1.-c)*(1.-min(vec3(.9),h+r2*vec3(.55,.20,.10)));
  float l=dot(f,vec3(.3,.59,.11));f=mix(f,f*mix(vec3(.93,.98,1.09),vec3(1.06,1.005,.92),smoothstep(.1,.75,l)),.8);
  f+=(fract(sin(dot(gl_FragCoord.xy+floor(uT*12.)*17.,vec2(12.9898,78.233)))*43758.5453)-.5)*.035;
  vec2 b=v-.5;f*=1.-dot(b,b)*.42;
  gl_FragColor=vec4(mix(c,f,force),1.);
}`,
      }),
    ),
  );
  return {
    scene: sc,
    /** Dessine la scène à travers le film. net : distance de ce qui reste net. */
    rend(
      s: THREE.Scene,
      c: THREE.PerspectiveCamera,
      force: number,
      net: number,
      flou: number,
      T: number,
    ) {
      const t = r.getDrawingBufferSize(new THREE.Vector2());
      if (!cible || cible.width !== t.x || cible.height !== t.y) {
        cible?.dispose();
        cible = new THREE.WebGLRenderTarget(t.x, t.y, {
          samples: 4,
          generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter,
          depthTexture: new THREE.DepthTexture(t.x, t.y),
        });
        // mêmes réglages de sortie que l'écran : les programmes graphiques de la ville sont partagés
        Object.assign(cible, { isXRRenderTarget: true });
        cible.texture.colorSpace = r.outputColorSpace;
        // même format que le tampon lissé, sinon la copie est refusée et l'image reste noire
        cible.texture.internalFormat = "RGBA8";
      }
      r.setRenderTarget(cible);
      r.render(s, c);
      r.setRenderTarget(null);
      u.image.value = cible.texture;
      u.prof.value = cible.depthTexture;
      u.pas.value.set(1 / t.x, 1 / t.y).multiplyScalar(Math.max(1, t.y / 900));
      u.pl.value.set(c.near, c.far);
      u.force.value = force;
      u.net.value = net;
      u.flou.value = flou;
      u.uT.value = T;
      r.render(sc, cam);
    },
    libere() {
      cible?.dispose();
      cible = null;
    },
  };
}
