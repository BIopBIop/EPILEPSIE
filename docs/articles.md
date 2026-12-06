# Feature Articles

Affiche sur `/articles` les derniers articles d'Épilepsie-France et de la Fondation
Française pour la Recherche sur l'Épilepsie, avec leur contenu, leur image à la une et
un lien vers l'URL d'origine.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`sources.ts`](../features/articles/sources.ts) | Liste des sites sources (nom et URL de base). |
| [`types.ts`](../features/articles/types.ts) | Types `Article`, `ArticleSource` et `ArticlesResult`. |
| [`fetch-articles.ts`](../features/articles/fetch-articles.ts) | Appelle l'API REST WordPress de chaque source, nettoie le HTML et fusionne les résultats. |
| [`ArticleCard.tsx`](../features/articles/ArticleCard.tsx) | Carte d'un article : image, extrait, bouton de lecture, lien vers l'original. |
| [`ArticleReader.tsx`](../features/articles/ArticleReader.tsx) | Client Component : bouton de lecture et mise en forme du contenu de l'article, affiché dans le composant partagé [`Dialog`](../components/ui/Dialog.tsx). |

## Fonctionnement

- Appel serveur de `/wp-json/wp/v2/posts?_embed` sur chaque source, avec cache d'une heure (`"use cache"` + `cacheLife("hours")`, compatible `cacheComponents`).
- Une source indisponible n'empêche pas l'affichage des autres (`Promise.allSettled`).
- Le HTML tiers est nettoyé avec `sanitize-html` avant `dangerouslySetInnerHTML`.
- Seules les images en HTTPS sont conservées.
- Aucune donnée personnelle n'est utilisée : la page est publique.

## Fenêtre de lecture

`ArticleReader` ne gère que l'état `open` et le style du contenu. La fenêtre elle-même (`<dialog>` natif, fermeture par la croix, Échap ou un clic en dehors, blocage du défilement de la page) est fournie par [`components/ui/Dialog.tsx`](../components/ui/Dialog.tsx), partagé avec la confirmation de suppression du calendrier.

## Ajouter une source

Ajouter une entrée dans `sources.ts`. Le site doit exposer l'API REST WordPress.

La politique de sécurité du contenu (CSP) de [`next.config.ts`](../next.config.ts) autorise automatiquement les images provenant des origines déclarées dans `sources.ts` : aucune autre modification n'est nécessaire.

## Langue

Les articles viennent de sites français : titre, extrait et contenu restent en français et sont marqués `lang="fr"`. Les textes autour (boutons, date de publication, messages d'erreur de chargement) suivent la langue de la page.

## Tests

[`fetch-articles.test.ts`](../features/articles/fetch-articles.test.ts) vérifie la conversion en texte brut et le nettoyage du HTML : suppression des scripts, des gestionnaires d'événements, des images en `http://` et des liens `javascript:`, liens ouverts dans un nouvel onglet avec un `rel` sécurisé.
