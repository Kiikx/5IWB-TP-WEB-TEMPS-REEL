# Suivi de commandes en temps réel


Dépôt : https://github.com/Kiikx/5IWB-TP-WEB-TEMPS-REEL

## Lancer le projet

```bash
docker compose up --build -d
```

Puis ouvrir http://localhost:3000.

- La page d'accueil montre le stock et les commandes en direct, et permet de commander, d'expédier ou d'annuler.
- Le lien « Suivre » ouvre la page de suivi d'une commande (`/suivi.html?id=1` par exemple), qui se met à jour toute seule.

Les données sont enregistrées avec JsonDB dans un volume Docker, elles sont donc conservées après un redémarrage. Au premier lancement, la boutique contient 2 utilisateurs et 3 produits.

## API

Toutes les routes commencent par `/api` et répondent en JSON. En cas d'erreur, on reçoit `{ "error": "..." }`.

- `GET /api/users` et `GET /api/users/:id` : les utilisateurs
- `GET /api/products` et `GET /api/products/:id` : les produits et leur stock
- `GET /api/orders` et `GET /api/orders/:id` : les commandes, y compris celles annulées

Pour une ressource précise, on reçoit `400` si l'id n'est pas valide et `404` si elle n'existe pas.

### Passer une commande

`POST /api/orders` avec par exemple `{ "userId": 1, "productId": 2, "quantity": 3 }`

La commande démarre en `preparing` et le stock du produit baisse d'autant.

- `201` : commande créée
- `400` : un champ manque ou n'est pas un entier positif
- `404` : l'utilisateur ou le produit n'existe pas
- `409` : pas assez de stock

### Changer le statut d'une commande

`PATCH /api/orders/:id` avec par exemple `{ "status": "shipped" }`

Une commande avance une étape à la fois : `preparing` → `shipped` → `delivered`, sans retour en arrière. Elle peut être annulée (`cancelled`) seulement tant qu'elle est en préparation, et son stock est alors rendu. Une fois expédiée, elle passe toute seule en `delivered` au bout de 20 secondes.

- `200` : statut modifié
- `400` : statut absent ou inconnu
- `404` : la commande n'existe pas
- `409` : changement interdit (étape sautée, retour en arrière, annulation trop tardive)

## Temps réel (SSE)

Le SSE est fait à la main, sans bibliothèque. Deux flux sont disponibles :

- `GET /api/events` : tout ce qui se passe dans la boutique
- `GET /api/orders/:id/events` : seulement les événements de cette commande (`404` si elle n'existe pas)

Les événements envoyés :

- `order-created` : une commande est créée
- `order-status-changed` : une commande est expédiée ou livrée, y compris la livraison automatique
- `order-cancelled` : une commande est annulée
- `stock-changed` : le stock d'un produit change
- `order-snapshot` : envoyé à l'ouverture du flux d'une commande, avec son état actuel

Le tri est fait par le serveur : le flux d'une commande ne reçoit rien des autres commandes ni du stock. Quand on quitte la page, le serveur retire l'abonné de sa liste.

## Avancement

Exigences terminées :

- F1 : 3 produits et 2 utilisateurs, tout est stocké avec JsonDB
- F2 : création de commande avec contrôle des champs, du client, du produit et du stock
- F3 : les statuts avancent un par un, sans retour en arrière
- F4 : annulation possible seulement en préparation, avec remise en stock
- F5 : livraison automatique 20 secondes après l'expédition
- F6 : API REST documentée ci-dessus, avec un code d'erreur pour chaque refus
- F7 : événements SSE nommés, séparés entre commandes et stock
- F8 : un abonné qui quitte la page est retiré
- F9 : page de suivi mise à jour en direct
- F10 : la page de suivi ne reçoit que les événements de sa commande, triés par le serveur

Bonus non faits : B1, B2, B3 et B4.
