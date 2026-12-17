"use strict";

const courses = [
  {
    id: "ux-ui",
    title: "Diseño UX/UI: crea experiencias digitales",
    category: "Diseño",
    level: "Inicial",
    duration: "8 semanas",
    lessons: "24 lecciones",
    rating: 4.9,
    students: 428,
    price: 89,
    badge: "Más popular",
    image: "https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=900&q=85",
    summary: "Aprende a diseñar productos digitales centrados en las personas.",
    description: "Descubre el proceso completo de diseño UX/UI: desde investigar necesidades y organizar ideas hasta crear prototipos interactivos y presentarlos con confianza.",
    lessonsList: ["Fundamentos de UX y diseño visual", "Investigación y mapa de experiencia", "Wireframes y sistemas de diseño", "Prototipos y presentación de proyectos"]
  },
  {
    id: "marketing-digital",
    title: "Marketing digital para hacer crecer tu marca",
    category: "Marketing",
    level: "Inicial",
    duration: "6 semanas",
    lessons: "18 lecciones",
    rating: 4.8,
    students: 612,
    price: 69,
    badge: "Para empezar",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=85",
    summary: "Construye una estrategia clara y conecta con tu audiencia.",
    description: "Aprende a definir tus objetivos, entender a tu público y crear acciones digitales que impulsen un proyecto, una marca personal o un negocio.",
    lessonsList: ["Estrategia y objetivos digitales", "Audiencias y propuesta de valor", "Contenidos y redes sociales", "Métricas para mejorar resultados"]
  },
  {
    id: "desarrollo-web",
    title: "Desarrollo web desde cero",
    category: "Tecnología",
    level: "Inicial",
    duration: "10 semanas",
    lessons: "32 lecciones",
    rating: 5.0,
    students: 347,
    price: 119,
    badge: "Nuevo",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=85",
    summary: "Crea tus primeras páginas y entiende cómo funciona la web.",
    description: "Da tus primeros pasos en desarrollo web con una ruta guiada y práctica. Aprende a estructurar páginas, darles estilo y añadir interactividad.",
    lessonsList: ["HTML y estructura de una página", "CSS y diseño adaptable", "JavaScript e interacciones", "Publica tu primer proyecto"]
  },
  {
    id: "fotografia",
    title: "Fotografía creativa con luz natural",
    category: "Diseño",
    level: "Intermedio",
    duration: "5 semanas",
    lessons: "16 lecciones",
    rating: 4.9,
    students: 286,
    price: 59,
    badge: "",
    image: "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=900&q=85",
    summary: "Encuentra tu mirada y cuenta historias con cada imagen.",
    description: "Domina la luz natural, la composición y el color. Practica con ejercicios que te ayudarán a crear fotografías con intención y personalidad.",
    lessonsList: ["Exposición y manejo de cámara", "Composición con intención", "Luz natural en diferentes espacios", "Edición y selección de imágenes"]
  },
  {
    id: "emprendimiento",
    title: "De idea a proyecto: fundamentos de negocio",
    category: "Negocios",
    level: "Intermedio",
    duration: "7 semanas",
    lessons: "20 lecciones",
    rating: 4.8,
    students: 194,
    price: 99,
    badge: "",
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=85",
    summary: "Valida tu idea y diseña un plan para dar el siguiente paso.",
    description: "Pon a prueba tu idea de negocio con herramientas sencillas. Define a quién ayudas, qué ofreces y cómo convertirlo en un plan de acción.",
    lessonsList: ["Encuentra el problema que quieres resolver", "Propuesta de valor y clientes", "Modelo de negocio y costes", "Plan de lanzamiento inicial"]
  },
  {
    id: "productividad",
    title: "Productividad consciente y gestión del tiempo",
    category: "Desarrollo personal",
    level: "Inicial",
    duration: "4 semanas",
    lessons: "14 lecciones",
    rating: 4.7,
    students: 321,
    price: 49,
    badge: "",
    image: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=900&q=85",
    summary: "Organiza tus prioridades y crea hábitos que puedas mantener.",
    description: "Encuentra un sistema flexible para organizar tu trabajo y tu tiempo. Reduce el ruido, elige prioridades y construye hábitos que respeten tu energía.",
    lessonsList: ["Prioridades y objetivos realistas", "Planifica una semana sostenible", "Atención, descansos y concentración", "Crea un sistema que puedas mantener"]
  }
];

const courseGrid = document.getElementById("courseGrid");
const searchInput = document.getElementById("courseSearch");
const categoryFilter = document.getElementById("categoryFilter");
const levelFilter = document.getElementById("levelFilter");
const sortFilter = document.getElementById("sortFilter");
const countLabel = document.getElementById("courseCount");
const modal = document.getElementById("courseModal");
const money = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function getVisibleCourses() {
  const query = searchInput.value.trim().toLocaleLowerCase("es");
  const category = categoryFilter.value;
  const level = levelFilter.value;
  const sort = sortFilter.value;
  const result = courses.filter(course => {
    const text = `${course.title} ${course.category} ${course.summary}`.toLocaleLowerCase("es");
    return (!query || text.includes(query)) &&
      (!category || course.category === category) &&
      (!level || course.level === level);
  });
  if (sort === "price-low") result.sort((first, second) => first.price - second.price);
  if (sort === "price-high") result.sort((first, second) => second.price - first.price);
  if (sort === "rating") result.sort((first, second) => second.rating - first.rating);
  return result;
}

function renderCourses() {
  const visibleCourses = getVisibleCourses();
  countLabel.textContent = visibleCourses.length;
  if (!visibleCourses.length) {
    courseGrid.innerHTML = '<div class="empty-state"><strong>No encontramos cursos con esos filtros.</strong>Prueba otra búsqueda o selecciona otra categoría.</div>';
    return;
  }
  courseGrid.innerHTML = visibleCourses.map(course => `
    <article class="course-card">
      <div class="course-image-wrap">
        <img class="course-image" src="${escapeHTML(course.image)}" alt="${escapeHTML(course.title)}" loading="lazy" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80'">
        <span class="course-category">${escapeHTML(course.category)}</span>
        ${course.badge ? `<span class="course-badge">${escapeHTML(course.badge)}</span>` : ""}
      </div>
      <div class="course-content">
        <div class="course-meta"><span>${escapeHTML(course.level)} · ${escapeHTML(course.duration)}</span><span class="rating">★ ${course.rating.toFixed(1)}</span></div>
        <h3>${escapeHTML(course.title)}</h3>
        <p class="course-summary">${escapeHTML(course.summary)}</p>
        <div class="course-footer">
          <span class="course-price">${money.format(course.price)}<small>pago único</small></span>
          <button class="course-detail-button" type="button" data-course-id="${escapeHTML(course.id)}">Ver programa →</button>
        </div>
      </div>
    </article>`).join("");
}

function openCourse(courseId) {
  const course = courses.find(item => item.id === courseId);
  if (!course) return;
  const subject = encodeURIComponent(`Quiero inscribirme: ${course.title}`);
  const body = encodeURIComponent(`Hola, me interesa el curso "${course.title}". ¿Podrían darme más información?`);
  document.getElementById("courseModalBody").innerHTML = `
    <img class="modal-image" src="${escapeHTML(course.image)}" alt="${escapeHTML(course.title)}">
    <div class="modal-content">
      <div class="eyebrow eyebrow-dark">${escapeHTML(course.category)} · ${escapeHTML(course.level)}</div>
      <h2 id="modalTitle">${escapeHTML(course.title)}</h2>
      <p>${escapeHTML(course.description)}</p>
      <div class="modal-meta"><span>◷ ${escapeHTML(course.duration)}</span><span>▤ ${escapeHTML(course.lessons)}</span><span>★ ${course.rating.toFixed(1)} (${numberFormat(course.students)} alumnos)</span></div>
      <h3>En este curso aprenderás</h3>
      <ul class="lesson-list">${course.lessonsList.map(lesson => `<li>${escapeHTML(lesson)}</li>`).join("")}</ul>
      <div class="modal-bottom"><span><strong>${money.format(course.price)}</strong><small>Acceso online · Pago único</small></span><a class="button button-primary" href="mailto:marcoagvgl@gmail.com?subject=${subject}&body=${body}">Solicitar información <span aria-hidden="true">→</span></a></div>
    </div>`;
  modal.hidden = false;
  document.body.classList.add("modal-open");
  document.getElementById("modalClose").focus();
}

function numberFormat(value) {
  return new Intl.NumberFormat("es-ES").format(value);
}

[searchInput, categoryFilter, levelFilter, sortFilter].forEach(control => {
  control.addEventListener("input", () => {
    document.querySelectorAll(".category-chip").forEach(chip => {
      chip.classList.toggle("active", chip.dataset.category === categoryFilter.value);
    });
    renderCourses();
  });
});

document.querySelectorAll(".category-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    categoryFilter.value = chip.dataset.category;
    document.querySelectorAll(".category-chip").forEach(item => item.classList.toggle("active", item === chip));
    renderCourses();
  });
});

courseGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-course-id]");
  if (button) openCourse(button.dataset.courseId);
});

function closeCourseModal() {
  modal.hidden = true;
  document.body.classList.remove("modal-open");
}

document.getElementById("modalClose").addEventListener("click", closeCourseModal);
modal.addEventListener("click", event => {
  if (event.target === modal) closeCourseModal();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !modal.hidden) closeCourseModal();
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

renderCourses();
