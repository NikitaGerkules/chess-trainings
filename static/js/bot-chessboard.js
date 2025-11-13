// const stockfish = new Worker('/static/js/stockfish-17.1-asm-341ff22.js');
// stockfish.postMessage('uci');
// stockfish.postMessage('isready');
// stockfish.postMessage('setoption name Skill Level value 1');

// let game = new Chess();
// let board = Chessboard2('board', {
//   position: 'start',
//   draggable: true,
//   onDragStart: onDragStart,
//   onDrop: onDrop,
//   onMouseenterSquare: onMouseenterSquare,
//   onMouseleaveSquare: onMouseleaveSquare
// });

// let playerColor = 'w';
// let botColor = 'b';
// let botStrengh = '1';
// let bestmoveMesssage = 'go depth ' + botStrengh;

// let botGame = true;

// changeGameStatus(botColor);

// let draggingNow = false;

// function onDragStart(src) {
//   //console.log('onDragStart - src:', src);

//   draggingNow = true;

//   if (game.isGameOver()) return false; //no dragging after game ends

//   if (game.turn() != playerColor) { //doesn't allow player to drag piecies while bot is thinking
//     return false;
//   }

//   drawPossibleMoves(src.square);

//   return true;
// }

// function onDrop(src) {
//   // console.log('onDrop - src:', src);

//   draggingNow = false;

//   board.clearCircles();

//   let result = makeUserMove(src); //'snapback' or true

//   changeGameStatus(src.piece[0]);

//   if (src.source === src.target) drawPossibleMoves(src.source);

//   if (result != 'snapback') makeBotMove(game.fen()); 

//   return result;
// }

// function changeGameStatus(lastTurnColor = 'b') {
//   const statusElem = document.getElementById("game-status");

//   if (game.isGameOver()) {
//     statusElem.textContent = "Game Over";
//     statusElem.style.background = "#ff404058";
//     if (game.isCheckmate()) {
//       if (lastTurnColor === 'w') createColumnOverlay("#fffffff0", "black", "White won!");
//       else createColumnOverlay("#000000f0", "white", "Black won!")
//     }
//     else createColumnOverlay("#ddddddf0", "black", "Draw.");
//   }

//   //if game is going
//   else if (game.turn() === "w") {
//     statusElem.innerHTML = "Game in progress<br>White to move";
//     document.getElementById("white-card").style.outline = "rgba(15, 231, 80, 1) solid 4px";
//     document.getElementById("black-card").style.outline = "";
//   }
//   else {
//     statusElem.innerHTML = "Game in progress<br>Black to move";
//     document.getElementById("black-card").style.outline = "rgba(15, 231, 80, 1) solid 4px";
//     document.getElementById("white-card").style.outline = "";
//   }
// }

// function makeBotMove(fen) {
//   stockfish.postMessage(`position fen ${fen}`);
//   // stockfish.postMessage(bestmoveMesssage);
//   stockfish.postMessage('go movetime 1');
// }

// stockfish.onmessage = function (event) {
  
//   // console.log(event.data);

//   const message = event.data.split(' ');
  
//   if(message[0]==='uciok'){ //just to ensure stokifsh was loaded properly
//     console.log(event.data);
//   }

//   if (message[0] === 'bestmove') { //makes best move after this call
//     // console.log("log:", event.data);
//     let fromSquare = message[1][0]+message[1][1];
//     let targetSquare = message[1][2]+message[1][3];
//     let promotionPiece = 'q';
//     if (message[1].length === 5){
//       promotionPiece = message[1][4];
//     }
//     // console.log("result:", fromSquare, targetSquare, promotionPiece);
    
//     tryMakeMove(fromSquare, targetSquare, promotionPiece); //always valid therefore always success
//     board.clearCircles();
//     drawChecks();
//     changeGameStatus(botColor);
//   }
// };
let game = new ChessdGame('w', true, 1, 1);