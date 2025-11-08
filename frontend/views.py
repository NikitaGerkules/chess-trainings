from django.shortcuts import render

# Create your views here.

def index(request):
    return render(request, 'frontend/pages/main-page.html')

def local_game(request):
    return render(request, 'frontend/pages/local-game-page.html')

def sidebar_component(request):
    return render(request, 'frontend/components/sidebar.html')

def bot_game(request):
    return render(request, 'frontend/pages/bot-game-page.html')