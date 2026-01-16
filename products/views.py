import json
import uuid
from decimal import Decimal

from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from .models import Product, Category, Sale, SaleItem


# ======================================================
# PRODUCT LIST (Inventory Dashboard)
# ======================================================
def product_list(request):
    products = Product.objects.all().order_by("name", "id")
    return render(request, "products/product_list.html", {
        "products": products
    })


# ======================================================
# ADD PRODUCT (with new category option)
# ======================================================
def add_product(request):
    categories = Category.objects.all()

    if request.method == "POST":
        category = None

        # New category entered
        if request.POST.get("new_category"):
            category, _ = Category.objects.get_or_create(
                name=request.POST["new_category"].strip()
            )

        # Selected category
        elif request.POST.get("category"):
            category = Category.objects.get(id=request.POST["category"])

        Product.objects.create(
            name=request.POST["name"].strip(),
            category=category,
            purchase_price=Decimal(request.POST["purchase_price"]),
            sale_price=Decimal(request.POST["sale_price"]),
            quantity=int(request.POST["quantity"]),
            expiry_date=request.POST.get("expiry_date") or None
        )

        return redirect("product_list")

    return render(request, "products/add_product.html", {
        "categories": categories
    })


# ======================================================
# EDIT PRODUCT
# ======================================================
def edit_product(request, pk):
    product = get_object_or_404(Product, pk=pk)
    categories = Category.objects.all()

    if request.method == "POST":
        category = None

        if request.POST.get("new_category"):
            category, _ = Category.objects.get_or_create(
                name=request.POST["new_category"].strip()
            )
        elif request.POST.get("category"):
            category = Category.objects.get(id=request.POST["category"])

        product.name = request.POST["name"].strip()
        product.category = category
        product.purchase_price = Decimal(request.POST["purchase_price"])
        product.sale_price = Decimal(request.POST["sale_price"])
        product.quantity = int(request.POST["quantity"])
        product.expiry_date = request.POST.get("expiry_date") or None
        product.save()

        return redirect("product_list")

    return render(request, "products/edit_product.html", {
        "product": product,
        "categories": categories
    })


# ======================================================
# DELETE PRODUCT
# ======================================================
def delete_product(request, pk):
    product = get_object_or_404(Product, pk=pk)
    product.delete()
    return redirect("product_list")


# ======================================================
# POS SCREEN
# ======================================================
def pos_view(request):
    products = Product.objects.filter(quantity__gt=0).order_by("name")
    return render(request, "products/pos.html", {
        "products": products
    })


# ======================================================
# COMPLETE SALE (POS → DATABASE)
# ======================================================
@csrf_exempt
def complete_sale(request):
    if request.method != "POST":
        return JsonResponse({
            "success": False,
            "error": "Invalid request method"
        })

    try:
        data = json.loads(request.body)
        cart = data.get("cart", [])

        if not cart:
            return JsonResponse({
                "success": False,
                "error": "Cart is empty"
            })

        # Generate Bill Number
        bill_no = f"BILL-{uuid.uuid4().hex[:8].upper()}"

        sale = Sale.objects.create(
            bill_no=bill_no,
            total_amount=Decimal("0.00")
        )

        grand_total = Decimal("0.00")

        for item in cart:
            product = Product.objects.get(name=item["name"])

            qty = int(item["qty"])
            price = Decimal(str(item["price"]))
            subtotal = price * qty

            # Stock check
            if product.quantity < qty:
                return JsonResponse({
                    "success": False,
                    "error": f"Not enough stock for {product.name}"
                })

            # Save sale item
            SaleItem.objects.create(
                sale=sale,
                product=product,
                quantity=qty,
                price=price,
                subtotal=subtotal
            )

            # Minus stock
            product.quantity -= qty
            product.save()

            grand_total += subtotal

        sale.total_amount = grand_total
        sale.save()

        return JsonResponse({
            "success": True,
            "bill_no": bill_no,
            "total": str(grand_total)
        })

    except Exception as e:
        return JsonResponse({
            "success": False,
            "error": str(e)
        })
