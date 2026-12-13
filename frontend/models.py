from django.db import models
from django.contrib.auth.models import User
import re
from django.core.exceptions import ValidationError

class Games(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    game_number = models.PositiveIntegerField()
    game_start_datetime = models.DateTimeField(auto_now_add=True)
    
    GAME_TYPES = [
        ('bot', 'bot'),
        ('local', 'local'),
    ]
    game_type = models.CharField(max_length=10, choices=GAME_TYPES)
    
    bot_level = models.PositiveSmallIntegerField(null=True, blank=True)
    user_color = models.CharField(max_length=10, null=True, blank=True)
    
    GAME_STATUSES = [
        ('in progress', 'in progress'),
        ('win', 'win'),
        ('loss', 'loss'),
        ('draw', 'draw'),
    ]
    game_status = models.CharField(max_length=20, choices=GAME_STATUSES)
    
    class Meta: 
        unique_together = ['user', 'game_number']

class GameMoves(models.Model):
    game = models.ForeignKey(Games, on_delete=models.CASCADE)
    move_number = models.IntegerField()
    game_position = models.CharField(max_length=100)
    move_notation = models.CharField(max_length=10)
    move_datetime = models.DateTimeField(auto_now_add=True)

class CompletedPuzzles(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    puzzle_number = models.PositiveIntegerField(default=-1)
    completed_datetime = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['user', 'puzzle_number']
        
UCI_MOVE_RE = re.compile(r'^[a-h][1-8][a-h][1-8][qrbn]?$')         
        
class Puzzle(models.Model):
    title = models.CharField(max_length=100, blank=True)
    fen = models.CharField(
        max_length=100,
        help_text='Start position in FEN (all 6 fields). The side to move is the player.'
    )
    solution = models.CharField(
        max_length=300,
        help_text='Moves in UCI separated by spaces: player, opponent, player... '
                  'Odd number of moves, the last one is the player\'s. Example: f6f8 g8f8 b1b8'
    )
    created_datetime = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'Puzzle {self.id}' + (f': {self.title}' if self.title else '')

    def solution_list(self):
        return self.solution.split()

    def clean(self):
        super().clean()
        if not self.fen or not self.solution:
            return  
        
        if len(self.fen.split()) != 6:
            raise ValidationError({'fen': 'FEN must contain all six fields, e.g. "... w - - 0 1".'})

        moves = self.solution.split()
        if len(moves) % 2 == 0:
            raise ValidationError({'solution': 'Solution must have an odd number of moves (it ends with the player\'s move).'})
        for i, uci in enumerate(moves, start=1):
            if not UCI_MOVE_RE.match(uci):
                raise ValidationError({'solution': f'Move {i} ("{uci}") is not valid UCI notation.'})