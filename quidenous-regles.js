// Règles de Qui de nous, sans aucun affichage. Validées le 23/12/2026 (regles-doigts.md dans la fiche projet).
// L'ordre de passage et le choix des questions sont ceux de La note secrète : note-regles.js doit être chargé avant.
//
// Une manche : { meneur, joueurs, question, paris: { parieur: désigné }, designes: [ids], gains }
// paris accepte plusieurs parieurs : avec un seul téléphone il n'y a que le meneur, avec chacun le sien il y aura tout le monde.
(function (racine) {
  const N = typeof module !== 'undefined' ? require('./note-regles.js') : racine.NoteRegles;
  const { creerTours, restantes, prendreMeneur, changerJoueurs, compterThemes, recommencer, choisirTheme } = N;

  // Combien de fois chacun parie, et les choix proposés autour.
  const toursParDefaut = n => (n <= 4 ? 4 : n <= 6 ? 3 : 2);
  const choixTours = n => [-1, 0, 1].map(x => toursParDefaut(n) + x);

  const creerManche = ({ meneur, joueurs, questions, options }, rng) => ({ meneur, joueurs: joueurs.slice(), question: choisirTheme(questions, options, options.passes || [], rng), paris: {}, designes: [], gains: null });

  // Bon pari : 3. À égalité à deux, si le pari est l'un des deux : 1. Trois ou plus à égalité, personne ne se détache : 0.
  const pointsPari = (pari, designes) => (!designes.includes(pari) ? 0 : { 1: 3, 2: 1 }[designes.length] || 0);
  const calculerPoints = m => Object.fromEntries(Object.entries(m.paris).map(([id, pari]) => [id, pointsPari(pari, m.designes)]));

  const API = { toursParDefaut, choixTours, creerTours, restantes, prendreMeneur, changerJoueurs, compterQuestions: compterThemes, recommencer, choisirQuestion: choisirTheme, creerManche, pointsPari, calculerPoints };
  if (typeof module !== 'undefined') module.exports = API; else racine.QuiDeNousRegles = API;
})(this);
