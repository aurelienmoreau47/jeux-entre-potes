// Règles de l'intrus, sans aucun affichage.
//
// Un vote est toujours ramené à la même forme : { enTete: [ids], trouveurs: [ids] }.
//  - Un seul téléphone : le groupe touche les personnes les plus pointées, puis ceux qui avaient trouvé.
//  - Chacun son téléphone (plus tard) : depuisBulletins() calcule la même chose à partir de « qui a pointé qui ».
(function (racine) {
  const hasard = (n, rng) => Math.floor((rng || Math.random)() * n);
  function melanger(liste, rng) {
    const t = liste.slice();
    for (let i = t.length - 1; i > 0; i--) { const j = hasard(i + 1, rng); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  }

  // Nombre d'intrus proposé et permis selon le nombre de joueurs.
  const nbParDefaut = n => (n >= 9 ? 2 : 1);
  const nbMax = n => (n >= 9 ? 3 : n >= 7 ? 2 : 1);
  const typesPermis = nb => (nb === 1 ? ['proche', 'sans'] : ['proche', 'sans', 'melange', 'surprise']);

  function tirerTypes(nb, type, rng) {
    if (type === 'sans') return Array(nb).fill('sans');
    if (type === 'proche' || nb === 1) return Array(nb).fill('proche');
    const auHasard = () => (hasard(2, rng) ? 'proche' : 'sans');
    const t = type === 'melange' ? ['proche', 'sans'] : ['proche']; // surprise : au moins un mot proche
    while (t.length < nb) t.push(auHasard());
    return melanger(t, rng);
  }

  // Choisit une paire : jamais une « nulle », d'abord les jamais vues, puis la plus ancienne.
  function choisirPaire(paires, { ambiance, vues = {}, nulles = [] }, rng) {
    const lettre = ambiance === 'soiree' ? 's' : 't';
    let ok = paires.filter(p => (!p.amb || p.amb === lettre) && !nulles.includes(p.id));
    if (!ok.length) ok = paires.filter(p => !p.amb || p.amb === lettre);
    const neuves = ok.filter(p => !vues[p.id]);
    if (neuves.length) return neuves[hasard(neuves.length, rng)];
    return ok.reduce((v, p) => (vues[p.id] < vues[v.id] ? p : v));
  }

  function creerManche({ joueurs, nb, type, paire, dernierPremier }, rng) {
    const inverse = hasard(2, rng) === 1;
    const motGroupe = inverse ? paire.b : paire.a, motProche = inverse ? paire.a : paire.b;
    const roles = {};
    joueurs.forEach(id => { roles[id] = 'groupe'; });
    const types = tirerTypes(nb, type, rng);
    melanger(joueurs, rng).slice(0, nb).forEach((id, i) => { roles[id] = types[i]; });
    // Celui qui commence : jamais un intrus sans mot (il n'aurait encore rien entendu), et on change de personne à chaque manche.
    const possibles = joueurs.filter(id => roles[id] !== 'sans');
    const autres = possibles.filter(id => id !== dernierPremier);
    const choix = autres.length ? autres : possibles;
    return {
      paireId: paire.id, theme: paire.theme, motGroupe, motProche, roles,
      joueurs: joueurs.slice(), premier: choix[hasard(choix.length, rng)],
      votes: { premier: null, final: null }, devine: [],
    };
  }

  const intrusDe = m => m.joueurs.filter(id => m.roles[id] !== 'groupe');
  const motDe = (m, id) => (m.roles[id] === 'groupe' ? m.motGroupe : m.roles[id] === 'proche' ? m.motProche : null);
  function ordreDepuis(joueurs, id) {
    const i = Math.max(0, joueurs.indexOf(id));
    return joueurs.slice(i).concat(joueurs.slice(0, i));
  }
  // Les intrus sans mot en tête du vote final ont le droit de deviner le mot du groupe.
  const peuventDeviner = m => intrusDe(m).filter(id => m.roles[id] === 'sans' && m.votes.final.enTete.includes(id));

  // Pour « chacun son téléphone » : bulletins = { votant: pointé }.
  function depuisBulletins(m, bulletins) {
    const nb = intrusDe(m).length, voix = {};
    Object.values(bulletins).forEach(c => { if (c) voix[c] = (voix[c] || 0) + 1; });
    const tri = Object.keys(voix).sort((x, y) => voix[y] - voix[x]);
    // Égalité pour la dernière place : elle reste vide.
    const enTete = tri.filter(id => tri.filter(o => voix[o] >= voix[id]).length <= nb);
    const trouveurs = m.joueurs.filter(id => m.roles[id] === 'groupe' && bulletins[id] && m.roles[bulletins[id]] !== 'groupe');
    return { enTete, trouveurs };
  }

  // 3 points au maximum par manche et par personne.
  function calculerPoints(m) {
    const g = {};
    m.joueurs.forEach(id => {
      const { premier, final } = m.votes;
      if (m.roles[id] === 'groupe') {
        g[id] = (premier.trouveurs.includes(id) ? 2 : 0) + (final.trouveurs.includes(id) ? 1 : 0);
      } else {
        g[id] = (premier.enTete.includes(id) ? 0 : 1) + (final.enTete.includes(id) ? 0 : 2);
        if (m.roles[id] === 'sans' && final.enTete.includes(id) && m.devine.includes(id)) g[id] += 2;
      }
    });
    return g;
  }

  const api = { melanger, nbParDefaut, nbMax, typesPermis, tirerTypes, choisirPaire, creerManche, intrusDe, motDe, ordreDepuis, peuventDeviner, depuisBulletins, calculerPoints };
  if (typeof module !== 'undefined') module.exports = api; else racine.IntrusRegles = api;
})(this);
