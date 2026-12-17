"use strict";

(() => {
    const size = 8;
    const palette = ["#5fc9ec", "#9984f5", "#ffb95e", "#69d69b", "#f4779a"];
    const shapes = [
        [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [0, 1]],
        [[0, 0], [1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
        [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]],
        [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]],
        [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]],
        [[0, 0], [1, 0], [1, 1], [2, 1]],
        [[1, 0], [2, 0], [0, 1], [1, 1]]
    ];
    const boardElement = document.getElementById("blockBoard");
    const trayElement = document.getElementById("blockTray");
    const scoreElement = document.getElementById("blockScore");
    const bestElement = document.getElementById("blockBest");
    const statusElement = document.getElementById("blockStatus");
    let board;
    let pieces;
    let selected = -1;
    let score = 0;
    let best = 0;
    let ended = false;
    let previewCell = -1;

    function readBest() {
        try {
            const value = Number(localStorage.getItem("arkas-block-blast-best"));
            return Number.isFinite(value) && value > 0 ? value : 0;
        } catch (error) {
            console.error("No se pudo leer el récord de Block Blast.", error);
            return 0;
        }
    }

    function saveBest() {
        if (score <= best) return;
        best = score;
        bestElement.textContent = String(best);
        try {
            localStorage.setItem("arkas-block-blast-best", String(best));
        } catch (error) {
            console.error("No se pudo guardar el récord de Block Blast.", error);
        }
    }

    function randomPiece() {
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        return { shape: shape.map(([x, y]) => [x, y]), color: palette[Math.floor(Math.random() * palette.length)] };
    }

    function canPlace(piece, originX, originY) {
        return piece.shape.every(([x, y]) => {
            const targetX = originX + x;
            const targetY = originY + y;
            return targetX >= 0 && targetX < size && targetY >= 0 && targetY < size && !board[targetY][targetX];
        });
    }

    function anyMovesAvailable() {
        return pieces.some((piece) => piece && piece.shape.some(([pieceX, pieceY]) => {
            for (let y = -pieceY; y < size; y += 1) {
                for (let x = -pieceX; x < size; x += 1) {
                    if (canPlace(piece, x, y)) return true;
                }
            }
            return false;
        }));
    }

    function renderTray() {
        trayElement.replaceChildren();
        pieces.forEach((piece, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "block-piece";
            button.disabled = !piece || ended;
            button.setAttribute("aria-label", piece ? `Pieza ${index + 1}, ${piece.shape.length} bloques` : `Pieza ${index + 1}, colocada`);
            button.setAttribute("aria-pressed", String(selected === index));
            const grid = document.createElement("span");
            grid.className = "block-piece-grid";
            grid.setAttribute("aria-hidden", "true");
            for (let cell = 0; cell < 16; cell += 1) {
                const tile = document.createElement("i");
                const x = cell % 4;
                const y = Math.floor(cell / 4);
                if (piece && piece.shape.some(([pieceX, pieceY]) => pieceX === x && pieceY === y)) {
                    tile.dataset.piece = "true";
                    tile.style.background = `linear-gradient(145deg,${piece.color},#667cf0)`;
                }
                grid.append(tile);
            }
            const label = document.createElement("small");
            label.textContent = piece ? `${index + 1} · ${piece.shape.length}` : "Usada";
            button.append(grid, label);
            button.addEventListener("click", () => {
                if (!piece || ended) return;
                selected = index;
                previewCell = -1;
                statusElement.textContent = `Pieza ${index + 1} seleccionada. Toca una casilla del tablero.`;
                render();
            });
            trayElement.append(button);
        });
    }

    function render() {
        board.forEach((row, y) => row.forEach((value, x) => {
            const index = y * size + x;
            const cell = boardElement.children[index];
            cell.dataset.filled = String(Boolean(value));
            cell.setAttribute("aria-label", value ? `Fila ${y + 1}, columna ${x + 1}, ocupada` : `Fila ${y + 1}, columna ${x + 1}, casilla vacía`);
            cell.style.removeProperty("--block-color");
            cell.dataset.preview = "";
            if (value) cell.style.setProperty("--block-color", value);
        }));
        if (selected >= 0 && pieces[selected] && previewCell >= 0) {
            const originX = previewCell % size;
            const originY = Math.floor(previewCell / size);
            const valid = canPlace(pieces[selected], originX, originY);
            pieces[selected].shape.forEach(([x, y]) => {
                const targetX = originX + x;
                const targetY = originY + y;
                if (targetX < 0 || targetX >= size || targetY < 0 || targetY >= size) return;
                const cell = boardElement.children[targetY * size + targetX];
                cell.dataset.preview = valid ? "valid" : "invalid";
                if (valid) cell.style.setProperty("--block-color", pieces[selected].color);
            });
        }
        scoreElement.textContent = String(score);
        bestElement.textContent = String(best);
        [...trayElement.children].forEach((button, index) => {
            button.setAttribute("aria-pressed", String(selected === index));
            button.disabled = !pieces[index] || ended;
        });
    }

    function placeAt(index) {
        if (ended || selected < 0 || !pieces[selected]) {
            statusElement.textContent = "Elige primero una de las piezas disponibles.";
            return;
        }
        const x = index % size;
        const y = Math.floor(index / size);
        const piece = pieces[selected];
        if (!canPlace(piece, x, y)) {
            statusElement.textContent = "Esa pieza no cabe ahí. Prueba otra casilla.";
            previewCell = index;
            render();
            return;
        }
        piece.shape.forEach(([pieceX, pieceY]) => {
            board[y + pieceY][x + pieceX] = piece.color;
        });
        score += piece.shape.length;
        const fullRows = board.map((row, rowIndex) => row.every(Boolean) ? rowIndex : -1).filter((rowIndex) => rowIndex >= 0);
        const fullColumns = Array.from({ length: size }, (_, column) => column).filter((column) => board.every((row) => row[column]));
        fullRows.forEach((row) => board[row].fill(""));
        fullColumns.forEach((column) => board.forEach((row) => { row[column] = ""; }));
        const cleared = fullRows.length + fullColumns.length;
        if (cleared) {
            score += cleared * 10 + Math.max(0, cleared - 1) * 5;
            statusElement.textContent = `¡${cleared} línea${cleared === 1 ? "" : "s"} despejada${cleared === 1 ? "" : "s"}!`;
        } else {
            statusElement.textContent = "¡Bien colocado! Completa una fila o columna.";
        }
        saveBest();
        pieces[selected] = null;
        selected = -1;
        previewCell = -1;
        if (pieces.every((available) => !available)) pieces = [randomPiece(), randomPiece(), randomPiece()];
        if (!anyMovesAvailable()) {
            ended = true;
            statusElement.textContent = `No quedan movimientos. Puntuación: ${score}.`;
        }
        renderTray();
        render();
    }

    function reset() {
        board = Array.from({ length: size }, () => Array(size).fill(""));
        pieces = [randomPiece(), randomPiece(), randomPiece()];
        selected = -1;
        previewCell = -1;
        score = 0;
        ended = false;
        best = readBest();
        statusElement.textContent = "Elige una pieza y toca dónde colocarla.";
        boardElement.replaceChildren();
        for (let index = 0; index < size * size; index += 1) {
            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = "block-cell";
            cell.setAttribute("role", "gridcell");
            cell.setAttribute("aria-label", `Fila ${Math.floor(index / size) + 1}, columna ${index % size + 1}, casilla vacía`);
            cell.addEventListener("click", () => placeAt(index));
            cell.addEventListener("pointerenter", () => {
                if (selected < 0) return;
                previewCell = index;
                render();
            });
            cell.addEventListener("focus", () => {
                if (selected < 0) return;
                previewCell = index;
                render();
            });
            boardElement.append(cell);
        }
        renderTray();
        render();
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "r" || event.key === "R") {
            reset();
            return;
        }
        if (!["1", "2", "3"].includes(event.key)) return;
        const index = Number(event.key) - 1;
        if (!pieces[index] || ended) return;
        event.preventDefault();
        selected = index;
        previewCell = -1;
        statusElement.textContent = `Pieza ${index + 1} seleccionada. Toca una casilla del tablero.`;
        render();
    });
    boardElement.addEventListener("pointerleave", () => {
        if (previewCell < 0) return;
        previewCell = -1;
        render();
    });
    document.getElementById("blockReset").addEventListener("click", reset);
    reset();
})();
