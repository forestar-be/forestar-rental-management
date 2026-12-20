---
id: fiche-client-commune
scope: domain
paths: ['src/clients/**', 'src/pages/ClientPage.tsx', 'src/pages/Clients.tsx', 'src/pages/SingleRental.tsx', 'src/components/CreateRentalDialog.tsx', 'pnpm-workspace.yaml']
tags: [location, clients, forestar-248]
last_reviewed: 2026-12-03
review_after_days: 90
confidence: draft
---

# Fiche client commune dans la gestion des locations (FORESTAR-248)

Une location garde **ses** coordonnées (`client*`) et pointe vers la fiche client commune
(`clientId`). Le serveur dit quels groupes (nom, téléphone, e-mail, adresse) ne correspondent
plus (`clientOutOfDate`) et renvoie la fiche en regard (`currentClient*`). Tout vient de
`@forestar-be/core` ≥ 0.8.2 (client d'API, machine d'état du choix de client, décodage des 409,
règles de saisie `validateClientFields` / `validateClientDraft`, `clientChoiceForDocument`) ;
ce dépôt n'a que le rendu MUI et le modèle de la vérification (`src/clients/rentalClientModel.ts`,
testé par `pnpm run test:rental-client`).

- **Création** : `ClientPicker` remplace les champs client ; le choix part avec la location
  (`clientId`, `completeClientId` ou `newClient`). « Créer » reste grisé sans choix.
- **Vérifier / Modifier** : « Vérifier » appelle `client-check` (un seul appel, tout ou rien) ;
  « Modifier » ouvre d'abord la même modale quand la location n'est pas à jour. Garder une valeur
  de la location écrit sur la fiche commune : l'avertissement le dit avant d'appliquer.
- **Demande du site** : sans fiche, le panneau « Client à confirmer » propose les fiches qui
  ressemblent (calculées par `POST check`, jamais une règle de rattachement locale : le nom
  ne relie jamais seul) ; « Valider » reste grisé tant que le client n'est pas confirmé.
- **Clients** : `/clients` et `/clients/:id` (coordonnées modifiables, tableau détaillé des
  locations, cartes courtes des autres domaines). Pas de fusion ici (403 sous `/rental-mngt`) ;
  la carte « Dolibarr » de `buildClientRecap` est retirée : le mot n'apparaît pas dans les
  écrans de location.
- La règle téléphone de core 0.10.1 s'applique à la création et à la modification du
  numéro ; dans l'édition de la fiche, un ancien numéro inchangé ne bloque pas une autre correction.

## Pièges

- GitHub Packages ne publie pas `peerDependenciesMeta` dans les métadonnées de version (le tarball
  de core le contient, pnpm ne le voit pas) : sans l'entrée `packageExtensions` (sans version) de
  `pnpm-workspace.yaml`, pnpm installe Next dans ce front CRA. À garder.
- Aucune règle de saisie locale : formats et nom viennent de core (`validateClientFields`,
  `validateClientDraft`), le choix du client part par `clientChoiceForDocument`. Ne pas recopier.
- Core est ESM seul : le jest de `src/clients` ignore `node_modules` sauf `@forestar-be`
  (`jest.rental-client.config.cjs`). TypeScript 4.7 : pas de `satisfies`.
- Beaucoup de fichiers (`SingleRental.tsx`, `Home.tsx`, `types.ts`…) sont en CRLF : un
  `prettier --write` ou un script qui relit en mode texte réécrit tout le fichier.
- `apiRequest` lève une `HttpError` du core (statut et corps conservés) pour que
  `decodeClientProblem` lise le `code` des 409 ; ne pas la remplacer par une `Error` simple.
- Inconnu côté serveur : date de signature du contrat, origine de la dernière modification de
  la fiche (la modale n'affiche que « modifiée le … »), nombre de locations dans la liste.
