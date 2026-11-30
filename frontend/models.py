from django.db import models
from django.contrib.auth.models import User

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