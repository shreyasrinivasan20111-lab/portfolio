/* ══════════════════════════════════════════════════════════
   Shreya Srinivasan — interactions
   Everything here is progressive: with JS off the page still
   reads, because .reveal only hides once we confirm we can
   show it again.
   ══════════════════════════════════════════════════════════ */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* return to top, built before the scroll handler so that handler can
     hold a reference instead of querying for it on every frame */
  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'totop';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.innerHTML = '&uarr;';
  toTop.addEventListener('click', () =>
    scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
  document.body.append(toTop);

  /* ── scroll progress ─────────────────────────────────── */
  const bar = document.querySelector('.progress');
  const nav = document.getElementById('nav');
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    nav.classList.toggle('stuck', y > 12);
    toTop.classList.toggle('show', y > innerHeight * .9);
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ── reveal on entry ─────────────────────────────────── */
  const targets = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);          // reveal once, then stop paying for it
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .12 });
    targets.forEach(el => io.observe(el));
  }

  /* ── scroll-spy ──────────────────────────────────────── */
  const links = [...document.querySelectorAll('.nav-links a')];
  /* only same-page hashes are selectors; a sub-page's nav points at
     index.html#… , which would throw if handed to querySelector */
  const sections = links
    .map(a => a.getAttribute('href'))
    .filter(h => h && h.startsWith('#'))
    .map(h => document.querySelector(h))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    /* a band across the middle of the viewport decides which section
       counts as "current" — cheaper and steadier than measuring on
       every scroll frame */
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const id = '#' + e.target.id;
        links.forEach(a => a.classList.toggle('current', a.getAttribute('href') === id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => spy.observe(s));
  }

  /* ── mobile menu ─────────────────────────────────────── */
  const burger = document.getElementById('burger');
  const close = () => {
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  };
  burger?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  links.forEach(a => a.addEventListener('click', close));
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  /* ── the nav marker ──────────────────────────────────────
     One lit pill living behind the links. Hovering hands it to
     that link, leaving the bar hands it back to the current
     page, and because only one element ever moves, selection
     glides instead of blinking between two backgrounds. */
  const navList = document.getElementById('navLinks');
  if (navList && links.length) {
    const glide = document.createElement('span');
    glide.className = 'nav-glide';
    glide.setAttribute('aria-hidden', 'true');
    navList.prepend(glide);

    const current = navList.querySelector('a.current');
    /* tells the stylesheet to drop the static fallback background now
       that a marker is actually doing the job */
    current?.classList.add('glided');

    const moveTo = el => {
      if (!el) { glide.style.setProperty('--o', '0'); return; }
      const r = el.getBoundingClientRect();
      const lr = navList.getBoundingClientRect();
      glide.style.setProperty('--x', `${(r.left - lr.left).toFixed(1)}px`);
      glide.style.setProperty('--y', `${(r.top - lr.top).toFixed(1)}px`);
      glide.style.setProperty('--w', `${r.width.toFixed(1)}px`);
      glide.style.setProperty('--h', `${r.height.toFixed(1)}px`);
      glide.style.setProperty('--o', '1');
    };
    const settle = () => moveTo(current);

    links.forEach(a => {
      a.addEventListener('pointerenter', () => moveTo(a));
      a.addEventListener('focus', () => moveTo(a));
    });
    navList.addEventListener('pointerleave', settle);
    addEventListener('resize', settle);
    /* the web fonts can land after first paint and change every width */
    if (document.fonts?.ready) document.fonts.ready.then(settle);
    settle();
  }

  /* ── horizontal timeline ─────────────────────────────────
     The scroll container does the scrolling; these two buttons
     only nudge it by one column and then reflect where it
     ended up. The step is measured rather than assumed, so it
     keeps up with the fluid column width and gap. */
  document.querySelectorAll('.htimeline-wrap').forEach(wrap => {
    const rail = wrap.querySelector('.htimeline');
    const prev = wrap.querySelector('[data-h-prev]');
    const next = wrap.querySelector('[data-h-next]');
    if (!rail || !prev || !next) return;

    const step = () => {
      const items = rail.children;
      if (items.length < 2) return rail.clientWidth;
      return items[1].getBoundingClientRect().left
           - items[0].getBoundingClientRect().left;
    };

    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      prev.disabled = rail.scrollLeft <= 1;
      next.disabled = rail.scrollLeft >= max - 1;
    };

    prev.addEventListener('click', () => rail.scrollBy({ left: -step() }));
    next.addEventListener('click', () => rail.scrollBy({ left:  step() }));
    rail.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    /* the web fonts can land after first paint and change the scroll width */
    if (document.fonts?.ready) document.fonts.ready.then(sync);
    sync();
  });

  /* ── art carousel ────────────────────────────────────────
     Carried over from the old gallery page. The offset from
     centre is the only thing the script decides; CSS turns
     that into position, scale, opacity and blur. */
  const showcase = document.querySelector('.showcase');
  if (showcase) {
    const slides  = [...showcase.querySelectorAll('.slide')];
    const prevBtn = showcase.querySelector('.arrow-prev');
    const nextBtn = showcase.querySelector('.arrow-next');
    const dotWrap = document.querySelector('.dots');
    const n = slides.length;
    let cur = 0;

    const dots = slides.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', `Artwork ${i + 1}`);
      b.addEventListener('click', () => go(i));
      dotWrap?.append(b);
      return b;
    });

    /* offset from centre, wrapped the shorter way round */
    const offsetOf = (i) => {
      let off = i - cur;
      if (off >  n / 2) off -= n;
      if (off < -n / 2) off += n;
      return off;
    };

    function layout() {
      slides.forEach((s, i) => {
        const off = offsetOf(i);
        s.dataset.off = Math.abs(off) <= 2 ? String(off) : 'far';
        s.setAttribute('aria-hidden', off === 0 ? 'false' : 'true');
      });
      dots.forEach((d, i) => d.setAttribute('aria-selected', i === cur ? 'true' : 'false'));
    }

    function go(next) { cur = (next + n) % n; layout(); }

    prevBtn?.addEventListener('click', () => go(cur - 1));
    nextBtn?.addEventListener('click', () => go(cur + 1));

    /* clicking a blurred neighbour brings it forward */
    slides.forEach((s, i) => s.addEventListener('click', () => {
      if (offsetOf(i) !== 0) go(i);
    }));

    /* arrow keys only while the gallery is on screen, so they do not
       fight the rest of the page */
    let inView = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; },
        { threshold: .35 }).observe(showcase);
    }
    addEventListener('keydown', e => {
      if (!inView) return;
      if (e.key === 'ArrowLeft')  go(cur - 1);
      if (e.key === 'ArrowRight') go(cur + 1);
    });

    /* swipe / drag anywhere across the carousel */
    let x0 = null;
    showcase.addEventListener('pointerdown', e => { x0 = e.clientX; });
    showcase.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
    });

    /* ── "see all": every artwork in a grid ── */
    const seeAll = document.getElementById('seeAll');
    const gridView = document.getElementById('gridView');

    if (seeAll && gridView) {
      /* built from the slides themselves, so it stays in step when
         artwork is added or removed */
      const buildGrid = () => {
        gridView.textContent = '';
        slides.forEach((s, i) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'g-item';
          item.innerHTML = s.innerHTML;
          item.setAttribute('aria-label', `Show artwork ${i + 1}`);
          if (i === cur) item.classList.add('is-current');
          item.addEventListener('click', () => { go(i); closeGrid(); });
          gridView.append(item);
        });
      };
      const openGrid = () => {
        buildGrid();
        gridView.hidden = false;
        document.body.classList.add('grid-open');
        seeAll.setAttribute('aria-expanded', 'true');
        seeAll.textContent = 'Close';
      };
      const closeGrid = () => {
        gridView.hidden = true;
        document.body.classList.remove('grid-open');
        seeAll.setAttribute('aria-expanded', 'false');
        seeAll.textContent = 'See all';
      };
      seeAll.addEventListener('click', () => gridView.hidden ? openGrid() : closeGrid());
      addEventListener('keydown', e => {
        if (e.key === 'Escape' && !gridView.hidden) closeGrid();
      });
    }

    layout();
  }

  /* ── interaction layer ───────────────────────────────────
     Pointer effects are gated on a fine pointer that can hover,
     so a touch device never pays for work it cannot show. */
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* wrap each section heading so it can rise out of a mask, the way
     the hero name does. Done here rather than in the markup so the
     HTML stays readable and the effect degrades to plain text. */
  if (!reduced) {
    document.querySelectorAll('.head h2').forEach(h => {
      h.innerHTML = `<span class="mask"><i>${h.innerHTML}</i></span>`;
    });
  }

  /* a few degrees of tilt — enough to feel responsive, not enough
     to read as a gimmick */
  if (fine && !reduced) {
    const MAX = 5;
    document.querySelectorAll('.card, .event').forEach(el => {
      let raf = 0;
      el.addEventListener('pointermove', e => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width  - .5;
          const py = (e.clientY - r.top)  / r.height - .5;
          el.style.setProperty('--ry', `${( px * MAX).toFixed(2)}deg`);
          el.style.setProperty('--rx', `${(-py * MAX).toFixed(2)}deg`);
          raf = 0;
        });
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* buttons lean a little toward the pointer before you reach them */
  if (fine && !reduced) {
    document.querySelectorAll('.btn, .chip').forEach(el => {
      let raf = 0;
      el.addEventListener('pointermove', e => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width  / 2)) / r.width;
          const dy = (e.clientY - (r.top  + r.height / 2)) / r.height;
          el.style.translate = `${(dx * 6).toFixed(1)}px ${(dy * 5).toFixed(1)}px`;
          raf = 0;
        });
      }, { passive: true });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  /* ── entrance-animation safety net ───────────────────────
     The hero's entrance animations carry a delay and
     fill-mode:both, so each element sits at opacity 0 until
     its delay elapses. That hold is only ever lifted by the
     animation timeline — and a timeline can stall (a busy
     rAF loop on a slow device will do it), which leaves the
     hero reading as blank with no way back. Well past the
     point every one of them should have finished, cancel
     anything still unfinished and let the base styles stand. */
  const HERO = '.hero-kicker, .hero-lede, .hero-actions, .scroll-cue, .hero-name span > i';
  setTimeout(() => {
    document.querySelectorAll(HERO).forEach(el => {
      if (!el.getAnimations) return;
      el.getAnimations().forEach(a => {
        if (a.playState !== 'finished') a.cancel();
      });
    });
  }, 2600);

  /* ── footer year ─────────────────────────────────────── */
  const yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();
})();
