from django.contrib import admin
from .models import BusinessProfile, FoodListing, CharityProfile


@admin.register(CharityProfile)
class CharityAdmin(admin.ModelAdmin):
    list_display = ('org_name', 'user', 'is_verified')
    list_filter = ('is_verified',)
    list_editable = ('is_verified',)


admin.site.register(BusinessProfile)
admin.site.register(FoodListing)