'use strict';
/**
 * DONNÉES D'EXEMPLE — produits, boutiques et avis inventés pour tester le moteur.
 * À remplacer par de vraies données récupérées sur les sites marchands.
 */

const revendeurs = {
  'Boutique A': { note: 4.5, vendeurDirect: true, retourJours: 30 },
  'Boutique B': { note: 4.2, vendeurDirect: true, retourJours: 14 },
  'Boutique C': { note: 3.9, vendeurDirect: true, retourJours: 14 },
  'Vendeur marketplace Z': { note: 3.1, vendeurDirect: false, retourJours: 14 },
};

const catalogue = [
  {
    id: 'A', ean: '2000000000008', nom: 'Modèle A — 24" FHD IPS 100 Hz',
    specs: { taille: 24, resolution: 'FHD', frequence: 100, dalle: 'IPS', tempsReponseMs: 4, garantieAns: 2,
      materiaux: { chassis: 'plastique', pied: 'plastique' }, reglages: ['inclinaison'] },
    offres: [
      { boutique: 'Boutique A', prix: 129, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 125, livraison: { prix: 9.99, delaiJours: 4 } },
      { boutique: 'Vendeur marketplace Z', prix: 115, livraison: { prix: 0, delaiJours: 8 } },
    ],
    avis: { note: 4.4, nombre: 860, repartition: { 5: 520, 4: 220, 3: 60, 2: 25, 1: 35 }, textes: [
      'Livré en 2 jours, bien emballé. Image très correcte pour le prix.',
      'Pied un peu bancal mais l\'écran fait le job.',
      'Très bon rapport qualité prix, je recommande.',
      'Colis arrivé avec un carton abîmé mais l\'écran était intact.',
      'Après 8 mois toujours parfait, aucun pixel mort.',
      'Plastique un peu cheap, mais rien de grave.',
    ] },
  },
  {
    id: 'B', ean: '2000000000015', nom: 'Modèle B — 27" QHD IPS 165 Hz',
    specs: { taille: 27, resolution: 'QHD', frequence: 165, dalle: 'IPS', tempsReponseMs: 1, garantieAns: 3,
      materiaux: { chassis: 'plastique', pied: 'metal' }, reglages: ['hauteur', 'inclinaison', 'pivot'] },
    offres: [
      { boutique: 'Boutique A', prix: 249, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique C', prix: 239, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Vendeur marketplace Z', prix: 219, livraison: { prix: 6.99, delaiJours: 7 } },
    ],
    avis: { note: 4.6, nombre: 1240, repartition: { 5: 900, 4: 230, 3: 55, 2: 20, 1: 35 }, textes: [
      'Superbe écran pour jouer, très fluide.',
      'Livraison rapide, reçu en avance.',
      'Finition solide, pied en métal très stable.',
      'Un pixel mort à la réception, remplacé par le SAV sans souci.',
      'Depuis 1 an aucun souci, couleurs magnifiques.',
      'Parfait pour le jeu et le travail.',
    ] },
  },
  {
    id: 'C', ean: '2000000000022', nom: 'Modèle C — 27" QHD VA 144 Hz',
    specs: { taille: 27, resolution: 'QHD', frequence: 144, dalle: 'VA', tempsReponseMs: 1, garantieAns: 2,
      materiaux: { chassis: 'plastique', pied: 'plastique' }, reglages: ['inclinaison'] },
    offres: [
      { boutique: 'Boutique B', prix: 199, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 205, livraison: { prix: 0, delaiJours: 2 } },
    ],
    avis: { note: 4.1, nombre: 430, repartition: { 5: 220, 4: 110, 3: 45, 2: 20, 1: 35 }, textes: [
      'Bon écran mais du flou sur les noirs en jeu.',
      'Livraison en retard de 5 jours, service client injoignable.',
      'Écran tombé en panne au bout de 6 mois, plus d\'image.',
      'Correct pour le prix.',
      'Le pied est fragile et bouge beaucoup.',
      'Bien emballé, rien à dire sur la livraison.',
    ] },
  },
  {
    id: 'D', ean: '2000000000039', nom: 'Modèle D — 32" 4K IPS 60 Hz',
    specs: { taille: 32, resolution: '4K', frequence: 60, dalle: 'IPS', tempsReponseMs: 5, garantieAns: 3,
      materiaux: { chassis: 'aluminium', pied: 'aluminium' }, reglages: ['hauteur', 'inclinaison', 'pivot', 'rotation'] },
    offres: [
      { boutique: 'Boutique A', prix: 349, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 359, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 4.5, nombre: 310, repartition: { 5: 210, 4: 65, 3: 15, 2: 8, 1: 12 }, textes: [
      'Parfait pour la bureautique et la photo, image très nette.',
      'Finition haut de gamme, pied en alu très solide.',
      'Livré rapidement, emballage soigné.',
      'Pas fait pour le jeu, seulement 60 Hz.',
      'Depuis 2 ans il fonctionne toujours parfaitement.',
      'Un peu cher mais la qualité est là.',
    ] },
  },
  {
    id: 'E', ean: '2000000000046', nom: 'Modèle E — 24" FHD TN 75 Hz',
    specs: { taille: 24, resolution: 'FHD', frequence: 75, dalle: 'TN', tempsReponseMs: 5, garantieAns: 1,
      materiaux: { chassis: 'plastique', pied: 'plastique' }, reglages: ['inclinaison'] },
    offres: [
      { boutique: 'Vendeur marketplace Z', prix: 89, livraison: { prix: 12.99, delaiJours: 10 } },
      { boutique: 'Boutique C', prix: 99, livraison: { prix: 0, delaiJours: 4 } },
    ],
    avis: { note: 3.6, nombre: 95, repartition: { 5: 35, 4: 20, 3: 15, 2: 10, 1: 15 }, textes: [
      'Couleurs ternes, angles de vision mauvais.',
      'Colis jamais reçu, remboursé après trois semaines.',
      'Il clignote depuis le deuxième mois.',
      'Pour le prix ça dépanne.',
      'Livraison très lente.',
      'Écran défectueux, renvoyé.',
    ] },
  },
  {
    id: 'F', ean: '2000000000053', nom: 'Modèle F — 27" QHD OLED 240 Hz',
    specs: { taille: 27, resolution: 'QHD', frequence: 240, dalle: 'OLED', tempsReponseMs: 0.03, garantieAns: 3,
      materiaux: { chassis: 'metal', pied: 'metal' }, reglages: ['hauteur', 'inclinaison', 'pivot', 'rotation'] },
    offres: [
      { boutique: 'Boutique A', prix: 699, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 679, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 4.8, nombre: 12, repartition: { 5: 11, 4: 0, 3: 0, 2: 0, 1: 1 }, textes: [
      'Incroyable, la meilleure image que j\'ai vue.',
      'Livraison rapide et soignée.',
      'Très cher mais exceptionnel.',
    ] },
  },

  // ----- Autres catégories : notés sur 4 critères (prix, avis, livraison, fiabilité).
  //       Leurs caractéristiques (specs) servent seulement à les comparer sur le site. -----
  {
    id: 'G', ean: '2000000001012', categorie: 'electromenager', nom: 'Aspirateur balai G — sans fil, 60 min',
    specs: { marque: 'Marque fictive', type: 'Aspirateur balai', puissanceW: 230, capaciteL: 0.76, autonomieMin: 60, bruitDb: 80, poidsKg: 2.9, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 299, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 279, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 319, livraison: { prix: 0, delaiJours: 2 } },
    ],
    avis: { note: 4.5, nombre: 2100, repartition: { 5: 1450, 4: 420, 3: 110, 2: 50, 1: 70 }, textes: [
      'Très puissant, la batterie tient vraiment une heure.',
      'Livré rapidement, bien emballé.',
      'Après un an aucun souci, je recommande.',
      'Un peu lourd pour les escaliers.',
      'La batterie ne fonctionne plus au bout de 14 mois.',
    ] },
  },
  {
    id: 'H', ean: '2000000001029', categorie: 'electromenager', nom: 'Aspirateur balai H — sans fil, 40 min',
    specs: { marque: 'Marque fictive', type: 'Aspirateur balai', puissanceW: 150, capaciteL: 0.5, autonomieMin: 40, bruitDb: 84, poidsKg: 2.4, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 149, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique C', prix: 149, livraison: { prix: 5.99, delaiJours: 4 } },
    ],
    avis: { note: 4.0, nombre: 640, repartition: { 5: 330, 4: 160, 3: 70, 2: 30, 1: 50 }, textes: [
      'Bon rapport qualité prix.',
      'Colis arrivé en retard de trois jours.',
      'Tombe en panne après six mois, renvoyé au SAV.',
      'Léger et pratique.',
    ] },
  },
  {
    id: 'I', ean: '2000000001036', categorie: 'jeu-video', nom: 'Jeu vidéo fictif — édition standard (PS5)',
    offres: [
      { boutique: 'Boutique A', prix: 69.99, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 64.99, livraison: { prix: 4.99, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 71.99, livraison: { prix: 0, delaiJours: 1 } },
    ],
    avis: { note: 4.6, nombre: 320, repartition: { 5: 250, 4: 45, 3: 12, 2: 5, 1: 8 }, textes: [
      'Excellent jeu, des dizaines d\'heures de plaisir.',
      'Reçu le jour de la sortie, parfait.',
      'Histoire un peu courte mais très beau.',
    ] },
  },
  {
    id: 'J', ean: '2000000001043', categorie: 'audio', nom: 'Casque audio J — Bluetooth, réduction de bruit',
    offres: [
      { boutique: 'Boutique A', prix: 249, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 199, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Vendeur marketplace Z', prix: 179, livraison: { prix: 0, delaiJours: 9 } },
    ],
    avis: { note: 4.4, nombre: 1500, repartition: { 5: 950, 4: 340, 3: 110, 2: 40, 1: 60 }, textes: [
      'Réduction de bruit bluffante dans le train.',
      'Confortable même après plusieurs heures.',
      'Livraison rapide.',
      'Toujours parfait après deux ans.',
    ] },
  },
  {
    // Vendu par une seule boutique suivie : le prix ne peut pas être comparé, donc pas de note
    id: 'K', ean: '2000000001050', categorie: 'audio', nom: 'Casque audio K — filaire',
    offres: [
      { boutique: 'Boutique A', prix: 59, livraison: { prix: 0, delaiJours: 2 } },
    ],
    avis: { note: 4.1, nombre: 210, repartition: { 5: 120, 4: 50, 3: 20, 2: 8, 1: 12 }, textes: [
      'Bon son pour le prix.',
      'Le câble est un peu court.',
    ] },
  },
  {
    id: 'L', ean: '2000000001067', categorie: 'electromenager', nom: 'Aspirateur balai L — sans fil, 50 min',
    specs: { marque: 'Marque fictive', type: 'Aspirateur balai', puissanceW: 180, capaciteL: 0.6, autonomieMin: 50, bruitDb: 78, poidsKg: 2.6, garantieAns: 3 },
    offres: [
      { boutique: 'Boutique A', prix: 219, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 229, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 4.3, nombre: 870, repartition: { 5: 520, 4: 210, 3: 70, 2: 30, 1: 40 }, textes: [
      'Silencieux et efficace sur les tapis.',
      'Livraison rapide, rien à dire.',
      'Fonctionne toujours parfaitement après un an.',
    ] },
  },

  // Mobilier et literie
  {
    id: 'M', ean: '2000000001074', categorie: 'mobilier', nom: 'Matelas M — 140 × 190, mousse à mémoire de forme',
    specs: { marque: 'Marque fictive', type: 'Matelas', matiere: 'mousse à mémoire de forme', dimensionsCm: '140 × 190', fermete: 'ferme', epaisseurCm: 24, poidsKg: 28, garantieAns: 10 },
    offres: [
      { boutique: 'Boutique A', prix: 449, livraison: { prix: 0, delaiJours: 5 } },
      { boutique: 'Boutique C', prix: 479, livraison: { prix: 0, delaiJours: 4 } },
    ],
    avis: { note: 4.5, nombre: 1320, repartition: { 5: 900, 4: 270, 3: 80, 2: 30, 1: 40 }, textes: [
      'Très confortable, je dors beaucoup mieux.',
      'Livré roulé, bien emballé, il a vite repris sa forme.',
      'Aucun souci après un an, toujours aussi ferme.',
    ] },
  },
  {
    id: 'N', ean: '2000000001081', categorie: 'mobilier', nom: 'Matelas N — 140 × 190, ressorts ensachés',
    specs: { marque: 'Marque fictive', type: 'Matelas', matiere: 'ressorts ensachés', dimensionsCm: '140 × 190', fermete: 'équilibré', epaisseurCm: 22, poidsKg: 32, garantieAns: 5 },
    offres: [
      { boutique: 'Boutique B', prix: 399, livraison: { prix: 29, delaiJours: 8 } },
      { boutique: 'Boutique C', prix: 419, livraison: { prix: 0, delaiJours: 6 } },
    ],
    avis: { note: 3.9, nombre: 410, repartition: { 5: 190, 4: 110, 3: 50, 2: 25, 1: 35 }, textes: [
      'Bon accueil mais un peu chaud.',
      'Livraison en retard d\'une semaine.',
      'Un ressort se fait sentir après quelques mois, défectueux.',
    ] },
  },

  // Bricolage et jardin
  {
    id: 'O', ean: '2000000001098', categorie: 'bricolage', nom: 'Perceuse-visseuse O — 18 V, 2 batteries',
    specs: { marque: 'Marque fictive', type: 'Perceuse-visseuse', alimentation: 'batterie', tensionV: 18, batterieAh: 2, accessoires: ['2 batteries', 'chargeur', 'coffret'], poidsKg: 1.6, garantieAns: 3 },
    offres: [
      { boutique: 'Boutique A', prix: 129, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 139, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 4.6, nombre: 960, repartition: { 5: 700, 4: 180, 3: 40, 2: 15, 1: 25 }, textes: [
      'Puissante, perce le béton sans problème.',
      'Colis reçu rapidement.',
      'Toujours parfait après deux ans de chantier.',
    ] },
  },
  {
    id: 'P', ean: '2000000001104', categorie: 'bricolage', nom: 'Perceuse-visseuse P — 12 V, 1 batterie',
    specs: { marque: 'Marque fictive', type: 'Perceuse-visseuse', alimentation: 'batterie', tensionV: 12, batterieAh: 1.5, accessoires: ['1 batterie', 'chargeur'], poidsKg: 1.1, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 69, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique C', prix: 64, livraison: { prix: 4.99, delaiJours: 4 } },
    ],
    avis: { note: 4.1, nombre: 530, repartition: { 5: 280, 4: 140, 3: 55, 2: 20, 1: 35 }, textes: [
      'Légère, parfaite pour le montage de meubles.',
      'Livraison rapide.',
      'La batterie ne marche plus au bout d\'un an.',
    ] },
  },

  // Équipement sportif
  {
    id: 'Q', ean: '2000000001111', categorie: 'sport', nom: 'Vélo d\'appartement Q — 16 niveaux',
    specs: { marque: 'Marque fictive', type: 'Vélo d\'appartement', niveau: 'tous niveaux', resistance: 'magnétique, 16 niveaux', programmes: 12, poidsMaxKg: 130, dimensionsCm: '95 × 54 × 140', poidsKg: 38, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 349, livraison: { prix: 0, delaiJours: 4 } },
      { boutique: 'Boutique B', prix: 329, livraison: { prix: 19.99, delaiJours: 5 } },
    ],
    avis: { note: 4.4, nombre: 380, repartition: { 5: 240, 4: 85, 3: 25, 2: 10, 1: 20 }, textes: [
      'Silencieux et stable, très bon vélo.',
      'Livré en avance, montage facile.',
      'Fonctionne toujours après un an d\'utilisation quotidienne.',
    ] },
  },
  {
    id: 'R', ean: '2000000001128', categorie: 'sport', nom: 'Vélo d\'appartement R — 8 niveaux',
    specs: { marque: 'Marque fictive', type: 'Vélo d\'appartement', niveau: 'débutant', resistance: 'magnétique, 8 niveaux', poidsMaxKg: 100, dimensionsCm: '85 × 50 × 120', poidsKg: 24, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 189, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 199, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 3.8, nombre: 290, repartition: { 5: 120, 4: 80, 3: 45, 2: 20, 1: 25 }, textes: [
      'Correct pour débuter mais un peu bancal.',
      'Livraison rapide.',
      'Grince après quelques semaines.',
    ] },
  },

  // Informatique
  {
    id: 'S', ean: '2000000001135', categorie: 'informatique', nom: 'Ordinateur portable S — 15,6", 16 Go, 512 Go',
    specs: { marque: 'Marque fictive', type: 'Ordinateur portable', processeur: 'processeur fictif 8 cœurs', memoireGo: 16, stockageGo: 512, ecranPouces: 15.6, autonomieH: 10, systeme: 'Windows', poidsKg: 1.8, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 799, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 779, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 829, livraison: { prix: 0, delaiJours: 2 } },
    ],
    avis: { note: 4.5, nombre: 740, repartition: { 5: 500, 4: 160, 3: 40, 2: 15, 1: 25 }, textes: [
      'Rapide et silencieux, l\'écran est très beau.',
      'Livraison rapide et soignée.',
      'Aucun problème après un an.',
    ] },
  },
  {
    id: 'T', ean: '2000000001142', categorie: 'informatique', nom: 'Ordinateur portable T — 14", 8 Go, 256 Go',
    specs: { marque: 'Marque fictive', type: 'Ordinateur portable', processeur: 'processeur fictif 4 cœurs', memoireGo: 8, stockageGo: 256, ecranPouces: 14, autonomieH: 7, systeme: 'Windows', poidsKg: 1.5, garantieAns: 1 },
    offres: [
      { boutique: 'Boutique A', prix: 499, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique C', prix: 489, livraison: { prix: 9.99, delaiJours: 4 } },
    ],
    avis: { note: 3.9, nombre: 450, repartition: { 5: 210, 4: 120, 3: 55, 2: 25, 1: 40 }, textes: [
      'Correct pour la bureautique, un peu lent.',
      'Colis arrivé en retard.',
      'Écran noir au bout de huit mois, renvoyé au SAV.',
    ] },
  },

  // Nouvelles rubriques : deux fiches d'exemple chacune (produits et marques inventés)
  {"id": "U1", "ean": "2000000002002", "categorie": "photo", "nom": "Appareil photo hybride U1 — 24 Mpx, objectif 18-55 mm", "specs": {"marque": "Marque fictive", "type": "Appareil photo hybride", "capteurMpx": 24, "video": "4K", "zoom": "3x (objectif fourni)", "stabilisation": "sur le capteur", "autonomieVues": 400, "poidsKg": 0.45, "garantieAns": 2}, "offres": [{"boutique": "Boutique A", "prix": 649, "livraison": {"prix": 0, "delaiJours": 2}}, {"boutique": "Boutique B", "prix": 669, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.6, "nombre": 520, "repartition": {"5": 364, "4": 94, "3": 26, "2": 10, "1": 26}, "textes": ["Photos superbes, très bonne prise en main.", "Livraison rapide et colis bien emballé.", "Toujours parfait après un an de voyages."]}},
  {"id": "U2", "ean": "2000000002019", "categorie": "photo", "nom": "Caméra sport U2 — 4K, étanche 10 m", "specs": {"marque": "Marque fictive", "type": "Caméra sport", "capteurMpx": 12, "video": "4K", "stabilisation": "numérique", "autonomieVues": 250, "poidsKg": 0.12, "garantieAns": 1}, "offres": [{"boutique": "Boutique A", "prix": 179, "livraison": {"prix": 4.99, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 189, "livraison": {"prix": 0, "delaiJours": 4}}], "avis": {"note": 3.8, "nombre": 310, "repartition": {"5": 131, "4": 74, "3": 43, "2": 25, "1": 37}, "textes": ["Image correcte mais un peu bruitée le soir.", "Colis arrivé en retard.", "Batterie morte au bout de six mois."]}},
  {"id": "U3", "ean": "2000000002026", "categorie": "musique", "nom": "Piano numérique U3 — 88 touches lestées", "specs": {"marque": "Marque fictive", "type": "Piano numérique", "niveau": "débutant à confirmé", "touchesOuCordes": "88 touches lestées", "accessoires": ["pupitre", "pédale", "alimentation"], "poidsKg": 11.5, "garantieAns": 3}, "offres": [{"boutique": "Boutique A", "prix": 449, "livraison": {"prix": 0, "delaiJours": 4}}, {"boutique": "Boutique B", "prix": 469, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.7, "nombre": 640, "repartition": {"5": 448, "4": 115, "3": 32, "2": 13, "1": 32}, "textes": ["Toucher réaliste, très beau son.", "Livré dans les temps, bien emballé.", "Aucun souci après deux ans de pratique quotidienne."]}},
  {"id": "U4", "ean": "2000000002033", "categorie": "musique", "nom": "Guitare électrique U4 — pack débutant avec ampli", "specs": {"marque": "Marque fictive", "type": "Guitare électrique", "niveau": "débutant", "matiere": "tilleul", "touchesOuCordes": "6 cordes", "accessoires": ["ampli 10 W", "câble", "housse"], "poidsKg": 3.4, "garantieAns": 2}, "offres": [{"boutique": "Boutique A", "prix": 199, "livraison": {"prix": 9.99, "delaiJours": 6}}, {"boutique": "Boutique C", "prix": 209, "livraison": {"prix": 0, "delaiJours": 5}}], "avis": {"note": 4.0, "nombre": 280, "repartition": {"5": 145, "4": 70, "3": 31, "2": 14, "1": 20}, "textes": ["Correcte pour débuter, finition moyenne.", "Livraison lente.", "Un micro grésille après quelques mois."]}},
  {"id": "U5", "ean": "2000000002040", "categorie": "outdoor", "nom": "Tente U5 — 3 places, 3 saisons", "specs": {"marque": "Marque fictive", "type": "Tente dôme", "places": 3, "saison": "3 saisons", "impermeabiliteMm": 3000, "dimensionsCm": "210 × 180 × 120", "poidsKg": 3.2, "garantieAns": 2}, "offres": [{"boutique": "Boutique A", "prix": 149, "livraison": {"prix": 0, "delaiJours": 3}}, {"boutique": "Boutique B", "prix": 159, "livraison": {"prix": 0, "delaiJours": 2}}], "avis": {"note": 4.5, "nombre": 870, "repartition": {"5": 608, "4": 157, "3": 44, "2": 17, "1": 44}, "textes": ["Montage facile, solide face au vent.", "Colis reçu rapidement.", "Toujours parfaite après trois étés de camping."]}},
  {"id": "U6", "ean": "2000000002057", "categorie": "outdoor", "nom": "Sac de couchage U6 — confort 5 °C", "specs": {"marque": "Marque fictive", "type": "Sac de couchage", "saison": "été", "temperatureConfortC": 5, "dimensionsCm": "220 × 80", "poidsKg": 1.4, "garantieAns": 1}, "offres": [{"boutique": "Boutique A", "prix": 49, "livraison": {"prix": 4.99, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 55, "livraison": {"prix": 0, "delaiJours": 4}}], "avis": {"note": 3.7, "nombre": 390, "repartition": {"5": 163, "4": 94, "3": 55, "2": 31, "1": 47}, "textes": ["Un peu juste en dessous de 10 °C.", "Livraison en retard.", "La fermeture éclair a cassé au bout de quelques nuits."]}},
  {"id": "U7", "ean": "2000000002064", "categorie": "mode", "nom": "Jean droit U7 — coton biologique", "specs": {"marque": "Marque fictive", "type": "Jean", "matiere": "coton biologique", "coupe": "droite", "tailles": "34 à 50", "couleur": "bleu brut", "entretien": "lavage à 30 °C", "origine": "Portugal"}, "offres": [{"boutique": "Boutique A", "prix": 79, "livraison": {"prix": 0, "delaiJours": 3}}, {"boutique": "Boutique B", "prix": 85, "livraison": {"prix": 0, "delaiJours": 2}}], "avis": {"note": 4.5, "nombre": 1150, "repartition": {"5": 804, "4": 207, "3": 58, "2": 23, "1": 58}, "textes": ["Tissu épais et solide, taille bien.", "Livraison rapide.", "Aucun souci après un an, il ne se déforme pas."]}},
  {"id": "U8", "ean": "2000000002071", "categorie": "mode", "nom": "Pull U8 — laine mélangée", "specs": {"marque": "Marque fictive", "type": "Pull", "matiere": "laine et acrylique", "coupe": "classique", "tailles": "S à XXL", "couleur": "gris chiné", "entretien": "lavage à la main"}, "offres": [{"boutique": "Boutique A", "prix": 45, "livraison": {"prix": 4.99, "delaiJours": 6}}, {"boutique": "Boutique C", "prix": 49, "livraison": {"prix": 0, "delaiJours": 5}}], "avis": {"note": 3.6, "nombre": 430, "repartition": {"5": 181, "4": 103, "3": 60, "2": 34, "1": 52}, "textes": ["Joli mais bouloche vite.", "Colis arrivé en retard.", "Trou au coude après un hiver."]}},
  {"id": "U9", "ean": "2000000002088", "categorie": "chaussures", "nom": "Baskets U9 — cuir, semelle caoutchouc", "specs": {"marque": "Marque fictive", "type": "Baskets", "matiere": "cuir pleine fleur", "semelle": "caoutchouc cousu", "pointures": "36 à 46", "couleur": "blanc", "impermeable": false, "origine": "Portugal"}, "offres": [{"boutique": "Boutique A", "prix": 119, "livraison": {"prix": 0, "delaiJours": 3}}, {"boutique": "Boutique B", "prix": 125, "livraison": {"prix": 0, "delaiJours": 2}}], "avis": {"note": 4.6, "nombre": 980, "repartition": {"5": 686, "4": 176, "3": 49, "2": 20, "1": 49}, "textes": ["Confortables dès le premier jour, finition soignée.", "Livrées rapidement, boîte intacte.", "Toujours parfaites après un an de marche."]}},
  {"id": "U10", "ean": "2000000002095", "categorie": "chaussures", "nom": "Sac à dos U10 — toile, 20 litres", "specs": {"marque": "Marque fictive", "type": "Sac à dos", "matiere": "toile polyester", "couleur": "noir", "impermeable": true}, "offres": [{"boutique": "Boutique A", "prix": 59, "livraison": {"prix": 4.99, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 62, "livraison": {"prix": 0, "delaiJours": 4}}], "avis": {"note": 3.9, "nombre": 360, "repartition": {"5": 152, "4": 86, "3": 50, "2": 29, "1": 43}, "textes": ["Pratique mais coutures fragiles.", "Livraison correcte.", "Une bretelle a cédé après six mois."]}},
  {"id": "U11", "ean": "2000000002101", "categorie": "beaute", "nom": "Crème hydratante U11 — 50 ml, peaux sèches", "specs": {"marque": "Marque fictive", "type": "Crème visage", "contenanceMl": 50, "typePeau": "peaux sèches", "composition": "97 % d'origine naturelle", "parfum": "sans parfum", "origine": "France"}, "offres": [{"boutique": "Boutique A", "prix": 24.9, "livraison": {"prix": 0, "delaiJours": 2}}, {"boutique": "Boutique B", "prix": 26.5, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.6, "nombre": 2100, "repartition": {"5": 1470, "4": 378, "3": 105, "2": 42, "1": 105}, "textes": ["Texture agréable, la peau est vraiment hydratée.", "Colis reçu rapidement et bien emballé.", "J'en suis à mon troisième pot, aucun souci."]}},
  {"id": "U12", "ean": "2000000002118", "categorie": "beaute", "nom": "Eau de parfum U12 — 100 ml", "specs": {"marque": "Marque fictive", "type": "Eau de parfum", "contenanceMl": 100, "parfum": "floral boisé"}, "offres": [{"boutique": "Boutique A", "prix": 69, "livraison": {"prix": 0, "delaiJours": 4}}, {"boutique": "Boutique C", "prix": 74, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 3.9, "nombre": 540, "repartition": {"5": 226, "4": 130, "3": 76, "2": 43, "1": 65}, "textes": ["Joli parfum mais tient peu.", "Livraison lente.", "Le vaporisateur fuit après quelques semaines, défectueux."]}},
  {"id": "U13", "ean": "2000000002125", "categorie": "bijoux", "nom": "Montre U13 — automatique, acier, 100 m", "specs": {"marque": "Marque fictive", "type": "Montre automatique", "matiere": "acier inoxydable", "mouvement": "automatique", "etancheiteM": 100, "dimensionsCm": "4,0", "garantieAns": 3}, "offres": [{"boutique": "Boutique A", "prix": 349, "livraison": {"prix": 0, "delaiJours": 2}}, {"boutique": "Boutique B", "prix": 369, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.7, "nombre": 410, "repartition": {"5": 288, "4": 74, "3": 20, "2": 8, "1": 20}, "textes": ["Très belle finition, précise.", "Livraison soignée et rapide.", "Fonctionne toujours parfaitement après deux ans."]}},
  {"id": "U14", "ean": "2000000002132", "categorie": "bijoux", "nom": "Collier U14 — argent 925, oxyde de zirconium", "specs": {"marque": "Marque fictive", "type": "Collier", "matiere": "argent 925", "pierre": "oxyde de zirconium", "dimensionsCm": "45"}, "offres": [{"boutique": "Boutique A", "prix": 59, "livraison": {"prix": 0, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 64, "livraison": {"prix": 4.99, "delaiJours": 6}}], "avis": {"note": 3.8, "nombre": 290, "repartition": {"5": 121, "4": 70, "3": 41, "2": 23, "1": 35}, "textes": ["Joli mais la chaîne est fine.", "Colis arrivé en retard.", "Le fermoir a cassé au bout de trois mois."]}},
  {"id": "U15", "ean": "2000000002149", "categorie": "alimentation", "nom": "Café en grains U15 — 1 kg, bio", "specs": {"marque": "Marque fictive", "type": "Café en grains", "poidsNetG": 1000, "label": "Agriculture biologique", "origine": "Pérou", "conservation": "à l'abri de la lumière"}, "offres": [{"boutique": "Boutique A", "prix": 21.9, "livraison": {"prix": 0, "delaiJours": 2}}, {"boutique": "Boutique B", "prix": 23.5, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.6, "nombre": 1650, "repartition": {"5": 1156, "4": 297, "3": 82, "2": 33, "1": 82}, "textes": ["Très bon café, arômes intenses.", "Livraison rapide, sachet bien fermé.", "J'en commande depuis un an, toujours aussi bon."]}},
  {"id": "U16", "ean": "2000000002156", "categorie": "alimentation", "nom": "Thé vert U16 — 100 sachets", "specs": {"marque": "Marque fictive", "type": "Thé vert", "poidsNetG": 150, "origine": "Chine", "conservation": "au sec", "nutriscore": "A"}, "offres": [{"boutique": "Boutique A", "prix": 9.9, "livraison": {"prix": 3.99, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 10.9, "livraison": {"prix": 0, "delaiJours": 4}}], "avis": {"note": 3.7, "nombre": 380, "repartition": {"5": 160, "4": 91, "3": 53, "2": 30, "1": 46}, "textes": ["Goût un peu fade.", "Livraison lente.", "Boîte arrivée abîmée."]}},
  {"id": "U17", "ean": "2000000002163", "categorie": "sante", "nom": "Tensiomètre U17 — bras, mémoire 2 utilisateurs", "specs": {"marque": "Marque fictive", "type": "Tensiomètre", "usage": "mesure de la tension au bras", "certification": "dispositif médical CE", "alimentation": "piles", "garantieAns": 5}, "offres": [{"boutique": "Boutique A", "prix": 49.9, "livraison": {"prix": 0, "delaiJours": 2}}, {"boutique": "Boutique B", "prix": 54, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.6, "nombre": 1240, "repartition": {"5": 868, "4": 223, "3": 62, "2": 25, "1": 62}, "textes": ["Mesures fiables, comparées chez mon médecin.", "Colis reçu rapidement.", "Toujours parfait après deux ans."]}},
  {"id": "U18", "ean": "2000000002170", "categorie": "sante", "nom": "Brosse à dents électrique U18", "specs": {"marque": "Marque fictive", "type": "Brosse à dents électrique", "alimentation": "batterie rechargeable", "garantieAns": 2}, "offres": [{"boutique": "Boutique A", "prix": 39.9, "livraison": {"prix": 0, "delaiJours": 4}}, {"boutique": "Boutique C", "prix": 42, "livraison": {"prix": 4.99, "delaiJours": 5}}], "avis": {"note": 3.8, "nombre": 520, "repartition": {"5": 218, "4": 125, "3": 73, "2": 42, "1": 62}, "textes": ["Correcte, un peu bruyante.", "Livraison en retard.", "Ne s'allume plus après huit mois."]}},
  {"id": "U19", "ean": "2000000002187", "categorie": "puericulture", "nom": "Poussette U19 — compacte, dès la naissance", "specs": {"marque": "Marque fictive", "type": "Poussette", "ageMois": "0 à 48", "poidsMaxKg": 22, "norme": "EN 1888", "pliage": "une main", "poidsKg": 7.2, "garantieAns": 2}, "offres": [{"boutique": "Boutique A", "prix": 299, "livraison": {"prix": 0, "delaiJours": 3}}, {"boutique": "Boutique B", "prix": 319, "livraison": {"prix": 0, "delaiJours": 2}}], "avis": {"note": 4.6, "nombre": 760, "repartition": {"5": 532, "4": 137, "3": 38, "2": 15, "1": 38}, "textes": ["Très maniable, pliage facile.", "Livrée rapidement, bien emballée.", "Toujours parfaite après un an tous les jours."]}},
  {"id": "U20", "ean": "2000000002194", "categorie": "puericulture", "nom": "Siège auto U20 — groupe 1/2/3", "specs": {"marque": "Marque fictive", "type": "Siège auto", "ageMois": "9 à 144", "poidsMaxKg": 36, "norme": "R44/04", "poidsKg": 6.5, "garantieAns": 2}, "offres": [{"boutique": "Boutique A", "prix": 129, "livraison": {"prix": 0, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 135, "livraison": {"prix": 9.99, "delaiJours": 6}}], "avis": {"note": 3.8, "nombre": 340, "repartition": {"5": 142, "4": 82, "3": 48, "2": 27, "1": 41}, "textes": ["Installation compliquée.", "Colis arrivé en retard.", "Une sangle s'est effilochée après six mois."]}},
  {"id": "U21", "ean": "2000000002200", "categorie": "jouets", "nom": "Jeu de construction U21 — 1 200 pièces", "specs": {"marque": "Marque fictive", "type": "Jeu de construction", "ageMin": 8, "pieces": 1200, "piles": "non", "dimensionsCm": "38 × 26 × 9"}, "offres": [{"boutique": "Boutique A", "prix": 89, "livraison": {"prix": 0, "delaiJours": 2}}, {"boutique": "Boutique B", "prix": 94, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.8, "nombre": 1430, "repartition": {"5": 1000, "4": 257, "3": 72, "2": 29, "1": 72}, "textes": ["Pièces de qualité, notice très claire.", "Colis reçu rapidement.", "Toujours parfait, reconstruit plusieurs fois."]}},
  {"id": "U22", "ean": "2000000002217", "categorie": "jouets", "nom": "Jeu de société U22 — 2 à 6 joueurs", "specs": {"marque": "Marque fictive", "type": "Jeu de société", "ageMin": 10, "joueurs": "2 à 6", "pieces": 180}, "offres": [{"boutique": "Boutique A", "prix": 34.9, "livraison": {"prix": 4.99, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 36, "livraison": {"prix": 0, "delaiJours": 4}}], "avis": {"note": 3.9, "nombre": 450, "repartition": {"5": 189, "4": 108, "3": 63, "2": 36, "1": 54}, "textes": ["Amusant mais règles confuses.", "Livraison lente.", "Des cartes se sont abîmées vite, fragile."]}},
  {"id": "U23", "ean": "2000000002224", "categorie": "loisirs-creatifs", "nom": "Kit de peinture U23 — 48 tubes acryliques", "specs": {"marque": "Marque fictive", "type": "Kit de peinture", "contenu": "48 tubes, 6 pinceaux, palette", "ageMin": 8, "niveau": "tous niveaux"}, "offres": [{"boutique": "Boutique A", "prix": 29.9, "livraison": {"prix": 0, "delaiJours": 3}}, {"boutique": "Boutique B", "prix": 32, "livraison": {"prix": 0, "delaiJours": 2}}], "avis": {"note": 4.5, "nombre": 690, "repartition": {"5": 484, "4": 124, "3": 34, "2": 14, "1": 34}, "textes": ["Couleurs vives, bonne qualité.", "Livraison rapide.", "Aucun souci, les tubes ne sèchent pas."]}},
  {"id": "U24", "ean": "2000000002231", "categorie": "loisirs-creatifs", "nom": "Maquette U24 — voilier en bois", "specs": {"marque": "Marque fictive", "type": "Maquette", "contenu": "pièces en bois, colle, voiles", "ageMin": 14, "niveau": "confirmé", "dimensionsCm": "60 × 45"}, "offres": [{"boutique": "Boutique A", "prix": 79, "livraison": {"prix": 0, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 84, "livraison": {"prix": 6.99, "delaiJours": 6}}], "avis": {"note": 3.7, "nombre": 180, "repartition": {"5": 76, "4": 43, "3": 25, "2": 14, "1": 22}, "textes": ["Pièces mal découpées.", "Colis arrivé en retard.", "Une pièce manquante, renvoyé."]}},
  {"id": "U25", "ean": "2000000002248", "categorie": "livres", "nom": "Roman U25 — poche", "specs": {"marque": "Éditeur fictif", "type": "Livre de poche", "auteur": "Auteur fictif", "pages": 384, "format": "poche", "langue": "français", "parution": "2026"}, "offres": [{"boutique": "Boutique A", "prix": 8.9, "livraison": {"prix": 0, "delaiJours": 2}}, {"boutique": "Boutique B", "prix": 8.9, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.6, "nombre": 2300, "repartition": {"5": 1610, "4": 414, "3": 115, "2": 46, "1": 115}, "textes": ["Impossible à lâcher, très bien écrit.", "Reçu rapidement, en parfait état.", "Relu deux fois, toujours aussi bon."]}},
  {"id": "U26", "ean": "2000000002255", "categorie": "livres", "nom": "Agenda U26 — 2027, format A5", "specs": {"marque": "Éditeur fictif", "type": "Agenda", "pages": 352, "format": "A5", "langue": "français", "parution": "2026"}, "offres": [{"boutique": "Boutique A", "prix": 14.9, "livraison": {"prix": 2.99, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 15.9, "livraison": {"prix": 0, "delaiJours": 4}}], "avis": {"note": 3.8, "nombre": 240, "repartition": {"5": 100, "4": 58, "3": 34, "2": 19, "1": 29}, "textes": ["Papier un peu fin.", "Livraison lente.", "La reliure s'est décollée après trois mois."]}},
  {"id": "U27", "ean": "2000000002262", "categorie": "animalerie", "nom": "Croquettes chien U27 — 12 kg, adulte", "specs": {"marque": "Marque fictive", "type": "Croquettes", "animal": "chien", "age": "adulte", "poidsNetKg": 12, "composition": "30 % de viande fraîche", "origine": "France"}, "offres": [{"boutique": "Boutique A", "prix": 54.9, "livraison": {"prix": 0, "delaiJours": 2}}, {"boutique": "Boutique B", "prix": 57, "livraison": {"prix": 0, "delaiJours": 3}}], "avis": {"note": 4.6, "nombre": 1820, "repartition": {"5": 1274, "4": 328, "3": 91, "2": 36, "1": 91}, "textes": ["Mon chien adore, digestion parfaite.", "Livraison rapide, sac intact.", "Aucun souci depuis un an."]}},
  {"id": "U28", "ean": "2000000002279", "categorie": "animalerie", "nom": "Arbre à chat U28 — 120 cm", "specs": {"marque": "Marque fictive", "type": "Arbre à chat", "animal": "chat", "composition": "bois aggloméré, sisal", "poidsNetKg": 14}, "offres": [{"boutique": "Boutique A", "prix": 79, "livraison": {"prix": 0, "delaiJours": 5}}, {"boutique": "Boutique C", "prix": 85, "livraison": {"prix": 9.99, "delaiJours": 6}}], "avis": {"note": 3.7, "nombre": 410, "repartition": {"5": 173, "4": 98, "3": 57, "2": 33, "1": 49}, "textes": ["Mon chat l'utilise mais il bouge un peu.", "Colis arrivé en retard et abîmé.", "Le sisal s'est défait après quelques mois."]}},
  {"id": "U29", "ean": "2000000002286", "categorie": "auto", "nom": "Pneu été U29 — 205/55 R16", "specs": {"marque": "Marque fictive", "type": "Pneu été", "compatibilite": "voitures citadines et compactes", "dimensions": "205/55 R16 91V", "norme": "étiquette UE : A / A / 69 dB", "saison": "été", "garantieAns": 5}, "offres": [{"boutique": "Boutique A", "prix": 89, "livraison": {"prix": 0, "delaiJours": 3}}, {"boutique": "Boutique B", "prix": 94, "livraison": {"prix": 0, "delaiJours": 2}}], "avis": {"note": 4.6, "nombre": 1340, "repartition": {"5": 938, "4": 241, "3": 67, "2": 27, "1": 67}, "textes": ["Très bonne tenue de route sous la pluie.", "Livraison rapide au garage.", "Toujours parfait après 30 000 km."]}},
  {"id": "U30", "ean": "2000000002293", "categorie": "auto", "nom": "Casque moto U30 — intégral", "specs": {"marque": "Marque fictive", "type": "Casque intégral", "compatibilite": "tailles XS à XL", "norme": "ECE 22.06", "garantieAns": 2}, "offres": [{"boutique": "Boutique A", "prix": 149, "livraison": {"prix": 0, "delaiJours": 4}}, {"boutique": "Boutique C", "prix": 159, "livraison": {"prix": 0, "delaiJours": 5}}], "avis": {"note": 3.8, "nombre": 370, "repartition": {"5": 155, "4": 89, "3": 52, "2": 30, "1": 44}, "textes": ["Correct mais bruyant à haute vitesse.", "Livraison lente.", "La visière s'est rayée vite, fragile."]}},
];

// Dans l'extension (sans `module`), `catalogue` et `revendeurs` restent lisibles par les scripts suivants.
if (typeof module !== 'undefined') module.exports = { catalogue, revendeurs };
