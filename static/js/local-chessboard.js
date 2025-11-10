let game = new Chess();
let draggingNow = false;
let board = Chessboard2('board', {
    position: 'start',
    draggable: true,
    onDragStart: onDragStart,
    onDrop: onDrop,
    onMouseenterSquare: onMouseenterSquare,
    onMouseleaveSquare: onMouseleaveSquare
});
changeGameStatus();

function onDragStart(src) {
    //console.log('onDragStart - src:', src);

    draggingNow = true;

    if (game.isGameOver()) return false; //no dragging after game ends

    const pieceColor = src.piece[0]; // 'w' or 'b'   
    if ((game.turn() === 'w' && pieceColor === 'b') || (game.turn() === 'b' && pieceColor === 'w')) { //doesn't allow wrong player to move
        return false;
    }

    drawPossibleMoves(src.square);

    return true;
}

function onDrop(src) {
    // console.log('onDrop - src:', src);
    board.clearCircles();

    draggingNow = false;

    let result = makeUserMove(src); //'snapback' or true

    changeGameStatus(src.piece[0]);

    if (src.source === src.target && getLegalMoves(src.target)!=0) {
        drawPossibleMoves(src.source);
    }
    
    return result;
}

function changeGameStatus(lastTurnColor = 'b') {
    const statusElem = document.getElementById("game-status");

    if (game.isGameOver()) {
        statusElem.textContent = "Game Over";
        statusElem.style.background = "#ff404058";
        if (game.isCheckmate()) {
            if (lastTurnColor === 'w') createColumnOverlay("#fffffff0", "black", "White won!");
            else createColumnOverlay("#000000f0", "white", "Black won!")
        }
        else createColumnOverlay("#ddddddf0", "black", "Draw.");
    }

    //if game is going
    else if (game.turn() === "w") {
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