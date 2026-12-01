import { Router } from "express";
import { getOrder } from "../db";
import { HttpError } from "../errors";
import { isOrderEvent } from "../events";
import { formatEvent, openStream } from "../sse";
import { parseId } from "../validation";

export const eventsRouter = Router();

eventsRouter.get("/events", (req, res) => {
  openStream(req, res, () => true);
});

eventsRouter.get("/orders/:id/events", async (req, res) => {
  const id = parseId(req.params.id);
  const order = await getOrder(id);
  if (!order) throw new HttpError(404, `Commande ${id} introuvable`);

  openStream(req, res, (event) => isOrderEvent(event) && event.data.id === id);
  res.write(formatEvent("order-snapshot", order));
});
