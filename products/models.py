from django.db import models
import uuid


# =========================
# CATEGORY
# =========================
class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.name


# =========================
# PRODUCT
# =========================
class Product(models.Model):
    name = models.CharField(max_length=200)

    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    purchase_price = models.DecimalField(max_digits=10, decimal_places=2)
    sale_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.IntegerField(default=0)

    expiry_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


# =========================
# SALE (BILL)
# =========================
class Sale(models.Model):
    # Internal daily bill number (shop use)
    bill_no = models.PositiveIntegerField()

    # Customer-facing unique verification ID
    ref_id = models.CharField(
        max_length=8,
        unique=True,
        editable=False,
        null=True,     # migration safe
        blank=True
    )

    # -------- CUSTOMER --------
    CUSTOMER_TYPES = (
        ("walkin", "Walk-in"),
        ("named", "Named"),
    )

    customer_type = models.CharField(
        max_length=10,
        choices=CUSTOMER_TYPES,
        default="walkin"
    )

    customer_name = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    # -------- DISCOUNT --------
    DISCOUNT_TYPES = (
        ("none", "No Discount"),
        ("percent", "Percentage"),
        ("rs", "Amount"),
    )

    discount_type = models.CharField(
        max_length=10,
        choices=DISCOUNT_TYPES,
        default="none"
    )

    discount_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    # -------- TOTALS --------
    total_before_discount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    total_after_discount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    date = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.ref_id:
            self.ref_id = uuid.uuid4().hex[:8].upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Bill {self.bill_no} | Ref {self.ref_id}"


# =========================
# SALE ITEMS
# =========================
class SaleItem(models.Model):
    sale = models.ForeignKey(
        Sale,
        on_delete=models.CASCADE,
        related_name="items"
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT
    )

    qty = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    total = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product.name} x {self.qty}"
