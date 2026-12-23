// Sons du patio, fabriqués par le navigateur : la fontaine, le bois qui grince, un tintement. Aucun fichier.

/** Rampe douce : jamais de « clic » au départ ni à l'arrêt. */
const vers = (p: AudioParam, v: number, t: number, d: number) => {
  p.cancelScheduledValues(t);
  p.setTargetAtTime(v, t, d);
};

export function sonsPatio() {
  const ac = new AudioContext();
  const sortie = ac.createGain();
  sortie.gain.value = 0;
  sortie.connect(ac.destination);

  const bruit = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  const d = bruit.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const souffle = (type: BiquadFilterType, f: number, q: number, g: number, vers: AudioNode) => {
    const s = ac.createBufferSource();
    s.buffer = bruit;
    s.loop = true;
    const b = ac.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    const v = ac.createGain();
    v.gain.value = g;
    s.connect(b).connect(v).connect(vers);
    s.start(0, Math.random() * 2);
    return v;
  };
  // fontaine : un fond d'eau, et des gouttes qui chantent
  const eau = ac.createGain();
  eau.gain.value = 1;
  eau.connect(sortie);
  souffle("bandpass", 900, 0.5, 0.05, eau);
  souffle("highpass", 3600, 0.4, 0.012, eau);
  const goutte = () => {
    const t = ac.currentTime + 0.02;
    const o = ac.createOscillator();
    const g = ac.createGain();
    const f = 700 + Math.random() * 1500;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.07);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.012 + Math.random() * 0.016, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g).connect(eau);
    o.start(t);
    o.stop(t + 0.1);
  };
  let minuteur = 0;
  let voulu = false;
  let present = false;
  const regle = () => {
    const oui = voulu && present;
    clearInterval(minuteur);
    if (oui) {
      void ac.resume();
      minuteur = window.setInterval(() => Math.random() < 0.75 && goutte(), 90);
    }
    vers(sortie.gain, oui ? 1 : 0, ac.currentTime, oui ? 0.4 : 0.12);
  };
  return {
    allume(oui: boolean) {
      voulu = oui;
      regle();
    },
    /** Le patio est à l'écran, et l'onglet aussi. */
    present(oui: boolean) {
      if (oui === present) return;
      present = oui;
      regle();
    },
    /** 0 dans la cour, 1 dans une salle : la fontaine s'éloigne. */
    loin(v: number) {
      vers(eau.gain, 1 - v * 0.8, ac.currentTime, 0.5);
    },
    porte() {
      if (!voulu || !present) return;
      const t = ac.currentTime + 0.02;
      // le bois grince
      const o = ac.createOscillator();
      o.type = "sawtooth";
      const g = ac.createGain();
      const r = ac.createBiquadFilter();
      r.type = "bandpass";
      r.Q.value = 9;
      o.frequency.setValueAtTime(74, t);
      r.frequency.setValueAtTime(420, t);
      for (let i = 1; i <= 9; i++) {
        o.frequency.linearRampToValueAtTime(70 + Math.random() * 55 + i * 3, t + i * 0.14);
        r.frequency.linearRampToValueAtTime(380 + Math.random() * 420, t + i * 0.14);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      o.connect(r).connect(g).connect(sortie);
      o.start(t);
      o.stop(t + 1.4);
      // puis un tintement de cuivre, sur trois notes
      [659.3, 880, 1318.5].forEach((f, i) => {
        const n = ac.createOscillator();
        const v = ac.createGain();
        const a = t + 0.95 + i * 0.13;
        n.frequency.value = f;
        v.gain.setValueAtTime(0.0001, a);
        v.gain.exponentialRampToValueAtTime(0.035, a + 0.012);
        v.gain.exponentialRampToValueAtTime(0.0001, a + 1.8);
        n.connect(v).connect(sortie);
        n.start(a);
        n.stop(a + 1.9);
      });
    },
    ferme() {
      clearInterval(minuteur);
      void ac.close();
    },
  };
}
