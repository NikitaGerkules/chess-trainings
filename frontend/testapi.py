import json

from django.contrib.auth.models import User
from django.test import Client, TestCase
from django.urls import reverse

from .models import CompletedPuzzles, GameMoves, Games, Puzzle

PUZZLE_FEN = '5rk1/4p1pp/5Q2/7B/8/8/5PPP/1R4K1 w - - 0 1'
PUZZLE_SOLUTION = 'f6f8 g8f8 b1b8'
FEN_AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'


class ApiTestBase(TestCase):
    """Shared test data: a logged-in user and puzzle #1 (it exists after the seed migration)."""

    def setUp(self):
        self.client = Client()
        self.user = User.objects.create_user(username='testuser', password='testpass')
        self.client.login(username='testuser', password='testpass')
        Puzzle.objects.get_or_create(
            id=1,
            defaults={'title': 'Mate in 2', 'fen': PUZZLE_FEN, 'solution': PUZZLE_SOLUTION},
        )

    def post_json(self, url_name, data, client=None):
        return (client or self.client).post(
            reverse(url_name),
            json.dumps(data),
            content_type='application/json'
        )

    def make_game(self, user=None, number=1, game_type='local', status='in progress'):
        return Games.objects.create(
            user=user or self.user,
            game_number=number,
            game_type=game_type,
            game_status=status
        )

    def make_admin_client(self):
        User.objects.create_user(username='admin', password='adminpass', is_staff=True)
        admin_client = Client()
        admin_client.login(username='admin', password='adminpass')
        return admin_client

    def make_other_user(self):
        return User.objects.create_user(username='other', password='otherpass')


class ApiViewsTestCase(ApiTestBase):
    """Table 10 valid-class API tests: A1-A7, A11, A12 (A8-A10 are in testmodels.py)."""

    def test_A1_create_game(self):
        response = self.post_json('create_game', {
            'game_type': 'bot',
            'bot_level': 3,
            'user_color': 'white'
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Games.objects.count(), 1)
        game = Games.objects.get()
        self.assertEqual(game.game_type, 'bot')
        self.assertEqual(game.bot_level, 3)
        self.assertEqual(game.game_status, 'in progress')

    def test_A2_save_move(self):
        game = self.make_game()
        response = self.post_json('save_move', {
            'game_id': game.id,
            'move_number': 1,
            'game_position': FEN_AFTER_E4,
            'move_notation': 'e2e4q'
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(GameMoves.objects.count(), 1)
        self.assertEqual(GameMoves.objects.get().game_position, FEN_AFTER_E4)

    def test_A3_end_game(self):
        game = self.make_game()
        response = self.post_json('end_game', {'game_id': game.id, 'game_status': 'win'})
        self.assertEqual(response.status_code, 200)
        game.refresh_from_db()
        self.assertEqual(game.game_status, 'win')

    def test_A4_mark_puzzle_completed(self):
        response = self.post_json('add_puzzle', {'puzzle_id': 1})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['created'])
        self.assertEqual(CompletedPuzzles.objects.count(), 1)

    def test_A5_get_completed_puzzles(self):
        second, _ = Puzzle.objects.get_or_create(
            id=2,
            defaults={'title': 'Second', 'fen': PUZZLE_FEN, 'solution': PUZZLE_SOLUTION},
        )
        CompletedPuzzles.objects.create(user=self.user, puzzle_id=1)
        CompletedPuzzles.objects.create(user=self.user, puzzle_id=second.id)
        response = self.client.get(reverse('get_puzzles'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['count'], 2)

    def test_A6_get_user_games(self):
        self.make_game(number=1, status='win')
        self.make_game(number=2, game_type='bot', status='loss')
        response = self.client.get(reverse('get_user_games'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['count'], 2)

    def test_A7_get_game_moves(self):
        game = self.make_game()
        GameMoves.objects.create(
            game=game, move_number=1, game_position=FEN_AFTER_E4, move_notation='e2e4q'
        )
        response = self.client.get(reverse('get_game_moves', args=[game.id]))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['count'], 1)
        self.assertIsInstance(data['moves'], list)
        self.assertEqual(data['moves'][0]['notation'], 'e2e4q')

    def test_A11_create_puzzle_by_admin(self):
        admin_client = self.make_admin_client()
        before = Puzzle.objects.count()
        response = self.post_json('create_puzzle', {
            'title': 'Test puzzle',
            'fen': PUZZLE_FEN,
            'solution': PUZZLE_SOLUTION
        }, client=admin_client)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['success'])
        self.assertEqual(Puzzle.objects.count(), before + 1)
        puzzle = Puzzle.objects.get(id=response.json()['puzzle_id'])
        self.assertEqual(puzzle.fen, PUZZLE_FEN)
        self.assertEqual(puzzle.solution, PUZZLE_SOLUTION)

    def test_A12_get_puzzle(self):
        response = self.client.get(reverse('get_puzzle', args=[1]))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['fen'], PUZZLE_FEN)
        self.assertEqual(data['solution'], ['f6f8', 'g8f8', 'b1b8'])
        self.assertEqual(len(data['solution']), 3)


class ApiNegativeTestCase(ApiTestBase):
    """Table 11 invalid-class API tests: N1-N10 (N11, N12 are in testmodels.py)."""

    def test_N1_requests_without_login(self):
        guest = Client()
        requests = [
            ('create_game', 'post'),
            ('save_move', 'post'),
            ('end_game', 'post'),
            ('get_user_games', 'get'),
            ('add_puzzle', 'post'),
            ('get_puzzles', 'get'),
        ]
        for url_name, method in requests:
            with self.subTest(endpoint=url_name):
                if method == 'post':
                    response = guest.post(reverse(url_name), json.dumps({}), content_type='application/json')
                else:
                    response = guest.get(reverse(url_name))
                self.assertEqual(response.status_code, 401)

    def test_N2_save_move_to_foreign_game(self):
        game = self.make_game(user=self.make_other_user())
        response = self.post_json('save_move', {
            'game_id': game.id,
            'move_number': 1,
            'game_position': FEN_AFTER_E4,
            'move_notation': 'e2e4q'
        })
        self.assertEqual(response.status_code, 404)
        self.assertEqual(GameMoves.objects.count(), 0)

    def test_N3_end_foreign_game(self):
        game = self.make_game(user=self.make_other_user())
        response = self.post_json('end_game', {'game_id': game.id, 'game_status': 'win'})
        self.assertEqual(response.status_code, 404)
        game.refresh_from_db()
        self.assertEqual(game.game_status, 'in progress')

    def test_N4_get_moves_of_foreign_game(self):
        game = self.make_game(user=self.make_other_user())
        GameMoves.objects.create(
            game=game, move_number=1, game_position=FEN_AFTER_E4, move_notation='e2e4q'
        )
        response = self.client.get(reverse('get_game_moves', args=[game.id]))
        self.assertEqual(response.status_code, 404)

    def test_N5_wrong_http_method(self):
        response = self.client.get(reverse('create_game'))
        self.assertEqual(response.status_code, 400)

    def test_N6_create_puzzle_by_non_admin(self):
        before = Puzzle.objects.count()
        response = self.post_json('create_puzzle', {
            'title': 'Test puzzle',
            'fen': PUZZLE_FEN,
            'solution': PUZZLE_SOLUTION
        })
        self.assertEqual(response.status_code, 403)
        self.assertEqual(Puzzle.objects.count(), before)

    def test_N7_invalid_puzzle_data(self):
        admin_client = self.make_admin_client()
        before = Puzzle.objects.count()
        cases = {
            'fen with five fields': ('5rk1/4p1pp/5Q2/7B/8/8/5PPP/1R4K1 w - -', PUZZLE_SOLUTION),
            'even number of moves': (PUZZLE_FEN, 'f6f8 g8f8'),
            'move is not in UCI': (PUZZLE_FEN, 'f6f8 g8f8 Rb8'),
        }
        for name, (fen, solution) in cases.items():
            with self.subTest(case=name):
                response = self.post_json('create_puzzle', {
                    'title': 'Bad puzzle',
                    'fen': fen,
                    'solution': solution
                }, client=admin_client)
                self.assertEqual(response.status_code, 400)
                self.assertIn('error', response.json())
        self.assertEqual(Puzzle.objects.count(), before)

    def test_N8_mark_nonexistent_puzzle(self):
        response = self.post_json('add_puzzle', {'puzzle_id': 999})
        self.assertEqual(response.status_code, 404)
        self.assertEqual(CompletedPuzzles.objects.count(), 0)

    def test_N9_get_nonexistent_puzzle(self):
        response = self.client.get(reverse('get_puzzle', args=[999]))
        self.assertEqual(response.status_code, 404)

    def test_N10_register_with_taken_username(self):
        response = Client().post(reverse('register'), {
            'username': 'testuser',
            'email': 'new@example.com',
            'password': 'pass12345',
            'password2': 'pass12345'
        })
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'User with this username already exists')
        self.assertEqual(User.objects.filter(username='testuser').count(), 1)