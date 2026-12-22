// Le jeu « L'imposteur » (id « intrus » dans le code) : les écrans. Les règles et les points sont dans intrus-regles.js.
'use strict';
(() => {
  const R = IntrusRegles, { ui, outils } = Appli, { esc, nom, av, grand, bouton, lien, liste, grille } = outils;
  const E = () => Appli.etat;
  const NOMS_TYPES = { proche: 'Un mot proche', sans: 'Aucun mot', melange: 'Un mélange', surprise: 'Surprise' };
  const s = n => (n > 1 ? 's' : '');

  // ---------- Partie et manches ----------
  const reglagesGardes = () => ({ type: 'proche', manches: 4, mode: 'classique', regle: null, exclues: [], ...E().reglages.intrus });
  const garder = x => { E().reglages.intrus = { ...reglagesGardes(), ...x }; Appli.sauver(); Appli.afficher(); };
  // Pourquoi une règle est grisée, en clair. Vide si elle est jouable.
  const raison = (id, n, nb) => (TEXTES_EN_ATTENTE.includes(id) ? 'Bientôt' : { un: '1 seul imposteur', cinq: 'Dès 5 joueurs' }[R.blocage(id, { n, nb })] || '');
  const jouables = (n, nb, exclues = []) => R.REGLES.filter(id => !raison(id, n, nb) && !exclues.includes(id));
  const paires = () => ({ ambiance: E().ambiance, osees: !!E().osees, vues: E().vues.intrus || {}, nulles: E().nulles.intrus || [] });
  function preparer() {
    const n = Appli.presents().length;
    if (!ui.nb || ui.nbPour !== n) { ui.nb = R.nbParDefaut(n); ui.nbPour = n; }
    const g = reglagesGardes();
    return { n, nb: ui.nb, manches: g.manches, type: R.typesPermis(ui.nb).includes(g.type) ? g.type : 'proche', mode: g.mode === 'choisie' && !g.regle ? 'classique' : g.mode, regle: g.regle, exclues: g.exclues };
  }
  const nouvellePartie = () => Appli.lancerAvecScores(lancer);
  // Toutes les paires ont été jouées : on le dit avant de les remettre en jeu.
  function avecPaires(suite) {
    if (R.compterPaires(PAIRES_INTRUS, paires()).reste) return suite();
    ui.apresPaires = suite; ui.panneau = 'epuise'; Appli.afficher();
  }
  const lancer = scores => avecPaires(() => {
    const r = preparer();
    E().partie = { jeu: 'intrus', joueurs: Appli.presents(), nb: r.nb, type: r.type, manches: r.manches, points: E().points, numero: 0, scores: { ...scores }, cumul: Object.keys(scores).length > 0, mode: r.mode, regle: r.regle, exclues: r.exclues };
    nouvelleManche(E().partie);
  });
  // La règle de cette manche. Si elle n'est plus jouable (quelqu'un est parti), on joue en classique et on le dit.
  function regleSuivante(p) {
    const n = p.joueurs.length;
    if (p.mode === 'surprise') { const x = R.tirerRegle(jouables(n, p.nb, p.exclues), p.manche && p.manche.regle); if (!x) Appli.message('Aucune règle possible à ce nombre : manche classique.'); return x; }
    if (p.mode !== 'choisie') return null;
    if (!raison(p.regle, n, p.nb)) return p.regle;
    Appli.message(`${REGLES_PLUS[p.regle].nom} n’est plus possible à ce nombre : manche classique.`); return null;
  }
  function nouvelleManche(p) {
    if (p.manche && p.manche.gains) Object.entries(p.manche.gains).forEach(([id, g]) => { p.scores[id] = (p.scores[id] || 0) + g; });
    const vues = E().vues.intrus = E().vues.intrus || {}, avant = p.manche && p.manche.regle, regle = regleSuivante(p);
    const paire = R.choisirPaire({ mission: 0, doigts: 1 }[regle] === undefined ? PAIRES_INTRUS : PAIRES_INTRUS.filter(x => (TEXTES_INTRUS[x.id] || [])[{ mission: 0, doigts: 1 }[regle]]), paires());
    vues[paire.id] = Date.now();
    p.manche = R.creerManche({ joueurs: p.joueurs, nb: p.nb, type: p.type, paire, dernierPremier: p.manche && p.manche.premier, regle, textes: TEXTES_INTRUS[paire.id] });
    // La règle est annoncée avant les mots : à chaque manche en surprise, une seule fois si on l'a choisie.
    p.numero++; p.rang = 0; p.ecran = regle && (p.mode === 'surprise' || regle !== avant) ? 'regle' : 'passe'; p.sel = []; ui.mot = false; ui.revoir = null;
    Appli.aller('jeu');
  }
  const vers = (p, ecran, sel = []) => { p.ecran = ecran; p.sel = sel; ui.mot = false; Appli.aller('jeu'); };
  const total = (p, id) => (p.scores[id] || 0) + ((p.manche.gains || {})[id] || 0);
  const annonce = p => (p.manche.regle === 'moitie' ? 'Deux camps, pas d’imposteur' : p.manche.regle === 'personne' ? 'Peut-être un imposteur' : p.nb > 1 ? `${p.nb} imposteurs parmi vous` : '1 imposteur parmi vous');

  // ---------- Morceaux ----------
  const haut = (titre, retour) => `<div class="haut">${retour ? lien('jeu-retour', '‹ Retour') : ''}<h2 style="flex:1">${titre}</h2>${lien('quitter', 'Quitter', 'discret')}</div>`;
  const tete = (h, p) => `<div class="tete"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  const ecran = (contenu, classe = '') => `<div class="ecran ${classe}">${contenu}</div>`;
  const file = ordre => `<div class="file" style="--l:${100 / (ordre.length <= 6 ? ordre.length : Math.ceil(ordre.length / 2))}%">${ordre.map(id => `<div>${av(id)}<span>${nom(id)}</span></div>`).join('')}</div>`;
  // Une personne : grand portrait. Plusieurs : une carte chacune.
  const portraits = (ids, detail, anneau) => (ids.length === 1 ? grand(ids[0], anneau ? 'anneau' : '')
    : `<div class="lignes plein">${ids.map(id => `<div class="duo carte"><span class="cadre">${av(id)}</span><span><strong>${nom(id)}</strong>${detail ? detail(id) : ''}</span></div>`).join('')}</div>`);
  const taille = (mot, max) => { const l = mot.length, long = Math.max(...mot.split(/\s/).map(x => x.length)); return `font-size:min(${Math.round(max * (l <= 11 ? 1 : l <= 20 ? .76 : .64))}px, ${Math.floor(150 / Math.max(long, 11) * max / 46)}vw)`; };

  // Deux cartes côte à côte à la révélation : le mot le plus long doit tenir dans une demi-largeur.
  const tailleDuo = mot => `font-size:min(27px, ${Math.floor(560 / Math.max(...mot.split(/[\s-]/).map(x => x.length))) / 10}vw)`;

  const etape = (n, titre, texte) => `<div class="regle carte">${n ? `<b>${n}</b>` : ''}<span><strong>${titre}</strong><span>${texte}</span></span></div>`;
  const etapesRegle = (id, points) => { const x = REGLES_PLUS[id]; return `<div class="regles grandes plein">${x.etapes.concat([[points ? 'Les points' : 'À la fin', points ? x.points : x.sinon]]).map(([a, b], i) => etape(i + 1, a, b)).join('')}</div>`; };
  // Tout le monde ensemble, quand il n'y a personne à montrer du doigt.
  const tableau = ids => grille(ids, [], '').replace(/<button/g, '<div').replace(/<\/button/g, '</div').replace(/ aria-pressed="false" data-a="" data-v="[^"]*"/g, '');

  // Le rôle secret, sous le mot. Les autres voient une ligne aussi, pour que personne ne se trahisse en lisant.
  function secret(m, id) {
    if (!['complice', 'piste', 'mission'].includes(m.regle)) return '';
    const bloc = (t, d) => `<div class="role carte choisi"><strong>${t}</strong><span>${d}</span></div>`;
    if (id !== m.agent) return `<div class="role carte"><strong>${m.roles[id] === 'sans' && m.regle === 'complice' ? 'Quelqu’un te protège' : 'Rien d’autre pour toi'}</strong><span>${m.roles[id] === 'sans' && m.regle === 'complice' ? 'Un complice sait que c’est toi.' : { complice: 'Quelqu’un connaît l’imposteur et va le protéger.', piste: 'Quelqu’un va faire exprès d’avoir l’air louche.', mission: 'Fais attention à ce qu’on essaie de te faire dire.' }[m.regle]}</span></div>`;
    if (m.regle === 'complice') { const x = R.intrusDe(m)[0]; return bloc('Tu es le complice', `L’imposteur, c’est <b class="vif">${nom(x)}</b>. Protège-le sans te faire repérer.`); }
    if (m.regle === 'piste') return bloc('Tu es la fausse piste', `Tu as le bon mot. Fais-toi accuser à la place ${p1(m) ? 'des imposteurs' : 'de l’imposteur'}.`);
    return bloc(`Fais dire « ${esc(m.motMission)} »`, 'À quelqu’un d’autre, pendant le débat, sans dire ce mot toi-même. Dès que c’est fait, annonce-le.');
  }
  const p1 = m => R.intrusDe(m).length > 1;

  function ecranPasse(id, sousTitre, dernier) {
    const m = E().partie.manche, mot = R.motDe(m, id);
    const carte = mot ? `<div class="secret carte"><span>Ton mot</span><strong style="${taille(mot, 46)}">${esc(mot)}</strong></div>`
      : `<div class="secret carte"><span>Tu n’as pas de mot</span><strong style="font-size:34px">Tu es l’imposteur</strong><span>Leur mot a un rapport avec : <b class="vif">${esc(m.theme)}</b></span></div>`;
    return ecran(`${haut(sousTitre)}${`<h1 class="centre">Passe le téléphone<br>à ${nom(id)}</h1>`}${grand(id)}
      ${ui.mot ? carte + secret(m, id) : '<p class="centre">Vérifie que personne ne regarde.</p>'}
      ${ui.mot ? bouton('cacher', dernier) : bouton('voir', 'Voir mon mot')}`);
  }

  function ecranVote(p, final) {
    const n = p.nb, k = p.sel.length, m = p.manche, poing = m.regle === 'personne';
    if (m.regle === 'moitie') return ecran(`${haut(final ? 'Vote final' : 'Premier vote', true)}${tete('Qui a le même mot que toi ?', 'À trois, pointez chacun quelqu’un de votre camp. Retiens qui tu as pointé, on le demandera à la fin.')}
      ${tableau(m.joueurs)}${bouton('egalite', 'C’est fait')}`);
    const consigne = poing ? 'À trois, pointez quelqu’un, ou levez le poing pour dire « personne ». Puis touchez ce qui arrive en tête.' : n === 1 ? 'À trois, pointez quelqu’un. Puis touchez la personne la plus pointée.'
      : `À trois, pointez chacun une personne. Puis touchez les ${n} plus pointées. Égalité pour la dernière place : laissez-la vide.`;
    return ecran(`${haut(final ? 'Vote final' : 'Premier vote', true)}${tete(final ? (n > 1 ? 'Qui sont les imposteurs ?' : 'Qui est l’imposteur ?') : 'Qui vous semble louche ?', consigne)}
      ${grille(p.manche.joueurs, p.sel, 'pointer')}${poing ? `<button class="pill ${p.sel.includes(R.PERSONNE) ? 'pris' : ''}" aria-pressed="${p.sel.includes(R.PERSONNE)}" data-a="pointer" data-v="${R.PERSONNE}">Personne, les poings en tête</button>` : ''}
      <div class="boutons">${bouton('ok-vote', k ? `Valider ${p.sel[0] === R.PERSONNE ? '« personne »' : liste(p.sel)}` : 'Touchez la personne en tête', { off: !k })}${bouton('egalite', 'Égalité en tête', { second: 1 })}</div>`);
  }

  function ecranQuestion(p, cle) {
    const m = p.manche, intrus = R.intrusDe(m), k = p.sel.length, v = m.votes[cle], qs = R.questions(m), rang = `Points · ${qs.indexOf(cle) + 1} sur ${qs.length}`, quand = cle === 'premier' ? 'au premier vote' : m.duel ? 'au duel' : 'au vote final';
    if (!intrus.length) {
      const poing = m.regle === 'personne', rien = poing && !k && v.enTete.includes(R.PERSONNE);
      return ecran(`${haut(rang, true)}${tete(`Qui avait ${poing ? 'levé le poing' : 'pointé son camp'} ${quand} ?`, rien ? 'Touche au moins une personne : les poings étaient en tête.' : poing ? 'Touche tous ceux qui avaient dit « personne ».' : `${['groupe', 'autre'].map(c => `${esc(R.motDe(m, R.campDe(m, c)[0]))} : ${liste(R.campDe(m, c))}.`).join(' ')}`)}
        ${grille(m.joueurs, p.sel, 'trouveur')}${bouton('ok-question', k ? `Suite · ${k} personne${s(k)}` : poing ? 'Personne ne l’avait levé' : 'Personne n’avait trouvé', { off: rien })}`);
    }
    // Un seul imposteur, en tête du vote : quelqu'un l'a forcément pointé.
    const manque = !k && intrus.length === 1 && v.enTete.includes(intrus[0]);
    const trois = intrus.length > 2, qui = trois ? 'un imposteur' : intrus.map(nom).join(' ou ');
    return ecran(`${haut(rang, true)}${tete(`Qui avait pointé ${qui} ${quand} ?`, manque ? 'Touche au moins une personne : c’était le plus pointé.' : `${trois ? liste(intrus) + '. ' : ''}Touche tous ceux qui avaient trouvé.`)}
      ${grille(R.chercheurs(m), p.sel, 'trouveur')}
      ${bouton('ok-question', k ? `Suite · ${k} personne${s(k)}` : 'Personne n’avait trouvé', { off: manque })}`);
  }

  const sortie = (m, id) => {
    const a = m.votes.premier.enTete.includes(id), b = m.votes.final.enTete.includes(id);
    return !a && !b ? 's’en sort aux deux votes' : a && !b ? (m.duel ? 's’en sort au duel' : 's’en sort au vote final') : !a ? `s’en sort au premier vote, pas au ${m.duel ? 'duel' : 'final'}` : 'ne s’en sort à aucun vote';
  };
  const devinette = (m, id) => (R.peuventDeviner(m).includes(id) ? (m.devine.includes(id) ? ', mais a trouvé votre mot' : ', et n’a pas trouvé votre mot') : '');
  const lienNulle = m => { const nulle = (E().nulles.intrus || []).includes(m.paireId); return `<div class="centre">${lien('nulle', nulle ? 'C’est noté, elle ne reviendra plus · Annuler' : 'Paire nulle ? Ne plus la jouer', 'discret')}</div>`; };
  const roleRevele = m => (m.agent ? `<p class="centre">${{ complice: `<b class="vif">${nom(m.agent)}</b> était complice.`, piste: `<b class="vif">${nom(m.agent)}</b> jouait la fausse piste.`, mission: `<b class="vif">${nom(m.agent)}</b> devait vous faire dire « ${esc(m.motMission)} » : ${m.reussie ? 'réussi' : 'raté'}.` }[m.regle]}</p>` : '');
  const finDeManche = p => (p.points ? bouton('compter', 'Compter les points')
    : `<div class="boutons">${p.numero < p.manches ? bouton('suivante', 'Manche suivante') : bouton('rejouer', 'Rejouer')}${bouton('accueil', p.numero < p.manches ? 'Arrêter là' : 'Retour à l’accueil', { second: 1 })}</div>`);

  const ecrans = {
    regle(p) {
      const x = REGLES_PLUS[p.manche.regle];
      return ecran(`${haut(`Manche ${p.numero} sur ${p.manches}${p.mode === 'surprise' ? ' · Règle surprise' : ''}`)}${tete(x.nom, x.phrase)}${etapesRegle(p.manche.regle, p.points)}${bouton('annoncee', 'Distribuer les mots')}`);
    },
    passe(p) {
      const k = p.manche.joueurs.length, id = p.manche.joueurs[p.rang];
      return ecranPasse(id, `Manche ${p.numero} sur ${p.manches} · Joueur ${p.rang + 1} sur ${k}`, p.rang + 1 < k ? 'Cacher et passer' : 'Cacher, tout le monde a vu');
    },
    tour1(p) {
      return ecran(`${haut(`Manche ${p.numero} sur ${p.manches} · Tour 1`)}${tete(`Un indice chacun,<br>${nom(p.manche.premier)} commence`)}
        ${grand(p.manche.premier)}<p>${p.manche.regle ? REGLES_PLUS[p.manche.regle].tour1 : 'Un mot ou une phrase courte. Assez clair pour ceux qui ont ton mot, pas trop pour l’imposteur.'}</p>
        ${file(R.ordreDepuis(p.manche.joueurs, p.manche.premier))}
        <div class="haut"><span class="vif">${annonce(p)}</span>${lien('oubli', 'Revoir mon mot', 'discret')}</div>${bouton('vote1', 'Passer au premier vote')}`);
    },
    vote1: p => ecranVote(p, false),
    tour2(p) {
      const m = p.manche, tous = m.votes.premier.enTete, v = tous.filter(id => id !== R.PERSONNE), un = v[0] || m.premier, moitie = m.regle === 'moitie';
      const bas = (gauche, texte) => `<div class="haut"><span class="vif">${gauche}</span>${lien('oubli', 'Revoir mon mot', 'discret')}</div>${m.regle === 'mission' && m.reussie === null ? `<div class="boutons">${bouton('mission', 'Ma mission est réussie !', { second: 1 })}${bouton('vote2', 'Passer au vote final')}</div>` : bouton('vote2', texte || 'Passer au vote final')}`, sousPression = v.length ? `${liste(v)} sous surveillance` : 'Rien n’est encore révélé';
      if (m.regle === 'doigts') return ecran(`${haut(`Manche ${p.numero} sur ${p.manches} · Les cinq doigts`, true)}${tete('Une question,<br>cinq doigts', 'Pense à ton mot. À trois, montrez tous de 1 à 5 doigts.')}
        <div class="secret carte plein"><strong style="font-size:clamp(22px, 7vw, 30px);line-height:1.2">${esc(m.question[0])}</strong></div>
        <div class="mots doigts">${[[1, m.question[1]], [5, m.question[2]]].map(([n, x]) => `<div class="secret carte"><b>${n}</b><span>${esc(x)}</span></div>`).join('')}</div>
        <p>Les deux réponses les plus éloignées s’expliquent, puis on débat.</p>${bas(sousPression)}`);
      if (m.regle === 'avocat') { const o = R.ordreDepuis(m.joueurs, un);
        return ecran(`${haut(`Manche ${p.numero} sur ${p.manches} · L’avocat`, true)}${tete(`${nom(un)}, à toi<br>de plaider`, 'Explique l’indice de l’autre comme si c’était le tien, en partant de ton mot. Puis au suivant, et on débat.')}
        <div class="plaidoiries plein">${o.map((id, i) => { const c = o[(i + 1) % o.length]; return `<div class="carte">${av(id)}<span><b>${nom(id)}</b><i> explique l’indice de </i><b>${nom(c)}</b></span>${av(c)}</div>`; }).join('')}</div>${bas(sousPression)}`); }
      const titre = moitie ? `Encore un indice,<br>${nom(un)} recommence` : tous.includes(R.PERSONNE) ? `« Personne » en tête,<br>${nom(un)} recommence` : !v.length ? `Égalité !<br>${nom(un)} recommence` : v.length === 1 ? `${nom(un)}, tout le monde te regarde` : `${liste(v)}, tout le monde vous regarde`;
      return ecran(`${haut(`Manche ${p.numero} sur ${p.manches} · Tour 2`, true)}${tete(titre)}${portraits(v.length ? v : [un], null, v.length)}
        <p>${nom(un)} parle en premier. Un nouvel indice chacun, puis on débat.</p>${file(R.ordreDepuis(p.manche.joueurs, un))}
        ${bas(m.reussie ? `Mission réussie pour ${nom(m.agent)}` : m.reussie === false ? `Mission ratée pour ${nom(m.agent)}` : 'Rien n’est encore révélé', m.regle === 'duel' ? 'Passer au duel' : '')}`);
    },
    // Le duel. En cas d'égalité au premier vote, c'est celui qui a commencé la manche qui choisit.
    duel1(p) {
      const v = p.manche.votes.premier.enTete[0], un = v || p.manche.premier;
      return ecran(`${haut('Le duel', true)}${tete(`${nom(un)}, qui affrontes-tu ?`, v ? 'Tu es la personne la plus pointée. Choisis celle que tu trouves la plus louche.' : 'Égalité au premier vote : c’est toi qui lances le duel, puisque tu as commencé.')}
        ${grille(p.manche.joueurs.filter(id => id !== un), p.sel, 'adversaire')}${bouton('ok-duel', p.sel.length ? `${nom(un)} contre ${nom(p.sel[0])}` : 'Choisis ton adversaire', { off: !p.sel.length })}`);
    },
    duel2(p) {
      const d = p.manche.duel, k = p.sel.length;
      return ecran(`${haut('Le duel', true)}${tete(`${nom(d[0])} contre ${nom(d[1])}`, 'Une phrase chacun pour convaincre. Puis à trois, tout le monde pointe l’un des deux. Touchez le plus pointé.')}
        ${grille(d, p.sel, 'pointer')}<div class="boutons">${bouton('ok-vote', k ? `Valider ${nom(p.sel[0])}` : 'Touchez la personne en tête', { off: !k })}${bouton('egalite', 'Égalité', { second: 1 })}</div>`);
    },
    vote2: p => ecranVote(p, true),
    devine(p) {
      const d = R.peuventDeviner(p.manche), un = d.length === 1;
      if (un) return ecran(`${haut('Dernière chance')}${tete(`${nom(d[0])}, quel était leur mot ?`, 'Tu étais l’imposteur sans mot. Un seul essai, à voix haute.')}${grand(d[0], 'anneau')}
        <div class="secret carte"><span>Un rapport avec</span><strong style="font-size:30px">${esc(p.manche.theme)}</strong></div>
        <div class="boutons">${bouton('trouve', 'C’est trouvé')}${bouton('rate', 'C’est raté', { second: 1 })}</div>`, 'revele');
      return ecran(`${haut('Dernière chance')}${tete(`${liste(d)}, quel était leur mot ?`, 'Vous étiez les imposteurs sans mot. À trois, dites-le en même temps. Puis touchez ceux qui ont trouvé.')}
        ${grille(d, p.sel, 'trouveur')}${bouton('ok-devine', p.sel.length ? `Valider ${liste(p.sel)}` : 'Personne n’a trouvé')}`);
    },
    revele(p) {
      const m = p.manche, intrus = R.intrusDe(m), un = intrus.length === 1, id = intrus[0];
      if (m.regle === 'moitie') return ecran(`${haut('Révélation')}${tete('Voilà les deux camps !')}
        <div class="camps plein">${['groupe', 'autre'].map(c => { const l = R.campDe(m, c), x = R.motDe(m, l[0]); return `<div class="carte"><strong style="${taille(x, 30)}">${esc(x)}</strong><div>${l.map(i => `<span>${av(i)}${nom(i)}</span>`).join('')}</div></div>`; }).join('')}</div>${lienNulle(m)}${finDeManche(p)}`, 'revele');
      if (!intrus.length) return ecran(`${haut('Révélation')}${tete('Il n’y avait<br>personne !', m.votes.final.enTete.includes(R.PERSONNE) ? 'Bien vu, vous aviez tous le même mot.' : 'Vous vous êtes méfiés pour rien : vous aviez tous le même mot.')}${tableau(m.joueurs)}
        <div class="secret carte choisi"><span>Votre mot à tous</span><strong style="${taille(m.motGroupe, 40)}">${esc(m.motGroupe)}</strong></div>${lienNulle(m)}${finDeManche(p)}`, 'revele');
      const mot = (t, x, on) => `<div class="secret carte ${on ? 'choisi' : ''}"><span>${t}</span><strong style="${un ? tailleDuo(x) : taille(x, 32)}">${esc(x)}</strong></div>`;
      const corps = un ? `${grand(id)}<div class="mots">${mot('Le groupe', m.motGroupe)}${mot('L’imposteur', R.motDe(m, id) || 'Aucun mot', 1)}</div><p class="centre">${nom(id)} ${sortie(m, id)}${devinette(m, id)}.</p>`
        : `${portraits(intrus, i => `<span class="vif">${esc(R.motDe(m, i) || 'Aucun mot')}</span><small>${(t => t[0].toUpperCase() + t.slice(1))(sortie(m, i) + devinette(m, i))}</small>`)}${mot('Le mot du groupe', m.motGroupe)}`;
      return ecran(`${haut('Révélation')}${tete(un ? `L’imposteur,<br>c’était ${nom(id)} !` : `Les imposteurs,<br>c’étaient ${liste(intrus)} !`)}${corps}${roleRevele(m)}${lienNulle(m)}${finDeManche(p)}`, 'revele');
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
    type(v) { ui.panneau = null; garder({ type: v }); },
    manches: v => garder({ manches: Number(v) }),
    mode(v) { ui.panneau = v === 'surprise' ? 'regles' : null; garder({ mode: v }); },
    aide() { ui.panneau = 'aide'; Appli.afficher(); },
    types() { ui.panneau = 'types'; Appli.afficher(); },
    osees() { E().osees = !E().osees; Appli.sauver(); Appli.afficher(); },
    regles() { ui.panneau = 'regles'; Appli.afficher(); },
    'choix-regle'(v) { ui.panneau = null; garder({ mode: 'choisie', regle: v }); },
    exclure(v) { const l = reglagesGardes().exclues; garder({ exclues: l.includes(v) ? l.filter(x => x !== v) : l.concat(v) }); },
    'remettre-paires'() { ui.panneau = null; E().vues.intrus = R.recommencer(E().vues.intrus || {}); ui.apresPaires(); },
    distribuer: nouvellePartie,
    // Mots
    annoncee: () => vers(E().partie, 'passe'),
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
    vote2: () => vers(E().partie, E().partie.manche.regle === 'duel' ? 'duel1' : 'vote2'),
    adversaire(id) { E().partie.sel = [id]; Appli.sauver(); Appli.afficher(); },
    'ok-duel'() { const p = E().partie, m = p.manche; m.duel = [m.votes.premier.enTete[0] || m.premier, p.sel[0]]; vers(p, 'duel2'); },
    pointer(id) {
      const p = E().partie;
      p.sel = p.sel.includes(id) ? p.sel.filter(x => x !== id) : p.sel.concat(id).slice(-(p.ecran === 'duel2' ? 1 : p.nb));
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
      m.votes[p.ecran === 'q1' ? 'premier' : 'final'].trouveurs = p.sel; questionSuivante(p);
    },
    // Le mot à faire dire : signalé pendant le débat, validé tout de suite par le groupe.
    mission() { ui.panneau = 'mission'; Appli.afficher(); },
    'mission-voir'() { ui.panneau = 'verdict'; Appli.afficher(); },
    'mission-oui'() { E().partie.manche.reussie = true; vers(E().partie, 'tour2'); },
    'mission-non'() { E().partie.manche.reussie = false; vers(E().partie, 'tour2'); },
    suivante: () => avecPaires(() => nouvelleManche(E().partie)),
    changer: () => Appli.changerJoueurs(),
    fin() { const p = E().partie; Object.entries(p.manche.gains).forEach(([id, g]) => { p.scores[id] = (p.scores[id] || 0) + g; }); p.manche.gains = null; Appli.garderScores(p.scores); vers(p, 'fin'); },
    rejouer: nouvellePartie,
    accueil() { E().partie = null; Appli.aller('accueil'); },
    'jeu-retour': () => retour(E().partie),
  };
  const Q = { premier: 'q1', final: 'q2' };
  const versQuestion = (p, cle) => vers(p, Q[cle], p.manche.votes[cle].trouveurs || []);
  function questionSuivante(p) {
    const m = p.manche, l = R.questions(m), suite = l[l.findIndex(c => Q[c] === p.ecran) + 1];
    if (suite) return versQuestion(p, suite);
    m.votes.final.trouveurs = m.votes.final.trouveurs || []; m.gains = R.calculerPoints(m); vers(p, 'points');
  }
  function voter(enTete) {
    const p = E().partie, m = p.manche, final = p.ecran !== 'vote1';
    m.votes[final ? 'final' : 'premier'] = { enTete: enTete.slice(), trouveurs: null };
    vers(p, !final ? 'tour2' : R.peuventDeviner(m).length ? 'devine' : 'revele');
  }
  // Un pas en arrière quand on s'est trompé de bouton. Jamais après la révélation, ni pendant la distribution.
  function retour(p) {
    if (ui.revoir) { ui.revoir = null; ui.mot = false; Appli.afficher(); return true; }
    const m = p.manche;
    if (p.ecran === 'vote1') vers(p, 'tour1');
    else if (p.ecran === 'tour2') vers(p, 'vote1', m.votes.premier.enTete);
    else if (p.ecran === 'vote2' || p.ecran === 'duel1') vers(p, 'tour2');
    else if (p.ecran === 'duel2') { const x = m.duel[1]; m.duel = null; vers(p, 'duel1', [x]); }
    else if (p.ecran === 'q1') vers(p, 'revele');
    else if (p.ecran === 'q2') { const l = R.questions(m); versQuestion(p, l[l.findIndex(c => Q[c] === p.ecran) - 1]); }
    else if (p.ecran === 'points') { m.gains = null; versQuestion(p, R.questions(m).slice(-1)[0]); }
    else return false;
    return true;
  }

  Appli.jeu({
    id: 'intrus', nom: 'L’imposteur', min: 4, max: 10, duree: '15 min',
    phrase: 'Vous avez tous le même mot, sauf un. Trouvez l’imposteur avant qu’il ne vous échappe.',
    // Une ligne par réglage. Les choix longs s'ouvrent dans un panneau, les règles du jeu sont derrière le « ? ».
    reglages() {
      const r = preparer(), max = R.nbMax(r.n), num = (a, v, on, off) => `<button class="num ${on ? 'pris' : ''}" aria-pressed="${!!on}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${v}</button>`;
      const choisie = r.mode === 'choisie' && r.regle, bloquee = choisie && raison(r.regle, r.n, r.nb), possibles = jouables(r.n, r.nb, r.exclues), tout = jouables(r.n, r.nb).length;
      const moitie = choisie === 'moitie', sansType = moitie || choisie === 'personne', vide = r.mode === 'surprise' && !possibles.length, off = bloquee || vide;
      const ligne = (titre, sous, droite, attr = '', alerte) => `<${attr ? 'button' : 'div'} class="param carte" ${attr}><span><strong>${titre}</strong>${sous ? `<small class="${alerte ? 'vif' : ''}">${sous}</small>` : ''}</span>${droite}</${attr ? 'button' : 'div'}>`;
      const valeur = x => `<span class="valeur">${x}<i>›</i></span>`;
      return ecran(`<div class="haut">${lien('retour', '‹ Retour')}<h2>${r.n} joueurs</h2></div>
        <div class="titre-jeu"><h1>L’imposteur</h1><button class="aide" data-a="aide" aria-label="Les règles du jeu">?</button></div>
        <div class="miniature m-intrus plein"></div>
        <div class="params">
        ${ligne('Règle en plus', choisie ? (bloquee ? `Pas possible ici : ${bloquee.toLowerCase()}` : REGLES_PLUS[r.regle].phrase) : r.mode === 'surprise' ? (vide ? 'Aucune règle cochée' : `Une au hasard par manche, ${possibles.length} sur ${tout} peuvent sortir`) : '', valeur(choisie ? REGLES_PLUS[r.regle].nom : r.mode === 'surprise' ? 'Surprise' : 'Aucune'), 'data-a="regles"', off)}
        ${moitie ? '' : ligne('Imposteurs', max < 2 ? '2 possibles dès 7 joueurs' : '', `<span class="nums">${(max > 2 ? [1, 2, 3] : [1, 2]).map(n => num('nb', n, n === r.nb, n > max)).join('')}</span>`)}
        ${sansType ? '' : ligne(r.nb > 1 ? 'Les imposteurs reçoivent' : 'L’imposteur reçoit', '', valeur(NOMS_TYPES[r.type]), 'data-a="types"')}
        ${ligne('Manches', '', `<span class="nums">${[2, 3, 4, 5].map(n => num('manches', n, n === r.manches)).join('')}</span>`)}
        ${E().ambiance === 'soiree' ? ligne('Paires osées', 'Des mots de sexe, entre adultes', '<span class="inter"></span>', `role="switch" aria-checked="${!!E().osees}" data-a="osees"`) : ''}
        </div>
        ${bouton('distribuer', off ? (vide ? 'Coche au moins une règle' : 'Choisis une règle possible') : 'Distribuer les mots', { off })}`);
    },
    ecran: p => (ui.revoir ? ecranPasse(ui.revoir, 'Revoir mon mot', 'Cacher et reprendre') : ecrans[p.ecran](p)),
    cle: p => p.numero + p.ecran + p.rang + (ui.revoir || ''),
    panneaux: {
      regles() {
        const r = preparer(), surprise = r.mode === 'surprise';
        return `<h1>Une règle en plus ?</h1><div class="pills">${[['classique', 'Aucune'], ['surprise', 'Surprise']].map(([v, t]) => `<button class="pill ${v === r.mode ? 'pris' : ''}" aria-pressed="${v === r.mode}" data-a="mode" data-v="${v}">${t}</button>`).join('')}</div><h2>${surprise ? 'Celles qui peuvent sortir :' : 'Ou toujours la même :'}</h2><div class="liste-regles">${R.REGLES.map(id => {
          const x = REGLES_PLUS[id], non = raison(id, r.n, r.nb), on = !non && (surprise ? !r.exclues.includes(id) : r.mode === 'choisie' && r.regle === id);
          return `<button class="option carte ${on && !surprise ? 'choisi' : ''}" ${surprise ? `role="switch" aria-checked="${on}"` : `aria-pressed="${on}"`} data-a="${surprise ? 'exclure' : 'choix-regle'}" data-v="${id}" ${non ? 'disabled' : ''}><span><strong>${x.nom}</strong><small>${x.phrase}</small></span>${non ? `<em>${non}</em>` : surprise ? '<span class="inter"></span>' : ''}</button>`; }).join('')}</div>${bouton('fermer', surprise ? 'Valider' : 'Fermer', { second: !surprise })}`;
      },
      // Les règles du jeu, adaptées aux réglages en cours, et le compte des paires.
      aide() {
        const r = preparer(), pl = r.nb > 1, choisie = r.mode === 'choisie' && !raison(r.regle, r.n, r.nb) && r.regle, moitie = choisie === 'moitie', c = R.compterPaires(PAIRES_INTRUS, paires());
        const sauf = { proche: pl ? 'les imposteurs, qui ont un mot proche et ne le savent pas' : 'l’imposteur, qui a un mot proche et ne le sait pas', sans: pl ? 'les imposteurs, qui n’en ont pas et doivent bluffer' : 'l’imposteur, qui n’en a pas et doit bluffer', melange: 'les imposteurs : mot proche ou aucun mot', surprise: 'les imposteurs. Mot proche ou aucun mot, mystère' }[choisie === 'personne' ? 'proche' : r.type];
        return `<h1>Comment on joue</h1><div class="regles">${etape(1, 'Un mot en secret', moitie ? 'Une moitié a un mot, l’autre moitié a un mot proche.' : `Tout le monde a le même, sauf ${sauf}.`)}${etape(2, 'Deux tours, deux votes', 'Un indice chacun, on vote, encore un indice, vote final.')}${E().points ? etape(3, 'Des points', moitie ? 'On marque en pointant quelqu’un de son camp.' : 'Trouver l’imposteur tôt rapporte plus. L’imposteur marque s’il s’en sort.') : etape(3, 'La révélation', moitie ? 'On découvre les deux camps à la fin.' : 'On découvre l’imposteur et les deux mots à la fin.')}</div>
        ${r.mode === 'classique' ? '' : `<p class="centre">${choisie ? `Règle en plus : ${REGLES_PLUS[choisie].nom}. Elle est expliquée avant les mots.` : 'La règle surprise est expliquée avant les mots.'}</p>`}
        <p class="centre">${c.reste ? `${c.reste === c.total ? c.total : `${c.reste} sur ${c.total}`} paires de mots jamais jouées` : `Vous avez joué les ${c.total} paires de mots`}</p>${bouton('fermer', 'Compris')}`;
      },
      types() {
        const r = preparer(), pl = r.nb > 1, d = { proche: pl ? 'Ils ne savent pas que c’est eux' : 'Il ne sait pas que c’est lui', sans: pl ? 'Ils le savent et doivent bluffer' : 'Il le sait et doit bluffer', melange: 'Un mot proche ou aucun mot, selon l’imposteur', surprise: 'Personne ne sait à l’avance' };
        return `<h1>${pl ? 'Les imposteurs reçoivent…' : 'L’imposteur reçoit…'}</h1><div class="liste-regles">${R.typesPermis(r.nb).map(x => `<button class="option carte ${x === r.type ? 'choisi' : ''}" aria-pressed="${x === r.type}" data-a="type" data-v="${x}"><span><strong>${NOMS_TYPES[x]}</strong><small>${d[x]}</small></span></button>`).join('')}</div>${bouton('fermer', 'Fermer', { second: 1 })}`;
      },
      epuise: () => { const n = R.compterPaires(PAIRES_INTRUS, paires()).total; return `<h1>Vous avez tout joué !</h1><p>Les ${n} paires de mots sont passées. On peut les remettre en jeu : celles de vos dernières parties attendront encore un peu.</p>${bouton('remettre-paires', 'Remettre les paires en jeu')}${bouton('fermer', 'Pas maintenant', { second: 1 })}`; },
      mission: () => `<h1>C’est toi qui as la mission ?</h1><p>Ton mot secret va s’afficher devant tout le monde, pour que le groupe confirme. Personne d’autre ne doit appuyer.</p>${bouton('mission-voir', 'Oui, montrer mon mot')}${bouton('fermer', 'Non, retour au débat', { second: 1 })}`,
      verdict: () => { const m = E().partie.manche; return `<h1>${nom(m.agent)} devait faire dire « ${esc(m.motMission)} »</h1><p>Quelqu’un d’autre l’a dit pendant le débat ? Ça compte même s’il est sorti tout seul, mais pas si ${nom(m.agent)} l’a dit aussi.</p>${bouton('mission-oui', 'Oui, mission réussie')}${bouton('mission-non', 'Non, mission ratée', { second: 1 })}`; },
      oubli: () => `<h1>Qui a oublié son mot ?</h1>${grille(E().partie.manche.joueurs, [], 'revoir').replace(' plein"', '"')}${bouton('fermer', 'Personne', { second: 1 })}`,
    },
    actions, retour,
    // Points acquis : manches finies, plus celle qui vient d'être comptée.
    scores(p) { const s = { ...p.scores }; Object.entries((p.manche && p.manche.gains) || {}).forEach(([id, g]) => { s[id] = (s[id] || 0) + g; }); return s; },
    joueursChanges: (p, ids) => avecPaires(() => {
      p.joueurs = ids; p.nb = Math.min(p.nb, R.nbMax(ids.length));
      if (!R.typesPermis(p.nb).includes(p.type)) p.type = 'proche';
      nouvelleManche(p);
    }),
  });
})();
