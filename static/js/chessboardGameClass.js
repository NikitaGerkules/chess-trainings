class ChessGame {

    constructor(botGame = false, playerColor = "w", botLevel = null, startPosition = 'start', gameId = null) {

        this.startPosition = startPosition;
        this.playerColor = playerColor;
        this.botGame = botGame;
        this.botLevel = botLevel;
        this.botElo = BOT_ELO_FOR_LVL[botLevel - 1];
        this.botDepth = BOT_DEPTHS_FOR_LVL[botLevel - 1];
        this.draggingNow = false;
        this.squareSelected = false;
        this.lastMove = null;
        this.gameId = gameId;

        this.game = new Chess();

        this.board = Chessboard2('board', {
            position: startPosition,
            draggable: true,
            onDragStart: (src) => this.onDragStart(src),
            onDrop: (src) => this.onDrop(src),
            onMouseenterSquare: (src) => this.onMouseenterSquare(src),
            onMouseleaveSquare: (src) => this.onMouseleaveSquare(src),
            onMouseupSquare: (src) => this.onMouseupSquare(src)
        });

        if (this.playerColor === 'b') {
            this.flipOrientation();
            this.changeGameStatus();
        }
        else this.changeGameStatus();

        if (startPosition !== 'start') this.game.load(startPosition)
        else if (gameId === null) this.gameStartedToDB(); //save new game info to database

        if (botGame) this.setupBot();

        document.getElementById('board').addEventListener('touchend', (e) => { //for onMouseupEvent to work on mobile
            // console.log('ended');
            e.preventDefault();
            const touch = e.changedTouches[0];

            const mouseUpEvent = new MouseEvent('mouseup', {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: touch.clientX,
                clientY: touch.clientY,
                screenX: touch.screenX,
                screenY: touch.screenY
            });

            touch.target.dispatchEvent(mouseUpEvent);
        }, { passive: false, capture: true });
    }

    setupBot() {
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
                //console.log("result:", fromSquare, targetSquare, promotionPiece);
                this.tryMakeMove(fromSquare, targetSquare, promotionPiece) //makes best move(always valid)
                this.saveMoveToDB(fromSquare + targetSquare + promotionPiece);
                this.board.clearCircles();
                this.drawRequiredMoves();
                this.changeGameStatus();
            }
        };

        this.stockfish.postMessage("uci");//to check finally

        document.getElementById('game-status').style.display = 'none';
        const whiteName = document.getElementById('white_player_name');
        const blackName = document.getElementById('black_player_name');
        if (this.playerColor === 'w') {
            whiteName.innerText = DJANGO_INFO.username;
            blackName.innerText = 'Chess Bot';
            document.getElementById('black_player_rating').innerText = `lvl. ${this.botLevel}`;
        }
        else {
            blackName.innerText = DJANGO_INFO.username;
            whiteName.innerText = 'Chess Bot';
            document.getElementById('white_player_rating').innerText = `lvl. ${this.botLevel}`;
        }

        if (this.playerColor === 'b' && this.game.turn() != this.playerColor) {
            this.makeBotMove(this.game.fen());
        }
    }

    onDragStart(src) {
    this.board.clearCircles();

    // click-to-capture: a piece is selected and the clicked square is a legal target
    if (this.squareSelected) {
        const legalMoves = this.game.moves({ square: this.squareSelected, verbose: true });
        for (const move of legalMoves) {
            if (move.to === src.square) {
                this.draggingNow = false; // make sure onMouseupSquare isn't blocked
                this.onMouseupSquare({ square: src.square });
                return false;
            }
        }
    }

    if (
        this.game.isGameOver() ||
        (this.botGame && this.game.turn() != this.playerColor) ||
        this.game.turn() != src.piece[0]
    ) {
        this.draggingNow = false;
        this.drawRequiredMoves();
        return false;
    }

    // drag really starts
    this.draggingNow = true;
    this.drawRequiredMoves();
    this.drawPossibleMoves(src.square);

    return true;
    }

    onDrop(src) {
        // console.log('onDrop - src:', src);

        this.draggingNow = false;

        let result = this.makeUserMove(src.source, src.target, src.piece); //'snapback' or true

        this.board.clearCircles();
        this.changeGameStatus(src.piece[0]);

        if (src.source === this.squareSelected) { //reset selected if clicked on it second time
            this.squareSelected = false;
        }
        else if (src.source === src.target) {
            this.squareSelected = src.source;
        }
        else if (src.source != this.squareSelected) {
            this.squareSelected = false;
        }

        this.drawRequiredMoves();

        return result;
    }

    makeUserMove(fromSquare, targetSquare, piece) {
        const result = this.tryMakeMove(fromSquare, targetSquare);
        if (!result) return 'snapback';
        if (result && this.isPromotion(piece, targetSquare[1], fromSquare[1])) {
            this.game.undo();
            this.board.position(this.game.fen());
            // console.log(game.fen());
            this.promotionDialog(fromSquare, targetSquare, piece);
            console.log("promotion dialog triggered");
            return 'snapback';
        }
        if (this.botGame && !(this.game.isCheckmate())) this.makeBotMove(this.game.fen())

        this.saveMoveToDB(fromSquare + targetSquare + 'q'); //save if everything ok and move was made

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
            this.drawRequiredMoves(); //draws already existing moves
            return false;
        }
        this.board.position(this.game.fen());
        this.pieceSelected = false; //stop selected if move made
        this.lastMove = [source, target];
        this.drawRequiredMoves(); //draws appeared after this move

        return true;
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

            if (this.game.isDraw()) this.gameEndedToDB('draw');
            else if (this.game.turn() === this.playerColor) this.gameEndedToDB('loss');
            else this.gameEndedToDB('win');
        }
        //if game is going
        if (this.botGame && this.botLevel < 3) return true; //bot moves too fast to change colors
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

        let circleID; 

        if (legalMoves.length === 0) {
            circleID = this.board.addCircle({
                color: 'red',
                square: fromSquare,
                opacity: 0.2,
                size: 'large'
            });
            document.getElementById(circleID).style.pointerEvents = 'none';
            return false;
        };
        
        legalMoves.forEach(move => {
            if (move.captured) {
                circleID = this.board.addCircle(move.to, '#c24c4c');
                document.getElementById(circleID).style.pointerEvents = 'none';
            }
            else {
                circleID = this.board.addCircle({ square: move.to, opacity: 0.6 });
                document.getElementById(circleID).style.pointerEvents = 'none';
            }
        });
    }

    drawRequiredMoves() {
        let circleID;
        if (this.game.isCheck()) { //draws checks
            if (this.game.turn() === "w") {
                const position = this.game.findPiece({ type: "k", color: 'w' });
                circleID = this.board.addCircle({
                    color: 'red',
                    square: position[0],
                    opacity: 0.2,
                    size: 'large'
                });
            }
            else {
                const position = this.game.findPiece({ type: 'k', color: 'b' });
                circleID = this.board.addCircle({
                    color: 'red',
                    square: position[0],
                    opacity: 0.2,
                    size: 'large'
                });
            }
            document.getElementById(circleID).style.pointerEvents = 'none';
        }

        if(this.lastMove){
            circleID = this.board.addCircle({
                color: '#d4a052',
                square: this.lastMove[0],
                opacity: 0.2,
                size: 'large'
            });
            document.getElementById(circleID).style.pointerEvents = 'none';
            circleID = this.board.addCircle({
                color: '#d4a052',
                square: this.lastMove[1],
                opacity: 0.2,
                size: 'large'
            });
            document.getElementById(circleID).style.pointerEvents = 'none';
        }

        if (this.squareSelected && !this.draggingNow) { //false or selected square
            circleID = this.board.addCircle({
                color: 'green',
                square: this.squareSelected,
                opacity: 0.2,
                size: 'large'
            });
            document.getElementById(circleID).style.pointerEvents = 'none';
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
        if ((piece.toLowerCase() === "wp" && targetRank === '8' && sourceRank === "7") || (piece.toLowerCase() === "bp" && targetRank === '1' && sourceRank === '2')) return true;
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
        overlay.style.fontSize = "4em";

        const pieces = document.querySelectorAll('.piece-symbol');

        pieces.forEach(_piece => {
            _piece.addEventListener('click', () => {
                let result = _piece.getAttribute('data-value');
                //everything back
                document.getElementById("board").style.pointerEvents = "auto";
                overlay.parentNode.removeChild(overlay);

                this.tryMakeMove(fromSquare, targetSquare, result); //always valid
                this.saveMoveToDB(fromSquare + targetSquare + result);

                this.changeGameStatus(piece[0]);

                if (this.botGame && !this.game.isCheckmate()) this.makeBotMove(this.game.fen());
            });
        });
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
        console.log(this.squareSelected, this.draggingNow);
        if (this.squareSelected && !this.draggingNow) {
            const legalMoves = this.game.moves({ square: this.squareSelected, verbose: true });

            let piece = this.game.get(this.squareSelected).color + this.game.get(this.squareSelected).type;

            for (const move of legalMoves) {
                if (move.to === src.square) {
                    let result = this.makeUserMove(this.squareSelected, src.square, piece);
                    break; // Stops after first match(all promotions are 4 different moves)
                }
            }

            this.squareSelected = false; //if clicked reset anyway
            this.board.clearCircles();
            this.changeGameStatus();
        }
        this.drawRequiredMoves();
    }

    async gameStartedToDB() {
        if (!DJANGO_INFO.isAuthenticated) return false;

        let response;
        if (this.botGame) {
            response = await fetch('/api/create-game/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken()
                },
                body: JSON.stringify({
                    game_type: 'bot',
                    bot_level: this.botLevel,
                    user_color: this.playerColor
                })
            });
        }
        else {
            response = await fetch('/api/create-game/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken()
                },
                body: JSON.stringify({
                    game_type: 'local'
                })
            });
        }

        const data = await response.json();
        if (data.success) {
            console.log('Game created with ID:', data.game_id);
            this.gameId = data.game_id;
            let newUrl = window.location.origin + window.location.pathname
            if(this.botGame) newUrl += `?color=${this.playerColor}&botLvl=${this.botLevel}&id=${this.gameId}`
            else newUrl += `?id=${this.gameId}`;
            window.history.replaceState({}, '', newUrl);
            return data.game_id;
        } else {
            console.error('Failed to create game:', data.error);
            return null;
        }
    }

    async saveMoveToDB(move) {
        if (!DJANGO_INFO.isAuthenticated) return false;
        let moveNumber = this.game.moveNumber() * 2;
        if (this.game.turn() === 'w') moveNumber -= 1;
        console.log(this.game.moveNumber());
        const response = await fetch('/api/save-move/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify({
                game_id: this.gameId,
                move_number: moveNumber,
                game_position: this.game.fen(),
                move_notation: move
            })
        });

        const data = await response.json();
        if (data.success) {
            console.log('Move saved:', move);
        } else {
            console.error('Failed to save move:', data.error);
        }
    }

    async gameEndedToDB(result) {
        if (!DJANGO_INFO.isAuthenticated) return false;

        const response = await fetch('/api/end-game/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify({
                game_id: this.gameId,
                game_status: result  // 'win', 'loss', or 'draw'
            })
        });

        const data = await response.json();
        if (data.success) {
            console.log('Game ended with result:', result);
        } else {
            console.error('Failed to end game:', data.error);
        }
    }
}

const BOT_DEPTHS_FOR_LVL = [1, 3, 7, 9, 12, 17]

const BOT_ELO_FOR_LVL = [1320, 1450, 1600, 1900, 2500, 2700]
