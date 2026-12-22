// Règles de La note secrète, sans aucun affichage. Validées le 22/12/2026 (regles-note.md dans la fiche projet).
//
// Une partie : p.tours, la liste de ceux qui doivent encore faire deviner, tour par tour. p.menes[id] = dernier tour où il l'a fait.
// Une manche : { meneur, joueurs, note, themes: [3 textes], exacts: [ids], proches: [ids], gains }
(function (racine) {
  const NB_THEMES = 3;
  const hasard = (n, rng) => Math.floor((rng || Math.random)() * n);

  // Combien de fois chacun fait deviner.
  const toursParDefaut = n => (n <= 5 ? 2 : 1);

  // ---------- Ordre de passage ----------
  // On suit toujours le même ordre, en partant d'une personne au hasard.
  function creerTours(joueurs, tours, rng) {
    const d = hasard(joueurs.length, rng), ordre = joueurs.slice(d).concat(joueurs.slice(0, d));
    return Array.from({ length: tours }, () => ordre.slice());
  }
  const restantes = p => p.tours.reduce((t, l) => t + l.length, 0);
  // Le suivant à faire deviner, ou null si tout le monde est passé. Le retire de la liste.
  function prendreMeneur(p) {
    const t = p.tours.findIndex(l => l.length);
    if (t < 0) return null;
    const id = p.tours[t].shift();
    p.menes[id] = t;
    return id;
  }
  // Entre deux manches : celui qui part sort de l'ordre, celui qui arrive passe en dernier de chaque tour restant.
  function changerJoueurs(p, ids) {
    const nouveaux = ids.filter(id => !p.joueurs.includes(id));
    const enCours = Math.max(0, ...Object.values(p.menes)), premier = p.tours[enCours].length ? enCours : enCours + 1;
    p.tours = p.tours.map((l, t) => {
      const reste = l.filter(id => ids.includes(id));
      // Le dernier tour vient de finir : un nouveau passe quand même une fois.
      if (t < Math.min(premier, p.tours.length - 1)) return reste;
      return reste.concat(nouveaux.filter(id => !reste.includes(id) && !(p.menes[id] >= t)));
    });
    p.joueurs = ids.slice();
  }

  // ---------- Thèmes ----------
  const permis = (themes, { ambiance, oses }) => (ambiance === 'soiree' ? themes.tous.concat(themes.soiree, oses ? themes.oses : []) : themes.tous);
  function compterThemes(themes, o) {
    const { vues = {}, nulles = [] } = o, ok = permis(themes, o).filter(x => !nulles.includes(x));
    return { total: ok.length, reste: ok.filter(x => !vues[x]).length };
  }
  // Presque tout a été joué : on remet les thèmes en jeu, sauf les plus récents.
  function recommencer(vues, garder = 40) {
    const l = Object.keys(vues).sort((a, b) => vues[b] - vues[a]).slice(0, Math.min(garder, Math.floor(Object.keys(vues).length / 2)));
    return Object.fromEntries(l.map(x => [x, vues[x]]));
  }
  // Un thème : jamais un « nul » ni un de ceux à éviter, d'abord les jamais joués, sinon le plus ancien.
  // En Soirée, un sur deux environ vient de la série Soirée, tant qu'il en reste.
  function choisirTheme(themes, o, eviter, rng) {
    const { ambiance, vues = {}, nulles = [] } = o, tous = permis(themes, o);
    const essais = [tous.filter(x => !nulles.includes(x) && !eviter.includes(x)), tous.filter(x => !eviter.includes(x)), tous];
    const ok = essais.find(l => l.length), neufs = ok.filter(x => !vues[x]);
    if (!neufs.length) return ok.reduce((a, b) => (vues[b] < vues[a] ? b : a));
    const speciaux = ambiance === 'soiree' ? neufs.filter(x => !themes.tous.includes(x)) : [], l = speciaux.length && hasard(2, rng) ? speciaux : neufs;
    return l[hasard(l.length, rng)];
  }

  // ---------- Manche et points ----------
  function creerManche({ meneur, joueurs, themes, options }, rng) {
    const choisis = [];
    while (choisis.length < NB_THEMES) choisis.push(choisirTheme(themes, options, choisis, rng));
    return { meneur, joueurs: joueurs.slice(), note: 1 + hasard(10, rng), themes: choisis, exacts: [], proches: [], gains: null };
  }
  const devineurs = m => m.joueurs.filter(id => id !== m.meneur);
  const voisines = note => [note - 1, note + 1].filter(x => x >= 1 && x <= 10);
  // Points de celui qui fait deviner, selon la part des autres qui ont la note exacte.
  const pointsMeneur = (exacts, autres) => (!exacts ? 0 : exacts * 2 >= autres ? 3 : exacts * 3 >= autres ? 2 : 1);
  function calculerPoints(m) {
    const g = {};
    devineurs(m).forEach(id => { g[id] = m.exacts.includes(id) ? 3 : m.proches.includes(id) ? 1 : 0; });
    g[m.meneur] = pointsMeneur(m.exacts.length, devineurs(m).length);
    return g;
  }

  const API = { NB_THEMES, toursParDefaut, creerTours, restantes, prendreMeneur, changerJoueurs, compterThemes, recommencer, choisirTheme, creerManche, devineurs, voisines, pointsMeneur, calculerPoints };
  if (typeof module !== 'undefined') module.exports = API; else racine.NoteRegles = API;
})(this);
