# Changelog – Frienda Tracker (site web)
## 3.3.0 – Application et nouvelle interface mobile

### Application
- Le site s’installe sur l’écran d’accueil et s’ouvre en plein écran.

### Mobile
- Nouvel en-tête et barre de navigation flottante.
- Menu « Plus » en panneau qui monte du bas.
- Cartes, boutons et filtres adaptés au tactile.
- Les panneaux se ferment en glissant vers le bas.

### Nouveautés
- Numéro de version cliquable qui ouvre ce changelog.

### En jeu
- Les commandes `/site` et `/link` donnent le lien du tracker.

## 3.2.0 – Tchat, séries et contenu des shulkers

### Chat IG (nouvelle page)
- Messages en direct, du plus récent au plus ancien, chargés par 100 (« Charger plus »).
- Filtres recherche par joueur ou dans le texte.
- Chiffres clés : messages, joueurs au tchat, dernier message.
- Classement « Plus bavards », cliquable pour filtrer sur un joueur.

### Nouvelles statistiques
- **Messages envoyés**.
- **Série de connexion** et **Meilleure série**, comptées en jours à l’heure de Paris. Par défaut, 1 minute de jeu suffit pour valider un jour.
- Badge flamme dans l’en-tête du profil.

### Statistiques du serveur
- Section **Tchat** : messages, joueurs au tchat, plus bavard, messages par jour et par heure, top 6 sur la période.

### Marché
- Bouton œil sur les conteneurs : inventaire de 27 emplacements, avec le nom de l’objet au survol ou au toucher.
- La recherche porte aussi sur le contenu des conteneurs.
- Toutes les images des objets se chargent désormais, grâce au dossier `assets`.
- Icônes pré-rendues dans `assets/items/`, avec les textures Minecraft 1.21.11 en secours.

### Réglages et nettoyage
- Nouveaux fichiers `chat.js`, `chatStats.js` et `streaks.js`.
- Suppression du doublon `profil.js` inutilisé à la racine.

## 3.1.0 – Évolution et mobile

### Profil
- Graphique d’évolution en **Cumul** (courbe) ou en gains **Par jour, Par semaine, Par mois** (barres).
- Radar et écarts face à la **médiane** du serveur, en plus de la moyenne et du record.

### Mobile
- Barre de navigation en bas : Classements, Profils, Stats, Live, Plus.
- Panneau d’évolution réorganisé sur petit écran.

## 3.0.1 – Liens et correctifs

### Ajouts
- Liens **Map** (Lodeway) et **Guide Friendais** dans le menu.
- Favicon.

### Corrections
- Graphique d’évolution : chargement des 500 relevés les plus **récents**, et non les plus anciens.
- Succès : emojis remplacés par des icônes.

## 3.0.0 – Nouveau design

### Interface
- Thème sombre quasi monochrome (vert et rouge réservés aux informations), police Geist, icônes Lucide.
- Menu latéral **réductible**, groupé en « Joueurs » et « Serveur ».
- Barre du haut : titre de la page, joueurs en ligne, copie de l’IP.

### Pages
- Classements : joueurs suivis, temps de jeu, blocs cassés, distance, et section Recordmen (quatre catégories).
- Podium : places 4 à 10.
- Comparateur : mise en avant d’un joueur au survol, couleur et forme de point propres à chacun.
- Profil : succès en blocs repliables avec progression, écarts avec le serveur, 25 dernières sessions.
- Marché : recherche par objet ou vendeur, filtre par monnaie, tri par date, prix ou nom, chiffres clés.
- Statistiques : en-têtes retravaillés, graphiques neutres avec le pic en blanc.

### Technique
- Composants et thème partagés (`ui.js`, `theme.js`, `icons.js`).
- Nettoyage des canaux en direct, timers et graphiques au changement de page.
- Titre de l’onglet du navigateur adapté à la page.

## 2.2.0 – Marché et profils enrichis

### Marché (nouvelle page)
- Cours d’un objet (30 jours, 3 mois ou tout), en huit monnaies.
- Boutique paginée, ventes récentes actualisées en direct.
- Top vendeurs, acheteurs et objets échangés.

### Profil
- **Succès** (tous, débloqués, verrouillés).
- **Favoris** et lien partageable.
- **Skin 3D** orientable.
- Aperçu en direct de la carte joueur.
- Évolution sur une semaine, un mois, un an ou tout.
- Radar face à la moyenne ou au record.

### Comparateur
- URL partageable et export en image.
- Ordre des joueurs modifiable par glisser-déposer.
- Pourcentages affichés sur les valeurs.

### Menu
- Lien vers le **Wiki**.

## 2.1.0 – Mobile et statistiques serveur

### Ajouts
- **Menu mobile**.
- Comparateur : graphique **radar** normalisé sur le record du serveur.
- Profil : radar face à la moyenne, barres de rang par catégorie, choix des statistiques de la carte joueur (3 maximum).

### Refonte des statistiques du serveur
- Cinq sections : Pouls, Joueurs, Combat, Records, Profil.
- Joueurs actifs, sessions et durée moyenne par jour, avec le détail d’une journée au clic.
- Nouveaux joueurs, durée des sessions, ancienneté de la dernière connexion.
- Ratio K/D global et top 6 individuel.
- La carte de chaleur est remplacée par des graphiques par heure et par jour.

## 2.0.0 – Refonte complète

Le classement sur une seule page devient **Frienda Tracker**, avec un menu latéral.

### Pages
- **Classements** : tri par catégorie et détail par joueur.
- **Comparateur** : 2 à 4 joueurs.
- **Podium** : top 3 par catégorie.
- **Profils** : statut en ligne, historique, sessions et carte joueur exportable.
- **Statistiques du serveur** : activité par semaine, mois, année ou total.
- **Live Feed** : exploits, dépassements, arrivées et départs en direct.

### Technique
- Code découpé en `css/` et `js/`, client Supabase, Chart.js, configuration Vercel.
- Logo, nombre de joueurs et copie de l’IP du serveur.
- Licence « All Rights Reserved » indiquée dans le README.

### Retiré
- Copie du classement au format Discord.

## 1.0.0 – Première version

- Une seule page, avec classement général et par catégorie.
- Recherche instantanée d’un joueur.
- Détail dépliable des statistiques et vue graphique.
- Podium exportable en image et Hall of Fame.
- Comparateur jusqu’à 4 joueurs.
- Bouton « Copier pour Discord ».
