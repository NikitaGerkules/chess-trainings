class HistoryGame extends ChessGame {
    constructor(moves, gameType, playerColor, botLevel = null) {
        super(playerColor);

        if (gameType !== 'local') { // bot game: only show names, no engine needed
            const whiteName = document.getElementById('white_player_name');
            const blackName = document.getElementById('black_player_name');
            if (playerColol === 'w') {
                whiteName.innerText = DJANGO_INFO.username;
                blackName.innerText = 'Chess Bot';
                document.getElementById('black_player_rating').innerText = `lvl. ${botLevel}`;
            }
            else {
                blackName.innerText = DJANGO_INFO.username;
                whiteName.innerText = 'Chess Bot';
                document.getElementById('white_player_rating').innerText = `lvl. ${botLevel}`;
            }
        }

        this.currentMove = 0;
        this.moves = moves;
        document.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowRight') {
                console.log('Right arrow pressed');
                this.nextMove();
            }

            if (event.key === 'ArrowLeft') {
                console.log('Left arrow pressed');
                this.previousMove();
            }
        });

        this.touchStartX = 0;
        this.touchEndX = 0;

        const element = document.getElementById('swipe-area');

        document.addEventListener('touchstart', this.handleTouchStart.bind(this));

        document.addEventListener('touchend', this.handleTouchEnd.bind(this));
    }

    handleTouchStart(event) {
        this.touchStartX = event.changedTouches[0].screenX;
    }

    handleTouchEnd(event) {
        this.touchEndX = event.changedTouches[0].screenX;
        this.handleSwipe();
    }

    handleSwipe() {
        const swipeThreshold = 50;

        if (this.touchEndX < this.touchStartX - swipeThreshold) {
            console.log('left swipe');
            this.previousMove();
        }

        if (this.touchEndX > this.touchStartX + swipeThreshold) {
            console.log('right swipe');
            this.nextMove();
        }
    }

    nextMove() {
        if (this.currentMove < this.moves.length) {
            this.lastMove = null;
            this.board.clearCircles();
            let move = this.moveStringToSequence(this.moves[this.currentMove]);
            console.log(move);
            let result = this.tryMakeMove(move[0], move[1], move[2]);
            console.log(result);
            this.currentMove += 1;

        }
        this.changeGameStatus();
    }

    previousMove() {
        if (this.currentMove === 1) {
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
            this.currentMove += 1;

        }
        this.changeGameStatus();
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

    changeGameStatus() {
        const statusElem = document.getElementById("game-status");
        console.log(this.game.isGameOver());
        if (this.game.isGameOver()) {
            statusElem.style.display = "block";
            return true;
        }
        else {
            statusElem.style.display = "none";
        }
        //if game is going
        if (this.game.turn() === "w") {
            document.getElementById("white-card").style.outline = "rgba(15, 231, 80, 1) solid 4px";
            document.getElementById("black-card").style.outline = "";
        }
        else {
            document.getElementById("black-card").style.outline = "rgba(15, 231, 80, 1) solid 4px";
            document.getElementById("white-card").style.outline = "";
        }
    }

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