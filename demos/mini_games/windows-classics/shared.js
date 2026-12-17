"use strict";

(() => {
    const registry = new Map();
    const board = document.getElementById("classicBoard");
    const status = document.getElementById("classicStatus");
    const controls = document.getElementById("classicControls");
    const title = document.getElementById("classicTitle");
    const newGameButton = document.getElementById("classicNewGame");
    let resetCurrentGame = () => {};

    function element(tagName, className = "", text = "") {
        const node = document.createElement(tagName);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function button(text, className = "", action = null) {
        const node = element("button", className, text);
        node.type = "button";
        if (action) node.addEventListener("click", action);
        return node;
    }

    function register(key, name, setup) {
        registry.set(key, { name, setup });
    }

    function start() {
        const key = new URLSearchParams(window.location.search).get("game");
        const game = registry.get(key);
        if (!game) {
            title.textContent = "Juego no disponible";
            status.textContent = "Selecciona un clásico desde Arkas Arcade.";
            return;
        }

        title.textContent = game.name;
        resetCurrentGame = game.setup({
            board,
            status,
            controls,
            element,
            button
        });
        if (typeof resetCurrentGame !== "function") {
            resetCurrentGame = () => {};
        }
    }

    newGameButton.addEventListener("click", () => resetCurrentGame());

    window.ClassicGames = { register, start };
})();
