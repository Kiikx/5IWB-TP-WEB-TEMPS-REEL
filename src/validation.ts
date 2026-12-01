import { HttpError } from "./errors";
import { STATUSES, type OrderInput } from "./services/orders";
import type { Status } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isStatus(value: unknown): value is Status {
  return typeof value === "string" && (STATUSES as readonly string[]).includes(value);
}

export function parseId(raw: string): number {
  const id = Number(raw);
  if (!isPositiveInteger(id)) {
    throw new HttpError(400, `Identifiant invalide : ${raw}`);
  }
  return id;
}

export function parseOrderInput(body: unknown): OrderInput {
  if (!isRecord(body)) {
    throw new HttpError(400, "Le corps de la requête doit être un objet JSON");
  }
  const { userId, productId, quantity } = body;
  if (!isPositiveInteger(userId) || !isPositiveInteger(productId) || !isPositiveInteger(quantity)) {
    throw new HttpError(400, "userId, productId et quantity doivent être des entiers positifs");
  }
  return { userId, productId, quantity };
}

export function parseStatus(body: unknown): Status {
  if (!isRecord(body) || !isStatus(body.status)) {
    throw new HttpError(400, `status doit valoir ${STATUSES.join(", ")}`);
  }
  return body.status;
}
