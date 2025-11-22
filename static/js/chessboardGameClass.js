class ChessGame {

    constructor(playerColor = 'w', botGame = false, botSkillLevel = 1, botDepth = 1, startPostion = 'start') {

        this.playerColor = playerColor;
        this.botGame = botGame;
        this.botSkillLevel = botSkillLevel;
        this.botDepth = botDepth;
        this.draggingNow = false;

        this.game = new Chess();
        this.board = Chessboard2('board', {
            position: startPostion,
            draggable: true,
            onDragStart: (src) => this.onDragStart(src),
            onDrop: (src) => this.onDrop(src),
            onMouseenterSquare: (src) => this.onMouseenterSquare(src),
            onMouseleaveSquare: (src) => this.onMouseleaveSquare(src)
        });

        if (botGame) {
            this.stockfish = new Worker('/static/js/stockfish-17.1-asm-341ff22.js');
            this.stockfish.postMessage('uci');
            this.stockfish.postMessage('isready');
            this.stockfish.postMessage(`setoption name Skill Level value ${botSkillLevel}`);
            this.stockfish.onmessage = (event) => {

                // console.log(event.data);

                const message = event.data.split(' ');

                if (message[0] === 'uciok') { //just to ensure stokifsh was loaded properly
                    console.log(event.data);
                }

                if (message[0] === 'bestmove') { //makes best move after this call
                    // console.log("log:", event.data);
                    let fromSquare = message[1][0] + message[1][1];
                    let targetSquare = message[1][2] + message[1][3];
                    let promotionPiece = 'q';
                    if (message[1].length === 5) {
                        promotionPiece = message[1][4];
                    }
                    console.log("result:", fromSquare, targetSquare, promotionPiece);

                    this.tryMakeMove(fromSquare, targetSquare, promotionPiece); //always valid therefore always success
                    this.board.clearCircles();
                    this.drawChecks();
                    this.changeGameStatus(this.botColor);
                }
            };
        }

        if (this.playerColor === 'b') this.flipOrientation();
    }

    onDragStart(src) {
        // console.log('onDragStart - src:', src);

        if (this.game.isGameOver()) return false; //no dragging after game ends

        if (this.botGame && this.game.turn() != this.playerColor) { //doesn't allow player to drag piecies while bot is thinking
            return false;
        }

        if (this.game.turn() != src.piece[0]) return false; //doesn't allow wrong player to move;

        this.draggingNow = true;

        this.drawPossibleMoves(src.square);

        return true;
    }

    onDrop(src) {
        // console.log('onDrop - src:', src);

        this.draggingNow = false;

        this.board.clearCircles();

        let result = this.makeUserMove(src); //'snapback' or true

        this.changeGameStatus(src.piece[0]);

        if (src.source === src.target) this.drawPossibleMoves(src.source);

        if (result != 'snapback' && this.botGame && !(this.game.isCheckmate())) this.makeBotMove(this.game.fen());

        return result;
    }

    changeGameStatus(lastTurnColor = 'b') {
        const statusElem = document.getElementById("game-status");

        if (this.game.isGameOver()) {
            statusElem.textContent = "Game Over";
            statusElem.style.background = "#ff404058";
            if (this.game.isCheckmate()) {
                if (lastTurnColor === 'w') this.createColumnOverlay("#fffffff0", "black", "White won!");
                else this.createColumnOverlay("#000000f0", "white", "Black won!")
            }
            else this.createColumnOverlay("#ddddddf0", "black", "Draw.");
        }

        //if game is going
        else if (this.game.turn() === "w") {
            statusElem.innerHTML = "Game in progress<br>White to move";
            document.getElementById("white-card").style.outline = "rgba(15, 231, 80, 1) solid 4px";
            document.getElementById("black-card").style.outline = "";
        }
        else {
            statusElem.innerHTML = "Game in progress<br>Black to move";
            document.getElementById("black-card").style.outline = "rgba(15, 231, 80, 1) solid 4px";
            document.getElementById("white-card").style.outline = "";
        }
    }

    makeBotMove(fen) {
        this.stockfish.postMessage(`position fen ${fen}`);
        // stockfish.postMessage(bestmoveMesssage);
        this.stockfish.postMessage(`go depth ${this.botDepth}`);
    }

    drawPossibleMoves(fromSquare) {
        const legalMoves = this.game.moves({ square: fromSquare, verbose: true });

        if (legalMoves.length === 0) {
            this.board.addCircle({
                color: 'red',
                square: fromSquare,
                opacity: 0.2,
                size: 'large'
            });
            return false;
        };

        legalMoves.forEach(move => {
            if (move.captured) {
                this.board.addCircle(move.to, '#c24c4c')
            }
            else this.board.addCircle({ square: move.to, opacity: 0.6 });
        });
    }

    drawChecks() {
        if (this.game.isCheck()) {
            if (this.game.turn() === "w") {
                const position = this.game.findPiece({ type: "k", color: 'w' });
                this.board.addCircle({
                    color: 'red',
                    square: position[0],
                    opacity: 0.2,
                    size: 'large'
                });
            }
            else {
                const position = this.game.findPiece({ type: 'k', color: 'b' });
                this.board.addCircle({
                    color: 'red',
                    square: position[0],
                    opacity: 0.2,
                    size: 'large'
                })
            }
        }
    }

    createColumnOverlay(backgroundColor, textColor, text) {  //overlay over the board
        const mainWrapper = document.querySelector('.main-wrapper');
        const secondColumn = mainWrapper.children[1]; // 2nd grid column (one with chessboard)

        let overlay = document.createElement('div');
        overlay.className = "board-overlay";
        overlay.style.color = textColor;
        overlay.innerHTML = text;
        overlay.style.backgroundColor = backgroundColor;
        secondColumn.appendChild(overlay);

        return overlay;
    }

    isPromotion(piece, targetRank, sourceRank) {
        if ((piece === "wP" && targetRank === '8' && sourceRank === "7") || (piece === "bP" && targetRank === "1" && sourceRank === '2')) return true;
        else return false;
    }

    async promotionDialog(src) {
        this.board.clearCircles();
        let overlay;
        const pieceColor = src.piece[0];
        if (pieceColor === 'w') {
            overlay = this.createColumnOverlay("black", "white", '<span class="piece-symbol" data-value="q">♛</span> <span class="piece-symbol" data-value="r">♜</span> <span class="piece-symbol" data-value="b">♝</span> <span class="piece-symbol" data-value="n">♞</span>');
        } else {
            overlay = this.createColumnOverlay("white", "black", '<span class="piece-symbol" data-value="q">♛</span> <span class="piece-symbol" data-value="r">♜</span> <span class="piece-symbol" data-value="b">♝</span> <span class="piece-symbol" data-value="n">♞</span>');
        }

        document.getElementById("board").style.pointerEvents = "none"; //doesn't allow user to make moves while promotion choice
        overlay.style.fontSize = "5em";

        const pieces = document.querySelectorAll('.piece-symbol');

        pieces.forEach(piece => {
            piece.addEventListener('click', () => {
                let result = piece.getAttribute('data-value');
                //everything back
                document.getElementById("board").style.pointerEvents = "auto";
                overlay.parentNode.removeChild(overlay);

                this.tryMakeMove(src.source, src.target, result);
                this.changeGameStatus(src.piece[0]);

                if (this.botGame) this.makeBotMove(this.game.fen());
            });
        });
    }

    makeUserMove(src) {
        const result = this.tryMakeMove(src.source, src.target);
        if (!result) return 'snapback';
        if (result && this.isPromotion(src.piece, src.target[1], src.source[1])) {
            this.game.undo();
            this.board.position(this.game.fen());
            // console.log(game.fen());
            this.promotionDialog(src);
            // console.log("promotion dialog triggered");
            return 'snapback';
        }
        return true;
    }

    tryMakeMove(source, target, promotionPiece = 'q') {
        try {
            this.game.move({
                from: source,
                to: target,
                promotion: promotionPiece
            })
        }
        catch (error) {
            // console.log("illegal:", source, target, promotionPiece);
            this.drawChecks(); //draws already existing
            return false;
        }
        this.board.position(this.game.fen());
        this.drawChecks(); //draws appeared after this move

        return true;
    }

    flipPlayerCards() {
        let blackCard = document.getElementById("black-card");
        let whiteCard = document.getElementById("white-card");

        let parent = blackCard.parentNode;
        let blackClone = blackCard.cloneNode(true);
        parent.replaceChild(whiteCard.cloneNode(true), blackCard);
        parent.replaceChild(blackClone, whiteCard);
    }

    flipOrientation() {
        if (this.board.orientation() === "black") {
            this.board.orientation('white');
        }
        else {
            this.board.orientation('black');
        }
        this.flipPlayerCards();
    }

    onMouseenterSquare(src) {
        if (this.draggingNow) return false;

        if (this.botColor === this.game.turn()) return false;

        if (this.game.moves({ square: src.square, verbose: true }).length != 0) {
            this.drawPossibleMoves(src.square);
            if (src.piece != null) {
                document.getElementById('board').style.cursor = 'pointer';
            }
        }
        this.drawChecks();
    }

    onMouseleaveSquare(src) {
        if (this.draggingNow) return false;

        this.board.clearCircles();
        document.getElementById('board').style.cursor = 'default';
        this.drawChecks();
    }

}