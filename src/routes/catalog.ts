import { Router } from "express";
import { getProduct, getProducts, getUser, getUsers } from "../db";
import { HttpError } from "../errors";
import { parseId } from "../validation";

export const catalogRouter = Router();

catalogRouter.get("/users", async (_req, res) => {
  res.json(await getUsers());
});

catalogRouter.get("/users/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const user = await getUser(id);
  if (!user) throw new HttpError(404, `Utilisateur ${id} introuvable`);
  res.json(user);
});

catalogRouter.get("/products", async (_req, res) => {
  res.json(await getProducts());
});

catalogRouter.get("/products/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const product = await getProduct(id);
  if (!product) throw new HttpError(404, `Produit ${id} introuvable`);
  res.json(product);
});
