class ChessGame {

    constructor(botGame = false, playerColor = "w", botLevel = 6, startPostion = 'start') {

        this.playerColor = playerColor;
        this.botGame = botGame;
        this.botLevel = botLevel;
        this.botElo = BOT_ELO_FOR_LVL[botLevel - 1];
        this.botDepth = BOT_DEPTHS_FOR_LVL[botLevel - 1];
        this.draggingNow = false;
        this.squareSelected = false;

        this.game = new Chess();
        this.board = Chessboard2('board', {
            position: startPostion,
            draggable: true,
            onDragStart: (src) => this.onDragStart(src),
            onDrop: (src) => this.onDrop(src),
            onMouseenterSquare: (src) => this.onMouseenterSquare(src),
            onMouseleaveSquare: (src) => this.onMouseleaveSquare(src),
            onMouseupSquare: (src) => this.onMouseupSquare(src)
        });

        if (botGame) {
            this.stockfish = new Worker('/static/js/stockfish-17.1-asm-341ff22.js');

            this.stockfish.onmessage = (event) => {
                const message = event.data.split(' ');
                // console.log(message);

                if (message[0] === "uciok") {
                    this.stockfish.postMessage("setoption name UCI_LimitStrength value true");
                    this.stockfish.postMessage(`setoption name UCI_Elo value ${this.botElo}`);
                    this.stockfish.postMessage("isready");
                }

                if (message[0] === "readyok") { //just to ensure stokifsh was loaded properly
                    console.log(message[0]);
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

            this.stockfish.postMessage("uci");//to check finally

            document.getElementById('game-status').style.display = 'none';
            const whiteName = document.getElementById('white_player_name');
            const blackName = document.getElementById('black_player_name');
            if (playerColor === 'w') {
                whiteName.innerText = DJANGO_INFO.username;
                blackName.innerText = 'Chess Bot';
                document.getElementById('black_player_rating').innerText = `lvl. ${this.botLevel}`;
            }
            else {
                blackName.innerText = DJANGO_INFO.username;
                whiteName.innerText = 'Chess Bot';
                document.getElementById('white_player_rating').innerText = `lvl. ${this.botLevel}`;
            }

            if (playerColor === 'b') {
                this.makeBotMove(this.game.fen());
            }
        }

        if (this.playerColor === 'b') {
            this.flipOrientation();
            this.changeGameStatus();
        }
        else this.changeGameStatus();


        document.getElementById('board').addEventListener('touchend', (e) => { //for mouseup to work on mobile, chessboard library problem
            console.log('ended');
            e.preventDefault();
            const touch = e.changedTouches[0];

            const pointerUpEvent = new PointerEvent('pointerup', {
                bubbles: true,
                cancelable: false,
                view: window,
                clientX: touch.clientX,
                clientY: touch.clientY,
                screenX: touch.screenX,
                screenY: touch.screenY
            });

            document.dispatchEvent(pointerUpEvent);
            // console.log('event fired');
        }, { passive: false, capture: true });
        document.getElementById('board').addEventListener('touchstart', (e) => { //for mouseup to work on mobile, chessboard library problem
            console.log('started');
            e.preventDefault();
            const touch = e.changedTouches[0];

            const pointerDownEvent = new PointerEvent('pointerdown', {
                bubbles: true,
                cancelable: false,
                view: window,
                clientX: touch.clientX,
                clientY: touch.clientY,
                screenX: touch.screenX,
                screenY: touch.screenY
            });

            document.dispatchEvent(pointerDownEvent);
            // console.log('event fired');
        }, { passive: false, capture: true });
        document.getElementById('board').addEventListener('touchmove', (e) => { //for mouseup to work on mobile, chessboard library problem
            console.log('move');
            e.preventDefault();
            const touch = e.changedTouches[0];

            const pointerMoveEvent = new PointerEvent('pointermove', {
                bubbles: true,
                cancelable: false,
                view: window,
                clientX: touch.clientX,
                clientY: touch.clientY,
                screenX: touch.screenX,
                screenY: touch.screenY
            });

            document.dispatchEvent(pointerMoveEvent);
            // console.log('event fired');
        }, { passive: false });
    }

    onDragStart(src) {
        console.log('onDragStart - src:', src);

        this.board.clearCircles();

        if (src.square === this.squareSelected) { //chessbord library problem, just need this to work on mobile
            this.squareSelected = false;
            this.onDrop({ target: null, source: src.square, piece: src.piece });
            console.log(1);
            return false;
        }

        if (this.squareSelected) { //another chessboard library problem, manual fix
            console.log(2);
            const legalMoves = this.game.moves({ square: this.squareSelected, verbose: true });
            for (const move of legalMoves) {
                if (move.to === src.square) {
                    this.board.clearCircles();
                    this.onMouseupSquare({ square: src.square });
                    return false;
                }
            }
        }

        // if (this.game.inCheck() && src.piece[1] === 'K') {
        //     this.board.clearCircles();
        //     const event = new PointerEvent('pointerdown');
        //     console.log(event);
        //     document.dispatchEvent(event);
        //     return false;
        // }

        if (this.game.isGameOver()) return false; //no dragging after game ends

        if (this.botGame && this.game.turn() != this.playerColor) { //doesn't allow player to drag piecies while bot is thinking
            return false;
        }

        if (this.game.turn() != src.piece[0]) return false; //doesn't allow wrong player to move;

        this.draggingNow = true;
        console.log(3);
        this.drawPossibleMoves(src.square);

        //return true;
    }

    onDrop(src) {
        console.log('onDrop - src:', src);

        this.draggingNow = false;

        let result = this.makeUserMove(src.source, src.target, src.piece); //'snapback' or true

        this.board.clearCircles();
        this.changeGameStatus(src.piece[0]);

        if (src.source === src.target) {
            this.squareSelected = src.source;
        }

        if (result != 'snapback' && this.botGame && !(this.game.isCheckmate())) this.makeBotMove(this.game.fen());

        this.drawRequiredMoves();

        return result;
    }

    changeGameStatus() {
        const statusElem = document.getElementById("game-status");

        if (this.game.isGameOver()) {
            statusElem.textContent = "Game Over";
            statusElem.style.background = "#ff404058";
            if (this.game.isCheckmate()) {
                if (this.game.turn() === 'b') this.createColumnOverlay("#fffffff0", "black", "White won!");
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

    drawRequiredMoves() {
        if (this.game.isCheck()) { //draws checks
            let circle;
            if (this.game.turn() === "w") {
                const position = this.game.findPiece({ type: "k", color: 'w' });
                circle = this.board.addCircle({
                    color: 'red',
                    square: position[0],
                    opacity: 0.2,
                    size: 'large'
                });
            }
            else {
                const position = this.game.findPiece({ type: 'k', color: 'b' });
                circle = this.board.addCircle({
                    color: 'red',
                    square: position[0],
                    opacity: 0.2,
                    size: 'large'
                });
            }
            document.getElementById(`${circle}`).style.pointerEvents = 'none';
        }

        if (this.squareSelected) { //false or selected square
            this.board.addCircle({
                color: 'green',
                square: this.squareSelected,
                opacity: 0.2,
                size: 'large'
            });
            this.drawPossibleMoves(this.squareSelected);
        }
    }

    createColumnOverlay(backgroundColor, textColor, text) {  //overlay over the board
        const mainWrapper = document.querySelector('.main-wrapper');
        const secondColumn = mainWrapper.children[1]; // 2nd grid column (the one with chessboard)

        let overlay = document.createElement('div');
        overlay.className = "board-overlay";
        overlay.style.color = textColor;
        overlay.innerHTML = text;
        overlay.style.backgroundColor = backgroundColor;
        secondColumn.appendChild(overlay);

        return overlay;
    }

    isPromotion(piece, targetRank, sourceRank) {
        if ((piece.toLowerCase() === "wp" && targetRank === '8' && sourceRank === "7") || (piece.toLowerCase === "bp" && targetRank === "1" && sourceRank === '2')) return true;
        else return false;
    }

    async promotionDialog(fromSquare, targetSquare, piece) {
        this.board.clearCircles();
        let overlay;
        const pieceColor = piece[0];
        if (pieceColor === 'w') {
            overlay = this.createColumnOverlay("black", "white", '<span class="piece-symbol" data-value="q">♛</span> <span class="piece-symbol" data-value="r">♜</span> <span class="piece-symbol" data-value="b">♝</span> <span class="piece-symbol" data-value="n">♞</span>');
        } else {
            overlay = this.createColumnOverlay("white", "black", '<span class="piece-symbol" data-value="q">♛</span> <span class="piece-symbol" data-value="r">♜</span> <span class="piece-symbol" data-value="b">♝</span> <span class="piece-symbol" data-value="n">♞</span>');
        }

        document.getElementById("board").style.pointerEvents = "none"; //doesn't allow user to make moves while promotion choice
        overlay.style.fontSize = "5em";

        const pieces = document.querySelectorAll('.piece-symbol');

        pieces.forEach(_piece => {
            _piece.addEventListener('click', () => {
                let result = _piece.getAttribute('data-value');
                //everything back
                document.getElementById("board").style.pointerEvents = "auto";
                overlay.parentNode.removeChild(overlay);

                this.tryMakeMove(fromSquare, targetSquare, result);
                this.changeGameStatus(piece[0]);

                if (this.botGame) this.makeBotMove(this.game.fen());
            });
        });
    }

    makeUserMove(fromSquare, targetSquare, piece) {
        const result = this.tryMakeMove(fromSquare, targetSquare);
        if (!result) return 'snapback';
        if (result && this.isPromotion(piece, targetSquare[1], fromSquare[1])) {
            this.game.undo();
            this.board.position(this.game.fen());
            // console.log(game.fen());
            this.promotionDialog(fromSquare, targetSquare, piece);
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
            this.drawRequiredMoves(); //draws already existing
            return false;
        }
        this.board.position(this.game.fen());
        this.pieceSelected = false; //stop selected if move made
        this.drawRequiredMoves(); //draws appeared after this move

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
        if (this.squareSelected) return false;

        if ((this.playerColor != this.game.turn()) && this.botGame) return false;

        if (this.game.moves({ square: src.square, verbose: true }).length != 0) {
            this.drawPossibleMoves(src.square);
            if (src.piece != null) {
                document.getElementById('board').style.cursor = 'pointer';
            }
        }
        this.drawRequiredMoves();
    }

    onMouseleaveSquare() {
        if (this.draggingNow) return false;
        if (this.squareSelected) return false;

        this.board.clearCircles();
        document.getElementById('board').style.cursor = 'default';
        this.drawRequiredMoves();
    }

    onMouseupSquare(src) {
        //console.log('triggered');
        if (this.squareSelected) {

            const legalMoves = this.game.moves({ square: this.squareSelected, verbose: true });

            let piece = this.game.get(this.squareSelected).type + this.game.get(this.squareSelected).color;

            legalMoves.forEach(move => {
                if (move.to === src.square) {
                    console.log(this.squareSelected, src.square, piece);
                    this.makeUserMove(this.squareSelected, src.square, piece);
                }
            });

            this.squareSelected = false; //if clicked reset anyway
            this.board.clearCircles();
            this.changeGameStatus();
        }
        this.drawRequiredMoves();
    }
}

// document.addEventListener('pointerup', (e) => { console.log('POINTERUP'); e.preventDefault(); }, { passive: false });
// document.addEventListener('pointerdown', (e) => { console.log("POINTERDOWN"); e.preventDefault(); }, { passive: false });

const BOT_DEPTHS_FOR_LVL = [1, 3, 7, 9, 12, 17]

const BOT_ELO_FOR_LVL = [1320, 1450, 1600, 1900, 2500, 2700]
