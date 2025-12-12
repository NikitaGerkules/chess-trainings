class PuzzleGame extends ChessGame{
    constructor(startPos){
        let playerColor = startPos.split(' ')[1];
        console.log(playerColor);
        super(true, playerColor, 2, startPos);
        this.makeBotMove(startPos);
    }

    //no need in saving
    async gameStartedToDB() {}
    async saveMoveToDB(move) {}
    async gameEndedToDB(result) {}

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

        console.log(this.bestMove.slice(0, -1));
        if(fromSquare+targetSquare !== this.bestMove.slice(0, -1)){
            this.game.load(this.startPosition);
            this.board.position(this.game.fen());
            this.changeGameStatus();
        }

        return true;
    }
}