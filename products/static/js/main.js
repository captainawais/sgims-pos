/* =========================================
   POS JS LOADED (CONFIRMATION)
   ========================================= */
alert("POS JS LOADED");

/* =========================================
   DOM READY
   ========================================= */
document.addEventListener("DOMContentLoaded", function () {

    /* =========================================
       SEARCH (OPTIONAL – SAFE GUARD)
       ========================================= */
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
        searchInput.addEventListener("keyup", function () {
            const value = this.value.toLowerCase().trim();
            document.querySelectorAll("tbody tr").forEach(row => {
                row.style.display = row.innerText.toLowerCase().includes(value)
                    ? ""
                    : "none";
            });
        });
    }

    /* =========================================
       POS PAGE CHECK
       ========================================= */
    const productButtons = document.querySelectorAll(".pos-product-item button");
    const cartBody = document.getElementById("cartBody");
    const totalEl = document.getElementById("grandTotal");
    const completeSaleBtn = document.getElementById("completeSaleBtn");

    // Agar POS page nahi → JS exit
    if (!productButtons.length || !cartBody || !totalEl || !completeSaleBtn) {
        console.warn("POS elements missing – JS skipped");
        return;
    }

    /* =========================================
       CART DATA (IN MEMORY)
       ========================================= */
    let cart = [];

    /* =========================================
       ADD PRODUCT TO CART
       ========================================= */
    productButtons.forEach(button => {
        button.addEventListener("click", function () {
            const item = this.closest(".pos-product-item");

            const name = item.querySelector("strong").innerText.trim();
            const priceText = item.querySelector("small").innerText;
            const price = parseFloat(priceText.replace("Rs", "").trim());

            addToCart(name, price);
        });
    });

    function addToCart(name, price) {
        const existing = cart.find(p => p.name === name);

        if (existing) {
            existing.qty += 1;
            existing.total = existing.qty * existing.price;
        } else {
            cart.push({
                name: name,
                price: price,
                qty: 1,
                total: price
            });
        }
        renderCart();
    }

    /* =========================================
       RENDER CART
       ========================================= */
    function renderCart() {
        cartBody.innerHTML = "";
        let grandTotal = 0;

        cart.forEach((item, index) => {
            grandTotal += item.total;

            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${item.name}</td>

                <td>
                    <button class="btn btn-sm btn-light" data-action="minus" data-index="${index}">−</button>
                    <span class="mx-2">${item.qty}</span>
                    <button class="btn btn-sm btn-light" data-action="plus" data-index="${index}">+</button>
                </td>

                <td>Rs ${item.total}</td>

                <td>
                    <button class="btn btn-sm btn-danger" data-action="remove" data-index="${index}">✖</button>
                </td>
            `;
            cartBody.appendChild(row);
        });

        totalEl.innerText = `Rs ${grandTotal}`;
    }

    /* =========================================
       CART ACTIONS (PLUS / MINUS / REMOVE)
       ========================================= */
    cartBody.addEventListener("click", function (e) {
        const action = e.target.dataset.action;
        const index = e.target.dataset.index;

        if (!action || index === undefined) return;

        if (action === "plus") {
            cart[index].qty++;
        }

        if (action === "minus") {
            cart[index].qty--;
            if (cart[index].qty <= 0) {
                cart.splice(index, 1);
                renderCart();
                return;
            }
        }

        if (action === "remove") {
            cart.splice(index, 1);
            renderCart();
            return;
        }

        cart[index].total = cart[index].qty * cart[index].price;
        renderCart();
    });

    /* =========================================
       COMPLETE SALE → DJANGO BACKEND
       ========================================= */
    completeSaleBtn.addEventListener("click", function () {

        console.log("🧾 Complete Sale clicked");

        if (cart.length === 0) {
            alert("🛑 Cart is empty!");
            return;
        }

        fetch("/pos/complete-sale/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": getCSRFToken()
            },
            body: JSON.stringify({ cart: cart })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                alert(`✅ Sale Completed!\nBill No: ${data.bill_no}`);

                cart = [];
                renderCart();
            } else {
                alert("❌ Error saving sale");
            }
        })
        .catch(err => {
            console.error("❌ Backend error:", err);
        });
    });

});

/* =========================================
   CSRF TOKEN HELPER
   ========================================= */
function getCSRFToken() {
    return document.cookie
        .split('; ')
        .find(row => row.startsWith('csrftoken='))
        ?.split('=')[1];
}
