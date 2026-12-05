from django.urls import path
from .views import ImpactView

urlpatterns = [
    path('', ImpactView.as_view()),
]