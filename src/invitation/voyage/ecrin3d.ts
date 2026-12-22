import * as THREE from "three";
import { construireBoite } from "./ecrin3d-boite";
import { construireDecor } from "./ecrin3d-decor";
import { construireDetails } from "./ecrin3d-details";
import { construireMagie } from "./ecrin3d-magie";
import { pause, rad, textureBruit, type Commun } from "./ecrin3d-outils";

/**
 * L'écrin en 3D en direct, entièrement fabriqué par le code (aucune photo, aucun fichier 3D).
 * Même modèle que scripts/ecrin_blender.py : 1 unité = 10 cm, Z vers le haut dans `racine`.
 * Le fond (table, bougies, roses) est dessiné en petit puis flouté : profondeur de champ à bas coût.
 */
/** ouverture 0 → 1, angle de vue en radians, hauteur de vue, temps en s, arrivée à l'écran 0 → 1. */
export type Vue = [ouverture: number, tour: number, haut: number, temps: number, arrivee: number];

export type Ecrin = {
  draw(...vue: Vue): void;
  size(w: number, h: number, dpr: number): void;
  dispose(): void;
};

/** Lumière calculée par Blender (scripts/ecrin_lumiere.py) ; blanc uni si l'image ne se charge pas. */
async function chargerLumiere(url: string) {
  let t: THREE.Texture;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: "flipY" }));
    t.flipY = false;
  } catch {
    t = new THREE.DataTexture(new Uint8Array([176, 176, 176, 255]), 1, 1);
  }
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export async function creerEcrin(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  lumiere = "/voyage/ecrin-lumiere.webp",
): Promise<Ecrin> {
  const rd = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  rd.toneMapping = THREE.ACESFilmicToneMapping;
  rd.toneMappingExposure = 0.72;
  rd.shadowMap.enabled = true;
  rd.shadowMap.type = THREE.PCFShadowMap;
  rd.autoClear = false;
  const jetables: { dispose(): void }[] = [];
  const garde = <T extends { dispose(): void }>(x: T) => (jetables.push(x), x);

  // ---------- studio : panneaux lumineux chauds pour les reflets ----------
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0.05, 0.035, 0.028);
  const panneau = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c: number[],
    f: number,
  ) => {
    const m = new THREE.Mesh(
      garde(new THREE.PlaneGeometry(w, h)),
      garde(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(c[0] * f, c[1] * f, c[2] * f),
          side: THREE.DoubleSide,
        }),
      ),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  panneau(-4, 3.2, 0.5, 2.4, 3.2, [1, 0.86, 0.7], 11);
  panneau(3, 3.4, -4, 2.2, 1.6, [1, 0.72, 0.45], 12);
  panneau(3.4, 2.4, 4, 3.4, 2.2, [1, 0.93, 0.86], 2.6);
  panneau(0.3, 5, 1.2, 1.2, 0.5, [1, 0.96, 0.9], 16);
  panneau(-1.5, 1.2, 5, 0.35, 2.4, [1, 0.95, 0.88], 5);
  panneau(0, -3, 0, 8, 8, [0.5, 0.3, 0.14], 0.35);
  for (let k = 0; k < 5; k++)
    panneau(-3 + k * 1.3, 0.5 + (k % 2) * 0.5, -4.5, 0.22, 0.22, [1, 0.6, 0.25], 40);
  const pm = garde(new THREE.PMREMGenerator(rd));
  const env = garde(pm.fromScene(studio, 0.015));
  const cube = garde(
    new THREE.WebGLCubeRenderTarget(128, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    }),
  );
  new THREE.CubeCamera(0.1, 20, cube).update(rd, studio);

  const scene = new THREE.Scene(),
    fond = new THREE.Scene();
  scene.environment = fond.environment = env.texture;
  scene.environmentIntensity = 0.85;
  fond.environmentIntensity = 0.8;
  fond.background = new THREE.Color(0x24150c);
  fond.fog = new THREE.Fog(0x24150c, 4.6, 9);
  const racine = new THREE.Group(),
    arriere = new THREE.Group();
  racine.rotation.x = arriere.rotation.x = -Math.PI / 2;
  scene.add(racine);
  fond.add(arriere);

  await pause();
  const pose = (
    parent: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material,
    p = [0, 0, 0],
    r = [0, 0, 0],
    ombre = true,
  ) => {
    const o = new THREE.Mesh(garde(g), m);
    o.position.set(p[0], p[1], p[2]);
    o.rotation.set(r[0], r[1], r[2]);
    o.castShadow = o.receiveShadow = ombre;
    parent.add(o);
    return o;
  };
  const commun: Commun = {
    bruit: { value: garde(textureBruit()) },
    cuisson: { value: garde(await chargerLumiere(lumiere)) },
    ouvert: { value: 0 },
  };
  const atelier = { garde, pose, racine, arriere, ciel: cube.texture, commun };
  const piece = await construireBoite(atelier);
  const { pivot, bague } = piece;
  const { languette } = construireDetails(atelier, piece);
  const magie = construireMagie(atelier, piece.boite, piece.eclat);
  await pause();
  const { flammes, lueurs, tomber } = await construireDecor(atelier);
  await pause();
  // ---------- lumières ----------
  const cles: THREE.SpotLight[] = [];
  for (const s of [scene, fond]) {
    const k = new THREE.SpotLight(0xffdcb0, 34, 9, rad(24), 0.8, 2);
    k.position.set(-2.3, 2.7, 0.5);
    k.target.position.set(0.05, 0.1, 0);
    k.castShadow = true;
    k.shadow.mapSize.set(1536, 1536);
    k.shadow.camera.near = 1.5;
    k.shadow.camera.far = 6;
    k.shadow.bias = -0.0006;
    k.shadow.normalBias = 0.012;
    k.shadow.radius = 5;
    const c = new THREE.DirectionalLight(0xffb878, 1.1);
    c.position.set(1.4, 2.2, -2.6);
    // appoint doux de face : la boîte ne tombe plus dans le noir
    const f = new THREE.DirectionalLight(0xffe2d0, 1.5);
    f.position.set(0.5, 1, 3);
    s.add(k, k.target, c, f);
    // ombres recalculées seulement quand le couvercle bouge
    k.shadow.autoUpdate = false;
    k.shadow.needsUpdate = true;
    cles.push(k);
    garde(k);
  }

  // ---------- flou du fond ----------
  const rtOpt = { type: THREE.HalfFloatType, samples: 0 };
  const rtA = garde(new THREE.WebGLRenderTarget(2, 2, rtOpt)),
    rtB = garde(new THREE.WebGLRenderTarget(2, 2, { ...rtOpt, depthBuffer: false }));
  const flou = garde(
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { im: { value: null }, ech: { value: 1 }, ratio: { value: 1 }, fin: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform sampler2D im;uniform float ech,ratio,fin;varying vec2 v;
        void main(){float r=ech*mix(.002,.0078,smoothstep(.42,.72,v.y));vec3 s=vec3(0.);float n=0.;
          for(int i=0;i<22;i++){float k=float(i)+.5,a=k*2.39996;vec2 o=vec2(cos(a),sin(a)*ratio)*sqrt(k/22.)*r;
            vec3 c=min(texture2D(im,v+o).rgb,vec3(9.));float w=1.+dot(c,vec3(.25));s+=c*w;n+=w;}
          gl_FragColor=vec4(s/n,1.);
          if(fin>.5){
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }
        }`,
    }),
  );
  const ecran = new THREE.Scene();
  ecran.add(new THREE.Mesh(garde(new THREE.PlaneGeometry(2, 2)), flou));
  const plat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const cam = new THREE.PerspectiveCamera(36, 0.75, 0.3, 14);
  const vise = new THREE.Vector3();
  const mel = THREE.MathUtils.lerp;
  cam.position.set(0, 2, 3);
  cam.lookAt(vise);
  // Prépare les matières sans bloquer l'écran, chacune pour la surface où elle sera dessinée :
  // three fabrique un programme différent pour une image intermédiaire et pour l'écran.
  rd.setRenderTarget(rtA);
  await rd.compileAsync(fond, cam);
  await rd.compileAsync(ecran, plat);
  rd.setRenderTarget(null);
  await rd.compileAsync(scene, cam);
  await rd.compileAsync(ecran, plat);
  const doux = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);
  let ombre = -1;
  const ecrin: Ecrin = {
    size(w, h, dpr) {
      rd.setPixelRatio(dpr);
      rd.setSize(w, h, false);
      cam.aspect = w / h;
      // même cadre que le rendu 3:4 : on garde la largeur utile de l'écrin sur les écrans hauts
      cam.fov = w / h < 0.62 ? 40 : 36;
      cam.updateProjectionMatrix();
      const bh = Math.min(h, 720),
        bw = Math.round(bh * Math.min(1.8, w / h));
      rtA.setSize(bw, bh);
      rtB.setSize(bw, bh);
      flou.uniforms.ratio.value = w / h;
    },
    draw(o, tourne, haut, t, arrivee) {
      // la languette du fermoir se soulève d'abord, puis le couvercle s'ouvre, dépasse un peu et se pose
      languette.rotation.x = -3.05 * doux(o / 0.2);
      const c = doux((o - 0.08) / 0.92);
      pivot.rotation.x = -rad(106 * c + 5 * Math.sin(Math.PI * Math.max(0, (o - 0.6) / 0.4)));
      commun.ouvert.value = c;
      // la bague se présente : elle monte et tourne vers le visiteur
      const p = doux((o - 0.55) / 0.45);
      bague.position.z = 0.246 + 0.034 * p;
      bague.rotation.z = rad(-5 + 16 * p);
      piece.passe.value = Math.max(0, (o - 0.5) / 0.5);
      if (Math.abs(o - ombre) > 0.0008) {
        ombre = o;
        cles[0].shadow.needsUpdate = true;
      }
      tomber(t);
      // les reflets glissent sur l'or pendant que la boîte s'ouvre
      scene.environmentRotation.y = 0.3 - 0.55 * o + tourne * 0.6;
      const recul = 1 + 0.22 * (1 - arrivee) ** 2;
      magie.animer(o, t, cam);
      const px = mel(-0.42, -0.3, o),
        py = mel(-3, -2.72, o),
        pz = mel(2, 1.72, o) + haut;
      const a = Math.atan2(py, px) + tourne,
        r = Math.hypot(px, py);
      vise.set(0.02 * o, mel(0.24, 0.3, o), -0.1);
      cam.position.set(r * Math.cos(a), pz, -r * Math.sin(a)).multiplyScalar(recul);
      cam.lookAt(vise);
      flammes.forEach((f, i) =>
        f.scale.set(1, 1, 1 + 0.12 * Math.sin(t * 9 + i * 2) + 0.06 * Math.sin(t * 23 + i)),
      );
      lueurs.forEach(
        (l, i) =>
          (l.intensity =
            0.55 * (1 + 0.1 * Math.sin(t * 9 + (i >> 1) * 2) + 0.05 * Math.sin(t * 17))),
      );
      rd.setRenderTarget(rtA);
      rd.clear();
      rd.render(fond, cam);
      flou.uniforms.im.value = rtA.texture;
      flou.uniforms.ech.value = 1;
      flou.uniforms.fin.value = 0;
      rd.setRenderTarget(rtB);
      rd.render(ecran, plat);
      flou.uniforms.im.value = rtB.texture;
      flou.uniforms.ech.value = 0.45;
      flou.uniforms.fin.value = 1;
      rd.setRenderTarget(null);
      rd.clear();
      rd.render(ecran, plat);
      rd.render(scene, cam);
    },
    dispose() {
      jetables.forEach((j) => j.dispose());
      rd.dispose();
    },
  };
  // Premier dessin invisible, objet par objet : ombres, formes et textures arrivent en petites étapes.
  const objets: THREE.Object3D[] = [];
  for (const s of [fond, scene])
    s.traverse((o) => (o instanceof THREE.Mesh || o instanceof THREE.Points) && objets.push(o));
  objets.forEach((o) => (o.visible = false));
  ecrin.size(64, 128, 1);
  for (const o of objets) {
    o.visible = true;
    cles.forEach((k) => (k.shadow.needsUpdate = true));
    ecrin.draw(0.5, 0, 0, 0, 1);
    await pause();
  }
  return ecrin;
}
