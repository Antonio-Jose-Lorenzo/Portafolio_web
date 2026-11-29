// Controles compartidos en las cuatro páginas y preferencia de idioma guardada en el navegador.
const languageControl = document.querySelector('#language-toggle');
const menu = document.querySelector('#menu');
const navigation = document.querySelector('#site-navigation');
let language = 'en';

try {
    if (localStorage.getItem('portfolio-language') === 'es') language = 'es';
} catch {
    // The language can still be changed for this page.
}

// Busca una traducción y usa inglés como respaldo.
function t(key) {
    return translations[language][key] ?? translations.en[key];
}

// Abre y cierra el menú móvil. El teclado entra al primer enlace y Escape devuelve el foco al botón.
function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('is-open', open);
    const label = menu.querySelector('[data-i18n]');
    if (label) {
        label.dataset.i18n = open ? 'nav-menu-close' : 'nav-menu-open';
        label.textContent = t(label.dataset.i18n);
    }
}

menu.addEventListener('click', event => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    if (open && event.detail === 0) navigation.querySelector('a')?.focus();
});
navigation.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || menu.getAttribute('aria-expanded') !== 'true') return;

    setMenu(false);
    const href = link.getAttribute('href');
    if (href?.startsWith('#')) document.getElementById(href.slice(1))?.focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menu.focus();
    }
});

// Estado del catálogo. Solo se usa donde exista un elemento con data-projects.
const projectGrid = document.querySelector('[data-projects]');
let projects = [];
let projectState = 'projects-loading';

function element(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    return item;
}

// Crea enlaces de proyecto solo para direcciones HTTP o HTTPS.
function externalLink(url, label) {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return null;
    const link = element('a', 'text-link', label);
    link.href = url;
    const arrow = element('span', 'icon-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(arrow);
    return link;
}

// Plantilla de las tarjetas. Cambia esta función para variar la estructura de todos los proyectos.
function projectCard(project) {
    const card = element('article', 'project-card');
    if (project.image) {
        const image = element('img', 'project-image');
        image.src = /^https?:\/\//i.test(project.image)
            ? project.image
            : projectGrid.dataset.images + project.image;
        image.alt = '';
        image.loading = 'lazy';
        image.addEventListener('error', () => image.remove(), { once: true });
        card.append(image);
    }

    const body = element('div', 'project-body');
    body.append(
        element(projectGrid.closest('section').querySelector('h1') ? 'h2' : 'h3', '', project['name_' + language] ?? project.name),
        element('p', '', project['desc_' + language] ?? project.desc)
    );
    if (project.tags?.length) {
        const tags = element('ul', 'tags');
        for (const tag of project.tags) tags.append(element('li', '', tag));
        body.append(tags);
    }

    const actions = element('div', 'project-actions');
    const demo = externalLink(project.links?.view, t('projects-view'));
    const code = externalLink(project.links?.code, t('projects-code'));
    if (demo) actions.append(demo);
    if (code) actions.append(code);
    body.append(actions);
    card.append(body);
    return card;
}

// Actualiza la cuadrícula tras cargar los datos o cambiar de idioma.
function renderProjects() {
    if (!projectGrid) return;
    if (projectState) {
        projectGrid.replaceChildren(element('p', 'project-status', t(projectState)));
        return;
    }

    const activeLink = projectGrid.contains(document.activeElement) ? document.activeElement : null;
    const activeIndex = [...projectGrid.querySelectorAll('a')].indexOf(activeLink);
    projectGrid.replaceChildren(...projects.map(projectCard));
    if (activeIndex >= 0) projectGrid.querySelectorAll('a')[activeIndex]?.focus();
}

// Traduce el contenido, el título de la pestaña y las etiquetas accesibles. Selecciona el PDF del CV según el idioma.
function applyLanguage() {
    document.documentElement.lang = language;
    document.title = t(document.documentElement.dataset.title);
    const description = document.querySelector('[data-description]');
    description.content = t(description.dataset.description);
    document.querySelectorAll('[data-i18n]').forEach(item => {
        item.textContent = t(item.dataset.i18n);
    });
    languageControl.textContent = language === 'en' ? 'ES' : 'EN';
    languageControl.setAttribute('aria-label', t('nav-lang-switch'));
    navigation.setAttribute('aria-label', t('nav-main-label'));
    document.querySelectorAll('[data-resume-en]').forEach(link => {
        link.href = language === 'es' ? link.dataset.resumeEs : link.dataset.resumeEn;
    });
    renderProjects();
}

languageControl.addEventListener('click', () => {
    language = language === 'en' ? 'es' : 'en';
    try {
        localStorage.setItem('portfolio-language', language);
    } catch {
        // Storage can be disabled in the browser.
    }
    applyLanguage();
});
applyLanguage();

// Carga el JSON indicado en data-projects y muestra un estado si falla o está vacío.
if (projectGrid) {
    fetch(projectGrid.dataset.projects)
        .then(response => {
            if (!response.ok) throw new Error('Could not load projects');
            return response.json();
        })
        .then(data => {
            if (!Array.isArray(data)) throw new Error('Invalid project data');
            projects = data.filter(project => project?.name && project?.desc);
            projectState = projects.length ? null : 'projects-empty';
        })
        .catch(() => {
            projectState = 'projects-error';
        })
        .finally(renderProjects);
}

// Abre un bloque desplegable si se llega directamente con su identificador, por ejemplo #education.
function openLinkedDetails() {
    const id = location.hash.slice(1);
    const details = document.getElementById(id);
    if (details instanceof HTMLDetailsElement) details.open = true;
}

openLinkedDetails();
window.addEventListener('hashchange', openLinkedDetails);
