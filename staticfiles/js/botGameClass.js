// must be loaded AFTER chessboardGameClass.js

const BOT_DEPTHS_FOR_LVL = [1, 3, 7, 9, 12, 17]

const BOT_ELO_FOR_LVL = [1320, 1450, 1600, 1900, 2500, 2700]


class BotGame extends ChessGame {

    constructor(playerColor = "w", botLevel = null, startPosition = 'start', gameId = null) {
        super(playerColor, startPosition, gameId);

        this.botLevel = botLevel;
        this.botElo = BOT_ELO_FOR_LVL[botLevel - 1];
        this.botDepth = BOT_DEPTHS_FOR_LVL[botLevel - 1];

        // updateTurnIndicator() was skipped inside super() (botLevel didn't exist yet), so do it now
        this.updateTurnIndicator();

        this.setupBot();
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

    makeBotMove(fen) {
        this.stockfish.postMessage(`position fen ${fen}`);
        this.stockfish.postMessage(`go depth ${this.botDepth}`);
    }

    // ---------- overrides of ChessGame hooks ----------

    isBotTurn() {
        return this.game.turn() != this.playerColor;
    }

    onUserMoveMade() {
        if (!this.game.isCheckmate()) this.makeBotMove(this.game.fen());
    }

    updateTurnIndicator() {
        // bot moves too fast to change colors on low levels
        // (!(x >= 3) instead of (x < 3) so it is also skipped while botLevel is still undefined inside super())
        if (!(this.botLevel >= 3)) return true;
        super.updateTurnIndicator();
    }

    getNewGameData() {
        return {
            game_type: 'bot',
            bot_level: this.botLevel,
            user_color: this.playerColor
        };
    }

    getGameUrlQuery() {
        return `?color=${this.playerColor}&botLvl=${this.botLevel}&id=${this.gameId}`;
    }
}