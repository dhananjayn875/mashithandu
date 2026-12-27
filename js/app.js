/**
 * MASHITHANDU (മഷിത്തണ്ട്) - GHSS Punkunnam 1991 SSLC Batch
 * Interactive Core Application
 */

document.addEventListener('DOMContentLoaded', () => {
  const PAGE_SIZE = 48;

  // Hydrate static media slots from centralized MEDIA_CONFIG
  if (window.MEDIA_CONFIG && typeof window.MEDIA_CONFIG.hydrateStaticMedia === 'function') {
    window.MEDIA_CONFIG.hydrateStaticMedia(document);
  }

  // Application State
  const state = {
    allPhotos: [],
    filteredPhotos: [],
    currentCategory: 'all',
    currentReunionFilter: 'all',
    searchQuery: '',
    visibleCount: PAGE_SIZE,
    viewMode: 'grid', // 'grid' or 'masonry'
    activeLightboxIndex: 0,
    isPlayingAudio: false,
    audioContext: null,
    audioMelodyTimer: null,
    memories: []
  };

  function resolveMedia(relPath, variant = 'full') {
    if (!relPath) return '';
    if (window.MEDIA_CONFIG && typeof window.MEDIA_CONFIG.resolve === 'function') {
      return window.MEDIA_CONFIG.resolve(relPath, variant);
    }
    return relPath;
  }

  function resolveFallbackMedia(variant = 'full') {
    if (window.MEDIA_CONFIG && typeof window.MEDIA_CONFIG.resolveSlot === 'function') {
      return window.MEDIA_CONFIG.resolveSlot('fallback', variant);
    }
    return '';
  }

  function resolvePhotoUrl(photo, variant = 'thumb') {
    if (!photo) return '';
    const raw = photo.path || photo.src || photo.image || '';
    if (!raw) return resolveFallbackMedia(variant);
    return resolveMedia(raw, variant);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function syncBodyModalLock() {
    const ids = ['lightboxModal', 'uploadModal', 'memoryModal', 'mobileDrawer'];
    const anyOpen = ids.some(id => {
      const el = document.getElementById(id);
      return el && (el.classList.contains('active') || el.classList.contains('open'));
    });
    document.body.classList.toggle('modal-open', anyOpen);
  }

  // Initialize Data
  initPhotos();
  initMemories();

  // Initialize UI Components
  initHeader();
  initReunionsCarousel();
  initGallery();
  initLightbox();
  initThenNowSlider();
  initTeachers();
  initMemoryWall();
  initUploadModal();
  initAudioEngine();
  initWhatsAppShareButtons();

  /* ==========================================================================
     Data Initialization
     ========================================================================== */
  function initPhotos() {
    let savedCustomPhotos = [];
    try {
      savedCustomPhotos = JSON.parse(localStorage.getItem('mashithandu_custom_photos') || '[]');
    } catch (e) {
      savedCustomPhotos = [];
    }
    const baseGallery = typeof GALLERY_DATA !== 'undefined' ? GALLERY_DATA : [];
    state.allPhotos = [...savedCustomPhotos, ...baseGallery];
    state.filteredPhotos = [...state.allPhotos];
  }

  function initMemories() {
    let savedMemories = [];
    try {
      savedMemories = JSON.parse(localStorage.getItem('mashithandu_memories') || '[]');
    } catch (e) {
      savedMemories = [];
    }
    const baseMemories = typeof INITIAL_MEMORIES !== 'undefined' ? INITIAL_MEMORIES : [];
    state.memories = [...savedMemories, ...baseMemories];
  }

  /* ==========================================================================
     Header & Navigation
     ========================================================================== */
  function initHeader() {
    const header = document.querySelector('.site-header');
    const sections = document.querySelectorAll('section[id]');
    const mobileNavLinks = document.querySelectorAll('.mobile-nav-item');

    window.addEventListener('scroll', () => {
      if (header) {
        if (window.scrollY > 30) {
          header.classList.add('scrolled');
        } else {
          header.classList.remove('scrolled');
        }
      }

      let currentSectionId = '';
      const scrollPos = window.scrollY + 200;

      sections.forEach(sec => {
        if (scrollPos >= sec.offsetTop && scrollPos < sec.offsetTop + sec.offsetHeight) {
          currentSectionId = sec.getAttribute('id');
        }
      });

      mobileNavLinks.forEach(link => {
        const href = (link.getAttribute('href') || '').replace('#', '');
        if (href === currentSectionId) {
          link.classList.add('active');
        } else {
          link.classList.remove('active');
        }
      });
    }, { passive: true });

    // Mobile / Tablet Navigation Drawer
    const btnMobileMenu = document.getElementById('btnMobileMenu');
    const mobileDrawer = document.getElementById('mobileDrawer');

    if (btnMobileMenu && mobileDrawer) {
      const closeDrawer = () => {
        mobileDrawer.classList.remove('active', 'open');
        btnMobileMenu.setAttribute('aria-expanded', 'false');
        mobileDrawer.setAttribute('aria-hidden', 'true');
        syncBodyModalLock();
      };

      const openDrawer = () => {
        mobileDrawer.classList.add('active');
        btnMobileMenu.setAttribute('aria-expanded', 'true');
        mobileDrawer.setAttribute('aria-hidden', 'false');
        syncBodyModalLock();
      };

      btnMobileMenu.addEventListener('click', () => {
        if (mobileDrawer.classList.contains('active') || mobileDrawer.classList.contains('open')) {
          closeDrawer();
        } else {
          openDrawer();
        }
      });

      mobileDrawer.addEventListener('click', (e) => {
        if (
          e.target === mobileDrawer ||
          e.target.closest('#mobileDrawerBackdrop, .mobile-drawer-backdrop, #btnCloseMobileDrawer, .btn-close-drawer, .mobile-drawer-close, [data-drawer-close], [data-close-drawer]') ||
          e.target.closest('a[href^="#"], .btn-open-upload-modal')
        ) {
          closeDrawer();
        }
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && (mobileDrawer.classList.contains('active') || mobileDrawer.classList.contains('open'))) {
          closeDrawer();
        }
      });
    }
  }

  /* ==========================================================================
     Interactive Magic Slate & Mashithandu Wiping Canvas
     ========================================================================== */
  function initMagicSlate() {
    const canvas = document.getElementById('slateCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let isDrawing = false;
    let hasWiped = false;
    let hasWipedAll = false;
    let lastCanvasWidth = 0;

    function resizeCanvas() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const currentWidth = Math.round(rect.width);
      if (!currentWidth || currentWidth === lastCanvasWidth) return;
      lastCanvasWidth = currentWidth;

      canvas.width = rect.width;
      canvas.height = rect.height;

      if (hasWipedAll) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        drawSlateSurface();
      }
    }

    function drawSlateSurface() {
      // Natural Slate texture base
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#222b25';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Slate subtle horizontal ruled lines (like old school slate)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let y = 30; y < canvas.height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(15, y);
        ctx.lineTo(canvas.width - 15, y);
        ctx.stroke();
      }

      // Slate chalk dust / speckle noise
      for (let i = 0; i < 400; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        ctx.fillStyle = `rgba(240, 240, 230, ${Math.random() * 0.08})`;
        ctx.fillRect(x, y, 1.5, 1.5);
      }

      const isNarrow = canvas.width < 360;
      const isMedium = canvas.width < 440;
      const titleSize = isNarrow ? 26 : (isMedium ? 30 : 36);
      const subSize = isNarrow ? 13 : (isMedium ? 14 : 16);
      const hintSize = isNarrow ? 11.5 : (isMedium ? 12.5 : 14);
      const maxTextWidth = Math.max(canvas.width - 24, 160);

      // Chalk written Malayalam text
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(250, 248, 240, 0.9)';

      // Title
      ctx.font = `bold ${titleSize}px "Noto Serif Malayalam", Georgia, serif`;
      ctx.fillText('മഷിത്തണ്ട്', canvas.width / 2, canvas.height / 2 - 36, maxTextWidth);

      // Subtitle
      ctx.font = `600 ${subSize}px "Gayathri", sans-serif`;
      ctx.fillStyle = 'rgba(231, 173, 82, 0.95)';
      ctx.fillText('GHSS Punkunnam • 1991 SSLC Batch', canvas.width / 2, canvas.height / 2 - 2, maxTextWidth);

      // Interactive Hint
      ctx.font = `${hintSize}px "Outfit", sans-serif`;
      ctx.fillStyle = 'rgba(240, 240, 230, 0.85)';
      ctx.fillText('Drag finger to wipe slate & reveal photo...', canvas.width / 2, canvas.height / 2 + 38, maxTextWidth);

      // Small flower / Peperomia stem illustration in chalk
      drawChalkLeaf(ctx, canvas.width / 2, canvas.height / 2 + 70);
    }

    function drawChalkLeaf(c, x, y) {
      c.strokeStyle = 'rgba(162, 219, 169, 0.8)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, 12, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(x, y + 12);
      c.lineTo(x, y + 24);
      c.stroke();
    }

    function eraseAt(x, y) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      const radius = 28;
      const gradient = ctx.createRadialGradient(x, y, 5, x, y, radius);
      gradient.addColorStop(0, 'rgba(0,0,0,1)');
      gradient.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      if (!hasWiped) {
        hasWiped = true;
        playWipeSound();
      }
    }

    function getCoords(e) {
      const rect = canvas.getBoundingClientRect();
      if (e.touches && e.touches.length > 0) {
        return {
          x: e.touches[0].clientX - rect.left,
          y: e.touches[0].clientY - rect.top
        };
      }
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    // Canvas Events (Mouse & Touch)
    canvas.addEventListener('mousedown', (e) => {
      isDrawing = true;
      const { x, y } = getCoords(e);
      eraseAt(x, y);
    });

    window.addEventListener('mouseup', () => { isDrawing = false; });

    canvas.addEventListener('mousemove', (e) => {
      if (!isDrawing) return;
      const { x, y } = getCoords(e);
      eraseAt(x, y);
    });

    canvas.addEventListener('touchstart', (e) => {
      isDrawing = true;
      const { x, y } = getCoords(e);
      eraseAt(x, y);
    }, { passive: true });

    window.addEventListener('touchend', () => { isDrawing = false; });

    canvas.addEventListener('touchmove', (e) => {
      if (!isDrawing) return;
      const { x, y } = getCoords(e);
      eraseAt(x, y);
    }, { passive: true });

    // Reset button
    const btnReset = document.getElementById('btnResetSlate');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        hasWiped = false;
        hasWipedAll = false;
        drawSlateSurface();
        showToast('സ്ലേറ്റ് വീണ്ടും തയ്യാറായി!');
      });
    }

    // Wipe all button
    const btnWipeAll = document.getElementById('btnWipeAllSlate');
    if (btnWipeAll) {
      btnWipeAll.addEventListener('click', () => {
        hasWiped = true;
        hasWipedAll = true;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
        playWipeSound();
        showToast('ഓർമ്മച്ചിത്രം വെളിച്ചത്തിലേക്ക്!');
      });
    }

    window.addEventListener('resize', resizeCanvas);
    setTimeout(resizeCanvas, 100);
  }

  /* ==========================================================================
     Onam Reunions Carousel (2023-2024 Real Archive)
     ========================================================================== */
  function initReunionsCarousel() {
    const track = document.getElementById('reunionsTrack');
    const prevBtn = document.getElementById('btnPrevReunion');
    const nextBtn = document.getElementById('btnNextReunion');

    if (!track) return;

    const reunions = typeof REUNIONS_DATA !== 'undefined' ? REUNIONS_DATA : [];

    // Render Reunion Cards
    track.innerHTML = reunions.map(r => {
      const photosCount = state.allPhotos.filter(p => p.reunion === r.id).length;
      const ordinal = getOrdinalSuffix(r.edition);
      const coverUrl = r.coverKey
        ? resolveMedia(r.coverKey, 'full')
        : (r.cover ? resolveMedia(r.cover, 'full') : resolveFallbackMedia('full'));

      return `
        <article class="reunion-card" data-reunion-id="${escapeHtml(r.id)}">
          <div class="reunion-card-media">
            <img class="reunion-card-img" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(r.title_ml)}" data-year="${escapeHtml(r.year)}" loading="lazy" onerror="this.onerror=null;this.src=getSvgFallback(this.alt, this.dataset.year)" />
            <span class="reunion-badge-edition">
              <span>★</span> ${r.edition}${ordinal} Reunion
            </span>
            <span class="reunion-badge-year">${escapeHtml(r.year)}</span>
          </div>
          <div class="reunion-card-body">
            <h3 class="reunion-card-title">${escapeHtml(r.title_ml)}</h3>
            <p class="reunion-card-theme">"${escapeHtml(r.theme)}"</p>
            <div class="reunion-card-meta">
              <div class="meta-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span><strong>Venue:</strong> ${escapeHtml(r.venue_ml)}</span>
              </div>
              <div class="meta-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                <span><strong>Date:</strong> ${escapeHtml(r.date)}</span>
              </div>
              <div class="meta-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                <span><strong>Attendees:</strong> ${escapeHtml(r.attendees)}</span>
              </div>
            </div>
            <div class="reunion-card-action">
              <button class="btn-filter-reunion" data-reunion="${escapeHtml(r.id)}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                <span>View Photos (${photosCount.toLocaleString('en-US')})</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    // Carousel buttons
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        track.scrollBy({ left: -340, behavior: 'smooth' });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        track.scrollBy({ left: 340, behavior: 'smooth' });
      });
    }

    // Click "View Photos" on any reunion card
    track.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-filter-reunion');
      if (!btn) return;
      const reunionId = btn.getAttribute('data-reunion');
      filterByReunion(reunionId);
    });
  }

  function syncFilterChipHighlight(targetCategory) {
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    const matchingChip = document.querySelector(`.filter-chip[data-category="${targetCategory}"]`);
    if (matchingChip) {
      matchingChip.classList.add('active');
    } else {
      const allChip = document.querySelector('.filter-chip[data-category="all"]');
      if (allChip) allChip.classList.add('active');
    }
  }

  function filterByReunion(reunionId) {
    state.currentCategory = 'all';
    state.currentReunionFilter = reunionId === 'all' ? 'all' : reunionId;
    state.searchQuery = '';
    state.visibleCount = PAGE_SIZE;

    const searchInput = document.getElementById('gallerySearch');
    if (searchInput) searchInput.value = '';

    const dropdown = document.getElementById('reunionSelect');
    if (dropdown) dropdown.value = state.currentReunionFilter;

    syncFilterChipHighlight(state.currentReunionFilter);
    applyFilters();

    const gallerySec = document.getElementById('gallery');
    if (gallerySec) {
      gallerySec.scrollIntoView({ behavior: 'smooth' });
    }
  }

  /* ==========================================================================
     Photo Gallery Engine (4 Event Folders + Clean Caption-Free Photos)
     ========================================================================== */
  function initGallery() {
    const reunions = typeof REUNIONS_DATA !== 'undefined' ? REUNIONS_DATA : [];
    const REUNION_IDS = new Set(reunions.map(r => r.id));

    // Populate Reunion Dropdown Options
    const select = document.getElementById('reunionSelect');
    if (select) {
      select.innerHTML = `
        <option value="all">All Folders (2017–2024)</option>
        ${reunions.map(r => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.title_en)} (${r.count})</option>`).join('')}
      `;
      select.addEventListener('change', (e) => {
        state.currentReunionFilter = e.target.value;
        state.currentCategory = 'all';
        syncFilterChipHighlight(state.currentReunionFilter);
        state.visibleCount = PAGE_SIZE;
        applyFilters();
      });
    }

    // Filter Chips
    const chipsContainer = document.getElementById('filterChips');
    if (chipsContainer) {
      chipsContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.filter-chip');
        if (!chip) return;
        const cat = chip.getAttribute('data-category');
        document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');

        if (REUNION_IDS.has(cat)) {
          state.currentReunionFilter = cat;
          state.currentCategory = 'all';
          if (select) select.value = cat;
        } else if (cat === 'all') {
          state.currentCategory = 'all';
          state.currentReunionFilter = 'all';
          if (select) select.value = 'all';
        } else {
          state.currentCategory = cat;
        }

        state.visibleCount = PAGE_SIZE;
        applyFilters();
      });
    }

    // Back to Folders button
    const btnBack = document.getElementById('btnBackToFolders');
    if (btnBack) {
      btnBack.addEventListener('click', () => {
        state.currentReunionFilter = 'all';
        state.currentCategory = 'all';
        state.searchQuery = '';
        state.visibleCount = PAGE_SIZE;
        const searchInput = document.getElementById('gallerySearch');
        if (searchInput) searchInput.value = '';
        if (select) select.value = 'all';
        syncFilterChipHighlight('all');
        applyFilters();
      });
    }

    // Live Search
    const searchInput = document.getElementById('gallerySearch');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        state.visibleCount = PAGE_SIZE;
        applyFilters();
      });
    }

    // View Mode Toggle (Grid vs Masonry)
    const btnGrid = document.getElementById('btnViewGrid');
    const btnMasonry = document.getElementById('btnViewMasonry');
    const galleryGrid = document.getElementById('galleryGrid');

    if (btnGrid && btnMasonry && galleryGrid) {
      btnGrid.addEventListener('click', () => {
        btnGrid.classList.add('active');
        btnMasonry.classList.remove('active');
        galleryGrid.classList.remove('masonry-view');
        state.viewMode = 'grid';
      });

      btnMasonry.addEventListener('click', () => {
        btnMasonry.classList.add('active');
        btnGrid.classList.remove('active');
        galleryGrid.classList.add('masonry-view');
        state.viewMode = 'masonry';
      });
    }

    // Initial render
    applyFilters();
  }

  function applyFilters() {
    state.filteredPhotos = state.allPhotos.filter(item => {
      // Category / aspect filter
      if (state.currentCategory !== 'all') {
        if (state.currentCategory === 'portrait') {
          if (item.aspect !== 'portrait') return false;
        } else if (state.currentCategory === 'reunions') {
          if (item.category !== 'reunion') return false;
        } else if (item.category !== state.currentCategory) {
          return false;
        }
      }

      // Reunion filter
      if (state.currentReunionFilter !== 'all') {
        if (item.reunion !== state.currentReunionFilter) return false;
      }

      // Search query (Malayalam/English title, date, year, slug, venue, category)
      if (state.searchQuery) {
        const q = state.searchQuery;
        const haystack = [
          item.title_ml,
          item.title_en,
          item.desc_ml,
          item.venue_ml,
          item.date,
          item.year,
          item.slug,
          item.category,
          item.reunion_name_ml
        ].map(v => String(v || '').toLowerCase()).join(' ');
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    renderGallery();
  }

  function getPaginationContainer(grid) {
    let pagination = document.getElementById('galleryPagination');
    if (!pagination && grid && grid.parentElement) {
      pagination = document.createElement('div');
      pagination.id = 'galleryPagination';
      pagination.className = 'gallery-pagination';
      grid.insertAdjacentElement('afterend', pagination);
    }
    return pagination;
  }

  function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    const countBadge = document.getElementById('galleryCountBadge');
    const folderHeader = document.getElementById('folderHeader');
    const folderTitle = document.getElementById('folderTitle');
    const folderMeta = document.getElementById('folderMeta');
    const toolbar = document.querySelector('.gallery-toolbar');
    if (!grid) return;

    const pagination = getPaginationContainer(grid);
    const reunions = typeof REUNIONS_DATA !== 'undefined' ? REUNIONS_DATA : [];
    const showingFolders = state.currentReunionFilter === 'all' && state.currentCategory === 'all' && !state.searchQuery;

    // 4 Event Folders Landing View
    if (showingFolders) {
      grid.classList.add('folders-view');
      grid.classList.remove('masonry-view');
      if (folderHeader) folderHeader.style.display = 'none';
      if (toolbar) toolbar.style.display = 'none';
      if (pagination) pagination.innerHTML = '';

      grid.innerHTML = reunions.map(r => {
        const coverUrl = resolvePhotoUrl({ path: r.coverKey }, 'full');
        const count = state.allPhotos.filter(p => p.reunion === r.id).length;
        return `
          <button type="button" class="event-folder-card" data-folder="${escapeHtml(r.id)}">
            <div class="folder-tab" aria-hidden="true"></div>
            <div class="folder-cover-wrap">
              <img class="folder-cover-img" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(r.title_en)}" loading="lazy" />
              <div class="folder-cover-scrim"></div>
              <span class="folder-count-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                ${count} Photos
              </span>
            </div>
            <div class="folder-info">
              <h3 class="folder-title">${escapeHtml(r.title_en)}</h3>
              <p class="folder-date">${escapeHtml(r.date)}</p>
            </div>
          </button>
        `;
      }).join('');

      grid.querySelectorAll('.event-folder-card').forEach(card => {
        card.addEventListener('click', () => {
          const rid = card.getAttribute('data-folder');
          state.currentReunionFilter = rid;
          state.currentCategory = 'all';
          state.visibleCount = PAGE_SIZE;
          const select = document.getElementById('reunionSelect');
          if (select) select.value = rid;
          syncFilterChipHighlight(rid);
          applyFilters();
          const sec = document.getElementById('gallery');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
      return;
    }

    // Inside Selected Event Folder (clean caption-free photo grid)
    grid.classList.remove('folders-view');
    if (state.viewMode === 'masonry') grid.classList.add('masonry-view');
    if (toolbar) toolbar.style.display = '';
    const activeReunion = reunions.find(r => r.id === state.currentReunionFilter);
    if (folderHeader) {
      folderHeader.style.display = 'flex';
      if (folderTitle) folderTitle.textContent = activeReunion ? activeReunion.title_en : 'Photos';
      if (folderMeta) folderMeta.textContent = activeReunion ? `${activeReunion.date} • ${state.filteredPhotos.length} Photos` : `${state.filteredPhotos.length} Photos`;
    }

    const total = state.filteredPhotos.length;

    if (countBadge) {
      countBadge.textContent = `${total.toLocaleString('en-US')} Photos`;
    }

    if (total === 0) {
      if (pagination) pagination.innerHTML = '';
      grid.innerHTML = `
        <div class="gallery-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          <h3 class="gallery-empty-title">No photos found</h3>
          <button id="btnResetFilters" style="margin-top: 1rem;" class="btn-primary">Back to Folders</button>
        </div>
      `;
      const btnReset = document.getElementById('btnResetFilters');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          state.currentCategory = 'all';
          state.currentReunionFilter = 'all';
          state.searchQuery = '';
          state.visibleCount = PAGE_SIZE;
          const searchInput = document.getElementById('gallerySearch');
          if (searchInput) searchInput.value = '';
          const select = document.getElementById('reunionSelect');
          if (select) select.value = 'all';
          syncFilterChipHighlight('all');
          applyFilters();
        });
      }
      return;
    }

    const visiblePhotos = state.filteredPhotos.slice(0, state.visibleCount);

    grid.innerHTML = visiblePhotos.map((photo, index) => {
      const aspectClass = photo.aspect === 'portrait' ? 'aspect-portrait' : (photo.aspect === 'square' ? 'aspect-square' : 'aspect-landscape');
      const thumbUrl = resolvePhotoUrl(photo, 'thumb');
      return `
        <div class="gallery-item gallery-item-clean ${aspectClass}" data-index="${index}">
          <div class="gallery-img-wrap">
            <img class="gallery-img" src="${escapeHtml(thumbUrl)}" alt="" data-year="${escapeHtml(photo.year)}" loading="lazy" onerror="this.onerror=null;this.src=getSvgFallback('Mashithandu', this.dataset.year)" />
            <div class="gallery-item-overlay">
              <span class="btn-item-expand" title="View Photo">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
              </span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Attach click to open lightbox
    grid.querySelectorAll('.gallery-item').forEach(item => {
      item.addEventListener('click', () => {
        const idx = parseInt(item.getAttribute('data-index'), 10);
        openLightbox(idx);
      });
    });

    // Render Pagination Outside #galleryGrid
    if (pagination) {
      const shown = visiblePhotos.length;
      const remaining = total - shown;
      const nextStep = Math.min(PAGE_SIZE, remaining);

      pagination.innerHTML = `
        <div class="pagination-status">Showing ${shown.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} photos</div>
        ${remaining > 0 ? `
          <div class="pagination-actions">
            <button id="btnLoadMorePhotos" type="button" class="btn-primary btn-load-more">
              <span>Load More (+${nextStep})</span>
            </button>
            <button id="btnShowAllPhotos" type="button" class="btn-secondary btn-show-all">
              <span>Show All (${remaining.toLocaleString('en-US')})</span>
            </button>
          </div>
        ` : ''}
      `;

      const btnLoadMore = document.getElementById('btnLoadMorePhotos');
      if (btnLoadMore) {
        btnLoadMore.addEventListener('click', () => {
          state.visibleCount += PAGE_SIZE;
          renderGallery();
        });
      }

      const btnShowAll = document.getElementById('btnShowAllPhotos');
      if (btnShowAll) {
        btnShowAll.addEventListener('click', () => {
          state.visibleCount = state.filteredPhotos.length;
          renderGallery();
        });
      }
    }
  }

  function getCategoryDisplayName(cat) {
    switch (cat) {
      case 'teachers': return 'Teachers & Stage';
      case 'campus': return 'Campus & Group';
      case 'candid': return 'Candid';
      case 'reunion': return 'Reunion';
      default: return 'Memory';
    }
  }

  function getOrdinalSuffix(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  }

  /* ==========================================================================
     Touch-Enabled Lightbox Modal
     ========================================================================== */
  function initLightbox() {
    const modal = document.getElementById('lightboxModal');
    const closeBtn = document.getElementById('btnCloseLightbox');
    const prevBtn = document.getElementById('btnLightboxPrev');
    const nextBtn = document.getElementById('btnLightboxNext');
    const shareBtn = document.getElementById('btnLightboxShare');
    const downloadBtn = document.getElementById('btnLightboxDownload');

    if (!modal) return;

    if (closeBtn) {
      closeBtn.addEventListener('click', closeLightbox);
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeLightbox();
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', prevLightboxPhoto);
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', nextLightboxPhoto);
    }

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('active')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') prevLightboxPhoto();
      if (e.key === 'ArrowRight') nextLightboxPhoto();
    });

    // Touch Swipe Navigation for Mobile
    let touchStartX = 0;
    let touchEndX = 0;
    const lightboxMain = document.querySelector('.lightbox-main');

    if (lightboxMain) {
      lightboxMain.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
      }, { passive: true });

      lightboxMain.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
      }, { passive: true });
    }

    function handleSwipe() {
      const diff = touchEndX - touchStartX;
      if (Math.abs(diff) > 45) {
        if (diff > 0) {
          prevLightboxPhoto(); // Swiped right -> prev
        } else {
          nextLightboxPhoto(); // Swiped left -> next
        }
      }
    }

    // Share via WhatsApp
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        const photo = state.filteredPhotos[state.activeLightboxIndex];
        if (!photo) return;
        const text = encodeURIComponent(`*മഷിത്തണ്ട് - GHSS പൂങ്കുന്നം 1991 ബാച്ച് ഓർമ്മച്ചിത്രം*\n"${photo.title_ml}" (${photo.year})\nവേദി: ${photo.venue_ml}\n\nകൂടുതൽ ചിത്രങ്ങൾ കാണാൻ മഷിത്തണ്ട് വെബ്സൈറ്റ് സന്ദർശിക്കുക!`);
        window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
      });
    }

    // Download photo
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const photo = state.filteredPhotos[state.activeLightboxIndex];
        if (!photo) return;
        const resolvedUrl = resolvePhotoUrl(photo, 'full');
        const cleanUrl = (resolvedUrl || '').split('?')[0].split('#')[0].toLowerCase();
        const ext = cleanUrl.endsWith('.webp') ? 'webp' : (cleanUrl.endsWith('.png') ? 'png' : 'jpg');
        const link = document.createElement('a');
        link.href = resolvedUrl;
        link.download = `mashithandu-1991-photo-${photo.slug || photo.id}.${ext}`;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Downloading photo...');
      });
    }
  }

  function openLightbox(index) {
    const modal = document.getElementById('lightboxModal');
    if (!modal) return;
    state.activeLightboxIndex = index;
    updateLightboxContent();
    modal.classList.add('active');
    syncBodyModalLock();
  }

  function closeLightbox() {
    const modal = document.getElementById('lightboxModal');
    if (!modal) return;
    modal.classList.remove('active');
    syncBodyModalLock();
  }

  function prevLightboxPhoto() {
    if (state.filteredPhotos.length <= 1) return;
    state.activeLightboxIndex = (state.activeLightboxIndex - 1 + state.filteredPhotos.length) % state.filteredPhotos.length;
    updateLightboxContent();
  }

  function nextLightboxPhoto() {
    if (state.filteredPhotos.length <= 1) return;
    state.activeLightboxIndex = (state.activeLightboxIndex + 1) % state.filteredPhotos.length;
    updateLightboxContent();
  }

  function updateLightboxContent() {
    const photo = state.filteredPhotos[state.activeLightboxIndex];
    if (!photo) return;

    const img = document.getElementById('lightboxImg');
    const counter = document.getElementById('lightboxCounter');
    const title = document.getElementById('lightboxTitle');
    const venue = document.getElementById('lightboxVenue');
    const desc = document.getElementById('lightboxDesc');
    const yearBadge = document.getElementById('lightboxYearBadge');
    const catBadge = document.getElementById('lightboxCatBadge');

    const fullUrl = resolvePhotoUrl(photo, 'full');

    if (img) {
      img.onerror = () => {
        img.onerror = null;
        img.src = getSvgFallback(photo.title_ml, photo.year);
      };
      img.src = fullUrl;
      img.alt = photo.title_ml || 'Reunion Photo';
    }

    // Preload adjacent next photo in full resolution
    if (state.filteredPhotos.length > 1) {
      const nextIdx = (state.activeLightboxIndex + 1) % state.filteredPhotos.length;
      const nextPhoto = state.filteredPhotos[nextIdx];
      const nextUrl = resolvePhotoUrl(nextPhoto, 'full');
      if (nextUrl) {
        const preloader = new Image();
        preloader.src = nextUrl;
      }
    }

    if (counter) {
      counter.textContent = `${(state.activeLightboxIndex + 1).toLocaleString('en-US')} / ${state.filteredPhotos.length.toLocaleString('en-US')}`;
    }

    if (title) title.textContent = '';
    if (venue) venue.innerHTML = '';
    if (desc) desc.textContent = '';
    if (yearBadge) yearBadge.textContent = photo.year;
    if (catBadge) catBadge.textContent = '';
  }

  /* ==========================================================================
     Then & Now Interactive Comparison Slider (2023 vs 2024)
     ========================================================================== */
  function initThenNowSlider() {
    const container = document.getElementById('comparisonSlider');
    const handle = document.getElementById('sliderHandle');
    const afterImgWrapper = document.getElementById('afterImgWrapper');

    if (!container || !handle || !afterImgWrapper) return;

    let isSliding = false;
    let currentPct = 50;

    container.setAttribute('tabindex', '0');
    container.setAttribute('role', 'slider');
    container.setAttribute('aria-label', 'Compare 1991 SSLC Batch and 2017 First Reunion');
    container.setAttribute('aria-valuemin', '0');
    container.setAttribute('aria-valuemax', '100');
    container.setAttribute('aria-valuenow', '50');

    function applyPct(pct) {
      const clamped = Math.max(0, Math.min(100, pct));
      currentPct = clamped;
      container.style.setProperty('--compare-pos', `${clamped}%`);
      handle.style.left = `${clamped}%`;
      container.setAttribute('aria-valuenow', String(Math.round(clamped)));
    }

    function setSliderPos(clientX) {
      const rect = container.getBoundingClientRect();
      if (!rect.width) return;
      const pos = (clientX - rect.left) / rect.width;
      applyPct(pos * 100);
    }

    applyPct(50);

    container.addEventListener('dragstart', (e) => e.preventDefault());

    if (window.PointerEvent) {
      container.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        isSliding = true;
        container.setPointerCapture?.(e.pointerId);
        setSliderPos(e.clientX);
      });
      const stopSliding = (e) => {
        isSliding = false;
        if (e && e.pointerId !== undefined && container.hasPointerCapture?.(e.pointerId)) {
          container.releasePointerCapture?.(e.pointerId);
        }
      };
      container.addEventListener('pointerup', stopSliding);
      container.addEventListener('pointercancel', stopSliding);
      window.addEventListener('pointerup', stopSliding);
      window.addEventListener('pointercancel', stopSliding);
      container.addEventListener('pointermove', (e) => {
        if (!isSliding) return;
        setSliderPos(e.clientX);
      });
      window.addEventListener('pointermove', (e) => {
        if (!isSliding) return;
        setSliderPos(e.clientX);
      });
    } else {
      container.addEventListener('mousedown', (e) => {
        isSliding = true;
        setSliderPos(e.clientX);
      });
      window.addEventListener('mouseup', () => { isSliding = false; });
      window.addEventListener('mousemove', (e) => {
        if (!isSliding) return;
        setSliderPos(e.clientX);
      });
      container.addEventListener('touchstart', (e) => {
        isSliding = true;
        setSliderPos(e.touches[0].clientX);
      }, { passive: true });
      window.addEventListener('touchend', () => { isSliding = false; });
      container.addEventListener('touchmove', (e) => {
        if (!isSliding) return;
        setSliderPos(e.touches[0].clientX);
      }, { passive: true });
    }

    container.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        applyPct(currentPct - 5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        applyPct(currentPct + 5);
      } else if (e.key === 'Home') {
        e.preventDefault();
        applyPct(5);
      } else if (e.key === 'End') {
        e.preventDefault();
        applyPct(95);
      }
    });
  }

  /* ==========================================================================
     Teachers Tribute Section (ഗുരുവന്ദനം)
     ========================================================================== */
  function initTeachers() {
    const grid = document.getElementById('teachersGrid');
    if (!grid) return;

    const teachers = typeof TEACHERS_DATA !== 'undefined' ? TEACHERS_DATA : [];
    grid.innerHTML = teachers.map(t => {
      const imgUrl = t.imageKey
        ? resolveMedia(t.imageKey, 'full')
        : (t.photo ? resolveMedia(t.photo, 'full') : resolveFallbackMedia('full'));
      const title = t.name_ml || t.title_ml || 'ഗുരുവന്ദനം';
      const role = t.role_ml || t.subtitle_ml || '';
      const quote = t.quote_ml || t.desc_ml || '';
      return `
        <div class="teacher-card">
          <div class="teacher-photo-wrap">
            <img class="teacher-photo teacher-tribute-img" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(title)}" data-year="2023" loading="lazy" onerror="this.onerror=null;this.src=getSvgFallback(this.alt, this.dataset.year)" />
          </div>
          <h4 class="teacher-name">${escapeHtml(title)}</h4>
          <div class="teacher-role">${escapeHtml(role)}</div>
          <p class="teacher-quote font-ml-hand">"${escapeHtml(quote)}"</p>
        </div>
      `;
    }).join('');
  }

  /* ==========================================================================
     Memory Wall (സ്മൃതിത്താളുകൾ)
     ========================================================================== */
  function initMemoryWall() {
    const grid = document.getElementById('memoriesGrid');
    const openBtn = document.getElementById('btnOpenMemoryModal');
    const modal = document.getElementById('memoryModal');
    const closeBtn = document.getElementById('btnCloseMemoryModal');
    const form = document.getElementById('memoryForm');

    if (openBtn && modal) {
      openBtn.addEventListener('click', () => {
        modal.classList.add('active');
        syncBodyModalLock();
      });
    }

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
        syncBodyModalLock();
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('active');
          syncBodyModalLock();
        }
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
          modal.classList.remove('active');
          syncBodyModalLock();
        }
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const author = document.getElementById('memoryAuthor').value.trim() || 'Anonymous';
        const role = document.getElementById('memoryRole').value.trim() || '1991 ബാച്ച്';
        const note = document.getElementById('memoryNote').value.trim();
        const avatar = document.getElementById('memoryAvatarSelect').value || 'slate';

        if (!note) {
          alert('ദയവായി ഓർമ്മക്കുറിപ്പ് നൽകുക');
          return;
        }

        const newMemory = {
          id: `custom_m_${Date.now()}`,
          author_ml: author,
          author_en: author,
          role: role,
          avatar: avatar,
          date: 'ഇന്ന്',
          note_ml: note,
          likes: 1
        };

        state.memories.unshift(newMemory);

        // Save custom memories safely
        try {
          const savedCustom = JSON.parse(localStorage.getItem('mashithandu_memories') || '[]');
          savedCustom.unshift(newMemory);
          localStorage.setItem('mashithandu_memories', JSON.stringify(savedCustom));
        } catch (err) {
          showToast('Memory posted for this session (storage full)');
        }

        form.reset();
        modal.classList.remove('active');
        syncBodyModalLock();
        renderMemories();
        showToast('Your memory has been posted to Memory Wall! ❤️');
      });
    }

    // Like buttons
    if (grid) {
      grid.addEventListener('click', (e) => {
        const likeBtn = e.target.closest('.btn-like-memory');
        if (!likeBtn) return;
        const memoryId = likeBtn.getAttribute('data-id');
        const memory = state.memories.find(m => m.id === memoryId);
        if (memory) {
          if (!likeBtn.classList.contains('liked')) {
            memory.likes += 1;
            likeBtn.classList.add('liked');
            likeBtn.querySelector('.like-count').textContent = memory.likes;
            showToast('Liked! ❤️');
          }
        }
      });
    }

    renderMemories();
  }

  function renderMemories() {
    const grid = document.getElementById('memoriesGrid');
    if (!grid) return;

    grid.innerHTML = state.memories.map(m => {
      const avatarSvg = getAvatarSvg(m.avatar);
      return `
        <article class="memory-card">
          <div class="memory-card-header">
            <div class="memory-author-wrap">
              <div class="memory-avatar">
                ${avatarSvg}
              </div>
              <div class="memory-author-info">
                <span class="memory-author-name">${escapeHtml(m.author_ml)}</span>
                <span class="memory-author-role">${escapeHtml(m.role)}</span>
              </div>
            </div>
            <span class="memory-date">${escapeHtml(m.date)}</span>
          </div>
          <p class="memory-text">"${escapeHtml(m.note_ml)}"</p>
          <div class="memory-card-footer">
            <button class="btn-like-memory" data-id="${escapeHtml(m.id)}">
              <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
              <span class="like-count">${Number(m.likes) || 0}</span>
            </button>
            <span class="memory-tag">Punkunnam Memories</span>
          </div>
        </article>
      `;
    }).join('');
  }

  function getAvatarSvg(type) {
    switch (type) {
      case 'inkpot':
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v6"/><path d="M5 8h14l-2 12H7L5 8z"/><circle cx="12" cy="14" r="2"/></svg>`;
      case 'cycle':
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5L9 9l3-3 3 5.5"/></svg>`;
      case 'bell':
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`;
      case 'slate':
      default:
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>`;
    }
  }

  /* ==========================================================================
     Client-Side Photo Upload Modal (Downscaled + Quota-Safe)
     ========================================================================== */
  function downscaleImageFile(file, maxDim = 1000, quality = 0.78) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve('');
      reader.onload = (event) => {
        const rawDataUrl = event.target.result;
        const img = new Image();
        img.onerror = () => resolve(rawDataUrl);
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (!w || !h) {
            resolve(rawDataUrl);
            return;
          }
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          const offscreen = document.createElement('canvas');
          offscreen.width = w;
          offscreen.height = h;
          const octx = offscreen.getContext('2d');
          if (!octx) {
            resolve(rawDataUrl);
            return;
          }
          octx.drawImage(img, 0, 0, w, h);
          let outUrl = '';
          try {
            outUrl = offscreen.toDataURL('image/webp', quality);
            if (!outUrl || !outUrl.startsWith('data:image/webp')) {
              outUrl = offscreen.toDataURL('image/jpeg', quality);
            }
          } catch (err) {
            outUrl = rawDataUrl;
          }
          resolve(outUrl || rawDataUrl);
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function initUploadModal() {
    const modal = document.getElementById('uploadModal');
    const openBtns = document.querySelectorAll('.btn-open-upload-modal');
    const closeBtn = document.getElementById('btnCloseUploadModal');
    const form = document.getElementById('uploadPhotoForm');
    const dropzone = document.getElementById('photoDropzone');
    const fileInput = document.getElementById('photoFileInput');
    // Keep fileInput outside dropzone if older markup placed it inside so innerHTML updates never detach it
    if (dropzone && fileInput && fileInput.parentElement === dropzone && dropzone.parentNode) {
      fileInput.style.display = 'none';
      dropzone.parentNode.insertBefore(fileInput, dropzone);
    }
    const dropzoneContent = document.getElementById('photoDropzoneContent') || dropzone;
    const defaultDropzoneHtml = dropzoneContent ? dropzoneContent.innerHTML : '';
    let uploadedImageDataUrl = '';

    const closeUploadModal = () => {
      if (!modal) return;
      modal.classList.remove('active');
      syncBodyModalLock();
    };

    openBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (!modal) return;
        modal.classList.add('active');
        syncBodyModalLock();
      });
    });

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', closeUploadModal);
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeUploadModal();
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
          closeUploadModal();
        }
      });
    }

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', () => fileInput.click());

      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
          uploadedImageDataUrl = await downscaleImageFile(file, 1000, 0.78);
          const target = document.getElementById('photoDropzoneContent') || dropzone;
          target.innerHTML = `
            <div style="font-weight:700; color:var(--mashi-green); font-family:var(--font-ml-sans);">
              ✓ Selected: ${escapeHtml(file.name)}
            </div>
            <div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.25rem;">
              Click again if you wish to change
            </div>
          `;
        }
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const titleMl = document.getElementById('photoTitleMl').value.trim();
        const year = parseInt(document.getElementById('photoYear').value, 10);
        const category = document.getElementById('photoCategory').value;
        const reunionId = document.getElementById('photoReunionSelect').value;
        const venueMl = document.getElementById('photoVenueMl').value.trim() || 'GHSS Punkunnam, Thrissur';
        const descMl = document.getElementById('photoDescMl').value.trim();

        if (!titleMl) {
          alert('Please enter a title for the photo');
          return;
        }

        const fallbackPath = (window.MEDIA_CONFIG && window.MEDIA_CONFIG.slots && window.MEDIA_CONFIG.slots.fallback) || '';
        const resolvedFallback = resolveFallbackMedia('full');
        const photoPath = uploadedImageDataUrl || fallbackPath || resolvedFallback;

        const newPhoto = {
          id: `custom_${Date.now()}`,
          title_ml: titleMl,
          title_en: titleMl,
          reunion: reunionId,
          reunion_name_ml: reunionId === 'r7' ? '7-ാം ഓണസംഗമം: മ്മടെ ഓണം 2023' : '8-ാം ഓണസംഗമം: ചിങ്ങനിലാവ് 2024',
          year: year || 2024,
          category: category,
          venue_ml: venueMl,
          desc_ml: descMl || '1991 batch nostalgic memory.',
          aspect: 'landscape',
          path: photoPath,
          image: uploadedImageDataUrl || resolvedFallback
        };

        state.allPhotos.unshift(newPhoto);
        state.visibleCount = PAGE_SIZE;

        // Save to local storage safely (handle QuotaExceededError)
        let storageWarning = false;
        try {
          const savedCustom = JSON.parse(localStorage.getItem('mashithandu_custom_photos') || '[]');
          savedCustom.unshift(newPhoto);
          localStorage.setItem('mashithandu_custom_photos', JSON.stringify(savedCustom));
        } catch (err) {
          storageWarning = true;
        }

        form.reset();
        if (fileInput) fileInput.value = '';
        uploadedImageDataUrl = '';
        const target = document.getElementById('photoDropzoneContent') || dropzone;
        if (target && defaultDropzoneHtml) {
          target.innerHTML = defaultDropzoneHtml;
        }
        closeUploadModal();
        applyFilters();
        if (storageWarning) {
          showToast('Photo added for this session (browser storage quota full)');
        } else {
          showToast('Photo added to gallery! 📸');
        }
      });
    }
  }

  /* ==========================================================================
     Ambient Audio Engine & Nostalgic Bell Synthesizer (Web Audio API)
     ========================================================================== */
  function initAudioEngine() {
    const audioBtn = document.getElementById('btnAudioToggle');
    if (!audioBtn) return;

    audioBtn.addEventListener('click', () => {
      if (state.isPlayingAudio) {
        stopAmbientAudio();
        audioBtn.classList.remove('playing');
        audioBtn.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
          <span>ഓർമ്മ ഈണം</span>
        `;
        showToast('Music paused');
      } else {
        startAmbientAudio();
        audioBtn.classList.add('playing');
        audioBtn.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
          <span>Playing</span>
        `;
        playSchoolBellSound();
        showToast('School bell & melody playing! 🔔');
      }
      state.isPlayingAudio = !state.isPlayingAudio;
    });
  }

  function getAudioContext() {
    if (!state.audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      state.audioContext = new AudioCtx();
    }
    if (state.audioContext.state === 'suspended') {
      state.audioContext.resume();
    }
    return state.audioContext;
  }

  // Realistic Brass School Bell Resonance
  function playSchoolBellSound() {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;

      // Bell fundamental and metallic overtones
      const frequencies = [880, 1175, 1760, 2350, 3135];
      frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        // Exponential decay of brass bell
        gain.gain.setValueAtTime(idx === 0 ? 0.35 : 0.12 / (idx + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 3.0);
      });
    } catch (e) {
      console.log('Audio init prevented:', e);
    }
  }

  // Soft Slate Wipe Sound
  function playWipeSound() {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const bufferSize = ctx.sampleRate * 0.25;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.05;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
    } catch (e) {}
  }

  // Relaxing Pentatonic Flute Melody Loop
  function startAmbientAudio() {
    try {
      const ctx = getAudioContext();
      // Mohanam / Traditional Pentatonic notes: C4, D4, E4, G4, A4, C5
      const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 440.00, 392.00, 329.63];
      let step = 0;

      function playNote() {
        if (!state.isPlayingAudio) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[step % notes.length], now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 2.4);

        step++;
        state.audioMelodyTimer = setTimeout(playNote, 1600);
      }

      playNote();
    } catch (e) {
      console.log('Ambient audio error:', e);
    }
  }

  function stopAmbientAudio() {
    if (state.audioMelodyTimer) {
      clearTimeout(state.audioMelodyTimer);
      state.audioMelodyTimer = null;
    }
  }

  /* ==========================================================================
     WhatsApp Sharing
     ========================================================================== */
  function initWhatsAppShareButtons() {
    const shareBtns = document.querySelectorAll('.btn-share-whatsapp-general');
    shareBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const totalPhotos = state.allPhotos.length || 91;
        const siteUrl = 'https://dhananjayn875.github.io/mashithandu/';
        const msg = encodeURIComponent(`*മഷിത്തണ്ട് (Mashithandu) - GHSS പൂങ്കുന്നം 1991 SSLC ബാച്ച്*\n2023 മ്മടെ ഓണം, 2024 ചിങ്ങനിലാവ് സംഗമങ്ങളിലെ ${totalPhotos.toLocaleString('en-US')} ഓർമ്മച്ചിത്രങ്ങളും സ്മൃതിത്താളുകളും ഇവിടെ കാണാം!\n\nസന്ദർശിക്കൂ: ${siteUrl}`);
        window.open(`https://api.whatsapp.com/send?text=${msg}`, '_blank');
      });
    });
  }

  /* ==========================================================================
     Toast Notifications Helper
     ========================================================================== */
  function showToast(message) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>🍃</span> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
});

// Resilient SVG Fallback for any photo taking time or offline
function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSvgFallback(title, year) {
  const safeTitle = escapeXml(title || 'ഓർമ്മച്ചിത്രം');
  const safeYear = escapeXml(year || '1991');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><rect width="600" height="450" fill="#1b4a32"/><rect x="20" y="20" width="560" height="410" fill="#232c26" rx="12" stroke="#c68a35" stroke-width="2"/><circle cx="300" cy="180" r="48" fill="#1b4a32" stroke="#64b787" stroke-width="2"/><path d="M300 150 C290 170 300 190 300 210 M290 170 C310 175 315 190 300 200" stroke="#a2dba9" stroke-width="3" fill="none"/><text x="300" y="260" font-family="sans-serif" font-size="20" font-weight="bold" fill="#f7f7f2" text-anchor="middle">${safeTitle}</text><text x="300" y="295" font-family="sans-serif" font-size="14" fill="#e7ad52" text-anchor="middle">GHSS പൂങ്കുന്നം • ${safeYear}</text><text x="300" y="325" font-family="sans-serif" font-size="12" fill="#a2dba9" text-anchor="middle">മഷിത്തണ്ട് സ്മൃതി ശേഖരം</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
