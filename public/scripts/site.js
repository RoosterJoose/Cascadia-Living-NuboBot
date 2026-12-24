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
              <a href="/properties/${escapeHtml(item.slug)}/"><img src="${escapeHtml(item.image)}" alt="" loading="lazy"></a>
              <div><h4><a href="/properties/${escapeHtml(item.slug)}/">${escapeHtml(item.title)}</a></h4><p>${escapeHtml(item.location)} · ${escapeHtml(item.priceLabel)}</p></div>
              <button type="button" data-remove="${escapeHtml(item.slug)}" aria-label="Remove ${escapeHtml(item.title)} from shortlist">✕</button>
            </div>`;
          }).join('');
        }
      }
    }
  };
  window.CL = CL;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const headerEl = () => document.getElementById('siteHeader');
  const progressEl = () => document.getElementById('scrollProgress');

  /* ---------- Single scroll handler (works across view-transition navigations) ---------- */
  const onScroll = () => {
    const header = headerEl();
    const progress = progressEl();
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
  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(() => { onScroll(); scrollTicking = false; });
      scrollTicking = true;
    }
  }, { passive: true });

  /* ---------- Mobile menu ---------- */
  const setNav = (open) => {
    document.body.classList.toggle('nav-open', open);
    const toggle = document.getElementById('navToggle');
    const menu = document.getElementById('mobileMenu');
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (menu) menu.setAttribute('aria-hidden', String(!open));
  };

  /* ---------- Shortlist drawer ---------- */
  const openDrawer = () => {
    document.body.classList.add('drawer-open');
    const drawer = document.getElementById('shortlistDrawer');
    if (drawer) {
      drawer.removeAttribute('inert');
      const closeBtn = document.getElementById('drawerClose');
      if (closeBtn) closeBtn.focus();
    }
    const btn = document.getElementById('shortlistBtn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  };
  const closeDrawer = () => {
    document.body.classList.remove('drawer-open');
    const drawer = document.getElementById('shortlistDrawer');
    if (drawer) drawer.setAttribute('inert', '');
    const btn = document.getElementById('shortlistBtn');
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
      btn.focus();
    }
  };

  /* ---------- Delegated clicks (registered once, survive every navigation) ---------- */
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
      return;
    }
    if (event.target.closest('#navToggle')) {
      setNav(!document.body.classList.contains('nav-open'));
      return;
    }
    if (event.target.closest('#mobileMenu a')) {
      setNav(false);
      return;
    }
    if (event.target.closest('#shortlistBtn')) {
      openDrawer();
      return;
    }
    if (event.target.closest('#drawerClose') || event.target.closest('#drawerBackdrop')) {
      closeDrawer();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    setNav(false);
    if (document.body.classList.contains('drawer-open')) closeDrawer();
  });

  /* ---------- Subtle custom cursor (desktop pointer devices only, elements persisted) ---------- */
  let cursorShown = false;
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    if (dot && ring) {
      let mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my, raf = null;
      const interactive = 'a, button, .chip, input, select, textarea, .prop-card, .journal-card, .area-tile, .pin, .save-btn';
      const moveDot = () => { dot.style.transform = `translate3d(${mx}px,${my}px,0) translate(-50%,-50%)`; };
      const follow = () => {
        rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
        ring.style.transform = `translate3d(${rx}px,${ry}px,0) translate(-50%,-50%)`;
        if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.3) raf = window.requestAnimationFrame(follow);
        else raf = null;
      };
      document.addEventListener('mousemove', (event) => {
        mx = event.clientX; my = event.clientY;
        moveDot();
        if (!cursorShown) {
          cursorShown = true; rx = mx; ry = my;
          ring.style.transform = `translate3d(${rx}px,${ry}px,0) translate(-50%,-50%)`;
          document.body.classList.add('cursor-ready');
        }
        if (!raf) raf = window.requestAnimationFrame(follow);
        const target = event.target.closest(interactive);
        ring.classList.toggle('is-hover', Boolean(target));
      }, { passive: true });
      document.addEventListener('mouseleave', () => document.body.classList.remove('cursor-ready'));
      document.addEventListener('mouseenter', () => { if (cursorShown) document.body.classList.add('cursor-ready'); });
    }
  }

  /* ---------- Reveal on scroll (re-created per page) ---------- */
  let revealObserver = null;
  const initReveals = () => {
    if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
    const revealEls = document.querySelectorAll('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('in'));
      return;
    }
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  };

  /* ---------- Per-page init (initial load + every view-transition navigation) ---------- */
  const initPage = () => {
    document.body.classList.remove('nav-open', 'drawer-open');
    const drawer = document.getElementById('shortlistDrawer');
    if (drawer) drawer.setAttribute('inert', '');
    const btn = document.getElementById('shortlistBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (cursorShown) document.body.classList.add('cursor-ready');
    const menu = document.getElementById('mobileMenu');
    if (menu) menu.setAttribute('aria-hidden', 'true');
    onScroll();
    initReveals();
    CL.syncShortlistUI();
  };

  let booted = false;
  document.addEventListener('astro:page-load', () => {
    if (!booted) { booted = true; return; }
    initPage();
  });
  initPage();
})();

// Only keep an opaque retry reference. Never retain form contents in browser storage.
window.savePrivateInquiry = async function(form,kind,values,consent,output) {
  const button=form.querySelector('[type=submit]');
  if(button.disabled)return;
  let alert=form.querySelector('[role=alert]');
  if(!alert){alert=document.createElement('p');alert.setAttribute('role','alert');form.append(alert)}
  if(!document.getElementById(consent).checked){alert.textContent='Please confirm permission to save this preview request.';return}
  button.disabled=true;
  alert.textContent='Saving securely…';
  try {
    const body={kind,version:'preview-request-1',consent:true,...values};
    const content=JSON.stringify(body);
    if(form.retryContent!==content){form.retryId=crypto.randomUUID();form.retryContent=content}
    const response=await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,id:form.retryId}),redirect:'error',signal:AbortSignal.timeout(15000)});
    if(response.status!==202)throw Error();
    const receipt=await response.json();
    if(receipt.id!==form.retryId)throw Error();
    document.getElementById(output).textContent='Saved privately. Reference '+receipt.id+'. '+(receipt.state==='preview'?'Preview only. No CRM delivery.':'Delivery to the internal review queue is not yet confirmed.');
    form.style.display='none';
    form.nextElementSibling.classList.add('show');
    return true;
  }catch{
    alert.textContent='Could not confirm saving. Check your sign-in and details, then retry here.';
  }finally{button.disabled=false}
};
