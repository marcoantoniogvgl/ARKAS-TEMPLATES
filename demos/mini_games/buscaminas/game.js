"use strict";

(() => {
    function setupMines() {
        const width = 9;
        const mineCount = 10;
        const boardElement = document.getElementById("minesBoard");
        const remainingLabel = document.getElementById("minesRemaining");
        const revealedLabel = document.getElementById("minesRevealed");
        const status = document.getElementById("minesStatus");
        const flagButton = document.getElementById("minesFlagMode");
        let cells = [];
        let flags = 0;
        let revealed = 0;
        let flagMode = false;
        let gameFinished = false;

        function neighbors(index) {
            const row = Math.floor(index / width);
            const column = index % width;
            const result = [];
            for (let y = Math.max(0, row - 1); y <= Math.min(width - 1, row + 1); y += 1) {
                for (let x = Math.max(0, column - 1); x <= Math.min(width - 1, column + 1); x += 1) {
                    const neighbor = y * width + x;
                    if (neighbor !== index) result.push(neighbor);
                }
            }
            return result;
        }

        function updateCell(index) {
            const cell = cells[index];
            const button = boardElement.children[index];
            button.classList.toggle("is-revealed", cell.revealed);
            button.classList.toggle("is-flagged", cell.flagged);
            button.classList.toggle("is-mine", cell.mine && gameFinished);
            button.disabled = cell.revealed || gameFinished;
            if (cell.flagged) {
                button.textContent = "⚑";
                button.setAttribute("aria-label", `Casilla ${index + 1}, marcada`);
            } else if (cell.revealed && cell.mine) {
                button.textContent = "✹";
                button.setAttribute("aria-label", `Casilla ${index + 1}, mina`);
            } else if (cell.revealed && cell.nearby) {
                button.textContent = String(cell.nearby);
                button.dataset.nearby = String(cell.nearby);
                button.setAttribute("aria-label", `Casilla ${index + 1}, ${cell.nearby} minas cercanas`);
            } else {
                button.textContent = "";
                button.removeAttribute("data-nearby");
                button.setAttribute("aria-label", `Casilla ${index + 1}${cell.revealed ? ", vacía" : ""}`);
            }
        }

        function updateAll() {
            cells.forEach((_, index) => updateCell(index));
            remainingLabel.textContent = String(mineCount - flags);
            revealedLabel.textContent = String(revealed);
        }

        function finish(won) {
            gameFinished = true;
            if (!won) {
                cells.forEach((cell) => {
                    if (cell.mine) cell.revealed = true;
                });
                status.textContent = "¡Has encontrado una mina! Prueba otra vez.";
            } else {
                status.textContent = "¡Campo despejado! Has encontrado todas las casillas seguras.";
            }
            updateAll();
        }

        function toggleFlag(index) {
            if (gameFinished || cells[index].revealed) return;
            if (!cells[index].flagged && flags >= mineCount) return;
            cells[index].flagged = !cells[index].flagged;
            flags += cells[index].flagged ? 1 : -1;
            updateCell(index);
            remainingLabel.textContent = String(mineCount - flags);
        }

        function reveal(index) {
            if (gameFinished || cells[index].revealed || cells[index].flagged) return;
            if (!revealed && cells[index].mine) {
                cells[index].mine = false;
                const replacement = cells.find((cell) => !cell.mine && cell !== cells[index]);
                if (replacement) replacement.mine = true;
                cells.forEach((cell, cellIndex) => {
                    cell.nearby = neighbors(cellIndex).filter((neighbor) => cells[neighbor].mine).length;
                });
            }
            cells[index].revealed = true;
            revealed += 1;
            if (cells[index].mine) {
                finish(false);
                return;
            }
            if (cells[index].nearby === 0) {
                neighbors(index).forEach((neighbor) => {
                    if (!cells[neighbor].revealed && !cells[neighbor].mine) reveal(neighbor);
                });
            }
            revealedLabel.textContent = String(revealed);
            if (revealed === width * width - mineCount) {
                finish(true);
                return;
            }
            updateCell(index);
        }

        function reset() {
            cells = Array.from({ length: width * width }, () => ({
                mine: false, revealed: false, flagged: false, nearby: 0
            }));
            flags = 0;
            revealed = 0;
            gameFinished = false;
            flagMode = false;
            flagButton.setAttribute("aria-pressed", "false");
            flagButton.textContent = "Modo bandera: apagado";
            status.textContent = "Descubre todas las casillas seguras.";
            const placements = new Set();
            while (placements.size < mineCount) placements.add(Math.floor(Math.random() * cells.length));
            placements.forEach((index) => { cells[index].mine = true; });
            cells.forEach((cell, index) => {
                cell.nearby = neighbors(index).filter((neighbor) => cells[neighbor].mine).length;
            });
            updateAll();
        }

        cells = Array.from({ length: width * width }, () => ({
            mine: false, revealed: false, flagged: false, nearby: 0
        }));
        for (let index = 0; index < width * width; index += 1) {
            const button = document.createElement("button");
            button.type = "button";
            button.setAttribute("aria-label", `Casilla ${index + 1}, oculta`);
            button.addEventListener("click", () => flagMode ? toggleFlag(index) : reveal(index));
            button.addEventListener("contextmenu", (event) => {
                event.preventDefault();
                toggleFlag(index);
            });
            boardElement.append(button);
        }
        flagButton.addEventListener("click", () => {
            flagMode = !flagMode;
            flagButton.setAttribute("aria-pressed", String(flagMode));
            flagButton.textContent = `Modo bandera: ${flagMode ? "encendido" : "apagado"}`;
        });
        document.getElementById("minesReset").addEventListener("click", reset);
        reset();
    }

    setupMines();
})();
