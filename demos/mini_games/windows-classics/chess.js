"use strict";

(() => {
    const symbols = {
        white: { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙" },
        black: { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" }
    };
    const names = { K: "rey", Q: "dama", R: "torre", B: "alfil", N: "caballo", P: "peón" };
    const files = "abcdefgh";

    function initialPosition() {
        const board = Array.from({ length: 8 }, () => Array(8).fill(null));
        const backRank = ["R", "N", "B", "Q", "K", "B", "N", "R"];
        for (let column = 0; column < 8; column += 1) {
            board[0][column] = { type: backRank[column], color: "black", hasMoved: false };
            board[1][column] = { type: "P", color: "black", hasMoved: false };
            board[6][column] = { type: "P", color: "white", hasMoved: false };
            board[7][column] = { type: backRank[column], color: "white", hasMoved: false };
        }
        return board;
    }

    function copyPosition(position) {
        return position.map((row) => row.map((piece) => piece ? { ...piece } : null));
    }

    function inside(row, column) {
        return row >= 0 && row < 8 && column >= 0 && column < 8;
    }

    function isPathClear(position, fromRow, fromColumn, toRow, toColumn) {
        const rowStep = Math.sign(toRow - fromRow);
        const columnStep = Math.sign(toColumn - fromColumn);
        let row = fromRow + rowStep;
        let column = fromColumn + columnStep;
        while (row !== toRow || column !== toColumn) {
            if (position[row][column]) return false;
            row += rowStep;
            column += columnStep;
        }
        return true;
    }

    function isSquareAttacked(position, targetRow, targetColumn, attacker) {
        for (let row = 0; row < 8; row += 1) {
            for (let column = 0; column < 8; column += 1) {
                const piece = position[row][column];
                if (!piece || piece.color !== attacker) continue;
                const rowDifference = targetRow - row;
                const columnDifference = targetColumn - column;
                const absRow = Math.abs(rowDifference);
                const absColumn = Math.abs(columnDifference);
                if (piece.type === "P") {
                    const direction = attacker === "white" ? -1 : 1;
                    if (rowDifference === direction && absColumn === 1) return true;
                    continue;
                }
                if (piece.type === "N" && ((absRow === 2 && absColumn === 1) || (absRow === 1 && absColumn === 2))) return true;
                if (piece.type === "K" && Math.max(absRow, absColumn) === 1) return true;
                const diagonal = absRow === absColumn && absRow > 0;
                const straight = (rowDifference === 0) !== (columnDifference === 0);
                if ((piece.type === "B" && diagonal) || (piece.type === "R" && straight) ||
                    (piece.type === "Q" && (diagonal || straight))) {
                    if (isPathClear(position, row, column, targetRow, targetColumn)) return true;
                }
            }
        }
        return false;
    }

    function isKingInCheck(position, color) {
        let king = null;
        for (let row = 0; row < 8; row += 1) {
            for (let column = 0; column < 8; column += 1) {
                const piece = position[row][column];
                if (piece && piece.color === color && piece.type === "K") king = { row, column };
            }
        }
        return !king || isSquareAttacked(position, king.row, king.column, color === "white" ? "black" : "white");
    }

    function pseudoMoves(position, row, column) {
        const piece = position[row][column];
        if (!piece) return [];
        const moves = [];
        const addMove = (toRow, toColumn, extra = {}) => {
            if (!inside(toRow, toColumn)) return;
            const target = position[toRow][toColumn];
            if (target && (target.color === piece.color || target.type === "K")) return;
            moves.push({ row: toRow, column: toColumn, ...extra });
        };

        if (piece.type === "P") {
            const direction = piece.color === "white" ? -1 : 1;
            const startRow = piece.color === "white" ? 6 : 1;
            const nextRow = row + direction;
            if (inside(nextRow, column) && !position[nextRow][column]) {
                addMove(nextRow, column, { promotion: nextRow === 0 || nextRow === 7 });
                if (row === startRow && !position[row + direction * 2][column]) addMove(row + direction * 2, column);
            }
            for (const delta of [-1, 1]) {
                const targetColumn = column + delta;
                if (!inside(nextRow, targetColumn)) continue;
                const target = position[nextRow][targetColumn];
                if (target && target.color !== piece.color && target.type !== "K") {
                    addMove(nextRow, targetColumn, { promotion: nextRow === 0 || nextRow === 7 });
                }
            }
            return moves;
        }

        if (piece.type === "N") {
            [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr, dc]) => addMove(row + dr, column + dc));
            return moves;
        }

        const directions = [];
        if (piece.type === "B" || piece.type === "Q") directions.push([-1,-1],[-1,1],[1,-1],[1,1]);
        if (piece.type === "R" || piece.type === "Q") directions.push([-1,0],[1,0],[0,-1],[0,1]);
        if (piece.type === "K") {
            for (let rowStep = -1; rowStep <= 1; rowStep += 1) {
                for (let columnStep = -1; columnStep <= 1; columnStep += 1) {
                    if (rowStep || columnStep) addMove(row + rowStep, column + columnStep);
                }
            }
            if (!piece.hasMoved && !isKingInCheck(position, piece.color)) {
                const opponent = piece.color === "white" ? "black" : "white";
                for (const side of ["king", "queen"]) {
                    const rookColumn = side === "king" ? 7 : 0;
                    const rook = position[row][rookColumn];
                    if (!rook || rook.type !== "R" || rook.color !== piece.color || rook.hasMoved) continue;
                    const emptyColumns = side === "king" ? [5, 6] : [1, 2, 3];
                    if (emptyColumns.some((index) => position[row][index])) continue;
                    const transitColumn = side === "king" ? 5 : 3;
                    const landingColumn = side === "king" ? 6 : 2;
                    if (isSquareAttacked(position, row, transitColumn, opponent) || isSquareAttacked(position, row, landingColumn, opponent)) continue;
                    moves.push({ row, column: landingColumn, castle: side });
                }
            }
            return moves;
        }

        directions.forEach(([rowStep, columnStep]) => {
            let nextRow = row + rowStep;
            let nextColumn = column + columnStep;
            while (inside(nextRow, nextColumn)) {
                const target = position[nextRow][nextColumn];
                if (!target) {
                    moves.push({ row: nextRow, column: nextColumn });
                } else {
                    if (target.color !== piece.color && target.type !== "K") moves.push({ row: nextRow, column: nextColumn });
                    break;
                }
                nextRow += rowStep;
                nextColumn += columnStep;
            }
        });
        return moves;
    }

    function applyMove(position, fromRow, fromColumn, move) {
        const piece = position[fromRow][fromColumn];
        position[move.row][move.column] = piece;
        position[fromRow][fromColumn] = null;
        piece.hasMoved = true;
        if (move.castle) {
            const rookFrom = move.castle === "king" ? 7 : 0;
            const rookTo = move.castle === "king" ? 5 : 3;
            position[move.row][rookTo] = position[move.row][rookFrom];
            position[move.row][rookFrom] = null;
            position[move.row][rookTo].hasMoved = true;
        }
        if (move.promotion) position[move.row][move.column] = { type: "Q", color: piece.color, hasMoved: true };
    }

    function legalMoves(position, row, column) {
        const piece = position[row][column];
        if (!piece) return [];
        const opponent = piece.color === "white" ? "black" : "white";
        return pseudoMoves(position, row, column).filter((move) => {
            if (move.castle) {
                const transitColumn = move.castle === "king" ? 5 : 3;
                if (isSquareAttacked(position, row, transitColumn, opponent)) return false;
            }
            const next = copyPosition(position);
            applyMove(next, row, column, move);
            return !isKingInCheck(next, piece.color);
        });
    }

    function legalMovesForColor(position, color) {
        const moves = [];
        for (let row = 0; row < 8; row += 1) {
            for (let column = 0; column < 8; column += 1) {
                const piece = position[row][column];
                if (!piece || piece.color !== color) continue;
                legalMoves(position, row, column).forEach((move) => {
                    moves.push({ fromRow: row, fromColumn: column, ...move });
                });
            }
        }
        return moves;
    }

    const pieceValues = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

    function evaluatePosition(position) {
        let score = 0;
        for (let row = 0; row < 8; row += 1) {
            for (let column = 0; column < 8; column += 1) {
                const piece = position[row][column];
                if (!piece) continue;
                const perspective = piece.color === "black" ? 1 : -1;
                const centerDistance = Math.abs(row - 3.5) + Math.abs(column - 3.5);
                const centerBonus = ["N", "B"].includes(piece.type) ? (7 - centerDistance) * 5 : 0;
                const pawnAdvance = piece.type === "P" ? (piece.color === "black" ? row - 1 : 6 - row) * 3 : 0;
                score += perspective * (pieceValues[piece.type] + centerBonus + pawnAdvance);
            }
        }
        return score;
    }

    function movePriority(position, move) {
        const captured = position[move.row][move.column];
        return (captured ? pieceValues[captured.type] : 0) + (move.promotion ? pieceValues.Q : 0) + (move.castle ? 10 : 0);
    }

    function searchPosition(position, color, depth, alpha, beta, ply) {
        if (depth === 0) {
            if (isKingInCheck(position, color) && !legalMovesForColor(position, color).length) {
                return color === "black" ? -100000 + ply : 100000 - ply;
            }
            return evaluatePosition(position);
        }

        const moves = legalMovesForColor(position, color);
        if (!moves.length) {
            if (!isKingInCheck(position, color)) return 0;
            return color === "black" ? -100000 + ply : 100000 - ply;
        }
        moves.sort((first, second) => movePriority(position, second) - movePriority(position, first));

        const maximizing = color === "black";
        let best = maximizing ? -Infinity : Infinity;
        for (const move of moves) {
            const next = copyPosition(position);
            applyMove(next, move.fromRow, move.fromColumn, move);
            const nextColor = color === "black" ? "white" : "black";
            const score = searchPosition(next, nextColor, depth - 1, alpha, beta, ply + 1);
            best = maximizing ? Math.max(best, score) : Math.min(best, score);
            if (maximizing) alpha = Math.max(alpha, best);
            else beta = Math.min(beta, best);
            if (beta <= alpha) break;
        }
        return best;
    }

    function chooseComputerMove(position, difficulty) {
        const moves = legalMovesForColor(position, "black");
        if (!moves.length) return null;
        if (difficulty === "facil") return moves[Math.floor(Math.random() * moves.length)];

        const depth = { medio: 1, dificil: 2, experto: 3 }[difficulty] || 1;
        moves.sort((first, second) => movePriority(position, second) - movePriority(position, first));
        let bestScore = -Infinity;
        let bestMoves = [];
        for (const move of moves) {
            const next = copyPosition(position);
            applyMove(next, move.fromRow, move.fromColumn, move);
            const score = searchPosition(next, "white", depth - 1, -Infinity, Infinity, 1);
            if (score > bestScore) {
                bestScore = score;
                bestMoves = [move];
            } else if (score === bestScore) {
                bestMoves.push(move);
            }
        }
        return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    function setupChess(context) {
        let position;
        let turn;
        let selected;
        let selectedMoves;
        let difficulty = "medio";
        let pieceStyle = "classic";
        let gameOver = false;
        let cpuThinking = false;
        let gameVersion = 0;
        let cpuTimer = 0;
        let render;

        function allLegalMoves(color) {
            return legalMovesForColor(position, color);
        }

        const difficultySelect = context.element("select", "chess-difficulty");
        difficultySelect.id = "chessDifficulty";
        [
            ["facil", "Fácil"],
            ["medio", "Medio"],
            ["dificil", "Difícil"],
            ["experto", "Experto"]
        ].forEach(([value, label]) => {
            const option = context.element("option", "", label);
            option.value = value;
            difficultySelect.append(option);
        });
        difficultySelect.value = difficulty;
        difficultySelect.addEventListener("change", () => {
            difficulty = difficultySelect.value;
            if (turn === "black" && cpuThinking) context.status.textContent = `La CPU está pensando (${difficultySelect.selectedOptions[0].textContent.toLowerCase()}).`;
        });
        const difficultyLabel = context.element("label", "chess-difficulty-setting");
        difficultyLabel.htmlFor = difficultySelect.id;
        difficultyLabel.append(context.element("span", "", "Dificultad de la CPU"), difficultySelect);

        const pieceStyleSelect = context.element("select", "chess-piece-style");
        pieceStyleSelect.id = "chessPieceStyle";
        [
            ["classic", "Clásico"],
            ["outline", "Contorno"],
            ["neon", "Neón"]
        ].forEach(([value, label]) => {
            const option = context.element("option", "", label);
            option.value = value;
            pieceStyleSelect.append(option);
        });
        pieceStyleSelect.value = pieceStyle;
        pieceStyleSelect.addEventListener("change", () => {
            pieceStyle = pieceStyleSelect.value;
            const board = context.board.querySelector(".chess-board");
            if (board) board.dataset.pieceStyle = pieceStyle;
        });
        const pieceStyleLabel = context.element("label", "chess-piece-style-setting");
        pieceStyleLabel.htmlFor = pieceStyleSelect.id;
        pieceStyleLabel.append(context.element("span", "", "Estilo de las figuras"), pieceStyleSelect);

        function pieceRectAt(row, column) {
            const index = row * 8 + column;
            const piece = context.board.querySelector(`[data-square="${index}"] .chess-piece-white, [data-square="${index}"] .chess-piece-black`);
            return piece ? piece.getBoundingClientRect() : null;
        }

        function animatePiece(fromRect, row, column) {
            if (!fromRect || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            const index = row * 8 + column;
            const piece = context.board.querySelector(`[data-square="${index}"] .chess-piece-white, [data-square="${index}"] .chess-piece-black`);
            if (!piece) return;
            const destination = piece.getBoundingClientRect();
            const deltaX = fromRect.left - destination.left;
            const deltaY = fromRect.top - destination.top;
            if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return;
            piece.animate(
                [{ transform: `translate(${deltaX}px, ${deltaY}px)` }, { transform: "translate(0, 0)" }],
                { duration: 230, easing: "cubic-bezier(.2,.8,.2,1)" }
            );
        }

        function scheduleComputerMove() {
            cpuThinking = true;
            context.status.textContent = `La CPU está pensando (${difficultySelect.selectedOptions[0].textContent.toLowerCase()}).`;
            const version = gameVersion;
            cpuTimer = window.setTimeout(() => {
                if (version !== gameVersion || gameOver || turn !== "black") return;
                const move = chooseComputerMove(position, difficulty);
                cpuThinking = false;
                if (move) playMove({ row: move.fromRow, column: move.fromColumn }, move);
            }, 180);
        }

        function announceTurn() {
            const checked = isKingInCheck(position, turn);
            const possible = allLegalMoves(turn);
            if (!possible.length) {
                if (checked) {
                    context.status.textContent = `Jaque mate. Ganan las ${turn === "white" ? "negras" : "blancas"}.`;
                } else {
                    context.status.textContent = "Tablas por ahogado. No hay movimientos legales.";
                }
                gameOver = true;
                return false;
            }
            const player = turn === "white" ? "blancas" : "negras";
            context.status.textContent = turn === "white"
                ? `${checked ? "Jaque. " : ""}Tu turno con blancas contra la CPU.`
                : `${checked ? "Jaque. " : ""}Turno de la CPU con negras.`;
            return true;
        }

        function reset() {
            window.clearTimeout(cpuTimer);
            gameVersion += 1;
            gameOver = false;
            cpuThinking = false;
            position = initialPosition();
            turn = "white";
            selected = null;
            selectedMoves = [];
            context.status.textContent = "Juegas con blancas contra la CPU. Las promociones se convierten en dama.";
            render();
        }

        function playMove(from, move) {
            const movingPieceRect = pieceRectAt(from.row, from.column);
            const rookFromColumn = move.castle === "king" ? 7 : 0;
            const rookToColumn = move.castle === "king" ? 5 : 3;
            const rookPieceRect = move.castle ? pieceRectAt(from.row, rookFromColumn) : null;
            applyMove(position, from.row, from.column, move);
            turn = turn === "white" ? "black" : "white";
            selected = null;
            selectedMoves = [];
            announceTurn();
            render();
            animatePiece(movingPieceRect, move.row, move.column);
            if (move.castle) animatePiece(rookPieceRect, move.row, rookToColumn);
            if (!gameOver && turn === "black") scheduleComputerMove();
        }

        render = () => {
            const grid = context.element("div", "chess-board");
            grid.dataset.pieceStyle = pieceStyle;
            for (let row = 0; row < 8; row += 1) {
                for (let column = 0; column < 8; column += 1) {
                    const squareIndex = row * 8 + column;
                    const piece = position[row][column];
                    const move = selectedMoves.find((item) => item.row === row && item.column === column);
                    const classes = ["chess-square", (row + column) % 2 ? "chess-square-dark" : "chess-square-light"];
                    if (selected && selected.row === row && selected.column === column) classes.push("chess-square-selected");
                    if (move) classes.push(piece ? "chess-square-capture" : "chess-square-legal");
                    const square = context.button("", classes.join(" "));
                    square.dataset.square = String(squareIndex);
                    const name = piece ? `${piece.color === "white" ? "blanca" : "negra"} ${names[piece.type]}` : "vacía";
                    square.setAttribute("aria-label", `${files[column]}${8 - row}, ${name}`);
                    if (piece) {
                        const symbol = context.element("span", `chess-piece-${piece.color}`, symbols[piece.color][piece.type]);
                        symbol.dataset.piece = piece.type;
                        square.append(symbol);
                    }
                    if (column === 0 || row === 7) {
                        const coordinate = context.element("span", "chess-coordinates", column === 0 && row === 7 ? `${files[column]}${8-row}` : column === 0 ? String(8-row) : files[column]);
                        square.append(coordinate);
                    }
                    grid.append(square);
                }
            }
            grid.setAttribute("aria-label", "Tablero de ajedrez");
            context.board.replaceChildren(grid);
            context.controls.replaceChildren(difficultyLabel, pieceStyleLabel, context.element("span", "classic-note", "Juegas con blancas · la CPU juega con negras · promoción automática a dama"));
        };

        context.board.addEventListener("click", (event) => {
            if (gameOver || cpuThinking || turn !== "white") return;
            const square = event.target.closest("[data-square]");
            if (!square) return;
            const index = Number(square.dataset.square);
            const row = Math.floor(index / 8);
            const column = index % 8;
            const move = selectedMoves.find((item) => item.row === row && item.column === column);
            if (move) {
                playMove(selected, move);
                return;
            }
            const piece = position[row][column];
            if (piece && piece.color === turn) {
                selected = { row, column };
                selectedMoves = legalMoves(position, row, column);
                context.status.textContent = selectedMoves.length ? `Selecciona un movimiento legal para tu ${names[piece.type]}.` : "Esa pieza no tiene movimientos legales.";
            } else {
                selected = null;
                selectedMoves = [];
                context.status.textContent = "Selecciona una pieza del bando al que le toca jugar.";
            }
            render();
        });

        reset();
        return reset;
    }

    window.ClassicGames.register("chess", "Ajedrez", setupChess);
})();
