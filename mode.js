/* ══════════════════════════════════════════════════════════
   Warm / cool
   ──────────────────────────────────────────────────────────
   Two palettes, one switch. The whole scheme is three channel
   triplets, so changing modes is one attribute on <html> and
   CSS does the rest.

   Loaded in <head> rather than at the end of <body>: the
   attribute has to be on the element before first paint, or a
   visitor who chose warm last time watches the page load cool
   and then flip.
   ══════════════════════════════════════════════════════════ */
(() => {
  const KEY = 'portfolio-mode';
  const root = document.documentElement;

  const read = () => {
    try { return localStorage.getItem(KEY); } catch { return null; }
  };
  const write = v => {
    try { localStorage.setItem(KEY, v); } catch { /* private window; fine */ }
  };

  /* warm is the site's own look, so it is the bare state: cool is the one
     that carries an attribute. Keeping the default attribute-free means a
     first visit paints correctly with no script having run at all. */
  const apply = mode => {
    if (mode === 'cool') root.setAttribute('data-mode', 'cool');
    else root.removeAttribute('data-mode');
  };

  /* before paint */
  apply(read() || 'warm');

  /* the control itself only exists once the body is parsed */
  const wire = () => {
    const sw = document.getElementById('mode');
    if (!sw) return;
    /* checked means cool, since the switch reads warm → cool left to right */
    const sync = () => {
      const cool = root.getAttribute('data-mode') === 'cool';
      sw.setAttribute('aria-checked', String(cool));
      sw.setAttribute('aria-label', cool ? 'Switch to warm mode' : 'Switch to cool mode');
    };
    sw.addEventListener('click', () => {
      const cool = root.getAttribute('data-mode') !== 'cool';
      apply(cool ? 'cool' : 'warm');
      write(cool ? 'cool' : 'warm');
      sync();
    });
    sync();
  };

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
