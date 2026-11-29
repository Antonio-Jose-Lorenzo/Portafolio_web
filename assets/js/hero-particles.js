// Fondo de partículas de la portada. Este archivo se carga únicamente en index.html.
(() => {
    const canvas = document.querySelector('.hero-particles');
    const hero = canvas.closest('.hero');
    const context = canvas.getContext('2d');
    if (!context) return;

    const compactViewport = matchMedia('(max-width: 680px)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const connectionDistance = 156;
    let width = 0;
    let height = 0;
    let particles = [];
    let visible = false;
    let frameId = 0;
    let previousTime = 0;

// Dibuja puntos y conexiones cercanas en el lienzo.
    function draw() {
        context.clearRect(0, 0, width, height);
        for (const [index, point] of particles.entries()) {
            for (let next = index + 1; next < particles.length; next += 1) {
                const neighbor = particles[next];
                const distance = Math.hypot(point.x - neighbor.x, point.y - neighbor.y);
                if (distance >= connectionDistance) continue;

                context.strokeStyle = `rgba(218, 160, 123, ${.43 * (1 - distance / connectionDistance)})`;
                context.beginPath();
                context.moveTo(point.x, point.y);
                context.lineTo(neighbor.x, neighbor.y);
                context.stroke();
            }

            context.fillStyle = `rgba(239, 177, 133, ${point.opacity})`;
            context.beginPath();
            context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
            context.fill();
        }
    }

// Adapta resolución, cantidad y tamaño de partículas a la pantalla.
    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        const scale = Math.min(devicePixelRatio || 1, compactViewport.matches ? 1.5 : 2);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        context.setTransform(scale, 0, 0, scale, 0, 0);
        const count = Math.min(compactViewport.matches ? 28 : 76, Math.max(18, Math.round(width * height / 10200)));
        particles = Array.from({ length: count }, () => {
            const angle = Math.random() * Math.PI * 2;
            const speed = 29 + Math.random() * 28;
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                radius: 1.5 + Math.random() * 3.8,
                opacity: .29 + Math.random() * .32,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed
            };
        });
        draw();
    }

// Avanza las partículas según el tiempo transcurrido y las devuelve por el borde opuesto.
    function animate(time) {
        const elapsed = previousTime ? Math.min((time - previousTime) / 1000, .05) : 0;
        previousTime = time;
        for (const point of particles) {
            const margin = point.radius;
            point.x += point.vx * elapsed;
            point.y += point.vy * elapsed;
            if (point.x < -margin) point.x = width + margin;
            if (point.x > width + margin) point.x = -margin;
            if (point.y < -margin) point.y = height + margin;
            if (point.y > height + margin) point.y = -margin;
        }
        draw();
        frameId = requestAnimationFrame(animate);
    }

// Pausa el lienzo y los aros fuera de la portada, en pestañas ocultas o con movimiento reducido.
    function updateAnimation() {
        const shouldAnimate = visible && !document.hidden && !reducedMotion.matches;
        hero.classList.toggle('is-animating', shouldAnimate);
        if (shouldAnimate && !frameId) {
            frameId = requestAnimationFrame(animate);
        } else if (!shouldAnimate && frameId) {
            cancelAnimationFrame(frameId);
            frameId = 0;
            previousTime = 0;
        }
    }

    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updateAnimation();
    }).observe(canvas);
    reducedMotion.addEventListener('change', updateAnimation);
    document.addEventListener('visibilitychange', updateAnimation);
})();
