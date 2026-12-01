import {
  getOrder,
  getProduct,
  getShipments,
  getUser,
  insertOrder,
  removeShipment,
  saveOrder,
  saveProduct,
  setShipment,
} from "../db";
import { HttpError } from "../errors";
import { publish } from "../events";
import { withLock } from "../lock";
import type { Order, Status } from "../types";

export const DELIVERY_DELAY_MS = 20_000;

const NEXT_STATUS: Record<Status, Status | null> = {
  preparing: "shipped",
  shipped: "delivered",
  delivered: null,
  cancelled: null,
};

export const STATUSES: readonly Status[] = ["preparing", "shipped", "delivered", "cancelled"];

export type OrderInput = {
  userId: number;
  productId: number;
  quantity: number;
};

const deliveryTimers = new Map<number, NodeJS.Timeout>();

export function createOrder(input: OrderInput): Promise<Order> {
  return withLock(async () => {
    const user = await getUser(input.userId);
    if (!user) {
      throw new HttpError(404, `Utilisateur ${input.userId} introuvable`);
    }
    const product = await getProduct(input.productId);
    if (!product) {
      throw new HttpError(404, `Produit ${input.productId} introuvable`);
    }
    if (product.stock < input.quantity) {
      throw new HttpError(409, `Stock insuffisant : ${product.stock} disponible(s)`);
    }

    product.stock -= input.quantity;
    await saveProduct(product);
    publish({ name: "stock-changed", data: product });

    const order = await insertOrder({
      userId: user.id,
      productId: product.id,
      quantity: input.quantity,
      status: "preparing",
      createdAt: new Date().toISOString(),
    });
    publish({ name: "order-created", data: order });
    return order;
  });
}

export function updateOrderStatus(id: number, status: Status): Promise<Order> {
  return withLock(async () => {
    const order = await getOrder(id);
    if (!order) {
      throw new HttpError(404, `Commande ${id} introuvable`);
    }
    if (status === "cancelled") {
      return cancel(order);
    }
    if (NEXT_STATUS[order.status] !== status) {
      throw new HttpError(409, `Transition impossible : ${order.status} → ${status}`);
    }
    return advance(order, status);
  });
}

async function advance(order: Order, status: Status): Promise<Order> {
  order.status = status;
  await saveOrder(order);
  publish({ name: "order-status-changed", data: order });

  if (status === "shipped") {
    await setShipment(order.id, new Date().toISOString());
    scheduleDelivery(order.id, DELIVERY_DELAY_MS);
  } else if (status === "delivered") {
    clearDelivery(order.id);
    await removeShipment(order.id);
  }
  return order;
}

async function cancel(order: Order): Promise<Order> {
  if (order.status !== "preparing") {
    throw new HttpError(409, `Une commande au statut ${order.status} ne peut pas être annulée`);
  }
  order.status = "cancelled";
  await saveOrder(order);
  publish({ name: "order-cancelled", data: order });

  const product = await getProduct(order.productId);
  if (product) {
    product.stock += order.quantity;
    await saveProduct(product);
    publish({ name: "stock-changed", data: product });
  }
  return order;
}

function scheduleDelivery(orderId: number, delayMs: number): void {
  clearDelivery(orderId);
  const timer = setTimeout(() => {
    deliveryTimers.delete(orderId);
    deliver(orderId).catch((error: unknown) => {
      console.error(`Livraison automatique de la commande ${orderId} impossible`, error);
    });
  }, delayMs);
  deliveryTimers.set(orderId, timer);
}

function clearDelivery(orderId: number): void {
  const timer = deliveryTimers.get(orderId);
  if (timer) {
    clearTimeout(timer);
    deliveryTimers.delete(orderId);
  }
}

function deliver(orderId: number): Promise<void> {
  return withLock(async () => {
    const order = await getOrder(orderId);
    if (order?.status === "shipped") {
      await advance(order, "delivered");
    }
  });
}

export async function resumeDeliveries(): Promise<void> {
  const shipments = await getShipments();
  for (const [orderId, shippedAt] of Object.entries(shipments)) {
    const elapsed = Date.now() - new Date(shippedAt).getTime();
    scheduleDelivery(Number(orderId), Math.max(0, DELIVERY_DELAY_MS - elapsed));
  }
}
