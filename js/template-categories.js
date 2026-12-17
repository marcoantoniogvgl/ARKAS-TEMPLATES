"use strict";

(() => {
    const tabs = [...document.querySelectorAll("[data-template-filter]")];
    const grid = document.getElementById("templateGrid");
    const description = document.getElementById("templateCategoryDescription");
    if (!tabs.length || !grid || !description) return;

    const copy = {
        es: {
            labels: ["Negocios físicos y online", "Enseñanza, cursos y eventos", "Animaciones", "Mini juegos"],
            previews: [
                ["Merchandising", "Restaurante", "Gimnasio", "Concesionario"],
                ["Instituto", "Cursos online", "Eventos y conciertos", "Landing page"],
                ["Fondos animados"],
                ["Arkas Arcade"]
            ],
            tablistLabel: "Categorías de plantillas",
            filterOpen: "Filtrar plantillas",
            filterClose: "Ocultar filtros",
            showAll: "Todas las plantillas",
            allDescription: "Mostrando todas las plantillas.",
            showingTemplate: "Plantilla seleccionada:",
            descriptions: [
                "Plantillas para comercios, restaurantes, gimnasios y concesionarios.",
                "Diseños para centros educativos, cursos y páginas de eventos.",
                "Fondos animados e interactivos para tus proyectos.",
                "Veintisiete minijuegos interactivos para jugar desde el navegador."
            ],
            dealership: ["Automoción", "Concesionario", "Una base en rojo y negro para mostrar vehículos y servicios."],
            courses: ["Enseñanza", "Cursos online", "Una experiencia de aprendizaje online con cursos prácticos y flexibles."],
            comingSoon: "En preparación",
            games: ["Arcade", "Arkas Arcade", "Veintisiete minijuegos interactivos para jugar desde el navegador.", "COLECCIÓN", "27 juegos", "Explorar juegos"]
        },
        en: {
            labels: ["Physical & online businesses", "Teaching, courses & events", "Animations", "Mini games"],
            previews: [
                ["Merchandising", "Restaurant", "Gym", "Dealership"],
                ["Institute", "Online courses", "Events & concerts", "Landing page"],
                ["Animated backgrounds"],
                ["Arkas Arcade"]
            ],
            tablistLabel: "Template categories",
            filterOpen: "Filter templates",
            filterClose: "Hide filters",
            showAll: "All templates",
            allDescription: "Showing all templates.",
            showingTemplate: "Selected template:",
            descriptions: [
                "Website templates for shops, restaurants, gyms, and dealerships.",
                "Designs for schools, courses, and event pages.",
                "Animated, interactive backgrounds for your projects.",
                "Twenty-seven interactive mini games to play in your browser."
            ],
            dealership: ["Automotive", "Dealership", "A blank red and black layout for vehicles and services."],
            courses: ["Education", "Online courses", "A flexible online learning experience with practical courses."],
            comingSoon: "Coming soon",
            games: ["Arcade", "Arkas Arcade", "Twenty-seven interactive mini games to play in your browser.", "COLLECTION", "27 games", "Explore games"]
        },
        de: {
            labels: ["Geschäfte und Online-Shops", "Bildung, Kurse und Veranstaltungen", "Animationen", "Minispiele"],
            previews: [
                ["Merchandising", "Restaurant", "Fitnessstudio", "Autohaus"],
                ["Institut", "Online-Kurse", "Events & Konzerte", "Landingpage"],
                ["Animierte Hintergründe"],
                ["Arkas Arcade"]
            ],
            tablistLabel: "Vorlagenkategorien",
            filterOpen: "Vorlagen filtern",
            filterClose: "Filter ausblenden",
            showAll: "Alle Vorlagen",
            allDescription: "Alle Vorlagen werden angezeigt.",
            showingTemplate: "Ausgewählte Vorlage:",
            descriptions: [
                "Website-Vorlagen für Geschäfte, Restaurants, Fitnessstudios und Autohäuser.",
                "Designs für Bildungseinrichtungen, Kurse und Veranstaltungsseiten.",
                "Animierte, interaktive Hintergründe für deine Projekte.",
                "27 interaktive Minispiele für deinen Browser."
            ],
            dealership: ["Automobil", "Autohaus", "Eine leere Vorlage in Rot und Schwarz für Fahrzeuge und Services."],
            courses: ["Bildung", "Online-Kurse", "Flexibles Online-Lernen mit praxisnahen Kursen."],
            comingSoon: "In Vorbereitung",
            games: ["Arcade", "Arkas Arcade", "27 interaktive Minispiele für deinen Browser.", "SAMMLUNG", "27 Spiele", "Spiele entdecken"]
        },
        it: {
            labels: ["Attività fisiche e online", "Formazione, corsi ed eventi", "Animazioni", "Mini giochi"],
            previews: [
                ["Merchandising", "Ristorante", "Palestra", "Concessionaria"],
                ["Istituto", "Corsi online", "Eventi e concerti", "Landing page"],
                ["Sfondi animati"],
                ["Arkas Arcade"]
            ],
            tablistLabel: "Categorie di template",
            filterOpen: "Filtra i template",
            filterClose: "Nascondi i filtri",
            showAll: "Tutti i template",
            allDescription: "Sono mostrati tutti i template.",
            showingTemplate: "Template selezionato:",
            descriptions: [
                "Template per negozi, ristoranti, palestre e concessionarie.",
                "Design per istituti, corsi e pagine per eventi.",
                "Sfondi animati e interattivi per i tuoi progetti.",
                "Ventisette mini giochi interattivi da provare nel browser."
            ],
            dealership: ["Automotive", "Concessionaria", "Una base vuota in rosso e nero per presentare veicoli e servizi."],
            courses: ["Formazione", "Corsi online", "Un'esperienza di apprendimento online flessibile e pratica."],
            comingSoon: "In preparazione",
            games: ["Arcade", "Arkas Arcade", "Ventisette mini giochi interattivi da provare nel browser.", "RACCOLTA", "27 giochi", "Esplora i giochi"]
        },
        fr: {
            labels: ["Commerces physiques et en ligne", "Enseignement, cours et événements", "Animations", "Mini-jeux"],
            previews: [
                ["Produits dérivés", "Restaurant", "Salle de sport", "Concessionnaire"],
                ["Institut", "Cours en ligne", "Événements et concerts", "Page d’accueil"],
                ["Arrière-plans animés"],
                ["Arkas Arcade"]
            ],
            tablistLabel: "Catégories de modèles",
            filterOpen: "Filtrer les modèles",
            filterClose: "Masquer les filtres",
            showAll: "Tous les modèles",
            allDescription: "Tous les modèles sont affichés.",
            showingTemplate: "Modèle sélectionné :",
            descriptions: [
                "Modèles pour commerces, restaurants, salles de sport et concessionnaires.",
                "Des designs pour les établissements, les cours et les pages d’événements.",
                "Des arrière-plans animés et interactifs pour vos projets.",
                "Vingt-sept mini-jeux interactifs à découvrir dans votre navigateur."
            ],
            dealership: ["Automobile", "Concessionnaire", "Une base vierge rouge et noire pour présenter véhicules et services."],
            courses: ["Enseignement", "Cours en ligne", "Une expérience d’apprentissage en ligne, flexible et pratique."],
            comingSoon: "En préparation"
        }
    };

    const templates = new Map(
        [...grid.querySelectorAll(":scope > [data-template-category]")].map((element) => [element.id, element])
    );
    const allIds = [...templates.keys()];
    const orderedIds = window.arkasTemplateOrder.map((key) => `preview-${key}`);
    const categoryOrder = Object.fromEntries(
        [...new Set(orderedIds.map((id) => templates.get(id)?.dataset.templateCategory).filter(Boolean))]
            .map((category) => [
                category,
                orderedIds.filter((id) => templates.get(id)?.dataset.templateCategory === category)
            ])
    );
    const filterToggle = document.getElementById("templateFilterToggle");
    const filterLabel = filterToggle?.querySelector("[data-template-filter-label]");
    const categorySidebar = document.getElementById("templateCategorySidebar");
    const showAllButton = document.querySelector("[data-template-show-all]");
    const showAllOnOpenButtons = document.querySelectorAll("[data-template-show-all-on-open]");
    let activeTemplate = null;

    orderedIds.forEach((id, index) => {
        const number = templates.get(id)?.querySelector(".template-number");
        if (number) {
            number.textContent = String(index + 1).padStart(2, "0");
        }
    });

    function currentCopy() {
        const language = window.arkasI18n?.language || document.documentElement.lang || "es";
        return copy[language] || copy.es;
    }

    function updateLanguage() {
        const languageCopy = currentCopy();
        const filtersAreOpen = filterToggle?.getAttribute("aria-expanded") === "true";
        if (filterLabel) filterLabel.textContent = filtersAreOpen ? languageCopy.filterClose : languageCopy.filterOpen;
        if (showAllButton) showAllButton.textContent = languageCopy.showAll;
        document.querySelector(".template-category-selector")?.setAttribute("aria-label", languageCopy.tablistLabel);
        tabs.forEach((tab, index) => {
            const isExperiencesCategory = tab.dataset.templateFilter === "experiences";
            const label = isExperiencesCategory
                ? `${languageCopy.labels[2]} + ${languageCopy.labels[3]}`
                : languageCopy.labels[index] || copy.es.labels[index];
            tab.querySelector(".template-category-name").textContent = label;
            const options = tab.parentElement.querySelectorAll(".template-category-option");
            options.forEach((option) => {
                const optionIndex = Number(option.dataset.categoryOptionIndex);
                const previewGroups = isExperiencesCategory
                    ? [...languageCopy.previews[2], ...languageCopy.previews[3]]
                    : languageCopy.previews[index];
                const fallbackGroups = isExperiencesCategory
                    ? [...copy.es.previews[2], ...copy.es.previews[3]]
                    : copy.es.previews[index];
                option.textContent = previewGroups?.[optionIndex] || fallbackGroups[optionIndex];
            });
        });

        const localizedCardText = [
            ["#preview-concesionario [data-i18n='categoryDealership']", languageCopy.dealership[0]],
            ["#preview-concesionario [data-i18n='templateDealership']", languageCopy.dealership[1]],
            ["#preview-concesionario [data-i18n='descriptionDealership']", languageCopy.dealership[2]],
            ["#preview-cursos-online [data-i18n='categoryTeaching']", languageCopy.courses[0]],
            ["#preview-cursos-online [data-i18n='templateOnlineCourses']", languageCopy.courses[1]],
            ["#preview-cursos-online [data-i18n='descriptionOnlineCourses']", languageCopy.courses[2]]
        ];
        localizedCardText.forEach(([selector, text]) => {
            const element = document.querySelector(selector);
            if (element) element.textContent = text;
        });
        document.querySelectorAll("#preview-cursos-online .template-includes strong")
            .forEach((element) => { element.textContent = languageCopy.comingSoon; });

        const gameCard = document.getElementById("preview-mini-juegos");
        if (gameCard) {
            const gameFields = [
                [".preview-category", languageCopy.games[0]],
                [".template-details h3", languageCopy.games[1]],
                [".template-details p", languageCopy.games[2]],
                [".template-includes span", languageCopy.games[3]],
                [".template-includes strong", languageCopy.games[4]],
                [".template-actions .demo-link span", languageCopy.games[5]]
            ];
            gameFields.forEach(([selector, text]) => {
                const element = gameCard.querySelector(selector);
                if (element) element.textContent = text;
            });
        }

        const selectedTab = tabs.find((tab) => tab.getAttribute("aria-expanded") === "true");
        const selectedIndex = tabs.indexOf(selectedTab);
        const selectedCategory = selectedTab?.dataset.templateFilter;
        const categoryDescription = activeTemplate
            ? `${languageCopy.showingTemplate} ${templates.get(activeTemplate)?.querySelector(".template-details h3")?.textContent.trim() || ""}`
            : selectedIndex < 0
                ? languageCopy.allDescription
                : selectedCategory === "experiences"
                ? `${languageCopy.descriptions[2]} ${languageCopy.descriptions[3]}`
                    : languageCopy.descriptions[selectedIndex] || copy.es.descriptions[selectedIndex];
        description.textContent = categoryDescription;

    }

    function selectCategory(category, force = false) {
        const selectedTab = tabs.find((tab) => tab.dataset.templateFilter === category);
        if (!selectedTab) return;
        if (!force && selectedTab.getAttribute("aria-expanded") === "true" && !activeTemplate) return;
        activeTemplate = null;

        tabs.forEach((tab) => {
            const isSelected = tab === selectedTab;
            tab.classList.toggle("active", isSelected);
            tab.setAttribute("aria-expanded", String(isSelected));
            tab.parentElement.classList.toggle("active", isSelected);
        });

        const visibleIds = categoryOrder[category] || [];
        allIds.forEach((id) => {
            const template = templates.get(id);
            if (template) template.hidden = !visibleIds.includes(id);
        });
        document.querySelectorAll(".template-category-option").forEach((option) => option.setAttribute("aria-pressed", "false"));

        visibleIds.forEach((id) => {
            const template = templates.get(id);
            if (!template) return;
            grid.append(template);
            template.classList.remove("category-card-entering");
            void template.offsetWidth;
            template.classList.add("category-card-entering");
            template.addEventListener("animationend", () => template.classList.remove("category-card-entering"), { once: true });
        });

        updateLanguage();
    }

    function showAllTemplates() {
        activeTemplate = null;
        tabs.forEach((tab) => {
            tab.classList.remove("active");
            tab.setAttribute("aria-expanded", "false");
            tab.parentElement.classList.remove("active");
        });
        orderedIds.forEach((id) => {
            const template = templates.get(id);
            if (template) {
                template.hidden = false;
                grid.append(template);
            }
        });
        document.querySelectorAll(".template-category-option").forEach((option) => option.setAttribute("aria-pressed", "false"));
        updateLanguage();
    }

    function selectTemplate(id) {
        const template = templates.get(id);
        if (!template) return;
        const category = template.dataset.templateCategory;
        selectCategory(category, true);
        activeTemplate = id;
        allIds.forEach((templateId) => {
            const card = templates.get(templateId);
            if (card) card.hidden = templateId !== id;
        });
        document.querySelectorAll(".template-category-option").forEach((option) => {
            option.setAttribute("aria-pressed", String(option.dataset.templateTarget === id));
        });
        updateLanguage();
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        template.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
    }

    filterToggle?.addEventListener("click", () => {
        const isOpen = filterToggle.getAttribute("aria-expanded") !== "true";
        filterToggle.setAttribute("aria-expanded", String(isOpen));
        if (categorySidebar) categorySidebar.hidden = !isOpen;
        updateLanguage();
    });

    showAllButton?.addEventListener("click", showAllTemplates);
    showAllOnOpenButtons.forEach((button) => button.addEventListener("click", showAllTemplates));

    tabs.forEach((tab) => {
        tab.addEventListener("click", (event) => {
            selectCategory(tab.dataset.templateFilter);
            const bounds = tab.getBoundingClientRect();
            const ripple = document.createElement("span");
            ripple.className = "template-category-ripple";
            ripple.setAttribute("aria-hidden", "true");
            ripple.style.left = `${(event.detail ? event.clientX : bounds.left + bounds.width / 2) - bounds.left}px`;
            ripple.style.top = `${(event.detail ? event.clientY : bounds.top + bounds.height / 2) - bounds.top}px`;
            tab.append(ripple);
            ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
        });
    });

    document.querySelectorAll(".template-category-option").forEach((option) => {
        option.addEventListener("click", () => {
            const group = option.closest(".template-category-group");
            const categoryTab = group?.querySelector("[data-template-filter]");
            const target = document.getElementById(option.dataset.templateTarget);
            if (!categoryTab || !target) return;

            selectTemplate(target.id);
        });
    });

    window.addEventListener("arkas-language-change", updateLanguage);
    showAllTemplates();
})();
