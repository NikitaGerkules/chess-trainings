const urlParams = new URLSearchParams(window.location.search);

const gameID = urlParams.get('id');
const gameType = urlParams.get('type');
const playerColol = urlParams.get('color');
const botLevel = urlParams.get('level');

async function launchGame() {
    const response = await fetch(`/api/games/${gameID}/moves/`);
    const data = await response.json();
    console.log(data);
    if (data) {
        const moves = [];
        data.moves.forEach(move => { 
            moves.push(move.notation)
        });
        console.log(moves);
        let game = new HistoryGame(moves, gameType, playerColol, botLevel);
    }
}
launchGame();