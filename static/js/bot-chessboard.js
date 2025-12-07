const urlParams = new URLSearchParams(window.location.search);

const color = urlParams.get('color');
const botLvl = urlParams.get('botLvl');

let game = new ChessGame(true, color, botLvl);