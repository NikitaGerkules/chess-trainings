from django.test import TestCase, Client
from django.contrib.auth.models import User
from django.urls import reverse
from .models import Games, GameMoves, CompletedPuzzles
import json

class ApiViewsTestCase(TestCase):
    def setUp(self):
        self.client = Client()
        self.user = User.objects.create_user(
            username='testuser',
            password='testpass'
        )
        self.client.login(username='testuser', password='testpass')

    def test_create_game_success(self):
        response = self.client.post(
            reverse('create_game'),  # ✓ правильно
            json.dumps({
                'game_type': 'bot',
                'bot_level': 3,
                'user_color': 'white'
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Games.objects.count(), 1)

    def test_save_move_success(self):
        game = Games.objects.create(
            user=self.user,
            game_number=1,
            game_type='local',
            game_status='in progress'
        )
        response = self.client.post(
            reverse('save_move'),  # ✓ правильно
            json.dumps({
                'game_id': game.id,
                'move_number': 1,
                'game_position': 'start_position',
                'move_notation': 'e4'
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(GameMoves.objects.count(), 1)

    def test_end_game_success(self):
        game = Games.objects.create(
            user=self.user,
            game_number=1,
            game_type='local',
            game_status='in progress'
        )
        response = self.client.post(
            reverse('end_game'),  # ✓ правильно
            json.dumps({
                'game_id': game.id,
                'game_status': 'win'
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        game.refresh_from_db()
        self.assertEqual(game.game_status, 'win')

    def test_add_completed_puzzle_success(self):
        response = self.client.post(
            reverse('add_puzzle'),  # ← ИСПРАВЛЕНО: было 'add_completed_puzzle'
            json.dumps({
                'puzzle_number': 1
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(CompletedPuzzles.objects.count(), 1)

    def test_add_completed_puzzle_already_exists(self):
        CompletedPuzzles.objects.create(
            user=self.user,
            puzzle_number=1
        )
        response = self.client.post(
            reverse('add_puzzle'),  # ← ИСПРАВЛЕНО: было 'add_completed_puzzle'
            json.dumps({
                'puzzle_number': 1
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertFalse(data['created'])

    def test_get_completed_puzzles_success(self):
        CompletedPuzzles.objects.create(
            user=self.user,
            puzzle_number=1
        )
        CompletedPuzzles.objects.create(
            user=self.user,
            puzzle_number=2
        )
        response = self.client.get(
            reverse('get_puzzles')  # ← ИСПРАВЛЕНО: было 'get_completed_puzzles'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['count'], 2)

    def test_get_user_games_success(self):
        Games.objects.create(
            user=self.user,
            game_number=1,
            game_type='local',
            game_status='win'
        )
        Games.objects.create(
            user=self.user,
            game_number=2,
            game_type='bot',
            game_status='loss',
            bot_level=2
        )
        response = self.client.get(
            reverse('get_user_games')  # ✓ правильно
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['count'], 2)

    def test_get_game_moves_success(self):
        game = Games.objects.create(
            user=self.user,
            game_number=1,
            game_type='local',
            game_status='in progress'
        )
        GameMoves.objects.create(
            game=game,
            move_number=1,
            game_position='pos1',
            move_notation='e4'
        )
        response = self.client.get(
            reverse('get_game_moves', args=[game.id])  # ✓ правильно
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['count'], 1)