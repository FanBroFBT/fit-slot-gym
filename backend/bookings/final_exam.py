"""Final examination features: database-backed cross-entity search and admin News CRUD.

Search is read-only, uses parameterized Django ORM lookups, and never exposes
private member, wallet, or booking details. Only admin users can mutate News.
"""
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Exercise, News, Trainer
from .permissions import IsAdminRole


class NewsSerializer(serializers.ModelSerializer):
    class Meta:
        model = News
        fields = ('id', 'title', 'content', 'image_url', 'created_at')
        read_only_fields = ('id', 'created_at')
        extra_kwargs = {'title': {'max_length': 200}, 'content': {'max_length': 5000}}


class NewsListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        rows = News.objects.order_by('-created_at', '-pk')[:100]
        return Response(NewsSerializer(rows, many=True).data)


class CatalogSearchView(APIView):
    """Search trainers, exercises, and gym news via SQL icontains (safe ORM)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = str(request.query_params.get('q', '')).strip()
        if len(query) > 80:
            return Response({'error': 'invalid_query', 'message': 'Search is limited to 80 characters.'}, status=422)
        if not query:
            return Response({'query': '', 'trainers': [], 'exercises': [], 'news': [], 'total': 0})

        trainers = list(Trainer.objects.filter(
            Q(full_name__icontains=query) | Q(specialization__icontains=query) | Q(bio__icontains=query)
        ).order_by('trainer_id').values('trainer_id', 'full_name', 'specialization', 'experience_years')[:20])
        exercises = list(Exercise.objects.filter(
            Q(name__icontains=query) | Q(muscle_group__icontains=query) |
            Q(difficulty__icontains=query) | Q(equipment__icontains=query) |
            Q(instructions__icontains=query)
        ).order_by('name').values('slug', 'name', 'muscle_group', 'difficulty', 'equipment')[:20])
        news = list(News.objects.filter(
            Q(title__icontains=query) | Q(content__icontains=query)
        ).order_by('-created_at', '-pk').values('id', 'title', 'content', 'image_url')[:20])
        return Response({'query': query, 'trainers': trainers, 'exercises': exercises,
                         'news': news, 'total': len(trainers) + len(exercises) + len(news)})


class AdminNewsListCreateView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response(NewsSerializer(News.objects.order_by('-created_at', '-pk')[:100], many=True).data)

    def post(self, request):
        serializer = NewsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AdminNewsDetailView(APIView):
    permission_classes = [IsAdminRole]

    def patch(self, request, news_id):
        obj = get_object_or_404(News, pk=news_id)
        serializer = NewsSerializer(obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, news_id):
        obj = get_object_or_404(News, pk=news_id)
        obj.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
