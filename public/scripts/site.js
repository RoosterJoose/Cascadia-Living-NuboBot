(function () {
  const get = (key, fallback) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value === null ? fallback : value;
    } catch (e) { return fallback; }
  };
  const set = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  };
  const escapeHtml = (str) => String(str).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const listingNode = document.getElementById('site-listings');
  let listings = [];
  try { listings = JSON.parse(listingNode ? listingNode.textContent : '[]'); } catch (e) { listings = []; }
  const listingMap = new Map(listings.map((item) => [item.slug, item]));

  let toastTimer;
  function toast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  const CL = {
    listings,
    toast,
    getPrefs() {
      return get('cl_prefs', { mode: 'waterfront', budget: 1 });
    },
    setPrefs(patch) {
      const next = { ...CL.getPrefs(), ...patch };
      set('cl_prefs', next);
      return next;
    },
    getShortlist() {
      const list = get('cl_shortlist', []);
      return Array.isArray(list) ? list.filter((slug) => listingMap.has(slug)) : [];
    },
    isSaved(slug) {
      return CL.getShortlist().includes(slug);
    },
    toggleSave(slug) {
      const current = CL.getShortlist();
      let saved;
      if (current.includes(slug)) {
        saved = false;
        set('cl_shortlist', current.filter((item) => item !== slug));
        toast('Removed from your shortlist');
      } else {
        saved = true;
        set('cl_shortlist', [...current, slug]);
        toast('Saved to your shortlist');
      }
      CL.syncShortlistUI();
      return saved;
    },
    syncShortlistUI() {
      const saved = CL.getShortlist();
      document.querySelectorAll('.save-btn[data-slug]').forEach((btn) => {
        const isSaved = saved.includes(btn.dataset.slug);
        btn.classList.toggle('saved', isSaved);
        btn.setAttribute('aria-pressed', String(isSaved));
        btn.setAttribute('aria-label', isSaved ? 'Remove from shortlist' : 'Save to shortlist');
      });
      const countEl = document.getElementById('shortlistCount');
      if (countEl) {
        countEl.textContent = String(saved.length);
        countEl.classList.toggle('zero', saved.length === 0);
      }
      const listEl = document.getElementById('drawerList');
      if (listEl) {
        if (!saved.length) {
          listEl.innerHTML = '<div class="drawer-empty">Your shortlist is empty.<br>Browse the preview collection and save the places that stay with you.</div>';
        } else {
          listEl.innerHTML = saved.map((slug) => {
            const item = listingMap.get(slug);
            return `<div class="drawer-item">
              <a href="/properties/${escapeHtml(item.slug)}/"><img src="${escapeHtml(item.image)}" alt=""></a>
              <div><h4><a href="/properties/${escapeHtml(item.slug)}/">${escapeHtml(item.title)}</a></h4><p>${escapeHtml(item.location)} · ${escapeHtml(item.priceLabel)}</p></div>
              <button type="button" data-remove="${escapeHtml(item.slug)}" aria-label="Remove ${escapeHtml(item.title)} from shortlist">✕</button>
            </div>`;
          }).join('');
        }
      }
    }
  };
  window.CL = CL;

  document.addEventListener('click', (event) => {
    const saveBtn = event.target.closest('.save-btn[data-slug]');
    if (saveBtn) {
      event.preventDefault();
      CL.toggleSave(saveBtn.dataset.slug);
      return;
    }
    const removeBtn = event.target.closest('[data-remove]');
    if (removeBtn) {
      CL.toggleSave(removeBtn.dataset.remove);
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.getElementById('siteHeader');
    const progress = document.getElementById('scrollProgress');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const onScroll = () => {
      if (header) header.classList.toggle('scrolled', window.scrollY > 24);
      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + '%';
      }
      if (!reduceMotion) {
        document.querySelectorAll('[data-parallax]').forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.bottom < -100 || rect.top > window.innerHeight + 100) return;
          const speed = parseFloat(el.dataset.parallax || '0.08');
          const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * speed;
          el.style.setProperty('--parallax-y', (-offset).toFixed(1) + 'px');
        });
      }
    };
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => { onScroll(); ticking = false; });
        ticking = true;
      }
    }, { passive: true });
    onScroll();

    // Mobile menu
    const toggle = document.getElementById('navToggle');
    const menu = document.getElementById('mobileMenu');
    const setNav = (open) => {
      document.body.classList.toggle('nav-open', open);
      if (toggle) {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      }
      if (menu) menu.setAttribute('aria-hidden', String(!open));
    };
    if (toggle) toggle.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
    if (menu) menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setNav(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        setNav(false);
        document.body.classList.remove('drawer-open');
        const drawer = document.getElementById('shortlistDrawer');
        if (drawer) drawer.setAttribute('aria-hidden', 'true');
      }
    });

    // Shortlist drawer
    const openDrawer = () => {
      document.body.classList.add('drawer-open');
      const drawer = document.getElementById('shortlistDrawer');
      if (drawer) drawer.setAttribute('aria-hidden', 'false');
    };
    const closeDrawer = () => {
      document.body.classList.remove('drawer-open');
      const drawer = document.getElementById('shortlistDrawer');
      if (drawer) drawer.setAttribute('aria-hidden', 'true');
    };
    const shortlistBtn = document.getElementById('shortlistBtn');
    const drawerClose = document.getElementById('drawerClose');
    const backdrop = document.getElementById('drawerBackdrop');
    if (shortlistBtn) shortlistBtn.addEventListener('click', openDrawer);
    if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    // Reveal on scroll
    const revealEls = document.querySelectorAll('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('in'));
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
      revealEls.forEach((el) => io.observe(el));
    }

    CL.syncShortlistUI();
  });
})();
