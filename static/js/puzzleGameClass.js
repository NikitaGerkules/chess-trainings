class PuzzleGame extends ChessGame {
    constructor(startPos, solutionSequence, puzzleNumber) {
        let playerColor = startPos.split(' ')[1];
        super(false, playerColor, 2, startPos);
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

        if (fromSquare + targetSquare === this.solutionSequence[this.currentMove] || fromSquare + targetSquare + piece === this.solutionSequence[this.currentMove]) {
            this.currentMove += 1;
            if (this.currentMove >= this.solutionSequence.length) return 'snapback'; //end of the puzzle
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
        if (this.game.isGameOver()) {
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