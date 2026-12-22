// Règles de La rafale, sans aucun affichage. Validées le 22/12/2026 (regles-rafale.md dans la fiche projet).
//
// Une partie : p.equipes = [[ids], [ids]], dans l'ordre de passage (le premier de la liste est le prochain à faire deviner).
//   p.cartes = les mots de la partie, p.pile = ceux qui restent dans la manche, p.manche = 0, 1 ou 2, p.par[manche][équipe] = points,
//   p.equipe = l'équipe qui joue, p.faits[id] = mots que chacun a fait deviner.
// Un tour : { equipe, meneur, file: [mots dans l'ordre], vus: [{ c, etat }], reste: ms }. etat : trouve, passe, bip (affiché au bip), vole.
// Rien n'est compté avant encaisser() : on peut donc corriger une erreur de bouton à la fin du tour.
(function (racine) {
  const TOUR = 45000, VOL = 3000, VU = 1000, SOIREE_GAGNE = 5, SOIREE_EGALITE = 2;
  const CELEBRITES = ['Chanteur', 'Sportif', 'Acteur', 'Personnage'];
  const hasard = (n, rng) => Math.floor((rng || Math.random)() * n);
  function melanger(l, rng) { const r = l.slice(); for (let i = r.length - 1; i > 0; i--) { const j = hasard(i + 1, rng); [r[i], r[j]] = [r[j], r[i]]; } return r; }

  // ---------- Mots ----------
  // mots = { tous: { famille: [mots] }, soiree: {…}, oses: {…} }
  const aPlat = x => Object.entries(x || {}).flatMap(([famille, l]) => l.map(c => ({ c, famille })));
  function permis(mots, { ambiance, oses, celebrites, nulles = [] }) {
    const ok = l => l.filter(x => !nulles.includes(x.c) && (celebrites || !CELEBRITES.includes(x.famille)));
    return { tous: ok(aPlat(mots.tous)), soiree: ambiance === 'soiree' ? ok(aPlat(mots.soiree).concat(oses ? aPlat(mots.oses) : [])) : [] };
  }
  function compterMots(mots, o) {
    const { tous, soiree } = permis(mots, o), l = tous.concat(soiree), vues = o.vues || {};
    return { total: l.length, reste: l.filter(x => !vues[x.c]).length };
  }
  // k mots : d'abord ceux jamais vus, puis au hasard parmi les plus anciens.
  function prendre(l, k, vues, rng) {
    const neufs = melanger(l.filter(x => !vues[x.c]), rng).slice(0, k), manque = k - neufs.length;
    const anciens = manque ? l.filter(x => vues[x.c]).sort((a, b) => vues[a.c] - vues[b.c]).slice(0, manque * 3) : [];
    return neufs.concat(melanger(anciens, rng).slice(0, manque));
  }
  // Les mots d'une partie. Les célébrités gardent leur part du stock (environ un quart), pour ne jamais en avoir 15 d'un coup.
  // En Soirée, un tiers vient de la série Soirée, tant qu'elle a des mots jamais vus.
  function choisirMots(mots, o, nb, rng) {
    const vues = o.vues || {}, { tous, soiree } = permis(mots, o), pris = [];
    const ajouter = (l, k) => pris.push(...prendre(l.filter(x => !pris.includes(x)), Math.max(0, k), vues, rng));
    ajouter(soiree.filter(x => !vues[x.c]), Math.round(nb / 3));
    const stars = tous.filter(x => CELEBRITES.includes(x.famille)), reste = nb - pris.length;
    ajouter(stars, Math.round(reste * stars.length / (tous.length || 1)));
    ajouter(tous.filter(x => !stars.includes(x)), nb - pris.length);
    ajouter(tous.concat(soiree), nb - pris.length);
    return melanger(pris.map(x => x.c), rng);
  }

  // ---------- Équipes ----------
  function tirerEquipes(joueurs, rng) {
    const l = melanger(joueurs, rng), k = hasard(2, rng) ? Math.ceil(l.length / 2) : Math.floor(l.length / 2);
    return [l.slice(0, k), l.slice(k)];
  }
  const deplacer = (equipes, id) => equipes.map(l => (l.includes(id) ? l.filter(x => x !== id) : l.concat(id)));
  const ecart = equipes => Math.abs(equipes[0].length - equipes[1].length);
  // Entre deux tours. Un nouveau va dans l'équipe la moins nombreuse, à égalité celle qui a le moins de points, et y passe en dernier.
  function changerJoueurs(p, ids, rng) {
    const avant = p.equipes.flat(), nouveaux = ids.filter(id => !avant.includes(id)), pts = totaux(p);
    p.equipes = p.equipes.map(l => l.filter(id => ids.includes(id)));
    nouveaux.forEach(id => {
      const [a, b] = p.equipes.map(l => l.length);
      p.equipes[a !== b ? (a < b ? 0 : 1) : pts[0] !== pts[1] ? (pts[0] < pts[1] ? 0 : 1) : hasard(2, rng)].push(id);
    });
    return nouveaux;
  }

  // ---------- Manches et tours ----------
  function commencer(p, cartes, rng) {
    Object.assign(p, { cartes, pile: melanger(cartes, rng), manche: 0, par: [[0, 0], [0, 0], [0, 0]], faits: {}, equipe: hasard(2, rng), tour: null, numero: 0 });
  }
  const totaux = p => (p.par || []).reduce((t, x) => [t[0] + x[0], t[1] + x[1]], [0, 0]);
  const meneur = p => p.equipes[p.equipe][0];
  const creerTour = p => ({ equipe: p.equipe, meneur: meneur(p), file: p.pile.slice(), vus: [], reste: TOUR, montre: 0 });
  // Le mot à l'écran, ou null s'il n'y en a plus : tous sont trouvés, ou mis de côté jusqu'au prochain tour.
  const motEnCours = t => t.file[t.vus.length] || null;
  const noter = (t, etat) => { t.vus.push({ c: motEnCours(t), etat }); t.montre = 0; };
  // Le bip : le mot affiché part au vol, sauf s'il vient juste d'apparaître (aucun indice n'a pu être donné).
  function sonner(t) { t.reste = 0; const vol = t.montre >= VU; noter(t, 'bip'); return vol; }
  const compte = (t, etat) => t.vus.filter(x => x.etat === etat).length;
  // Correction : trouvé ou non. Le mot du bip peut aussi avoir été volé.
  function corriger(t, i, vol) {
    const x = t.vus[i], suite = i === t.vus.length - 1 && vol ? ['bip', 'trouve', 'vole'] : ['passe', 'trouve'];
    x.etat = suite[(Math.max(0, suite.indexOf(x.etat)) + 1) % suite.length];
  }
  const resteApres = t => t.file.length - compte(t, 'trouve') - compte(t, 'vole');
  // Compte le tour, passe à l'autre équipe. Rend « tour », « manche » (une nouvelle commence) ou « fin ».
  function encaisser(p, rng) {
    const t = p.tour, e = t.equipe, n = compte(t, 'trouve');
    p.par[p.manche][e] += n; p.par[p.manche][1 - e] += compte(t, 'vole');
    p.faits[t.meneur] = (p.faits[t.meneur] || 0) + n;
    // Les mots passés ou ratés vont sous la pile : ils reviennent plus tard dans la manche.
    p.pile = t.file.slice(t.vus.length).concat(melanger(t.vus.filter(x => x.etat === 'passe' || x.etat === 'bip').map(x => x.c), rng));
    p.equipes[e] = p.equipes[e].filter(id => id !== t.meneur).concat(t.meneur);
    p.equipe = 1 - e; p.tour = null; p.numero++;
    if (p.pile.length) return 'tour';
    if (p.manche === 2) return 'fin';
    p.manche++; p.pile = melanger(p.cartes, rng);
    return 'manche';
  }

  // ---------- Fin ----------
  // L'équipe gagnante : 0, 1, ou null si égalité.
  const gagnante = p => { const [a, b] = totaux(p); return a === b ? null : a > b ? 0 : 1; };
  // Points de la soirée : 5 à chaque gagnant, 2 à chacun en cas d'égalité, rien si aucun mot n'a été trouvé.
  function pointsSoiree(p) {
    const g = gagnante(p), [a, b] = totaux(p);
    return Object.fromEntries(p.equipes.flatMap((l, e) => l.map(id => [id, a + b === 0 ? 0 : g === null ? SOIREE_EGALITE : g === e ? SOIREE_GAGNE : 0])));
  }
  // Ceux qui ont fait deviner le plus de mots.
  function meilleurs(p) {
    const max = Math.max(0, ...Object.values(p.faits));
    return { max, ids: max ? Object.keys(p.faits).filter(id => p.faits[id] === max) : [] };
  }

  const API = { TOUR, VOL, VU, CELEBRITES, melanger, aPlat, permis, compterMots, choisirMots, tirerEquipes, deplacer, ecart, changerJoueurs, commencer, totaux, meneur, creerTour, motEnCours, noter, sonner, compte, corriger, resteApres, encaisser, gagnante, pointsSoiree, meilleurs };
  if (typeof module !== 'undefined') module.exports = API; else racine.RafaleRegles = API;
})(this);
