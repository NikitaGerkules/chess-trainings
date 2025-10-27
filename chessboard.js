const game = new Chess();
let board = Chessboard2('board', {
    position: 'start',
    draggable: true,
    onDragStart: onDragStart,
    onDrop: onDrop
});

function onDragStart(src) {

    if (game.game_over()) return false; //no dragging after game ends

    //console.log('onDragStart - src:', src); 
 
    const pieceColor = src.piece[0]; // 'w' or 'b'   
    if ((game.turn() === 'w' && pieceColor === 'b') || (game.turn() === 'b' && pieceColor === 'w')) { //doesn't allow wrong player to move
        return false;
    }
    
    drawPossibleMoves(src.square);

    return true;
}

function onDrop(src) {
    //console.log('onDrop - src:', src);

    board.clearCircles();

    //tries move
    const move = game.move({
        from: src.source,
        to: src.target,
        promotion: 'q'
    });
    
    //doesn't allow illegal moves
    if (move === null) {
        return 'snapback';
    }
    else {
        board.position(game.fen());
    }

    changeGameStatus();
}

function drawPossibleMoves(fromSquare){
    const legalMoves = game.moves({square: fromSquare, verbose: true});
    
    if(legalMoves.length === 0){
        board.addCircle({
        color: 'red',
        square: fromSquare,
        opacity: 0.2,
        size: 'large'});
      return false;
    };

    legalMoves.forEach(move => {
        if (move.captured){
            board.addCircle(move.to, '#c24c4c')
        }
        else board.addCircle({square: move.to, opacity: 0.6 });
    });
}

function changeGameStatus(){
    const statusElem = document.getElementById("game-status");
    if (game.game_over()){
        statusElem.textContent = "Game Over";
        statusElem.style.background = "#ff404058";
    }
    else if(game.turn() === "w") statusElem.innerHTML = "Game in progress<br>White to move"
    else statusElem.innerHTML = "Game in progress<br>Black to move";
}