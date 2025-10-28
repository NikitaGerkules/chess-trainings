import { Chess } from 'https://unpkg.com/chess.js@1.4.0/dist/esm/chess.js';

const game = new Chess();
let board = Chessboard2('board', {
    position: 'start',
    draggable: true,
    onDragStart: onDragStart,
    onDrop: onDrop
});

function onDragStart(src) {

    if (game.isGameOver()) return false; //no dragging after game ends

    //console.log('onDragStart - src:', src); 

    const pieceColor = src.piece[0]; // 'w' or 'b'   
    if ((game.turn() === 'w' && pieceColor === 'b') || (game.turn() === 'b' && pieceColor === 'w')) { //doesn't allow wrong player to move
        return false;
    }

    drawPossibleMoves(src.square);

    return true;
}

function onDrop(src, afterDialogPiece) {
    // console.log('onDrop - src:', src);
    board.clearCircles();
   
    let move;
    if (afterDialogPiece != undefined) { //костыль вызывается из promotionDialog чтобы сделать наконец-то ход
        try {
            move = game.move({
                from: src.source,
                to: src.target,
                promotion: afterDialogPiece
            })
        }
        catch (error) {
            drawChecks(); //draws already existing
            return 'snapback';
        }
        board.position(game.fen());

        drawChecks(); //draws appeared after this move
        changeGameStatus(src.piece[0]);
        return true;
    }


    let promotionPiece = 'q'; //if pone promotes user needs to pick a piecie
    if (isPromotion(src.piece, src.target[1], src.source[1])) {
        promotionPiece = promotionDialog(src);
        return 'snapback'; //this func will be called one more time from promotion Dialog
    }

    try {
        move = game.move({
            from: src.source,
            to: src.target,
            promotion: promotionPiece
        })
    }
    catch (error) {
        drawChecks(); //draws already existing
        return 'snapback';
    }

    board.position(game.fen());

    drawChecks(); //draws appeared after this move
    changeGameStatus(src.piece[0]);
}

function drawPossibleMoves(fromSquare) {
    const legalMoves = game.moves({ square: fromSquare, verbose: true });

    if (legalMoves.length === 0) {
        board.addCircle({
            color: 'red',
            square: fromSquare,
            opacity: 0.2,
            size: 'large'
        });
        return false;
    };

    legalMoves.forEach(move => {
        if (move.captured) {
            board.addCircle(move.to, '#c24c4c')
        }
        else board.addCircle({ square: move.to, opacity: 0.6 });
    });
}

function drawChecks() {
    if (game.isCheck()) {
        if (game.turn() === "w") {
            const position = game.findPiece({ type: "k", color: 'w' });
            board.addCircle({
                color: 'red',
                square: position[0],
                opacity: 0.2,
                size: 'large'
            });
        }
        else {
            const position = game.findPiece({ type: 'k', color: 'b' });
            board.addCircle({
                color: 'red',
                square: position[0],
                opacity: 0.2,
                size: 'large'
            })
        }
    }
}

function changeGameStatus(lastTurn) {
    const statusElem = document.getElementById("game-status");
    if (game.isGameOver()) { //if game ended
        statusElem.textContent = "Game Over";
        statusElem.style.background = "#ff404058";
        if (game.isCheckmate()) {
            if (lastTurn === 'w') createColumnOverlay("#fffffff0", "black", "White won!");
            else createColumnOverlay("#000000f0", "white", "Black won!")
        }
        else createColumnOverlay("#ddddddf0", "black", "Draw.");
    }
    //if game is going
    else if (game.turn() === "w") statusElem.innerHTML = "Game in progress<br>White to move";

    else statusElem.innerHTML = "Game in progress<br>Black to move";

}

function createColumnOverlay(backgroundColor, textColor, text) {  //overlay over the board
    const mainWrapper = document.querySelector('.main-wrapper');
    const secondColumn = mainWrapper.children[1]; // 2nd grid column

    let overlay = document.createElement('div');
    overlay.className = "board-overlay";
    overlay.style.color = textColor;
    overlay.innerHTML = text;
    overlay.style.backgroundColor = backgroundColor;
    secondColumn.appendChild(overlay);

    return overlay;
}

function isPromotion(piece, targetRank, sourceRank) {
    if ((piece === "wP" && targetRank === '8' && sourceRank === "7") || (piece === "bP" && targetRank === "1" && sourceRank === '2')) return true;
    else return false;
}

async function promotionDialog(src) {
    let overlay;
    const pieceColor = src.piece[0];
    if (pieceColor === 'w') {
        overlay = createColumnOverlay("black", "white", '<span class="piece-symbol" data-value="q">♛</span> <span class="piece-symbol" data-value="r">♜</span> <span class="piece-symbol" data-value="b">♝</span> <span class="piece-symbol" data-value="n">♞</span>');
    } else {
        overlay = createColumnOverlay("white", "black", '<span class="piece-symbol" data-value="q">♛</span> <span class="piece-symbol" data-value="r">♜</span> <span class="piece-symbol" data-value="b">♝</span> <span class="piece-symbol" data-value="n">♞</span>');
    }

    document.getElementById("board").style.pointerEvents = "none"; //doesn't allow user to make moves while promotion choice
    overlay.style.fontSize = "5em";

    const pieces = document.querySelectorAll('.piece-symbol');
    pieces.forEach(piece => {
        piece.addEventListener('click', function () {
            const result = this.getAttribute('data-value');
            //everything back
            document.getElementById("board").style.pointerEvents = "auto";
            overlay.parentNode.removeChild(overlay);

            onDrop(src, result);//calls onDrop with known promotion piece
        });
    });

}