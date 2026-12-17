"use strict";

(() => {
    function setupTicTacToe() {
        const boardElement = document.getElementById("ticTacToeBoard");
        const status = document.getElementById("tttStatus");
        const winsLabel = document.getElementById("tttWins");
        const drawsLabel = document.getElementById("tttDraws");
        const lossesLabel = document.getElementById("tttLosses");
        const winningLines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
        let cells = Array(9).fill("");
        let gameFinished = false;
        let cpuTimer = 0;
        let wins = 0;
        let draws = 0;
        let losses = 0;

        function getWinner(position) {
            for (const [first, second, third] of winningLines) {
                if (position[first] && position[first] === position[second] && position[first] === position[third]) {
                    return position[first];
                }
            }
            return "";
        }

        function render() {
            [...boardElement.children].forEach((button, index) => {
                button.textContent = cells[index];
                button.dataset.mark = cells[index];
                button.setAttribute("aria-label", `Casilla ${index + 1}${cells[index] ? `, ${cells[index]}` : ", vacía"}`);
                button.disabled = Boolean(cells[index]) || gameFinished;
            });
        }

        function finishRound(winner) {
            gameFinished = true;
            if (winner === "X") {
                wins += 1;
                winsLabel.textContent = String(wins);
                status.textContent = "¡Has ganado! La máquina no encontró defensa.";
            } else if (winner === "O") {
                losses += 1;
                lossesLabel.textContent = String(losses);
                status.textContent = "Esta vez gana la máquina. Puedes probar otra estrategia.";
            } else {
                draws += 1;
                drawsLabel.textContent = String(draws);
                status.textContent = "Empate. Ninguno ha conseguido alinear tres.";
            }
            render();
        }

        function minimax(position, maximizing, depth) {
            const winner = getWinner(position);
            if (winner === "O") return 10 - depth;
            if (winner === "X") return depth - 10;
            if (position.every(Boolean)) return 0;

            let bestScore = maximizing ? -Infinity : Infinity;
            position.forEach((cell, index) => {
                if (cell) return;
                position[index] = maximizing ? "O" : "X";
                const score = minimax(position, !maximizing, depth + 1);
                position[index] = "";
                bestScore = maximizing ? Math.max(bestScore, score) : Math.min(bestScore, score);
            });
            return bestScore;
        }

        function playCpuTurn() {
            if (gameFinished) return;
            let bestMove = -1;
            let bestScore = -Infinity;
            cells.forEach((cell, index) => {
                if (cell) return;
                cells[index] = "O";
                const score = minimax(cells, false, 0);
                cells[index] = "";
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = index;
                }
            });

            if (bestMove >= 0) cells[bestMove] = "O";
            const winner = getWinner(cells);
            if (winner || cells.every(Boolean)) finishRound(winner);
            else {
                status.textContent = "Tu turno: juega con X.";
                render();
            }
        }

        function reset() {
            window.clearTimeout(cpuTimer);
            cells = Array(9).fill("");
            gameFinished = false;
            status.textContent = "Tu turno: juega con X.";
            render();
        }

        cells.forEach((_, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.addEventListener("click", () => {
                if (gameFinished || cells[index]) return;
                cells[index] = "X";
                const winner = getWinner(cells);
                if (winner || cells.every(Boolean)) {
                    finishRound(winner);
                    return;
                }
                status.textContent = "La máquina está pensando…";
                render();
                cpuTimer = window.setTimeout(playCpuTurn, 320);
            });
            boardElement.append(button);
        });
        document.getElementById("tttReset").addEventListener("click", reset);
        reset();
    }

    setupTicTacToe();
})();
