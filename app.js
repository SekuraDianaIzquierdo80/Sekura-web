

async function cargarArticulosBlog() {
  const contenedor = document.getElementById('blog-posts-container');
  if (!contenedor) return;
  try {
    const respuesta = await fetch('posts/index.json');
    if (!respuesta.ok) return;
    const articulos = await respuesta.json();

    if (articulos.length > 0) {
      contenedor.innerHTML = '';
      articulos.forEach(post => {
        const card = document.createElement('article');
        card.className = 'glass-card blog-card';
        card.innerHTML = `
          <span class="blog-date">${post.fecha}</span>
          <h3>${post.titulo}</h3>
          <p>${post.resumen}</p>
          <a href="index.html#contacto" class="text-link">Consultar sobre este tema →</a>
        `;
        contenedor.appendChild(card);
      });
    }
  } catch (e) {
    // Modo vista previa local activo
  }
}

function initCategoryModal() {
  const modal = document.getElementById('category-modal');
  const modalEyebrow = document.getElementById('modal-eyebrow');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const closeBtn = document.getElementById('modal-close-btn');

  if (!modal || typeof SEKURA_FULL_CATEGORIES === 'undefined') return;

  let activeButton;

  function openCategory(button) {
    const data = SEKURA_FULL_CATEGORIES[button.dataset.openCategory];
    if (!data) return;
    activeButton = button;
    modalEyebrow.textContent = data.eyebrow;
    modalTitle.textContent = data.title;
    modalBody.innerHTML = data.html;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    modalBody.scrollTop = 0;
    closeBtn.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
  }

  function closeCategory() {
    if (!modal.classList.contains('is-open')) return;
    activeButton.focus({ preventScroll: true });
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-category]').forEach(btn => {
    btn.addEventListener('click', () => openCategory(btn));
  });

  closeBtn.addEventListener('click', closeCategory);

  modal.addEventListener('click', e => {
    if (e.target === modal) closeCategory();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeCategory();
    }
  });
}

function initPhotoPortfolio() {
  const viewer = document.getElementById('photo-viewer');
  const links = Array.from(document.querySelectorAll('.photo-portfolio figure a'));
  if (!links.length || !viewer || typeof viewer.showModal !== 'function') return;

  const image = viewer.querySelector('#viewer-image');
  const caption = viewer.querySelector('#viewer-caption');
  let current = 0;

  function showPhoto(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    const title = link.closest('figure').querySelector('figcaption').textContent;
    caption.textContent = title + ' · ' + (current + 1) + ' de ' + links.length;
  }

  links.forEach((link, index) => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showPhoto(index);
      viewer.showModal();
    });
  });

  viewer.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => showPhoto(current + Number(button.dataset.step)));
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
}

function initReadingProgress() {
  const meter = document.querySelector('.nav-progress');
  if (!meter) return;
  const group = meter.closest('.nav-group');
  const nav = group.closest('nav');
  const bar = nav.closest('header');
  const sections = Array.from(group.querySelectorAll('a'), link => ({
    link,
    section: document.getElementById(link.hash.slice(1))
  }));
  let active = null;
  let frame = 0;

  function update() {
    frame = 0;
    const page = document.scrollingElement;
    const distance = page.scrollHeight - page.clientHeight;
    const fraction = distance > 0 ? Math.min(1, Math.max(0, page.scrollTop / distance)) : 1;
    meter.value = fraction * 100;

    const threshold = Math.max(bar.getBoundingClientRect().bottom, page.clientHeight * 0.25);
    let current = null;
    for (const { link, section } of sections) {
      if (section && (section.getBoundingClientRect().top <= threshold || page.scrollTop >= distance - 1)) {
        current = link;
      }
    }
    if (current !== active) {
      active?.removeAttribute('aria-current');
      current?.setAttribute('aria-current', 'location');
      active = current;
    }
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  if (group.classList.contains('nav-secondary') && nav.scrollWidth > nav.clientWidth) {
    nav.scrollTo({ left: nav.scrollWidth, behavior: 'instant' });
  }
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  new ResizeObserver(scheduleUpdate).observe(document.body);
  update();
}

function initElasticNav() {
  const bar = document.querySelector('.navbar');
  if (!bar || !CSS.supports('clip-path', 'path(evenodd, "M0 0H10V10Z")')) return;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let hovered = null;
  let expanded = null;

  function draw() {
    const focused = bar.querySelector('a:focus-visible');
    const link = motion.matches ? hovered || focused : null;
    if (expanded !== link) {
      expanded?.removeAttribute('data-expanded');
      link?.setAttribute('data-expanded', '');
      expanded = link;
    }
    bar.toggleAttribute('data-elastic', motion.matches);
    if (!motion.matches) return;

    const box = bar.getBoundingClientRect();
    const item = link?.getBoundingClientRect();
    const center = item ? item.left + item.width / 2 - box.left : box.width / 2;
    const spread = link ? link.offsetWidth / 2 + 38 : 60;
    const lift = link ? 5.5 : 0;
    const corner = Math.min(parseFloat(getComputedStyle(bar).borderTopLeftRadius), box.height / 2);

    // Las dos Bézier de cada borde llegan horizontales a la cresta y a sus extremos.
    function contour(inset) {
      const left = inset, right = box.width - inset;
      const top = 7 + inset, bottom = 7 + box.height - inset;
      const r = corner - inset;
      const peak = Math.max(left + r, Math.min(right - r, center));
      const start = Math.max(left + r, peak - spread);
      const end = Math.min(right - r, peak + spread);
      const a = (start + peak) / 2, b = (peak + end) / 2;
      return `M ${left+r} ${top} H ${start}
        C ${a} ${top} ${a} ${top-lift} ${peak} ${top-lift}
        C ${b} ${top-lift} ${b} ${top} ${end} ${top}
        H ${right-r} A ${r} ${r} 0 0 1 ${right} ${top+r}
        V ${bottom-r} A ${r} ${r} 0 0 1 ${right-r} ${bottom} H ${end}
        C ${b} ${bottom} ${b} ${bottom+lift} ${peak} ${bottom+lift}
        C ${a} ${bottom+lift} ${a} ${bottom} ${start} ${bottom}
        H ${left+r} A ${r} ${r} 0 0 1 ${left} ${bottom-r}
        V ${top+r} A ${r} ${r} 0 0 1 ${left+r} ${top} Z`.replace(/\s+/g, ' ');
    }
    bar.style.setProperty('--nav-face', `path("${contour(3)}")`);
    bar.style.setProperty('--nav-rim', `path(evenodd, "${contour(0)} ${contour(5)}")`);
  }

  bar.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    hovered = event.target.closest('a');
    draw();
  });
  bar.addEventListener('pointerleave', () => { hovered = null; draw(); });
  bar.addEventListener('focusin', draw);
  bar.addEventListener('focusout', () => queueMicrotask(draw));
  bar.querySelector('.nav-links').addEventListener('scroll', draw, { passive: true });
  new ResizeObserver(draw).observe(bar);
  motion.addEventListener('change', draw);
  draw();
}

document.addEventListener('DOMContentLoaded', () => {
  initElasticNav();
  initReadingProgress();
  initPhotoPortfolio();
  cargarArticulosBlog();
  initCategoryModal();
});
