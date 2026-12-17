"use strict";

(() => {
    function setup2048() {
        const boardElement = document.getElementById("tileBoard");
        const scoreLabel = document.getElementById("2048Score");
        const bestLabel = document.getElementById("2048Best");
        const status = document.getElementById("2048Status");
        let board = [];
        let score = 0;
        let bestScore = 0;
        let won = false;
        let finished = false;
        let touchStart = null;

        function loadBest() {
            try {
                const saved = Number(window.localStorage.getItem("arkas-2048-best"));
                return Number.isFinite(saved) && saved > 0 ? saved : 0;
            } catch (error) {
                console.error("No se pudo leer el récord de 2048.", error);
                return 0;
            }
        }

        function saveBest() {
            if (score <= bestScore) return;
            bestScore = score;
            bestLabel.textContent = String(bestScore);
            try {
                window.localStorage.setItem("arkas-2048-best", String(bestScore));
            } catch (error) {
                console.error("No se pudo guardar el récord de 2048.", error);
            }
        }

        function addTile() {
            const empty = [];
            board.forEach((value, index) => {
                if (!value) empty.push(index);
            });
            if (empty.length) board[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < .9 ? 2 : 4;
        }

        function render() {
            [...boardElement.children].forEach((tile, index) => {
                const value = board[index];
                tile.textContent = value ? String(value) : "";
                tile.dataset.value = String(value || 0);
                tile.setAttribute("aria-label", value ? String(value) : "Vacía");
            });
            scoreLabel.textContent = String(score);
            bestLabel.textContent = String(bestScore);
        }

        function hasMoves() {
            return board.some((value, index) => {
                if (!value) return true;
                const row = Math.floor(index / 4);
                const column = index % 4;
                return (column < 3 && board[index + 1] === value) ||
                    (row < 3 && board[index + 4] === value);
            });
        }

        function move(direction) {
            if (finished) return;
            let changed = false;
            for (let line = 0; line < 4; line += 1) {
                const indexes = Array.from({ length: 4 }, (_, offset) => {
                    if (direction === "left") return line * 4 + offset;
                    if (direction === "right") return line * 4 + (3 - offset);
                    if (direction === "up") return offset * 4 + line;
                    return (3 - offset) * 4 + line;
                });
                const original = indexes.map((index) => board[index]);
                const values = original.filter(Boolean);
                for (let index = 0; index < values.length - 1; index += 1) {
                    if (values[index] === values[index + 1]) {
                        values[index] *= 2;
                        score += values[index];
                        values.splice(index + 1, 1);
                        if (values[index] === 2048 && !won) {
                            won = true;
                            status.textContent = "¡Has llegado a 2048! Puedes seguir jugando.";
                        }
                    }
                }
                while (values.length < 4) values.push(0);
                if (values.some((value, index) => value !== original[index])) changed = true;
                indexes.forEach((index, offset) => { board[index] = values[offset]; });
            }
            if (!changed) return;
            addTile();
            saveBest();
            render();
            if (!hasMoves()) {
                finished = true;
                status.textContent = `No quedan movimientos. Puntuación: ${score}.`;
            }
        }

        function reset() {
            board = Array(16).fill(0);
            score = 0;
            won = false;
            finished = false;
            status.textContent = "Usa las flechas o WASD para combinar las fichas.";
            addTile();
            addTile();
            render();
        }

        for (let index = 0; index < 16; index += 1) {
            const tile = document.createElement("div");
            tile.className = "tile-cell";
            tile.setAttribute("role", "gridcell");
            boardElement.append(tile);
        }
        boardElement.addEventListener("pointerdown", (event) => {
            touchStart = { x: event.clientX, y: event.clientY };
        });
        boardElement.addEventListener("pointerup", (event) => {
            if (!touchStart) return;
            const deltaX = event.clientX - touchStart.x;
            const deltaY = event.clientY - touchStart.y;
            touchStart = null;
            if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 24) return;
            move(Math.abs(deltaX) > Math.abs(deltaY) ? (deltaX > 0 ? "right" : "left") : (deltaY > 0 ? "down" : "up"));
        });
        boardElement.addEventListener("pointercancel", () => { touchStart = null; });
        document.addEventListener("keydown", (event) => {
            const keys = {
                ArrowLeft: "left", a: "left", A: "left",
                ArrowRight: "right", d: "right", D: "right",
                ArrowUp: "up", w: "up", W: "up",
                ArrowDown: "down", s: "down", S: "down"
            };
            if (keys[event.key]) {
                event.preventDefault();
                move(keys[event.key]);
            }
        });
        document.getElementById("2048Reset").addEventListener("click", reset);
        bestScore = loadBest();
        reset();
    }

    setup2048();
})();
