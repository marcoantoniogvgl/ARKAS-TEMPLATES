const seedCars = [
      { id: "car-1", make: "BMW", model: "X3", version: "xDrive20d M Sport", category: "SUV", year: 2022, km: 28400, price: 42900, state: "Ocasión", image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=85", extras: "Diésel · Automático · Techo panorámico · Navegador", description: "SUV premium con tracción total y un equilibrio excelente entre confort y dinamismo. Unidad revisada y con historial disponible." },
      { id: "car-2", make: "Mercedes-Benz", model: "Clase C", version: "C 220 d AMG Line", category: "Berlina", year: 2021, km: 35200, price: 36900, state: "Ocasión", image: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1000&q=85", extras: "Diésel · Automático · Cámara trasera · Asientos deportivos", description: "Berlina elegante y confortable con acabado AMG Line, tecnología actual y un interior cuidado." },
      { id: "car-3", make: "Porsche", model: "718 Cayman", version: "2.0 PDK", category: "Deportivo", year: 2020, km: 31800, price: 64900, state: "Ocasión", image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=85", extras: "Gasolina · PDK · Sport Chrono · Sensores de aparcamiento", description: "Deportivo de motor central que combina precisión, carácter y una experiencia de conducción única." },
      { id: "car-4", make: "Audi", model: "A3 Sportback", version: "35 TFSI S line", category: "Compacto", year: 2023, km: 12600, price: 31900, state: "Seminuevo", image: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1000&q=85", extras: "Gasolina · Automático · Virtual Cockpit · Apple CarPlay", description: "Compacto versátil con acabado deportivo, conectividad completa y pocos kilómetros." },
      { id: "car-5", make: "Volvo", model: "XC60", version: "B4 Momentum Pro", category: "SUV", year: 2022, km: 24900, price: 38900, state: "Ocasión", image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1000&q=85", extras: "Híbrido · Automático · Pilot Assist · Portón eléctrico", description: "SUV escandinavo espacioso, con gran atención a la seguridad y un interior muy confortable." },
      { id: "car-6", make: "Volkswagen", model: "Golf", version: "1.5 eTSI R-Line", category: "Compacto", year: 2024, km: 5400, price: 29900, state: "Seminuevo", image: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1000&q=85", extras: "Híbrido ligero · DSG · Faros LED · Asistente de carril", description: "Unidades recientes con equipamiento R-Line y tecnología de asistencia para cada trayecto." },
      { id: "car-7", make: "BMW", model: "Serie 3 Touring", version: "320d Touring Advantage", category: "Familiar", year: 2021, km: 41800, price: 34500, state: "Ocasión", image: "https://images.unsplash.com/photo-1556189250-72ba954cfc2b?auto=format&fit=crop&w=1000&q=85", extras: "Diésel · Automático · Navegador · Portón automático", description: "Familiar premium con espacio para el día a día y dinamismo para disfrutar de la carretera." },
      { id: "car-8", make: "Mercedes-Benz", model: "GLA", version: "200 Progressive", category: "SUV", year: 2023, km: 9800, price: 39900, state: "Seminuevo", image: "https://images.unsplash.com/photo-1617469767053-d3b523a0b982?auto=format&fit=crop&w=1000&q=85", extras: "Gasolina · Automático · MBUX · Cámara 360°", description: "SUV compacto de diseño actual, con posición de conducción elevada y tecnología intuitiva." }
    ];
    const storageKey = "arkas-motor-cars";
    const money = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
    const number = new Intl.NumberFormat("es-ES");
    const grid = document.getElementById("carGrid");
    const filters = ["searchInput", "categoryFilter", "yearFilter", "stateFilter", "sortFilter"].map(id => document.getElementById(id));
    let cars = loadCars();
    let toastTimer;

    function loadCars() {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved === null) return [...seedCars];
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) throw new Error("El inventario guardado no es una lista.");
        return [...seedCars, ...parsed.filter(car => car && typeof car.id === "string" && !seedCars.some(seed => seed.id === car.id))];
      } catch (error) {
        console.error("No se pudo cargar el inventario local:", error);
        return [...seedCars];
      }
    }

    function updateYearOptions() {
      const select = document.getElementById("yearFilter");
      const current = select.value;
      const years = [...new Set(cars.map(car => Number(car.year)).filter(Number.isFinite))].sort((a, b) => b - a);
      select.innerHTML = '<option value="">Todos los años</option>' + years.map(year => `<option value="${year}">${year}</option>`).join("");
      if (years.includes(Number(current))) select.value = current;
    }

    function escapeHTML(value) {
      return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
    }

    function filteredCars() {
      const query = document.getElementById("searchInput").value.trim().toLocaleLowerCase("es");
      const category = document.getElementById("categoryFilter").value;
      const year = document.getElementById("yearFilter").value;
      const state = document.getElementById("stateFilter").value;
      const sort = document.getElementById("sortFilter").value;
      const result = cars.filter(car => {
        const text = `${car.make} ${car.model} ${car.version} ${car.category} ${car.extras}`.toLocaleLowerCase("es");
        return (!query || text.includes(query)) && (!category || car.category === category) && (!year || Number(car.year) === Number(year)) && (!state || car.state === state);
      });
      if (sort === "price-low") result.sort((a, b) => a.price - b.price);
      if (sort === "price-high") result.sort((a, b) => b.price - a.price);
      if (sort === "year") result.sort((a, b) => b.year - a.year);
      return result;
    }

    function renderCars() {
      const visibleCars = filteredCars();
      document.getElementById("resultCount").textContent = visibleCars.length;
      if (!visibleCars.length) {
        grid.innerHTML = '<div class="empty-state"><strong>No encontramos coches con esos filtros.</strong>Prueba otra búsqueda o limpia los filtros.</div>';
        return;
      }
      grid.innerHTML = visibleCars.map(car => `
        <article class="car-card">
          <div class="car-photo">
            <img src="${escapeHTML(car.image)}" alt="${escapeHTML(`${car.make} ${car.model}`)}" loading="lazy" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=80'">
            <span class="badge ${car.state === "Ocasión" ? "used" : ""}">${escapeHTML(car.state)}</span>
          </div>
          <div class="car-content">
            <div class="car-category">${escapeHTML(car.category)}</div>
            <div class="car-title-row"><h3 class="car-title">${escapeHTML(car.make)} ${escapeHTML(car.model)}</h3><span class="car-price">${money.format(car.price)}</span></div>
            <p class="car-version">${escapeHTML(car.version)}</p>
            <div class="car-specs">
              <div class="spec"><strong>${number.format(car.km)} km</strong>Kilómetros</div>
              <div class="spec"><strong>${escapeHTML(car.year)}</strong>Año</div>
              <div class="spec"><strong>${escapeHTML(car.category)}</strong>Modelo</div>
            </div>
            <div class="car-footer"><span class="car-extras">${escapeHTML(car.extras)}</span><button class="details-button" type="button" data-car-id="${escapeHTML(car.id)}">Ver detalles <span aria-hidden="true">→</span></button></div>
          </div>
        </article>`).join("");
    }

    function openModal(id) {
      const modal = document.getElementById(id);
      modal.hidden = false;
      document.body.classList.add("modal-open");
      const firstButton = modal.querySelector("button");
      if (firstButton) firstButton.focus();
    }

    function closeModal(id) {
      document.getElementById(id).hidden = true;
      if ([...document.querySelectorAll(".modal-backdrop")].every(modal => modal.hidden)) document.body.classList.remove("modal-open");
    }

    function showCarDetails(id) {
      const car = cars.find(item => item.id === id);
      if (!car) return;
      document.getElementById("detailBody").innerHTML = `
        <img class="detail-image" src="${escapeHTML(car.image)}" alt="${escapeHTML(`${car.make} ${car.model}`)}">
        <div class="detail-content">
          <div class="detail-head"><div><div class="car-category">${escapeHTML(car.category)} · ${escapeHTML(car.state)}</div><h2 id="detailTitle">${escapeHTML(car.make)} ${escapeHTML(car.model)}</h2><p class="car-version">${escapeHTML(car.version)}</p></div><div class="detail-price">${money.format(car.price)}</div></div>
          <div class="detail-grid"><div>Kilómetros<strong>${number.format(car.km)} km</strong></div><div>Año<strong>${escapeHTML(car.year)}</strong></div><div>Estado<strong>${escapeHTML(car.state)}</strong></div></div>
          <p class="detail-description">${escapeHTML(car.description || "Vehículo revisado y listo para su próximo viaje. Consulta disponibilidad y condiciones con nuestro equipo.")}</p>
          <p class="detail-extras"><strong>Equipamiento y extras:</strong> ${escapeHTML(car.extras)}</p>
          <a class="button" href="mailto:hola@arkasmotor.es?subject=${encodeURIComponent(`Me interesa el ${car.make} ${car.model}`)}">Solicitar información <span aria-hidden="true">→</span></a>
        </div>`;
      openModal("detailBackdrop");
    }

    function showToast(message) {
      const toast = document.getElementById("toast");
      toast.textContent = message;
      toast.hidden = false;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => { toast.hidden = true; }, 3200);
    }

    filters.forEach(control => control.addEventListener("input", renderCars));
    document.getElementById("resetFilters").addEventListener("click", () => {
      document.getElementById("searchInput").value = "";
      document.getElementById("categoryFilter").value = "";
      document.getElementById("yearFilter").value = "";
      document.getElementById("stateFilter").value = "";
      document.getElementById("sortFilter").value = "featured";
      renderCars();
    });
    grid.addEventListener("click", event => {
      const button = event.target.closest("[data-car-id]");
      if (button) showCarDetails(button.dataset.carId);
    });
    document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => closeModal(button.dataset.close)));
    document.querySelectorAll(".modal-backdrop").forEach(backdrop => backdrop.addEventListener("click", event => {
      if (event.target === backdrop) closeModal(backdrop.id);
    }));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(modal => closeModal(modal.id));
    });
    document.getElementById("carForm").addEventListener("submit", event => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const car = {
        id: `custom-${Date.now()}`,
        make: data.get("make").trim(),
        model: data.get("model").trim(),
        version: data.get("version").trim(),
        category: data.get("category"),
        year: Number(data.get("year")),
        km: Number(data.get("km")),
        price: Number(data.get("price")),
        state: data.get("state"),
        image: data.get("image").trim(),
        extras: data.get("extras").trim(),
        description: data.get("extras").trim()
      };
      cars.push(car);
      try {
        localStorage.setItem(storageKey, JSON.stringify(cars.filter(item => item.id.startsWith("custom-"))));
      } catch (error) {
        cars.pop();
        console.error("No se pudo guardar el vehículo en este navegador:", error);
        showToast("No se pudo guardar. Comprueba el almacenamiento del navegador.");
        return;
      }
      updateYearOptions();
      renderCars();
      form.reset();
      closeModal("adminBackdrop");
      showToast("Vehículo añadido correctamente.");
    });
    document.getElementById("menuToggle").addEventListener("click", event => {
      const nav = document.getElementById("mainNav");
      const isOpen = nav.classList.toggle("open");
      event.currentTarget.setAttribute("aria-expanded", String(isOpen));
    });
    document.querySelectorAll("#mainNav a").forEach(link => link.addEventListener("click", () => {
      document.getElementById("mainNav").classList.remove("open");
      document.getElementById("menuToggle").setAttribute("aria-expanded", "false");
    }));
    document.getElementById("settingsToggle").addEventListener("click", event => {
      const panel = document.getElementById("settingsPanel");
      const isOpen = panel.hidden;
      panel.hidden = !isOpen;
      event.currentTarget.setAttribute("aria-expanded", String(isOpen));
    });
    document.getElementById("adminOpen").addEventListener("click", () => {
      document.getElementById("settingsPanel").hidden = true;
      document.getElementById("settingsToggle").setAttribute("aria-expanded", "false");
      openModal("adminBackdrop");
    });
    document.addEventListener("click", event => {
      const settings = document.querySelector(".settings-wrap");
      if (!settings.contains(event.target)) {
        document.getElementById("settingsPanel").hidden = true;
        document.getElementById("settingsToggle").setAttribute("aria-expanded", "false");
      }
    });

    updateYearOptions();
    renderCars();
    window.addEventListener("keydown", event => {
      if (event.altKey && event.key.toLowerCase() === "a") openModal("adminBackdrop");
    });
