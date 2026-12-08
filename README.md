# Le Grimoire des 365 Bizarreries

Calendrier interactif créé pour **Async**, à offrir au Secret Santa de Noël 2026.

- Première case : **1er janvier 2027**
- Dernière case : **31 décembre 2027**
- Une nouvelle case par jour, à minuit selon le fuseau **Europe/Paris**
- Les anciennes cases restent consultables ; les futures sont verrouillées
- 365 contenus distincts : fantasy, humour absurde, cuisine, culture geek, énigmes, anecdotes, mini-jeux, défis et pauses douceur
- Cases légendaires, jalons, Noël et surprise finale
- Responsive téléphone / tablette / ordinateur
- Progression et quêtes accomplies sauvegardées dans le navigateur
- Fonctionne hors connexion après la première visite sur un hébergement HTTPS

## Mise en ligne la plus simple

Le dossier est un site statique : aucun serveur ni base de données n’est nécessaire.

### Option A — GitHub Pages

1. Créer un nouveau dépôt GitHub.
2. Déposer **tout le contenu de ce dossier** à la racine du dépôt.
3. Dans **Settings → Pages**, choisir `Deploy from a branch`, branche `main`, dossier `/ (root)`.
4. Attendre la publication, puis offrir l’URL obtenue à Async.

### Option B — Netlify Drop

1. Aller sur `https://app.netlify.com/drop`.
2. Glisser-déposer ce dossier décompressé.
3. Netlify fournit immédiatement une URL HTTPS partageable.

Le fichier `index.html` peut être ouvert directement pour un aperçu, mais l’installation sur l’écran d’accueil et le mode hors connexion nécessitent un hébergement HTTP(S).

## Tester les cases avant 2027

Dans `app.js`, au début du fichier, se trouve cette ligne :

```js
const AUTHOR_PREVIEW_DATE = null;
```

Remplacer temporairement `null` par une date de 2027 :

```js
const AUTHOR_PREVIEW_DATE = '2027-06-21';
```

Cela simule le déverrouillage jusqu’au 21 juin. **Remettre impérativement `null` avant de publier le cadeau.**

Pour vérifier la finale, utiliser temporairement :

```js
const AUTHOR_PREVIEW_DATE = '2027-12-31';
```

## Personnalisation rapide

- Textes de la page d’accueil : `index.html`
- Couleurs et apparence : variables au début de `styles.css`
- Les 365 surprises : `surprises.js`
- Logique de date et interactions : `app.js`
- Illustration de Gorgonzor : `assets/gorgonzor.webp` et sa version PNG

## Note sur le verrouillage

Le calendrier utilise la date du navigateur interprétée dans le fuseau `Europe/Paris`. C’est la solution adaptée à un cadeau statique, gratuit et simple à héberger. Comme pour tout site purement statique, une personne très déterminée peut examiner les fichiers sources ou modifier l’horloge de son appareil. Un verrouillage inviolable demanderait un serveur avec une heure de référence et une authentification.

## Données locales

Le site n’envoie aucune donnée personnelle. Il conserve seulement, dans le stockage local du navigateur :

- les cases déjà lues ;
- les défis marqués comme accomplis ;
- le réglage des petits sons magiques.

Pour recommencer à zéro, supprimer les données du site dans les réglages du navigateur.
