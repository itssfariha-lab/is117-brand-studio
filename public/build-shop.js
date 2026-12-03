const price = 2500;
const money = (n) => "$" + (n / 100).toFixed(2);
const key = "void-demo-orders-v1";
const form = document.querySelector("#order-form");
const size = form.elements.size,
  qty = form.elements.quantity;
const total = document.querySelector("#total"),
  status = document.querySelector("#status"),
  history = document.querySelector("#history");
function read() {
  return JSON.parse(localStorage.getItem(key) || "[]");
}
function valid() {
  return (
    ["S", "M", "L", "XL"].includes(size.value) &&
    Number.isInteger(Number(qty.value)) &&
    Number(qty.value) >= 1 &&
    Number(qty.value) <= 10
  );
}
function preview() {
  total.textContent = valid()
    ? money(price * Number(qty.value))
    : "Choose a size and quantity 1–10";
}
function render() {
  history.replaceChildren();
  try {
    const orders = read();
    if (!orders.length) {
      history.textContent = "No demo orders yet.";
      return;
    }
    for (const o of orders) {
      const li = document.createElement("li");
      li.textContent =
        o.reference +
        " · White T-shirt · " +
        o.size +
        " × " +
        o.quantity +
        " · " +
        money(o.total) +
        " · Version " +
        o.version;
      history.append(li);
    }
  } catch {
    history.textContent = "Order history unavailable in this browser.";
  }
}
form.addEventListener("input", preview);
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!valid() || !form.elements.customer.value.trim()) {
    status.textContent =
      "Enter a size, whole quantity 1–10 and a fake name. No order saved.";
    return;
  }
  try {
    const orders = read();
    const o = {
      reference: "VOID-" + crypto.randomUUID(),
      size: size.value,
      quantity: Number(qty.value),
      total: price * Number(qty.value),
      version: document.body.dataset.version,
    };
    orders.unshift(o);
    localStorage.setItem(key, JSON.stringify(orders));
    status.textContent =
      "Demo order confirmed: " + o.reference + " · " + money(o.total);
    render();
  } catch {
    status.textContent =
      "Order could not be saved. Enable browser storage and retry.";
  }
});
preview();
render();
