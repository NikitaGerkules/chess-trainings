const urlParams = new URLSearchParams(window.location.search);

const puzzleId = urlParams.get('id');

let game;

async function loadPuzzle() {
    if (!puzzleId) {
        console.error('No puzzle id in the URL');
        window.location.href = '/puzzles-page/';
        return;
    }

    let data;
    try {
        const response = await fetch(`/api/puzzles/${puzzleId}/`);
        data = await response.json();
    }
    catch (error) {
        console.error('Failed to load puzzle data:', error);
        window.location.href = '/puzzles-page/';
        return;
    }

    if (!data.success) {
        console.error('Puzzle not found:', puzzleId, data.error);
        window.location.href = '/puzzles-page/';
        return;
    }

    game = new PuzzleGame(data.fen, data.solution, puzzleId); // an error here stays visible in the console
}

loadPuzzle();