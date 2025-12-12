from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    # Add more URL patterns

    path('components/sidebar/', views.sidebar_component, name='sidebar_component'),
    path('local-game-page/', views.local_game, name='local_game'),
    path('bot-game-page/', views.bot_game, name='bot_game'),
    path('puzzle-game-page', views.puzzle_game_page, name='puzzle_game'),
    path('register-page/', views.register_view, name='register'),
    path('login-page/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('puzzles-page/', views.puzzles_page, name='puzzles_page'),
    path('history-page/', views.puzzles_page, name='history_page'),
    path('api/create-game/', views.create_game, name='create_game'),
    path('api/save-move/', views.save_move, name='save_move'),
    path('api/end-game/', views.end_game, name='end_game'),
]