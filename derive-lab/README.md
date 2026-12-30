# Dérive Lab

Jeu de dérivation en TypeScript et React, pour ordinateur, tablette et téléphone.

Jouer : https://tigreoslam23.github.io/Exerciseurs-Term-SpeMaths/derive-lab/

## Parcours de Première

1. Constantes et identité : dérivées de c et de x.
2. Fonctions linéaires-affines : règle (ax+b)′ = a annoncée directement, a non nul.
3. Fonctions puissances : xⁿ, de n = 2 à n = 10.
4. Forme k × u(x) : identification et conservation du coefficient relatif non nul.
5. Somme de deux fonctions : identification de u et v, puis deux champs simultanés.
6. Fonction inverse : premier exemple 2/x, réécriture 2 × 1/x donnée.
7. Racine carrée : vraie barre de radical et coefficient de la fraction réduit.
8. Fonction exponentielle.
9. Sommes de deux à quatre fonctions : un bloc par terme et un signe +/− indépendant.
10. Produit : identification, dérivées, substitution par glisser-déposer, simplification.
11. Quotient : homographies non constantes, puis fractions de polynômes de degrés différents dont le degré maximal vaut 3.
12. Inverse d’une fonction u : u polynomiale de degré 1 à 5 ou combinaison de références ; calcul de u′, puis glisser-déposer de u′ et u dans les deux champs. Le signe moins et le carré sont ajoutés par l’élève au clavier, sans développer le dénominateur. Le clic carte puis destination fonctionne aussi.
13. Composée affine : six cartes mélangées (a, b et quatre références) pour identifier a, g et b ; calcul de g′(x), puis de g′(ax+b) avec la dérivée précédente visible ; assemblage de a et g′(ax+b) par glisser-déposer ou clic avant la conclusion simplifiée.

Les approfondissements de Terminale sont conservés dans leur onglet.
Les exposants, les familles des sommes et les degrés des quotients progressent avec les exercices terminés. L’exploration libre fait aussi avancer cette difficulté pendant la session, sans modifier les XP.

## Interface et saisie

- Clavier à droite des réponses à partir de 701 px ; sous la réponse sur smartphone.
- Clavier natif mobile désactivé ; saisie au clavier physique et collage possibles.
- Touche fraction à deux cases, sélection du numérateur en premier, cases directement sélectionnables et bouton « Case suivante ».
- Touche générale a^□ : complète l’exposant de l’expression précédente. Sans base, elle propose aussi une case pour la base. Les raccourcis x² et a² restent disponibles.
- Touche (□) et sélection de l’intérieur ; toucher « ) » permet de sortir d’une parenthèse déjà fermée sans la doubler.
- Effacement d’un caractère, gomme « Vider » et flèche vers la case suivante réunis sur une ligne. Libellés courts sur grand écran, icônes sur smartphone, noms accessibles et indication au maintien du doigt.
- Après un exposant numérique, une opération ou un nouveau facteur reprend la ligne principale ; les chiffres continuent l’exposant pour permettre 10, −12, etc. La flèche permet également de sortir explicitement d’un exposant complété, y compris celui d’une exponentielle composée.
- La flèche parcourt ensuite les cases vides des fractions et des exposants, puis les autres blocs de réponse ; elle est inactive s’il n’en reste aucune.
- Bloc repliable « Mes raccourcis » : trois réussites propres gagnent les références de la compétence (2x et 3x² pour les puissances, −1/x², 1/(2√x), eˣ, 1/x, cos(x), −sin(x)). Six touches visibles au maximum, puis « Tous mes raccourcis ».
- Les raccourcis sont disponibles dans les deux niveaux, sans choix automatique selon la question. Ils s’insèrent au curseur ; un facteur est parenthésé si nécessaire, par exemple 5(2x). La progression existante détermine les touches déjà gagnées, sans nouvelle sauvegarde à migrer.
- Écriture mathématique Computer Modern avec fractions, primes et radicaux ; aucune dépendance CDN.
- Bouton de taille des explications : 100 %, 110 %, 120 %, préférence conservée localement.
- Bouton info de la compétence sélectionnée : statistiques dépliées dans la colonne gauche, entre deux compétences. Sur écran étroit, ce bouton est près du titre.
- Un dépôt incorrect conserve l’étape et permet de recommencer. Les cartes peuvent aussi être associées par deux clics ou au clavier.

## Laboratoire libre (version de développement)

- Choisis une expression personnelle ou un nouvel exemple. Le clavier mathématique est commun aux ateliers et peut être replié.
- **Étape par étape** : reconnais la règle principale, dérive les fonctions intermédiaires et conclus. Un indice indique la règle de chaque sous-calcul.
- **Calcul direct** : vérifie la dérivée finale sans devoir effectuer les étapes. Passe librement d’un mode à l’autre ; l’expression, les réponses et les étapes validées restent les mêmes pendant ce calcul.
- Les activités libres ne donnent aucun XP et ne modifient pas les statistiques ou déblocages des ateliers.
- Les expressions reconnues sont les sommes, produits, quotients, puissances entières usuelles, exponentielles, logarithmes, racines et fonctions trigonométriques. Les puissances générales comme x^x et les domaines trop restreints sont signalés.
- Le moteur produit une dérivée formelle, puis compare les réponses en plusieurs points du domaine de la fonction et de sa dérivée. Ce contrôle numérique n’est pas une preuve d’équivalence sur tout le domaine.
- `npm test` comprend aussi les tests du moteur du Laboratoire et du passage guidé/direct dans le DOM.

## Progression

Trois réussites sans erreur ni indice dans les prérequis ouvrent la suite. La maîtrise demande au moins dix exercices et 80 % de réussites sans aide. Un exercice propre vaut 30 XP, un exercice aidé ou corrigé 10 XP. Les vingt derniers résultats sont conservés.

La migration vers la version 2 regroupe les anciens résultats « constantes + identité », « coefficient + signes » et « puissances + carrés/cubes », sans ajouter d’XP. Les compétences déjà pratiquées restent accessibles. La progression est locale au navigateur, sans synchronisation entre appareils.

## Développement

```sh
npm ci
npm run typecheck
npm test
npm run dev
```

`npm test` compile l’application puis vérifie les générateurs par différences finies, la migration, les treize parcours complets dans un DOM de test, les champs simultanés, les fractions et leur ordre de saisie, les signes, le radical et les boutons d’interface.

- `curriculum.ts` : parcours de Première et génération des exercices.
- `learning-workshop.tsx` : étapes, identification et réponses multiples.
- `math-entry.tsx` : champs mathématiques et clavier commun.
- `keyboard-model.ts` : déblocage des raccourcis, insertion et navigation des cases.
- `math-display.tsx` : présentation des fractions, racines, puissances et primes.
- `math-engine.ts` : lecture et comparaison numérique des expressions.
- `rule-assembly.tsx` : substitution dans les règles du produit et du quotient.
- `fraction-sources.tsx` : placement de u et u′ dans la fraction de C12.
- `app.tsx` : navigation, progression, installation et approfondissements.
- `styles.css` : présentation responsive.

Les expressions utilisateur ne sont jamais exécutées comme du JavaScript. La comparaison en plusieurs points reste une vérification numérique, pas une preuve symbolique.

## Publication et mode hors connexion

`npm run build` produit `app.js`, met à jour les URL de contenu dans `index.html` et renouvelle le cache de `sw.js`. Les fichiers compilés sont conservés dans le dépôt pour GitHub Pages ; `dist/` est une sortie locale de compilation.

Après une première ouverture complète avec Internet, l’application peut fonctionner hors connexion. Sur Android, ouvrir le lien dans Chrome puis utiliser Installer ; sur iPhone/iPad, utiliser Safari → Partager → Sur l’écran d’accueil. La progression reste propre à l’appareil et au navigateur.

## Studio 2

Les ateliers utilisent une navigation à icônes et deux commandes repliables : **Compétences** (tiroir sur les petits écrans) et **Clavier**. Le calcul et les champs saisis restent en place lors du repli. Plein écran lorsque le navigateur le permet. Les règles mathématiques et la progression ne changent pas.

### Studio 2.1 — Laboratoire

La correction réduit les polynômes à coefficients entiers, les coefficients, les fractions numériques et certains facteurs communs (notamment exponentiels). Elle conserve les dénominateurs factorisés, les puissances composées et l’expression de départ pour les vérifications. Le séparateur vertical se déplace au doigt, à la souris ou avec les flèches du clavier ; un double-clic le réinitialise. La largeur est mémorisée localement.

### Entraînement autonome
Choisir Première, Terminale ou les deux, les compétences, puis une série de 5, 10 ou 20 exercices. La règle n'est pas donnée au départ ; indices et correction sont disponibles à la demande. Le bilan distingue réussite immédiate, réussite après aide/essai et correction consultée, et permet de retravailler les compétences difficiles. Sans chrono ni XP, la série reste active tant que la page reste ouverte.

### Défis
Sprint : 10 dérivées en 5 minutes ; Sans faute : 10 dérivées, arrêt à la première erreur ; Endurance : 15 dérivées, arrêt à la troisième erreur. Choix du niveau, une réponse par question, pas d'indice, corrections simplifiées au bilan. Les passages comptent comme erreurs. Records personnels séparés par défi et niveau, stockés sur l'appareil, sans modifier les XP. Le chronomètre du Sprint continue lors d'un changement d'onglet ; un abandon n'enregistre pas de record.
