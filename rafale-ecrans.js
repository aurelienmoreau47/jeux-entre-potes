// Le jeu « La rafale » (id « rafale » dans le code) : les écrans, le chronomètre et les sons. Les règles et les points sont dans rafale-regles.js.
'use strict';
(() => {
  const R = RafaleRegles, { ui, outils } = Appli, { esc, nom, av, grand, bouton, lien, liste, s, haut, tete, ecran, etape, ligne, num } = outils;
  const E = () => Appli.etat, P = () => E().partie;
  const EQUIPES = ['Éclair', 'Tonnerre'], MANCHES = ['Décris librement', 'Un seul mot', 'Mime'], DUREES = { 20: 11, 30: 16, 40: 22 };
  const RAPPEL = ['Décris comme tu veux, sans dire le mot.', 'Un seul mot par carte, pas un de plus.', 'Mime. Les bruits sont permis, pas les mots.'];

  // ---------- Réglages ----------
  const reglage = () => ({ nb: 30, celebrites: true, oses: false, ...E().reglages.rafale });
  const regler = x => { E().reglages.rafale = { ...reglage(), ...x }; Appli.sauver(); Appli.afficher(); };
  const options = () => ({ ambiance: E().ambiance, ...reglage(), vues: E().vues.rafale || {}, nulles: E().nulles.rafale || [] });

  // ---------- Partie ----------
  const nouvellePartie = () => {
    if (Appli.presents().length < 4) return Appli.aller('qui');
    Appli.lancerAvecScores(scores => {
      ui.jeu = 'rafale';
      E().partie = { jeu: 'rafale', equipes: R.tirerEquipes(Appli.presents()), points: E().points, scores: { ...scores }, numero: 0, par: null, faits: {} };
      vers(P(), 'equipes');
    });
  };
  function commencer(p) {
    const o = options(), nb = o.nb;
    if (R.compterMots(MOTS_RAFALE, o).reste < nb) Appli.message('Vous avez presque tout joué : les mots les plus anciens reviennent.');
    R.commencer(p, R.choisirMots(MOTS_RAFALE, o, nb));
    vers(p, 'manche');
  }
  function terminer(p) {
    p.tour = null; p.gains = p.points ? R.pointsSoiree(p) : {};
    Object.entries(p.gains).forEach(([id, g]) => { p.scores[id] = (p.scores[id] || 0) + g; });
    if (p.points) Appli.garderScores(p.scores);
    vers(p, 'fin');
  }
  const vers = (p, ecran, montrer = false) => { p.ecran = ecran; ui.mot = montrer; Appli.aller('jeu'); };

  // ---------- Sons : fabriqués par le téléphone, donc rien à télécharger ----------
  let audio = null;
  function reveillerSon() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch (e) { audio = null; } }
  function son(hauteur, duree, volume = .25, quand = 0) {
    if (!audio) return;
    try {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + quand;
      o.type = 'triangle'; o.frequency.value = hauteur; g.gain.setValueAtTime(volume, t); g.gain.setTargetAtTime(0, t + duree * .7, duree * .12);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + duree + .1);
    } catch (e) { /* pas de son, le jeu continue */ }
  }
  const vibrer = x => { try { if (navigator.vibrate) navigator.vibrate(x); } catch (e) { /* iPhone : pas de vibration */ } };
  const bip = () => { son(880, .22, .5); son(880, .22, .5, .28); son(1175, .5, .5, .56); vibrer([200, 80, 200, 80, 400]); };

  // ---------- Chronomètre ----------
  // Il ne tourne que si le mot est à l'écran (ui.mot) : téléphone verrouillé ou pause, tout s'arrête et le mot se cache.
  let horloge = null, dernier = 0;
  function lancerHorloge() { clearInterval(horloge); dernier = performance.now(); horloge = setInterval(battre, 100); }
  function battre() {
    const p = P(), ici = p && p.jeu === 'rafale' && ui.ecran === 'jeu' && ui.mot && ['tour', 'vol'].includes(p.ecran);
    if (!ici) { clearInterval(horloge); horloge = null; return; }
    const t = p.tour, n = performance.now(), dt = n - dernier, avant = secondes(p); dernier = n;
    if (p.ecran === 'tour') {
      t.reste = Math.max(0, t.reste - dt); t.montre += dt;
      if (!t.reste) return finDuTemps(p);
    } else {
      if (!t.vol) return;
      t.vol = Math.max(0, t.vol - dt);
      if (!t.vol) { son(330, .5, .5); vibrer(400); return Appli.afficher(); }
    }
    const x = secondes(p);
    if (x !== avant) { if (p.ecran === 'vol') son(660, .12); else { if (x <= 5) son(740, .08, .18); Appli.sauver(); } }
    peindre(p);
  }
  const secondes = p => Math.ceil((p.ecran === 'vol' ? p.tour.vol : p.tour.reste) / 1000);
  function peindre(p) {
    const c = document.getElementById('chrono'), b = document.getElementById('barre-temps'); if (!c) return;
    c.textContent = secondes(p);
    if (b) { b.style.transform = `scaleX(${p.tour.reste / R.TOUR})`; b.parentNode.parentNode.classList.toggle('presse', secondes(p) <= 10); }
  }
  function finDuTemps(p) {
    bip();
    const vol = R.sonner(p.tour); marquerVu(p.tour);
    p.tour.sonne = true;
    if (!vol) return vers(p, 'bilan');
    p.tour.vol = R.VOL; vers(p, 'vol', true);
  }
  const marquerVu = t => { (E().vues.rafale = E().vues.rafale || {})[t.vus[t.vus.length - 1].c] = Date.now(); };
  // Trouvé ou passé. Un double appui ne saute pas le mot suivant.
  let appui = 0;
  function repondre(etat) {
    const p = P(), t = p.tour;
    if (p.ecran !== 'tour' || !ui.mot || Date.now() - appui < 350) return;
    appui = Date.now();
    R.noter(t, etat); marquerVu(t);
    if (etat === 'trouve') { son(990, .09, .22); vibrer(30); } else son(280, .1, .22);
    if (!R.motEnCours(t)) return vers(p, 'bilan');
    Appli.sauver(); Appli.afficher();
  }

  // ---------- Morceaux ----------
  const eq = e => `<span class="nom-equipe e${e}">${EQUIPES[e]}</span>`;
  const tetes = l => `<span class="tetes">${l.map(av).join('')}</span>`;
  // Taille du mot : le plus long morceau tient toujours sur une ligne.
  const taille = c => `font-size:min(${c.length > 16 ? 50 : 60}px,${Math.floor(158 / Math.max(...c.split(/[ -]/).map(x => x.length)))}cqw)`;
  const FAMILLE = {}; ['tous', 'soiree', 'oses'].forEach(k => R.aPlat(MOTS_RAFALE[k]).forEach(x => { FAMILLE[x.c] = x.famille; }));
  const carteMot = (c, e) => `<div class="mot carte plein bord-e${e}"><span>${esc(FAMILLE[c] || '')}</span><strong style="${taille(c)}">${esc(c)}</strong></div>`;
  const mots = n => `${n} mot${s(n)}`;
  // Les deux équipes et leurs points. jeu = l'équipe à entourer.
  function tableau(p, entoure, gain = [0, 0]) {
    const t = R.totaux(p);
    return `<div class="duel">${p.equipes.map((l, e) => `<div class="carte ${entoure === e ? `bord-e${e}` : ''}">${eq(e)}<b>${t[e] + gain[e]}</b>${tetes(l)}</div>`).join('')}</div>`;
  }
  const nomManche = p => `Manche ${p.manche + 1} · ${MANCHES[p.manche]}`;
  const gainTour = t => { const g = [0, 0]; g[t.equipe] = R.compte(t, 'trouve'); g[1 - t.equipe] = R.compte(t, 'vole'); return g; };
  const CONSIGNES = [
    [['Décris comme tu veux', 'Phrases, exemples, comparaisons : à toi de voir.'], ['Interdit', 'Le mot, un mot de la même famille, sa traduction ou ses lettres.'], ['Faute ? On passe', 'L’équipe adverse juge. Le mot revient plus tard, sans perdre de point.'], ['Le vol', 'Au bip, l’autre équipe a 3 secondes pour trouver le mot en cours.']],
    [['Un seul mot par carte', 'Les mots sont les mêmes. Choisis bien ton indice : deux mots, c’est une faute.'], ['Autant d’essais que vous voulez', 'Ton équipe peut proposer jusqu’à trouver.'], ['Le vol', 'Au bip, l’autre équipe a toujours 3 secondes.']],
    [['Mime, sans un mot', 'Les mêmes mots, une dernière fois. Les bruits sont permis.'], ['Un mot dit ? C’est une faute', 'On touche « Passer », la carte revient plus tard.'], ['Le vol', 'Au bip, l’autre équipe a toujours 3 secondes.']],
  ];

  const ecrans = {
    // Avant la partie, ou en cours de route quand un départ a creusé l'écart.
    equipes(p) {
      const k = R.ecart(p.equipes), court = p.equipes.some(l => l.length < 2), enCours = !!p.cartes, grande = p.equipes[0].length > p.equipes[1].length ? 0 : 1;
      const texte = court ? 'Il faut au moins deux joueurs par équipe. Touche quelqu’un pour le changer d’équipe.' : k > 1 ? `${p.equipes[grande].length} contre ${p.equipes[1 - grande].length} : touche quelqu’un de l’équipe ${eq(grande)} pour équilibrer, ou jouez comme ça.` : 'Touche quelqu’un pour le changer d’équipe.';
      return ecran(`${enCours ? haut('Les équipes') : `<div class="haut">${lien('jeu-retour', '‹ Retour')}${lien('melanger', 'Mélanger')}</div>`}${tete(enCours ? 'On rééquilibre ?' : 'Voici les équipes', texte)}
        <div class="equipes plein">${p.equipes.map((l, e) => `<div class="carte bord-e${e}">${eq(e)}<div class="membres ${l.length > 6 ? 'serre' : l.length > 4 ? 'moyen' : l.length === 4 ? 'quatre' : ''}">${l.map(id => `<button data-a="deplacer" data-v="${id}" aria-label="Changer ${nom(id)} d’équipe">${av(id)}<span>${nom(id)}</span></button>`).join('')}</div></div>`).join('')}</div>
        ${bouton('equipes-ok', enCours ? 'On reprend' : 'On commence', { off: court })}`);
    },
    manche(p) {
      return ecran(`${haut(`Manche ${p.manche + 1} sur 3`)}<div class="annonce"><span class="chiffre rond">${p.manche + 1}</span>${tete(MANCHES[p.manche], p.manche ? `Les ${p.cartes.length} mêmes mots reviennent.` : `${p.cartes.length} mots à faire deviner, 45 secondes par tour.`)}</div>
        <div class="regles plein grandes">${CONSIGNES[p.manche].map(([a, b]) => etape('', a, b)).join('')}</div>${p.manche ? tableau(p) : ''}
        ${bouton('manche-ok', `L’équipe ${EQUIPES[p.equipe]} commence`)}`);
    },
    passe(p) {
      const id = R.meneur(p), e = p.equipe;
      return ecran(`${haut(nomManche(p))}<div class="centre">${eq(e)}<h1 style="margin-top:6px">Passe le téléphone<br>à ${nom(id)}</h1></div>${grand(id, `anneau anneau-e${e}`)}
        <p class="centre"><b>${RAPPEL[p.manche]}</b><br>Encore ${mots(p.pile.length)} dans la manche.</p><div class="haut deux">${lien('changer', 'Quelqu’un arrive ou part ?', 'discret')}</div>${bouton('go', 'Lancer les 45 secondes')}`);
    },
    tour(p) {
      const t = p.tour, k = R.compte(t, 'trouve');
      if (!ui.mot) return pause(p, `${secondes(p)} secondes restantes`, `${nom(t.meneur)} reprend là où le chrono s’est arrêté.`);
      return ecran(`<div class="haut"><h2>${nomManche(p)}</h2>${lien('pause', 'Pause', 'discret')}</div>
        <div class="temps ${secondes(p) <= 10 ? 'presse' : ''}"><span id="chrono">${secondes(p)}</span><div class="jauge"><i id="barre-temps" style="transform:scaleX(${t.reste / R.TOUR})"></i></div><span class="score-tour">${k}<small>trouvé${s(k)}</small></span></div>
        ${carteMot(R.motEnCours(t), t.equipe)}
        <div class="deux-boutons">${bouton('passer', 'Passer', { second: 1 })}${bouton('trouve', 'Trouvé')}</div>`, 'jeu-tour');
    },
    vol(p) {
      const t = p.tour, autre = 1 - t.equipe;
      if (!ui.mot) return pause(p, 'Le vol', `L’équipe ${eq(autre)} a 3 secondes pour voler le mot. Prêts ?`);
      return ecran(`<div class="haut"><h2>${t.vol ? 'Bip !' : 'Trop tard !'}</h2></div><div class="annonce"><span class="chiffre rond fond-e${autre}" id="chrono">${secondes(p)}</span>${tete(`${EQUIPES[autre]}, volez le mot !`, `${nom(t.meneur)}, garde l’écran pour toi.`)}</div>
        ${carteMot(t.vus[t.vus.length - 1].c, autre)}<p class="centre">Aucun indice donné sur ce mot ? Pas de vol.</p>
        <div class="deux-boutons">${bouton('pas-vole', 'Pas de vol', { second: 1 })}${bouton('vole', 'Volé !')}</div>`, 'jeu-tour');
    },
    bilan(p) {
      const t = p.tour, k = R.compte(t, 'trouve'), vole = t.vus.find(x => x.etat === 'vole'), reste = R.resteApres(t), autre = 1 - t.equipe, bons = t.vus.filter(x => x.etat === 'trouve');
      const suite = reste ? `Encore ${mots(reste)} dans la manche.` : p.manche < 2 ? `C’était le dernier mot de la manche ${p.manche + 1} !` : 'C’était le tout dernier mot !';
      return ecran(`${haut(nomManche(p))}${tete(k ? `${mots(k)} pour l’équipe ${eq(t.equipe)}` : `Rien pour l’équipe ${eq(t.equipe)}`, suite)}
        <div class="trouves plein carte ${bons.length > 10 ? 'beaucoup' : ''}">${bons.length || vole ? bons.map(x => `<span>${esc(x.c)}</span>`).join('') + (vole ? `<span class="vole e${autre}">${esc(vole.c)}<small>volé par ${EQUIPES[autre]}</small></span>` : '') : '<p class="centre">Ça ira mieux au prochain tour.</p>'}</div>
        ${tableau(p, null, gainTour(t))}<div class="haut deux">${lien('corriger', 'Une erreur ? Corriger', 'discret')}</div>
        ${bouton('suite', reste ? `Au tour de l’équipe ${EQUIPES[autre]}` : p.manche < 2 ? 'Manche suivante' : 'Voir qui gagne')}`);
    },
    fin(p) {
      const g = R.gagnante(p), t = R.totaux(p), m = R.meilleurs(p), pts = p.points && t[0] + t[1] > 0;
      return ecran(`<div class="haut"><h2>Fin de la partie</h2>${lien('mots-nuls', 'Un mot nul ?', 'discret')}</div>
        ${tete(g === null ? 'Égalité parfaite !' : `L’équipe ${eq(g)} gagne !`, pts ? (g === null ? '2 points de soirée pour tout le monde.' : `5 points de soirée pour ${liste(p.equipes[g])}.`) : '')}
        <div class="final plein">${[0, 1].map(e => `<div class="carte ${g === e || g === null ? `bord-e${e}` : ''}">${eq(e)}<b class="e${e}">${t[e]}</b>${tetes(p.equipes[e])}<small>${p.par.map(x => x[e]).join(' + ')}</small></div>`).join('')}</div>
        ${m.ids.length ? `<div class="meilleur carte">${m.ids.length < 4 ? tetes(m.ids) : ''}<span><strong>${m.ids.length < 4 ? liste(m.ids) : `${m.ids.length} joueurs à égalité`}</strong><small>${mots(m.max)} à faire deviner, le record de la partie</small></span></div>` : ''}
        ${p.points ? `<div class="haut deux">${lien('soiree', 'Voir les scores de la soirée')}</div>` : ''}
        <div class="boutons">${bouton('rejouer', 'Rejouer')}${bouton('accueil', 'Retour à l’accueil', { second: 1 })}</div>`, 'revele');
    },
  };
  // Mot caché, chrono arrêté : pause demandée, appel reçu, écran éteint ou appli rouverte.
  const pause = (p, titre, texte) => ecran(`${haut(nomManche(p))}<div class="centre">${eq(p.tour.equipe)}<h1 style="margin-top:6px">Pause</h1></div>${grand(p.tour.meneur)}<h1 class="centre">${titre}</h1><p class="centre">${texte}</p>${bouton('reprendre', 'Reprendre')}`);

  const panneau = x => { ui.panneau = x; Appli.afficher(); };
  function finVol(etat) { const t = P().tour; t.vus[t.vus.length - 1].etat = etat; vers(P(), 'bilan'); }
  const actions = {
    aide: () => panneau('aide'),
    nb: v => regler({ nb: Number(v) }),
    celebrites: () => regler({ celebrites: !reglage().celebrites }),
    'mots-oses': () => regler({ oses: !reglage().oses }),
    former: nouvellePartie,
    // Équipes
    melanger() { P().equipes = R.tirerEquipes(P().equipes.flat()); Appli.sauver(); Appli.afficher(); },
    deplacer(id) { P().equipes = R.deplacer(P().equipes, id); Appli.sauver(); Appli.afficher(); },
    'equipes-ok'() { const p = P(); if (p.cartes) vers(p, 'passe'); else commencer(p); },
    'manche-ok': () => vers(P(), 'passe'),
    changer: () => Appli.changerJoueurs(),
    'arreter-la': () => terminer(P()),
    // Tour
    go() {
      const p = P(); if (p.equipes.flat().length < 4) return panneau('peu');
      if (p.equipes.some(l => l.length < 2)) return vers(p, 'equipes');
      reveillerSon(); p.tour = R.creerTour(p); appui = 0; vers(p, 'tour', true); lancerHorloge();
    },
    pause() { ui.mot = false; Appli.sauver(); Appli.afficher(); },
    reprendre() { const p = P(); reveillerSon(); if (p.ecran === 'vol') p.tour.vol = R.VOL; ui.mot = true; Appli.afficher(); lancerHorloge(); },
    trouve: () => repondre('trouve'),
    passer: () => repondre('passe'),
    vole: () => finVol('vole'),
    'pas-vole': () => finVol('bip'),
    // Bilan
    corriger: () => panneau('corriger'),
    corrige(i) { R.corriger(P().tour, Number(i), P().tour.sonne); Appli.sauver(); Appli.afficher(); },
    suite() { const p = P(), x = R.encaisser(p); if (x === 'fin') terminer(p); else vers(p, x === 'manche' ? 'manche' : 'passe'); },
    // Fin
    soiree: () => panneau('soiree'),
    'mots-nuls': () => panneau('nuls'),
    'mot-nul'(i) { const x = P().cartes[i], l = E().nulles.rafale || []; E().nulles.rafale = l.includes(x) ? l.filter(y => y !== x) : l.concat(x); Appli.sauver(); Appli.afficher(); },
    rejouer: nouvellePartie,
    accueil() { E().partie = null; Appli.aller(Appli.presents().length < 4 ? 'qui' : 'accueil'); },
    'jeu-retour': () => retour(P()),
  };
  function retour(p) {
    if (p.ecran === 'equipes' && !p.cartes) { E().partie = null; ui.jeu = 'rafale'; Appli.aller('reglages'); return true; }
    if (['tour', 'vol'].includes(p.ecran) && ui.mot) { actions.pause(); return true; }
    if (p.ecran === 'fin') { actions.accueil(); return true; }
    return false;
  }

  const choixMot = (action, i, texte, choisi, etiquette) => `<button class="option carte ${choisi ? 'choisi' : ''}" aria-pressed="${choisi}" data-a="${action}" data-v="${i}"><span><strong>${esc(texte)}</strong></span><span class="${choisi ? 'vif' : 'gris'}">${etiquette}</span></button>`;
  Appli.jeu({
    id: 'rafale', nom: 'La rafale', min: 4, max: 10, duree: '16 min',
    phrase: 'Deux équipes, 45 secondes. Décris, dis un seul mot, puis mime.',
    quitter: 'La partie en cours est perdue. Les points de soirée déjà gagnés sont gardés.',
    entreTours: { peu: true, texte: 'Coche ceux qui continuent. Les points sont gardés.', bouton: 'On reprend' },
    reglages() {
      const r = reglage(), oses = R.aPlat(MOTS_RAFALE.oses).length && E().ambiance === 'soiree';
      return ecran(`<div class="haut">${lien('retour', '‹ Retour')}<h2>${Appli.presents().length} joueurs</h2></div>
        <div class="titre-jeu"><h1>La rafale</h1><button class="aide" data-a="aide" aria-label="Les règles du jeu">?</button></div>
        <div class="miniature m-rafale plein"></div>
        <div class="params">
        ${ligne('Mots', `Environ ${DUREES[r.nb]} minutes`, `<span class="nums">${[20, 30, 40].map(n => num('nb', n, n === r.nb)).join('')}</span>`)}
        ${ligne('Célébrités', 'Chanteurs, sportifs, films et dessins animés', '<span class="inter"></span>', `role="switch" aria-checked="${r.celebrites}" data-a="celebrites"`)}
        ${oses ? ligne('Mots osés', 'Des mots de sexe, entre adultes', '<span class="inter"></span>', `role="switch" aria-checked="${r.oses}" data-a="mots-oses"`) : ''}
        </div>
        ${bouton('former', 'Former les équipes')}`);
    },
    ecran: p => ecrans[p.ecran](p),
    cle: p => `${p.numero}${p.ecran}${p.manche}${['tour', 'vol'].includes(p.ecran) && ui.mot ? 'vue' : ''}`,
    panneaux: {
      aide() {
        const c = R.compterMots(MOTS_RAFALE, options());
        return `<h1>Comment on joue</h1><div class="regles">${etape(1, 'Décris librement', 'En 45 secondes, fais deviner un maximum de mots à ton équipe, sans les dire.')}${etape(2, 'Un seul mot', 'Les mêmes mots reviennent, avec un seul mot d’indice.')}${etape(3, 'Mime', 'Encore les mêmes, sans parler.')}${etape('!', 'Le vol', 'Au bip, l’autre équipe a 3 secondes pour trouver le mot en cours.')}</div>
        <p class="centre">1 point par mot. ${c.reste ? `${c.reste === c.total ? c.total : `${c.reste} sur ${c.total}`} mots jamais joués.` : `Vous avez joué les ${c.total} mots.`}</p>${bouton('fermer', 'Compris')}`;
      },
      corriger() {
        const t = P().tour, dit = { trouve: 'Trouvé', vole: `Volé par ${EQUIPES[1 - t.equipe]}`, passe: 'Pas trouvé', bip: 'Pas trouvé' };
        return `<h1>Corriger le tour</h1><p>Rien que pour ${nom(t.meneur)} : les mots pas trouvés vont revenir. Touche celui à changer.</p><div class="liste-regles">${t.vus.map((x, i) => choixMot('corrige', i, x.c, x.etat === 'trouve' || x.etat === 'vole', dit[x.etat])).join('')}</div>${bouton('fermer', 'C’est bon')}`;
      },
      nuls() { const l = E().nulles.rafale || []; return `<h1>Un mot nul ?</h1><p>Touche ceux que vous ne voulez plus jamais voir.</p><div class="liste-regles">${P().cartes.map((x, i) => choixMot('mot-nul', i, x, l.includes(x), l.includes(x) ? 'Écarté' : '')).join('')}</div>${bouton('fermer', 'C’est bon')}`; },
      soiree() {
        const p = P(), tous = [...new Set(p.equipes.flat().concat(Object.keys(p.scores)))], n = id => p.scores[id] || 0;
        return `<h1>Scores de la soirée</h1><div class="cumul">${tous.sort((a, b) => n(b) - n(a)).map(id => `<span class="carte">${av(id)}<b>${nom(id)}</b><i>${n(id)}</i></span>`).join('')}</div>${bouton('fermer', 'Fermer')}`;
      },
      // Moins de 4 joueurs après un départ.
      peu() { const n = P().equipes.flat().length, t = R.totaux(P()); return `<h1>Vous n’êtes plus que ${n}</h1><p>Il faut être 4 pour La rafale. On peut s’arrêter là, avec le score du moment : ${EQUIPES[0]} ${t[0]}, ${EQUIPES[1]} ${t[1]}.</p>${bouton('arreter-la', 'Arrêter là')}${bouton('changer', 'Ajouter quelqu’un', { second: 1 })}`; },
    },
    actions, retour,
    scores: p => ({ ...p.scores }),
    joueursChanges(p, ids) {
      const nouveaux = R.changerJoueurs(p, ids);
      if (ids.length < 4) { vers(p, 'passe'); return panneau('peu'); }
      vers(p, R.ecart(p.equipes) > 1 || p.equipes.some(l => l.length < 2) ? 'equipes' : 'passe');
      if (nouveaux.length) Appli.message(nouveaux.map(id => `${Appli.etat.gens.find(g => g.id === id).nom} rejoint ${EQUIPES[p.equipes[0].includes(id) ? 0 : 1]}`).join('. ') + '.');
    },
  });
})();
