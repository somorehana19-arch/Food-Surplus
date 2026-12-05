from django.db.models import Sum, F, DecimalField, ExpressionWrapper
from django.db.models.functions import TruncDate
from rest_framework.response import Response
from rest_framework.views import APIView

from reservations.models import Reservation


class ImpactView(APIView):
    authentication_classes = []
    permission_classes = []

    def get(self, request):
        collected = Reservation.objects.filter(status='collected')

        meals = collected.aggregate(t=Sum('quantity'))['t'] or 0
        money = collected.aggregate(
            t=Sum(ExpressionWrapper(
                F('quantity') * F('listing__discounted_price'),
                output_field=DecimalField(),
            ))
        )['t'] or 0

        daily = (
            collected.annotate(day=TruncDate('created_at'))
            .values('day')
            .annotate(meals=Sum('quantity'))
            .order_by('day')
        )

        return Response({
            'meals_saved': meals,
            'money_recovered': float(money),
            'daily': [{'day': str(d['day']), 'meals': d['meals']} for d in daily],
        })