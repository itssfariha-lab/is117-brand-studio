const products = [
  {
    id: "chalk",
    name: "The Chalk Tee",
    color: "Chalk white",
    category: "neutral",
    price: 2500,
    description:
      "The white tee that started VOID, styled with a clean crew neck and a relaxed silhouette.",
  },
  {
    id: "ink",
    name: "The Ink Tee",
    color: "Washed charcoal",
    category: "neutral",
    price: 2900,
    description:
      "A washed charcoal tee with soft contrast. Pair it with dark layers or let the faded finish stand on its own.",
  },
  {
    id: "clay",
    name: "The Clay Tee",
    color: "Burnt sienna",
    category: "color",
    price: 2900,
    description:
      "A warm, earthy tee styled over a long-sleeve layer. The tee is the piece featured in this concept.",
  },
];
const sizes = ["S", "M", "L", "XL"];
const bagKey = "void-studio-bag-v1";
const legacyKey = "void-demo-orders-v1";
const findProduct = (id) => products.find((product) => product.id === id);
const photo = (id) => "assets/void-" + id + ".jpg";
const money = (cents) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100,
  );
const status = document.querySelector("#shop-status");
const catalog = document.querySelector("#products");
const dialog = document.querySelector("#shopping");
const title = document.querySelector("#dialog-title");
const panel = document.querySelector("#dialog-body");
const history = document.querySelector("#history");
let bag = readList(bagKey).filter(
  (item) =>
    item &&
    findProduct(item.id) &&
    sizes.includes(item.size) &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    item.quantity <= 10,
);
let opener;

function readList(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function updateBag() {
  document.querySelector("#bag-count").textContent = bag.reduce(
    (count, item) => count + item.quantity,
    0,
  );
  save(bagKey, bag);
}

function renderHistory() {
  history.replaceChildren();
  const records = readList(legacyKey);
  for (const order of records) {
    if (
      !order ||
      typeof order.reference !== "string" ||
      !Number.isSafeInteger(order.total)
    )
      continue;
    const entry = document.createElement("li");
    entry.textContent =
      order.reference +
      " · " +
      money(order.total) +
      (order.version ? " · Version " + order.version : "");
    history.append(entry);
  }
  if (!history.children.length) {
    const empty = document.createElement("li");
    empty.textContent = "No demo orders yet.";
    history.append(empty);
  }
}

function openPanel(heading, contents, focus = true) {
  title.textContent = heading;
  panel.innerHTML = contents;
  if (!dialog.open) {
    opener = document.activeElement;
    dialog.showModal();
  }
  if (focus) title.focus();
}

function productCard(product) {
  return `<article class="product" id="${product.id}" data-category="${product.category}">
    <div class="product-photo"><img class="product-image" src="${photo(product.id)}" alt="Model wearing the ${product.color.toLowerCase()} tee" width="800" height="1000" loading="lazy"></div>
    <div class="product-meta"><h3>${product.name}</h3><strong>${money(product.price)}</strong></div>
    <p class="product-color">${product.color}</p>
    <button type="button" class="button" data-product="${product.id}" aria-label="Choose size for ${product.name}">Choose size <span aria-hidden="true">↗</span></button>
  </article>`;
}

function renderProduct(product) {
  openPanel(
    product.name,
    `<img class="dialog-product" src="${photo(product.id)}" alt="">
    <p>${product.description}</p><strong>${money(product.price)}</strong>
    <form data-form="product" data-id="${product.id}">
      <div class="row">
        <label>Size<select name="size" required><option value="">Choose a size</option>${sizes.map((size) => `<option>${size}</option>`).join("")}</select></label>
        <label>Quantity<input name="quantity" type="number" value="1" min="1" max="10" required></label>
      </div>
      <button class="button" type="submit">Add to bag</button>
      <p data-error role="alert"></p>
    </form>`,
  );
}

function subtotal() {
  return bag.reduce(
    (total, item) => total + findProduct(item.id).price * item.quantity,
    0,
  );
}

function checkoutUrl(items, config) {
  if (
    !config ||
    !items.length ||
    !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(config.domain)
  )
    return null;
  const quantities = new Map();
  for (const item of items) {
    const variant = config.variants?.[item.id]?.[item.size];
    if (typeof variant !== "string" || !/^[1-9][0-9]*$/.test(variant))
      return null;
    quantities.set(variant, (quantities.get(variant) || 0) + item.quantity);
  }
  const lines = Array.from(quantities, ([id, quantity]) => id + ":" + quantity);
  const path = config.supportsBuyPermalinks ? "/buy/" : "/cart/";
  return "https://" + config.domain + path + lines.join(",");
}

function summary() {
  return `<dl class="summary"><div><dt>Estimated subtotal</dt><dd>${money(subtotal())}</dd></div></dl>`;
}

function renderBag(focus = true) {
  const url = checkoutUrl(bag, window.voidCheckout);
  const checkoutAction = url
    ? `<p>Shipping and tax are calculated in Shopify Checkout.</p><a class="button" href="${url}">Continue to checkout</a>`
    : '<p>Online ordering is coming soon. Checkout opens when the store launches.</p><button type="button" class="button" disabled>Checkout unavailable</button>';
  const rows = bag
    .map((item, index) => {
      const product = findProduct(item.id);
      const options = Array.from(
        { length: 10 },
        (_, i) =>
          `<option value="${i + 1}"${i + 1 === item.quantity ? " selected" : ""}>${i + 1}</option>`,
      ).join("");
      return `<div class="bag-row">
      <img class="bag-thumbnail" src="${photo(item.id)}" alt="" width="68" height="85">
      <div><strong>${product.name}</strong><p>Size ${item.size}</p>
      <label>Qty <select class="bag-quantity" data-quantity="${index}" aria-label="Quantity for ${product.name}, size ${item.size}">${options}</select></label>
      <button type="button" data-remove="${index}" aria-label="Remove ${product.name}, size ${item.size}">Remove</button></div>
      <strong>${money(product.price * item.quantity)}</strong>
    </div>`;
    })
    .join("");
  openPanel(
    "Your bag",
    bag.length
      ? `<div>${rows}</div>${summary()}${checkoutAction}<button class="text-button" type="button" data-action="close">Keep shopping</button>`
      : '<p>Your bag is empty.</p><button class="button" type="button" data-action="close">Keep shopping</button>',
    focus,
  );
}

function filterCatalog(filter) {
  for (const card of catalog.children)
    card.hidden = filter !== "all" && card.dataset.category !== filter;
  for (const filterButton of document.querySelectorAll("[data-filter]")) {
    filterButton.setAttribute(
      "aria-pressed",
      String(filterButton.dataset.filter === filter),
    );
  }
  status.textContent =
    Array.from(catalog.children).filter((card) => !card.hidden).length +
    " products shown";
}

catalog.innerHTML = products.map(productCard).join("");
updateBag();
renderHistory();

document.querySelector(".filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (button) filterCatalog(button.dataset.filter);
});
document
  .querySelector(".hero-photo a")
  .addEventListener("click", () => filterCatalog("all"));
catalog.addEventListener("click", (event) => {
  const button = event.target.closest("[data-product]");
  if (button) renderProduct(findProduct(button.dataset.product));
});
document
  .querySelector("#open-bag")
  .addEventListener("click", () => renderBag());
document
  .querySelector("#close-dialog")
  .addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  if (opener?.isConnected) opener.focus();
});

panel.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const values = Object.fromEntries(new FormData(form));
  const quantity = Number(values.quantity);
  const existing = bag.find(
    (item) => item.id === form.dataset.id && item.size === values.size,
  );
  if ((existing?.quantity || 0) + quantity > 10) {
    form.querySelector("[data-error]").textContent =
      "Choose up to 10 of each shirt and size.";
    return;
  }
  if (existing) existing.quantity += quantity;
  else bag.push({ id: form.dataset.id, size: values.size, quantity });
  updateBag();
  renderBag();
});

panel.addEventListener("change", (event) => {
  const control = event.target;
  if (control.matches("[data-quantity]")) {
    const index = control.dataset.quantity;
    bag[index].quantity = Number(control.value);
    updateBag();
    renderBag(false);
    panel.querySelectorAll("[data-quantity]")[index].focus();
  }
});

panel.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.matches("[data-remove]")) {
    bag.splice(Number(button.dataset.remove), 1);
    updateBag();
    renderBag();
  }
  if (button.dataset.action === "close") dialog.close();
});
