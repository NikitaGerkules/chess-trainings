from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    # Add more URL patterns

    path('components/sidebar/', views.sidebar_component, name='sidebar_component'),
    path('offline-game-page/', views.offline_game, name='offline_game'),
]