from django.shortcuts import render, redirect
from django.contrib.auth.models import User
from django.contrib.auth import login, authenticate, logout
from django.contrib import messages
from django.http import JsonResponse
import json
from django.core.exceptions import ValidationError
from .models import Games, GameMoves, CompletedPuzzles, Puzzle

VALID_GAME_TYPES = ('local', 'bot')
VALID_USER_COLORS = ('w', 'b', 'white', 'black')
VALID_FINISHED_STATUSES = ('win', 'loss', 'draw')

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
    puzzles = Puzzle.objects.all()
    return render(request, 'frontend/pages/puzzles-page.html', {'puzzles': puzzles})

def puzzle_game_page(request):
    return render(request, 'frontend/pages/puzzle-game-page.html')

def history_page(request):
    return render(request, 'frontend/pages/history-page.html')

def history_game_page(request):
    return render(request, 'frontend/pages/history-game-page.html')

def puzzle_editor_page(request): #page for admin: adding new puzzles
    if not request.user.is_staff:
        return redirect('index')
    return render(request, 'frontend/pages/puzzle-editor-page.html')

def register_view(request):
    if request.method == 'POST':
        username = request.POST.get('username', '').strip()
        email = request.POST.get('email', '').strip()
        password = request.POST.get('password', '')
        password2 = request.POST.get('password2', '')

        if not username or not email or not password:
            messages.error(request, 'All fields are required')
            return render(request, 'frontend/pages/auth_pages/register-page.html')

        if password != password2:
            messages.error(request, 'Passwords do not match')
            return render(request, 'frontend/pages/auth_pages/register-page.html')

        if User.objects.filter(username=username).exists():
            messages.error(request, 'User with this username already exists')
            return render(request, 'frontend/pages/auth_pages/register-page.html')

        if User.objects.filter(email__iexact=email).exists():
            messages.error(request, 'User with this email already exists')
            return render(request, 'frontend/pages/auth_pages/register-page.html')

        user = User.objects.create_user(username=username, email=email, password=password)

        login(request, user)
        messages.success(request, 'Registered successfully!')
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
            
            game_type = data.get('game_type', 'local')
            user_color = data.get('user_color', 'white')
            bot_level = data.get('bot_level')

            if game_type not in VALID_GAME_TYPES:
                return JsonResponse({'error': 'Invalid game_type'}, status=400)
            if user_color not in VALID_USER_COLORS:
                return JsonResponse({'error': 'Invalid user_color'}, status=400)
            if game_type == 'bot':
                try:
                    bot_level = int(bot_level)  # the client sends it as a string taken from the URL
                except (TypeError, ValueError):
                    return JsonResponse({'error': 'bot_level must be a number from 1 to 6'}, status=400)
                if not 1 <= bot_level <= 6:
                    return JsonResponse({'error': 'bot_level must be a number from 1 to 6'}, status=400)
            else:
                bot_level = None

            last_game = Games.objects.filter(user=request.user).order_by('game_number').last()
            next_game_number = last_game.game_number + 1 if last_game else 1
            
            game = Games.objects.create(
                user=request.user,
                game_number=next_game_number,
                game_type=game_type,
                bot_level=bot_level,
                user_color=user_color,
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
            
            game_status = data.get('game_status')
            if game_status not in VALID_FINISHED_STATUSES:
                return JsonResponse({'error': 'Invalid game_status'}, status=400)
            
            game = Games.objects.get(id=game_id, user=request.user)
            game.game_status = game_status
            
            game.save()
            
            return JsonResponse({'success': True})
            
        except Games.DoesNotExist:
            return JsonResponse({'error': 'Game not found'}, status=404)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid method'}, status=400)
        
def add_completed_puzzle(request): #saves puzzle as completed for current user
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated'}, status=401)
    
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            puzzle_number = data.get('puzzle_number')
            
            if not puzzle_number:
                return JsonResponse({'error': 'puzzle_number is required'}, status=400)
            
            if not Puzzle.objects.filter(id=puzzle_number).exists():
                return JsonResponse({'error': 'Puzzle not found'}, status=404)
            
            existing = CompletedPuzzles.objects.filter(
                user=request.user,
                puzzle_number=puzzle_number
            ).first()
            
            if existing:
                return JsonResponse({
                    'success': True, 
                    'created': False,
                    'message': 'Puzzle already completed'
                })
            
            puzzle = CompletedPuzzles.objects.create(
                    user=request.user,
                    puzzle_number=puzzle_number,
            )
            return JsonResponse({'success': True, 'created': True})
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid method'}, status=400)

def get_completed_puzzles(request): #returns puzzles coompleted by this user
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated'}, status=401)
    
    if request.method == 'GET':
        try:
            puzzles = CompletedPuzzles.objects.filter(user=request.user).order_by('-completed_datetime')
            
            puzzles_list = []
            for puzzle in puzzles:
                puzzles_list.append({
                    'puzzle_number': puzzle.puzzle_number,
                    'completed_datetime': puzzle.completed_datetime.isoformat()
                })
            
            return JsonResponse({'puzzles': puzzles_list, 'count': len(puzzles_list)})
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid method'}, status=400)

def get_user_games(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated'}, status=401)
    
    if request.method == 'GET':
        try:
            games = Games.objects.filter(user=request.user).order_by('-game_start_datetime')
            
            games_list = []
            for game in games:
                games_list.append({
                    'id': game.id,
                    'game_number': game.game_number,
                    'game_type': game.game_type,
                    'bot_level': game.bot_level,
                    'user_color': game.user_color,
                    'game_status': game.game_status,
                    'game_start_datetime': game.game_start_datetime.isoformat(),
                    'formatted_date': game.game_start_datetime.strftime('%Y-%m-%d %H:%M'),
                })
            
            return JsonResponse({
                'success': True,
                'games': games_list,
                'count': len(games_list)
            })
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Invalid method'}, status=400)

def get_game_moves(request, game_id): #returns all moves from certain game
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated'}, status=401)

    if request.method == 'GET':
        try:
            if not Games.objects.filter(id=game_id, user=request.user).exists():
                return JsonResponse({'error': 'Game not found'}, status=404)

            moves = GameMoves.objects.filter(game_id=game_id).order_by('move_number')
            moves_list = []
            for move in moves:
                moves_list.append({
                    'move_number': move.move_number,
                    'notation': move.move_notation,
                    'position': move.game_position,
                    'datetime': move.move_datetime.isoformat(),
                })

            return JsonResponse({'moves': moves_list, 'count': len(moves_list)})

        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)

    return JsonResponse({'error': 'Invalid method'}, status=400)

def get_puzzle(request, puzzle_id): #returns start position and correct moves of one puzzle
    if request.method == 'GET':
        try:
            puzzle = Puzzle.objects.get(id=puzzle_id)
            return JsonResponse({
                'success': True,
                'id': puzzle.id,
                'title': puzzle.title,
                'fen': puzzle.fen,
                'solution': puzzle.solution_list(),
            })
        except Puzzle.DoesNotExist:
            return JsonResponse({'success': False, 'error': 'Puzzle not found'}, status=404)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)

    return JsonResponse({'error': 'Invalid method'}, status=400)

def create_puzzle(request): #admin only
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated'}, status=401)
    if not request.user.is_staff:
        return JsonResponse({'error': 'Admin rights required'}, status=403)

    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            puzzle = Puzzle(
                title=data.get('title', '').strip(),
                fen=data.get('fen', '').strip(),
                solution=' '.join(data.get('solution', '').split()),
            )
            puzzle.full_clean()  # runs Puzzle.clean(): FEN and every move are checked
            puzzle.save()
            return JsonResponse({'success': True, 'puzzle_id': puzzle.id})

        except ValidationError as e:
            return JsonResponse({'error': ' '.join(e.messages)}, status=400)
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)

    return JsonResponse({'error': 'Invalid method'}, status=400)