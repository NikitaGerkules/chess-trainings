const urlParams = new URLSearchParams(window.location.search);

const puzzleNumber = urlParams.get('number');

let game;

async function loadPuzzle() {
    try {
        const response = await fetch(`/api/puzzles/${puzzleNumber}/`);
        const data = await response.json();
        if (!data.success) throw new Error(data.error || 'Puzzle not found');

        game = new PuzzleGame(data.fen, data.solution, puzzleNumber);
    }
    catch (error) {
        console.error('Failed to load puzzle:', error);
        window.location.href = '/puzzles-page/'; // no such puzzle -> back to the list
    }
}

loadPuzzle();
