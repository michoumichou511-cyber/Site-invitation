/**
 * Musique générée par le navigateur quand le client n'a pas choisi de MP3. Chaque modèle a SA
 * musique : une gamme, un tempo, un instrument (oud, cloches, harpe, nappe) et une mélodie
 * propres, tirées de façon déterministe du nom du modèle (la même invitation joue toujours le
 * même air). Chargée seulement après le geste « Ouvrir ».
 */
type Timbre = "oud" | "bell" | "harp" | "pad";
type Style = {
  /** Fondamentale en Hz. */
  root: number;
  /** Intervalles en demi-tons. */
  scale: number[];
  bpm: number;
  timbre: Timbre;
  /** Petites percussions douces (tempos vifs). */
  beat?: boolean;
};

const HIJAZ = [0, 1, 4, 5, 7, 8, 10];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const PENTA = [0, 2, 4, 7, 9];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];

const N = {
  C: 261.63,
  D: 293.66,
  E: 329.63,
  F: 349.23,
  Fs: 369.99,
  G: 392,
  A: 440,
  Bb: 466.16,
};

const STYLES: Record<string, Style> = {
  "lettre-arums": { root: N.C, scale: PENTA, bpm: 72, timbre: "harp" },
  "nuit-lanternes": { root: N.D, scale: HIJAZ, bpm: 84, timbre: "oud" },
  "berceau-nuages": { root: N.F, scale: LYDIAN, bpm: 60, timbre: "bell" },
  "livre-emeraude": { root: N.E, scale: DORIAN, bpm: 78, timbre: "harp" },
  "univers-fete": { root: N.G, scale: MAJOR, bpm: 112, timbre: "bell", beat: true },
  "tulipes-beurre": { root: N.A, scale: PENTA, bpm: 84, timbre: "bell" },
  "sauge-orchidee": { root: N.D, scale: LYDIAN, bpm: 68, timbre: "harp" },
  "ciel-hortensia": { root: N.Bb, scale: MAJOR, bpm: 76, timbre: "bell" },
  "rose-pivoines": { root: N.E, scale: PENTA, bpm: 70, timbre: "harp" },
  "noir-ivoire": { root: N.C, scale: MINOR, bpm: 66, timbre: "pad" },
  "costume-brode": { root: N.G, scale: DORIAN, bpm: 96, timbre: "oud", beat: true },
  "zellige-tlemcen": { root: N.A, scale: HIJAZ, bpm: 92, timbre: "oud", beat: true },
  "bijoux-kabyles": { root: N.E, scale: DORIAN, bpm: 98, timbre: "oud", beat: true },
  "baie-alger": { root: N.D, scale: MAJOR, bpm: 100, timbre: "harp" },
  "henne-safran": { root: N.G, scale: HIJAZ, bpm: 104, timbre: "oud", beat: true },
  "marbre-or": { root: N.D, scale: MINOR, bpm: 62, timbre: "pad" },
  "jardin-andalou": { root: N.A, scale: MINOR, bpm: 88, timbre: "oud" },
  "pop-diplome": { root: N.C, scale: MAJOR, bpm: 120, timbre: "bell", beat: true },
  "bordeaux-soie": { root: N.Fs, scale: MINOR, bpm: 64, timbre: "pad" },
  "emeraude-arche": { root: N.C, scale: HIJAZ, bpm: 72, timbre: "oud" },
  "lin-champetre": { root: N.G, scale: PENTA, bpm: 90, timbre: "bell", beat: true },
  "nuit-celeste": { root: N.A, scale: LYDIAN, bpm: 58, timbre: "bell" },
  "rose-poudree": { root: N.F, scale: MAJOR, bpm: 72, timbre: "harp" },
  "noir-gala": { root: N.D, scale: DORIAN, bpm: 100, timbre: "pad", beat: true },
  "menthe-eucalyptus": { root: N.C, scale: LYDIAN, bpm: 74, timbre: "harp" },
  "safran-marigold": { root: N.E, scale: HIJAZ, bpm: 110, timbre: "oud", beat: true },
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Générateur pseudo-aléatoire déterministe. */
function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function styleFor(slug: string): Style {
  const known = STYLES[slug];
  if (known) return known;
  const r = rng(hash(slug));
  const scales = [HIJAZ, MINOR, MAJOR, PENTA, DORIAN, LYDIAN];
  const timbres: Timbre[] = ["oud", "bell", "harp", "pad"];
  const roots = Object.values(N);
  return {
    root: roots[Math.floor(r() * roots.length)],
    scale: scales[Math.floor(r() * scales.length)],
    bpm: 66 + Math.floor(r() * 44),
    timbre: timbres[Math.floor(r() * timbres.length)],
    beat: r() > 0.6,
  };
}

/** Deux phrases de 4 mesures en croches : marche par degrés conjoints, respirations, cadence. */
function melody(slug: string, size: number): (number | null)[] {
  const r = rng(hash(slug) ^ 0x9e3779b9);
  const phrase = (cadence: number): (number | null)[] => {
    const out: (number | null)[] = [];
    let d = 2 + Math.floor(r() * 3);
    for (let i = 0; i < 32; i++) {
      if (i === 31) {
        out.push(cadence);
        break;
      }
      const strong = i % 8 === 0;
      if (!strong && r() < 0.24) {
        out.push(null);
        continue;
      }
      const roll = r();
      d += roll < 0.38 ? 1 : roll < 0.76 ? -1 : roll < 0.88 ? 2 : -2;
      d = Math.max(-2, Math.min(size + 3, d));
      out.push(d);
    }
    return out;
  };
  const a = phrase(4 % size);
  const b = phrase(0);
  return [...a, ...a.slice(0, 24), ...b.slice(0, 31), b[31]];
}

export type Synth = { setMuted(muted: boolean): void; youyou(): void; stop(): void };

export function createAudioContext(): AudioContext | null {
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  try {
    return Ctor ? new Ctor() : null;
  } catch {
    return null;
  }
}

/** Youyous : trille rapide en voix aiguë (une seconde). */
export function playYouyou(ac: AudioContext, destination: AudioNode) {
  const t = ac.currentTime + 0.05;
  const osc = ac.createOscillator();
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  const gain = ac.createGain();
  osc.type = "triangle";
  osc.frequency.value = 1150;
  lfo.frequency.value = 11;
  lfoGain.gain.value = 140;
  lfo.connect(lfoGain).connect(osc.frequency);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.12, t + 0.08);
  gain.gain.setValueAtTime(0.12, t + 1.1);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
  osc.connect(gain).connect(destination);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 1.6);
  lfo.stop(t + 1.6);
}

const VOLUME = 0.2;

export function startSynth(ac: AudioContext, slug = "defaut"): Synth {
  const style = styleFor(slug);
  const freq = (deg: number) => {
    const n = style.scale.length;
    const oct = Math.floor(deg / n);
    const idx = ((deg % n) + n) % n;
    return style.root * 2 ** ((style.scale[idx] + 12 * oct) / 12);
  };

  // Sortie : mélange sec + écho doux (réverbération économique).
  const master = ac.createGain();
  master.gain.value = VOLUME;
  master.connect(ac.destination);
  const dry = ac.createGain();
  dry.gain.value = 0.85;
  const wet = ac.createGain();
  wet.gain.value = 0.32;
  const delay = ac.createDelay(1);
  delay.delayTime.value = (60 / style.bpm) * 0.75;
  const fb = ac.createGain();
  fb.gain.value = 0.38;
  const tone = ac.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2400;
  const bus = ac.createGain();
  bus.connect(dry).connect(master);
  bus.connect(delay);
  delay.connect(tone).connect(fb).connect(delay);
  tone.connect(wet).connect(master);

  const note = (f: number, t: number, v: number, len: number) => {
    const g = ac.createGain();
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    g.connect(lp).connect(bus);
    const oscs: OscillatorNode[] = [];
    const add = (type: OscillatorType, mult: number, level: number) => {
      const o = ac.createOscillator();
      const og = ac.createGain();
      o.type = type;
      o.frequency.value = f * mult;
      og.gain.value = level;
      o.connect(og).connect(g);
      oscs.push(o);
    };
    if (style.timbre === "oud") {
      add("triangle", 1, 0.8);
      add("sawtooth", 1, 0.18);
      lp.frequency.setValueAtTime(3200, t);
      lp.frequency.exponentialRampToValueAtTime(500, t + 0.9);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * 1.6);
    } else if (style.timbre === "bell") {
      add("sine", 1, 0.8);
      add("sine", 2.76, 0.22);
      add("sine", 5.4, 0.08);
      lp.frequency.value = 6000;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * 2.2);
    } else if (style.timbre === "harp") {
      add("triangle", 1, 0.7);
      add("sine", 2, 0.3);
      lp.frequency.value = 3600;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * 1.9);
    } else {
      add("sine", 1, 0.8);
      add("triangle", 2, 0.2);
      lp.frequency.value = 2200;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * 1.4);
    }
    const end = t + len * 2.4 + 0.2;
    oscs.forEach((o) => {
      o.start(t);
      o.stop(end);
    });
  };

  // Nappe lente sur la fondamentale, la tierce et la quinte du degré joué.
  const padNodes: OscillatorNode[] = [];
  const chord = (deg: number, t: number, len: number) => {
    const pg = ac.createGain();
    const pf = ac.createBiquadFilter();
    pf.type = "lowpass";
    pf.frequency.value = style.timbre === "pad" ? 1100 : 700;
    const peak = style.timbre === "pad" ? 0.22 : 0.09;
    pg.gain.setValueAtTime(0, t);
    pg.gain.linearRampToValueAtTime(peak, t + len * 0.35);
    pg.gain.linearRampToValueAtTime(0, t + len);
    pg.connect(pf).connect(bus);
    for (const step of [0, 2, 4]) {
      for (const cents of [-6, 6]) {
        const o = ac.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = freq(deg + step) / 2;
        o.detune.value = cents;
        const og = ac.createGain();
        og.gain.value = 0.18;
        o.connect(og).connect(pg);
        o.start(t);
        o.stop(t + len + 0.1);
        padNodes.push(o);
      }
    }
    // Basse douce.
    const b = ac.createOscillator();
    const bg = ac.createGain();
    b.type = "sine";
    b.frequency.value = freq(deg) / 4;
    bg.gain.setValueAtTime(0, t);
    bg.gain.linearRampToValueAtTime(0.32, t + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + len);
    b.connect(bg).connect(bus);
    b.start(t);
    b.stop(t + len + 0.1);
  };

  // Percussion douce : bruit filtré (dum sur le temps, tek à contretemps).
  const noise = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const hit = (t: number, low: boolean) => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = low ? "lowpass" : "highpass";
    f.frequency.value = low ? 260 : 3800;
    const g = ac.createGain();
    g.gain.setValueAtTime(low ? 0.5 : 0.16, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (low ? 0.16 : 0.07));
    s.connect(f).connect(g).connect(bus);
    s.start(t);
    s.stop(t + 0.2);
  };

  const tune = melody(slug, style.scale.length);
  const progression = [0, 5, 3, 4];
  const eighth = 60 / style.bpm / 2;
  let step = 0;
  let nextTime = ac.currentTime + 0.1;

  const schedule = () => {
    while (nextTime < ac.currentTime + 0.35) {
      const bar = Math.floor(step / 8);
      if (step % 8 === 0) chord(progression[bar % 4] % style.scale.length, nextTime, eighth * 8);
      const d = tune[step % tune.length];
      if (d !== null && d !== undefined) {
        note(
          freq(d + (style.timbre === "pad" ? 7 : 0)),
          nextTime,
          step % 8 === 0 ? 0.55 : 0.42,
          eighth * 2,
        );
      }
      if (style.beat) {
        if (step % 4 === 0) hit(nextTime, true);
        else if (step % 2 === 1) hit(nextTime, false);
      }
      step++;
      nextTime += eighth;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 80);

  return {
    setMuted(muted) {
      master.gain.setTargetAtTime(muted ? 0 : VOLUME, ac.currentTime, 0.1);
    },
    youyou() {
      playYouyou(ac, ac.destination);
    },
    stop() {
      window.clearInterval(timer);
      padNodes.forEach((o) => {
        try {
          o.stop();
        } catch {
          /* déjà arrêté */
        }
      });
      master.disconnect();
    },
  };
}
