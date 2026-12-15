from django.test import TestCase
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from .models import Games, GameMoves, CompletedPuzzles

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

    def test_A9_completed_puzzles_creation(self):
        puzzle = CompletedPuzzles.objects.create(
            user=self.user,
            puzzle_number=1
        )
        self.assertEqual(puzzle.user, self.user)
        self.assertEqual(puzzle.puzzle_number, 1)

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
        CompletedPuzzles.objects.create(user=self.user, puzzle_number=1)
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                CompletedPuzzles.objects.create(user=self.user, puzzle_number=1)