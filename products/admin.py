from django.contrib import admin
from .models import Product, Category, Sale, SaleItem

admin.site.register(Category)
admin.site.register(Product)
admin.site.register(Sale)
admin.site.register(SaleItem)
