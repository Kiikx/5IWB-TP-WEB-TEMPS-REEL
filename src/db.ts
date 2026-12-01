import path from "node:path";
import { Config, JsonDB } from "node-json-db";
import type { Order, Product, User } from "./types";

const DB_FILE = path.join(__dirname, "..", "data", "db.json");

const db = new JsonDB(new Config(DB_FILE, true, true, "/"));

const SEED_USERS: User[] = [
  { id: 1, name: "Alice Martin", username: "alice", email: "alice@example.com" },
  { id: 2, name: "Bruno Petit", username: "bruno", email: "bruno@example.com" },
];

const SEED_PRODUCTS: Product[] = [
  { id: 1, name: "Clavier mécanique", stock: 10 },
  { id: 2, name: "Souris sans fil", stock: 5 },
  { id: 3, name: "Écran 27 pouces", stock: 3 },
];

export async function initDb(): Promise<void> {
  if (!(await db.exists("/users"))) {
    await db.push("/users", SEED_USERS);
  }
  if (!(await db.exists("/products"))) {
    await db.push("/products", SEED_PRODUCTS);
  }
  if (!(await db.exists("/orders"))) {
    await db.push("/orders", []);
  }
  if (!(await db.exists("/shipments"))) {
    await db.push("/shipments", {});
  }
}

export function getUsers(): Promise<User[]> {
  return db.getObject<User[]>("/users");
}

export async function getUser(id: number): Promise<User | undefined> {
  return (await getUsers()).find((user) => user.id === id);
}

export function getProducts(): Promise<Product[]> {
  return db.getObject<Product[]>("/products");
}

export async function getProduct(id: number): Promise<Product | undefined> {
  return (await getProducts()).find((product) => product.id === id);
}

export async function saveProduct(product: Product): Promise<void> {
  const index = await db.getIndex("/products", product.id);
  await db.push(`/products[${index}]`, product, true);
}

export function getOrders(): Promise<Order[]> {
  return db.getObject<Order[]>("/orders");
}

export async function getOrder(id: number): Promise<Order | undefined> {
  return (await getOrders()).find((order) => order.id === id);
}

export async function insertOrder(data: Omit<Order, "id">): Promise<Order> {
  const orders = await getOrders();
  const id = orders.reduce((max, order) => Math.max(max, order.id), 0) + 1;
  const order: Order = { id, ...data };
  await db.push("/orders[]", order);
  return order;
}

export async function saveOrder(order: Order): Promise<void> {
  const index = await db.getIndex("/orders", order.id);
  await db.push(`/orders[${index}]`, order, true);
}

export function getShipments(): Promise<Record<string, string>> {
  return db.getObject<Record<string, string>>("/shipments");
}

export async function setShipment(orderId: number, shippedAt: string): Promise<void> {
  await db.push(`/shipments/${orderId}`, shippedAt);
}

export async function removeShipment(orderId: number): Promise<void> {
  if (await db.exists(`/shipments/${orderId}`)) {
    await db.delete(`/shipments/${orderId}`);
  }
}
