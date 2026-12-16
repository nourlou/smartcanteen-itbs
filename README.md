# SmartCanteen ITBS

Plateforme de gestion de la buvette de l'ITBS : abonnement prépayé, commande à l'avance, suivi en direct, stock, statistiques et fidélisation.

**Stack** : Next.js 15 (App Router, Server Actions) · React 19 · Prisma 6 · MongoDB · Tailwind CSS 3 · session JWT (jose + bcryptjs).

## Démarrage

```bash
npm install
cp .env.example .env        # renseigner DATABASE_URL et AUTH_SECRET
npm run db:push             # crée les collections et index
npm run db:seed             # données de démo
npm run dev                 # http://localhost:3000
```

> **MongoDB doit être un replica set** (Prisma l'exige pour les transactions). MongoDB Atlas (gratuit) convient directement.
> En local : `mongod --replSet rs0` puis `rs.initiate()`, et `DATABASE_URL="mongodb://localhost:27017/smartcanteen?replicaSet=rs0"`.

Comptes de démo (mot de passe `Password123!`) : `staff@itbs.tn`, `admin@itbs.tn`, `etudiant@itbs.tn`, `enseignant@itbs.tn`.

## Structure

```
prisma/schema.prisma      Modèle du diagramme de classes (User, Abonnement, Recharge, PointFidelite,
                          Historique, Produit, Stock, Commande, LigneCommande, OffreBonus)
prisma/seed.ts            Données de démo + 14 jours d'historique de ventes
src/middleware.ts         Protection des routes /app (clients) et /staff (personnel)
src/lib/
  auth.ts, jwt.ts         Sessions par cookie httpOnly
  services.ts             Règles métier : offres, bonus de recharge, attente estimée, niveaux
  stats.ts                Statistiques (CA, heures de pointe, ruptures, quantités à préparer)
  actions/                Server Actions : auth.ts, client.ts (commande, recharge), staff.ts
src/app/
  (auth)/login, register  Inscription et connexion
  app/                    Espace étudiant / enseignant : accueil, menu + panier, commandes,
                          abonnement, fidélité & offres
  staff/                  Espace buvette : tableau de bord, commandes en direct, caisse & recharges,
                          produits & stock, offres, meilleurs clients
src/components/           UI partagée (OrderTicket, MenuClient, Shell…)
```

## Règles métier

- **Paiement** : débit automatique du solde dans une transaction (stock, solde, historique, points). Solde insuffisant → commande refusée avec lien vers la recharge.
- **Recharge** : montant libre (1 à 500 DT). Un bonus de recharge est ajouté si une offre `BONUS_RECHARGE` est active.
- **Offres** : à chaque commande, la meilleure offre éligible (`REDUCTION` ou `PRODUIT_OFFERT`) est appliquée selon le seuil de dépense et le nombre de commandes.
- **Fidélité** : 1 point par dinar. Niveaux : Bronze, Argent à 150 points, Or à 500 points.
- **Attente estimée** : `max(2, 1,5 × commandes en attente + 0,5 × articles)` minutes (`estimerAttente`).
- **Quantités à préparer** : moyenne journalière des ventes sur 14 jours + 10 %.
- **Suivi en direct** : rafraîchissement automatique (5 s côté personnel, 10 s côté client).

  ## Comptes de démonstration

Pour tester SmartCanteen ITBS, les comptes suivants sont prévus :

| Rôle | Email |
|---|---|
| Administrateur | `admin@itbs.tn` |
| Étudiant | `etudiant@itbs.tn` |
| Enseignant | `enseignant@itbs.tn` |

**Mot de passe de démonstration :** `Password123!`



## À brancher pour la production

- Passerelle de paiement en ligne (Flouci, Konnect, Paymee…) dans `rechargerSolde` (`src/lib/actions/client.ts`).
- Notifications (e-mail / push) quand une commande passe à « Prête ».
- Remplacer le polling par SSE ou WebSocket si le trafic augmente.
- Définir un `AUTH_SECRET` fort en production.
