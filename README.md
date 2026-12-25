# Révision de cours v1.1

Application HTML, JavaScript et Tailwind CSS pour réviser des concepts et des questions-réponses. L’archive inclut la feuille de style compilée et deux cartes de démonstration de **Sellerie-Maréchalerie**, aux pages 7 et 14 du manuel.

## Nouveautés de la version 1.1

- Une seule page HTML, deux vues **Réviser** et **Mes cartes**. Une seule vue est montée dans le DOM ; les lignes ne sont jamais générées au démarrage ni pendant une séance.
- Pagination de 20 cartes, navigation en haut et en bas de la liste, saisie du numéro de page, accès direct à la première et à la dernière page.
- Recherche sur toute la collection : cours, type, question, réponse et page, sans distinction d’accents ou de casse. Elle ne modifie pas les cartes choisies pour l’apprentissage.
- Filtre de cours partagé entre les deux vues. Au-delà de 80 cours, un champ permet de retrouver un cours sans générer des milliers d’options ; le cours actif reste accessible. Le formulaire propose au maximum 20 suggestions.
- Le passage d’une vue à l’autre préserve la séance, le formulaire, la recherche et la page courante. L’édition d’une carte préserve son identifiant et son compteur.
- Sauvegardes locales, import/export JSON, paquets de révision et fonctionnement hors ligne inchangés. Le stockage utilise la même clé et le même format JSON. Le cache PWA passe de v2 à v3.
- Aucune nouvelle dépendance. La feuille de style compilée incluse permet un déploiement direct.

### Mise à jour du dépôt GitHub existant

Exporte une sauvegarde JSON au préalable. Remplace uniquement ces huit fichiers, en conservant leurs chemins :
- index.html
- js/app.js
- css/app.css
- css/input.css
- service-worker.js
- package.json
- package-lock.json
- README.md

L’archive de mise à jour contient exactement ces fichiers. Ne remplace pas ton fichier cartes.json ni les icônes ou le manifeste. Publie les huit fichiers dans un seul commit, puis recharge l’application après activation du nouveau service worker. Ne supprime pas les données du site : cela effacerait aussi les cartes enregistrées.

La base utilisée pour cette mise à jour est l’archive Révision Cours du 12 décembre 2026 (dernière version enregistrée), non le contenu actuel du dépôt distant. Si tu as modifié ces fichiers depuis, compare les versions avant remplacement.

### Tests et mesures

Mesures dans Chromium, profil mobile : version précédente, 112 éléments HTML avec les deux cartes d’exemple et 7 116 avec 1 002 cartes. Après mise à jour : 72 éléments en vue Réviser (collection à 1 002 cartes), 229 en vue Mes cartes avec 1 002 ou 10 002 cartes ; 324 éléments avec 11 002 cartes réparties sur 1 003 cours. Le score EcoIndex devra être mesuré sur le site publié.

Essais réussis : actualisation de la PWA et reprise d’une ancienne séance, filtre et pagination, recherche, révisions et paquets, création/modification/suppression, imports par fusion et remplacement, export (écriture simulée), et utilisation hors ligne. Aucune erreur JavaScript durant ces essais.

## Tester sous Linux

Décompresse l’archive. Ouvre un terminal dans le dossier `Revision-Cours`, puis lance :

```bash
python3 -m http.server 8000
```

Ouvre [http://localhost:8000](http://localhost:8000). Le serveur local permet de charger les exemples JSON et d’activer le service worker. Arrête-le avec `Ctrl+C`.

## Tester sous Windows 11

1. Fais un clic droit sur l’archive ZIP et choisis **Extraire tout**.
2. Ouvre le dossier `Revision-Cours` qui contient `index.html`. Dans la barre d’adresse de l’Explorateur de fichiers, tape `cmd`, puis appuie sur **Entrée**. L’invite de commandes s’ouvre dans le bon dossier.
3. Vérifie que Python 3 est disponible avec `py --version`. Si `py` est inconnu, essaie `python --version`. Si aucune commande n’affiche une version de Python 3, installe Python depuis [python.org/downloads/windows](https://www.python.org/downloads/windows/), puis rouvre l’invite de commandes.
4. Lance le serveur local :

   ```bat
   py -m http.server 8000 --bind 127.0.0.1
   ```

   Si c’est la commande `python` qui fonctionne sur ton PC, utilise `python -m http.server 8000 --bind 127.0.0.1`.

5. Laisse la fenêtre de commande ouverte et visite [http://localhost:8000](http://localhost:8000) dans Edge ou Chrome. Utilise cette adresse pour que le navigateur puisse charger les cartes JSON et activer le mode hors connexion.
6. Pour arrêter le serveur, reviens dans la fenêtre de commande et appuie sur **Ctrl+C**.

## Publier et installer sur téléphone

1. Place le contenu du dossier `Revision-Cours` à la racine d’un nouveau dépôt GitHub.
2. Dans **Settings → Pages**, sélectionne **Deploy from a branch**, la branche `main` et le dossier **/ (root)**, puis enregistre.
3. Ouvre l’adresse HTTPS de GitHub Pages sur le téléphone. Utilise **Installer** si le bouton apparaît, ou la commande **Ajouter à l’écran d’accueil** du navigateur.
4. Fais une première ouverture en ligne pour mettre les fichiers en cache. Recharge ensuite la page pour tester le mode avion.

La PWA autorise le portrait et le paysage. Active la rotation automatique dans les réglages du téléphone. En paysage et à partir de 640 pixels de large, la question et sa réponse révélée s’affichent côte à côte sur les navigateurs récents.

## Mettre à jour une installation existante

Remplace les fichiers de l’application à leur emplacement habituel et rouvre la même adresse dans le même navigateur pour retrouver tes cartes. Une fois la mise à jour en ligne, recharge la page. Si l’ancienne version s’affiche encore, ferme l’application et ses onglets, puis rouvre-la en ligne.

## Réviser et sauvegarder

- Sélectionne un cours ou **Tous les cours**, puis choisis **Cartes par paquet**. Tu peux faire des paquets de 5, 10, 15 ou 20 cartes, ou placer toutes les cartes sélectionnées dans un seul paquet. Le dernier paquet peut être plus petit.
- Choisis **Les moins validées d’abord** pour commencer par les cartes qui ont le moins de validations dans le cours sélectionné. Les cartes à égalité sont mélangées. Tu peux aussi garder **Aléatoire** pour mélanger toutes les cartes du cours.
- Après avoir affiché la réponse, choisis **Bon** pour valider la carte ou **À revoir** pour la remettre à la fin du paquet. Passe au paquet suivant quand toutes ses cartes sont validées.
- Chaque clic sur **Bon** ajoute une validation. Le total est visible dans **Liste des cartes**. Les cartes existantes commencent à zéro si leur ancien fichier ou enregistrement ne contient aucun compteur.
- La collection et la séance sont enregistrées dans le navigateur, sur l’appareil utilisé. **Reprendre la séance** retrouve l’état enregistré. Une séance utilise les cartes telles qu’elles étaient à son démarrage.
- La liste est accessible dans **Mes cartes**, avec 20 cartes par page. Le filtre de cours est partagé entre les deux vues ; la recherche textuelle s’applique uniquement à la consultation de la collection, pas au lancement d’une séance. Utilise le formulaire pour créer une carte et saisis un nouveau nom de cours pour l’ajouter au filtre.
- **Exporter JSON** sauvegarde toutes les cartes et leurs compteurs, tous cours confondus. Lorsque le navigateur le permet, il propose de choisir le nom et le dossier et peut rouvrir le dernier dossier utilisé. Sinon, le navigateur télécharge le fichier sous le nom choisi.
- À l’importation, **Ajouter les cartes** conserve la collection et ignore les doublons identiques. **Remplacer la collection** restaure le contenu d’un fichier et ferme la séance en cours après confirmation. L’export contient les cartes, tandis que la séance est enregistrée localement.

## Format JSON

Le fichier `cartes.json` contient les exemples. Il sert de collection initiale sur un navigateur sans sauvegarde existante. Pour ajouter des cartes sur un appareil déjà utilisé, passe par **Importer JSON**.

```json
{
  "version": 1,
  "cartes": [
    {
      "cours": "Sellerie-Maréchalerie",
      "type": "question",
      "question": "Quels sont les outils du parage ?",
      "reponse": "Rogne-pied, mailloche, tenaille à parer, rainette et râpe.",
      "page": 14
    }
  ]
}
```

Les champs `cours`, `question` et `reponse` sont obligatoires. Pour une définition, renseigne `"type": "definition"` et écris le concept dans `question`. Le type par défaut est `question`. La page est facultative et accepte un nombre ou un texte, par exemple `"14–16"`.

Le champ facultatif `revisions` contient le nombre de validations. Il vaut zéro par défaut.

## Modifier les styles

Les styles compilés sont inclus. Pour les régénérer après modification de la source Tailwind, utilise `npm ci` puis `npm run build:css` dans le dossier de l’app. Si tu publies une mise à jour des fichiers, incrémente aussi la version du cache dans `service-worker.js`.
