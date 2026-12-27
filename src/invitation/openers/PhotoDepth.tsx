"use client";

import { useEffect, useRef } from "react";

/**
 * Relief des photos : par-dessus la photo (public/themes/<slug>/scene.webp) on dessine la même
 * image avec sa carte de profondeur (depth.webp, 270×360, ~2 Ko, calculée avec Depth Anything V2).
 * Chaque point se décale un peu selon sa distance quand le doigt ou la souris bouge, et très
 * doucement tout seul : l'objet proche bouge plus que le fond. Les prénoms (HTML) restent posés
 * sur la carte, dont la profondeur est la plus proche de la valeur « fixe ».
 *
 * Sans WebGL, avec « moins de mouvement », ou si une image ne charge pas : la photo reste telle quelle.
 * Le dessin s'arrête hors écran, onglet masqué ou perte du contexte.
 */
const VERT = `attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision mediump float;varying vec2 uv;uniform sampler2D img,dep;uniform vec2 off;
void main(){float d=texture2D(dep,uv).r;vec2 q=(uv-.5)*.975+.5+off*(d-.5);gl_FragColor=texture2D(img,q);}`;

function load(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
}

export function PhotoDepth({ slug, ratio = 4 / 3 }: { slug: string; ratio?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) return;

    let raf = 0;
    let dead = false;
    let visible = true;
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const texture = (unit: number, im: HTMLImageElement) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    const offLoc = gl.getUniformLocation(prog, "off");

    const frame = (now: number) => {
      raf = 0;
      if (dead || !visible || document.hidden) return;
      // Le mouvement propre (respiration lente) s'ajoute à celui du doigt, avec amortissement.
      const t = now / 1000;
      const gx = target.x + Math.sin(t * 0.55) * 0.35;
      const gy = target.y + Math.cos(t * 0.41) * 0.25;
      cur.x += (gx - cur.x) * 0.06;
      cur.y += (gy - cur.y) * 0.06;
      gl.uniform2f(offLoc, cur.x * 0.03, cur.y * 0.022);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && !dead) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / innerWidth - 0.5) * 2;
      target.y = (e.clientY / innerHeight - 0.5) * 2;
    };
    const onVisibility = () => (document.hidden ? undefined : start());
    const onLost = (e: Event) => {
      e.preventDefault();
      dead = true;
      canvas.style.opacity = "0";
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    Promise.all([load(`/themes/${slug}/scene.webp`), load(`/themes/${slug}/depth.webp`)])
      .then(([photo, depth]) => {
        if (dead) return;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.min(1080, Math.round(canvas.clientWidth * dpr)) || 540;
        canvas.height = Math.round(canvas.width * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
        texture(0, photo);
        texture(1, depth);
        gl.uniform1i(gl.getUniformLocation(prog, "img"), 0);
        gl.uniform1i(gl.getUniformLocation(prog, "dep"), 1);
        gl.uniform2f(offLoc, 0, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        canvas.style.opacity = "1";
        start();
      })
      .catch(() => {});

    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
    };
  }, [slug, ratio]);

  return <canvas ref={ref} className="photo-depth" aria-hidden="true" />;
}
