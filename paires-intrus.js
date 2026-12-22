// Paires de mots de l'intrus. N'ajouter que des paires validées (stock-intrus.md).
// [mot A, mot B, thème large montré à l'intrus sans mot, ambiance : 't' Tranquille, 's' Soirée, '' les deux]
// L'identifiant d'une paire est « mot A / mot B » : on peut donc en ajouter ou les réordonner sans perdre ce qui a déjà été joué.
(function (racine) {
  const LISTE = [
    ['Camping', 'Colonie de vacances', 'Loisirs', ''],
    ['Concert', 'Match au stade', 'Sorties', ''],
    ['Mariage', 'Anniversaire', 'Fêtes', ''],
    ['Cantine', 'Buffet à volonté', 'Repas', ''],
    ['Salle de sport', 'Cours de danse', 'Loisirs', ''],
    ['Bibliothèque', 'Salle d’attente', 'Lieux', ''],
    ['Courbatures', 'Jambes engourdies', 'Le corps', ''],
    ['Panier à linge', 'Sac de sport', 'Objets', ''],
    ['Faire un mime', 'Chanter en playback', 'Spectacle', ''],
    ['Se tromper de prénom', 'Message au mauvais groupe', 'Petites hontes', ''],
    ['Brochette grillée', 'Épi de maïs', 'Nourriture', ''],
    ['Raclette', 'Barbecue', 'Repas', ''],
    ['Pizza', 'Kebab', 'Nourriture', ''],
    ['Crêpes', 'Gâteau au chocolat', 'Nourriture', ''],
    ['Frites', 'Pâtes', 'Nourriture', ''],
    ['Glace', 'Bonbons', 'Nourriture', ''],
    ['Téléphone', 'Portefeuille', 'Objets', ''],
    ['Lunettes', 'Montre', 'Objets', ''],
    ['Parfum', 'Maquillage', 'Beauté', ''],
    ['Album photo', 'Journal intime', 'Objets', ''],
    ['Permis de conduire', 'Bac', 'Étapes de la vie', ''],
    ['Premier rendez-vous', 'Entretien d’embauche', 'Étapes de la vie', ''],
    ['Gueule de bois', 'Grippe', 'Le corps', 's'],
    ['Colocation', 'Vie de couple', 'Vie quotidienne', ''],
    ['Tatouage', 'Coupe de cheveux', 'Apparence', ''],
    ['Chien', 'Bébé', 'Vie quotidienne', ''],
  ];
  const PAIRES = LISTE.map(([a, b, theme, amb]) => ({ id: a + ' / ' + b, a, b, theme, amb }));
  if (typeof module !== 'undefined') module.exports = PAIRES; else racine.PAIRES_INTRUS = PAIRES;
})(this);
