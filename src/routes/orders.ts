import { Router } from "express";
import { getOrder, getOrders } from "../db";
import { HttpError } from "../errors";
import { createOrder, updateOrderStatus } from "../services/orders";
import { parseId, parseOrderInput, parseStatus } from "../validation";

export const ordersRouter = Router();

ordersRouter.get("/orders", async (_req, res) => {
  res.json(await getOrders());
});

ordersRouter.get("/orders/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const order = await getOrder(id);
  if (!order) throw new HttpError(404, `Commande ${id} introuvable`);
  res.json(order);
});

ordersRouter.post("/orders", async (req, res) => {
  const order = await createOrder(parseOrderInput(req.body));
  res.status(201).location(`/api/orders/${order.id}`).json(order);
});

ordersRouter.patch("/orders/:id", async (req, res) => {
  const id = parseId(req.params.id);
  res.json(await updateOrderStatus(id, parseStatus(req.body)));
});
