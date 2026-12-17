"use strict";

(() => {
    const size = 12;
    const directions = [
        { row: -1, column: -1 }, { row: -1, column: 0 }, { row: -1, column: 1 },
        { row: 0, column: -1 }, { row: 0, column: 1 },
        { row: 1, column: -1 }, { row: 1, column: 0 }, { row: 1, column: 1 }
    ];
    const levels = [
        { name: "Animales", words: ["GATO", "PERRO", "ZORRO", "TIGRE", "OSO", "LOBO", "AVE", "PEZ"] },
        { name: "Naturaleza", words: ["LUNA", "SOL", "NUBE", "FLOR", "ARBOL", "ROCA", "AGUA", "VIENTO"] },
        { name: "Comida", words: ["PERA", "MANZANA", "UVA", "PAN", "QUESO", "ARROZ", "SOPA", "MIEL"] },
        { name: "En casa", words: ["CASA", "PUERTA", "MESA", "SILLA", "TECHO", "PLATO", "RELOJ", "SOFA"] },
        { name: "Viajes", words: ["MAPA", "BARCO", "TREN", "RUTA", "AVION", "MOCHILA", "ISLA", "NORTE"] },
        { name: "Colores", words: ["ROJO", "AZUL", "VERDE", "NEGRO", "BLANCO", "ORO", "GRIS", "ROSA"] },
        { name: "Deportes", words: ["FUTBOL", "TENIS", "REMO", "ATLETISMO", "GOL", "CANASTA", "EQUIPO", "PISTA"] },
        { name: "Música", words: ["PIANO", "GUITARRA", "CANTO", "NOTA", "RITMO", "FLAUTA", "BAILE", "VOZ"] },
        { name: "El espacio", words: ["PLANETA", "ESTRELLA", "COMETA", "ORBITA", "LUNA", "SATURNO", "COSMOS", "TIERRA"] },
        { name: "El mar", words: ["OLA", "MAR", "PEZ", "CONCHA", "ARENA", "DELFIN", "BARCO", "ISLA"] }
    ];
    const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
    const board = document.getElementById("wordSearchBoard");
    const list = document.getElementById("wordSearchList");
    const status = document.getElementById("wordSearchStatus");
    const resetButton = document.getElementById("wordSearchReset");
    const nextButton = document.getElementById("wordSearchNext");
    const levelSelect = document.getElementById("wordSearchLevel");
    let letters = [];
    let cells = [];
    let levelIndex = 0;
    let foundWords = new Set();
    let firstCell = null;

    if (!board || !list || !status || !resetButton || !nextButton || !levelSelect) return;

    levels.forEach((level, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = `Nivel ${index + 1} · ${level.name}`;
        levelSelect.append(option);
    });

    function buildLetters() {
        const grid = Array.from({ length: size }, () => Array(size).fill(""));
        const words = [...levels[levelIndex].words].sort((first, second) => second.length - first.length);
        words.forEach((word) => {
            const candidates = [];
            for (let row = 0; row < size; row += 1) {
                for (let column = 0; column < size; column += 1) {
                    directions.forEach(({ row: rowStep, column: columnStep }) => {
                        const endRow = row + rowStep * (word.length - 1);
                        const endColumn = column + columnStep * (word.length - 1);
                        if (endRow < 0 || endRow >= size || endColumn < 0 || endColumn >= size) return;
                        const path = Array.from({ length: word.length }, (_, index) => ({
                            row: row + rowStep * index,
                            column: column + columnStep * index
                        }));
                        if (path.some(({ row: pathRow, column: pathColumn }, index) =>
                            grid[pathRow][pathColumn] && grid[pathRow][pathColumn] !== word[index])) return;
                        candidates.push(path);
                    });
                }
            }
            if (!candidates.length) throw new Error(`No se pudo colocar la palabra ${word} en el nivel ${levelIndex + 1}.`);
            const path = candidates[Math.floor(Math.random() * candidates.length)];
            path.forEach(({ row, column }, index) => {
                grid[row][column] = word[index];
            });
        });
        grid.forEach((row) => row.forEach((letter, column) => {
            if (!letter) row[column] = alphabet[Math.floor(Math.random() * alphabet.length)];
        }));
        letters = grid;
    }

    function clearSelection() {
        firstCell = null;
        cells.flat().forEach((cell) => cell.removeAttribute("data-selected"));
    }

    function getPath(start, end) {
        const rowDelta = end.row - start.row;
        const columnDelta = end.column - start.column;
        const steps = Math.max(Math.abs(rowDelta), Math.abs(columnDelta));
        if (steps < 1 || (rowDelta !== 0 && columnDelta !== 0 && Math.abs(rowDelta) !== Math.abs(columnDelta))) return [];
        const rowStep = Math.sign(rowDelta);
        const columnStep = Math.sign(columnDelta);
        return Array.from({ length: steps + 1 }, (_, index) => ({
            row: start.row + rowStep * index,
            column: start.column + columnStep * index
        }));
    }

    function selectCell(row, column) {
        const cell = cells[row][column];
        if (!firstCell) {
            firstCell = { row, column };
            cell.dataset.selected = "true";
            status.textContent = "Selecciona la última letra de la palabra en línea recta.";
            return;
        }

        const path = getPath(firstCell, { row, column });
        const selectedWord = path.map(({ row: pathRow, column: pathColumn }) => letters[pathRow][pathColumn]).join("");
        const foundWord = levels[levelIndex].words.find((word) =>
            !foundWords.has(word) && (word === selectedWord || word === [...selectedWord].reverse().join("")));
        if (foundWord) {
            foundWords.add(foundWord);
            path.forEach(({ row: pathRow, column: pathColumn }) => {
                cells[pathRow][pathColumn].dataset.found = "true";
            });
            list.querySelector(`[data-word="${foundWord}"]`)?.setAttribute("data-found", "true");
            if (foundWords.size === levels[levelIndex].words.length) {
                nextButton.disabled = levelIndex === levels.length - 1;
                status.textContent = levelIndex === levels.length - 1
                    ? "¡Nivel completado! Has encontrado las palabras de los diez niveles."
                    : `¡Nivel ${levelIndex + 1} superado! Todas las palabras están encontradas.`;
            } else {
                status.textContent = `¡${foundWord} encontrada! Quedan ${levels[levelIndex].words.length - foundWords.size}.`;
            }
        } else {
            status.textContent = "No coincide con una palabra. Prueba otra línea recta.";
        }
        clearSelection();
        clearSelection();
    }

    function createBoard() {
        board.replaceChildren();
        board.style.setProperty("--word-search-size", size);
        board.setAttribute("aria-label", `Nivel ${levelIndex + 1}: cuadrícula de letras de ${size} por ${size}`);
        cells = [];
        for (let row = 0; row < size; row += 1) {
            const cellRow = [];
            for (let column = 0; column < size; column += 1) {
                const cell = document.createElement("button");
                cell.className = "word-search-cell";
                cell.type = "button";
                cell.setAttribute("role", "gridcell");
                cell.textContent = letters[row][column];
                cell.setAttribute("aria-label", `Fila ${row + 1}, columna ${column + 1}, letra ${letters[row][column]}`);
                cell.addEventListener("click", () => selectCell(row, column));
                board.append(cell);
                cellRow.push(cell);
            }
            cells.push(cellRow);
        }
    }

    function resetGame() {
        foundWords.clear();
        firstCell = null;
        nextButton.disabled = true;
        buildLetters();
        createBoard();
        list.querySelectorAll("[data-word]").forEach((item) => item.removeAttribute("data-found"));
        status.textContent = `Nivel ${levelIndex + 1}: encuentra las ${levels[levelIndex].words.length} palabras de ${levels[levelIndex].name}.`;
    }

    function loadLevel(index) {
        levelIndex = Math.max(0, Math.min(levels.length - 1, index));
        levelSelect.value = String(levelIndex);
        list.replaceChildren();
        levels[levelIndex].words.forEach((word) => {
            const item = document.createElement("li");
            item.dataset.word = word;
            item.textContent = word;
            list.append(item);
        });
        resetGame();
    }

    resetButton.addEventListener("click", resetGame);
    nextButton.addEventListener("click", () => {
        if (foundWords.size !== levels[levelIndex].words.length || levelIndex >= levels.length - 1) return;
        loadLevel(levelIndex + 1);
    });
    levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));
    loadLevel(0);
})();
