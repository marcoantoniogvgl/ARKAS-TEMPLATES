"use strict";

(() => {
    const pictures = [
        {
            id: "heart",
            name: "Corazón",
            rows: [
                "111331133111",
                "113333333311",
                "133333333331",
                "333333333333",
                "333333333333",
                "133333333331",
                "113333333311",
                "111333333111",
                "111133331111",
                "111113311111",
                "111111111111",
                "111111111111"
            ]
        },
        {
            id: "house",
            name: "Casa",
            rows: [
                "111111333111",
                "111133333311",
                "111333333333",
                "113333333333",
                "112222222211",
                "112444224211",
                "112222222211",
                "112224422211",
                "112224422211",
                "112222222211",
                "111111111111",
                "111111111111"
            ]
        },
        {
            id: "flower",
            name: "Flor",
            rows: [
                "111133331111",
                "111333333111",
                "113333333311",
                "111333333111",
                "111133331111",
                "111112211111",
                "111112211111",
                "111114411111",
                "111114411111",
                "111144441111",
                "111144441111",
                "111111111111"
            ]
        },
        {
            id: "fish",
            name: "Pez",
            rows: [
                "111111111111",
                "111112111111",
                "111122211111",
                "112222223111",
                "122244222311",
                "122244222223",
                "122244222223",
                "112222223111",
                "111122211111",
                "111112111111",
                "111111111111",
                "111111111111"
            ]
        },
        {
            id: "rocket",
            name: "Cohete",
            rows: [
                "111111331111",
                "111111331111",
                "111112221111",
                "111122222111",
                "111122422111",
                "111122222111",
                "111122222111",
                "111112221111",
                "111113331111",
                "111133333111",
                "111111111111",
                "111111111111"
            ]
        }
    ];
    const colors = [
        { number: "1", name: "Azul", color: "#5272b5" },
        { number: "2", name: "Amarillo", color: "#f3c64f" },
        { number: "3", name: "Coral", color: "#e87962" },
        { number: "4", name: "Verde", color: "#58b987" }
    ];
    const board = document.getElementById("colorNumberBoard");
    const palette = document.getElementById("colorNumberPalette");
    const status = document.getElementById("colorNumberStatus");
    const resetButton = document.getElementById("colorNumberReset");
    const sizeSelect = document.getElementById("colorNumberSize");
    const pictureSelect = document.getElementById("colorNumberPicture");
    let selectedColor = "";
    let correctCount = 0;
    let size = 8;
    let isPainting = false;

    if (!board || !palette || !status || !resetButton || !sizeSelect || !pictureSelect) return;
    size = Number(sizeSelect.value);

    function updateStatus(message) {
        status.textContent = message || `Casillas coloreadas: ${correctCount} de ${size * size}.`;
    }

    function selectColor(color) {
        selectedColor = color.number;
        palette.querySelectorAll("[data-color-number]").forEach((button) => {
            button.setAttribute("aria-pressed", String(button.dataset.colorNumber === selectedColor));
        });
        updateStatus(`${color.name}: pinta las casillas marcadas con el número ${color.number}.`);
    }

    function paintCell(cell) {
        if (!selectedColor) {
            updateStatus("Elige primero un color de la paleta.");
            return;
        }
        const wasCorrect = cell.dataset.correct === "true";
        const isCorrect = selectedColor === cell.dataset.number;
        if (wasCorrect && !isCorrect) correctCount -= 1;
        if (!wasCorrect && isCorrect) correctCount += 1;

        cell.dataset.paint = selectedColor;
        cell.dataset.correct = String(isCorrect);
        cell.textContent = isCorrect ? "" : cell.dataset.number;
        cell.setAttribute("aria-label", `Fila ${cell.dataset.row}, columna ${cell.dataset.column}, ${isCorrect ? "coloreada" : `número ${cell.dataset.number}`}`);

        if (correctCount === size * size) {
            updateStatus(`¡${pictures.find((picture) => picture.id === pictureSelect.value).name} completo! Has coloreado todas las casillas.`);
        } else if (!isCorrect) {
            updateStatus(`Ese color no corresponde. Casillas coloreadas: ${correctCount} de ${size * size}.`);
        } else {
            updateStatus();
        }
    }

    function createPalette() {
        colors.forEach((color) => {
            const button = document.createElement("button");
            button.className = "color-number-swatch";
            button.type = "button";
            button.dataset.colorNumber = color.number;
            button.setAttribute("aria-pressed", "false");
            button.setAttribute("aria-label", `${color.number}: ${color.name}`);
            button.style.setProperty("--swatch-color", color.color);
            const sample = document.createElement("i");
            sample.setAttribute("aria-hidden", "true");
            sample.textContent = color.number;
            const label = document.createElement("span");
            label.textContent = color.name;
            button.append(sample, label);
            button.addEventListener("click", () => selectColor(color));
            palette.append(button);
        });
    }

    function createBoard() {
        const picture = pictures.find((item) => item.id === pictureSelect.value);
        const solution = Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, column) => {
            const sourceRow = Math.floor((row + 0.5) * picture.rows.length / size);
            const sourceColumn = Math.floor((column + 0.5) * picture.rows[0].length / size);
            return picture.rows[sourceRow][sourceColumn];
        }));
        board.replaceChildren();
        board.style.setProperty("--color-grid-size", size);
        board.setAttribute("aria-label", `Cuadrícula ${size} por ${size}: ${picture.name}`);
        solution.forEach((row, rowIndex) => {
            row.forEach((number, column) => {
                const cell = document.createElement("button");
                cell.className = "color-number-cell";
                cell.type = "button";
                cell.setAttribute("role", "gridcell");
                cell.dataset.number = number;
                cell.dataset.row = String(rowIndex + 1);
                cell.dataset.column = String(column + 1);
                cell.textContent = number;
                cell.setAttribute("aria-label", `Fila ${rowIndex + 1}, columna ${column + 1}, número ${number}`);
                cell.addEventListener("pointerdown", (event) => {
                    if (event.button !== 0) return;
                    isPainting = true;
                    paintCell(cell);
                });
                cell.addEventListener("pointerenter", () => {
                    if (isPainting) paintCell(cell);
                });
                cell.addEventListener("click", (event) => {
                    if (event.detail === 0) paintCell(cell);
                });
                board.append(cell);
            });
        });
        resetGame();
    }

    function resetGame() {
        isPainting = false;
        selectedColor = "";
        correctCount = 0;
        palette.querySelectorAll("[data-color-number]").forEach((button) => button.setAttribute("aria-pressed", "false"));
        board.querySelectorAll(".color-number-cell").forEach((cell) => {
            cell.removeAttribute("data-paint");
            cell.removeAttribute("data-correct");
            cell.textContent = cell.dataset.number;
            cell.setAttribute("aria-label", `Fila ${cell.dataset.row}, columna ${cell.dataset.column}, número ${cell.dataset.number}`);
        });
        status.textContent = `Selecciona un color y pinta las casillas. Dibujo: ${pictures.find((picture) => picture.id === pictureSelect.value).name}.`;
    }

    window.addEventListener("pointerup", () => {
        isPainting = false;
    });
    window.addEventListener("pointercancel", () => {
        isPainting = false;
    });
    sizeSelect.addEventListener("change", () => {
        size = Number(sizeSelect.value);
        createBoard();
    });
    pictureSelect.addEventListener("change", createBoard);
    resetButton.addEventListener("click", resetGame);

    createPalette();
    createBoard();
})();
