from django.shortcuts import render

# Create your views here.

def index(request):
    return render(request, 'frontend/pages/main-page.html')

def offline_game(request):
    return render(request, 'frontend/pages/offline-game-page.html')

def sidebar_component(request):
    return render(request, 'frontend/components/sidebar.html')