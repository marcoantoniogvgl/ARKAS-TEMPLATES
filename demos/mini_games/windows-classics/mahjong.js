"use strict";

(() => {
    const numberNames = ["uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
    const faces = [
        ...["Círculos", "Bambúes", "Diamantes"].flatMap((suit) => Array.from({ length: 9 }, (_, index) => ({
            name: `${suit}, ${numberNames[index]}`,
            family: `${suit}-${index + 1}`,
            suit,
            count: index + 1
        }))),
        ...["Nube", "Luna", "Sol", "Flor", "Hoja", "Ola", "Montaña", "Estrella", "Loto"].map((name, index) => ({
            name,
            family: `honor-${index}`,
            honor: index
        }))
    ];

    function tileArt(face) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 48 48");
        svg.setAttribute("aria-hidden", "true");
        const add = (tag, attributes) => {
            const shape = document.createElementNS("http://www.w3.org/2000/svg", tag);
            Object.entries(attributes).forEach(([key, value]) => shape.setAttribute(key, value));
            svg.append(shape);
            return shape;
        };
        const colors = face.suit === "Círculos" ? ["#b9433a", "#5273b5"]
            : face.suit === "Bambúes" ? ["#34734b", "#72a959"]
                : face.suit === "Diamantes" ? ["#6154a0", "#ca554c"]
                    : ["#bd493c", "#438260"];
        if (face.suit) {
            const positions = [[13, 13], [24, 13], [35, 13], [13, 24], [24, 24], [35, 24], [13, 35], [24, 35], [35, 35]];
            positions.slice(0, face.count).forEach(([x, y], index) => {
                const color = colors[index % colors.length];
                if (face.suit === "Círculos") {
                    add("circle", { cx: x, cy: y, r: 4.1, fill: color });
                    add("circle", { cx: x, cy: y, r: 1.5, fill: "#fff1ce" });
                } else if (face.suit === "Bambúes") {
                    add("rect", { x: x - 2, y: y - 5, width: 4, height: 10, rx: 2, fill: color, transform: `rotate(${index % 2 ? 35 : -35} ${x} ${y})` });
                    add("path", { d: `M${x - 3} ${y}h6`, stroke: "#fff1ce", "stroke-width": "1" });
                } else {
                    add("path", { d: `M${x} ${y - 5}l5 5-5 5-5-5z`, fill: color });
                    add("circle", { cx: x, cy: y, r: 1.3, fill: "#fff1ce" });
                }
            });
        } else {
            const index = face.honor;
            if (index === 0) {
                add("path", { d: "M9 28c-4-7 2-14 10-13 3-9 17-8 19 2 8 2 7 14-1 16H15c-3 0-5-2-6-5Z", fill: "none", stroke: "#5273b5", "stroke-width": "3", "stroke-linecap": "round" });
            } else if (index === 1) {
                add("circle", { cx: "20", cy: "22", r: "11", fill: "#6154a0" });
                add("circle", { cx: "26", cy: "18", r: "10", fill: "#fff1ce" });
            } else if (index === 2) {
                for (let ray = 0; ray < 12; ray += 1) add("path", { d: "M24 5v5", stroke: "#ca554c", "stroke-width": "2", transform: `rotate(${ray * 30} 24 24)` });
                add("circle", { cx: "24", cy: "24", r: "9", fill: "#f3c64f", stroke: "#bd493c", "stroke-width": "2" });
            } else if (index === 3 || index === 8) {
                const petals = index === 3 ? 5 : 8;
                for (let petal = 0; petal < petals; petal += 1) {
                    add("ellipse", { cx: "24", cy: index === 3 ? "13" : "11", rx: index === 3 ? "4" : "3", ry: index === 3 ? "9" : "7", fill: colors[petal % 2], transform: `rotate(${petal * 360 / petals} 24 24)` });
                }
                add("circle", { cx: "24", cy: "24", r: "4", fill: "#f3c64f" });
            } else if (index === 5) {
                add("path", { d: "M7 25q8-12 17 0t17 0M8 34q8-12 16 0t16 0", fill: "none", stroke: "#438260", "stroke-width": "3", "stroke-linecap": "round" });
            } else if (index === 6) {
                add("path", { d: "M6 38 18 18l7 10 7-14 10 24Z", fill: "#6154a0", stroke: "#fff1ce", "stroke-width": "2", "stroke-linejoin": "round" });
            } else if (index === 7) {
                add("path", { d: "m24 5 5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z", fill: "#f3c64f", stroke: "#bd493c", "stroke-width": "2", "stroke-linejoin": "round" });
            } else {
                add("path", { d: "M24 7C15 18 12 24 12 30a12 12 0 0 0 24 0C36 24 33 18 24 7Z", fill: "#438260" });
                add("path", { d: "M17 31q7-8 14-13M21 27l-1-7m5 3 6 1", fill: "none", stroke: "#fff1ce", "stroke-width": "2", "stroke-linecap": "round" });
            }
        }
        return svg;
    }

    function shuffle(values) {
        for (let index = values.length - 1; index > 0; index -= 1) {
            const swap = Math.floor(Math.random() * (index + 1));
            [values[index], values[swap]] = [values[swap], values[index]];
        }
        return values;
    }

    function setupMahjong(context) {
        let tiles = [];
        let selected = null;
        let removed = 0;
        let render;

        function createPositions() {
            const positions = [];
            for (let y = 0; y < 8; y += 1) {
                for (let x = 0; x < 12; x += 1) positions.push({ x, y, layer: 0 });
            }
            for (let y = 2; y < 6; y += 1) {
                for (let x = 2; x < 10; x += 1) positions.push({ x, y, layer: 1 });
            }
            for (let y = 3; y < 6; y += 1) {
                for (let x = 4; x < 8; x += 1) positions.push({ x, y, layer: 2 });
            }
            for (let y = 3; y < 5; y += 1) {
                for (let x = 5; x < 7; x += 1) positions.push({ x, y, layer: 3 });
            }
            return positions;
        }

        function reset() {
            const tileFaces = shuffle(faces.flatMap((face) => Array(4).fill(face)));
            tiles = createPositions().map((position, index) => ({
                ...position,
                id: index,
                face: tileFaces[index],
                removed: false
            }));
            selected = null;
            removed = 0;
            context.status.textContent = "Retira parejas iguales. Una ficha está libre si no la cubre otra y tiene un lado abierto.";
            render();
        }

        function isFree(tile) {
            if (tiles.some((other) => !other.removed && other.layer > tile.layer &&
                Math.abs(other.x - tile.x) < 1 && Math.abs(other.y - tile.y) < 1)) return false;
            const leftBlocked = tiles.some((other) => !other.removed && other.layer === tile.layer && other.y === tile.y && other.x === tile.x - 1);
            const rightBlocked = tiles.some((other) => !other.removed && other.layer === tile.layer && other.y === tile.y && other.x === tile.x + 1);
            return !leftBlocked || !rightBlocked;
        }

        function hasAvailablePair() {
            const available = tiles.filter((tile) => !tile.removed && isFree(tile));
            return available.some((tile, index) => available.slice(index + 1).some((other) => tile.face.family === other.face.family));
        }

        function selectTile(id) {
            const tile = tiles.find((item) => item.id === id);
            if (!tile || tile.removed) return;
            if (!isFree(tile)) {
                context.status.textContent = "Esa ficha está bloqueada por otra pieza.";
                return;
            }
            if (selected === null) {
                selected = tile.id;
                context.status.textContent = `Ficha seleccionada: ${tile.face.name}. Elige otra igual.`;
                render();
                return;
            }
            if (selected === tile.id) {
                selected = null;
                render();
                return;
            }

            const first = tiles.find((item) => item.id === selected);
            if (first.face.family === tile.face.family) {
                first.removed = true;
                tile.removed = true;
                removed += 2;
                selected = null;
                if (removed === tiles.length) {
                    context.status.textContent = "¡Tablero despejado! Has retirado las 72 parejas.";
                } else if (!hasAvailablePair()) {
                    context.status.textContent = `Pareja encontrada. Quedan ${tiles.length - removed} fichas; no hay más parejas libres. Puedes barajar o empezar otra partida.`;
                } else {
                    context.status.textContent = `Pareja encontrada. Quedan ${tiles.length - removed} fichas.`;
                }
            } else {
                selected = tile.id;
                context.status.textContent = "No coinciden. Elige una ficha del mismo tipo.";
            }
            render();
        }

        function reshuffle() {
            const remainingFaces = shuffle(tiles.filter((tile) => !tile.removed).map((tile) => tile.face));
            tiles.filter((tile) => !tile.removed).forEach((tile, index) => { tile.face = remainingFaces[index]; });
            selected = null;
            context.status.textContent = "Se han mezclado las fichas que quedan.";
            render();
        }

        render = () => {
            const layout = context.element("div", "mahjong-layout");
            layout.setAttribute("aria-label", `${tiles.length - removed} fichas restantes`);
            tiles.filter((tile) => !tile.removed).forEach((tile) => {
                const button = context.button("", `mahjong-tile${isFree(tile) ? " mahjong-tile-free" : " mahjong-tile-blocked"}${selected === tile.id ? " mahjong-tile-selected" : ""}`);
                button.append(tileArt(tile.face));
                button.dataset.tileId = String(tile.id);
                button.style.left = `calc(${tile.x * 8.15}% + ${tile.layer * 5}px)`;
                button.style.top = `calc(${tile.y * 12}% - ${tile.layer * 5}px)`;
                button.style.zIndex = String(tile.layer * 100 + tile.id);
                button.setAttribute("aria-label", `${tile.face.name}${isFree(tile) ? ", libre" : ", bloqueada"}`);
                layout.append(button);
            });
            context.board.replaceChildren(layout);
            context.controls.replaceChildren(context.button("Barajar fichas", "classic-control", reshuffle));
        };

        context.board.addEventListener("click", (event) => {
            const tile = event.target.closest("[data-tile-id]");
            if (tile) selectTile(Number(tile.dataset.tileId));
        });

        reset();
        return reset;
    }

    window.ClassicGames.register("mahjong", "Mahjong", setupMahjong);
})();
