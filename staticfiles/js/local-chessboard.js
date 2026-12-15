const urlParams = new URLSearchParams(window.location.search);

const gameID = urlParams.get('id');
let game;

if(gameID){
    console.log(true);
    createGame();
}
else{
    game = new ChessGame();
}


async function createGame() {
    const response = await fetch(`/api/games/${gameID}/moves/`);
    const data = await response.json();
    console.log(data);
    if (data && data.count>0) {
            game = new ChessGame('w', startPosition = data.moves[data.count - 1].position, gameId = gameID);
    }
    else { game = new ChessGame()}
}