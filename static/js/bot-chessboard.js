const urlParams = new URLSearchParams(window.location.search);

const color = urlParams.get('color');
const botLvl = urlParams.get('botLvl');
const gameID = urlParams.get('id');
let game;
if(gameID){
    console.log(true);
    createGame();
}
else{
    game = new ChessGame(true, color, botLvl);
}


async function createGame() {
    const response = await fetch(`/api/games/${gameID}/moves/`);
    const data = await response.json();
    console.log(data);
    if (data && data.count>0) {
            game = new ChessGame(true, color, botLvl, startPosition = data.moves[data.count - 1].position, gameId = gameID);
    }
    else { game = new ChessGame(true, color, botLvl)}
}
