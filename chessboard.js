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

function onDrop(src) {
    // console.log('onDrop - src:', src);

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

    changeGameStatus(src.piece[0]);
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

function changeGameStatus(lastTurn){
    const statusElem = document.getElementById("game-status");
    if (game.isGameOver()){ //if game ended
        statusElem.textContent = "Game Over";
        statusElem.style.background = "#ff404058";
        if(game.isCheckmate()){
            if(lastTurn === 'w')  createColumnOverlay("#ffffffe6", "black", "White won!");
            else createColumnOverlay("#000000e6", "white", "Black won!")
        }
        else createColumnOverlay("#dddddde6", "black", "Draw.");
    }
    //if game is going
    else if(game.turn() === "w") statusElem.innerHTML = "Game in progress<br>White to move"
    else statusElem.innerHTML = "Game in progress<br>Black to move";
}

function createColumnOverlay(backgroundColor, textColor, text) {
    const mainWrapper = document.querySelector('.main-wrapper');
    const secondColumn = mainWrapper.children[1]; // 2nd grid column
   
    const overlay = document.createElement('div');
    overlay.className = "board-overlay";
    overlay.style.color = textColor;
    overlay.innerHTML = text;
    overlay.style.backgroundColor = backgroundColor;

    secondColumn.appendChild(overlay);
}