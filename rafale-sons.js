// Sons de La rafale, fabriqués par le téléphone (rien à télécharger, marche sans réseau).
// Ambiance « Marimba » (lames de bois), choisie par Aurélien le 22/12/2026. Bulles et Néon, écartées, restent dans essais-da/ecoute-sons-rafale.html.
// RafaleSons.creer(ctx) rend une fonction jouer(son, n). Sons : trouve (n = combien trouvés dans le tour, la note monte), passe,
// tic (n = secondes restantes), fin, vol (n = 3, 2, 1), vole, tard.
(function (racine) {
  const GAMME = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760]; // do ré mi sol la : tout s'accorde
  function creer(ctx, destination) {
    const sortie = ctx.createGain(), force = ctx.createGain(), arrondi = ctx.createWaveShaper(), salle = ctx.createConvolver(), envoi = ctx.createGain();
    // Arrondit les sommets : fort sans jamais saturer, pareil sur tous les téléphones.
    arrondi.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 2.2) * .95); arrondi.oversample = '2x'; force.gain.value = .5;
    // Une petite salle, pour que les notes ne s'arrêtent pas net.
    const L = Math.floor(ctx.sampleRate * .9), ir = ctx.createBuffer(2, L, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
    salle.buffer = ir; envoi.gain.value = .16;
    sortie.connect(force); sortie.connect(envoi); envoi.connect(salle); salle.connect(force); force.connect(arrondi); arrondi.connect(destination || ctx.destination);
    const bruit = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .1), ctx.sampleRate); { const x = bruit.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }

    function note(t, f, d, v) {
      const o = ctx.createOscillator(), g = ctx.createGain(), a = .003; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(v * .012, t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + .04);
      o.connect(g); g.connect(sortie); o.start(t); o.stop(t + a + d + .05);
    }
    // Le petit choc de la baguette.
    function choc(t, v) {
      const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bruit; p.type = 'bandpass'; p.frequency.value = 2400; p.Q.value = 1;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .012); s.connect(p); p.connect(g); g.connect(sortie); s.start(t); s.stop(t + .05);
    }
    const lame = (t, f, v, d) => { note(t, f, d, v); note(t, f * 3.93, d * .22, v * .3); note(t, f * 9.2, .03, v * .12); choc(t, v * .35); };
    const rang = (n, plus) => GAMME[Math.min(Math.max(n, 1) - 1, 7) + plus];
    const SONS = {
      trouve: (t, n) => { lame(t, rang(n, 0), .38, .35); lame(t + .075, rang(n, 2), .46, .5); },
      passe: t => { lame(t, 440, .5, .13); lame(t + .08, 349.23, .55, .2); },
      tic: (t, n) => lame(t, n === 1 ? 1046.5 : 783.99, .3 + (5 - n) * .06, .12),
      fin: t => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => lame(t + i * .085, f, .6, .5)); [1046.5, 1318.51, 1567.98].forEach(f => lame(t + .42, f, .5, 1.1)); },
      vol: (t, n) => { lame(t, GAMME[7 - n], .7, .3); lame(t, GAMME[7 - n] / 2, .4, .3); },
      vole: t => [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => lame(t + i * .06, f, .42, .5)),
      tard: t => [659.25, 587.33, 440].forEach((f, i) => lame(t + i * .13, f, .42, .4)),
    };
    return (son, n = 1) => SONS[son](ctx.currentTime + .01, n);
  }
  racine.RafaleSons = { creer };
})(window);
