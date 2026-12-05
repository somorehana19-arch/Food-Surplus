from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (('Role', {'fields': ('role', 'phone')}),)
    list_display = ('username', 'role', 'is_staff')


admin.site.register(User, CustomUserAdmin) 