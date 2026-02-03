/* =====================================================
   POS CORE JS – FINAL, STABLE, ONE TIME FILE
===================================================== */

console.log("✅ POS CORE JS LOADED");

document.addEventListener("DOMContentLoaded", () => {

  /* ============================
     PRODUCTS (FROM DJANGO)
  ============================ */
  const productsTag = document.getElementById("productsData");
  if (!productsTag) {
    alert("Products JSON not found");
    return;
  }

  let allProducts = [];
  try {
    allProducts = JSON.parse(productsTag.textContent);
  } catch {
    alert("Products JSON parse failed");
    return;
  }

  /* ============================
     DOM ELEMENTS
  ============================ */
  const els = {
    search: document.getElementById("searchInput"),
    searchResults: document.getElementById("searchResults"),
    productsBox: document.getElementById("productsBox"),

    cartBody: document.getElementById("cartBody"),
    total: document.getElementById("grandTotal"),
    cash: document.getElementById("cashInput"),
    change: document.getElementById("returnAmount"),
    completeBtn: document.getElementById("completeSaleBtn"),

    /* BILL */
    currentBillNo: document.getElementById("currentBillNo"),
    billModal: document.getElementById("billModal"),
    billNo: document.getElementById("billNo"),
    billRef: document.getElementById("billRef"),
    billDate: document.getElementById("billDate"),
    billItems: document.getElementById("billItems"),
    billTotal: document.getElementById("billTotal"),
    billCash: document.getElementById("billCash"),
    billReturn: document.getElementById("billReturn"),

    /* DISCOUNT */
    discountType: document.getElementById("discountType"), // select
    discountValue: document.getElementById("discountValue"), // input

    /* CUSTOMER */
    customerType: document.getElementById("customerType"),
    customerName: document.getElementById("customerName"),
    billCustomer: document.getElementById("billCustomer"),

  };

  /* ============================
     STATE
  ============================ */
  let cart = [];
  let sessionProducts = [];

  /* ============================
     HELPERS
  ============================ */
  const rs = v => `Rs ${Number(v).toFixed(2)}`;

  const billDate = () =>
    new Date().toLocaleString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });

  const cartSubTotal = () =>
    cart.reduce((s, i) => s + i.qty * i.price, 0);

  const discountAmount = () => {
    const type = els.discountType?.value;
    const val = Number(els.discountValue?.value || 0);
    const sub = cartSubTotal();

    if (type === "percent") return (sub * val) / 100;
    if (type === "rs") return val;
    return 0;
  };

  const cartTotal = () =>
    Math.max(cartSubTotal() - discountAmount(), 0);

function calculateDiscount(total) {
  const type = els.discountType.value;
  const value = Number(els.discountValue.value || 0);

  let discount = 0;

  if (type === "percent") {
    discount = (total * value) / 100;
  } else if (type === "amount") {
    discount = value;
  }

  if (discount > total) discount = total;
  return discount;
}

  
  /* ============================
     ADD TO CART
  ============================ */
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

  /* ============================
     RENDER CART
  ============================ */
 function renderCart() {
  els.cartBody.innerHTML = "";

  cart.forEach(item => {
    els.cartBody.insertAdjacentHTML("beforeend", `
      <tr class="cart-row" data-id="${item.id}">
        <td class="cart-item-name">${item.name}</td>

        <td class="cart-item-qty text-center">
          <input
            type="number"
            min="1"
            class="qty-input"
            value="${item.qty}"
          />
        </td>

        <td class="cart-item-total">${rs(item.qty * item.price)}</td>

        <td class="text-center">
          <button class="remove-btn">✖</button>
        </td>
      </tr>
    `);
  });

    const discount = calculateDiscount(cartTotal());
    els.total.innerText = rs(cartTotal() - discount);
    updateChange();
  }

  /* ============================
     CART EVENTS
  ============================ */
els.cartBody.addEventListener("input", e => {
  if (!e.target.classList.contains("qty-input")) return;

  const row = e.target.closest("tr");
  if (!row) return;

  const productId = Number(row.dataset.id);
  const raw = e.target.value;

  if (raw === "") return;          // typing allowed
  const value = Number(raw);
  if (isNaN(value) || value < 1) return;

  const item = cart.find(i => i.id === productId);
  if (!item) return;

  item.qty = value;
  renderCart();
});

els.cartBody.addEventListener("click", e => {
  if (!e.target.classList.contains("remove-btn")) return;

  const index = Number(e.target.dataset.index);
  cart.splice(index, 1);
  renderCart();
});

  /* ============================
     SEARCH
  ============================ */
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
            ${p.name}
            <span>${rs(p.sale_price)}</span>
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

  /* ============================
     PRODUCTS BOX
  ============================ */
  function renderProductsBox() {
    els.productsBox.innerHTML = "";
    sessionProducts.forEach(p => {
      els.productsBox.insertAdjacentHTML("beforeend", `
        <div class="product-row" data-id="${p.id}">
          <span>${p.name}</span>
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

  /* ============================
     DISCOUNT & CASH
  ============================ */
  function updateChange() {
    const cash = Number(els.cash.value || 0);
    els.change.innerText = rs(Math.max(cash - cartTotal(), 0));
  }

  els.cash.addEventListener("input", updateChange);
  els.discountType?.addEventListener("change", renderCart);
  els.discountValue?.addEventListener("input", renderCart);

  /* ============================
     CUSTOMER TYPE
  ============================ */
  els.customerType?.addEventListener("change", () => {
    if (els.customerType.value === "named") {
      els.customerName.style.display = "block";
    } else {
      els.customerName.value = "";
      els.customerName.style.display = "none";
    }
  });

  /* ============================
     COMPLETE SALE
  ============================ */
  els.completeBtn.addEventListener("click", () => {
    if (!cart.length) {
      alert("Cart empty");
      return;
    }

    fetch("/pos/complete-sale/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": getCSRFToken(),
      },
      body: JSON.stringify({
        cart,
        discount_type: els.discountType?.value,
        discount_value: els.discountValue?.value,
        customer_type: els.customerType?.value,
        customer_name: els.customerName?.value
      })
    })
    .then(r => r.json())
    .then(data => {
      if (!data.success) throw data.error;

      els.currentBillNo.innerText = data.bill_no;
      els.billNo.innerText = "Bill No: " + data.bill_no;
      els.billRef.innerText = "Ref ID: " + data.ref_id;
      els.billDate.innerText = data.date;

      els.billCustomer.innerText =
        els.customerName?.value
          ? "M/S " + els.customerName.value
          : "Walk-in Customer";

      els.billItems.innerHTML = "";
      cart.forEach(i => {
        els.billItems.insertAdjacentHTML("beforeend", `
          <div class="bill-row">
            <span>${i.qty}</span>
            <span>${i.name}</span>
            <span>${rs(i.price)}</span>
            <span>${rs(i.qty * i.price)}</span>
          </div>
        `);
      });

      els.billTotal.innerText = rs(cartTotal());
      els.billCash.innerText = rs(els.cash.value || 0);
      els.billReturn.innerText = els.change.innerText;

      new bootstrap.Modal(els.billModal).show();

      /* RESET */
      cart = [];
      sessionProducts = [];
      renderCart();
      renderProductsBox();
      els.cash.value = "";
      els.discountValue.value = "";
      els.change.innerText = rs(0);
    })
    .catch(() => alert("Server error"));
  });

});

/* ============================
   CSRF
============================ */
function getCSRFToken() {
  return document.cookie
    .split("; ")
    .find(r => r.startsWith("csrftoken="))
    ?.split("=")[1];
}
