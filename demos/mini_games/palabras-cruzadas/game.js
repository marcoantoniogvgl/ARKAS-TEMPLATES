"use strict";

(() => {
    const levels = [
        {
            name: "La casa",
            crossing: "MESA",
            rows: [
                { word: "CAMPO", clue: "Terreno amplio fuera de la ciudad.", crossIndex: 2 },
                { word: "NIEVE", clue: "Precipitación blanca y fría.", crossIndex: 2 },
                { word: "CASA", clue: "Lugar donde vivimos.", crossIndex: 2 },
                { word: "PLATO", clue: "Recipiente para servir comida.", crossIndex: 2 }
            ]
        },
        {
            name: "Noche clara",
            crossing: "LUNA",
            rows: [
                { word: "SOL", clue: "Estrella que ilumina el día.", crossIndex: 2 },
                { word: "UVA", clue: "Fruta pequeña que crece en racimos.", crossIndex: 0 },
                { word: "NIDO", clue: "Hogar que algunas aves hacen en los árboles.", crossIndex: 0 },
                { word: "CASA", clue: "Edificio destinado a vivienda.", crossIndex: 1 }
            ]
        },
        {
            name: "Animales",
            crossing: "GATO",
            rows: [
                { word: "LAGO", clue: "Masa de agua rodeada de tierra.", crossIndex: 2 },
                { word: "PLATO", clue: "Recipiente redondo para comer.", crossIndex: 2 },
                { word: "GATO", clue: "Felino doméstico que maúlla.", crossIndex: 2 },
                { word: "NOCHE", clue: "Periodo oscuro entre dos días.", crossIndex: 1 }
            ]
        },
        {
            name: "En la mesa",
            crossing: "PATO",
            rows: [
                { word: "MAPA", clue: "Dibujo que representa un territorio.", crossIndex: 2 },
                { word: "PLATO", clue: "Vajilla donde se sirve la comida.", crossIndex: 2 },
                { word: "GATO", clue: "Animal doméstico de bigotes.", crossIndex: 2 },
                { word: "LOBO", clue: "Canino salvaje que vive en manada.", crossIndex: 1 }
            ]
        },
        {
            name: "Naturaleza",
            crossing: "NUBE",
            rows: [
                { word: "LUNA", clue: "Satélite natural que vemos de noche.", crossIndex: 2 },
                { word: "UVA", clue: "Fruto del que se obtiene el vino.", crossIndex: 0 },
                { word: "BARCO", clue: "Vehículo que navega por el agua.", crossIndex: 0 },
                { word: "NIEVE", clue: "Agua congelada que cae en copos.", crossIndex: 2 }
            ]
        },
        {
            name: "En casa",
            crossing: "RISA",
            rows: [
                { word: "PERA", clue: "Fruta verde o amarilla con forma de campana.", crossIndex: 2 },
                { word: "PINO", clue: "Árbol con agujas y piñas.", crossIndex: 1 },
                { word: "CASA", clue: "Hogar donde vive una familia.", crossIndex: 2 },
                { word: "PLATO", clue: "Pieza de vajilla para la comida.", crossIndex: 2 }
            ]
        },
        {
            name: "En el campo",
            crossing: "CIMA",
            rows: [
                { word: "CHICO", clue: "Persona joven o de poca edad.", crossIndex: 0 },
                { word: "PINO", clue: "Árbol alto de hojas perennes.", crossIndex: 1 },
                { word: "CAMPO", clue: "Zona rural con cultivos y naturaleza.", crossIndex: 2 },
                { word: "CASA", clue: "Construcción que sirve de vivienda.", crossIndex: 1 }
            ]
        },
        {
            name: "Aventura",
            crossing: "PUMA",
            rows: [
                { word: "MAPA", clue: "Guía dibujada para orientarse.", crossIndex: 2 },
                { word: "UVA", clue: "Fruta que crece en racimos.", crossIndex: 0 },
                { word: "CAMPO", clue: "Terreno abierto fuera de la ciudad.", crossIndex: 2 },
                { word: "PLATO", clue: "Recipiente usado para servir alimentos.", crossIndex: 2 }
            ]
        },
        {
            name: "El jardín",
            crossing: "ROSA",
            rows: [
                { word: "PERA", clue: "Fruta dulce de pulpa jugosa.", crossIndex: 2 },
                { word: "LOBO", clue: "Animal salvaje parecido al perro.", crossIndex: 1 },
                { word: "CASA", clue: "Lugar donde vivimos.", crossIndex: 2 },
                { word: "PLATO", clue: "Recipiente para servir alimentos.", crossIndex: 2 }
            ]
        },
        {
            name: "El velero",
            crossing: "VELA",
            rows: [
                { word: "UVA", clue: "Fruta que se usa para hacer vino.", crossIndex: 1 },
                { word: "NIEVE", clue: "Capa blanca que cubre la montaña en invierno.", crossIndex: 2 },
                { word: "TALLO", clue: "Parte larga que sostiene una planta.", crossIndex: 2 },
                { word: "PLATO", clue: "Pieza de vajilla para comer.", crossIndex: 2 }
            ]
        }
    ];
    const board = document.getElementById("wordCrossBoard");
    const clues = document.getElementById("wordCrossClues");
    const status = document.getElementById("wordCrossStatus");
    const resetButton = document.getElementById("wordCrossReset");
    const nextButton = document.getElementById("wordCrossNext");
    const levelSelect = document.getElementById("wordCrossLevel");
    const crossColumn = 2;
    let cells = [];
    let starts = [];
    let activeRow = 0;
    let activeColumn = 0;
    let levelIndex = 0;
    let complete = false;

    if (!board || !clues || !status || !resetButton || !nextButton || !levelSelect) return;

    levels.forEach((level, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = `Nivel ${index + 1} · ${level.name}`;
        levelSelect.append(option);
    });

    function findInRow(row, column, direction) {
        let nextColumn = column + direction;
        while (nextColumn >= 0 && nextColumn < cells[row].length && !cells[row][nextColumn]) {
            nextColumn += direction;
        }
        return nextColumn >= 0 && nextColumn < cells[row].length ? nextColumn : column;
    }

    function focusCell(row, column) {
        if (!cells[row]) return;
        if (!cells[row][column]) {
            const available = cells[row].map((cell, index) => cell ? index : -1).filter((index) => index >= 0);
            if (!available.length) return;
            column = available.reduce((nearest, candidate) =>
                Math.abs(candidate - column) < Math.abs(nearest - column) ? candidate : nearest, available[0]);
        }
        activeRow = row;
        activeColumn = column;
        cells.flat().forEach((cell) => {
            if (cell) {
                const active = Number(cell.dataset.row) === row && Number(cell.dataset.column) === column;
                cell.tabIndex = active ? 0 : -1;
                cell.setAttribute("aria-current", String(active));
            }
        });
        cells[row][column].focus();
    }

    function checkWords() {
        const level = levels[levelIndex];
        const enteredRows = level.rows.map((row, rowIndex) =>
            [...row.word].map((_, index) => cells[rowIndex][starts[rowIndex] + index].textContent).join(""));
        if (enteredRows.every((word, index) => word === level.rows[index].word)) {
            const crossingWord = level.rows.map((_, rowIndex) => cells[rowIndex][crossColumn].textContent).join("");
            if (crossingWord === level.crossing) {
                complete = true;
                status.textContent = levelIndex === levels.length - 1
                    ? `¡Nivel ${levelIndex + 1} superado! Completaste los diez niveles.`
                    : `¡Nivel ${levelIndex + 1} superado! La palabra vertical es ${level.crossing}.`;
                nextButton.disabled = levelIndex === levels.length - 1;
                return;
            }
            status.textContent = "Las pistas horizontales están resueltas; revisa la columna resaltada.";
        }
    }

    function enterLetter(letter) {
        if (complete) return;
        const cell = cells[activeRow][activeColumn];
        cell.textContent = letter;
        cell.setAttribute("aria-label", `Fila ${activeRow + 1}, columna ${activeColumn + 1}, ${letter}`);
        const nextColumn = findInRow(activeRow, activeColumn, 1);
        if (nextColumn !== activeColumn) {
            focusCell(activeRow, nextColumn);
        } else if (activeRow < cells.length - 1) {
            focusCell(activeRow + 1, starts[activeRow + 1]);
        }
        checkWords();
    }

    function handleKeydown(event) {
        if (event.ctrlKey || event.metaKey || event.altKey || complete) return;
        if (!event.target.classList.contains("word-cross-cell")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            focusCell(activeRow, findInRow(activeRow, activeColumn, event.key === "ArrowRight" ? 1 : -1));
            return;
        }
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            const nextRow = Math.max(0, Math.min(cells.length - 1, activeRow + (event.key === "ArrowDown" ? 1 : -1)));
            focusCell(nextRow, activeColumn);
            return;
        }
        if (event.key === "Backspace") {
            event.preventDefault();
            const cell = cells[activeRow][activeColumn];
            if (cell.textContent) {
                cell.textContent = "";
                cell.setAttribute("aria-label", `Fila ${activeRow + 1}, columna ${activeColumn + 1}, vacía`);
            } else {
                focusCell(activeRow, findInRow(activeRow, activeColumn, -1));
            }
            return;
        }
        if (event.key === "Enter") {
            event.preventDefault();
            focusCell(Math.min(cells.length - 1, activeRow + 1), starts[Math.min(cells.length - 1, activeRow + 1)]);
            return;
        }
        if (/^[A-ZÑ]$/i.test(event.key)) {
            event.preventDefault();
            enterLetter(event.key.toLocaleUpperCase("es"));
        }
    }

    function resetGame() {
        complete = false;
        nextButton.disabled = true;
        cells.flat().forEach((cell) => {
            if (!cell) return;
            cell.textContent = "";
            cell.setAttribute("aria-label", `Fila ${Number(cell.dataset.row) + 1}, columna ${Number(cell.dataset.column) + 1}, vacía`);
        });
        status.textContent = `Nivel ${levelIndex + 1}: completa las cuatro palabras horizontales y descubre la palabra vertical.`;
        focusCell(0, starts[0]);
    }

    function loadLevel(index) {
        levelIndex = Math.max(0, Math.min(levels.length - 1, index));
        levelSelect.value = String(levelIndex);
        const level = levels[levelIndex];
        starts = level.rows.map((row, rowIndex) => {
            if (row.word[row.crossIndex] !== level.crossing[rowIndex]) {
                throw new Error(`La palabra ${row.word} no coincide con el cruce del nivel ${levelIndex + 1}.`);
            }
            return crossColumn - row.crossIndex;
        });
        const width = Math.max(...level.rows.map((row, rowIndex) => starts[rowIndex] + row.word.length));
        cells = level.rows.map((row) => Array(width).fill(null));
        board.replaceChildren();
        board.style.setProperty("--word-cross-width", width);
        level.rows.forEach((row, rowIndex) => {
            for (let column = 0; column < width; column += 1) {
                if (column >= starts[rowIndex] && column < starts[rowIndex] + row.word.length) {
                    const cell = document.createElement("button");
                    cell.className = "word-cross-cell";
                    cell.type = "button";
                    cell.setAttribute("role", "gridcell");
                    cell.dataset.row = String(rowIndex);
                    cell.dataset.column = String(column);
                    cell.setAttribute("aria-label", `Fila ${rowIndex + 1}, columna ${column + 1}, vacía`);
                    cell.setAttribute("aria-current", "false");
                    if (column === crossColumn) cell.dataset.crossing = "true";
                    cell.tabIndex = -1;
                    cell.addEventListener("click", () => focusCell(rowIndex, column));
                    board.append(cell);
                    cells[rowIndex][column] = cell;
                } else {
                    const block = document.createElement("span");
                    block.className = "word-cross-block";
                    block.setAttribute("aria-hidden", "true");
                    board.append(block);
                }
            }
        });
        clues.replaceChildren();
        level.rows.forEach((row, rowIndex) => {
            const item = document.createElement("li");
            const number = document.createElement("span");
            number.textContent = String(rowIndex + 1).padStart(2, "0");
            const clue = document.createElement("strong");
            clue.textContent = row.clue;
            const letters = document.createElement("em");
            letters.textContent = [...row.word].reverse().join("");
            letters.setAttribute("aria-label", "Letras desordenadas");
            item.append(number, clue, letters);
            clues.append(item);
        });
        board.setAttribute("aria-label", `Nivel ${levelIndex + 1}: ${level.name}`);
        resetGame();
    }

    resetButton.addEventListener("click", resetGame);
    nextButton.addEventListener("click", () => {
        if (!complete || levelIndex >= levels.length - 1) return;
        loadLevel(levelIndex + 1);
    });
    levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));
    document.addEventListener("keydown", handleKeydown);
    loadLevel(0);
})();
