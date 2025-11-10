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

function getLegalMoves(fromSquare) {
    return game.moves({ square: fromSquare, verbose: true }).length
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

function createColumnOverlay(backgroundColor, textColor, text) {  //overlay over the board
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

function isPromotion(piece, targetRank, sourceRank) {
    if ((piece === "wP" && targetRank === '8' && sourceRank === "7") || (piece === "bP" && targetRank === "1" && sourceRank === '2')) return true;
    else return false;
}

async function promotionDialog(src) {
    board.clearCircles();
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
            let result = this.getAttribute('data-value');
            //everything back
            document.getElementById("board").style.pointerEvents = "auto";
            overlay.parentNode.removeChild(overlay);

            tryMakeMove(src.source, src.target, result);
            changeGameStatus(src.piece[0]);

            if (typeof botGame != 'undefined' && botGame === true) makeBotMove(game.fen());
        });
    });
}

function makeUserMove(src) {
    const result = tryMakeMove(src.source, src.target);
    if (!result) return 'snapback';
    if (result && isPromotion(src.piece, src.target[1], src.source[1])) {
        game.undo();
        board.position(game.fen());
        // console.log(game.fen());
        promotionDialog(src);
        // console.log("promotion dialog triggered");
        return 'snapback';
    }
    return true;
}

function tryMakeMove(source, target, promotionPiece = 'q') {
    try {
        game.move({
            from: source,
            to: target,
            promotion: promotionPiece
        })
    }
    catch (error) {
        // console.log("illegal:", source, target, promotionPiece);
        drawChecks(); //draws already existing
        return false;
    }
    board.position(game.fen());
    drawChecks(); //draws appeared after this move

    return true;
}

function flipPlayerCards() {
    let blackCard = document.getElementById("black-card");
    let whiteCard = document.getElementById("white-card");

    let parent = blackCard.parentNode;
    let blackClone = blackCard.cloneNode(true);
    parent.replaceChild(whiteCard.cloneNode(true), blackCard);
    parent.replaceChild(blackClone, whiteCard);
}

function flipOrientation() {
    if (board.orientation() === "black") {
        board.orientation('white');
    }
    else {
        board.orientation('black');
    }
    flipPlayerCards();
}

function onMouseenterSquare(src) {
    if(draggingNow) return false;

    if (typeof botColor != 'undefined') {
        if(botColor === game.turn()) return false;
    }
    if (getLegalMoves(src.square) != 0) {
        drawPossibleMoves(src.square);
        if (src.piece != null) {
            document.getElementById('board').style.cursor = 'pointer';
        }
    }
    drawChecks();
}

function onMouseleaveSquare() {
    if(draggingNow) return false;

    board.clearCircles();
    document.getElementById('board').style.cursor = 'default';
    drawChecks();
}