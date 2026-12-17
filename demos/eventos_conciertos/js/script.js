/* ==========================================================================
   ARKAS Live — interacciones
   --------------------------------------------------------------------------
   Los datos de cada concierto se leen de los atributos data-* del HTML, de
   modo que la página funciona sin JavaScript y este archivo solo la mejora:

   - Menú móvil accesible y cabecera al hacer scroll
   - Evento destacado y cuenta atrás (siempre el próximo concierto)
   - Filtros de agenda: búsqueda, ciudad, estilo y disponibilidad
   - Estados de venta y conciertos ya celebrados
   - Solicitud de entradas con importe estimado y lista de espera
   - Formulario de contacto y newsletter
   - Añadir al calendario (.ics), compartir y copiar email
   - Datos estructurados schema.org (MusicEvent) para buscadores
   ========================================================================== */
(() => {
  "use strict";

  /* ---------------------------------------------------------------------- */
  /* Utilidades                                                             */
  /* ---------------------------------------------------------------------- */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const EMAIL = document.body.dataset.contactEmail || "";
  const NEWSLETTER_ENDPOINT = document.body.dataset.newsletterEndpoint || "";
  const TZ = "Europe/Madrid";
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* sin almacenamiento */ } }
  };

  const fmt = {
    long: new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ }),
    short: new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: TZ }),
    poster: new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: TZ }),
    time: new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: TZ }),
    money: new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" })
  };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const normalize = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  /* ---------------------------------------------------------------------- */
  /* Datos de los conciertos                                                */
  /* ---------------------------------------------------------------------- */

  const STATUS_LABEL = { available: "Disponible", low: "Últimas entradas", soldout: "Agotado", past: "Celebrado" };

  const events = $$("[data-event]").map((el) => {
    const d = el.dataset;
    const ev = {
      el,
      id: d.id,
      title: d.title,
      subtitle: d.subtitle || "",
      genre: d.genre,
      genreLabel: d.genreLabel || d.genre,
      poster: d.poster,
      venue: d.venue,
      city: d.city,
      age: Number(d.age) || 0,
      doors: d.doors ? new Date(d.doors) : null,
      start: new Date(d.start),
      end: d.end ? new Date(d.end) : null,
      price: Number(d.price) || 0,
      status: d.status || "available"
    };
    ev.finish = ev.end || new Date(ev.start.getTime() + 3 * 3600e3);
    return ev;
  }).filter((ev) => !Number.isNaN(ev.start.getTime()));

  const isPast = (ev) => ev.finish.getTime() < Date.now();
  const canBuy = (ev) => !isPast(ev) && ev.status !== "soldout";
  const byId = (id) => events.find((ev) => ev.id === id);
  const ageLabel = (ev) => (ev.age ? `Edad mínima: ${ev.age} años` : "Todos los públicos");
  const timeLabel = (ev) => (ev.doors ? `Apertura de puertas ${fmt.time.format(ev.doors)} · Inicio ${fmt.time.format(ev.start)}` : `Inicio ${fmt.time.format(ev.start)}`);
  const describe = (ev) => `${cap(fmt.long.format(ev.start))} · ${ev.venue}, ${ev.city}`;
  const upcoming = () => events.filter((ev) => !isPast(ev)).sort((a, b) => a.start - b.start);

  /* ---------------------------------------------------------------------- */
  /* Notificaciones                                                         */
  /* ---------------------------------------------------------------------- */

  const toastRegion = $(".toast-region");
  function toast(message, ms = 3500) {
    if (!toastRegion) return;
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = message;
    toastRegion.appendChild(t);
    setTimeout(() => {
      t.classList.add("is-leaving");
      setTimeout(() => t.remove(), 300);
    }, ms);
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Aviso superior                                                         */
  /* ---------------------------------------------------------------------- */

  const notice = $("#notice");
  const NOTICE_KEY = "arkas-notice-2027";
  if (notice) {
    if (storage.get(NOTICE_KEY) === "1") notice.hidden = true;
    $(".notice-close", notice)?.addEventListener("click", () => {
      notice.hidden = true;
      storage.set(NOTICE_KEY, "1");
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Menú móvil                                                             */
  /* ---------------------------------------------------------------------- */

  const header = $(".site-header");
  const menuToggle = $(".menu-toggle");
  const nav = $("#main-nav");
  const mobile = window.matchMedia("(max-width: 820px)");
  const menuOpen = () => header?.classList.contains("nav-open");

  function setMenu(open, focus = true) {
    if (!header || !menuToggle) return;
    // El menú empieza justo debajo de la cabecera, esté o no visible el aviso superior
    if (open) document.documentElement.style.setProperty("--nav-top", `${Math.max(0, header.getBoundingClientRect().bottom)}px`);
    header.classList.toggle("nav-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    document.body.classList.toggle("is-locked", open && mobile.matches);
    if (!focus) return;
    if (open) $("a", nav)?.focus({ preventScroll: true });
    else if (nav.contains(document.activeElement)) menuToggle.focus({ preventScroll: true });
  }

  if (header && menuToggle && nav) {
    menuToggle.addEventListener("click", () => setMenu(!menuOpen()));
    $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false, false)));
    document.addEventListener("keydown", (e) => {
      if (!menuOpen()) return;
      if (e.key === "Escape") setMenu(false);
      if (e.key === "Tab" && mobile.matches) {
        const items = [menuToggle, ...$$("a", nav)];
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    mobile.addEventListener("change", (e) => { if (!e.matches) setMenu(false, false); });
  }

  /* ---------------------------------------------------------------------- */
  /* Scroll: cabecera, volver arriba, sección activa, entradas animadas     */
  /* ---------------------------------------------------------------------- */

  const toTop = $(".to-top");
  if (toTop) toTop.hidden = false;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle("is-scrolled", y > 8);
    toTop?.classList.toggle("is-visible", y > window.innerHeight);
    ticking = false;
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  toTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    $(".brand")?.focus({ preventScroll: true });
  });

  if ("IntersectionObserver" in window) {
    const links = $$("[data-nav]");
    const setActive = (id) => links.forEach((a) => {
      const on = a.getAttribute("href") === `#${id}`;
      a.classList.toggle("is-active", on);
      on ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current");
    });
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: "-40% 0px -55% 0px" });
    ["inicio", ...links.map((a) => a.getAttribute("href").slice(1))]
      .map((id) => document.getElementById(id)).filter(Boolean).forEach((s) => spy.observe(s));

    if (!reducedMotion.matches) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
      $$(".reveal").forEach((el) => io.observe(el));
    } else {
      $$(".reveal").forEach((el) => el.classList.add("is-visible"));
    }
  } else {
    $$(".reveal").forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------------------------------------------------------------------- */
  /* Estado de cada fila de la agenda                                       */
  /* ---------------------------------------------------------------------- */

  function paintRows() {
    events.forEach((ev) => {
      const past = isPast(ev);
      ev.el.classList.toggle("is-past", past);
      const status = $(".row-status .status", ev.el);
      const key = past ? "past" : ev.status;
      if (status) {
        status.className = `status status--${key === "past" ? "past" : key}`;
        status.textContent = STATUS_LABEL[key];
      }
      const cta = $("[data-ticket]", ev.el);
      if (cta && past) {
        cta.textContent = "Celebrado";
        cta.classList.replace("btn-primary", "btn-ghost");
        cta.setAttribute("aria-disabled", "true");
      }
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Evento destacado + cuenta atrás                                        */
  /* ---------------------------------------------------------------------- */

  const hero = {
    kicker: $("[data-hero-kicker]"), title: $("[data-hero-title]"), sub: $("[data-hero-sub]"),
    date: $("[data-hero-date]"), time: $("[data-hero-time]"), venue: $("[data-hero-venue]"),
    price: $("[data-hero-price]"), cta: $("[data-hero-cta]"), poster: $("[data-hero-poster]"),
    genre: $("[data-hero-genre]"), posterTitle: $("[data-hero-poster-title]"), posterFoot: $("[data-hero-poster-foot]"),
    status: $("[data-hero-status]"), age: $("[data-hero-age]"), countdown: $("[data-countdown]")
  };
  const units = hero.countdown ? Object.fromEntries($$("[data-unit]", hero.countdown).map((el) => [el.dataset.unit, el])) : {};
  let featured = null;

  // Destaca el próximo concierto con entradas; si todos están agotados, el próximo
  const pickFeatured = () => upcoming().find(canBuy) || upcoming()[0] || null;

  function paintHero(ev) {
    if (!ev) {
      hero.kicker && (hero.kicker.textContent = "Temporada 2027");
      hero.title && (hero.title.textContent = "Nuevas fechas próximamente");
      hero.countdown && (hero.countdown.hidden = true);
      return;
    }
    const words = ev.title.split(" ");
    hero.title.textContent = ev.title;
    hero.sub.textContent = ev.subtitle;
    hero.date.textContent = cap(fmt.long.format(ev.start));
    hero.time.textContent = timeLabel(ev);
    hero.venue.textContent = `${ev.venue}, ${ev.city}`;
    hero.price.textContent = `Desde ${fmt.money.format(ev.price)}`;
    hero.genre.textContent = ev.genreLabel;
    hero.posterTitle.innerHTML = words.length > 1
      ? `${escapeHtml(words.slice(0, -1).join(" "))}<br>${escapeHtml(words.at(-1))}`
      : escapeHtml(ev.title);
    hero.posterFoot.textContent = `${fmt.poster.format(ev.start).replace(/\//g, ".")} · ${ev.venue} · ${ev.city}`;
    hero.poster.className = `poster poster--${ev.poster} poster--lg`;
    hero.age.textContent = ageLabel(ev);
    const key = ev.status === "soldout" ? "soldout" : ev.status;
    hero.status.className = `status status--${key}`;
    hero.status.textContent = { available: "Entradas disponibles", low: "Últimas entradas", soldout: "Entradas agotadas" }[key];
    hero.cta.dataset.ticket = ev.id;
    hero.cta.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Entradas - ${ev.title}`)}`;
    hero.cta.firstChild.textContent = ev.status === "soldout" ? "Apuntarme a la lista de espera " : "Solicitar entradas ";
  }

  function setUnit(key, n) {
    if (units[key]) units[key].textContent = String(n).padStart(2, "0");
  }

  function tick() {
    const next = pickFeatured();
    if (next !== featured) {
      featured = next;
      paintRows();
      paintHero(featured);
      updateResults();
    }
    if (!featured) return;
    const ms = featured.start - Date.now();
    if (ms <= 0) {
      hero.kicker.textContent = "En directo ahora";
      ["d", "h", "m", "s"].forEach((k) => setUnit(k, 0));
      return;
    }
    hero.kicker.textContent = "Próximo concierto";
    const s = Math.floor(ms / 1000);
    setUnit("d", Math.floor(s / 86400));
    setUnit("h", Math.floor((s % 86400) / 3600));
    setUnit("m", Math.floor((s % 3600) / 60));
    setUnit("s", s % 60);
  }

  /* ---------------------------------------------------------------------- */
  /* Filtros de la agenda                                                   */
  /* ---------------------------------------------------------------------- */

  const filterForm = $("[data-filters]");
  const results = $("[data-results]");
  const emptyState = $("[data-empty]");

  if (filterForm) {
    const fill = (select, entries) => entries.forEach(([value, label]) => select.add(new Option(label, value)));
    const unique = (fn) => [...new Map(events.map((ev) => [fn(ev)[0], fn(ev)])).values()]
      .sort((a, b) => a[1].localeCompare(b[1], "es"));
    fill(filterForm.elements.city, unique((ev) => [ev.city, ev.city]));
    fill(filterForm.elements.genre, unique((ev) => [ev.genre, ev.genreLabel]));
    filterForm.addEventListener("input", applyFilters);
    filterForm.addEventListener("submit", (e) => e.preventDefault());
  }

  function updateResults() {
    if (!results) return;
    const visible = events.filter((ev) => !ev.el.classList.contains("is-filtered-out"));
    const n = visible.length;
    results.textContent = n === events.length
      ? `${n} conciertos programados`
      : `${n} de ${events.length} conciertos`;
    if (emptyState) emptyState.hidden = n > 0;
  }

  function applyFilters() {
    if (!filterForm) return;
    const f = filterForm.elements;
    const q = normalize(f.q.value.trim());
    const city = f.city.value;
    const genre = f.genre.value;
    const onlyAvailable = f.available.checked;
    events.forEach((ev) => {
      const text = normalize(`${ev.title} ${ev.venue} ${ev.city} ${ev.genreLabel}`);
      const show = (!q || text.includes(q))
        && (!city || ev.city === city)
        && (!genre || ev.genre === genre)
        && (!onlyAvailable || canBuy(ev));
      ev.el.classList.toggle("is-filtered-out", !show);
      if (show) ev.el.classList.add("is-visible");
    });
    updateResults();
  }

  $("[data-reset-filters]")?.addEventListener("click", () => {
    filterForm?.reset();
    applyFilters();
    filterForm?.elements.q.focus();
  });

  /* ---------------------------------------------------------------------- */
  /* Calendario (.ics) y compartir                                          */
  /* ---------------------------------------------------------------------- */

  const icsDate = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const icsText = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const pageUrl = () => location.href.split("#")[0];

  function downloadIcs(ev) {
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ARKAS Live//Agenda//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${ev.id}-${icsDate(ev.start)}@arkaslive`,
      `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(ev.start)}`,
      `DTEND:${icsDate(ev.finish)}`,
      `SUMMARY:${icsText(ev.title)}`,
      `LOCATION:${icsText(`${ev.venue}, ${ev.city}`)}`,
      `DESCRIPTION:${icsText(`${ev.subtitle}\n${timeLabel(ev)}\n${ageLabel(ev)}\n\nInformación y entradas: ${pageUrl()}`)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(`Mañana: ${ev.title}`)}`, "TRIGGER:-P1D", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    const a = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" })),
      download: `${ev.id}.ics`
    });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`Archivo de calendario descargado: ${ev.title}`);
  }

  async function shareEvent(ev) {
    const url = `${pageUrl()}#agenda`;
    const text = `${ev.title} · ${describe(ev)}`;
    if (navigator.share) {
      try { await navigator.share({ title: `${ev.title} · ARKAS Live`, text, url }); return; }
      catch (err) { if (err?.name === "AbortError") return; }
    }
    toast(await copyText(`${text} — ${url}`) ? "Enlace copiado al portapapeles" : "No se ha podido copiar el enlace");
  }

  events.forEach((ev) => {
    $("[data-ics]", ev.el)?.addEventListener("click", () => downloadIcs(ev));
    $("[data-share]", ev.el)?.addEventListener("click", () => shareEvent(ev));
  });

  $$("[data-copy-email]").forEach((btn) => btn.addEventListener("click", async () => {
    toast(await copyText(EMAIL) ? "Dirección de email copiada" : EMAIL);
  }));

  /* ---------------------------------------------------------------------- */
  /* Validación de formularios                                              */
  /* ---------------------------------------------------------------------- */

  function validate(form, rules) {
    let firstInvalid = null;
    Object.entries(rules).forEach(([name, check]) => {
      const input = form.elements[name];
      const msg = check(input);
      const out = $(`[data-error-for="${name}"]`, form);
      if (msg) {
        input.setAttribute("aria-invalid", "true");
        if (out) { out.textContent = msg; out.id ||= `${form.dataset.formId || "f"}-${name}-err`; input.setAttribute("aria-describedby", out.id); }
        firstInvalid ||= input;
      } else {
        input.removeAttribute("aria-invalid");
        if (out) out.textContent = "";
      }
    });
    firstInvalid?.focus();
    return !firstInvalid;
  }

  function clearErrorsOnInput(form) {
    form.addEventListener("input", (e) => {
      if (e.target.getAttribute?.("aria-invalid") !== "true") return;
      e.target.removeAttribute("aria-invalid");
      const out = $(`[data-error-for="${e.target.name}"]`, form);
      if (out) out.textContent = "";
    });
  }

  const RULES = {
    fullname: (i) => (i.value.trim().length < 3 ? "Indica tu nombre y apellidos." : ""),
    email: (i) => (!EMAIL_RE.test(i.value.trim()) ? "Introduce un email válido." : ""),
    message: (i) => (i.value.trim().length < 10 ? "El mensaje debe tener al menos 10 caracteres." : ""),
    privacy: (i) => (!i.checked ? "Debes aceptar la política de privacidad." : "")
  };

  const openMail = (subject, body) => {
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const savedContact = (() => { try { return JSON.parse(storage.get("arkas-contact") || "{}"); } catch { return {}; } })();
  const rememberContact = (name, email) => storage.set("arkas-contact", JSON.stringify({ name, email }));

  /* ---------------------------------------------------------------------- */
  /* Solicitud de entradas                                                  */
  /* ---------------------------------------------------------------------- */

  const dialog = $("#ticket-dialog");
  const tForm = $("[data-ticket-form]");

  if (dialog && tForm && typeof dialog.showModal === "function") {
    const F = tForm.elements;
    const steps = { form: $('[data-step="form"]', tForm), done: $('[data-step="done"]', tForm) };
    const ui = {
      kicker: $("[data-dialog-kicker]", tForm), title: $("[data-dialog-title]", tForm), meta: $("[data-dialog-meta]", tForm),
      qtyRow: $("[data-qty-row]", tForm), total: $("[data-total]", tForm), unit: $("[data-unit-price]", tForm),
      submit: $("[data-submit]", tForm), doneClose: $("[data-done-close]", tForm), footHint: $("[data-foot-hint]", tForm)
    };
    const MAX = Number(F.qty.max) || 8;
    let trigger = null;

    tForm.dataset.formId = "tf";
    F.event.innerHTML = events
      .filter((ev) => !isPast(ev))
      .sort((a, b) => a.start - b.start)
      .map((ev) => `<option value="${ev.id}">${escapeHtml(ev.title)} — ${fmt.short.format(ev.start)}, ${escapeHtml(ev.city)}${ev.status === "soldout" ? " (agotado)" : ""}</option>`)
      .join("");

    const clampQty = () => {
      const n = Math.min(MAX, Math.max(1, parseInt(F.qty.value, 10) || 1));
      F.qty.value = n;
      return n;
    };

    function sync() {
      const ev = byId(F.event.value);
      if (!ev) return;
      const waitlist = ev.status === "soldout";
      ui.kicker.textContent = waitlist ? "Lista de espera" : "Solicitud de entradas";
      ui.title.textContent = ev.title;
      ui.meta.textContent = `${describe(ev)} · ${timeLabel(ev)}`;
      ui.submit.textContent = waitlist ? "Apuntarme a la lista de espera" : "Enviar solicitud";
      ui.footHint.textContent = waitlist
        ? "Te avisaremos por email si se liberan entradas, por orden de solicitud."
        : "Precio orientativo, IVA incluido. Los gastos de gestión, si los hay, se indicarán en la confirmación.";
      const n = clampQty();
      ui.total.textContent = fmt.money.format(ev.price * n);
      ui.unit.textContent = `${n} × ${fmt.money.format(ev.price)}`;
    }

    F.event.addEventListener("change", sync);
    F.qty.addEventListener("change", sync);
    $$("[data-qty]", tForm).forEach((b) => b.addEventListener("click", () => {
      F.qty.value = (parseInt(F.qty.value, 10) || 1) + Number(b.dataset.qty);
      sync();
    }));
    clearErrorsOnInput(tForm);

    function showStep(name) {
      steps.form.hidden = name !== "form";
      steps.done.hidden = name !== "done";
      ui.qtyRow.closest(".dialog-body").hidden = name !== "form";
      ui.submit.hidden = name !== "form";
      ui.footHint.hidden = name !== "form";
      ui.doneClose.hidden = name !== "done";
    }

    function open(id, from) {
      const ev = byId(id);
      if (!ev || isPast(ev)) return;
      trigger = from || null;
      F.event.value = id;
      if (savedContact.name && !F.fullname.value) F.fullname.value = savedContact.name;
      if (savedContact.email && !F.email.value) F.email.value = savedContact.email;
      $$("[aria-invalid]", tForm).forEach((el) => el.removeAttribute("aria-invalid"));
      $$(".field-error", tForm).forEach((el) => { el.textContent = ""; });
      showStep("form");
      sync();
      setMenu(false, false);
      dialog.showModal();
      document.body.classList.add("is-locked");
      (F.fullname.value ? (F.email.value ? F.qty : F.email) : F.fullname).focus();
    }

    const close = () => dialog.open && dialog.close();
    dialog.addEventListener("close", () => {
      document.body.classList.remove("is-locked");
      trigger?.focus({ preventScroll: true });
    });
    $$("[data-close]", dialog).forEach((b) => b.addEventListener("click", close));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });

    document.addEventListener("click", (e) => {
      const link = e.target.closest("[data-ticket]");
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (link.getAttribute("aria-disabled") === "true") return;
      open(link.dataset.ticket, link);
    });

    tForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate(tForm, { fullname: RULES.fullname, email: RULES.email, privacy: RULES.privacy })) return;
      const ev = byId(F.event.value);
      const n = clampQty();
      const waitlist = ev.status === "soldout";
      const name = F.fullname.value.trim();
      const email = F.email.value.trim();
      const phone = F.phone.value.trim();
      const notes = F.message.value.trim();

      const body = [
        "Buenos días:",
        "",
        waitlist
          ? `Solicito inscribirme en la lista de espera para el siguiente concierto (${n} ${n === 1 ? "entrada" : "entradas"}):`
          : `Solicito ${n} ${n === 1 ? "entrada" : "entradas"} para el siguiente concierto:`,
        "",
        `Concierto: ${ev.title}`,
        `Fecha: ${cap(fmt.long.format(ev.start))}`,
        `Horario: ${timeLabel(ev)}`,
        `Recinto: ${ev.venue}, ${ev.city}`,
        waitlist ? null : `Importe estimado: ${fmt.money.format(ev.price * n)} (${n} × ${fmt.money.format(ev.price)})`,
        "",
        "Datos de contacto",
        `Nombre: ${name}`,
        `Email: ${email}`,
        phone ? `Teléfono: ${phone}` : null,
        notes ? "" : null,
        notes ? `Observaciones: ${notes}` : null,
        "",
        "Acepto la política de privacidad y las condiciones de compra.",
        "",
        "Un saludo."
      ].filter((l) => l !== null).join("\n");

      rememberContact(name, email);
      openMail(`${waitlist ? "Lista de espera" : "Solicitud de entradas"} - ${ev.title} - ${fmt.short.format(ev.start)}`, body);
      showStep("done");
      ui.doneClose.focus();
      F.message.value = "";
      F.privacy.checked = false;
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Formulario de contacto                                                 */
  /* ---------------------------------------------------------------------- */

  const cForm = $("[data-contact-form]");
  if (cForm) {
    cForm.dataset.formId = "cf";
    const F = cForm.elements;
    if (savedContact.name) F.fullname.value = savedContact.name;
    if (savedContact.email) F.email.value = savedContact.email;
    clearErrorsOnInput(cForm);
    cForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate(cForm, RULES)) return;
      const name = F.fullname.value.trim();
      const email = F.email.value.trim();
      rememberContact(name, email);
      openMail(`${F.topic.value} - ${name}`, [
        "Buenos días:", "", F.message.value.trim(), "",
        `Nombre: ${name}`, `Email: ${email}`, "", "Un saludo."
      ].join("\n"));
      toast("Se ha abierto tu aplicación de correo con el mensaje preparado.");
      F.message.value = "";
      F.privacy.checked = false;
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Newsletter                                                             */
  /* ---------------------------------------------------------------------- */

  const nForm = $("[data-newsletter]");
  if (nForm) {
    const msg = $("[data-form-msg]", nForm);
    const input = nForm.elements.email;
    const btn = $("button[type=submit]", nForm);
    const say = (text, ok) => { msg.textContent = text; msg.className = `form-msg ${ok ? "is-ok" : "is-error"}`; };

    if (storage.get("arkas-newsletter")) say("Ya estás suscrito a la newsletter.", true);

    nForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = input.value.trim();
      if (!EMAIL_RE.test(email)) {
        input.setAttribute("aria-invalid", "true");
        say("Introduce un email válido.", false);
        input.focus();
        return;
      }
      input.removeAttribute("aria-invalid");

      if (NEWSLETTER_ENDPOINT) {
        btn.disabled = true;
        try {
          const res = await fetch(NEWSLETTER_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
          });
          if (!res.ok) throw new Error(res.status);
          storage.set("arkas-newsletter", "1");
          say("Suscripción completada. Gracias.", true);
          nForm.reset();
        } catch {
          say("No se ha podido completar la suscripción. Inténtalo más tarde.", false);
        } finally {
          btn.disabled = false;
        }
      } else {
        // Sin servicio configurado: la solicitud se envía por email
        openMail("Alta en la newsletter", `Solicito el alta en la newsletter de ARKAS Live con el email: ${email}`);
        storage.set("arkas-newsletter", "1");
        say("Se ha abierto tu correo para confirmar el alta.", true);
        nForm.reset();
      }
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Datos estructurados para buscadores (schema.org)                       */
  /* ---------------------------------------------------------------------- */

  if (events.length) {
    const graph = events.map((ev) => ({
      "@type": "MusicEvent",
      name: ev.title,
      description: ev.subtitle,
      startDate: ev.el.dataset.start,
      endDate: ev.el.dataset.end || undefined,
      doorTime: ev.el.dataset.doors || undefined,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      typicalAgeRange: ev.age ? `${ev.age}-` : undefined,
      location: { "@type": "Place", name: ev.venue, address: { "@type": "PostalAddress", addressLocality: ev.city, addressCountry: "ES" } },
      offers: {
        "@type": "Offer",
        price: ev.price.toFixed(2),
        priceCurrency: "EUR",
        availability: `https://schema.org/${ev.status === "soldout" ? "SoldOut" : ev.status === "low" ? "LimitedAvailability" : "InStock"}`,
        url: `${pageUrl()}#agenda`
      },
      organizer: { "@type": "Organization", name: "ARKAS Live", email: EMAIL }
    }));
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
    document.head.appendChild(script);
  }

  /* ---------------------------------------------------------------------- */
  /* Inicio                                                                 */
  /* ---------------------------------------------------------------------- */

  $$("[data-email-link]").forEach((a) => { a.href = `mailto:${EMAIL}`; a.textContent = EMAIL; });
  const year = $("#current-year");
  if (year) year.textContent = new Date().getFullYear();

  tick();
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
})();