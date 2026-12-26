(() => {
  function setup(stage) {
    if (stage.dataset.htcReady) return;
    const track = stage.querySelector('.nf-gallery');
    const thumbs = stage.parentElement.querySelector('[data-htc-thumbs]');
    if (!track || !thumbs) return;
    stage.dataset.htcReady = '1';
    let list = [];
    let active = 0;
    let frame = 0;
    const visible = () => [...track.querySelectorAll('.nf-gallery__item')]
      .filter((el) => !el.hidden && getComputedStyle(el).display !== 'none')
      .sort((a, b) => a.offsetLeft - b.offsetLeft);
    const thumbSrc = (img) => {
      const first = (img.getAttribute('srcset') || '').split(',')[0].trim().split(' ')[0];
      return first || img.currentSrc || img.src;
    };
    const base = () => (list[0] ? list[0].offsetLeft : 0);
    const go = (i) => {
      if (!list.length) return;
      const idx = (i + list.length) % list.length;
      track.scrollTo({ left: list[idx].offsetLeft - base(), behavior: 'smooth' });
    };
    const sync = () => {
      frame = 0;
      if (!list.length) return;
      const x = track.scrollLeft;
      let best = 0;
      let dist = Infinity;
      list.forEach((el, i) => {
        const d = Math.abs(el.offsetLeft - base() - x);
        if (d < dist) { dist = d; best = i; }
      });
      if (best === active && thumbs.querySelector('.is-active')) return;
      active = best;
      [...thumbs.children].forEach((b, i) => {
        b.classList.toggle('is-active', i === best);
        b.setAttribute('aria-current', i === best ? 'true' : 'false');
      });
      const btn = thumbs.children[best];
      if (btn) thumbs.scrollTo({ left: btn.offsetLeft - thumbs.clientWidth / 2 + btn.clientWidth / 2, behavior: 'smooth' });
    };
    const build = () => {
      list = visible();
      thumbs.textContent = '';
      list.forEach((el, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'htc-thumbs__btn';
        b.setAttribute('aria-label', 'Bild ' + (i + 1) + ' von ' + list.length + ' anzeigen');
        const img = el.querySelector('img');
        if (img) {
          const t = document.createElement('img');
          t.src = thumbSrc(img);
          t.alt = '';
          t.loading = 'lazy';
          t.decoding = 'async';
          if (el.dataset.nfKind === '') t.classList.add('is-contain');
          b.append(t);
        }
        b.addEventListener('click', () => go(i));
        thumbs.append(b);
      });
      thumbs.hidden = list.length < 2;
      stage.classList.toggle('is-single', list.length < 2);
      active = -1;
      sync();
    };
    stage.querySelector('[data-htc-prev]')?.addEventListener('click', () => go(active - 1));
    stage.querySelector('[data-htc-next]')?.addEventListener('click', () => go(active + 1));
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
    });
    track.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(sync); }, { passive: true });
    window.addEventListener('resize', () => { active = -1; sync(); });
    let pending = 0;
    new MutationObserver(() => {
      clearTimeout(pending);
      pending = setTimeout(build, 60);
    }).observe(track, { attributes: true, subtree: true, attributeFilter: ['hidden', 'data-extra', 'data-secondary'] });
    build();
  }
  const init = (root) => root.querySelectorAll('[data-htc-stage]').forEach(setup);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init(document), { once: true });
  else init(document);
  document.addEventListener('shopify:section:load', (e) => init(e.target));
})();
