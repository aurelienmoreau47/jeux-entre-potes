// Le jeu « La note secrète » (id « note » dans le code) : les écrans. Les règles et les points sont dans note-regles.js.
'use strict';
(() => {
  const R = NoteRegles, { ui, outils } = Appli, { esc, nom, grand, bouton, lien, liste, grille, s, haut, tete, ecran, etape, classement, ecranFin, ligne, num } = outils;
  const E = () => Appli.etat;

  // ---------- Partie et manches ----------
  const osesActifs = () => !!(E().reglages.note || {}).oses;
  const options = () => ({ ambiance: E().ambiance, oses: osesActifs(), vues: E().vues.note || {}, nulles: E().nulles.note || [] });
  // Le nombre de tours suit le nombre de joueurs, sauf si on vient de le changer.
  function preparer() {
    const n = Appli.presents().length;
    if (!ui.toursNote || ui.toursPour !== n) { ui.toursNote = R.toursParDefaut(n); ui.toursPour = n; }
    return { n, tours: ui.toursNote };
  }
  const nouvellePartie = () => Appli.lancerAvecScores(scores => {
    const r = preparer(), joueurs = Appli.presents();
    E().partie = { jeu: 'note', joueurs, tours: R.creerTours(joueurs, r.tours), menes: {}, passes: [], points: E().points, numero: 0, scores: { ...scores }, cumul: Object.keys(scores).length > 0 };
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
    if (R.compterThemes(THEMES_NOTE, options()).reste < R.NB_THEMES) {
      E().vues.note = R.recommencer(E().vues.note || {});
      Appli.message('Vous avez joué tous les thèmes : les plus anciens reviennent.');
    }
    p.manche = R.creerManche({ meneur, joueurs: p.joueurs, themes: THEMES_NOTE, options: options() });
    p.numero++; p.rang = 0; vers(p, 'passe');
  }
  function terminer(p) {
    encaisser(p);
    if (!p.points) return actions.accueil();
    Appli.garderScores(p.scores); vers(p, 'fin');
  }
  const vers = (p, ecran, rang = p.rang) => { p.ecran = ecran; p.rang = rang; ui.mot = false; Appli.aller('jeu'); };
  const total = (p, id) => (p.scores[id] || 0) + ((p.manche.gains || {})[id] || 0);
  const suivant = p => (p.tours.find(l => l.length) || [])[0];
  const titreManche = p => `Manche ${p.numero} sur ${p.numero + R.restantes(p)}`;
  const doigts = n => `${n} doigt${s(n)}`;

  // ---------- Morceaux ----------
  const chiffre = (n, classe = '') => `<span class="chiffre ${classe}">${n}</span>`;
  // La note, avec sa place entre le pire et le meilleur.
  const carteNote = n => `<div class="secret carte ma-note"><span>Ta note secrète</span>${chiffre(n)}
    <div class="echelle">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><div class="bornes"><span>1, le pire</span><span>10, le meilleur</span></div></div>`;
  // Les 3 thèmes : ceux déjà passés, celui en cours en grand, les suivants cachés. enCours = 3 : tous passés.
  const themes = (m, enCours) => `<div class="themes plein">${m.themes.map((x, i) => (i > enCours ? `<div class="theme cache"><b>${i + 1}</b><span>Encore un thème</span></div>`
    : `<div class="theme carte ${i === enCours ? 'choisi actif' : ''}"><b>${i + 1}</b><strong>${esc(x)}</strong></div>`)).join('')}</div>`;
  // Pourquoi celui qui fait deviner marque ces points.
  function pourquoi(m) {
    const k = m.exacts.length, n = R.devineurs(m).length, g = m.gains[m.meneur], qui = nom(m.meneur);
    if (!k) return `Personne n’a la note exacte : rien pour ${qui}.`;
    const part = k === n ? 'Tout le monde a trouvé' : `${k} sur ${n} ${k > 1 ? 'ont' : 'a'} trouvé, ${{ 3: 'au moins la moitié', 2: 'au moins un tiers', 1: 'moins d’un tiers' }[g]}`;
    return `${part} : ${g} point${s(g)} pour ${qui}.`;
  }
  const lienNuls = m => { const l = E().nulles.note || [], k = m.themes.filter(x => l.includes(x)).length; return lien('nuls', k ? `${k} thème${s(k)} nul${s(k)}` : 'Thème nul ?', 'discret'); };
  const liens = (p, encore) => `<div class="haut deux">${lienNuls(p.manche)}${encore ? lien('changer', 'Quelqu’un arrive ou part ?', 'discret') : ''}</div>`;

  const ecrans = {
    passe(p) {
      const m = p.manche;
      return ecran(`${haut(titreManche(p))}<h1 class="centre">${ui.mot ? `${nom(m.meneur)}, à toi<br>de faire deviner` : `Passe le téléphone<br>à ${nom(m.meneur)}`}</h1>${grand(m.meneur)}
        ${ui.mot ? `${carteNote(m.note)}<p class="centre">3 thèmes arrivent. À chacun, trouve quelque chose qui vaut cette note.</p>${bouton('cacher', 'Cacher et commencer')}`
        : `<p class="centre">C’est toi qui fais deviner. Vérifie que personne ne regarde.</p>${bouton('voir', 'Voir ma note')}`}`);
    },
    theme(p) {
      const m = p.manche, k = p.rang, dernier = k === R.NB_THEMES - 1;
      return ecran(`${haut(titreManche(p), true)}${tete(`${nom(m.meneur)}, <span class="soude">qu’est-ce</span> qui vaut ta note ?`, 'Lis le thème à voix haute, donne ta réponse, rien d’autre. Et personne ne dit de chiffre.')}
        ${themes(m, k)}<div class="haut deux">${lien('manote', 'Revoir ma note', 'discret')}${lien('theme-changer', 'Changer de thème')}</div>
        ${bouton('theme-suivant', dernier ? 'C’est dit, on vote' : 'C’est dit, thème suivant')}`);
    },
    signal(p) {
      const m = p.manche;
      return ecran(`${haut(titreManche(p), true)}${tete('À trois, montrez<br>tous votre note', `De 1 à 10, avec les doigts, en même temps. Gardez les mains levées. C’est ${nom(m.meneur)} qui compte jusqu’à trois.`)}
        ${themes(m, R.NB_THEMES)}${bouton('reveler', 'Révéler la note')}`);
    },
    // Sans points : la note en grand, et on enchaîne.
    revele(p) {
      const m = p.manche, id = suivant(p);
      return ecran(`${haut(titreManche(p))}${tete(`La note de ${nom(m.meneur)},<br>c’était…`)}<div class="grande-note carte choisi plein">${chiffre(m.note)}</div>${themes(m, R.NB_THEMES)}${liens(p, id)}
        <div class="boutons">${id ? bouton('suivante', `Au tour de ${nom(id)}`) : bouton('rejouer', 'Rejouer')}${bouton('accueil', id ? 'Arrêter là' : 'Retour à l’accueil', { second: 1 })}</div>`, 'revele');
    },
    exacts(p) {
      const m = p.manche, k = m.exacts.length;
      return ecran(`${haut('Révélation')}<div class="annonce">${chiffre(m.note, 'rond')}${tete(`C’était un ${m.note} !`, `Touchez tous ceux qui montrent ${doigts(m.note)}. <b class="vif">3 points chacun.</b>`)}</div>
        ${grille(R.devineurs(m), m.exacts, 'exact')}${bouton('ok-exacts', k ? `Suite · ${k} bonne${s(k)} réponse${s(k)}` : 'Personne n’a trouvé')}`, 'revele');
    },
    proches(p) {
      const m = p.manche, k = m.proches.length, v = R.voisines(m.note);
      return ecran(`${haut('Révélation', true)}<div class="annonce">${chiffre(v.join(' ou '), 'rond large')}${tete('À 1 près ?', `Touchez ceux qui montrent ${v.length > 1 ? `${v[0]} ou ${doigts(v[1])}` : doigts(v[0])}. <b class="vif">1 point chacun.</b>`)}</div>
        ${grille(R.devineurs(m).filter(id => !m.exacts.includes(id)), m.proches, 'proche')}${bouton('ok-proches', k ? `Compter les points · ${k} personne${s(k)}` : 'Personne, compter les points')}`);
    },
    points(p) {
      const m = p.manche, g = m.gains, tri = m.joueurs.slice().sort((a, b) => total(p, b) - total(p, a) || g[b] - g[a]);
      const tetes = tri.filter(id => total(p, id) === total(p, tri[0])), id = suivant(p);
      return ecran(`${haut(titreManche(p), true)}${tete(tetes.length > 2 ? `Égalité à ${tetes.length} en tête` : `${liste(tetes)} en tête`, pourquoi(m))}
        ${classement(tri, g, x => total(p, x))}${liens(p, id)}
        <div class="boutons">${id ? bouton('suivante', `Au tour de ${nom(id)}`) + bouton('fin', 'Arrêter là', { second: 1 }) : bouton('fin', 'Voir qui gagne')}</div>`);
    },
    fin: ecranFin,
  };

  const basculer = (l, x) => (l.includes(x) ? l.filter(y => y !== x) : l.concat(x));
  const toucher = (cle, id) => { const m = E().partie.manche; m[cle] = basculer(m[cle], id); Appli.sauver(); Appli.afficher(); };
  const panneau = x => { ui.panneau = x; Appli.afficher(); };
  function compter(p) { p.manche.gains = R.calculerPoints(p.manche); vers(p, 'points'); }

  const actions = {
    // Réglages
    aide: () => panneau('aide'),
    tours(v) { ui.toursNote = Number(v); Appli.afficher(); },
    oses() { E().reglages.note = { ...E().reglages.note, oses: !osesActifs() }; Appli.sauver(); Appli.afficher(); },
    distribuer: nouvellePartie,
    // Note et thèmes
    voir() { ui.mot = true; Appli.afficher(); },
    cacher: () => vers(E().partie, 'theme', 0),
    manote() { ui.mot = true; panneau('manote'); },
    'theme-suivant'() {
      const p = E().partie, k = p.rang;
      (E().vues.note = E().vues.note || {})[p.manche.themes[k]] = Date.now();
      if (k + 1 < R.NB_THEMES) vers(p, 'theme', k + 1); else vers(p, 'signal');
    },
    // Un thème refusé ne compte pas comme joué, mais ne revient pas tout de suite.
    'theme-changer'() {
      const p = E().partie, m = p.manche;
      p.passes = p.passes.concat(m.themes[p.rang]).slice(-10);
      m.themes[p.rang] = R.choisirTheme(THEMES_NOTE, options(), m.themes.concat(p.passes));
      p.change = (p.change || 0) + 1; Appli.sauver(); Appli.afficher();
    },
    // Révélation et points
    reveler: () => vers(E().partie, E().partie.points ? 'exacts' : 'revele'),
    exact: id => toucher('exacts', id),
    proche: id => toucher('proches', id),
    'ok-exacts'() {
      const p = E().partie, m = p.manche;
      m.proches = m.proches.filter(id => !m.exacts.includes(id));
      if (m.exacts.length === R.devineurs(m).length) compter(p); else vers(p, 'proches');
    },
    'ok-proches': () => compter(E().partie),
    nuls: () => panneau('nuls'),
    nul(i) { const x = E().partie.manche.themes[i]; E().nulles.note = basculer(E().nulles.note || [], x); Appli.sauver(); Appli.afficher(); },
    suivante: () => nouvelleManche(E().partie),
    changer: () => Appli.changerJoueurs(),
    fin: () => terminer(E().partie),
    rejouer: nouvellePartie,
    accueil() { E().partie = null; Appli.aller('accueil'); },
    'jeu-retour': () => retour(E().partie),
  };
  // Un pas en arrière quand on s'est trompé de bouton. Jamais avant la révélation une fois la note montrée.
  function retour(p) {
    const m = p.manche;
    if (p.ecran === 'theme') { if (p.rang) vers(p, 'theme', p.rang - 1); else vers(p, 'passe'); }
    else if (p.ecran === 'signal') vers(p, 'theme', R.NB_THEMES - 1);
    else if (p.ecran === 'proches') vers(p, 'exacts');
    else if (p.ecran === 'points') { m.gains = null; vers(p, m.exacts.length === R.devineurs(m).length ? 'exacts' : 'proches'); }
    else return false;
    return true;
  }

  Appli.jeu({
    id: 'note', nom: 'La note secrète', min: 4, max: 10, duree: '15 min',
    phrase: 'Un seul connaît la note, de 1 à 10. À vous de la deviner grâce à ses réponses.',
    reglages() {
      const r = preparer(), k = r.n * r.tours, oses = THEMES_NOTE.oses.length && E().ambiance === 'soiree';
      return ecran(`<div class="haut">${lien('retour', '‹ Retour')}<h2>${r.n} joueurs</h2></div>
        <div class="titre-jeu"><h1>La note secrète</h1><button class="aide" data-a="aide" aria-label="Les règles du jeu">?</button></div>
        <div class="miniature m-note plein"></div>
        <div class="params">
        ${ligne('Chacun fait deviner', `${r.tours} fois, soit ${k} manches`, `<span class="nums">${[1, 2, 3].map(n => num('tours', n, n === r.tours)).join('')}</span>`)}
        ${ligne('Durée', '', `<span class="valeur">${Math.round(k * 1.5)} à ${k * 2} min</span>`)}
        ${oses ? ligne('Thèmes osés', 'Des thèmes de sexe, entre adultes', '<span class="inter"></span>', `role="switch" aria-checked="${osesActifs()}" data-a="oses"`) : ''}
        </div>
        ${bouton('distribuer', 'C’est parti')}`);
    },
    ecran: p => ecrans[p.ecran](p),
    cle: p => `${p.numero}${p.ecran}${p.rang}${p.ecran === 'passe' && ui.mot ? 'vue' : ''}${p.ecran === 'theme' ? p.change || 0 : ''}`,
    panneaux: {
      aide() {
        const c = R.compterThemes(THEMES_NOTE, options());
        return `<h1>Comment on joue</h1><div class="regles">${etape(1, 'Une note en secret', 'Un seul joueur la voit, de 1 à 10.')}${etape(2, 'Trois thèmes', '« Un dessert » : il dit quelque chose qui vaut sa note, sans chiffre ni explication.')}${etape(3, 'À trois, les doigts', 'Tous les autres montrent leur note en même temps.')}${E().points ? etape(4, 'Des points', '3 pour la note exacte, 1 à 1 près. Plus on te trouve, plus tu marques, jusqu’à 3.') : ''}</div>
        <p class="centre">${c.reste ? `${c.reste === c.total ? c.total : `${c.reste} sur ${c.total}`} thèmes jamais joués` : `Vous avez joué les ${c.total} thèmes`}</p>${bouton('fermer', 'Compris')}`;
      },
      manote: () => `<h1>${nom(E().partie.manche.meneur)}, rien que pour toi</h1>${ui.mot ? carteNote(E().partie.manche.note) + bouton('fermer', 'Cacher') : bouton('voir', 'Voir ma note')}`,
      nuls: () => { const l = E().nulles.note || []; return `<h1>Un thème nul ?</h1><p>Touche ceux que vous ne voulez plus jamais voir.</p><div class="liste-regles">${E().partie.manche.themes.map((x, i) => `<button class="option carte ${l.includes(x) ? 'choisi' : ''}" aria-pressed="${l.includes(x)}" data-a="nul" data-v="${i}"><span><strong>${esc(x)}</strong></span>${l.includes(x) ? '<span class="vif">Écarté</span>' : ''}</button>`).join('')}</div>${bouton('fermer', 'C’est bon')}`; },
    },
    actions, retour,
    scores(p) { const x = { ...p.scores }; Object.entries((p.manche && p.manche.gains) || {}).forEach(([id, g]) => { x[id] = (x[id] || 0) + g; }); return x; },
    joueursChanges(p, ids) { R.changerJoueurs(p, ids); nouvelleManche(p); },
  });
})();
