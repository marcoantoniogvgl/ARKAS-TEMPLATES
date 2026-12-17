"use strict";

(() => {
    const width = 10;
    const height = 20;
    const colors = {
        I: "#45cad1", O: "#f0bd4d", T: "#a477ed", S: "#64cc77",
        Z: "#ed637d", J: "#5887e8", L: "#ed914b"
    };
    const shapes = {
        I: [[1, 1, 1, 1]],
        O: [[1, 1], [1, 1]],
        T: [[0, 1, 0], [1, 1, 1]],
        S: [[0, 1, 1], [1, 1, 0]],
        Z: [[1, 1, 0], [0, 1, 1]],
        J: [[1, 0, 0], [1, 1, 1]],
        L: [[0, 0, 1], [1, 1, 1]]
    };
    const boardElement = document.getElementById("tetrisBoard");
    const nextElement = document.getElementById("tetrisNext");
    const scoreElement = document.getElementById("tetrisScore");
    const bestElement = document.getElementById("tetrisBest");
    const statusElement = document.getElementById("tetrisStatus");
    const pauseButton = document.getElementById("tetrisPause");
    let board;
    let bag;
    let current;
    let next;
    let score;
    let best;
    let lines;
    let paused;
    let ended;
    let lastDrop;
    let touchStart;

    function readBest() {
        try {
            const value = Number(localStorage.getItem("arkas-tetris-best"));
            return Number.isFinite(value) && value > 0 ? value : 0;
        } catch (error) {
            console.error("No se pudo leer el récord de Tetris.", error);
            return 0;
        }
    }

    function writeBest() {
        if (score <= best) return;
        best = score;
        bestElement.textContent = String(best);
        try {
            localStorage.setItem("arkas-tetris-best", String(best));
        } catch (error) {
            console.error("No se pudo guardar el récord de Tetris.", error);
        }
    }

    function shuffleBag() {
        bag = Object.keys(shapes);
        for (let index = bag.length - 1; index > 0; index -= 1) {
            const other = Math.floor(Math.random() * (index + 1));
            [bag[index], bag[other]] = [bag[other], bag[index]];
        }
    }

    function takePiece() {
        if (!bag.length) shuffleBag();
        return bag.pop();
    }

    function eachCell(piece, callback) {
        piece.shape.forEach((row, y) => row.forEach((filled, x) => {
            if (filled) callback(piece.x + x, piece.y + y);
        }));
    }

    function collides(piece) {
        let collision = false;
        eachCell(piece, (x, y) => {
            if (x < 0 || x >= width || y >= height || (y >= 0 && board[y][x])) collision = true;
        });
        return collision;
    }

    function spawn() {
        current = { type: next, shape: shapes[next].map((row) => row.slice()), x: 3, y: 0 };
        next = takePiece();
        renderNext();
        if (collides(current)) {
            ended = true;
            statusElement.textContent = `Fin de la partida. Puntuación: ${score}.`;
        }
    }

    function rotate(piece) {
        const rotated = piece.shape[0].map((_, column) => piece.shape.map((row) => row[column]).reverse());
        const original = piece.shape;
        piece.shape = rotated;
        for (const offset of [0, -1, 1, -2, 2]) {
            piece.x += offset;
            if (!collides(piece)) return true;
            piece.x -= offset;
        }
        piece.shape = original;
        return false;
    }

    function lockPiece() {
        eachCell(current, (x, y) => {
            if (y >= 0) board[y][x] = current.type;
        });
        let cleared = 0;
        for (let y = height - 1; y >= 0; y -= 1) {
            if (board[y].every(Boolean)) {
                board.splice(y, 1);
                board.unshift(Array(width).fill(""));
                cleared += 1;
                y += 1;
            }
        }
        if (cleared) {
            lines += cleared;
            score += [0, 100, 300, 500, 800][cleared] * Math.max(1, Math.ceil(lines / 10));
            statusElement.textContent = cleared === 4 ? "¡Tetris! Cuatro líneas de una vez." : `¡Línea${cleared > 1 ? "s" : ""} completada${cleared > 1 ? "s" : ""}!`;
        }
        writeBest();
        spawn();
    }

    function move(dx, dy) {
        if (paused || ended) return false;
        current.x += dx;
        current.y += dy;
        if (!collides(current)) {
            if (dy > 0) score += 1;
            return true;
        }
        current.x -= dx;
        current.y -= dy;
        if (dy > 0) lockPiece();
        return false;
    }

    function hardDrop() {
        if (paused || ended) return;
        let distance = 0;
        do {
            current.y += 1;
            if (collides(current)) {
                current.y -= 1;
                break;
            }
            distance += 1;
        } while (true);
        score += distance;
        lockPiece();
    }

    function renderNext() {
        nextElement.replaceChildren();
        const matrix = shapes[next];
        const offsetX = Math.floor((4 - matrix[0].length) / 2);
        const offsetY = Math.floor((4 - matrix.length) / 2);
        for (let index = 0; index < 16; index += 1) {
            const cell = document.createElement("i");
            const x = index % 4 - offsetX;
            const y = Math.floor(index / 4) - offsetY;
            if (matrix[y] && matrix[y][x]) {
                cell.dataset.kind = next;
                cell.style.setProperty("--piece-color", colors[next]);
            }
            nextElement.append(cell);
        }
    }

    function render() {
        const display = board.map((row) => row.slice());
        if (current && !ended) eachCell(current, (x, y) => {
            if (y >= 0 && y < height && x >= 0 && x < width) display[y][x] = current.type;
        });
        display.flat().forEach((kind, index) => {
            const cell = boardElement.children[index];
            cell.dataset.kind = kind || "";
            cell.setAttribute("aria-label", kind ? `${kind}, fila ${Math.floor(index / width) + 1}, columna ${index % width + 1}` : "Casilla vacía");
        });
        scoreElement.textContent = String(score);
        bestElement.textContent = String(best);
        boardElement.setAttribute("aria-label", paused ? "Tablero de Tetris, en pausa" : "Tablero de Tetris");
    }

    function setPaused(value) {
        if (ended) return;
        paused = value;
        pauseButton.textContent = paused ? "Continuar" : "Pausar";
        statusElement.textContent = paused ? "Partida en pausa." : "Usa las flechas para mover y girar las piezas.";
        lastDrop = performance.now();
        render();
    }

    function reset() {
        board = Array.from({ length: height }, () => Array(width).fill(""));
        bag = [];
        score = 0;
        lines = 0;
        paused = false;
        ended = false;
        best = readBest();
        pauseButton.textContent = "Pausar";
        statusElement.textContent = "Usa las flechas para mover y girar las piezas.";
        boardElement.replaceChildren();
        for (let index = 0; index < width * height; index += 1) {
            const cell = document.createElement("div");
            cell.className = "tetris-cell";
            cell.setAttribute("role", "gridcell");
            boardElement.append(cell);
        }
        next = takePiece();
        spawn();
        lastDrop = performance.now();
        render();
        boardElement.focus({ preventScroll: true });
    }

    function act(action) {
        if (action === "pause") {
            setPaused(!paused);
            return;
        }
        if (action === "left") move(-1, 0);
        if (action === "right") move(1, 0);
        if (action === "down") move(0, 1);
        if (action === "rotate" && !paused && !ended) rotate(current);
        if (action === "drop") hardDrop();
        render();
    }

    document.addEventListener("keydown", (event) => {
        const actions = {
            ArrowLeft: "left", ArrowRight: "right", ArrowDown: "down",
            ArrowUp: "rotate", x: "rotate", X: "rotate",
            " ": "drop", p: "pause", P: "pause"
        };
        const action = actions[event.key];
        if (!action) return;
        event.preventDefault();
        if (!event.repeat || action === "left" || action === "right" || action === "down") act(action);
    });

    document.querySelectorAll("[data-tetris-action]").forEach((button) => {
        button.addEventListener("pointerdown", (event) => event.preventDefault());
        button.addEventListener("click", () => act(button.dataset.tetrisAction));
    });
    boardElement.addEventListener("pointerdown", (event) => {
        touchStart = { x: event.clientX, y: event.clientY };
        boardElement.focus({ preventScroll: true });
    });
    boardElement.addEventListener("pointerup", (event) => {
        if (!touchStart) return;
        const dx = event.clientX - touchStart.x;
        const dy = event.clientY - touchStart.y;
        touchStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
        if (Math.abs(dx) > Math.abs(dy)) act(dx < 0 ? "left" : "right");
        else if (dy > 0) act("down");
        else act("rotate");
    });
    boardElement.addEventListener("pointercancel", () => { touchStart = null; });
    document.getElementById("tetrisReset").addEventListener("click", reset);
    pauseButton.addEventListener("click", () => setPaused(!paused));
    document.addEventListener("visibilitychange", () => {
        if (document.hidden && !paused && !ended) setPaused(true);
    });

    function frame(now) {
        if (!paused && !ended && now - lastDrop >= Math.max(90, 720 - Math.floor(lines / 10) * 55)) {
            move(0, 1);
            lastDrop = now;
            render();
        }
        requestAnimationFrame(frame);
    }

    reset();
    requestAnimationFrame(frame);
})();
