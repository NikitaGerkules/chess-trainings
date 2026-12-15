from django.test import TestCase
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from .models import Games, GameMoves, CompletedPuzzles, Puzzle

PUZZLE_DATA = {
    'title': 'Mate in 2',
    'fen': '5rk1/4p1pp/5Q2/7B/8/8/5PPP/1R4K1 w - - 0 1',
    'solution': 'f6f8 g8f8 b1b8',
}

class ModelsTestCase(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass'
        )

    def test_A8_games_model_creation(self):
        game = Games.objects.create(
            user=self.user,
            game_number=1,
            game_type='bot',
            bot_level=3,
            user_color='white',
            game_status='in progress'
        )
        self.assertEqual(game.user, self.user)
        self.assertEqual(game.game_number, 1)
        self.assertEqual(game.game_type, 'bot')
        self.assertEqual(game.bot_level, 3)
        self.assertEqual(game.user_color, 'white')
        self.assertEqual(game.game_status, 'in progress')

    def test_A9_game_moves_creation(self):
        game = Games.objects.create(
            user=self.user,
            game_number=1,
            game_type='local',
            game_status='in progress'
        )
        move = GameMoves.objects.create(
            game=game,
            move_number=1,
            game_position='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
            move_notation='e4'
        )
        self.assertEqual(move.game, game)
        self.assertEqual(move.move_number, 1)
        self.assertEqual(move.game_position, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
        self.assertEqual(move.move_notation, 'e4')

    def test_A10_completed_puzzles_creation(self):
        puzzle, _ = Puzzle.objects.get_or_create(id=1, defaults=PUZZLE_DATA)
        completed = CompletedPuzzles.objects.create(user=self.user, puzzle=puzzle)
        self.assertEqual(completed.user, self.user)
        self.assertEqual(completed.puzzle, puzzle)
        
    def test_N11_unique_together_games(self):
        Games.objects.create(
            user=self.user,
            game_number=1,
            game_type='local',
            game_status='in progress'
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Games.objects.create(
                    user=self.user,
                    game_number=1,
                    game_type='bot',
                    game_status='win'
                )

    def test_N12_unique_together_puzzles(self):
        puzzle, _ = Puzzle.objects.get_or_create(id=1, defaults=PUZZLE_DATA)
        CompletedPuzzles.objects.create(user=self.user, puzzle=puzzle)
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                CompletedPuzzles.objects.create(user=self.user, puzzle=puzzle)