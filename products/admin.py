# Register your models here.
from django.contrib import admin
from .models import Product, Category
from .models import Sale, SaleItem


admin.site.register(Product)
admin.site.register(Category)
admin.site.register(Sale)
admin.site.register(SaleItem)