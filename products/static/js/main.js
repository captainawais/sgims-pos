/* =====================================================
   POS CORE JS – CLEAN & STABLE
===================================================== */

console.log("✅ POS CORE JS LOADED");

document.addEventListener("DOMContentLoaded", () => {

  /* =========================
     PRODUCTS
  ========================= */
  const productsTag = document.getElementById("productsData");
  if (!productsTag) {
    console.warn("Products JSON not found");
    return;
  }

  let allProducts = [];
  try {
    allProducts = JSON.parse(productsTag.textContent);
  } catch (e) {
    console.error("Products JSON parse failed");
    return;
  }

  /* =========================
     DOM ELEMENTS
  ========================= */
  const els = {
    search: document.getElementById("searchInput"),
    searchResults: document.getElementById("searchResults"),
    productsBox: document.getElementById("productsBox"),

    cartBody: document.getElementById("cartBody"),
    total: document.getElementById("grandTotal"),
    cash: document.getElementById("cashInput"),
    change: document.getElementById("returnAmount"),
    completeBtn: document.getElementById("completeSaleBtn"),

    currentBillNo: document.getElementById("currentBillNo"),

    billModal: document.getElementById("billModal"),
    billRef: document.getElementById("billRef"),
    billDate: document.getElementById("billDate"),
    billItems: document.getElementById("billItems"),
    billTotal: document.getElementById("billTotal"),
    billCash: document.getElementById("billCash"),
    billReturn: document.getElementById("billReturn"),
    billCustomer: document.getElementById("billCustomer"),

    discountType: document.getElementById("discountType"),
    discountValue: document.getElementById("discountValue"),

    customerType: document.getElementById("customerType"),
    customerName: document.getElementById("customerName"),
  };

  /* =========================
     STATE
  ========================= */
  let cart = [];
  let sessionProducts = [];

  /* =========================
     HELPERS
  ========================= */
  const rs = v => `Rs ${Number(v || 0).toFixed(2)}`;

  const cartSubTotal = () =>
    cart.reduce((s, i) => s + i.qty * i.price, 0);

  const discountAmount = () => {
    const type = els.discountType?.value || "none";
    const val = Number(els.discountValue?.value || 0);
    const sub = cartSubTotal();

    if (type === "percent") return (sub * val) / 100;
    if (type === "rs") return val;
    return 0;
  };

  const cartTotal = () =>
    Math.max(cartSubTotal() - discountAmount(), 0);

  function updateChange() {
    const cash = Number(els.cash.value || 0);
    els.change.innerText = rs(Math.max(cash - cartTotal(), 0));
  }

  /* =========================
     ADD TO CART
  ========================= */
  function addToCart(p) {
    const found = cart.find(i => i.id === p.id);
    if (found) found.qty++;
    else {
      cart.push({
        id: p.id,
        name: p.name,
        price: Number(p.sale_price),
        qty: 1,
      });
    }
    renderCart();
  }

  /* =========================
     RENDER CART
  ========================= */
  function renderCart() {
    els.cartBody.innerHTML = "";

    cart.forEach(item => {
      els.cartBody.insertAdjacentHTML("beforeend", `
        <tr data-id="${item.id}">
          <td>${item.name}</td>
          <td>
            <input type="number" min="1" class="qty-input" value="${item.qty}">
          </td>
          <td>${rs(item.qty * item.price)}</td>
          <td>
            <button class="remove-btn">✖</button>
          </td>
        </tr>
      `);
    });

    els.total.innerText = rs(cartTotal());
    updateChange();
  }

  /* =========================
     CART EVENTS
  ========================= */
  els.cartBody.addEventListener("input", e => {
    if (!e.target.classList.contains("qty-input")) return;

    const row = e.target.closest("tr");
    const id = Number(row.dataset.id);
    const val = Number(e.target.value);

    if (!val || val < 1) return;

    const item = cart.find(i => i.id === id);
    if (!item) return;

    item.qty = val;
    renderCart();
  });

  els.cartBody.addEventListener("click", e => {
    if (!e.target.classList.contains("remove-btn")) return;
    const row = e.target.closest("tr");
    cart = cart.filter(i => i.id !== Number(row.dataset.id));
    renderCart();
  });

  /* =========================
     SEARCH
  ========================= */
  els.search.addEventListener("input", () => {
    const q = els.search.value.trim().toLowerCase();
    els.searchResults.innerHTML = "";
    if (!q) return;

    allProducts
      .filter(p => p.name.toLowerCase().includes(q))
      .slice(0, 8)
      .forEach(p => {
        els.searchResults.insertAdjacentHTML("beforeend", `
          <div class="search-item" data-id="${p.id}">
            ${p.name} <span>${rs(p.sale_price)}</span>
          </div>
        `);
      });
  });

  els.searchResults.addEventListener("click", e => {
    const row = e.target.closest(".search-item");
    if (!row) return;

    const product = allProducts.find(p => p.id == row.dataset.id);
    if (!product) return;

    addToCart(product);

    if (!sessionProducts.find(p => p.id === product.id)) {
      sessionProducts.push(product);
      renderProductsBox();
    }

    els.search.value = "";
    els.searchResults.innerHTML = "";
  });

  /* =========================
     PRODUCTS BOX
  ========================= */
  function renderProductsBox() {
    els.productsBox.innerHTML = "";
    sessionProducts.forEach(p => {
      els.productsBox.insertAdjacentHTML("beforeend", `
        <div data-id="${p.id}">
          ${p.name}
          <button>Add</button>
        </div>
      `);
    });
  }

  els.productsBox.addEventListener("click", e => {
    const row = e.target.closest("[data-id]");
    if (!row) return;
    const p = sessionProducts.find(x => x.id == row.dataset.id);
    if (p) addToCart(p);
  });

  /* =========================
     DISCOUNT / CASH
  ========================= */
  els.cash.addEventListener("input", updateChange);
  if (els.discountType) els.discountType.addEventListener("change", renderCart);
  if (els.discountValue) els.discountValue.addEventListener("input", renderCart);

  /* =========================
     CUSTOMER
  ========================= */
  els.customerType.addEventListener("change", () => {
    if (els.customerType.value === "named") {
      els.customerName.style.display = "block";
    } else {
      els.customerName.value = "";
      els.customerName.style.display = "none";
    }
  });

  /* =========================
     COMPLETE SALE
  ========================= */
  els.completeBtn.addEventListener("click", () => {
    if (!cart.length) return;

    fetch("/pos/complete-sale/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": getCSRFToken(),
      },
      body: JSON.stringify({
        cart,
        discount_type: els.discountType.value || "none",
        discount_value: els.discountValue.value || 0,
        customer_type: els.customerType.value || "walkin",
        customer_name: els.customerName.value || ""
      })
    })
    .then(r => r.json())
    .then(data => {
      console.log("SALE RESPONSE:", data);

      els.currentBillNo.innerText = data.bill_no || "-";
      els.billRef.innerText = data.ref_id || "-";
      els.billDate.innerText = data.date || "";

      els.billCustomer.innerText =
        els.customerName.value
          ? "M/S " + els.customerName.value
          : "Walk-in Customer";

      els.billItems.innerHTML = "";
      cart.forEach(i => {
        els.billItems.insertAdjacentHTML("beforeend", `
          <tr>
            <td>${i.qty}</td>
            <td>${i.name}</td>
            <td>${rs(i.price)}</td>
            <td>${rs(i.qty * i.price)}</td>
          </tr>
        `);
      });

      els.billTotal.innerText = rs(cartTotal());
      els.billCash.innerText = rs(els.cash.value);
      els.billReturn.innerText = els.change.innerText;

      els.billModal.style.display = "flex";

      cart = [];
      sessionProducts = [];
      renderCart();
      renderProductsBox();
      els.cash.value = "";
      els.discountValue.value = "0";
      els.change.innerText = rs(0);
    })
    .catch(err => console.warn("Silent fail:", err));
  });

});

/* =========================
   CSRF
========================= */
function getCSRFToken() {
  return document.cookie
    .split("; ")
    .find(r => r.startsWith("csrftoken="))
    ?.split("=")[1];
}
