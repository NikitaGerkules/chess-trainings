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
    path('history-page/', views.history_page, name='history_page'),
    path('history-game-page/', views.history_game_page, name='history_game'),
    path('api/create-game/', views.create_game, name='create_game'),
    path('api/save-move/', views.save_move, name='save_move'),
    path('api/end-game/', views.end_game, name='end_game'),
    path('api/puzzles/add/', views.add_completed_puzzle, name='add_puzzle'),
    path('api/puzzles/get/', views.get_completed_puzzles, name='get_puzzles'),
    path('api/games/get/', views.get_user_games, name='get_user_games'),
    path('api/games/<int:game_id>/moves/', views.get_game_moves, name='get_game_moves'),
    path('puzzle-editor/', views.puzzle_editor_page, name='puzzle_editor'),
    path('api/puzzles/create/', views.create_puzzle, name='create_puzzle'),
    path('api/puzzles/<int:puzzle_id>/', views.get_puzzle, name='get_puzzle'),
]