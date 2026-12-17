"use strict";

(() => {
    const storageKey = "arkas-theme";
    const themeLabels = {
        es: { light: "Tema claro", dark: "Tema oscuro", switchToLight: "Cambiar a tema claro", switchToDark: "Cambiar a tema oscuro" },
        en: { light: "Light theme", dark: "Dark theme", switchToLight: "Switch to light theme", switchToDark: "Switch to dark theme" },
        de: { light: "Helles Design", dark: "Dunkles Design", switchToLight: "Zum hellen Design wechseln", switchToDark: "Zum dunklen Design wechseln" },
        it: { light: "Tema chiaro", dark: "Tema scuro", switchToLight: "Passa al tema chiaro", switchToDark: "Passa al tema scuro" },
        fr: { light: "Thème clair", dark: "Thème sombre", switchToLight: "Passer au thème clair", switchToDark: "Passer au thème sombre" }
    };
    const buttons = [...document.querySelectorAll("[data-theme-toggle]")];
    let theme = "light";

    try {
        const savedTheme = window.localStorage.getItem(storageKey);
        if (savedTheme === "light" || savedTheme === "dark") theme = savedTheme;
    } catch (error) {
        console.warn("ARKAS theme preference could not be read from storage.", error);
    }

    function updateButtons() {
        const language = document.documentElement.lang;
        const labels = themeLabels[language] || themeLabels.es;
        const nextTheme = theme === "dark" ? "light" : "dark";
        buttons.forEach((button) => {
            const label = button.querySelector("[data-theme-label]");
            const icon = button.querySelector("[data-theme-icon]");
            if (label) label.textContent = labels[nextTheme];
            if (icon) icon.textContent = nextTheme === "dark" ? "☾" : "☀";
            button.setAttribute("aria-label", labels[nextTheme === "dark" ? "switchToDark" : "switchToLight"]);
            button.setAttribute("aria-pressed", String(theme === "dark"));
        });
    }

    function applyTheme(nextTheme, persist) {
        theme = nextTheme;
        document.documentElement.dataset.theme = theme;
        const themeColor = document.querySelector('meta[name="theme-color"]');
        if (themeColor) {
            themeColor.content = theme === "dark"
                ? (document.body.classList.contains("arcade-page") ? "#0d1210" : "#101512")
                : "#ffffff";
        }
        updateButtons();
        if (!persist) return;
        try {
            window.localStorage.setItem(storageKey, theme);
        } catch (error) {
            console.warn("ARKAS theme preference could not be saved.", error);
        }
    }

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            applyTheme(theme === "dark" ? "light" : "dark", true);
        });
    });

    window.addEventListener("arkas-language-change", updateButtons);
    window.addEventListener("storage", (event) => {
        if (event.key === storageKey && (event.newValue === "light" || event.newValue === "dark")) {
            applyTheme(event.newValue, false);
        }
    });

    applyTheme(theme, false);
})();
