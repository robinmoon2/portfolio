// =====================================================================
// Portfolio – shared script for every page.
// Project content lives in data/projects.js (window.PROJECTS).
// =====================================================================
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const PROJECTS = window.PROJECTS || [];
  const FALLBACK_IMG = 'images/work_in_progress.webp';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Resume in both languages; the viewer has an EN/FR switch.
  const CV_FILES = { en: 'assets/CV_english.pdf', fr: 'assets/CV.pdf' };
  const CV_URL = CV_FILES.en;
  const SITE_NAME = "Robin L'hyver";
  // Public address of the site (keep in sync with the <head> tags and sitemap.xml)
  const SITE_URL = 'https://robinmoon2.github.io/portfolio/';

  const LINKS = {
    linkedin: 'https://www.linkedin.com/in/robin-lhyver/',
    github: 'https://github.com/robinmoon2',
    email: 'mailto:robinlhyver@protonmail.com',
  };

  // Escape text before putting it into HTML.
  const esc = s =>
    String(s ?? '').replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const projectUrl = p => `project.html?id=${encodeURIComponent(p.slug)}`;

  // -------------------------------------------------------------------
  // 1. Shared layout: header, footer, resume modal
  // -------------------------------------------------------------------
  // top-down mobile robot: chassis, two wheels, lidar with a scan ray
  const LOGO_SVG = `
    <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true">
      <rect x="10" y="8" width="20" height="25" rx="5"/>
      <rect x="4" y="14" width="5" height="13" rx="1.5" fill="currentColor" stroke="none"/>
      <rect x="31" y="14" width="5" height="13" rx="1.5" fill="currentColor" stroke="none"/>
      <circle cx="20" cy="21" r="4.5"/>
      <path d="M20 16.5V4" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2 2.5"/>
    </svg>`;

  function renderHeader() {
    const el = document.getElementById('site-header');
    if (!el) return;
    el.className = 'site-header';
    el.innerHTML = `
      <nav class="container nav" aria-label="Main">
        <a href="index.html" class="brand">${LOGO_SVG}<span>${esc(SITE_NAME)}</span></a>
        <button class="nav-toggle" aria-label="Open menu" aria-expanded="false"><i class="fas fa-bars"></i></button>
        <ul class="nav-links">
          <li><a href="projects.html" data-nav="projects">Projects</a></li>
          <li><a href="about.html" data-nav="about">About</a></li>
          <li><a href="${CV_URL}" data-cv>Resume</a></li>
          <li><a href="index.html#contact" data-nav="contact">Contact</a></li>
        </ul>
      </nav>`;

    // Active link. The pill behind it carries a view-transition-name, so when
    // you change page it slides from the old menu item to the new one.
    const page = document.body.dataset.page;
    const current = page === 'projects' || page === 'project' ? 'projects' : page === 'about' ? 'about' : null;
    if (current) {
      const link = el.querySelector(`[data-nav="${current}"]`);
      link.classList.add('active');
      link.insertAdjacentHTML('afterbegin', '<span class="nav-pill" aria-hidden="true"></span>');
    }

    // Mobile menu
    const toggle = el.querySelector('.nav-toggle');
    const links = el.querySelector('.nav-links');
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.innerHTML = open ? '<i class="fas fa-xmark"></i>' : '<i class="fas fa-bars"></i>';
    });
    links.addEventListener('click', e => {
      if (e.target.closest('a')) {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.innerHTML = '<i class="fas fa-bars"></i>';
      }
    });

    // Home page: "Contact" is the active link while the contact panel is on screen
    const contact = document.getElementById('contact');
    if (contact) {
      const contactLink = el.querySelector('[data-nav="contact"]');
      // arriving from another page via index.html#contact: show it straight away
      if (location.hash === '#contact') {
        const section = contact.closest('.section') || contact;
        section.querySelectorAll('[data-reveal]').forEach(r => r.classList.add('in'));
        contactLink.classList.add('active');
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          contactLink.classList.toggle('active', entry.isIntersecting);
        }, { rootMargin: '-80px 0px -35% 0px' }).observe(contact);
      }
    }

    // Border under the header once the page is scrolled
    const onScroll = () => el.classList.toggle('scrolled', window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function renderFooter() {
    const el = document.getElementById('site-footer');
    if (!el) return;
    el.className = 'site-footer';
    el.innerHTML = `
      <div class="container">
        <span class="sys">© ${new Date().getFullYear()} ${esc(SITE_NAME)}</span>
        <div class="footer-social">
          <a class="social-big" href="${LINKS.linkedin}" target="_blank" rel="noopener"><i class="fab fa-linkedin" aria-hidden="true"></i> LinkedIn</a>
          <a class="social-big" href="${LINKS.github}" target="_blank" rel="noopener"><i class="fab fa-github" aria-hidden="true"></i> GitHub</a>
          <a class="social-big" href="${LINKS.email}" target="_blank" rel="noopener"><i class="fas fa-envelope" aria-hidden="true"></i> E-mail</a>
        </div>
      </div>`;
  }

  // -------------------------------------------------------------------
  // Anchors: smooth scroll for links within the same page, instant jump on arrival
  // -------------------------------------------------------------------
  function setupAnchors() {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href*="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(a.href, location.href);
      const page = path => path.replace(/index\.html$/, '');
      if (url.origin !== location.origin || page(url.pathname) !== page(location.pathname) || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      history.pushState(null, '', url.hash);
    });

    // Coming from another page (e.g. about.html → index.html#contact): fonts and
    // JS-rendered content can shift the layout after the browser's first jump,
    // so re-align once everything is ready, unless the visitor has scrolled meanwhile.
    if (!location.hash) return;
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) return;
    let userScrolled = false;
    const mark = () => { userScrolled = true; };
    ['wheel', 'touchmove', 'keydown'].forEach(t => window.addEventListener(t, mark, { once: true, passive: true }));
    const align = () => { if (!userScrolled) target.scrollIntoView({ block: 'start' }); };
    align();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(align);
    window.addEventListener('load', align, { once: true });
  }

  // -------------------------------------------------------------------
  // Page transition fallback (Firefox and other browsers without
  // cross-document View Transitions). Chrome / Edge / Safari use the CSS
  // version (see PAGE TRANSITION in style.css) and skip all of this.
  //   leave: the page content fades out, then the browser navigates
  //   enter: the content fades in (CSS, class set in <head>) and the
  //          highlight pill slides from where it was on the previous page
  // -------------------------------------------------------------------
  function setupPageFallback() {
    const root = document.documentElement;
    if (!root.classList.contains('vt-fallback') || reduceMotion) return;
    const KEY = 'nav-pill-from';

    // enter: slide the pill from its previous position
    const pill = document.querySelector('.nav-pill');
    let from = null;
    try { from = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (_) { /* private mode */ }
    if (pill && pill.animate) {
      const to = pill.getBoundingClientRect();
      if (from && to.width && from.width) {
        pill.animate([
          { transform: `translateX(${from.left - to.left}px) scaleX(${from.width / to.width})` },
          { transform: 'none' },
        ], { duration: 500, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' });
        pill.style.transformOrigin = 'left center';
      } else if (to.width) {
        pill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 120, easing: 'ease-out', fill: 'backwards' });
      }
    }

    // leave: fade out, remember where the pill was, then go
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-cv')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/(\.html|\/)$/.test(url.pathname)) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page
      e.preventDefault();
      const p = document.querySelector('.nav-pill');
      const r = p && p.getBoundingClientRect();
      try { sessionStorage.setItem(KEY, JSON.stringify(r && r.width ? { left: r.left, width: r.width } : null)); } catch (_) { /* ignore */ }
      root.classList.add('vt-leaving');
      setTimeout(() => { location.href = url.href; }, 260);
    });
    // coming back with the browser's back button (page restored from cache)
    window.addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('vt-leaving'); });
  }

  // -------------------------------------------------------------------
  // 2. Resume viewer (PDF.js) – renders every page of the resume,
  //    in English or French (switch in the top-right corner)
  // -------------------------------------------------------------------
  function setupCvModal() {
    const LANG_KEY = 'cv-lang';
    let lang = 'en';
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (CV_FILES[saved]) lang = saved;
    } catch (_) { /* storage blocked: keep English */ }

    const modal = document.createElement('div');
    modal.id = 'cv-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Resume');
    modal.innerHTML = `
      <div class="cv-toolbar">
        <div class="cv-lang" role="radiogroup" aria-label="Resume language">
          <span class="cv-lang-thumb" aria-hidden="true"></span>
          <button type="button" role="radio" data-lang="en" aria-label="English">EN</button>
          <button type="button" role="radio" data-lang="fr" aria-label="Français">FR</button>
        </div>
        <a id="cv-download" href="${CV_FILES[lang]}" download><i class="fas fa-download"></i> Download</a>
        <button id="close-btn" aria-label="Close"><i class="fas fa-xmark"></i></button>
      </div>
      <div id="viewer-wrap"></div>`;
    document.body.appendChild(modal);

    const wrap = modal.querySelector('#viewer-wrap');
    const switcher = modal.querySelector('.cv-lang');
    const download = modal.querySelector('#cv-download');

    // One container per language, rendered once and kept, so switching back is instant.
    const pages = {};
    const renders = {};
    for (const l of Object.keys(CV_FILES)) {
      pages[l] = document.createElement('div');
      pages[l].className = 'cv-pages';
      pages[l].lang = l;
      wrap.appendChild(pages[l]);
    }

    // PDF.js (~300 KB) is only downloaded the first time the Resume is opened,
    // so normal page visits stay light.
    const PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    let pdfJsPromise = null;
    function loadPdfJs() {
      if (window.pdfjsLib) return Promise.resolve();
      if (!pdfJsPromise) {
        pdfJsPromise = new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = PDFJS_URL;
          s.onload = resolve;
          s.onerror = () => { pdfJsPromise = null; reject(new Error('PDF.js failed to load')); };
          document.head.appendChild(s);
        });
      }
      return pdfJsPromise;
    }

    async function renderPdf(l) {
      await loadPdfJs();
      if (!window.pdfjsLib) throw new Error('PDF.js not loaded');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      // Fetch with cache: 'no-cache' so the browser always checks for a newer PDF
      // (a cached old copy is never shown after the resume is replaced).
      const res = await fetch(CV_FILES[l], { cache: 'no-cache' });
      if (!res.ok) throw new Error(`${CV_FILES[l]}: HTTP ${res.status}`);
      const data = new Uint8Array(await res.arrayBuffer());
      const pdf = await window.pdfjsLib.getDocument({ data }).promise;
      const scale = Math.min(2, (window.devicePixelRatio || 1) * 1.5);
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width;
        canvas.height = vp.height;
        canvas.style.width = `${vp.width / scale * 1.5}px`;
        pages[l].appendChild(canvas);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      }
    }

    // Each language is rendered at most once; a failed render can be retried.
    function render(l) {
      if (!renders[l]) {
        renders[l] = renderPdf(l).catch(err => {
          delete renders[l];
          pages[l].replaceChildren();
          throw err;
        });
      }
      return renders[l];
    }

    function setLang(l) {
      lang = l;
      try { localStorage.setItem(LANG_KEY, l); } catch (_) { /* ignore */ }
      switcher.dataset.active = l;
      switcher.querySelectorAll('[data-lang]').forEach(b => {
        const on = b.dataset.lang === l;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      for (const k of Object.keys(pages)) pages[k].hidden = k !== l;
      download.href = CV_FILES[l];
      wrap.scrollTop = 0;
    }

    async function show(l) {
      setLang(l);
      try {
        await render(l);
      } catch (err) {
        console.error(err);
        // Fallback: open the PDF directly in the browser
        if (lang === l && modal.classList.contains('open')) {
          close();
          window.open(CV_FILES[l], '_blank');
        }
      }
    }

    function open() {
      modal.classList.add('open');
      document.body.classList.add('modal-open');
      show(lang);
    }

    function close() {
      modal.classList.remove('open');
      document.body.classList.remove('modal-open');
    }

    setLang(lang);

    switcher.addEventListener('click', e => {
      const b = e.target.closest('[data-lang]');
      if (b && b.dataset.lang !== lang) show(b.dataset.lang);
    });
    // Arrow keys move between the two options, like a radio group.
    switcher.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const next = lang === 'en' ? 'fr' : 'en';
      show(next);
      switcher.querySelector(`[data-lang="${next}"]`).focus();
    });

    document.addEventListener('click', e => {
      const trigger = e.target.closest('[data-cv]');
      if (trigger) {
        e.preventDefault();
        open();
      }
    });
    modal.querySelector('#close-btn').addEventListener('click', close);
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target === wrap || e.target.classList.contains('cv-pages')) close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('open')) close();
    });
  }

  // -------------------------------------------------------------------
  // 3. Project cards
  // -------------------------------------------------------------------
  // Scroll reveal for elements marked [data-reveal]
  let revealObserver = null;
  function reveal(root = document) {
    const items = root.querySelectorAll('[data-reveal]:not(.in)');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(el => el.classList.add('in'));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting) { e.target.classList.add('in'); revealObserver.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px' });
    }
    items.forEach(el => revealObserver.observe(el));
  }

  const isWip = s => /progress|develop|v2|wip|ongoing/i.test(s || '');

  function renderCard(p, { showTags = false, order = 0 } = {}) {
    const n = PROJECTS.indexOf(p) + 1;
    const tags = showTags
      ? `<div class="tags">${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>`
      : '';
    return `
      <a class="card" href="${projectUrl(p)}" data-reveal style="--d:${order * 90}ms">
        <div class="silk">
          <span>U${n} · P-${String(n).padStart(2, '0')}</span>
          <span><span class="led ${isWip(p.status) ? 'led-warn' : ''}"></span>${esc(isWip(p.status) ? 'WIP' : 'DONE')}</span>
        </div>
        <div class="card-media">
          <img class="card-img" src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy"
               onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" />
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(p.title)}</h3>
          <div class="card-row">
            <p class="card-summary">${esc(p.summary)}</p>
            <i class="fas fa-arrow-right card-arrow" aria-hidden="true"></i>
          </div>
          ${tags}
        </div>
      </a>`;
  }

  function renderFeatured() {
    const grid = document.getElementById('featured-grid');
    if (!grid) return;
    const featured = PROJECTS.filter(p => p.featured);
    grid.innerHTML = (featured.length ? featured : PROJECTS).slice(0, 3).map((p, i) => renderCard(p, { order: i })).join('');
    reveal(grid);
  }

  function renderProjectList() {
    const grid = document.getElementById('projects-grid');
    if (!grid) return;
    const filters = document.getElementById('filters');

    const allTags = [...new Set(PROJECTS.flatMap(p => p.tags))].sort((a, b) => a.localeCompare(b));
    let current = new URLSearchParams(location.search).get('tag') || 'All';
    if (current !== 'All' && !allTags.includes(current)) current = 'All';

    function draw() {
      filters.innerHTML = ['All', ...allTags]
        .map(t => `<button class="filter${t === current ? ' active' : ''}" data-tag="${esc(t)}">${esc(t)}</button>`)
        .join('');
      const list = current === 'All' ? PROJECTS : PROJECTS.filter(p => p.tags.includes(current));
      grid.innerHTML = list.map((p, i) => renderCard(p, { showTags: true, order: i % 3 })).join('');
      reveal(grid);
    }

    filters.addEventListener('click', e => {
      const btn = e.target.closest('.filter');
      if (!btn) return;
      current = btn.dataset.tag;
      const url = new URL(location.href);
      if (current === 'All') url.searchParams.delete('tag');
      else url.searchParams.set('tag', current);
      history.replaceState(null, '', url);
      draw();
    });

    draw();
  }

  // -------------------------------------------------------------------
  // 4. Project detail page
  // -------------------------------------------------------------------
  function renderProjectDetail() {
    const root = document.getElementById('project-detail');
    if (!root) return;

    const id = new URLSearchParams(location.search).get('id');
    const index = PROJECTS.findIndex(p => p.slug === id);

    if (index === -1) {
      document.title = `Project not found – ${SITE_NAME}`;
      // Tell search engines not to index unknown ?id= values
      const robots = document.createElement('meta');
      robots.name = 'robots';
      robots.content = 'noindex';
      document.head.appendChild(robots);
      root.innerHTML = `
        <div class="empty">
          <h1>Project not found</h1>
          <p>This project doesn't exist (anymore).</p>
          <p style="margin-top:1.5rem"><a class="btn" href="projects.html">All projects <span class="arrow">→</span></a></p>
        </div>`;
      return;
    }

    const p = PROJECTS[index];
    const prev = PROJECTS[index - 1];
    const next = PROJECTS[index + 1];
    document.title = `${p.title} – ${SITE_NAME}`;
    // Per-project search snippet and canonical URL (Google runs this JS when indexing)
    document.querySelector('meta[name="description"]')?.setAttribute('content', p.summary);
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = `${SITE_URL}project.html?id=${encodeURIComponent(p.slug)}`;
    document.head.appendChild(canonical);

    const section = (title, body) => (body ? `<section><h2>${title}</h2>${body}</section>` : '');
    const highlights = p.highlights && p.highlights.length
      ? `<ul>${p.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>`
      : '';
    // Viewer items: the main image first, then the gallery.
    // A gallery entry can be 'path.png' or { src: 'path.png', caption: 'Text' }.
    const shots = [{ src: p.image, caption: p.title }].concat(
      (p.gallery || []).map(g => (typeof g === 'string' ? { src: g, caption: '' } : g)).filter(g => g && g.src)
    );
    const gallery = shots.length > 1
      ? `<div class="gallery">${shots.slice(1).map((g, i) => `
          <button class="gallery-item" type="button" data-shot="${i + 1}" aria-label="Open image ${i + 2} of ${shots.length} full screen">
            <img src="${esc(g.src)}" alt="${esc(g.caption || p.title)}" loading="lazy" />
            <span class="zoom-badge" aria-hidden="true"><i class="fas fa-expand"></i></span>
          </button>`).join('')}</div>`
      : '';

    root.innerHTML = `
      <p class="breadcrumb"><a href="projects.html">Projects</a> / ${esc(p.title)}</p>

      <header class="detail-head">
        <h1>${esc(p.title)}</h1>
        <p class="lead">${esc(p.summary)}</p>
        <div class="detail-meta">
          ${p.status ? `<span class="status"><span class="led ${isWip(p.status) ? 'led-warn' : ''}"></span>${esc(p.status)}</span>` : ''}
          <div class="tags">${p.tags.map(t => `<a class="tag" href="projects.html?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>
        </div>
      </header>

      <button class="detail-hero" type="button" data-shot="0" aria-label="Open the main image full screen">
        <img src="${esc(p.image)}" alt="${esc(p.title)}"
             onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" />
        <span class="zoom-badge" aria-hidden="true"><i class="fas fa-expand"></i> Full screen</span>
      </button>

      <div class="detail-body">
        <div>
          ${section('Overview', p.overview ? `<p>${esc(p.overview)}</p>` : '')}
          ${section('What I built', highlights)}
          ${section('What I learned', p.learned ? `<p>${esc(p.learned)}</p>` : '')}
          ${section('Gallery', gallery)}
        </div>
        <aside>
          <div class="aside-card">
            <h3>Tech stack</h3>
            <div class="tags">${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
            ${p.github ? `<a class="btn" href="${esc(p.github)}" target="_blank" rel="noopener"><i class="fab fa-github"></i> View on GitHub</a>` : ''}
          </div>
        </aside>
      </div>

      <nav class="pager" aria-label="Other projects">
        ${prev ? `<a class="prev" href="${projectUrl(prev)}"><small>← Previous</small><span>${esc(prev.title)}</span></a>` : ''}
        ${next ? `<a class="next" href="${projectUrl(next)}"><small>Next →</small><span>${esc(next.title)}</span></a>` : ''}
      </nav>`;

    // the main image may have fallen back to the placeholder
    const heroImg = root.querySelector('.detail-hero img');
    heroImg.addEventListener('error', () => { shots[0].src = FALLBACK_IMG; }, { once: true });

    const openShot = setupLightbox(shots, p.title);
    root.addEventListener('click', e => {
      const btn = e.target.closest('[data-shot]');
      if (btn) openShot(Number(btn.dataset.shot), btn);
    });
  }

  // -------------------------------------------------------------------
  // 5. Lightbox: full-screen, uncropped image viewer
  // -------------------------------------------------------------------
  function setupLightbox(shots, title) {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image viewer');
    box.hidden = true;
    box.innerHTML = `
      <div class="lb-top">
        <span class="lb-count"></span>
        <div class="lb-actions">
          <a class="lb-btn lb-open" target="_blank" rel="noopener" aria-label="Open the original image in a new tab"><i class="fas fa-up-right-from-square"></i></a>
          <button class="lb-btn lb-close" type="button" aria-label="Close"><i class="fas fa-xmark"></i></button>
        </div>
      </div>
      <button class="lb-nav lb-prev" type="button" aria-label="Previous image"><i class="fas fa-chevron-left"></i></button>
      <figure class="lb-stage">
        <img class="lb-img" alt="" />
        <figcaption class="lb-caption"></figcaption>
      </figure>
      <button class="lb-nav lb-next" type="button" aria-label="Next image"><i class="fas fa-chevron-right"></i></button>`;
    document.body.appendChild(box);

    const img = box.querySelector('.lb-img');
    const count = box.querySelector('.lb-count');
    const caption = box.querySelector('.lb-caption');
    const openLink = box.querySelector('.lb-open');
    const many = shots.length > 1;
    box.querySelectorAll('.lb-nav').forEach(b => { b.hidden = !many; });

    let current = 0, opener = null;

    function show(i) {
      current = (i + shots.length) % shots.length;
      const s = shots[current];
      img.classList.remove('ready');
      img.onload = () => img.classList.add('ready');
      img.src = s.src;
      img.alt = s.caption || title;
      if (img.complete) img.classList.add('ready');
      count.textContent = many ? `${current + 1} / ${shots.length}` : '';
      caption.textContent = s.caption || '';
      caption.hidden = !s.caption;
      openLink.href = s.src;
      // preload the neighbours
      if (many) [current + 1, current - 1].forEach(k => { new Image().src = shots[(k + shots.length) % shots.length].src; });
    }

    function open(i, from) {
      opener = from || null;
      show(i);
      box.hidden = false;
      document.body.classList.add('modal-open');
      box.querySelector('.lb-close').focus();
    }

    function close() {
      box.hidden = true;
      document.body.classList.remove('modal-open');
      if (opener) opener.focus();
    }

    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', () => show(current - 1));
    box.querySelector('.lb-next').addEventListener('click', () => show(current + 1));
    // click on the dark background (not on the image or a control) closes
    box.addEventListener('click', e => {
      if (e.target === box || e.target.classList.contains('lb-stage')) close();
    });
    document.addEventListener('keydown', e => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' && many) show(current + 1);
      else if (e.key === 'ArrowLeft' && many) show(current - 1);
    });
    // swipe left / right on touch screens
    let startX = null;
    box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') startX = e.clientX; });
    box.addEventListener('pointerup', e => {
      if (startX === null || !many) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    });

    return open;
  }

  // -------------------------------------------------------------------
  renderHeader();
  setupAnchors();
  setupPageFallback();
  renderFooter();
  setupCvModal();
  renderFeatured();
  renderProjectList();
  renderProjectDetail();
  reveal();
})();
