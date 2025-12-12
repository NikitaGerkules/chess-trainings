const urlParams = new URLSearchParams(window.location.search);

const puzzleNumber = urlParams.get('number');

const PUZZLES_POSITIONS = ['5rk1/4p1pp/5Q2/7B/8/8/5PPP/1R4K1 w - - 0 1'];

let game = new PuzzleGame(PUZZLES_POSITIONS[puzzleNumber-1]);

