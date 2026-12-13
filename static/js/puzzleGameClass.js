class PuzzleGame extends ChessGame {
    constructor(startPos, solutionSequence, puzzleNumber) {
        let playerColor = startPos.split(' ')[1];
        super(playerColor, startPos);
        this.currentMove = 0;
        this.solutionSequence = solutionSequence;
        this.puzzleNumber = puzzleNumber;
    }

    //no need in saving these
    async gameStartedToDB() { }
    async saveMoveToDB(move) { }
    async gameEndedToDB(result) { }

    moveStringToSequence(move) {
        let fromSquare = move[0] + move[1];
        let targetSquare = move[2] + move[3];
        let promotionPiece = 'q';
        if (move.length === 5) promotionPiece = move[4];
        return [fromSquare, targetSquare, promotionPiece]
    }

    makeUserMove(fromSquare, targetSquare, piece) {
        const result = this.tryMakeMove(fromSquare, targetSquare); //if not legal just returns
        if (!result) return 'snapback';

        const expected = this.solutionSequence[this.currentMove];
        //only squares are compared (promotion is always a queen here)
        if (expected && fromSquare + targetSquare === expected.slice(0, 4)) {
            this.currentMove += 1;
            if (this.currentMove >= this.solutionSequence.length) {
                this.solved = true; //whole solution was played
                return 'snapback'; //end of the puzzle
            }
            let move = this.moveStringToSequence(this.solutionSequence[this.currentMove]);
            this.tryMakeMove(move[0], move[1], move[2]);
            this.currentMove += 1;
        } else {
            this.game.load(this.startPosition);
            this.board.position(this.startPosition);
            this.currentMove = 0;
            this.changeGameStatus();
            return 'snapback';
        }

        return true;
    }

    changeGameStatus() {
        if (this.completed) return;
        if (this.game.isGameOver() || this.solved) {
            this.completed = true;
            document.getElementById('board').style.pointerEvents = 'none'; //no moves after the puzzle is solved
            this.createColumnOverlay("#49d160f0", "white", "Puzzle Completed");
            this.puzzleCompletedToDB();
        }
    }

    async puzzleCompletedToDB() {
        if (!DJANGO_INFO.isAuthenticated) return false;

        let response;

        response = await fetch('/api/puzzles/add/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify({
                puzzle_number: this.puzzleNumber
            })
        });


        const data = await response.json();
        if (data.success) {
            return data;
        } else {
            console.error('Failed', data.error || data.message);
            return null;
        }
    }
}