# Suivi de commandes en temps réel

Une petite boutique en ligne où l'on peut suivre sa commande en direct grâce aux Server-Sent Events.

Dépôt : https://github.com/Kiikx/5IWB-TP-WEB-TEMPS-REEL

## Lancer le projet

```bash
docker compose up --build -d
```

Puis ouvrir http://localhost:3000.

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
