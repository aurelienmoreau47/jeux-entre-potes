// Base de l'appli : joueurs, personnages, ambiance, mémoire du téléphone, navigation.
// Chaque jeu s'ajoute avec Appli.jeu({ id, nom, ..., reglages(), ecran(partie), actions }). Voir intrus-ecrans.js.
'use strict';
const Appli = (() => {
  const CLE = 'jeux-potes-1', MIN = 4, MAX = 10, NB_PERSOS = 24, REPRISE = 6 * 3600e3, SOIREE = 12 * 3600e3;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Mémoire du téléphone ----------
  const vide = { gens: [], presents: [], ambiance: 'tranquille', osees: false, points: true, reglages: {}, vues: {}, nulles: {}, partie: null, scores: null };
  let etat = { ...vide };
  try { etat = { ...vide, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch (e) { /* mémoire illisible : on repart à zéro */ }
  function sauver() {
    if (etat.partie) etat.partie.vueLe = Date.now();
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { message('Le téléphone refuse d’enregistrer. Évite la navigation privée.'); }
  }

  // ui : ce qui n'a pas besoin de survivre à une fermeture (dont le mot affiché, jamais rouvert tout seul).
  const ui = { ecran: 'qui', panneau: null };
  const jeux = {}, actions = {};
  const gens = id => etat.gens.find(g => g.id === id) || { id, nom: '?', av: 0 };
  const nom = id => esc(gens(id).nom);
  const presents = () => etat.presents.filter(id => etat.gens.some(g => g.id === id));

  // ---------- Scores de la soirée ----------
  // Gardés quand on quitte ou finit un jeu, pour continuer avec au jeu suivant. Oubliés après 12 heures.
  function garderScores(par, le = Date.now()) { if (par && Object.values(par).some(n => n > 0)) etat.scores = { par: { ...par }, le }; }
  function scoresGardes() {
    const s = etat.scores;
    if (!s || Date.now() - s.le > SOIREE) return null;
    const par = Object.fromEntries(Object.entries(s.par).filter(([id]) => etat.gens.some(g => g.id === id)));
    return Object.values(par).some(n => n > 0) ? par : null;
  }
  // À appeler avant de lancer une partie : demande quoi faire des scores s'il y en a. suite(scores de départ).
  function lancerAvecScores(suite) {
    if (!etat.points || !scoresGardes()) return suite({});
    ui.suite = suite; ui.panneau = 'scores'; afficher();
  }

  // ---------- Morceaux d'écran ----------
  const rond = n => `<span class="av p${Math.floor(n / 6) + 1}" style="background-position:${(n % 3) * 50}% ${Math.floor((n % 6) / 3) * 100}%"></span>`;
  const av = id => rond(gens(id).av);
  const grand = (id, classe = '') => `<div class="cadre plein ${classe}">${av(id)}</div>`;
  const bouton = (a, texte, { second, v, off } = {}) => `<button class="bouton ${second ? 'second' : ''}" data-a="${a}"${v !== undefined ? ` data-v="${esc(v)}"` : ''} ${off ? 'disabled' : ''}>${texte}</button>`;
  const lien = (a, texte, classe = '') => `<button class="lien ${classe}" data-a="${a}">${texte}</button>`;
  const liste = ids => { const n = ids.map(nom); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' et ' + n[n.length - 1]; };
  const COCHE = '<span class="coche"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4"><path d="M5 13l4 4L19 7"/></svg></span>';
  // Grille à toucher : jamais de trou, la dernière case s'étire.
  function grille(ids, choisis, action) {
    const cols = ids.length === 9 ? 3 : ids.length <= 3 ? 1 : 2, seul = ids.length % cols;
    return `<div class="grille plein" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${ids.map((id, i) => `<button class="case carte ${choisis.includes(id) ? 'choisi' : ''}" aria-pressed="${choisis.includes(id)}" data-a="${action}" data-v="${id}" ${seul && i === ids.length - 1 ? `style="grid-column:span ${cols - seul + 1}"` : ''}><span class="dedans"><span class="cadre">${av(id)}</span><span class="nom">${nom(id)}</span></span>${choisis.includes(id) ? COCHE : ''}</button>`).join('')}</div>`;
  }

  // ---------- Morceaux communs aux jeux ----------
  const s = n => (n > 1 ? 's' : '');
  const haut = (titre, retour) => `<div class="haut">${retour ? lien('jeu-retour', '‹ Retour') : ''}<h2 style="flex:1">${titre}</h2>${lien('quitter', 'Quitter', 'discret')}</div>`;
  const tete = (h, p) => `<div class="tete"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  const ecran = (contenu, classe = '') => `<div class="ecran ${classe}">${contenu}</div>`;
  // Une personne : grand portrait. Plusieurs : une carte chacune.
  const portraits = (ids, detail, anneau) => (ids.length === 1 ? grand(ids[0], anneau ? 'anneau' : '')
    : `<div class="lignes plein">${ids.map(id => `<div class="duo carte"><span class="cadre">${av(id)}</span><span><strong>${nom(id)}</strong>${detail ? detail(id) : ''}</span></div>`).join('')}</div>`);
  const etape = (n, titre, texte) => `<div class="regle carte">${n ? `<b>${n}</b>` : ''}<span><strong>${titre}</strong><span>${texte}</span></span></div>`;
  // Tout le monde ensemble, quand il n'y a personne à montrer du doigt.
  const tableau = ids => grille(ids, [], '').replace(/<button/g, '<div').replace(/<\/button/g, '</div').replace(/ aria-pressed="false" data-a="" data-v="[^"]*"/g, '');
  // Classement d'une manche : triés, avec ce que la manche a rapporté. Les premiers sont entourés.
  function classement(tri, g, total) {
    const max = total(tri[0]);
    return `<div class="lignes plein">${tri.map(id => `<div class="ligne carte ${total(id) === max ? 'choisi' : ''}"><span class="cadre">${av(id)}</span><strong>${nom(id)}</strong><span class="gain">${g[id] ? '+' + g[id] : ''}</span><span class="total">${total(id)}</span></div>`).join('')}</div>`;
  }
  // Fin de partie. Le jeu fournit les actions « rejouer » et « accueil ».
  function ecranFin(p) {
    const tous = Object.keys(p.scores).sort((a, b) => p.scores[b] - p.scores[a]), max = p.scores[tous[0]];
    const g = tous.filter(id => p.scores[id] === max), autres = tous.slice(g.length, g.length + 3), pts = n => `${n} point${s(n)}`;
    const montres = g.slice(0, 3);
    return ecran(`<div class="haut"><h2>Fin de la partie</h2></div>${tete(p.cumul ? (g.length <= 3 ? `${liste(g)} en tête de la soirée !` : `Égalité à ${g.length} en tête !`) : g.length === 1 ? `${nom(g[0])} gagne la partie !` : g.length <= 3 ? `${liste(g)} gagnent !` : `Égalité à ${g.length} !`)}
      ${portraits(montres, () => `<span class="vif">${pts(max)}</span>`, 1)}${g.length === 1 ? `<strong class="centre" style="font-size:24px;font-weight:600">${pts(max)}</strong>` : ''}
      ${autres.length ? `<div class="suivants">${autres.map(id => `<div class="carte">${av(id)}<strong>${nom(id)}</strong>${pts(p.scores[id])}</div>`).join('')}</div>` : ''}
      <div class="boutons">${bouton('rejouer', 'Rejouer')}${bouton('accueil', 'Retour à l’accueil', { second: 1 })}</div>`, 'revele');
  }
  // Une ligne par réglage, avec un choix de nombres ou une valeur qui ouvre un panneau.
  const ligne = (titre, sous, droite, attr = '', alerte) => `<${attr ? 'button' : 'div'} class="param carte" ${attr}><span><strong>${titre}</strong>${sous ? `<small class="${alerte ? 'vif' : ''}">${sous}</small>` : ''}</span>${droite}</${attr ? 'button' : 'div'}>`;
  const valeur = x => `<span class="valeur">${x}<i>›</i></span>`;
  const num = (a, v, on, off) => `<button class="num ${on ? 'pris' : ''}" aria-pressed="${!!on}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${v}</button>`;

  // ---------- Écrans de la base ----------
  const ecrans = {
    qui() {
      const g = etat.gens, p = presents(), n = p.length;
      if (!g.length) return `<div class="ecran accueil"><div class="scene"><h1>Encore une</h1></div><div class="tete"><h1>Qui est là ce soir ?</h1><p>Ajoute les joueurs un par un : un prénom, un personnage. L’appli s’en souviendra la prochaine fois.</p></div>
        <div class="foule plein" style="--t:min(84px, 8.4vh)">${[[6, 7, 8, 10], [13, 14, 15, 18], [20, 21, 22, 23]].map(r => `<div>${r.map(rond).join('')}</div>`).join('')}</div>${bouton('nouveau', 'Ajouter le premier joueur')}</div>`;
      const cols = g.length < 4 ? 2 : 3, reste = cols - (g.length % cols);
      // Un jeu peut changer ces textes, et accepter moins de 4 joueurs en cours de route (peu) : c'est lui qui propose alors d'arrêter.
      const e = (ui.retourJeu && jeux[etat.partie.jeu].entreTours) || {};
      const texte = ui.edition ? 'Touche la personne à modifier.' : ui.retourJeu ? e.texte || 'Coche ceux qui jouent la manche suivante. Les points sont gardés.' : n ? 'Touche les présents. Le groupe de la dernière fois est déjà coché.' : 'Touche les présents.';
      return `<div class="ecran"><div class="haut">${ui.retourJeu ? lien('retourJeu', '‹ Retour') : '<h2>Les joueurs</h2>'}${lien('edition', ui.edition ? 'Terminé' : 'Modifier', 'discret')}</div>
        <div class="tete"><h1>Qui est là ce soir ?</h1><p>${texte}</p></div>
        <div class="grille plein" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-auto-rows:minmax(92px,1fr)">${g.map(x => {
          const la = p.includes(x.id);
          return `<button class="case carte ${la ? 'choisi' : 'absent'}" aria-pressed="${la}" data-a="${ui.edition ? 'modifier' : 'cocher'}" data-v="${x.id}"><span class="dedans"><span class="cadre">${rond(x.av)}</span><span class="nom">${esc(x.nom)}</span></span>${la ? COCHE : ''}</button>`;
        }).join('')}<button class="case carte pointille" data-a="nouveau" style="grid-column:span ${reste}"><span class="dedans"><span class="plus">+</span><span style="font-size:15px">Nouveau</span></span></button></div>
        ${bouton('ok-joueurs', n < MIN && !(e.peu && n) ? `Encore ${MIN - n} joueur${MIN - n > 1 ? 's' : ''}` : ui.retourJeu ? `${e.bouton || 'Manche suivante'} · ${n} joueur${s(n)}` : `C’est parti · ${n} joueurs`, { off: n < MIN && !(e.peu && n) })}</div>`;
    },
    perso() {
      const f = ui.fiche, pris = presents().filter(id => id !== f.id).map(id => gens(id).av);
      return `<div class="ecran"><div class="haut">${lien('retour', '‹ Retour')}${f.id && !ui.retourJeu ? lien('supprimer', 'Supprimer', 'discret') : ''}</div>
        <div class="tete"><h1 id="titre-perso">${titrePerso()}</h1><p>${f.alerte ? esc(f.alerte) : 'Prends celui qui te ressemble. Les grisés sont déjà pris.'}</p></div>
        <input class="champ" id="prenom" maxlength="12" placeholder="Ton prénom" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Ton prénom" value="${esc(f.nom)}">
        <div class="persos plein">${Array.from({ length: NB_PERSOS }, (_, i) => `<button class="perso ${f.av === i ? 'pris' : ''}" data-a="choisir" data-v="${i}" aria-label="Personnage ${i + 1}" aria-pressed="${f.av === i}" ${pris.includes(i) ? 'disabled' : ''}><span class="cadre">${rond(i)}</span></button>`).join('')}</div>
        <button class="bouton" id="ok-perso" data-a="ok-perso"></button></div>`;
    },
    accueil() {
      const p = presents(), l = Object.values(jeux);
      return `<div class="ecran accueil"><div class="scene"><h1>${etat.ambiance === 'soiree' ? 'Allez,' : 'Ce soir,'} <br>on joue à quoi ?</h1></div>
        <button class="barre" data-a="ambiance"><span>${p.length} joueurs · ${etat.ambiance === 'soiree' ? 'Soirée' : 'Tranquille'}</span><span>Changer</span></button>
        <div class="etagere plein">${l.map(j => `<button class="vitrine carte" data-a="jouer" data-v="${j.id}"><span class="miniature m-${j.id}"></span><span class="texte"><strong>${j.nom}</strong><span class="infos">${j.min} à ${j.max} joueurs · ${j.duree}</span><span class="phrase">${j.accroche || j.phrase}</span></span></button>`).join('')}</div></div>`;
    },
  };
  const titrePerso = () => (ui.fiche.nom.trim() ? `Qui es-tu, ${esc(ui.fiche.nom.trim())} ?` : 'Qui es-tu ?');
  function boutonPerso() {
    const b = $('ok-perso'); if (!b) return;
    const f = ui.fiche;
    b.disabled = !f.nom.trim() || f.av === null;
    b.textContent = !f.nom.trim() ? 'Écris ton prénom' : f.av === null ? 'Choisis ton personnage' : 'C’est moi';
  }

  const panneaux = {
    ambiance() {
      const o = (id, titre, sous, n) => `<button class="option carte ${etat.ambiance === id ? 'choisi' : ''}" aria-pressed="${etat.ambiance === id}" data-a="choix-ambiance" data-v="${id}"><span class="en-${id}">${rond(n)}</span><span><strong>${titre}</strong><small>${sous}</small></span></button>`;
      return `<div class="haut"><span class="tetes">${presents().map(av).join('')}</span>${lien('joueurs', 'Modifier')}</div><h1>Ce soir, c’est plutôt…</h1>
        ${o('tranquille', 'Tranquille', 'Au calme, on discute', 0)}${o('soiree', 'Soirée', 'Ça bouge, ça chambre', 3)}
        <button class="reglage" role="switch" aria-checked="${etat.points}" data-a="points-oui-non"><span><strong>Compter les points</strong><small>Un gagnant à la fin de la partie</small></span><span class="inter"></span></button>${bouton('fermer', 'Valider')}`;
    },
    quitter: () => `<h1>On arrête la partie ?</h1><p>${etat.partie && jeux[etat.partie.jeu].quitter ? jeux[etat.partie.jeu].quitter : etat.partie && etat.partie.points ? 'La manche en cours est perdue. Les points déjà gagnés sont gardés pour le jeu suivant.' : 'La manche en cours est perdue.'}</p>${bouton('fermer', 'Continuer à jouer')}${bouton('abandonner', 'Arrêter la partie', { second: 1 })}`,
    scores() {
      const par = scoresGardes(), tri = Object.keys(par).sort((a, b) => par[b] - par[a]);
      return `<h1>On garde les scores ?</h1><p>Voilà où vous en êtes ce soir.</p><div class="cumul">${tri.map(id => `<span class="carte">${av(id)}<b>${nom(id)}</b><i>${par[id]}</i></span>`).join('')}</div>
        ${bouton('scores-oui', 'Garder les scores')}${bouton('scores-non', 'Repartir de zéro', { second: 1 })}`;
    },
    supprimer: () => `<h1>Supprimer ${esc(ui.fiche.nom)} ?</h1><p>Son prénom et son personnage disparaissent de l’appli.</p>${bouton('fermer', 'Garder')}${bouton('ok-supprimer', 'Supprimer', { second: 1 })}`,
  };

  // ---------- Affichage ----------
  let derniere = '', dernierPanneau = null, verrou = 0;
  function afficher() {
    document.body.className = etat.ambiance;
    document.querySelector('meta[name=theme-color]').content = etat.ambiance === 'soiree' ? '#1E0722' : '#14213D';
    let cle = ui.ecran, html;
    if (ui.ecran === 'jeu' && etat.partie) { const j = jeux[etat.partie.jeu]; html = j.ecran(etat.partie); cle += j.cle(etat.partie); }
    else if (ui.ecran === 'reglages') html = jeux[ui.jeu].reglages();
    else html = ecrans[ui.ecran]();
    const ancien = $('app').firstElementChild, haut = ancien && cle === derniere ? ancien.scrollTop : 0;
    $('app').innerHTML = html;
    if (cle !== derniere) { $('app').firstElementChild.classList.add('entre'); verrou = Date.now() + 350; } // évite qu'un double appui saute un écran ou montre le mot du suivant
    else { const e = $('app').firstElementChild; e.classList.remove('revele'); e.scrollTop = haut; } // même écran redessiné : l'effet d'apparition ne se rejoue pas
    derniere = cle;
    const p = $('panneau');
    p.className = ui.panneau ? 'ouvert' : '';
    p.innerHTML = ui.panneau ? `<div class="feuille ${ui.panneau !== dernierPanneau ? 'monte' : ''}">${(panneaux[ui.panneau] || jeux[(etat.partie || {}).jeu || ui.jeu].panneaux[ui.panneau])()}</div>` : '';
    dernierPanneau = ui.panneau;
    boutonPerso();
    garderAllume();
  }
  const aller = ecran => { ui.ecran = ecran; ui.panneau = null; sauver(); afficher(); };
  let minuteur;
  function message(t) { const m = $('message'); m.textContent = t; m.className = 'vu'; clearTimeout(minuteur); minuteur = setTimeout(() => { m.className = ''; }, 3200); }

  // ---------- Actions ----------
  const ouvrirFiche = f => { ui.fiche = { id: null, nom: '', av: null, alerte: '', ...f }; aller('perso'); };
  Object.assign(actions, {
    nouveau: () => ouvrirFiche({}),
    edition() { ui.edition = !ui.edition; afficher(); },
    modifier: id => ouvrirFiche({ ...gens(id) }),
    cocher(id) {
      const p = presents();
      if (p.includes(id)) { etat.presents = p.filter(x => x !== id); sauver(); return afficher(); }
      if (p.length >= MAX) return message(`${MAX} joueurs maximum. Décoche quelqu’un d’abord.`);
      const jumeau = p.find(x => gens(x).av === gens(id).av);
      if (jumeau) return ouvrirFiche({ ...gens(id), av: null, cocher: true, alerte: `${gens(jumeau).nom} a déjà ce personnage ce soir. Prends-en un autre.` });
      etat.presents = p.concat(id); sauver(); afficher();
    },
    choisir(n) { ui.fiche.av = Number(n); if (document.activeElement) document.activeElement.blur(); afficher(); },
    'ok-perso'() {
      const f = ui.fiche, n = f.nom.trim();
      if (etat.gens.some(g => g.id !== f.id && g.nom.toLowerCase() === n.toLowerCase())) return message(`Il y a déjà « ${n} » dans la liste. Ajoute une initiale.`);
      if (f.id) { const g = gens(f.id); g.nom = n; g.av = f.av; if (f.cocher) etat.presents = presents().concat(f.id); }
      else {
        const id = 'g' + Date.now().toString(36);
        etat.gens.push({ id, nom: n, av: f.av });
        if (presents().length < MAX) etat.presents = presents().concat(id); else message(`${n} est dans la liste, mais vous êtes déjà ${MAX}.`);
      }
      ui.edition = false; aller('qui');
    },
    supprimer() { ui.panneau = 'supprimer'; afficher(); },
    'ok-supprimer'() { const id = ui.fiche.id; etat.gens = etat.gens.filter(g => g.id !== id); etat.presents = etat.presents.filter(x => x !== id); ui.edition = false; aller('qui'); },
    'ok-joueurs'() {
      ui.edition = false;
      if (ui.retourJeu) { ui.retourJeu = false; ui.ecran = 'jeu'; return jeux[etat.partie.jeu].joueursChanges(etat.partie, presents()); }
      aller('accueil');
    },
    retourJeu() { ui.retourJeu = false; ui.edition = false; etat.presents = ui.avant; aller('jeu'); },
    ambiance() { ui.panneau = 'ambiance'; afficher(); },
    'choix-ambiance'(a) { etat.ambiance = a; sauver(); afficher(); },
    'points-oui-non'() { etat.points = !etat.points; sauver(); afficher(); },
    joueurs: () => aller('qui'),
    fermer() { ui.panneau = null; afficher(); },
    jouer(id) { ui.jeu = id; aller('reglages'); },
    quitter() { ui.panneau = 'quitter'; afficher(); },
    'scores-oui': () => ui.suite(scoresGardes()),
    'scores-non'() { etat.scores = null; ui.suite({}); },
    abandonner() { const p = etat.partie; if (p.points) garderScores(jeux[p.jeu].scores(p)); etat.partie = null; aller('accueil'); },
    retour,
  });
  function changerJoueurs() { ui.retourJeu = true; ui.avant = etat.presents.slice(); aller('qui'); }

  // Retour en arrière, à l'écran ou avec le bouton du téléphone. Rend false quand il n'y a plus rien derrière.
  function retour() {
    if (ui.panneau) { ui.panneau = null; afficher(); return true; }
    if (ui.ecran === 'perso') { aller('qui'); return true; }
    if (ui.ecran === 'accueil') { aller('qui'); return true; }
    if (ui.ecran === 'reglages') { aller('accueil'); return true; }
    if (ui.ecran === 'jeu') { if (!jeux[etat.partie.jeu].retour(etat.partie)) actions.quitter(); return true; }
    if (ui.retourJeu) { actions.retourJeu(); return true; }
    return false;
  }

  // L'écran du téléphone reste allumé pendant une partie.
  let veille = null;
  async function garderAllume() {
    try {
      if (ui.ecran === 'jeu' && !veille && document.visibilityState === 'visible' && navigator.wakeLock) {
        veille = navigator.wakeLock.request('screen'); const v = await veille; v.addEventListener('release', () => { veille = null; });
      } else if (ui.ecran !== 'jeu' && veille) { const v = await veille; veille = null; v.release(); }
    } catch (e) { veille = null; }
  }

  // Filet de sécurité : si la page est plus haute que l'écran visible, on la ramène à sa taille. Jamais pendant une saisie, le clavier réduirait tout. Jamais sur iPhone installé (navigator.standalone), qui annonce une hauteur trop petite.
  function ajusterHauteur() {
    const v = window.visualViewport, r = document.documentElement;
    if (navigator.standalone || !v || v.scale > 1.01 || (document.activeElement || {}).id === 'prenom') return;
    r.style.removeProperty('--h');
    if ($('app').offsetHeight > v.height + 1) r.style.setProperty('--h', Math.floor(v.height) + 'px');
  }
  function demarrer() {
    document.addEventListener('click', e => {
      if (e.target.id === 'panneau') return actions.fermer();
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled || Date.now() < verrou) return;
      const f = actions[b.dataset.a] || (etat.partie || ui.jeu ? jeux[(etat.partie || {}).jeu || ui.jeu].actions[b.dataset.a] : null);
      if (f) f(b.dataset.v);
    });
    document.addEventListener('input', e => { if (e.target.id === 'prenom') { ui.fiche.nom = e.target.value; $('titre-perso').innerHTML = titrePerso(); boutonPerso(); } });
    document.addEventListener('keydown', e => { if (e.target.id === 'prenom' && e.key === 'Enter') e.target.blur(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { if (ui.mot) { ui.mot = false; afficher(); } } else garderAllume();
    });
    ajusterHauteur(); [100, 600].forEach(t => setTimeout(ajusterHauteur, t)); addEventListener('resize', ajusterHauteur);
    history.pushState({}, '');
    addEventListener('popstate', () => { if (retour()) history.pushState({}, ''); });

    if (etat.partie && jeux[etat.partie.jeu] && Date.now() - (etat.partie.vueLe || 0) < REPRISE) ui.ecran = 'jeu';
    else { const p = etat.partie; if (p && p.points && jeux[p.jeu]) garderScores(jeux[p.jeu].scores(p), p.vueLe); etat.partie = null; }
    afficher();
    // Images des deux ambiances prêtes d'avance, pour que rien ne clignote.
    [etat.ambiance, etat.ambiance === 'soiree' ? 'tranquille' : 'soiree'].forEach(a => ['scene', 'perso-1', 'perso-2', 'perso-3', 'perso-4', 'jeu-intrus', 'jeu-note', 'jeu-rafale', 'jeu-quidenous'].forEach(n => { new Image().src = `images/${n}-${a}.webp`; }));
    const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('horsligne');
    if ('serviceWorker' in navigator && !local) {
      // Nouvelle version reçue : on recharge tout seul, mais jamais pendant une partie ou une saisie.
      const dejaLa = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (dejaLa && ui.ecran === 'qui' && !ui.panneau && !ui.retourJeu) location.reload(); });
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  return {
    get etat() { return etat; }, ui, jeu(j) { jeux[j.id] = j; }, sauver, afficher, aller, message, changerJoueurs, demarrer, presents, garderScores, lancerAvecScores,
    outils: { esc, nom, av, rond, grand, bouton, lien, liste, grille, s, haut, tete, ecran, portraits, etape, tableau, classement, ecranFin, ligne, valeur, num },
  };
})();
