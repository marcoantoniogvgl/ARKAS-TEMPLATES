"use strict";

(() => {
    function shuffled(values) {
        for (let index = values.length - 1; index > 0; index -= 1) {
            const swap = Math.floor(Math.random() * (index + 1));
            [values[index], values[swap]] = [values[swap], values[index]];
        }
        return values;
    }

    function countSolutions(cells) {
        const values = [...cells];

        function search() {
            let bestIndex = -1;
            let bestCandidates = null;
            for (let index = 0; index < 81; index += 1) {
                if (values[index]) continue;
                const row = Math.floor(index / 9);
                const column = index % 9;
                const used = new Set();
                for (let offset = 0; offset < 9; offset += 1) {
                    used.add(values[row * 9 + offset]);
                    used.add(values[offset * 9 + column]);
                    used.add(values[Math.floor(row / 3) * 27 + Math.floor(column / 3) * 3 +
                        Math.floor(offset / 3) * 9 + offset % 3]);
                }
                const candidates = [];
                for (let digit = 1; digit <= 9; digit += 1) {
                    if (!used.has(digit)) candidates.push(digit);
                }
                if (!candidates.length) return 0;
                if (!bestCandidates || candidates.length < bestCandidates.length) {
                    bestIndex = index;
                    bestCandidates = candidates;
                    if (candidates.length === 1) break;
                }
            }
            if (bestIndex < 0) return 1;
            let solutions = 0;
            bestCandidates.forEach((digit) => {
                if (solutions >= 2) return;
                values[bestIndex] = digit;
                solutions += search();
            });
            values[bestIndex] = 0;
            return Math.min(solutions, 2);
        }

        return search();
    }

    function setupSudoku(context) {
        let solution;
        let puzzle;
        let values;
        let selected = -1;

        function createPuzzle() {
            const digitOrder = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9]);
            solution = Array.from({ length: 9 }, (_, row) =>
                Array.from({ length: 9 }, (_, column) => digitOrder[(row * 3 + Math.floor(row / 3) + column) % 9]));
            puzzle = solution.flat();
            const candidates = shuffled(Array.from({ length: 81 }, (_, index) => index));
            let blanks = 0;
            for (const index of candidates) {
                const saved = puzzle[index];
                puzzle[index] = 0;
                if (countSolutions(puzzle) === 1) blanks += 1;
                else puzzle[index] = saved;
                if (blanks === 42) break;
            }
            values = [...puzzle];
            selected = -1;
        }

        function conflicts() {
            const conflictCells = new Set();
            for (let index = 0; index < 81; index += 1) {
                const value = values[index];
                if (!value) continue;
                const row = Math.floor(index / 9);
                const column = index % 9;
                for (let other = 0; other < index; other += 1) {
                    if (values[other] !== value) continue;
                    const otherRow = Math.floor(other / 9);
                    const otherColumn = other % 9;
                    if (row === otherRow || column === otherColumn ||
                        (Math.floor(row / 3) === Math.floor(otherRow / 3) && Math.floor(column / 3) === Math.floor(otherColumn / 3))) {
                        conflictCells.add(index);
                        conflictCells.add(other);
                    }
                }
            }
            return conflictCells;
        }

        function isSolved() {
            return values.every((value, index) => value === solution[Math.floor(index / 9)][index % 9]);
        }

        function enter(value) {
            if (selected < 0 || puzzle[selected]) return;
            values[selected] = value;
            if (isSolved()) context.status.textContent = "¡Sudoku resuelto! Has completado todas las casillas.";
            else context.status.textContent = value ? `Has colocado un ${value}.` : "Casilla borrada.";
            render();
        }

        function render() {
            const grid = context.element("div", "sudoku-board");
            const conflictCells = conflicts();
            values.forEach((value, index) => {
                const row = Math.floor(index / 9);
                const column = index % 9;
                const sameUnit = selected >= 0 && (
                    Math.floor(selected / 9) === row ||
                    selected % 9 === column ||
                    (Math.floor(Math.floor(selected / 9) / 3) === Math.floor(row / 3) &&
                        Math.floor((selected % 9) / 3) === Math.floor(column / 3))
                );
                const classes = ["sudoku-cell"];
                if (puzzle[index]) classes.push("sudoku-cell-given");
                if (sameUnit) classes.push("sudoku-cell-peer");
                if (index === selected) classes.push("sudoku-cell-selected");
                if (conflictCells.has(index)) classes.push("sudoku-cell-conflict");
                const cell = context.button(value ? String(value) : "", classes.join(" "));
                cell.dataset.cell = String(index);
                cell.setAttribute("aria-label", `Fila ${row + 1}, columna ${column + 1}${value ? `, ${value}` : ", vacía"}${puzzle[index] ? ", fija" : ""}`);
                grid.append(cell);
            });
            grid.setAttribute("aria-label", "Cuadrícula de Sudoku de nueve por nueve");
            context.board.replaceChildren(grid);
            const numberControls = context.element("div", "sudoku-controls classic-controls");
            for (let number = 1; number <= 9; number += 1) {
                numberControls.append(context.button(String(number), "classic-control", () => enter(number)));
            }
            numberControls.append(context.button("Borrar", "classic-control", () => enter(0)));
            context.controls.replaceChildren(numberControls);
        }

        function reset() {
            createPuzzle();
            context.status.textContent = "Completa las filas, columnas y bloques con cifras del 1 al 9.";
            render();
        }

        context.board.addEventListener("click", (event) => {
            const cell = event.target.closest("[data-cell]");
            if (!cell) return;
            selected = Number(cell.dataset.cell);
            context.status.textContent = puzzle[selected] ? "Esa cifra forma parte del reto." : "Elige una cifra para esta casilla.";
            render();
        });
        document.addEventListener("keydown", (event) => {
            if (/^[1-9]$/.test(event.key)) {
                enter(Number(event.key));
                return;
            }
            if (event.key === "Backspace" || event.key === "Delete") {
                enter(0);
                return;
            }
            if (selected < 0 || !event.key.startsWith("Arrow")) return;
            event.preventDefault();
            const row = Math.floor(selected / 9);
            const column = selected % 9;
            const nextRow = Math.max(0, Math.min(8, row + (event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0)));
            const nextColumn = Math.max(0, Math.min(8, column + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0)));
            selected = nextRow * 9 + nextColumn;
            render();
        });

        reset();
        return reset;
    }

    window.ClassicGames.register("sudoku", "Sudoku", setupSudoku);
})();
