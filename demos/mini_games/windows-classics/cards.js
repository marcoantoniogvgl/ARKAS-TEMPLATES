"use strict";

(() => {
    const suits = ["♠", "♥", "♣", "♦"];
    const ranks = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    const redSuits = new Set(["♥", "♦"]);
    const { register } = window.ClassicGames;

    function shuffled(cards) {
        for (let index = cards.length - 1; index > 0; index -= 1) {
            const swap = Math.floor(Math.random() * (index + 1));
            [cards[index], cards[swap]] = [cards[swap], cards[index]];
        }
        return cards;
    }

    function createDeck(deckCount = 1, allSpades = false) {
        const cards = [];
        for (let deck = 0; deck < deckCount; deck += 1) {
            for (const suit of allSpades ? ["♠"] : suits) {
                for (let rank = 1; rank <= 13; rank += 1) {
                    cards.push({
                        id: `${deck}-${suit}-${rank}`,
                        suit,
                        rank,
                        faceUp: false
                    });
                }
            }
        }
        return shuffled(cards);
    }

    function setCardFace(card, faceUp) {
        card.faceUp = faceUp;
    }

    function addCard(parent, card, data, { selected = false, offset = 0, compact = false } = {}) {
        const node = document.createElement("button");
        node.type = "button";
        node.className = `playing-card${card.faceUp && redSuits.has(card.suit) ? " playing-card-red" : ""}${card.faceUp ? "" : " playing-card-back"}${selected ? " playing-card-selected" : ""}${compact ? " playing-card-compact" : ""}`;
        node.setAttribute("aria-label", card.faceUp ? `${ranks[card.rank]} ${card.suit === "♠" ? "picas" : card.suit === "♥" ? "corazones" : card.suit === "♣" ? "tréboles" : "diamantes"}` : "Carta boca abajo");
        if (card.faceUp) {
            const corner = (position) => {
                const element = document.createElement("span");
                element.className = `playing-card-corner playing-card-corner-${position}`;
                const rank = document.createElement("span");
                rank.className = "playing-card-rank";
                rank.textContent = ranks[card.rank];
                const suit = document.createElement("span");
                suit.className = "playing-card-suit";
                suit.textContent = card.suit;
                element.append(rank, suit);
                return element;
            };
            const center = document.createElement("span");
            center.className = `playing-card-center${card.rank > 10 ? " playing-card-court" : card.rank >= 7 ? " playing-card-many-pips" : ""}`;
            if (card.rank > 10) {
                const court = card.rank === 11 ? "jack" : card.rank === 12 ? "queen" : "king";
                [false, true].forEach((mirrored) => {
                    const figure = document.createElement("span");
                    figure.className = `playing-card-court-figure playing-card-court-${court}${mirrored ? " playing-card-court-figure-mirrored" : ""}`;
                    figure.setAttribute("aria-hidden", "true");
                    ["hair", "face", "crown", "torso", "weapon", "badge", "feather", "beard"].forEach((detail) => {
                        const part = document.createElement("span");
                        part.className = `playing-card-court-part playing-card-court-${detail}`;
                        figure.append(part);
                    });
                    center.append(figure);
                });
            } else {
                for (let index = 0; index < card.rank; index += 1) {
                    const pip = document.createElement("span");
                    pip.className = "playing-card-pip";
                    pip.textContent = card.suit;
                    pip.setAttribute("aria-hidden", "true");
                    center.append(pip);
                }
            }
            node.append(corner("top"), center, corner("bottom"));
        } else {
            const back = document.createElement("span");
            back.className = "playing-card-back-art";
            back.setAttribute("aria-hidden", "true");
            node.append(back);
        }
        if (offset) node.style.top = `${offset}px`;
        Object.keys(data).forEach((key) => { node.dataset[key] = String(data[key]); });
        parent.append(node);
        return node;
    }

    function makePile(context, parent, label, dataset, card = null) {
        const pile = context.element("div", "card-pile");
        const slot = context.button(label, "card-slot");
        Object.keys(dataset).forEach((key) => { slot.dataset[key] = String(dataset[key]); });
        pile.append(slot);
        if (card) {
            const cardData = dataset.foundationTarget
                ? { ...dataset, cardSource: "foundation", suit: dataset.foundationTarget }
                : dataset;
            addCard(pile, card, cardData);
        }
        parent.append(pile);
        return pile;
    }

    function cardTable(context, layoutClass) {
        const game = context.element("div", `card-game ${layoutClass}`);
        const top = context.element("div", "card-top-row");
        const tableau = context.element("div", `tableau ${layoutClass === "card-game-freecell" ? "tableau-freecell" : layoutClass === "card-game-spider" ? "tableau-spider" : ""}`);
        game.append(top, tableau);
        context.board.replaceChildren(game);
        return { game, top, tableau };
    }

    function createColumns(container, count, className = "") {
        const columns = [];
        for (let index = 0; index < count; index += 1) {
            const column = document.createElement("div");
            column.className = `tableau-column ${className}`;
            column.dataset.columnTarget = String(index);
            container.append(column);
            columns.push(column);
        }
        return columns;
    }

    function canMoveToTableau(cards, targetColumn, validSequence, emptyRank, alternateColor = false) {
        if (!cards.length || !validSequence(cards)) return false;
        if (!targetColumn.length) return emptyRank === null || cards[0].rank === emptyRank;
        const top = targetColumn[targetColumn.length - 1];
        const colorsMatch = redSuits.has(top.suit) === redSuits.has(cards[0].suit);
        return top.faceUp && top.rank === cards[0].rank + 1 && (!alternateColor || !colorsMatch);
    }

    function setupKlondike(context) {
        let stock;
        let waste;
        let tableau;
        let foundations;
        let selected;
        let moves;
        let render;

        function reset() {
            const deck = createDeck();
            stock = deck;
            waste = [];
            tableau = Array.from({ length: 7 }, () => []);
            foundations = Object.fromEntries(suits.map((suit) => [suit, []]));
            selected = null;
            moves = 0;
            for (let column = 0; column < 7; column += 1) {
                for (let cardIndex = 0; cardIndex <= column; cardIndex += 1) {
                    const card = stock.pop();
                    setCardFace(card, cardIndex === column);
                    tableau[column].push(card);
                }
            }
            context.status.textContent = "Ordena por palo desde el As hasta el Rey. Alterna colores en las columnas.";
            render();
        }

        function selectedCards() {
            if (!selected) return [];
            if (selected.type === "waste") return waste.length ? [waste[waste.length - 1]] : [];
            if (selected.type === "foundation") {
                const pile = foundations[selected.suit];
                return pile.length ? [pile[pile.length - 1]] : [];
            }
            return tableau[selected.column].slice(selected.index);
        }

        function validSequence(cards) {
            if (!cards.length || cards.some((card) => !card.faceUp)) return false;
            for (let index = 1; index < cards.length; index += 1) {
                if (cards[index - 1].rank !== cards[index].rank + 1) return false;
                if (redSuits.has(cards[index - 1].suit) === redSuits.has(cards[index].suit)) return false;
            }
            return true;
        }

        function removeSelected() {
            const cards = selectedCards();
            if (selected.type === "waste") waste.pop();
            else if (selected.type === "foundation") foundations[selected.suit].pop();
            else tableau[selected.column].splice(selected.index);
            if (selected.type === "tableau") {
                const pile = tableau[selected.column];
                if (pile.length) setCardFace(pile[pile.length - 1], true);
            }
            return cards;
        }

        function moveToColumn(target) {
            if (!selected || (selected.type === "tableau" && selected.column === target)) return false;
            const cards = selectedCards();
            if (!canMoveToTableau(cards, tableau[target], validSequence, 13, true)) {
                context.status.textContent = "Solo puedes colocar una secuencia válida sobre una carta de color contrario y un rango superior.";
                return false;
            }
            tableau[target].push(...removeSelected());
            selected = null;
            moves += 1;
            context.status.textContent = `Movimiento ${moves}.`;
            render();
            return true;
        }

        function moveToFoundation(suit) {
            if (!selected || selectedCards().length !== 1) return false;
            const card = selectedCards()[0];
            const pile = foundations[suit];
            if (card.suit !== suit || card.rank !== (pile.length ? pile[pile.length - 1].rank + 1 : 1)) {
                context.status.textContent = "La base debe empezar con un As y continuar en orden por el mismo palo.";
                return false;
            }
            pile.push(removeSelected()[0]);
            selected = null;
            moves += 1;
            context.status.textContent = suits.every((symbol) => foundations[symbol].length === 13)
                ? `¡Solitario completado en ${moves} movimientos!`
                : `Movimiento ${moves}.`;
            render();
            return true;
        }

        function select(type, column = -1, index = -1, suit = "") {
            if (type === "tableau" && !tableau[column][index].faceUp) {
                if (index === tableau[column].length - 1) {
                    setCardFace(tableau[column][index], true);
                    selected = null;
                    moves += 1;
                    context.status.textContent = `Carta descubierta. Movimiento ${moves}.`;
                    render();
                }
                return;
            }
            if (type === "tableau" && !validSequence(tableau[column].slice(index))) {
                context.status.textContent = "Esa columna no forma una secuencia descendente alternando colores.";
                return;
            }
            selected = { type, column, index, suit };
            render();
        }

        function draw() {
            selected = null;
            if (stock.length) {
                const card = stock.pop();
                setCardFace(card, true);
                waste.push(card);
                moves += 1;
                context.status.textContent = `Carta robada. Movimiento ${moves}.`;
            } else if (waste.length) {
                stock = waste.reverse().map((card) => ({ ...card, faceUp: false }));
                waste = [];
                context.status.textContent = "Se ha reciclado el montón de descarte.";
            }
            render();
        }

        render = () => {
            const { top, tableau: tableauElement } = cardTable(context, "card-game-klondike");
            const left = context.element("div", "card-pile-group");
            const right = context.element("div", "card-pile-group");
            makePile(context, left, stock.length ? "Roba" : waste.length ? "↻" : "—", { stock: "true" });
            makePile(context, left, "Descarte", { wasteTarget: "true" }, waste[waste.length - 1]);
            suits.forEach((suit) => makePile(context, right, suit, { foundationTarget: suit }, foundations[suit][foundations[suit].length - 1]));
            top.classList.add("freecell-layout");
            top.append(left, right);
            const columns = createColumns(tableauElement, 7);
            tableau.forEach((pile, columnIndex) => {
                const columnElement = columns[columnIndex];
                columnElement.dataset.columnTarget = String(columnIndex);
                if (!pile.length) {
                    const slot = context.button("K", "card-slot");
                    columnElement.append(slot);
                }
                pile.forEach((card, index) => {
                    const isSelected = selected && selected.type === "tableau" && selected.column === columnIndex && index >= selected.index;
                    const offset = pile.slice(0, index).reduce((sum, item) => sum + (item.faceUp ? 23 : 15), 0);
                    addCard(columnElement, card, { cardSource: "tableau", column: columnIndex, index }, { selected: Boolean(isSelected), offset });
                });
            });
        };

        context.board.addEventListener("click", (event) => {
            const stockButton = event.target.closest("[data-stock]");
            if (stockButton) {
                draw();
                return;
            }
            const foundationTarget = event.target.closest("[data-foundation-target]");
            if (foundationTarget && selected && moveToFoundation(foundationTarget.dataset.foundationTarget)) return;
            const columnTarget = event.target.closest("[data-column-target]");
            if (columnTarget && selected && moveToColumn(Number(columnTarget.dataset.columnTarget))) return;
            const card = event.target.closest("[data-card-source]");
            if (card) {
                select(card.dataset.cardSource, Number(card.dataset.column), Number(card.dataset.index), card.dataset.suit);
                return;
            }
            const waste = event.target.closest("[data-waste-target]");
            if (waste && waste.querySelector(".playing-card")) select("waste");
        });

        reset();
        return reset;
    }

    function setupSpider(context) {
        let stock;
        let columns;
        let selected;
        let completed;
        let moves;
        let render;

        function reset() {
            stock = createDeck(8, true);
            columns = Array.from({ length: 10 }, () => []);
            selected = null;
            completed = 0;
            moves = 0;
            for (let column = 0; column < 10; column += 1) {
                const count = column < 4 ? 6 : 5;
                for (let index = 0; index < count; index += 1) {
                    const card = stock.pop();
                    setCardFace(card, index === count - 1);
                    columns[column].push(card);
                }
            }
            context.status.textContent = "Construye escaleras del Rey al As. Reparte diez cartas cuando te quedes sin movimientos.";
            render();
        }

        function selectedCards() {
            return selected ? columns[selected.column].slice(selected.index) : [];
        }

        function validSequence(cards) {
            return cards.length > 0 && cards.every((card, index) => card.faceUp && (!index || cards[index - 1].rank === card.rank + 1));
        }

        function finishRuns() {
            columns.forEach((pile) => {
                let foundRun = true;
                while (pile.length >= 13 && foundRun) {
                    const run = pile.slice(-13);
                    foundRun = run.every((card, index) => card.faceUp && card.rank === 13 - index);
                    if (foundRun) {
                        pile.splice(-13);
                        if (pile.length) setCardFace(pile[pile.length - 1], true);
                        completed += 1;
                    }
                }
            });
        }

        function moveToColumn(target) {
            if (!selected || selected.column === target) return false;
            const cards = selectedCards();
            if (!validSequence(cards) || (columns[target].length && columns[target][columns[target].length - 1].rank !== cards[0].rank + 1)) {
                context.status.textContent = "Spider solo permite bajar en orden descendente.";
                return false;
            }
            columns[target].push(...columns[selected.column].splice(selected.index));
            if (columns[selected.column].length) setCardFace(columns[selected.column][columns[selected.column].length - 1], true);
            selected = null;
            moves += 1;
            finishRuns();
            context.status.textContent = completed === 8 ? `¡Spider completado en ${moves} movimientos!` : `Movimiento ${moves}. Escaleras completas: ${completed}/8.`;
            render();
            return true;
        }

        function dealRow() {
            if (!stock.length) return;
            if (columns.some((pile) => !pile.length)) {
                context.status.textContent = "Ocupa todas las columnas vacías antes de repartir.";
                return;
            }
            columns.forEach((pile) => {
                const card = stock.pop();
                setCardFace(card, true);
                pile.push(card);
            });
            selected = null;
            moves += 1;
            finishRuns();
            context.status.textContent = `Reparto realizado. Movimiento ${moves}. Escaleras completas: ${completed}/8.`;
            render();
        }

        render = () => {
            const { top, tableau } = cardTable(context, "card-game-spider");
            const left = context.element("div", "card-pile-group");
            const right = context.element("div", "card-pile-group");
            makePile(context, left, stock.length ? "Repartir" : "Fin", { dealSpider: "true" });
            const completedLabel = context.element("span", "classic-pile-label", `Completadas ${completed}/8`);
            left.append(completedLabel);
            top.classList.add("freecell-layout");
            top.append(left, right);
            const pileColumns = createColumns(tableau, 10);
            columns.forEach((pile, columnIndex) => {
                const column = pileColumns[columnIndex];
                if (!pile.length) column.append(context.button("K", "card-slot"));
                pile.forEach((card, index) => {
                    const isSelected = selected && selected.column === columnIndex && index >= selected.index;
                    addCard(column, card, { cardSource: "spider", column: columnIndex, index }, { selected: Boolean(isSelected), offset: index * 17, compact: true });
                });
            });
        };

        context.board.addEventListener("click", (event) => {
            if (event.target.closest("[data-deal-spider]")) {
                dealRow();
                return;
            }
            const columnTarget = event.target.closest("[data-column-target]");
            if (columnTarget && selected && moveToColumn(Number(columnTarget.dataset.columnTarget))) return;
            const card = event.target.closest("[data-card-source]");
            if (!card || !card.classList.contains("playing-card")) return;
            const column = Number(card.dataset.column);
            const index = Number(card.dataset.index);
            const suffix = columns[column].slice(index);
            if (suffix.some((item) => !item.faceUp) || !validSequence(suffix)) {
                context.status.textContent = "Selecciona una secuencia boca arriba y descendente del mismo palo.";
                return;
            }
            selected = { column, index };
            render();
        });

        reset();
        return reset;
    }

    function setupFreeCell(context) {
        let columns;
        let freeCells;
        let foundations;
        let selected;
        let moves;
        let render;

        function reset() {
            const deck = createDeck();
            columns = Array.from({ length: 8 }, () => []);
            freeCells = Array(4).fill(null);
            foundations = Object.fromEntries(suits.map((suit) => [suit, []]));
            selected = null;
            moves = 0;
            deck.forEach((card, index) => {
                setCardFace(card, true);
                columns[index % 8].push(card);
            });
            context.status.textContent = "Ordena cada palo del As al Rey. Mueve cartas entre columnas alternando colores.";
            render();
        }

        function selectedCards() {
            if (!selected) return [];
            if (selected.type === "freecell") return freeCells[selected.index] ? [freeCells[selected.index]] : [];
            if (selected.type === "foundation") {
                const pile = foundations[selected.suit];
                return pile.length ? [pile[pile.length - 1]] : [];
            }
            return columns[selected.column].slice(selected.index);
        }

        function validSequence(cards) {
            if (!cards.length || cards.some((card) => !card.faceUp)) return false;
            for (let index = 1; index < cards.length; index += 1) {
                if (cards[index - 1].rank !== cards[index].rank + 1 || redSuits.has(cards[index - 1].suit) === redSuits.has(cards[index].suit)) return false;
            }
            return true;
        }

        function removeSelected() {
            if (selected.type === "freecell") {
                const card = freeCells[selected.index];
                freeCells[selected.index] = null;
                return [card];
            }
            if (selected.type === "foundation") return [foundations[selected.suit].pop()];
            return columns[selected.column].splice(selected.index);
        }

        function moveToColumn(target) {
            if (!selected || (selected.type === "tableau" && selected.column === target)) return false;
            const cards = selectedCards();
            const emptyColumns = columns.filter((pile) => !pile.length).length - (!columns[target].length ? 1 : 0);
            const capacity = (freeCells.filter((cell) => !cell).length + 1) * Math.pow(2, Math.max(0, emptyColumns));
            if (cards.length > capacity || !canMoveToTableau(cards, columns[target], validSequence, null, true)) {
                context.status.textContent = "Ese movimiento supera las celdas libres o no alterna colores en orden descendente.";
                return false;
            }
            columns[target].push(...removeSelected());
            selected = null;
            moves += 1;
            context.status.textContent = `Movimiento ${moves}.`;
            render();
            return true;
        }

        function moveToFreeCell(index) {
            if (!selected || freeCells[index] || selectedCards().length !== 1) return false;
            freeCells[index] = removeSelected()[0];
            selected = null;
            moves += 1;
            context.status.textContent = `Carta guardada en una celda libre. Movimiento ${moves}.`;
            render();
            return true;
        }

        function moveToFoundation(suit) {
            if (!selected || selectedCards().length !== 1) return false;
            const card = selectedCards()[0];
            const pile = foundations[suit];
            if (card.suit !== suit || card.rank !== (pile.length ? pile[pile.length - 1].rank + 1 : 1)) {
                context.status.textContent = "La base debe comenzar con un As y seguir por palo.";
                return false;
            }
            pile.push(removeSelected()[0]);
            selected = null;
            moves += 1;
            context.status.textContent = suits.every((symbol) => foundations[symbol].length === 13)
                ? `¡FreeCell completado en ${moves} movimientos!`
                : `Movimiento ${moves}.`;
            render();
            return true;
        }

        render = () => {
            const { top, tableau } = cardTable(context, "card-game-freecell");
            const left = context.element("div", "card-pile-group");
            const right = context.element("div", "card-pile-group");
            const cells = context.element("div", "freecell-area");
            freeCells.forEach((card, index) => {
                const slot = context.element("div", "card-pile");
                slot.dataset.freecellTarget = String(index);
                slot.append(context.button("Libre", "card-slot"));
                if (card) addCard(slot, card, { cardSource: "freecell", index });
                cells.append(slot);
            });
            left.append(cells);
            suits.forEach((suit) => makePile(context, right, suit, { foundationTarget: suit }, foundations[suit][foundations[suit].length - 1]));
            top.classList.add("freecell-layout");
            top.append(left, right);
            const pileColumns = createColumns(tableau, 8);
            columns.forEach((pile, columnIndex) => {
                const column = pileColumns[columnIndex];
                if (!pile.length) column.append(context.button("K", "card-slot"));
                pile.forEach((card, index) => {
                    const isSelected = selected && selected.type === "tableau" && selected.column === columnIndex && index >= selected.index;
                    addCard(column, card, { cardSource: "tableau", column: columnIndex, index }, { selected: Boolean(isSelected), offset: index * 24 });
                });
            });
        };

        context.board.addEventListener("click", (event) => {
            const foundationTarget = event.target.closest("[data-foundation-target]");
            if (foundationTarget && selected && moveToFoundation(foundationTarget.dataset.foundationTarget)) return;
            const freeCellTarget = event.target.closest("[data-freecell-target]");
            if (freeCellTarget && selected && moveToFreeCell(Number(freeCellTarget.dataset.freecellTarget))) return;
            const columnTarget = event.target.closest("[data-column-target]");
            if (columnTarget && selected && moveToColumn(Number(columnTarget.dataset.columnTarget))) return;
            const card = event.target.closest("[data-card-source]");
            if (card && card.classList.contains("playing-card")) {
                if (card.dataset.cardSource === "freecell") selected = { type: "freecell", index: Number(card.dataset.index) };
                else if (card.dataset.cardSource === "foundation") selected = { type: "foundation", suit: card.dataset.suit };
                else {
                    const column = Number(card.dataset.column);
                    const index = Number(card.dataset.index);
                    if (!validSequence(columns[column].slice(index))) {
                        context.status.textContent = "La secuencia debe bajar alternando colores.";
                        return;
                    }
                    selected = { type: "tableau", column, index };
                }
                render();
            }
        });

        reset();
        return reset;
    }

    register("klondike", "Solitario", setupKlondike);
})();
