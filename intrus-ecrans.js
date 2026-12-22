// L'intrus (Le Mot d'à côté) : les écrans. Les règles et les points sont dans intrus-regles.js.
'use strict';
(() => {
  const R = IntrusRegles, { ui, outils } = Appli, { esc, nom, av, grand, bouton, lien, liste, grille } = outils;
  const E = () => Appli.etat;
  const NOMS_TYPES = { proche: 'Un mot proche', sans: 'Aucun mot', melange: 'Un mélange', surprise: 'Surprise' };
  const s = n => (n > 1 ? 's' : '');

  // ---------- Partie et manches ----------
  const reglagesGardes = () => ({ type: 'proche', manches: 4, ...E().reglages.intrus });
  function preparer() {
    const n = Appli.presents().length;
    if (!ui.nb || ui.nbPour !== n) { ui.nb = R.nbParDefaut(n); ui.nbPour = n; }
    const g = reglagesGardes();
    return { n, nb: ui.nb, manches: g.manches, type: R.typesPermis(ui.nb).includes(g.type) ? g.type : 'proche' };
  }
  const nouvellePartie = () => Appli.lancerAvecScores(lancer);
  function lancer(scores) {
    const r = preparer();
    E().partie = { jeu: 'intrus', joueurs: Appli.presents(), nb: r.nb, type: r.type, manches: r.manches, points: E().points, numero: 0, scores: { ...scores }, cumul: Object.keys(scores).length > 0 };
    nouvelleManche(E().partie);
  }
  function nouvelleManche(p) {
    if (p.manche && p.manche.gains) Object.entries(p.manche.gains).forEach(([id, g]) => { p.scores[id] = (p.scores[id] || 0) + g; });
    const vues = E().vues.intrus = E().vues.intrus || {};
    const paire = R.choisirPaire(PAIRES_INTRUS, { ambiance: E().ambiance, vues, nulles: E().nulles.intrus });
    vues[paire.id] = Date.now();
    p.manche = R.creerManche({ joueurs: p.joueurs, nb: p.nb, type: p.type, paire, dernierPremier: p.manche && p.manche.premier });
    p.numero++; p.rang = 0; p.ecran = 'passe'; p.sel = []; ui.mot = false; ui.revoir = null;
    Appli.aller('jeu');
  }
  const vers = (p, ecran, sel = []) => { p.ecran = ecran; p.sel = sel; ui.mot = false; Appli.aller('jeu'); };
  const total = (p, id) => (p.scores[id] || 0) + ((p.manche.gains || {})[id] || 0);
  const annonce = p => (p.nb > 1 ? `${p.nb} intrus parmi vous` : '1 intrus parmi vous');

  // ---------- Morceaux ----------
  const haut = (titre, retour) => `<div class="haut">${retour ? lien('jeu-retour', '‹ Retour') : ''}<h2 style="flex:1">${titre}</h2>${lien('quitter', 'Quitter', 'discret')}</div>`;
  const tete = (h, p) => `<div class="tete"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  const ecran = (contenu, classe = '') => `<div class="ecran ${classe}">${contenu}</div>`;
  const file = ordre => `<div class="file" style="--l:${100 / (ordre.length <= 6 ? ordre.length : Math.ceil(ordre.length / 2))}%">${ordre.map(id => `<div>${av(id)}<span>${nom(id)}</span></div>`).join('')}</div>`;
  // Une personne : grand portrait. Plusieurs : une carte chacune.
  const portraits = (ids, detail, anneau) => (ids.length === 1 ? grand(ids[0], anneau ? 'anneau' : '')
    : `<div class="lignes plein">${ids.map(id => `<div class="duo carte"><span class="cadre">${av(id)}</span><span><strong>${nom(id)}</strong>${detail ? detail(id) : ''}</span></div>`).join('')}</div>`);
  const taille = (mot, max) => { const l = mot.length, long = Math.max(...mot.split(/\s/).map(x => x.length)); return `font-size:min(${Math.round(max * (l <= 11 ? 1 : l <= 20 ? .76 : .64))}px, ${Math.floor(150 / Math.max(long, 11) * max / 46)}vw)`; };

  function ecranPasse(id, sousTitre, dernier) {
    const m = E().partie.manche, mot = R.motDe(m, id);
    const carte = mot ? `<div class="secret carte"><span>Ton mot</span><strong style="${taille(mot, 46)}">${esc(mot)}</strong></div>`
      : `<div class="secret carte"><span>Tu n’as pas de mot</span><strong style="font-size:34px">Tu es l’intrus</strong><span>Leur mot a un rapport avec : <b class="vif">${esc(m.theme)}</b></span></div>`;
    return ecran(`${haut(sousTitre)}${`<h1 class="centre">Passe le téléphone<br>à ${nom(id)}</h1>`}${grand(id)}
      ${ui.mot ? carte : '<p class="centre">Vérifie que personne ne regarde.</p>'}
      ${ui.mot ? bouton('cacher', dernier) : bouton('voir', 'Voir mon mot')}`);
  }

  function ecranVote(p, final) {
    const n = p.nb, k = p.sel.length;
    const consigne = n === 1 ? 'À trois, pointez quelqu’un. Puis touchez la personne la plus pointée.'
      : `À trois, pointez chacun une personne. Puis touchez les ${n} plus pointées. Égalité pour la dernière place : laissez-la vide.`;
    return ecran(`${haut(final ? 'Vote final' : 'Premier vote', true)}${tete(final ? (n > 1 ? 'Qui sont les intrus ?' : 'Qui est l’intrus ?') : 'Qui vous semble louche ?', consigne)}
      ${grille(p.manche.joueurs, p.sel, 'pointer')}
      <div class="boutons">${bouton('ok-vote', k ? `Valider ${liste(p.sel)}` : 'Touchez la personne en tête', { off: !k })}${bouton('egalite', 'Égalité en tête', { second: 1 })}</div>`);
  }

  function ecranQuestion(p, cle) {
    const m = p.manche, intrus = R.intrusDe(m), k = p.sel.length, v = m.votes[cle];
    // Un seul intrus, en tête du vote : quelqu'un l'a forcément pointé.
    const manque = !k && intrus.length === 1 && v.enTete.includes(intrus[0]);
    const trois = intrus.length > 2, qui = trois ? 'un intrus' : intrus.map(nom).join(' ou ');
    return ecran(`${haut(`Points · ${cle === 'premier' ? 1 : 2} sur 2`, true)}${tete(`Qui avait pointé ${qui} ${cle === 'premier' ? 'au premier vote' : 'au vote final'} ?`, manque ? 'Touche au moins une personne : c’était le plus pointé.' : `${trois ? liste(intrus) + '. ' : ''}Touche tous ceux qui avaient trouvé.`)}
      ${grille(m.joueurs.filter(id => m.roles[id] === 'groupe'), p.sel, 'trouveur')}
      ${bouton('ok-question', k ? `Suite · ${k} personne${s(k)}` : 'Personne n’avait trouvé', { off: manque })}`);
  }

  const sortie = (m, id) => {
    const a = m.votes.premier.enTete.includes(id), b = m.votes.final.enTete.includes(id);
    return !a && !b ? 's’en sort aux deux votes' : a && !b ? 's’en sort au vote final' : !a ? 's’en sort au premier vote, pas au final' : 'ne s’en sort à aucun vote';
  };
  const devinette = (m, id) => (R.peuventDeviner(m).includes(id) ? (m.devine.includes(id) ? ', mais a trouvé votre mot' : ', et n’a pas trouvé votre mot') : '');
  const finDeManche = p => (p.points ? bouton('compter', 'Compter les points')
    : `<div class="boutons">${p.numero < p.manches ? bouton('suivante', 'Manche suivante') : bouton('rejouer', 'Rejouer')}${bouton('accueil', p.numero < p.manches ? 'Arrêter là' : 'Retour à l’accueil', { second: 1 })}</div>`);

  const ecrans = {
    passe(p) {
      const k = p.manche.joueurs.length, id = p.manche.joueurs[p.rang];
      return ecranPasse(id, `Manche ${p.numero} sur ${p.manches} · Joueur ${p.rang + 1} sur ${k}`, p.rang + 1 < k ? 'Cacher et passer' : 'Cacher, tout le monde a vu');
    },
    tour1(p) {
      return ecran(`${haut(`Manche ${p.numero} sur ${p.manches} · Tour 1`)}${tete(`Un indice chacun,<br>${nom(p.manche.premier)} commence`)}
        ${grand(p.manche.premier)}<p>Un mot ou une phrase courte. Assez clair pour ceux qui ont ton mot, pas trop pour l’intrus.</p>
        ${file(R.ordreDepuis(p.manche.joueurs, p.manche.premier))}
        <div class="haut"><span class="vif">${annonce(p)}</span>${lien('oubli', 'Revoir mon mot', 'discret')}</div>${bouton('vote1', 'Passer au premier vote')}`);
    },
    vote1: p => ecranVote(p, false),
    tour2(p) {
      const v = p.manche.votes.premier.enTete, un = v[0] || p.manche.premier;
      const titre = !v.length ? `Égalité !<br>${nom(un)} recommence` : v.length === 1 ? `${nom(un)}, tout le monde te regarde` : `${liste(v)}, tout le monde vous regarde`;
      return ecran(`${haut(`Manche ${p.numero} sur ${p.manches} · Tour 2`, true)}${tete(titre)}${portraits(v.length ? v : [un], null, v.length)}
        <p>${nom(un)} parle en premier. Un nouvel indice chacun, puis on débat.</p>${file(R.ordreDepuis(p.manche.joueurs, un))}
        <div class="haut"><span class="vif">Rien n’est encore révélé</span>${lien('oubli', 'Revoir mon mot', 'discret')}</div>${bouton('vote2', 'Passer au vote final')}`);
    },
    vote2: p => ecranVote(p, true),
    devine(p) {
      const d = R.peuventDeviner(p.manche), un = d.length === 1;
      if (un) return ecran(`${haut('Dernière chance')}${tete(`${nom(d[0])}, quel était leur mot ?`, 'Tu étais l’intrus sans mot. Un seul essai, à voix haute.')}${grand(d[0], 'anneau')}
        <div class="secret carte"><span>Un rapport avec</span><strong style="font-size:30px">${esc(p.manche.theme)}</strong></div>
        <div class="boutons">${bouton('trouve', 'C’est trouvé')}${bouton('rate', 'C’est raté', { second: 1 })}</div>`, 'revele');
      return ecran(`${haut('Dernière chance')}${tete(`${liste(d)}, quel était leur mot ?`, 'Vous étiez les intrus sans mot. À trois, dites-le en même temps. Puis touchez ceux qui ont trouvé.')}
        ${grille(d, p.sel, 'trouveur')}${bouton('ok-devine', p.sel.length ? `Valider ${liste(p.sel)}` : 'Personne n’a trouvé')}`);
    },
    revele(p) {
      const m = p.manche, intrus = R.intrusDe(m), un = intrus.length === 1, id = intrus[0], nulle = (E().nulles.intrus || []).includes(m.paireId);
      const mot = (t, x, on) => `<div class="secret carte ${on ? 'choisi' : ''}"><span>${t}</span><strong style="${taille(x, un ? 27 : 32)}">${esc(x)}</strong></div>`;
      const corps = un ? `${grand(id)}<div class="mots">${mot('Le groupe', m.motGroupe)}${mot('L’intrus', R.motDe(m, id) || 'Aucun mot', 1)}</div><p class="centre">${nom(id)} ${sortie(m, id)}${devinette(m, id)}.</p>`
        : `${portraits(intrus, i => `<span class="vif">${esc(R.motDe(m, i) || 'Aucun mot')}</span><small>${(t => t[0].toUpperCase() + t.slice(1))(sortie(m, i) + devinette(m, i))}</small>`)}${mot('Le mot du groupe', m.motGroupe)}`;
      return ecran(`${haut('Révélation')}${tete(un ? `L’intrus,<br>c’était ${nom(id)} !` : `Les intrus,<br>c’étaient ${liste(intrus)} !`)}${corps}
        <div class="centre">${lien('nulle', nulle ? 'C’est noté, elle ne reviendra plus · Annuler' : 'Paire nulle ? Ne plus la jouer', 'discret')}</div>${finDeManche(p)}`, 'revele');
    },
    q1: p => ecranQuestion(p, 'premier'),
    q2: p => ecranQuestion(p, 'final'),
    points(p) {
      const g = p.manche.gains, tri = p.manche.joueurs.slice().sort((a, b) => total(p, b) - total(p, a) || g[b] - g[a]);
      const max = total(p, tri[0]), tetes = tri.filter(id => total(p, id) === max), encore = p.numero < p.manches;
      return ecran(`${haut(`Manche ${p.numero} sur ${p.manches}`, true)}${tete(tetes.length > 2 ? `Égalité à ${tetes.length} en tête` : `${liste(tetes)} en tête`)}
        <div class="lignes plein">${tri.map(id => `<div class="ligne carte ${tetes.includes(id) ? 'choisi' : ''}"><span class="cadre">${av(id)}</span><strong>${nom(id)}</strong><span class="gain">${g[id] ? '+' + g[id] : ''}</span><span class="total">${total(p, id)}</span></div>`).join('')}</div>
        ${encore ? `<div class="centre">${lien('changer', 'Quelqu’un arrive ou s’en va ?', 'discret')}</div>` : ''}
        <div class="boutons">${encore ? bouton('suivante', 'Manche suivante') + bouton('fin', 'Arrêter là', { second: 1 }) : bouton('fin', 'Voir qui gagne')}</div>`);
    },
    fin(p) {
      const tous = Object.keys(p.scores).sort((a, b) => p.scores[b] - p.scores[a]), max = p.scores[tous[0]];
      const g = tous.filter(id => p.scores[id] === max), autres = tous.slice(g.length, g.length + 3), pts = n => `${n} point${s(n)}`;
      const montres = g.slice(0, 3);
      return ecran(`<div class="haut"><h2>Fin de la partie</h2></div>${tete(p.cumul ? (g.length <= 3 ? `${liste(g)} en tête de la soirée !` : `Égalité à ${g.length} en tête !`) : g.length === 1 ? `${nom(g[0])} gagne la partie !` : g.length <= 3 ? `${liste(g)} gagnent !` : `Égalité à ${g.length} !`)}
        ${portraits(montres, () => `<span class="vif">${pts(max)}</span>`, 1)}${g.length === 1 ? `<strong class="centre" style="font-size:24px;font-weight:600">${pts(max)}</strong>` : ''}
        ${autres.length ? `<div class="suivants">${autres.map(id => `<div class="carte">${av(id)}<strong>${nom(id)}</strong>${pts(p.scores[id])}</div>`).join('')}</div>` : ''}
        <div class="boutons">${bouton('rejouer', 'Rejouer')}${bouton('accueil', 'Retour à l’accueil', { second: 1 })}</div>`, 'revele');
    },
  };

  const actions = {
    // Réglages
    nb(v) { ui.nb = Number(v); Appli.afficher(); },
    type(v) { E().reglages.intrus = { ...reglagesGardes(), type: v }; Appli.sauver(); Appli.afficher(); },
    manches(v) { E().reglages.intrus = { ...reglagesGardes(), manches: Number(v) }; Appli.sauver(); Appli.afficher(); },
    distribuer: nouvellePartie,
    // Mots
    voir() { ui.mot = true; Appli.afficher(); },
    cacher() {
      const p = E().partie; ui.mot = false;
      if (ui.revoir) { ui.revoir = null; return Appli.afficher(); }
      if (p.rang + 1 < p.manche.joueurs.length) { p.rang++; Appli.aller('jeu'); } else vers(p, 'tour1');
    },
    oubli() { ui.panneau = 'oubli'; Appli.afficher(); },
    revoir(id) { ui.panneau = null; ui.mot = false; ui.revoir = id; Appli.afficher(); },
    // Votes
    vote1: () => vers(E().partie, 'vote1'),
    vote2: () => vers(E().partie, 'vote2'),
    pointer(id) {
      const p = E().partie;
      p.sel = p.sel.includes(id) ? p.sel.filter(x => x !== id) : p.sel.concat(id).slice(-p.nb);
      Appli.sauver(); Appli.afficher();
    },
    'ok-vote': () => voter(E().partie.sel),
    egalite: () => voter([]),
    trouve() { const m = E().partie.manche; m.devine = R.peuventDeviner(m); vers(E().partie, 'revele'); },
    rate() { E().partie.manche.devine = []; vers(E().partie, 'revele'); },
    'ok-devine'() { E().partie.manche.devine = E().partie.sel; vers(E().partie, 'revele'); },
    nulle() {
      const id = E().partie.manche.paireId, l = E().nulles.intrus || [];
      E().nulles.intrus = l.includes(id) ? l.filter(x => x !== id) : l.concat(id); Appli.sauver(); Appli.afficher();
    },
    // Points
    compter: () => vers(E().partie, 'q1', E().partie.manche.votes.premier.trouveurs || []),
    trouveur(id) { const p = E().partie; p.sel = p.sel.includes(id) ? p.sel.filter(x => x !== id) : p.sel.concat(id); Appli.sauver(); Appli.afficher(); },
    'ok-question'() {
      const p = E().partie, m = p.manche;
      if (p.ecran === 'q1') { m.votes.premier.trouveurs = p.sel; return vers(p, 'q2', m.votes.final.trouveurs || []); }
      m.votes.final.trouveurs = p.sel; m.gains = R.calculerPoints(m); vers(p, 'points');
    },
    suivante: () => nouvelleManche(E().partie),
    changer: () => Appli.changerJoueurs(),
    fin() { const p = E().partie; Object.entries(p.manche.gains).forEach(([id, g]) => { p.scores[id] = (p.scores[id] || 0) + g; }); p.manche.gains = null; Appli.garderScores(p.scores); vers(p, 'fin'); },
    rejouer: nouvellePartie,
    accueil() { E().partie = null; Appli.aller('accueil'); },
    'jeu-retour': () => retour(E().partie),
  };
  function voter(enTete) {
    const p = E().partie, m = p.manche, final = p.ecran === 'vote2';
    m.votes[final ? 'final' : 'premier'] = { enTete: enTete.slice(), trouveurs: null };
    vers(p, !final ? 'tour2' : R.peuventDeviner(m).length ? 'devine' : 'revele');
  }
  // Un pas en arrière quand on s'est trompé de bouton. Jamais après la révélation, ni pendant la distribution.
  function retour(p) {
    if (ui.revoir) { ui.revoir = null; ui.mot = false; Appli.afficher(); return true; }
    const m = p.manche;
    if (p.ecran === 'vote1') vers(p, 'tour1');
    else if (p.ecran === 'tour2') vers(p, 'vote1', m.votes.premier.enTete);
    else if (p.ecran === 'vote2') vers(p, 'tour2');
    else if (p.ecran === 'q1') vers(p, 'revele');
    else if (p.ecran === 'q2') vers(p, 'q1', m.votes.premier.trouveurs);
    else if (p.ecran === 'points') { m.gains = null; vers(p, 'q2', m.votes.final.trouveurs); }
    else return false;
    return true;
  }

  Appli.jeu({
    id: 'intrus', nom: 'Le Mot d’à côté', min: 4, max: 10, duree: '15 min',
    phrase: 'Vous avez tous le même mot, sauf un. Trouvez l’intrus avant qu’il ne vous échappe.',
    reglages() {
      const r = preparer(), max = R.nbMax(r.n), pill = (a, v, t, on, off) => `<button class="pill ${on ? 'pris' : ''}" aria-pressed="${!!on}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${t}</button>`;
      const nbs = [1, 2].concat(max > 2 ? 3 : []), types = R.typesPermis(r.nb), pl = r.nb > 1;
      const sauf = { proche: pl ? 'les intrus, qui ont un mot proche et ne le savent pas' : 'l’intrus, qui a un mot proche et ne le sait pas', sans: pl ? 'les intrus, qui n’en ont pas et doivent bluffer' : 'l’intrus, qui n’en a pas et doit bluffer', melange: 'les intrus : mot proche pour l’un, aucun mot pour l’autre', surprise: 'les intrus. Mot proche ou aucun mot, mystère' }[r.type];
      const regle = (n, t, d) => `<div class="regle carte"><b>${n}</b><span><strong>${t}</strong><span>${d}</span></span></div>`;
      return ecran(`<div class="haut">${lien('retour', '‹ Retour')}<h2>${r.n} joueurs</h2></div>${tete('Le Mot d’à côté')}
        <div class="regles plein">${regle(1, 'Un mot en secret', `Tout le monde a le même, sauf ${sauf}.`)}${regle(2, 'Deux tours, deux votes', 'Un indice chacun, on vote, encore un indice, vote final.')}${E().points ? regle(3, 'Des points', `Trouver l’intrus tôt rapporte plus. L’intrus marque s’il s’en sort.`) : regle(3, 'La révélation', 'On découvre l’intrus et les deux mots à la fin.')}</div>
        <div class="choix"><h2>Combien d’intrus ?</h2><div class="pills">${nbs.map(n => pill('nb', n, n > max ? `${n}, dès 7 joueurs` : `${n} intrus`, n === r.nb, n > max)).join('')}</div></div>
        <div class="choix"><h2>${pl ? 'Les intrus reçoivent' : 'L’intrus reçoit'}</h2><div class="pills ${types.length > 2 ? 'quatre' : ''}">${types.map(t => pill('type', t, NOMS_TYPES[t], t === r.type)).join('')}</div></div>
        <div class="choix"><h2>Nombre de manches</h2><div class="pills">${[2, 3, 4, 5].map(n => pill('manches', n, n, n === r.manches)).join('')}</div></div>
        ${bouton('distribuer', 'Distribuer les mots')}`);
    },
    ecran: p => (ui.revoir ? ecranPasse(ui.revoir, 'Revoir mon mot', 'Cacher et reprendre') : ecrans[p.ecran](p)),
    cle: p => p.numero + p.ecran + p.rang + (ui.revoir || ''),
    panneaux: { oubli: () => `<h1>Qui a oublié son mot ?</h1>${grille(E().partie.manche.joueurs, [], 'revoir').replace(' plein"', '"')}${bouton('fermer', 'Personne', { second: 1 })}` },
    actions, retour,
    // Points acquis : manches finies, plus celle qui vient d'être comptée.
    scores(p) { const s = { ...p.scores }; Object.entries((p.manche && p.manche.gains) || {}).forEach(([id, g]) => { s[id] = (s[id] || 0) + g; }); return s; },
    joueursChanges(p, ids) {
      p.joueurs = ids; p.nb = Math.min(p.nb, R.nbMax(ids.length));
      if (!R.typesPermis(p.nb).includes(p.type)) p.type = 'proche';
      nouvelleManche(p);
    },
  });
})();
