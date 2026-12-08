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
const shipping = {
  standard: { label: "Standard demo delivery", price: 500 },
  express: { label: "Express demo delivery", price: 1000 },
};
const bagKey = "void-studio-bag-v1";
const ordersKey = "void-studio-orders-v1";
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
let checkout = null;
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
  const records = [...readList(ordersKey), ...readList(legacyKey)];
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

function summary(method) {
  const delivery = method ? shipping[method].price : 0;
  return `<dl class="summary">
    <div><dt>Subtotal</dt><dd>${money(subtotal())}</dd></div>
    <div><dt>Shipping</dt><dd>${method ? money(delivery) : "At checkout"}</dd></div>
    <div><dt>${method ? "Demo total" : "Estimated total"}</dt><dd>${money(subtotal() + delivery)}</dd></div>
  </dl>`;
}

function renderBag(focus = true) {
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
      ? `<div>${rows}</div>${summary()}<button type="button" class="button" data-action="shipping">Continue to checkout</button><button class="text-button" type="button" data-action="close">Keep shopping</button>`
      : '<p>Your bag is empty.</p><button class="button" type="button" data-action="close">Keep shopping</button>',
    focus,
  );
}

function renderShipping() {
  openPanel(
    "Delivery details",
    `<p class="eyebrow">Step 1 of 2 · Demo checkout</p>
    <p>Use fictional details or fill in the sample address. Contact and address information stay on this screen and are never saved or sent.</p>
    <button type="button" class="text-button" data-action="sample">Use sample details</button>
    <form data-form="delivery" autocomplete="off">
      <label>Full name<input name="name" required maxlength="100"></label>
      <label>Email<input name="email" type="email" required maxlength="150"></label>
      <label>Street address<input name="address" required maxlength="150"></label>
      <div class="row"><label>City<input name="city" required maxlength="100"></label><label>State<input name="region" required maxlength="100"></label></div>
      <label>ZIP code<input name="postal" inputmode="numeric" pattern="[0-9]{5}(-[0-9]{4})?" title="Enter a five-digit US ZIP code" required></label>
      <fieldset><legend>Delivery method</legend>
        ${Object.entries(shipping)
          .map(
            ([key, method]) =>
              `<label><input type="radio" name="method" value="${key}" required> ${method.label} · ${money(method.price)}</label>`,
          )
          .join("")}
      </fieldset>
      <div data-summary></div>
      <button type="submit" class="button">Review order</button>
    </form>
    <button type="button" class="text-button" data-action="bag">Back to bag</button>`,
  );
  const form = panel.querySelector("form");
  const fields = checkout || { method: "standard" };
  for (const [key, value] of Object.entries(fields))
    form.elements.namedItem(key).value = value;
  form.querySelector("[data-summary]").innerHTML = summary(
    form.elements.method.value,
  );
}

function renderReview() {
  const items = bag
    .map(
      (item) =>
        `<li>${findProduct(item.id).name} · Size ${item.size} × ${item.quantity}</li>`,
    )
    .join("");
  openPanel(
    "Review your order",
    `<p class="eyebrow">Step 2 of 2 · Demo checkout</p>
    <ul>${items}</ul>
    <div><strong>Delivery</strong><p data-address></p><p data-email></p><p>${shipping[checkout.method].label}</p></div>
    <div><strong>Payment</strong><p>Simulated payment. No card details are needed and no payment will be taken.</p></div>
    ${summary(checkout.method)}
    <button type="button" class="button" data-action="order">Place demo order</button>
    <p data-error role="alert"></p>
    <button type="button" class="text-button" data-action="shipping">Edit delivery details</button>`,
  );
  panel.querySelector("[data-address]").textContent = [
    checkout.name,
    checkout.address,
    checkout.city,
    checkout.region,
    checkout.postal,
  ].join(", ");
  panel.querySelector("[data-email]").textContent = checkout.email;
}

function placeOrder() {
  if (!bag.length || !checkout) return;
  const record = {
    reference: "VOID-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    total: subtotal() + shipping[checkout.method].price,
  };
  if (!save(ordersKey, [record, ...readList(ordersKey)])) {
    panel.querySelector("[data-error]").textContent =
      "Browser storage is unavailable. Your demo order wasn’t placed.";
    return;
  }
  bag = [];
  checkout = null;
  updateBag();
  renderHistory();
  openPanel(
    "Demo order confirmed",
    `<p>Your reference is <strong>${record.reference}</strong>.</p>
    <p>Demo total: <strong>${money(record.total)}</strong>. No payment was taken and no shipment will be made.</p>
    <button type="button" class="button" data-action="close">Continue shopping</button>`,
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
  checkout = null;
  if (opener?.isConnected) opener.focus();
});

panel.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const values = Object.fromEntries(new FormData(form));
  if (form.dataset.form === "product") {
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
  } else {
    for (const field of [
      "name",
      "email",
      "address",
      "city",
      "region",
      "postal",
    ]) {
      values[field] = values[field].trim();
      if (!values[field]) {
        const input = form.elements.namedItem(field);
        input.setCustomValidity("Enter a fictional value for this field.");
        input.reportValidity();
        return;
      }
    }
    checkout = values;
    renderReview();
  }
});

panel.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement)
    event.target.setCustomValidity("");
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
  if (control.name === "method")
    panel.querySelector("[data-summary]").innerHTML = summary(control.value);
});

panel.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.matches("[data-remove]")) {
    bag.splice(Number(button.dataset.remove), 1);
    updateBag();
    renderBag();
  }
  switch (button.dataset.action) {
    case "bag":
      renderBag();
      break;
    case "shipping":
      renderShipping();
      break;
    case "order":
      placeOrder();
      break;
    case "close":
      dialog.close();
      break;
    case "sample": {
      const form = panel.querySelector("form");
      const sample = {
        name: "Demo Shopper",
        email: "shopper@example.com",
        address: "100 Example Avenue",
        city: "Newark",
        region: "NJ",
        postal: "07102",
      };
      for (const [key, value] of Object.entries(sample)) {
        const input = form.elements.namedItem(key);
        input.value = value;
        input.setCustomValidity("");
      }
      break;
    }
    default:
      break;
  }
});
