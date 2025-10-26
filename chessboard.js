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
    //doesn't allow wrong player to move
    if ((game.turn() === 'w' && pieceColor === 'b') ||
        (game.turn() === 'b' && pieceColor === 'w')) {
        return false;
    }
    

    
    return true;
}

function onDrop(src) {
    //console.log('Drop - src:', src);

    //tries move
    const move = game.move({
        from: src.source,
        to: src.target,
        promotion: 'q'
    });
    
    //doesn't allow illegal moves
    if (move === null) {
        //console.log('Illegal move');
        return 'snapback';
    }
    else board.position(game.fen());
}

