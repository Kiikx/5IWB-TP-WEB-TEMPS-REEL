import type { Order, Product } from "./types";

export type OrderEventName = "order-created" | "order-status-changed" | "order-cancelled";
export type StockEventName = "stock-changed";

export type ShopEvent =
  | { name: OrderEventName; data: Order }
  | { name: StockEventName; data: Product };

type Listener = (event: ShopEvent) => void;

const listeners = new Set<Listener>();

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function publish(event: ShopEvent): void {
  for (const listener of listeners) {
    listener(event);
  }
}

export function isOrderEvent(event: ShopEvent): event is Extract<ShopEvent, { name: OrderEventName }> {
  return event.name !== "stock-changed";
}
