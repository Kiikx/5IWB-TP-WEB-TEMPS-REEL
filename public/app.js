const STATUS_LABELS = {
  preparing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

const $ = (id) => document.getElementById(id);

const users = new Map();
const products = new Map();
const orders = new Map();

function cell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

function renderProducts() {
  $("products").replaceChildren(
    ...[...products.values()].map((product) => {
      const row = document.createElement("tr");
      row.append(cell(product.name), cell(product.stock));
      return row;
    }),
  );
}

function button(label, onClick) {
  const element = document.createElement("button");
  element.textContent = label;
  element.addEventListener("click", onClick);
  return element;
}

function renderOrders() {
  const sorted = [...orders.values()].sort((a, b) => b.id - a.id);
  $("orders").replaceChildren(
    ...sorted.map((order) => {
      const row = document.createElement("tr");

      const status = document.createElement("span");
      status.className = `status ${order.status}`;
      status.textContent = STATUS_LABELS[order.status];
      const statusCell = document.createElement("td");
      statusCell.append(status);

      const actions = document.createElement("td");
      const link = document.createElement("a");
      link.href = `/suivi.html?id=${order.id}`;
      link.textContent = "Suivre";
      actions.append(link, " ");
      if (order.status === "preparing") {
        actions.append(
          button("Expédier", () => changeStatus(order.id, "shipped")),
          " ",
          button("Annuler", () => changeStatus(order.id, "cancelled")),
        );
      }

      row.append(
        cell(order.id),
        cell(users.get(order.userId)?.name ?? order.userId),
        cell(products.get(order.productId)?.name ?? order.productId),
        cell(order.quantity),
        statusCell,
        actions,
      );
      return row;
    }),
  );
}

function fillSelect(select, items) {
  select.replaceChildren(
    ...items.map((item) => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.name;
      return option;
    }),
  );
}

function showMessage(text, isError) {
  $("form-message").textContent = text;
  $("form-message").className = isError ? "error" : "";
}

async function changeStatus(id, status) {
  const response = await fetch(`/api/orders/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    const { error } = await response.json();
    alert(error);
  }
}

$("order-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: Number(data.get("userId")),
      productId: Number(data.get("productId")),
      quantity: Number(data.get("quantity")),
    }),
  });
  const body = await response.json();
  if (response.ok) {
    showMessage(`Commande n° ${body.id} créée.`, false);
  } else {
    showMessage(body.error, true);
  }
});

function connect() {
  const source = new EventSource("/api/events");

  source.addEventListener("open", () => {
    $("connection").className = "connection open";
    $("connection").textContent = "Connecté, mises à jour en direct";
  });
  source.addEventListener("error", () => {
    $("connection").className = "connection error";
    $("connection").textContent = "Connexion perdue, reconnexion…";
  });

  source.addEventListener("stock-changed", (event) => {
    const product = JSON.parse(event.data);
    products.set(product.id, product);
    renderProducts();
  });

  for (const name of ["order-created", "order-status-changed", "order-cancelled"]) {
    source.addEventListener(name, (event) => {
      const order = JSON.parse(event.data);
      orders.set(order.id, order);
      renderOrders();
    });
  }
}

async function start() {
  const [userList, productList, orderList] = await Promise.all(
    ["/api/users", "/api/products", "/api/orders"].map((url) => fetch(url).then((res) => res.json())),
  );
  userList.forEach((user) => users.set(user.id, user));
  productList.forEach((product) => products.set(product.id, product));
  orderList.forEach((order) => orders.set(order.id, order));

  fillSelect($("users"), userList);
  fillSelect($("product-select"), productList);
  renderProducts();
  renderOrders();
  connect();
}

start();
