// Mots de La rafale, rangés par famille : uniquement ceux validés par Aurélien.
//  - tous   : sortent dans toutes les ambiances. FABRIQUÉ par « node tests/charger-mots.js », ne pas modifier à la main.
//  - soiree : seulement en Soirée. Même forme : { Objet: ['…'], Situation: ['…'] }
//  - oses   : seulement en Soirée, et si « Mots osés » est activé (l'interrupteur apparaît dès qu'il y en a un). Jamais de personne réelle.
// Les familles Chanteur, Sportif, Acteur et Personnage sont les célébrités, que l'interrupteur « Célébrités » retire.
(function (racine) {
  const MOTS_RAFALE = {
    tous: {
      Objet: ['Tire-bouchon', 'Aspirateur', 'Jumelles', 'Arrosoir', 'Télécommande', 'Marteau', 'Réveil', 'Trottinette', 'Ventilateur', 'Rouleau de scotch', 'Parapluie', 'Tétine', 'Fermeture éclair', 'Agrafeuse', 'Bouillotte', 'Corde à sauter', 'Mouchoir', 'Tapette à mouches', 'Lampe torche', 'Accordéon', 'Yo-yo', 'Cerf-volant', 'Canne à pêche', 'Casque audio', 'Scie', 'Dé à jouer', 'Pince à linge', 'Passoire', 'Rouleau à pâtisserie', 'Coton-tige', 'Talkie-walkie', 'Coussin péteur', 'Rasoir'],
      Métier: ['Chef d’orchestre', 'Serveur', 'Dentiste', 'Peintre en bâtiment', 'Magicien', 'Photographe', 'Mécanicien', 'Boulanger', 'Facteur', 'Déménageur', 'Éboueur', 'Astronaute', 'Clown', 'Vétérinaire', 'Maître-nageur', 'Pompier', 'Couturier', 'Chef cuisinier', 'Berger', 'Conducteur de bus', 'Arbitre', 'Gendarme', 'Bûcheron', 'Maçon', 'Plombier', 'Sage-femme', 'Fleuriste'],
      Lieu: ['Cinéma', 'Bibliothèque', 'Salon de coiffure', 'Fête foraine', 'Plage', 'Camping', 'Ascenseur', 'Musée', 'Salle de classe', 'Supermarché', 'Discothèque', 'Prison', 'Aéroport', 'Station-service', 'Château fort', 'Patinoire', 'Tribunal', 'Grotte', 'Stade', 'Zoo', 'Sauna', 'Ferme', 'Banque'],
      Animal: ['Pingouin', 'Crabe', 'Crocodile', 'Gorille', 'Kangourou', 'Grenouille', 'Éléphant', 'Girafe', 'Flamant rose', 'Serpent', 'Tortue', 'Lapin', 'Paon', 'Chauve-souris', 'Escargot', 'Phoque', 'Poule', 'Chat', 'Hérisson', 'Poulpe', 'Koala', 'Chameau', 'Castor', 'Abeille', 'Canard', 'Autruche', 'Perroquet', 'Rhinocéros', 'Requin', 'Écureuil', 'Papillon', 'Chouette', 'Scorpion', 'Taupe'],
      Sport: ['Ski', 'Boxe', 'Tir à l’arc', 'Bowling', 'Ping-pong', 'Haltérophilie', 'Équitation', 'Basket', 'Escrime', 'Surf', 'Golf', 'Volley', 'Rugby', 'Aviron', 'Danse classique', 'Cyclisme', 'Pétanque', 'Escalade', 'Natation', 'Trampoline', 'Skateboard', 'Sumo', 'Hula-hoop', 'Lancer du javelot', 'Saut en hauteur', 'Plongée sous-marine', 'Breakdance'],
      Nourriture: ['Spaghettis', 'Maïs en épi', 'Glace en cornet', 'Pastèque', 'Œuf à la coque', 'Sushis', 'Fondue', 'Citron', 'Crêpe', 'Hamburger', 'Huître', 'Barbe à papa', 'Noix de coco', 'Banane', 'Chewing-gum', 'Soupe', 'Pizza', 'Artichaut', 'Pop-corn', 'Donut', 'Frites', 'Croissant', 'Cacahuètes', 'Chantilly'],
      Action: ['Gonfler un ballon', 'Ouvrir un bocal', 'Faire la révérence', 'Éplucher un oignon', 'Jouer du violon', 'Mettre du mascara', 'Faire la chenille', 'Se gratter le dos', 'Faire un clin d’œil', 'Jongler', 'Prendre sa température', 'Enfiler des chaussettes', 'Faire des pompes', 'Chatouiller', 'Plier un drap', 'Claquer des doigts', 'Se limer les ongles', 'Déchirer du papier', 'Changer une ampoule', 'Faire la roue', 'Écraser une canette', 'Siffler avec les doigts', 'Faire des bulles', 'Faire du stop', 'Se frotter les mains', 'Plier un avion', 'Souffler ses bougies'],
      Situation: ['Rater son train', 'Avoir le hoquet', 'Glisser sur du verglas', 'Chercher ses lunettes', 'Marcher sur un Lego', 'Avoir une crampe', 'Se brûler la langue', 'S’endormir debout', 'Avoir un fou rire', 'Se faire éclabousser', 'Mal de mer', 'Être enfermé dehors', 'Voir une souris', 'Coup de soleil', 'Oublier son code', 'Casser un talon', 'Entendre un bruit suspect', 'Recevoir un cadeau', 'Éternuer en boucle', 'Marcher dans la boue', 'Perdre sa voix', 'Avoir le vertige', 'Se cogner la tête', 'Avaler de travers', 'Coincé dans son pull', 'Se perdre', 'Se coincer un doigt', 'Prendre la pluie', 'Renverser son verre'],
      Chanteur: ['Michael Jackson', 'Elvis Presley', 'Freddie Mercury', 'Céline Dion', 'Stromae', 'Beyoncé', 'Johnny Hallyday', 'Claude François', 'Shakira'],
      Sportif: ['Usain Bolt', 'Kylian Mbappé', 'Zinédine Zidane', 'Rafael Nadal', 'Teddy Riner', 'Cristiano Ronaldo', 'Antoine Griezmann'],
      Acteur: ['Charlie Chaplin', 'Louis de Funès', 'Jackie Chan', 'Marilyn Monroe', 'Jim Carrey', 'Jean-Claude Van Damme'],
      Personnage: ['Harry Potter', 'Dark Vador', 'Spider-Man', 'Superman', 'Mario', 'Pikachu', 'Obélix', 'Elsa', 'Pinocchio', 'Aladin', 'Père Noël', 'Mary Poppins', 'Shrek', 'Mr Bean', 'Jack Sparrow', 'Yoda', 'Mercredi Addams', 'Cendrillon', 'Ariel', 'Le Petit Chaperon rouge', 'Bob l’éponge', 'Homer Simpson', 'Scooby-Doo', 'Sonic', 'Winnie l’ourson', 'Tarzan', 'Zorro', 'Mickey', 'Dora l’exploratrice', 'Sangoku', 'Naruto', 'Les Minions', 'Woody', 'Blanche-Neige', 'Pac-Man', 'Inspecteur Gadget', 'Popeye', 'Dracula', 'E.T.', 'Indiana Jones', 'Batman', 'Wonder Woman', 'Hulk', 'Capitaine Crochet', 'Simba', 'Stitch', 'Grand Méchant Loup', 'Lucky Luke', 'Bugs Bunny', 'Lara Croft', 'Le Joker', 'Godzilla', 'Buzz l’Éclair'],
      Jeu: ['Fléchettes'],
    },
    soiree: {
    },
    oses: {
    },
  };
  if (typeof module !== 'undefined') module.exports = MOTS_RAFALE; else racine.MOTS_RAFALE = MOTS_RAFALE;
})(this);
