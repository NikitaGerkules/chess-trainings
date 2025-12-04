from django.shortcuts import render, redirect
from django.contrib.auth.models import User
from django.contrib.auth import login, authenticate, logout
from django.contrib import messages

# Create your views here.

def index(request):
    return render(request, 'frontend/pages/main-page.html')

def local_game(request):
    return render(request, 'frontend/pages/local-game-page.html')

def sidebar_component(request):
    return render(request, 'frontend/components/sidebar.html')

def bot_game(request):
    return render(request, 'frontend/pages/bot-game-page.html')

def puzzles_page(request):
    return render(request, 'frontend/pages/puzzles-page.html')

def register_view(request):
    if request.method == 'POST':
        username = request.POST['username']
        email = request.POST['email']
        password = request.POST['password']
        password2 = request.POST['password2']
        
        if password != password2:
            messages.error(request, 'Passwords do not match')
            return render(request, 'frontend/pages/auth_pages/register-page.html')
        
        if User.objects.filter(username=username).exists():
            messages.error(request, 'User with this username already exists')
            return render(request, 'frontend/pages/auth_pages/register-page.html')
        
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password
        )
        
        login(request, user)
        messages.success(request, 'Rgistered successfully!')
        return redirect('index')
    
    return render(request, 'frontend/pages/auth_pages/register-page.html')

def login_view(request):
    if request.method == "POST":
        username = request.POST["username"]
        password = request.POST["password"]

        user = authenticate(request, username=username, password=password)

        if user:
            login(request, user)
            return redirect("index")
        
        else:
            messages.error(request, 'Wrong username or password')
            return render(request, 'frontend/pages/auth_pages/login-page.html')
            

    return render(request, 'frontend/pages/auth_pages/login-page.html')

def logout_view(request):
    this_page = request.META.get('HTTP_REFERER', 'index')  # Back to 'index' if no reference
    
    logout(request)
    
    return redirect(this_page)
        