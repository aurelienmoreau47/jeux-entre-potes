// Le jeu « Qui de nous » : les écrans. Les règles et les points sont dans quidenous-regles.js.
'use strict';
(() => {
  const R = QuiDeNousRegles, Q = QUESTIONS_QUIDENOUS, ID = 'quidenous', { ui, outils } = Appli, { esc, nom, av, grand, bouton, lien, liste, grille, s, haut, tete, ecran, etape, portraits, tableau, ecranFin, ligne, num } = outils;
  const E = () => Appli.etat;

  // ---------- Partie et manches ----------
  const options = passes => ({ ambiance: E().ambiance, vues: E().vues[ID] || {}, nulles: E().nulles[ID] || [], passes });
  function preparer() {
    const n = Appli.presents().length;
    if (!ui.toursQui || ui.toursQuiPour !== n) { ui.toursQui = R.toursParDefaut(n); ui.toursQuiPour = n; }
    return { n, tours: ui.toursQui };
  }
  const nouvellePartie = () => Appli.lancerAvecScores(scores => {
    const r = preparer(), joueurs = Appli.presents();
    E().partie = { jeu: ID, joueurs, tours: R.creerTours(joueurs, r.tours), menes: {}, passes: [], points: E().points, numero: 0, scores: { ...scores }, cumul: Object.keys(scores).length > 0 };
    nouvelleManche(E().partie);
  });
  function encaisser(p) {
    if (p.manche && p.manche.gains) Object.entries(p.manche.gains).forEach(([id, g]) => { p.scores[id] = (p.scores[id] || 0) + g; });
    if (p.manche) p.manche.gains = null;
  }
  function nouvelleManche(p) {
    encaisser(p);
    const meneur = R.prendreMeneur(p);
    if (!meneur) return terminer(p);
    if (!R.compterQuestions(Q, options()).reste) {
      E().vues[ID] = R.recommencer(E().vues[ID] || {});
      Appli.message('Vous avez joué toutes les questions : les plus anciennes reviennent.');
    }
    p.manche = R.creerManche({ meneur, joueurs: p.joueurs, questions: Q, options: options(p.passes) });
    p.numero++; ui.pari = null; vers(p, 'question');
  }
  function terminer(p) {
    encaisser(p);
    if (!p.points) return actions.accueil();
    p.joueurs.forEach(id => { p.scores[id] = p.scores[id] || 0; });
    Appli.garderScores(p.scores); vers(p, 'fin');
  }
  const vers = (p, ou) => { p.ecran = ou; Appli.aller('jeu'); };
  const total = (p, id) => (p.scores[id] || 0) + ((p.manche.gains || {})[id] || 0);
  const suivant = p => (p.tours.find(l => l.length) || [])[0];
  const titreManche = p => `Manche ${p.numero} sur ${p.numero + R.restantes(p)}`;
  const points = n => `<span class="soude">${n} point${s(n)}</span>`;

  // ---------- Morceaux ----------
  const texte = m => esc(m.question).replace(/ \?$/, '&nbsp;?');
  // Texte un peu plus petit si la question est longue ou contient un mot très long.
  const longue = q => q.length > 62 || q.split(/[ ’]/).some(x => x.length > 14);
  const enGrand = (m, classe = '') => `<div class="question carte ${longue(m.question) ? 'longue' : ''} ${classe}"><strong>${texte(m)}</strong></div>`;
  const rappel = m => `<div class="rappel carte">${texte(m)}</div>`;
  const ecartee = m => (E().nulles[ID] || []).includes(m.question);
  function titrePari(m) {
    const pari = m.paris[m.meneur], g = R.pointsPari(pari, m.designes);
    return `${nom(m.meneur)} avait parié <span class="soude">sur ${pari === m.meneur ? 'sa tête' : nom(pari)}.</span> <span class="soude">${m.designes.length > 2 ? 'Égalité !' : g === 3 ? 'Bien vu !' : g ? 'À moitié !' : 'Raté !'}</span>`;
  }
  const sousPari = m => (m.designes.length > 2 ? `${m.designes.length} personnes à égalité : personne ne se détache.`
    : m.designes.length === 2 ? `${liste(m.designes)}, un mot pour votre défense ?` : `${nom(m.designes[0])}, quelque chose à dire pour ta défense ?`);
  // Le pari et les plus désignés. Pari exact : une seule personne, en grand.
  function visages(m) {
    const pari = m.paris[m.meneur], d = m.designes;
    if (d.length > 2) return tableau(d);
    const ids = [pari].concat(d.filter(id => id !== pari));
    return portraits(ids, id => `<small>${id === pari ? 'Son pari' : d.length === 2 ? 'Autant de doigts' : 'Le plus de doigts'}${id === pari && d.length === 2 && d.includes(pari) ? ', à égalité' : ''}</small>`, 1);
  }
  const verdict = p => {
    const m = p.manche, g = m.gains[m.meneur], t = total(p, m.meneur);
    return `<div class="verdict carte"><span>${nom(m.meneur)} ${g ? 'a maintenant' : 'reste à'} ${points(t)}</span><b>${g ? '+' + g : 0}</b></div>`;
  };

  const ecrans = {
    question(p) {
      const m = p.manche;
      return ecran(`${haut(titreManche(p))}${tete(`${nom(m.meneur)}, lis la question<br>à voix haute`, 'Personne ne commente, personne ne pointe encore.')}${enGrand(m, 'choisi')}
        <div class="haut deux">${lien('autre-question', 'Changer de question')}</div>${bouton('lu', 'C’est lu, je parie')}`);
    },
    pari(p) {
      const m = p.manche, x = ui.pari;
      return ecran(`${haut(titreManche(p), true)}${tete('En secret : qui sera<br>le plus désigné ?', 'Cache l’écran. Tu peux parier sur toi.')}${rappel(m)}
        ${grille(m.joueurs, x ? [x] : [], 'parier')}${bouton('ok-pari', !x ? 'Touche une personne' : x === m.meneur ? 'Je parie sur moi' : `Je parie sur ${nom(x)}`, { off: !x })}`, 'au-choix');
    },
    signal(p) {
      const m = p.manche;
      return ecran(`${haut(titreManche(p), true)}${tete(`${nom(m.meneur)}, compte<br>jusqu’à trois`, 'À trois, tous les autres pointent quelqu’un en même temps. Gardez le doigt tendu.')}${enGrand(m)}${bouton('pointe', 'C’est pointé')}`);
    },
    designe(p) {
      const m = p.manche, d = m.designes;
      return ecran(`${haut(titreManche(p))}${tete('Qui a le plus<br>de doigts ?', 'Égalité ? Touche tous ceux qui sont à égalité.')}
        ${grille(m.joueurs, d, 'designer')}${bouton('ok-designe', !d.length ? 'Touche une personne' : d.length === 1 ? `C’est ${nom(d[0])}` : d.length === 2 ? `Égalité : ${liste(d)}` : `Égalité à ${d.length}`, { off: !d.length })}`, 'au-choix');
    },
    revele(p) {
      const m = p.manche, id = suivant(p);
      const liens = `<div class="haut deux">${lien('nulle', ecartee(m) ? 'Question écartée' : 'Question nulle ?', 'discret')}${p.points ? lien('totaux', 'Scores', 'discret') : ''}${id ? lien('changer', 'Arrivée, départ', 'discret') : ''}</div>`;
      const suite = id ? bouton('suivante', `Au tour de ${nom(id)}`) : p.points ? bouton('fin', 'Voir qui gagne') : `<div class="boutons">${bouton('rejouer', 'Rejouer')}${bouton('accueil', 'Retour à l’accueil', { second: 1 })}</div>`;
      return ecran(`${haut(titreManche(p), true)}${tete(titrePari(m), sousPari(m))}${visages(m)}${p.points ? verdict(p) : rappel(m)}${liens}${suite}`, 'revele pari-revele');
    },
    fin: ecranFin,
  };

  const basculer = (l, x) => (l.includes(x) ? l.filter(y => y !== x) : l.concat(x));
  const actions = {
    // Réglages
    aide() { ui.panneau = 'aide'; Appli.afficher(); },
    tours(v) { ui.toursQui = Number(v); Appli.afficher(); },
    distribuer: nouvellePartie,
    // Une question refusée ne compte pas comme jouée, mais ne revient pas tout de suite.
    'autre-question'() {
      const p = E().partie, m = p.manche;
      p.passes = p.passes.concat(m.question).slice(-10);
      m.question = R.choisirQuestion(Q, options(), p.passes);
      p.change = (p.change || 0) + 1; Appli.sauver(); Appli.afficher();
    },
    lu: () => vers(E().partie, 'pari'),
    // Le pari touché n'est enregistré qu'à la validation : appli fermée avant, il disparaît.
    parier(id) { ui.pari = id; Appli.afficher(); },
    'ok-pari'() {
      const p = E().partie, m = p.manche;
      m.paris = { [m.meneur]: ui.pari };
      (E().vues[ID] = E().vues[ID] || {})[m.question] = Date.now();
      vers(p, 'signal');
    },
    pointe() { ui.pari = null; vers(E().partie, 'designe'); },
    designer(id) { const m = E().partie.manche; m.designes = basculer(m.designes, id); Appli.sauver(); Appli.afficher(); },
    'ok-designe'() { const p = E().partie; p.manche.gains = R.calculerPoints(p.manche); vers(p, 'revele'); },
    nulle() {
      const m = E().partie.manche; E().nulles[ID] = basculer(E().nulles[ID] || [], m.question); Appli.sauver(); Appli.afficher();
      Appli.message(ecartee(m) ? 'Cette question ne sortira plus.' : 'Cette question reste dans le jeu.');
    },
    totaux() { ui.panneau = 'totaux'; Appli.afficher(); },
    suivante: () => nouvelleManche(E().partie),
    changer: () => Appli.changerJoueurs(),
    fin: () => terminer(E().partie),
    rejouer: nouvellePartie,
    accueil() { E().partie = null; Appli.aller('accueil'); },
    'jeu-retour': () => retour(E().partie),
  };
  // Un pas en arrière. Une fois les doigts pointés, on ne peut plus revenir au pari : il serait trop facile de le changer.
  function retour(p) {
    if (p.ecran === 'pari') vers(p, 'question');
    else if (p.ecran === 'signal') { ui.pari = p.manche.paris[p.manche.meneur]; vers(p, 'pari'); }
    else if (p.ecran === 'revele') { p.manche.gains = null; vers(p, 'designe'); }
    else return false;
    return true;
  }

  Appli.jeu({
    id: ID, nom: 'Qui de nous', min: 4, max: 10, duree: '15 min',
    phrase: 'Une question, tout le monde pointe quelqu’un. Devine qui aura le plus de doigts.',
    reglages() {
      const r = preparer(), k = r.n * r.tours;
      return ecran(`<div class="haut">${lien('retour', '‹ Retour')}<h2>${r.n} joueurs</h2></div>
        <div class="titre-jeu"><h1>Qui de nous</h1><button class="aide" data-a="aide" aria-label="Les règles du jeu">?</button></div>
        <div class="miniature m-${ID} plein"></div>
        <div class="params">
        ${ligne('Chacun parie', `${r.tours} fois, soit ${k} manches`, `<span class="nums">${R.choixTours(r.n).map(n => num('tours', n, n === r.tours)).join('')}</span>`)}
        ${ligne('Durée', '', `<span class="valeur">${Math.round(k * 0.85)} à ${Math.round(k * 1.1)} min</span>`)}
        </div>
        ${bouton('distribuer', 'C’est parti')}`);
    },
    ecran: p => ecrans[p.ecran](p),
    cle: p => `${p.numero}${p.ecran}${p.ecran === 'question' ? p.change || 0 : ''}`,
    panneaux: {
      aide() {
        const c = R.compterQuestions(Q, options());
        return `<h1>Comment on joue</h1><div class="regles">${etape(1, 'Une question', '« Qui oublierait ses clés ? » : celui qui a le téléphone la lit à voix haute.')}${etape(2, 'Un pari secret', 'Il parie sur la personne qui sera la plus désignée.')}${etape(3, 'À trois, on pointe', 'Tous les autres pointent quelqu’un en même temps, jamais eux-mêmes.')}${E().points ? etape(4, 'Des points', '3 pour un bon pari, 1 si c’est à égalité à deux. Puis le téléphone tourne.') : ''}</div>
        <p class="centre">${c.reste ? `${c.reste === c.total ? c.total : `${c.reste} sur ${c.total}`} questions jamais jouées` : `Vous avez joué les ${c.total} questions`}</p>${bouton('fermer', 'Compris')}`;
      },
      totaux() {
        const p = E().partie, tri = p.joueurs.slice().sort((a, b) => total(p, b) - total(p, a));
        return `<h1>Les scores</h1><div class="cumul">${tri.map(id => `<span class="carte">${av(id)}<b>${nom(id)}</b><i>${total(p, id)}</i></span>`).join('')}</div>${bouton('fermer', 'Continuer')}${suivant(p) ? bouton('fin', 'Arrêter là, voir qui gagne', { second: 1 }) : ''}`;
      },
    },
    actions, retour,
    scores(p) { const x = { ...p.scores }; Object.entries((p.manche && p.manche.gains) || {}).forEach(([id, g]) => { x[id] = (x[id] || 0) + g; }); return x; },
    joueursChanges(p, ids) { R.changerJoueurs(p, ids); nouvelleManche(p); },
  });
})();
