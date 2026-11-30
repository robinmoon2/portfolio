// =====================================================================
// Portfolio – shared script for every page.
// Project content lives in data/projects.js (window.PROJECTS).
// =====================================================================
(function () {
  'use strict';

  const PROJECTS = window.PROJECTS || [];
  const CV_URL = 'CV.pdf';
  const SITE_NAME = "Robin L'hyver";

  const LINKS = {
    linkedin: 'https://www.linkedin.com/in/robin-lhyver/',
    github: 'https://github.com/robinmoon2',
    email: 'mailto:robinlhyver@gmail.com',
  };

  // Escape text before putting it into HTML.
  const esc = s =>
    String(s ?? '').replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const projectUrl = p => `project.html?id=${encodeURIComponent(p.slug)}`;

  // -------------------------------------------------------------------
  // 1. Shared layout: header, footer, résumé modal
  // -------------------------------------------------------------------
  const LOGO_SVG = `
    <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true">
      <circle cx="20" cy="7" r="4.5"/>
      <circle cx="8" cy="32" r="4.5"/>
      <circle cx="32" cy="32" r="4.5"/>
      <path d="M20 11.5v8.5M20 20l-9 8.5M20 20l9 8.5M12.5 32h15"/>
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
          <li><a href="index.html#about" data-nav="about">About</a></li>
          <li><a href="${CV_URL}" data-cv>Résumé</a></li>
          <li><a href="index.html#contact" data-nav="contact">Contact</a></li>
        </ul>
      </nav>`;

    // Active link
    const page = document.body.dataset.page;
    if (page === 'projects' || page === 'project') {
      el.querySelector('[data-nav="projects"]').classList.add('active');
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
        <span>© ${new Date().getFullYear()} ${esc(SITE_NAME)}</span>
        <div class="footer-social">
          <a href="${LINKS.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>
          <a href="${LINKS.github}" target="_blank" rel="noopener" aria-label="GitHub"><i class="fab fa-github"></i></a>
          <a href="${LINKS.email}" aria-label="E-mail"><i class="fas fa-envelope"></i></a>
        </div>
      </div>`;
  }

  // -------------------------------------------------------------------
  // 2. Résumé viewer (PDF.js) – renders every page of CV.pdf
  // -------------------------------------------------------------------
  function setupCvModal() {
    const modal = document.createElement('div');
    modal.id = 'cv-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Résumé');
    modal.innerHTML = `
      <div class="cv-toolbar">
        <a href="${CV_URL}" download><i class="fas fa-download"></i> Download</a>
        <button id="close-btn" aria-label="Close"><i class="fas fa-xmark"></i></button>
      </div>
      <div id="viewer-wrap"></div>`;
    document.body.appendChild(modal);

    const wrap = modal.querySelector('#viewer-wrap');
    let rendered = false;

    async function render() {
      if (rendered) return;
      if (!window.pdfjsLib) throw new Error('PDF.js not loaded');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const pdf = await window.pdfjsLib.getDocument(CV_URL).promise;
      const scale = Math.min(2, (window.devicePixelRatio || 1) * 1.5);
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width;
        canvas.height = vp.height;
        canvas.style.width = `${vp.width / scale * 1.5}px`;
        wrap.appendChild(canvas);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      }
      rendered = true;
    }

    async function open() {
      modal.classList.add('open');
      document.body.classList.add('modal-open');
      try {
        await render();
      } catch (err) {
        console.error(err);
        // Fallback: open the PDF directly in the browser
        close();
        window.open(CV_URL, '_blank');
      }
    }

    function close() {
      modal.classList.remove('open');
      document.body.classList.remove('modal-open');
    }

    document.addEventListener('click', e => {
      const trigger = e.target.closest('[data-cv]');
      if (trigger) {
        e.preventDefault();
        open();
      }
    });
    modal.querySelector('#close-btn').addEventListener('click', close);
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target === wrap) close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('open')) close();
    });
  }

  // -------------------------------------------------------------------
  // 3. Project cards
  // -------------------------------------------------------------------
  function renderCard(p, { showTags = false } = {}) {
    const tags = showTags
      ? `<div class="tags">${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>`
      : '';
    return `
      <a class="card" href="${projectUrl(p)}">
        <img class="card-img" src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" />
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
    grid.innerHTML = (featured.length ? featured : PROJECTS).slice(0, 3).map(p => renderCard(p)).join('');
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
      grid.innerHTML = list.map(p => renderCard(p, { showTags: true })).join('');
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

    const section = (title, body) => (body ? `<section><h2>${title}</h2>${body}</section>` : '');
    const highlights = p.highlights && p.highlights.length
      ? `<ul>${p.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>`
      : '';
    const gallery = p.gallery && p.gallery.length
      ? `<div class="gallery">${p.gallery.map(src => `<img src="${esc(src)}" alt="${esc(p.title)}" loading="lazy" />`).join('')}</div>`
      : '';

    root.innerHTML = `
      <p class="breadcrumb"><a href="projects.html">Projects</a> / ${esc(p.title)}</p>

      <header class="detail-head">
        <h1>${esc(p.title)}</h1>
        <p class="lead">${esc(p.summary)}</p>
        <div class="detail-meta">
          ${p.status ? `<span class="status">${esc(p.status)}</span>` : ''}
          <div class="tags">${p.tags.map(t => `<a class="tag" href="projects.html?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>
        </div>
      </header>

      <img class="detail-hero" src="${esc(p.image)}" alt="${esc(p.title)}" />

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
  }

  // -------------------------------------------------------------------
  renderHeader();
  renderFooter();
  setupCvModal();
  renderFeatured();
  renderProjectList();
  renderProjectDetail();
})();
