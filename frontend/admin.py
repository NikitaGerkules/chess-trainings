from django.contrib import admin
from .models import Games, GameMoves, CompletedPuzzles

admin.site.register(Games)
admin.site.register(GameMoves)
admin.site.register(CompletedPuzzles)