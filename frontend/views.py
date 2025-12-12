from django.shortcuts import render, redirect
from django.contrib.auth.models import User
from django.contrib.auth import login, authenticate, logout
from django.contrib import messages
from django.http import JsonResponse
import json
from .models import Games, GameMoves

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

def puzzle_game_page(request):
    return render(request, 'frontend/pages/puzzle-game-page.html')

def history_page(request):
    return render(request, 'frontend/pages/history-page.html')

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

def create_game(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated'}, status=401)
    
    if request.method == 'POST':
        try:
            data = json.loads(request.body)

            last_game = Games.objects.filter(user=request.user).order_by('game_number').last()
            next_game_number = last_game.game_number + 1 if last_game else 1
            
            game = Games.objects.create(
                user=request.user,
                game_number=next_game_number,
                game_type=data.get('game_type', 'local'),
                bot_level=data.get('bot_level'),
                user_color=data.get('user_color', 'white'),
                game_status='in progress'
            )
            
            return JsonResponse({
                'success': True,
                'game_id': game.id,
                'game_number': game.game_number
            })
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid method'}, status=400)

def save_move(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated'}, status=401)
    
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            game_id = data.get('game_id')
            
            game = Games.objects.get(id=game_id, user=request.user)
            
            move = GameMoves.objects.create(
                game=game,
                move_number=data['move_number'],
                game_position=data['game_position'],
                move_notation=data['move_notation']
            )
            
            return JsonResponse({'success': True, 'move_id': move.id})
            
        except Games.DoesNotExist:
            return JsonResponse({'error': 'Game not found'}, status=404)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid method'}, status=400)
 
def end_game(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated'}, status=401)
    
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            game_id = data.get('game_id')
            
            game = Games.objects.get(id=game_id, user=request.user)
            
            game.game_status = data['game_status']  # 'win', 'loss', 'draw'
            game.save()
            
            return JsonResponse({'success': True})
            
        except Games.DoesNotExist:
            return JsonResponse({'error': 'Game not found'}, status=404)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid method'}, status=400)
        