"use strict";

(() => {
    const levels = [
        {
            name: "Rutas y viajes",
            across: { word: "CARRETERA", clue: "Vía por la que circulan los vehículos." },
            downs: [
                { word: "ECO", clue: "Sonido que vuelve después de rebotar." },
                { word: "ERA", clue: "Periodo de tiempo de gran duración." },
                { word: "PEZ", clue: "Animal acuático que respira por branquias." },
                { word: "LEE", clue: "Lo hace quien está leyendo." },
                { word: "PAN", clue: "Alimento horneado hecho con harina." }
            ]
        },
        {
            name: "Dulces",
            across: { word: "CARAMELOS", clue: "Dulces pequeños hechos de azúcar." },
            downs: [
                { word: "ECO", clue: "Repetición de un sonido." },
                { word: "ERA", clue: "Etapa o periodo histórico." },
                { word: "AMO", clue: "Quiero mucho; también, dueño." },
                { word: "ALA", clue: "Extremidad que permite volar a un ave." },
                { word: "OSO", clue: "Mamífero grande que vive en el bosque." }
            ]
        },
        {
            name: "Sorpresa",
            across: { word: "MARAVILLA", clue: "Algo extraordinario que causa admiración." },
            downs: [
                { word: "AMO", clue: "Quiero mucho; también, dueño." },
                { word: "ERA", clue: "Periodo de tiempo." },
                { word: "AVE", clue: "Animal con plumas y pico." },
                { word: "ALA", clue: "Parte del ave que usa para volar." },
                { word: "PAN", clue: "Alimento básico hecho de harina." }
            ]
        },
        {
            name: "Piedras preciosas",
            across: { word: "ESMERALDA", clue: "Gema verde muy apreciada." },
            downs: [
                { word: "PEZ", clue: "Animal que nada y respira bajo el agua." },
                { word: "AMO", clue: "Quiero mucho; también, dueño." },
                { word: "ERA", clue: "Periodo histórico." },
                { word: "ALA", clue: "Extremidad para volar." },
                { word: "MAR", clue: "Gran extensión de agua salada." }
            ]
        },
        {
            name: "Vida marina",
            across: { word: "CAMARONES", clue: "Pequeños crustáceos que viven en el agua." },
            downs: [
                { word: "ECO", clue: "Sonido reflejado que se vuelve a oír." },
                { word: "AMO", clue: "Quiero mucho; también, dueño." },
                { word: "ERA", clue: "Periodo de tiempo." },
                { word: "UNO", clue: "Número que va después del cero." },
                { word: "OSO", clue: "Mamífero grande de pelaje espeso." }
            ]
        },
        {
            name: "En el puerto",
            across: { word: "MARINEROS", clue: "Personas que trabajan y navegan en un barco." },
            downs: [
                { word: "AMO", clue: "Quiero mucho; también, dueño." },
                { word: "ERA", clue: "Etapa o periodo histórico." },
                { word: "UNO", clue: "Número que inicia la cuenta." },
                { word: "IRA", clue: "Enojo intenso." },
                { word: "OSO", clue: "Animal de gran tamaño que hiberna." }
            ]
        },
        {
            name: "El huerto",
            across: { word: "SEMILLERO", clue: "Lugar donde germinan las futuras plantas." },
            downs: [
                { word: "OSO", clue: "Mamífero grande y peludo." },
                { word: "AMO", clue: "Quiero mucho; también, dueño." },
                { word: "ALA", clue: "Parte de un ave que le permite volar." },
                { word: "PEZ", clue: "Animal acuático con aletas." },
                { word: "SOL", clue: "Estrella que ilumina la Tierra." }
            ]
        },
        {
            name: "Solo una vez",
            across: { word: "SOLAMENTE", clue: "Únicamente; sin incluir otra cosa." },
            downs: [
                { word: "OSO", clue: "Animal grande que puede vivir en los bosques." },
                { word: "ALA", clue: "Extremidad de un pájaro para volar." },
                { word: "AMO", clue: "Quiero mucho; también, dueño." },
                { word: "UNO", clue: "El primer número natural." },
                { word: "PEZ", clue: "Animal que vive y nada en el agua." }
            ]
        },
        {
            name: "Historia",
            across: { word: "CATEDRALES", clue: "Grandes iglesias que son sede de un obispo." },
            downs: [
                { word: "ECO", clue: "Repetición de un sonido." },
                { word: "ATA", clue: "Sujeta o amarra algo." },
                { word: "ODA", clue: "Poema que expresa admiración o entusiasmo." },
                { word: "MAR", clue: "Masa extensa de agua salada." },
                { word: "PEZ", clue: "Animal acuático con escamas y aletas." }
            ]
        },
        {
            name: "Las estaciones",
            across: { word: "CALENDARIO", clue: "Sistema que organiza los días, meses y años." },
            downs: [
                { word: "ECO", clue: "Sonido que se refleja y se repite." },
                { word: "ALA", clue: "Extremidad que ayuda a volar." },
                { word: "UNO", clue: "Número que precede al dos." },
                { word: "MAR", clue: "Agua salada que cubre parte del planeta." },
                { word: "FIN", clue: "Término o conclusión de algo." }
            ]
        }
    ];
    const board = document.getElementById("crosswordBoard");
    const acrossClue = document.getElementById("crosswordAcrossClue");
    const downClues = document.getElementById("crosswordDownClues");
    const status = document.getElementById("crosswordStatus");
    const resetButton = document.getElementById("crosswordReset");
    const nextButton = document.getElementById("crosswordNext");
    const directionButton = document.getElementById("crosswordDirection");
    const levelSelect = document.getElementById("crosswordLevel");
    let cells = [];
    let levelIndex = 0;
    let activeRow = 2;
    let activeColumn = 0;
    let direction = "across";
    let complete = false;

    if (!board || !acrossClue || !downClues || !status || !resetButton || !nextButton || !directionButton || !levelSelect) return;

    levels.forEach((level, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = `Nivel ${index + 1} · ${level.name}`;
        levelSelect.append(option);
    });

    function updateDirection() {
        directionButton.textContent = direction === "across" ? "Horizontal" : "Vertical";
        directionButton.setAttribute("aria-label", `Cambiar dirección; actual ${direction === "across" ? "horizontal" : "vertical"}`);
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
            if (!cell) return;
            const active = Number(cell.dataset.row) === row && Number(cell.dataset.column) === column;
            cell.tabIndex = active ? 0 : -1;
            cell.setAttribute("aria-current", String(active));
        });
        cells[row][column].focus();
    }

    function checkBoard() {
        const level = levels[levelIndex];
        const across = [...level.across.word].every((letter, column) => cells[2][column].textContent === letter);
        const down = level.downs.every((answer, index) => {
            const column = index * 2;
            return cells[1][column].textContent === answer.word[0]
                && cells[2][column].textContent === answer.word[1]
                && cells[3][column].textContent === answer.word[2];
        });
        if (across && down) {
            complete = true;
            direction = "down";
            updateDirection();
            nextButton.disabled = levelIndex === levels.length - 1;
            status.textContent = levelIndex === levels.length - 1
                ? "¡Crucigrama resuelto! Completaste los diez niveles."
                : `¡Nivel ${levelIndex + 1} superado! Todas las palabras encajan.`;
        }
    }

    function focusNext() {
        if (direction === "across") {
            if (activeColumn < levels[levelIndex].across.word.length - 1) {
                focusCell(2, activeColumn + 1);
                return;
            }
            direction = "down";
            updateDirection();
            focusCell(1, 0);
            return;
        }
        if (activeRow < 3) {
            focusCell(activeRow + 1, activeColumn);
            return;
        }
        const nextColumn = activeColumn + 2;
        if (nextColumn < levels[levelIndex].across.word.length) focusCell(1, nextColumn);
    }

    function enterLetter(letter) {
        if (complete) return;
        const cell = cells[activeRow][activeColumn];
        cell.textContent = letter;
        cell.setAttribute("aria-label", `Fila ${activeRow + 1}, columna ${activeColumn + 1}, ${letter}`);
        checkBoard();
        if (!complete) focusNext();
    }

    function toggleDirection() {
        if (direction === "across") {
            direction = "down";
            const column = Math.min(activeColumn - (activeColumn % 2), levels[levelIndex].across.word.length - 1);
            updateDirection();
            focusCell(1, Math.max(0, column));
        } else {
            direction = "across";
            updateDirection();
            focusCell(2, activeColumn);
        }
    }

    function handleKeydown(event) {
        if (event.ctrlKey || event.metaKey || event.altKey || complete) return;
        if (!event.target.classList.contains("crossword-cell")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            const step = event.key === "ArrowRight" ? 1 : -1;
            focusCell(activeRow, Math.max(0, Math.min(cells[activeRow].length - 1, activeColumn + step)));
            return;
        }
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            focusCell(Math.max(1, Math.min(3, activeRow + (event.key === "ArrowDown" ? 1 : -1))), activeColumn);
            return;
        }
        if (event.key === "Enter") {
            event.preventDefault();
            toggleDirection();
            return;
        }
        if (event.key === "Backspace") {
            event.preventDefault();
            const cell = cells[activeRow][activeColumn];
            cell.textContent = "";
            cell.setAttribute("aria-label", `Fila ${activeRow + 1}, columna ${activeColumn + 1}, vacía`);
            status.textContent = "Escribe las respuestas siguiendo las pistas y los cruces.";
            return;
        }
        if (/^[A-ZÑ]$/i.test(event.key)) {
            event.preventDefault();
            enterLetter(event.key.toLocaleUpperCase("es"));
        }
    }

    function resetGame() {
        complete = false;
        direction = "across";
        nextButton.disabled = true;
        cells.flat().forEach((cell) => {
            if (!cell) return;
            cell.textContent = "";
            cell.setAttribute("aria-label", `Fila ${Number(cell.dataset.row) + 1}, columna ${Number(cell.dataset.column) + 1}, vacía`);
        });
        updateDirection();
        status.textContent = `Nivel ${levelIndex + 1}: completa la palabra horizontal y las ${levels[levelIndex].downs.length} verticales.`;
        focusCell(2, 0);
    }

    function loadLevel(index) {
        levelIndex = Math.max(0, Math.min(levels.length - 1, index));
        levelSelect.value = String(levelIndex);
        const level = levels[levelIndex];
        const crossingColumns = level.downs.map((answer) => answer.word[1]);
        [...level.across.word].forEach((letter, index) => {
            if (index % 2 === 0 && letter !== crossingColumns[index / 2]) {
                throw new Error(`La palabra vertical no coincide con el cruce del nivel ${levelIndex + 1}.`);
            }
        });

        const width = level.across.word.length;
        cells = Array.from({ length: 5 }, () => Array(width).fill(null));
        board.replaceChildren();
        board.style.setProperty("--crossword-width", width);
        for (let row = 0; row < 5; row += 1) {
            for (let column = 0; column < width; column += 1) {
                const isAnswerCell = row === 2 || ((row === 1 || row === 3) && column % 2 === 0);
                if (!isAnswerCell) {
                    const block = document.createElement("span");
                    block.className = "crossword-block";
                    block.setAttribute("aria-hidden", "true");
                    board.append(block);
                    continue;
                }
                const cell = document.createElement("button");
                cell.className = "crossword-cell";
                cell.type = "button";
                cell.setAttribute("role", "gridcell");
                cell.dataset.row = String(row);
                cell.dataset.column = String(column);
                cell.tabIndex = -1;
                cell.setAttribute("aria-current", "false");
                cell.setAttribute("aria-label", `Fila ${row + 1}, columna ${column + 1}, vacía`);
                if (row === 2 && column % 2 === 0) cell.dataset.crossing = "true";
                cell.addEventListener("click", () => {
                    direction = row === 2 ? "across" : "down";
                    updateDirection();
                    focusCell(row, column);
                });
                board.append(cell);
                cells[row][column] = cell;
            }
        }

        acrossClue.textContent = `01. ${level.across.clue} (${width} letras)`;
        downClues.replaceChildren();
        level.downs.forEach((answer, index) => {
            const item = document.createElement("li");
            item.textContent = `${String(index + 1).padStart(2, "0")}. ${answer.clue}`;
            downClues.append(item);
        });
        board.setAttribute("aria-label", `Nivel ${levelIndex + 1}: ${level.name}`);
        resetGame();
    }

    resetButton.addEventListener("click", resetGame);
    directionButton.addEventListener("click", toggleDirection);
    nextButton.addEventListener("click", () => {
        if (!complete || levelIndex >= levels.length - 1) return;
        loadLevel(levelIndex + 1);
    });
    levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));
    document.addEventListener("keydown", handleKeydown);
    loadLevel(0);
})();
