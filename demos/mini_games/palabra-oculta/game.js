"use strict";

(() => {
    const answers = [
        "ARBOL", "BARCO", "CAMPO", "CANTO", "CARTA", "CERRO", "CLAVE", "COLOR",
        "COSTA", "DULCE", "FALDA", "FUEGO", "GATOS", "GRANO", "HIELO", "JUEGO",
        "LAPIZ", "LIBRO", "LLAVE", "LUCES", "MANGO", "METAL", "MONTE", "MUNDO",
        "NIEVE", "NOCHE", "NUBES", "PAPEL", "PERRO", "PIANO", "PLATO", "PLUMA",
        "QUESO", "RADIO", "RELOJ", "RIEGO", "RITMO", "SABOR", "SALTO", "SELVA",
        "SILLA", "SUELO", "TIGRE", "TORRE", "TRAZO", "VALOR", "VERDE", "VISTA",
        "VUELO", "ZORRO"
    ];
    const maxGuesses = 6;
    const wordLength = 5;
    const board = document.getElementById("wordleBoard");
    const keyboard = document.getElementById("wordleKeyboard");
    const status = document.getElementById("wordleStatus");
    const answerReveal = document.getElementById("wordleAnswer");
    const resetButton = document.getElementById("wordleReset");
    const rows = [];
    const keyButtons = new Map();
    let answer = "";
    let currentGuess = "";
    let currentRow = 0;
    let finished = false;

    if (!board || !keyboard || !status || !answerReveal || !resetButton) return;

    function createBoard() {
        for (let rowIndex = 0; rowIndex < maxGuesses; rowIndex += 1) {
            const row = document.createElement("div");
            row.className = "wordle-row";
            row.setAttribute("role", "row");
            const tiles = [];

            for (let column = 0; column < wordLength; column += 1) {
                const tile = document.createElement("div");
                tile.className = "wordle-tile";
                tile.setAttribute("role", "gridcell");
                tile.setAttribute("aria-label", "Vacía");
                row.append(tile);
                tiles.push(tile);
            }

            board.append(row);
            rows.push(tiles);
        }
    }

    function createKeyboard() {
        const layout = [
            ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
            ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ñ"],
            ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACKSPACE"]
        ];

        layout.forEach((letters) => {
            const row = document.createElement("div");
            row.className = "wordle-keyboard-row";
            letters.forEach((letter) => {
                const button = document.createElement("button");
                button.className = "wordle-key";
                button.type = "button";
                button.dataset.key = letter;
                button.textContent = letter === "BACKSPACE" ? "⌫" : letter;
                if (letter === "ENTER" || letter === "BACKSPACE") {
                    button.classList.add("wordle-key-wide");
                    button.setAttribute("aria-label", letter === "ENTER" ? "Enviar palabra" : "Borrar letra");
                } else {
                    keyButtons.set(letter, button);
                }
                row.append(button);
            });
            keyboard.append(row);
        });
    }

    function updateBoard() {
        rows[currentRow].forEach((tile, index) => {
            const letter = currentGuess[index] || "";
            tile.textContent = letter;
            tile.setAttribute("aria-label", letter || "Vacía");
            tile.classList.toggle("wordle-tile-filled", Boolean(letter));
        });
        board.setAttribute("aria-label", `Tablero de palabras: intento ${Math.min(currentRow + 1, maxGuesses)} de ${maxGuesses}`);
    }

    function enterLetter(letter) {
        if (finished || currentGuess.length >= wordLength) return;
        currentGuess += letter;
        updateBoard();
    }

    function deleteLetter() {
        if (finished || !currentGuess.length) return;
        currentGuess = currentGuess.slice(0, -1);
        updateBoard();
    }

    function colorKeyboard(guess, results) {
        guess.split("").forEach((letter, index) => {
            const button = keyButtons.get(letter);
            if (!button) return;
            const state = results[index];
            const currentState = button.dataset.state;
            const priority = { absent: 1, present: 2, correct: 3 };
            if (!currentState || priority[state] > priority[currentState]) {
                button.dataset.state = state;
            }
        });
    }

    function checkGuess() {
        if (finished) return;
        if (currentGuess.length !== wordLength) {
            status.textContent = "Necesitas escribir cinco letras antes de continuar.";
            return;
        }

        const guess = currentGuess;
        const results = Array(wordLength).fill("absent");
        const remaining = {};
        answer.split("").forEach((letter) => {
            remaining[letter] = (remaining[letter] || 0) + 1;
        });

        guess.split("").forEach((letter, index) => {
            if (letter === answer[index]) {
                results[index] = "correct";
                remaining[letter] -= 1;
            }
        });
        guess.split("").forEach((letter, index) => {
            if (results[index] === "correct" || !remaining[letter]) return;
            results[index] = "present";
            remaining[letter] -= 1;
        });

        rows[currentRow].forEach((tile, index) => {
            tile.dataset.state = results[index];
            tile.classList.add("wordle-tile-reveal");
            tile.style.setProperty("--reveal-delay", `${index * 110}ms`);
        });
        colorKeyboard(guess, results);
        currentRow += 1;
        currentGuess = "";
        board.setAttribute("aria-label", `Tablero de palabras: intento ${Math.min(currentRow + 1, maxGuesses)} de ${maxGuesses}`);

        if (guess === answer) {
            finished = true;
            status.textContent = currentRow === 1 ? "¡Increíble! La has encontrado al primer intento." : `¡Correcto! La palabra era ${answer}.`;
        } else if (currentRow === maxGuesses) {
            finished = true;
            status.textContent = "Se acabaron los intentos.";
            answerReveal.textContent = `La palabra era: ${answer}`;
            answerReveal.hidden = false;
        } else {
            status.textContent = `Intento ${currentRow} de ${maxGuesses}. ¡Sigue probando!`;
        }
    }

    function handleKey(key) {
        if (key === "ENTER") {
            checkGuess();
        } else if (key === "BACKSPACE" || key === "⌫") {
            deleteLetter();
        } else if (/^[A-ZÑ]$/i.test(key)) {
            enterLetter(key.toLocaleUpperCase("es"));
        }
    }

    function resetGame() {
        const previousAnswer = answer;
        do {
            answer = answers[Math.floor(Math.random() * answers.length)];
        } while (answers.length > 1 && answer === previousAnswer);
        currentGuess = "";
        currentRow = 0;
        finished = false;
        rows.forEach((tiles) => tiles.forEach((tile) => {
            tile.textContent = "";
            tile.removeAttribute("data-state");
            tile.classList.remove("wordle-tile-filled", "wordle-tile-reveal");
            tile.style.removeProperty("--reveal-delay");
            tile.setAttribute("aria-label", "Vacía");
        }));
        keyButtons.forEach((button) => {
            button.removeAttribute("data-state");
        });
        status.textContent = "Escribe una palabra de cinco letras y pulsa INTRO.";
        answerReveal.textContent = "";
        answerReveal.hidden = true;
        updateBoard();
    }

    createBoard();
    createKeyboard();
    keyboard.addEventListener("click", (event) => {
        const button = event.target.closest("[data-key]");
        if (button) handleKey(button.dataset.key);
    });
    document.addEventListener("keydown", (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === "Enter" || event.key === "Backspace") {
            event.preventDefault();
            handleKey(event.key === "Enter" ? "ENTER" : "BACKSPACE");
        } else if (/^[a-zñ]$/i.test(event.key)) {
            handleKey(event.key);
        }
    });
    resetButton.addEventListener("click", resetGame);
    resetGame();
})();
