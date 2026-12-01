const STATUS_LABELS = {
  preparing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};
const STEPS = ["preparing", "shipped", "delivered"];

const orderId = new URLSearchParams(location.search).get("id");
const $ = (id) => document.getElementById(id);

function showError(message) {
  $("error").textContent = message;
  $("error").hidden = false;
}

function setConnection(state, text) {
  $("connection").className = `connection ${state}`;
  $("connection").textContent = text;
}

function log(name, order) {
  const item = document.createElement("li");
  const time = new Date().toLocaleTimeString("fr-FR");
  item.textContent = `${time} — ${name} : ${STATUS_LABELS[order.status]}`;
  $("log").prepend(item);
}

async function showDetails(order) {
  const response = await fetch(`/api/products/${order.productId}`);
  const product = response.ok ? await response.json() : { name: `produit ${order.productId}` };
  const date = new Date(order.createdAt).toLocaleString("fr-FR");
  $("details").textContent = `${order.quantity} × ${product.name}, commandée le ${date}`;
}

function render(order) {
  $("status").textContent = STATUS_LABELS[order.status];
  $("status").className = `status ${order.status}`;

  const current = STEPS.indexOf(order.status);
  $("steps").classList.toggle("cancelled", order.status === "cancelled");
  for (const step of $("steps").children) {
    const index = STEPS.indexOf(step.dataset.step);
    step.classList.toggle("done", current >= 0 && index < current);
    step.classList.toggle("current", index === current);
  }
}

function connect() {
  const source = new EventSource(`/api/orders/${orderId}/events`);

  source.addEventListener("open", () => setConnection("open", "Connecté, mises à jour en direct"));
  source.addEventListener("error", () => setConnection("error", "Connexion perdue, reconnexion…"));

  source.addEventListener("order-snapshot", (event) => {
    const order = JSON.parse(event.data);
    render(order);
    showDetails(order);
    log("order-snapshot", order);
  });

  for (const name of ["order-status-changed", "order-cancelled"]) {
    source.addEventListener(name, (event) => {
      const order = JSON.parse(event.data);
      render(order);
      log(name, order);
    });
  }
}

async function start() {
  if (!orderId) {
    showError("Aucune commande indiquée : ouvrez cette page avec ?id=<numéro de commande>.");
    setConnection("error", "Pas de flux");
    return;
  }
  $("order-id").textContent = `n° ${orderId}`;

  const response = await fetch(`/api/orders/${orderId}`);
  if (!response.ok) {
    const { error } = await response.json();
    showError(error);
    setConnection("error", "Pas de flux");
    return;
  }
  connect();
}

start();
