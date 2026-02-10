from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import transaction
from django.utils import timezone
from decimal import Decimal
import json

from .models import Product, Category, Sale, SaleItem


# =====================================================
# PRODUCT LIST
# =====================================================
def product_list(request):
    products = Product.objects.all().order_by("-id")
    return render(request, "products/product_list.html", {
        "products": products
    })


# =====================================================
# ADD PRODUCT
# =====================================================
def add_product(request):
    categories = Category.objects.all()

    if request.method == "POST":
        category = None

        if request.POST.get("new_category"):
            category, _ = Category.objects.get_or_create(
                name=request.POST.get("new_category").strip()
            )
        elif request.POST.get("category"):
            category = Category.objects.get(id=request.POST.get("category"))

        Product.objects.create(
            name=request.POST.get("name").strip(),
            category=category,
            purchase_price=request.POST.get("purchase_price") or 0,
            sale_price=request.POST.get("sale_price") or 0,
            quantity=int(request.POST.get("quantity") or 0),
            expiry_date=request.POST.get("expiry_date") or None
        )

        return redirect("/")

    return render(request, "products/add_product.html", {
        "categories": categories
    })


# =====================================================
# EDIT PRODUCT
# =====================================================
def edit_product(request, pk):
    product = get_object_or_404(Product, pk=pk)
    categories = Category.objects.all()

    if request.method == "POST":
        product.name = request.POST.get("name")
        product.purchase_price = request.POST.get("purchase_price") or 0
        product.sale_price = request.POST.get("sale_price") or 0
        product.quantity = request.POST.get("quantity") or 0
        product.expiry_date = request.POST.get("expiry_date") or None

        if request.POST.get("new_category"):
            category, _ = Category.objects.get_or_create(
                name=request.POST.get("new_category").strip()
            )
            product.category = category
        elif request.POST.get("category"):
            product.category = Category.objects.get(id=request.POST.get("category"))
        else:
            product.category = None

        product.save()
        return redirect("/")

    return render(request, "products/edit_product.html", {
        "product": product,
        "categories": categories
    })


# =====================================================
# DELETE PRODUCT
# =====================================================
def delete_product(request, pk):
    product = get_object_or_404(Product, pk=pk)
    product.delete()
    return redirect("/")


# =====================================================
# POS SCREEN
# =====================================================
def pos_view(request):
    products = list(
        Product.objects.filter(quantity__gt=0)
        .values("id", "name", "sale_price")
    )

    last_sale = Sale.objects.order_by("-id").first()

    return render(request, "products/pos.html", {
        "products": products,
        "last_bill_no": last_sale.bill_no if last_sale else 0
    })


# =====================================================
# COMPLETE SALE (FINAL – DISCOUNT + CUSTOMER READY)
# =====================================================
from decimal import Decimal, InvalidOperation

@csrf_exempt
@transaction.atomic
def complete_sale(request):
    if request.method != "POST":
        return JsonResponse({"success": False, "error": "Invalid request"})

    try:
        data = json.loads(request.body)
    except:
        return JsonResponse({"success": False, "error": "Invalid JSON"})

    cart = data.get("cart", [])
    if not cart:
        return JsonResponse({"success": False, "error": "Cart empty"})

    # ---------- SAFE READ ----------
    discount_type = data.get("discount_type", "none")

    try:
        discount_value = Decimal(str(data.get("discount_value") or "0"))
    except InvalidOperation:
        discount_value = Decimal("0")

    customer_type = data.get("customer_type", "walkin")
    customer_name = data.get("customer_name") or None

    # ---------- BILL NUMBER ----------
    last_sale = Sale.objects.order_by("-id").first()
    next_bill_no = last_sale.bill_no + 1 if last_sale else 1

    total_before = Decimal("0.00")

    # ---------- CALCULATE TOTAL ----------
    for item in cart:
        product = Product.objects.get(id=item["id"])
        qty = int(item["qty"])
        total_before += Decimal(qty) * product.sale_price

    # ---------- DISCOUNT ----------
    discount_amount = Decimal("0.00")

    if discount_type == "percent" and discount_value > 0:
        discount_amount = (total_before * discount_value) / Decimal("100")

    elif discount_type == "rs" and discount_value > 0:
        discount_amount = discount_value

    total_after = total_before - discount_amount
    if total_after < 0:
        total_after = Decimal("0.00")

    # ---------- SAVE SALE ----------
    sale = Sale.objects.create(
        bill_no=next_bill_no,
        customer_type=customer_type,
        customer_name=customer_name,
        discount_type=discount_type,
        discount_value=discount_value,
        total_before_discount=total_before,
        total_after_discount=total_after,
    )

    # ---------- SAVE ITEMS ----------
    for item in cart:
        product = Product.objects.get(id=item["id"])
        qty = int(item["qty"])

        line_total = Decimal(qty) * product.sale_price

        SaleItem.objects.create(
            sale=sale,
            product=product,
            qty=qty,
            price=product.sale_price,
            total=line_total,
        )

        product.quantity -= qty
        product.save()

    return JsonResponse({
        "success": True,
        "bill_no": sale.bill_no,
        "ref_id": sale.ref_id,
        "date": sale.date.strftime("%d-%b-%Y %I:%M %p"),
    })
