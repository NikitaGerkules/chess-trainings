class HistoryGame extends ChessGame {
    constructor(moves, gameType, playercolor, botLevel = null) {
        let botGame;
        if (gameType == 'local') botGame = false
        else botGame = true;
        super(botGame, playerColol, botLevel);
        this.currentMove = 0;
        this.moves = moves;
        document.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowRight') {
                console.log('Right arrow pressed');
                if (this.currentMove < moves.length) {
                    this.lastMove = null;
                    this.board.clearCircles();
                    let move = this.moveStringToSequence(this.moves[this.currentMove]);
                    console.log(move);
                    let result = this.tryMakeMove(move[0], move[1], move[2]);
                    console.log(result);
                    this.currentMove += 1;
                }
            }

            if (event.key === 'ArrowLeft') {
                console.log('Left arrow pressed');
                if(this.currentMove === 1){
                    this.currentMove = 0;
                    this.game.undo();
                    this.board.position('start');
                    this.lastMove = null;
                    this.board.clearCircles();
                    this.drawRequiredMoves();         
                }
                if (this.currentMove > 1) {
                    this.lastMove = null;
                    this.board.clearCircles();
                    this.currentMove -= 2;
                    this.game.undo();
                    this.game.undo();
                    let move = this.moveStringToSequence(this.moves[this.currentMove]);
                    let result = this.tryMakeMove(move[0], move[1], move[2]);
                    this.currentMove+=1;
                }


            }
        });
    }

    //no need in saving these
    async gameStartedToDB() { }
    async saveMoveToDB(move) { }
    async gameEndedToDB(result) { }
    onDragStart(src) { return false }
    onDrop(src) { }
    onMouseleaveSquare() { }
    onMouseenterSquare(src) { }
    onMouseupSquare(src) { }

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