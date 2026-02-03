from django.urls import path
from . import views

urlpatterns = [
    path("", views.product_list, name="product_list"),
    path("add/", views.add_product, name="add_product"),
    path("edit/<int:pk>/", views.edit_product, name="edit_product"),
    path("delete/<int:pk>/", views.delete_product, name="delete_product"),

    path("pos/", views.pos_view, name="pos"),
    path("pos/complete-sale/", views.complete_sale, name="complete_sale"),
]
