import path from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";
import { initDb } from "./db";
import { HttpError } from "./errors";
import { catalogRouter } from "./routes/catalog";
import { eventsRouter } from "./routes/events";
import { ordersRouter } from "./routes/orders";
import { resumeDeliveries } from "./services/orders";

const PORT = Number(process.env.PORT ?? 3000);

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.use("/api", catalogRouter);
app.use("/api", eventsRouter);
app.use("/api", ordersRouter);

app.use("/api", (_req, _res, next) => {
  next(new HttpError(404, "Route introuvable"));
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (error instanceof SyntaxError) {
    res.status(400).json({ error: "JSON invalide" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Erreur interne du serveur" });
});

async function start(): Promise<void> {
  await initDb();
  await resumeDeliveries();
  app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
  });
}

start().catch((error: unknown) => {
  console.error("Démarrage impossible", error);
  process.exit(1);
});
