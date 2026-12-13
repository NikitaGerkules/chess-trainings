const titleInput = document.getElementById('titleInput');
const fenInput = document.getElementById('fenInput');
const movesBox = document.getElementById('movesList');
const messageBox = document.getElementById('editorMessage');
const loadBtn = document.getElementById('loadBtn');
const undoBtn = document.getElementById('undoBtn');
const resetBtn = document.getElementById('resetBtn');
const saveBtn = document.getElementById('saveBtn');

let chess = new Chess();
let startFen = null; // set after "Load position"
let moves = [];      // solution in UCI: player, opponent, player, ...

const board = Chessboard2('editorBoard', {
    position: 'start',
    draggable: true,
    onDragStart: (src) => {
        if (!startFen || chess.isGameOver()) return false;
        if (src.piece[0] !== chess.turn()) return false; // only the side to move
        return true;
    },
    onDrop: (src) => {
        let move;
        try {
            move = chess.move({ from: src.source, to: src.target, promotion: 'q' });
        }
        catch (error) {
            return 'snapback'; // illegal move
        }
        moves.push(move.from + move.to + (move.promotion || ''));
        board.position(chess.fen());
        renderMoves();
        return true;
    }
});

function showMessage(text, isError = false) {
    messageBox.textContent = text;
    messageBox.className = 'editor-message show ' + (isError ? 'error' : 'ok');
}

function renderMoves() {
    if (!startFen) {
        movesBox.textContent = 'Load a position first.';
    }
    else if (moves.length === 0) {
        movesBox.textContent = 'No moves yet. Make the first move for the player.';
    }
    else {
        movesBox.textContent = moves.map((m, i) => `${i + 1}. ${i % 2 === 0 ? 'Player' : 'Opponent'}: ${m}`).join('\n');
    }
    saveBtn.disabled = !startFen || moves.length % 2 === 0; // solution must end with a player move
    undoBtn.disabled = moves.length === 0;
    resetBtn.disabled = !startFen;
}

function loadPosition() {
    try {
        chess = new Chess(fenInput.value.trim()); // throws if FEN is invalid
    }
    catch (error) {
        showMessage('Invalid FEN: ' + error.message, true);
        return;
    }
    startFen = chess.fen();
    moves = [];
    board.position(startFen);
    board.orientation(chess.turn() === 'w' ? 'white' : 'black'); // player is at the bottom
    renderMoves();
    showMessage('Position loaded. Now play the solution on the board.');
}

function undoMove() {
    if (moves.length === 0) return;
    chess.undo();
    moves.pop();
    board.position(chess.fen());
    renderMoves();
}

function resetMoves() {
    if (!startFen) return;
    chess = new Chess(startFen);
    moves = [];
    board.position(startFen);
    renderMoves();
}

function clearEditor() {
    chess = new Chess();
    startFen = null;
    moves = [];
    titleInput.value = '';
    fenInput.value = '';
    board.position('start');
    board.orientation('white');
}

async function savePuzzle() {
    if (!startFen || moves.length % 2 === 0) return;
    saveBtn.disabled = true;
    try {
        const response = await fetch('/api/puzzles/create/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCSRFToken()
            },
            body: JSON.stringify({
                title: titleInput.value.trim(),
                fen: startFen,
                solution: moves.join(' ')
            })
        });
        const data = await response.json();
        if (data.success) {
            clearEditor();
            showMessage(`Saved as Puzzle ${data.puzzle_id}. You can add the next one.`);
        }
        else {
            showMessage(data.error || 'Could not save the puzzle.', true);
        }
    }
    catch (error) {
        showMessage('Network error: ' + error.message, true);
    }
    renderMoves();
}

loadBtn.addEventListener('click', loadPosition);
undoBtn.addEventListener('click', undoMove);
resetBtn.addEventListener('click', resetMoves);
saveBtn.addEventListener('click', savePuzzle);

renderMoves();
