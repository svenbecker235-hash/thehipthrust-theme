(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const reveal = (scope) => {
    const items = scope.querySelectorAll('[data-htc-reveal], [data-htc-draw]');
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  };

  const toBuy = (event) => {
    const link = event.target.closest('[data-htc-to-buy]');
    if (!link) return;
    event.preventDefault();
    const target = document.querySelector('[data-nf-product] form[id^="ProductForm"]') || document.querySelector('.nf-atc');
    if (!target) return;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    const focusable = target.querySelector('input:not([type="hidden"]), select, button');
    if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), reduce ? 0 : 600);
  };

  const start = () => {
    window.htcStoryReady = true;
    root.classList.add('htc-story-js');
    reveal(document);
    document.addEventListener('click', toBuy);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();

  document.addEventListener('shopify:section:load', (event) => reveal(event.target));
})();
