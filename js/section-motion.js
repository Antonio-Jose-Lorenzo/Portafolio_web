// Entrada al hacer scroll, inspirada en el portafolio original. Solo se ejecuta donde se carga este archivo.
(() => {
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
// Añade aquí un selector CSS si quieres animar un bloque nuevo de la portada.
    const items = document.querySelectorAll(
        'main .section-header, .experience-item, .talk-card, ' +
        '.skill-grid > li, .credentials > details, #contact .shell'
    );
    const projectGrid = document.querySelector('#work [data-projects]');
    const projectPositions = new WeakMap();
    const revealedProjects = new Set();
    const running = new Map();
// Anima cada bloque al entrar en pantalla. Ajusta distance en translate, duration en milisegundos y el desfase del grupo.
    const observer = new IntersectionObserver(entries => {
        const groupDelays = new Map();
        for (const { target, isIntersecting, boundingClientRect } of entries) {
            if (!isIntersecting) continue;
            observer.unobserve(target);
            if (!target.isConnected) continue;
            if (projectPositions.has(target)) revealedProjects.add(projectPositions.get(target));
            if (motion.matches || boundingClientRect.top < 0 || target.matches(':focus-within')) continue;

            const group = target.closest('section');
            const delay = groupDelays.get(group) ?? 0;
            groupDelays.set(group, Math.min(delay + 120, 360));
            const animation = target.animate(
                [
                    { opacity: 0, translate: '0 24px' },
                    { opacity: 1, translate: '0 0' }
                ],
                { duration: 650, delay, fill: 'backwards', easing: 'cubic-bezier(.5, 0, 0, 1)' }
            );
            running.set(target, animation);
            animation.finished.then(
                () => running.delete(target),
                () => running.delete(target)
            );
        }
    }, { rootMargin: '0px 0px 24px 0px' });

    items.forEach(item => observer.observe(item));

// Observa tarjetas generadas después de cargar el JSON. Registra posiciones para no repetir la animación al cambiar de idioma.
    function observeProjects() {
        projectGrid.querySelectorAll('.project-card').forEach((card, position) => {
            if (revealedProjects.has(position)) return;
            projectPositions.set(card, position);
            observer.observe(card);
        });
    }

    if (projectGrid) {
        observeProjects();
        new MutationObserver(records => {
            for (const { removedNodes } of records) {
                for (const card of removedNodes) {
                    if (!projectPositions.has(card)) continue;
                    observer.unobserve(card);
                    running.get(card)?.cancel();
                }
            }
            observeProjects();
        }).observe(projectGrid, { childList: true });
    }

// Completa de inmediato la entrada de un elemento al que se llega con el teclado.
    document.addEventListener('focusin', event => {
        for (const [section, animation] of running) {
            if (section.contains(event.target)) animation.finish();
        }
    });

    motion.addEventListener('change', () => {
        if (!motion.matches) return;
        for (const animation of running.values()) animation.cancel();
    });
})();
