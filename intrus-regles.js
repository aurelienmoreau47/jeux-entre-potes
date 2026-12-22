// Règles de l'intrus, sans aucun affichage.
//
// Rôles : 'groupe', 'proche' et 'sans' (intrus), 'autre' (second camp de Moitié-moitié).
// Règle en plus de la manche : m.regle, et m.agent pour celui qui a un rôle secret (complice, fausse piste ou mission).
//
// Un vote est toujours ramené à la même forme : { enTete: [ids], trouveurs: [ids] }.
// Avec Peut-être personne, enTete et les bulletins peuvent contenir PERSONNE. En Moitié-moitié, enTete reste vide.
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

  // ---------- Règles en plus ----------
  const PERSONNE = 'personne';
  const REGLES = ['complice', 'avocat', 'moitie', 'duel', 'doigts', 'mission', 'personne', 'piste'];
  // Pourquoi une règle ne peut pas se jouer : 'un' (1 seul intrus), 'cinq' (dès 5 joueurs), ou null si elle peut.
  function blocage(regle, { n, nb }) {
    if (nb > 1 && ['complice', 'duel', 'personne'].includes(regle)) return 'un';
    return regle === 'piste' && n < 5 ? 'cinq' : null;
  }
  // Règle surprise : jamais deux fois de suite la même, sauf s'il n'en reste qu'une.
  function tirerRegle(permises, derniere, rng) {
    const l = permises.filter(x => x !== derniere), t = l.length ? l : permises;
    return t.length ? t[hasard(t.length, rng)] : null;
  }

  // Les paires jouables : celles de l'ambiance, sans les « nulles », et le niveau 3 seulement si on l'a activé.
  const permises = (paires, { ambiance, osees }) => paires.filter(p => (!p.amb || p.amb === (ambiance === 'soiree' ? 's' : 't')) && (p.niveau !== 3 || osees));
  // Combien de paires n'ont jamais été jouées, sur combien.
  function compterPaires(paires, o) {
    const { vues = {}, nulles = [] } = o, ok = permises(paires, o).filter(p => !nulles.includes(p.id));
    return { total: ok.length, reste: ok.filter(p => !vues[p.id]).length };
  }
  // Tout a été joué : on remet les paires en jeu, sauf les plus récentes (celles de la dernière soirée).
  function recommencer(vues, garder = 40) {
    const recentes = Object.keys(vues).sort((a, b) => vues[b] - vues[a]).slice(0, Math.min(garder, Math.floor(Object.keys(vues).length / 2)));
    return Object.fromEntries(recentes.map(id => [id, vues[id]]));
  }

  // Choisit une paire : jamais une « nulle », d'abord les jamais vues, puis la plus ancienne.
  // En Soirée, une manche sur deux environ prend une paire spéciale Soirée, tant qu'il en reste.
  function choisirPaire(paires, o, rng) {
    const { ambiance, vues = {}, nulles = [] } = o, toutes = permises(paires, o), sansNulles = toutes.filter(p => !nulles.includes(p.id));
    const ok = sansNulles.length ? sansNulles : toutes, neuves = ok.filter(p => !vues[p.id]);
    if (!neuves.length) return ok.reduce((v, p) => (vues[p.id] < vues[v.id] ? p : v));
    const speciales = ambiance === 'soiree' ? neuves.filter(p => p.amb === 's') : [], l = speciales.length && hasard(2, rng) ? speciales : neuves;
    return l[hasard(l.length, rng)];
  }

  function creerManche({ joueurs, nb, type, paire, dernierPremier, regle = null, textes }, rng) {
    const inverse = hasard(2, rng) === 1;
    const motGroupe = inverse ? paire.b : paire.a, motProche = inverse ? paire.a : paire.b;
    const roles = {};
    joueurs.forEach(id => { roles[id] = 'groupe'; });
    if (regle === 'moitie') { // deux camps, un joueur d'écart au plus, le plus petit au hasard
      const k = joueurs.length, camp = hasard(2, rng) ? Math.ceil(k / 2) : Math.floor(k / 2);
      melanger(joueurs, rng).slice(0, camp).forEach(id => { roles[id] = 'autre'; });
    } else if (regle === 'personne') { // une fois sur trois, aucun intrus. Sinon un seul, au mot proche
      if (hasard(3, rng)) roles[joueurs[hasard(joueurs.length, rng)]] = 'proche';
    } else {
      const types = tirerTypes(nb, type, rng);
      melanger(joueurs, rng).slice(0, nb).forEach((id, i) => { roles[id] = types[i]; });
    }
    // Rôle secret. La mission ne va jamais à un intrus sans mot : le mot à faire dire lui donnerait un indice.
    const agents = joueurs.filter(id => (regle === 'mission' ? roles[id] !== 'sans' : roles[id] === 'groupe'));
    const agent = ['complice', 'piste', 'mission'].includes(regle) ? agents[hasard(agents.length, rng)] : null;
    const [motMission, ...question] = textes || [];
    // Celui qui commence : jamais un intrus sans mot (il n'aurait encore rien entendu), et on change de personne à chaque manche.
    const possibles = joueurs.filter(id => roles[id] !== 'sans');
    const autres = possibles.filter(id => id !== dernierPremier);
    const choix = autres.length ? autres : possibles;
    return {
      paireId: paire.id, theme: paire.theme, motGroupe, motProche, roles,
      joueurs: joueurs.slice(), premier: choix[hasard(choix.length, rng)],
      votes: { premier: null, final: null }, devine: [], regle, agent,
      motMission: regle === 'mission' ? motMission : null, reussie: null, question: regle === 'doigts' ? question : null, duel: null,
    };
  }

  const intrusDe = m => m.joueurs.filter(id => ['proche', 'sans'].includes(m.roles[id]));
  const motDe = (m, id) => ({ groupe: m.motGroupe, proche: m.motProche, autre: m.motProche, sans: null }[m.roles[id]]);
  const campDe = (m, role) => m.joueurs.filter(id => m.roles[id] === role);
  // Le complice et la fausse piste ne gagnent rien en pointant l'intrus.
  const sansFlair = (m, id) => id === m.agent && m.regle !== 'mission';
  // Qui peut avoir « trouvé » à un vote : tout le monde s'il n'y a pas d'intrus, sinon le groupe.
  const chercheurs = m => (intrusDe(m).length ? m.joueurs.filter(id => m.roles[id] === 'groupe' && !sansFlair(m, id)) : m.joueurs.slice());
  // Ce qu'on demande après la révélation. Un duel sans l'intrus : personne n'a pu le pointer au vote final.
  const questions = m => ['premier'].concat(m.regle === 'duel' && !intrusDe(m).some(id => m.duel.includes(id)) ? [] : 'final');
  function ordreDepuis(joueurs, id) {
    const i = Math.max(0, joueurs.indexOf(id));
    return joueurs.slice(i).concat(joueurs.slice(0, i));
  }
  // Les intrus sans mot en tête du vote final ont le droit de deviner le mot du groupe.
  const peuventDeviner = m => intrusDe(m).filter(id => m.roles[id] === 'sans' && m.votes.final.enTete.includes(id));

  // Pour « chacun son téléphone » : bulletins = { votant: pointé }.
  function depuisBulletins(m, bulletins) {
    const nb = Math.max(1, intrusDe(m).length), voix = {}, moitie = m.regle === 'moitie', aucun = !intrusDe(m).length;
    Object.values(bulletins).forEach(c => { if (c) voix[c] = (voix[c] || 0) + 1; });
    const tri = Object.keys(voix).sort((x, y) => voix[y] - voix[x]);
    // Égalité pour la dernière place : elle reste vide.
    const enTete = tri.filter(id => tri.filter(o => voix[o] >= voix[id]).length <= nb);
    const juste = (id, c) => (moitie ? m.roles[c] === m.roles[id] : aucun ? c === PERSONNE : ['proche', 'sans'].includes(m.roles[c]));
    return { enTete: moitie ? [] : enTete, trouveurs: chercheurs(m).filter(id => bulletins[id] && juste(id, bulletins[id])) };
  }

  // 3 points au maximum par manche et par personne, plus 1 pour une mission réussie.
  function calculerPoints(m) {
    const g = {}, { premier, final } = m.votes, intrus = intrusDe(m);
    const echappe = id => (premier.enTete.includes(id) ? 0 : 1) + (final.enTete.includes(id) ? 0 : 2);
    m.joueurs.forEach(id => {
      if (m.regle === 'complice' && id === m.agent) g[id] = echappe(intrus[0]);
      else if (m.regle === 'piste' && id === m.agent) g[id] = 3 - echappe(id);
      else if (!intrus.includes(id)) {
        g[id] = (premier.trouveurs.includes(id) ? 2 : 0) + (final.trouveurs.includes(id) ? 1 : 0);
      } else {
        g[id] = echappe(id);
        if (m.roles[id] === 'sans' && final.enTete.includes(id) && m.devine.includes(id)) g[id] += 2;
      }
      if (m.regle === 'mission' && id === m.agent && m.reussie) g[id] += 1;
    });
    return g;
  }

  const api = { PERSONNE, REGLES, blocage, tirerRegle, compterPaires, recommencer, campDe, chercheurs, questions, melanger, nbParDefaut, nbMax, typesPermis, tirerTypes, choisirPaire, creerManche, intrusDe, motDe, ordreDepuis, peuventDeviner, depuisBulletins, calculerPoints };
  if (typeof module !== 'undefined') module.exports = api; else racine.IntrusRegles = api;
})(this);
