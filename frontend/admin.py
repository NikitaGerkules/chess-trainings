from django.contrib import admin
from .models import Games, GameMoves, CompletedPuzzles, Puzzle

admin.site.register(Games)
admin.site.register(GameMoves)
admin.site.register(CompletedPuzzles)
admin.site.register(Puzzle)
