/* Produktseite: Variantenauswahl, Fotomosaik, Mengenangebot der Section Store App. */
(() => {
  const BUNDLE_CSS = `/*BUNDLE*/
    :host { display: block; font-family: inherit; color: #290A17; }
    .body { padding: 0 !important; margin: 0 !important; background: none !important; border: 0 !important; box-shadow: none !important; }
    .bundle-header { display: block !important; margin: 0 0 9px !important; padding: 0 !important; text-align: left !important; }
    .bundle-header::before, .bundle-header::after, .bundle-header > :empty { display: none !important; }
    .bundle-header, .bundle-header * { font-size: 15px !important; font-weight: 400 !important; line-height: 1.4 !important; letter-spacing: 0 !important; color: #290A17 !important; }
    .bundle-options { display: block !important; margin: 0 !important; border: 1px solid #DEDAD6; background: #FFFFFF; }
    .bundle-option, .bundle-option > label { display: block !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; outline: 0; box-shadow: none !important; background: none !important; }
    .bundle-option::before, .bundle-option::after, .bundle-option > label::before, .bundle-option > label::after, .bundle-option-box::before, .bundle-option-box::after { display: none !important; }
    .bundle-option + .bundle-option { border-top: 1px solid #DEDAD6 !important; }
    .bundle-option-box { border: 0 !important; border-radius: 0 !important; box-shadow: none !important; background: none !important; padding: 0 !important; margin: 0 !important; min-height: 0 !important; }
    .bundle-option > input:checked + label .bundle-option-box { background: #F4F1ED !important; }
    .bundle-option .header { display: flex !important; align-items: center !important; gap: 11px !important; min-height: 46px !important; padding: 9px 13px !important; }
    .bundle-option .header::before { content: ""; flex: none; box-sizing: border-box; width: 16px; height: 16px; border: 1px solid #92736A; border-radius: 50%; background: #FFFFFF; }
    .bundle-option > input:checked + label .header::before { border: 5px solid #290A17; }
    .bundle-option > input:focus-visible + label .bundle-option-box { outline: 2px solid #A23E24 !important; outline-offset: 2px; }
    .bundle-option .select-indicator, .bundle-option .header > :has(img), .bundle-option .header img, .bundle-option .subtitle { display: none !important; }
    .bundle-option .info { flex: 1 1 auto !important; min-width: 0; margin: 0 !important; padding: 0 !important; display: block !important; }
    .bundle-option .title { display: inline !important; margin: 0 8px 0 0 !important; font-size: 15px !important; font-weight: 500 !important; line-height: 1.35 !important; color: #290A17 !important; }
    .bundle-option .title-badge { display: inline !important; padding: 0 !important; border: 0 !important; background: none !important; font-size: 14px !important; font-weight: 400 !important; line-height: 1.35 !important; color: #A23E24 !important; }
    .bundle-option .price { flex: none !important; margin: 0 !important; padding: 0 !important; }
    .bundle-option .price-total { display: flex !important; flex-direction: row-reverse !important; align-items: baseline !important; gap: 8px !important; }
    .bundle-option .price-total .discounted { font-size: 15px !important; font-weight: 500 !important; color: #290A17 !important; }
    .bundle-option .price-total .original, .bundle-option .price-total .original * { font-size: 13px !important; font-weight: 400 !important; color: #6E4A4C !important; }
    .bundle-option .product-variant-selectors { display: none !important; }
    .checkbox-upsells { margin: 18px 0 0 !important; padding: 0 !important; border: 0 !important; background: none !important; }
    .checkbox-upsells, .checkbox-upsells * { box-shadow: none !important; letter-spacing: 0 !important; border-radius: 0 !important; font-size: 14px !important; font-weight: 400 !important; line-height: 1.4 !important; color: #290A17 !important; border-color: #DEDAD6 !important; }
    .bundle-options-container .checkbox-upsells *:has(img), .checkbox-upsells.checkbox-upsells *:has(img) { background: #FFFFFF !important; }
    .checkbox-upsells *::before, .checkbox-upsells *::after { border-radius: 0 !important; }
    .checkbox-upsells img { width: 46px !important; height: 56px !important; object-fit: cover !important; }
    .checkbox-upsells del, .checkbox-upsells del * { color: #6E4A4C !important; }
    .bundle-option .mix-and-match-item + .mix-and-match-item:not(.mix-and-match-item--requires-choice):not(.mix-and-match-item--unavailable) .product-variant-selectors { display: flex !important; margin: 6px 0 0 !important; }
    .bundle-option > input:checked + label .mix-and-match-items, .bundle-option .mix-and-match-items { margin: 0 13px 13px !important; border: 1px solid #DEDAD6 !important; border-radius: 0 !important; background: #FFFFFF !important; overflow: visible; }
    .bundle-option .mix-and-match-item { padding: 13px !important; background: none !important; }
    .bundle-option .mix-and-match-item + .mix-and-match-item { border-top: 1px solid #DEDAD6 !important; }
    .bundle-option .mix-and-match-item + .mix-and-match-item::before { background-color: #290A17 !important; color: #FFFFFF !important; }
    .bundle-option .mix-and-match-item__image { border-radius: 0 !important; object-position: 50% 22%; }
    .bundle-option .mix-and-match-item__title, .bundle-option .mix-and-match-item__required-choice-title { font-size: 14px !important; font-weight: 500 !important; line-height: 1.35 !important; color: #290A17 !important; }
    .bundle-option .mix-and-match-item__note, .bundle-option .mix-and-match-item__variant-title, .bundle-option .mix-and-match-item__required-choice-detail, .bundle-option .mix-and-match-item__product-chooser { font-size: 13px !important; font-weight: 400 !important; color: #6E4A4C !important; }
    .bundle-option .mix-and-match-item__discounted-price { font-size: 14px !important; font-weight: 500 !important; color: #290A17 !important; }
    .bundle-option .mix-and-match-item__normal-price { font-size: 13px !important; color: #6E4A4C !important; }
    .bundle-option .mix-and-match-item__required-choice-error { font-size: 13px !important; color: #A23E24 !important; }
    .bundle-option .mix-and-match-item__required-choice-plus { border-radius: 0 !important; border-color: #92736A !important; color: #290A17 !important; }
    .bundle-option .mix-and-match-item--choice-invalid .mix-and-match-item__required-choice-plus { border-color: #A23E24 !important; color: #A23E24 !important; }
    .product-picker-modal { --product-picker-background-color: #FFFFFF !important; --product-picker-text-color: #290A17 !important; --product-picker-muted-text-color: #6E4A4C !important; --product-picker-image-border-radius: 0px !important; }
    .product-picker-modal__subtitle, .product-picker-modal__products * { color: #290A17 !important; }
    .product-picker-modal__products img { object-position: 50% 22%; }
    .bundle-option .rich-dropdown__trigger { border-radius: 0 !important; border-color: #DEDAD6 !important; background-color: #FFFFFF !important; color: #290A17 !important; }
    .rich-dropdown__menu { border-radius: 0 !important; border-color: #DEDAD6 !important; background: #FFFFFF !important; }
    .rich-dropdown__option { border-radius: 0 !important; color: #290A17 !important; }
  /*END*/`;

  function setup(root) {
    if (root.dataset.luxReady) return;
    root.dataset.luxReady = '1';
    const variants = JSON.parse(root.querySelector('[data-lux-variants]').textContent);
    const form = root.querySelector('.lpdp__form');
    const idInput = form.querySelector('[data-lux-id]');
    const groups = [...form.querySelectorAll('[data-nf-option-group]')];
    const add = form.querySelector('[data-lux-add]');
    const addLabel = form.querySelector('[data-lux-add-label]');
    const price = root.querySelector('[data-lux-price]');
    const compare = root.querySelector('[data-lux-compare]');
    const barInfo = root.querySelector('[data-lux-bar-info]');
    const gallery = root.querySelector('[data-lux-gallery]');
    const count = root.querySelector('[data-lux-count]');
    const shots = [...gallery.querySelectorAll('.lpdp__shot')];
    const colorGroup = groups.find((g) => g.dataset.nfOptionGroup === '1');
    let current = variants.find((v) => String(v.id) === idInput.value) || variants[0];
    let bundleTotal = '';
    /* Groesse wird nicht vorausgewaehlt: erst waehlen, dann in den Warenkorb */
    const sizeGroup = groups.find((g) => g.hasAttribute('data-size'));
    const hint = form.querySelector('[data-lux-hint]');
    const barBtn = root.querySelector('[data-lux-bar-btn]');
    let sized = !sizeGroup || !sizeGroup.hasAttribute('data-ask');

    const optionOf = (v, g) => v.o[Number(g.dataset.pos) - 1];

    const pager = () => {
      const on = shots.filter((s) => !s.hidden && !s.classList.contains('is-over'));
      const w = on[0] ? on[0].getBoundingClientRect().width : 1;
      const i = Math.min(on.length, Math.round(gallery.scrollLeft / Math.max(w, 1)) + 1);
      count.textContent = i + ' / ' + on.length;
      count.hidden = on.length < 2;
    };
    // Raster: zwei nebeneinander, eins breit, zwei nebeneinander. Bei Produkten ohne neue Serie wird das Gym-Foto das breite Bild.
    const layout = () => {
      const on = shots.filter((s) => !s.hidden);
      const fresh = on.some((s) => s.classList.contains('lpdp__shot--shot'));
      const life = on.findIndex((s) => s.classList.contains('lpdp__shot--life'));
      if (!fresh && life > 2) on.splice(2, 0, on.splice(life, 1)[0]);
      const n = [6, 5, 3, 2, 1].find((k) => k <= on.length && (k < 6 || fresh)) || 0;
      gallery.dataset.n = String(n);
      shots.forEach((s) => s.classList.remove('is-over', 'is-extra', 'is-wide', 'is-third'));
      on.forEach((s, i) => {
        s.style.order = String(i);
        s.classList.toggle('is-over', i >= 9);
        s.classList.toggle('is-extra', i >= n);
        s.classList.toggle('is-wide', i % 3 === 2 || n === 1);
      });
      pager();
    };
    // Kaufspalte ist oft höher als das Fenster: erst mitscrollen, dann unten stehen bleiben
    const buy = root.querySelector('.lpdp__sticky');
    const stick = () => { buy.style.top = Math.min(84, window.innerHeight - buy.offsetHeight - 24) + 'px'; };
    if (buy && 'ResizeObserver' in window) { new ResizeObserver(stick).observe(buy); window.addEventListener('resize', stick, { passive: true }); }
    const showColor = (color, imageId) => {
      const key = (color || '').toLowerCase();
      const known = shots.some((s) => s.dataset.color === key);
      const lead = known ? null : shots.find((s) => s.dataset.photo === String(imageId));
      shots.forEach((s) => {
        const c = s.dataset.color;
        s.hidden = c !== '' && c !== key && s !== lead;
      });
      if (shots.every((s) => s.hidden)) shots.forEach((s) => { s.hidden = false; });
      gallery.scrollLeft = 0;
      layout();
    };
    const label = () => {
      const text = !current.a ? add.dataset.sold : (sized ? add.dataset.add : add.dataset.choose);
      const next = current.a && sized && bundleTotal ? text + ' · ' + bundleTotal : text;
      if (addLabel.textContent !== next) addLabel.textContent = next;
      if (barBtn && barBtn.textContent !== text) barBtn.textContent = text;
      const picked = current.o.filter((o, i) => sized || i !== Number(sizeGroup.dataset.pos) - 1).join(' / ');
      if (barInfo) barInfo.textContent = [picked, bundleTotal || current.p].filter(Boolean).join(' · ');
    };
    const syncOptions = () => {
      groups.forEach((g) => {
        const value = optionOf(current, g);
        const ask = g === sizeGroup && !sized;
        g.querySelector('[data-lux-label]').textContent = ask ? g.dataset.none : value;
        g.querySelectorAll('input').forEach((input) => {
          input.checked = !ask && input.value === value;
          input.disabled = !variants.some((v) => v.a && optionOf(v, g) === input.value
            && (g === colorGroup || groups.every((o) => o === g || optionOf(v, o) === optionOf(current, o))));
        });
      });
    };
    const select = (variant, first) => {
      const colorBefore = colorGroup ? optionOf(current, colorGroup) : '';
      current = variant;
      syncOptions();
      price.textContent = variant.p;
      compare.textContent = variant.c;
      compare.hidden = !variant.c;
      add.disabled = !variant.a;
      label();
      if (colorGroup && (first || optionOf(variant, colorGroup) !== colorBefore)) {
        root.dataset.nfModelColor = optionOf(variant, colorGroup).toLowerCase();
        showColor(optionOf(variant, colorGroup), variant.i);
      }
      if (!first) {
        idInput.value = String(variant.id);
        idInput.dispatchEvent(new Event('change', { bubbles: true }));
        const url = new URL(window.location.href);
        url.searchParams.set('variant', variant.id);
        window.history.replaceState({}, '', url);
      }
    };

    form.addEventListener('change', (event) => {
      const input = event.target.closest('[data-nf-option]');
      if (!input) return;
      const group = input.closest('[data-nf-option-group]');
      if (group === sizeGroup) {
        sized = true;
        group.classList.remove('is-missing');
        if (hint) hint.hidden = true;
      }
      const wanted = groups.map((g) => (g === group ? input.value : optionOf(current, g)));
      const exact = variants.find((v) => v.a && groups.every((g, i) => optionOf(v, g) === wanted[i]));
      const near = variants.find((v) => v.a && optionOf(v, group) === input.value);
      if (!exact && near && group === colorGroup && sizeGroup && sizeGroup.hasAttribute('data-ask')) sized = false;
      if (exact || near) select(exact || near); else syncOptions();
    });
    const guard = (event) => {
      if (sized || !current.a) return;
      const button = event.target.closest ? event.target.closest('button[type="submit"]') : null;
      if (event.type === 'submit' ? event.target !== form : !button || button.form !== form) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (hint) hint.hidden = false;
      sizeGroup.classList.add('is-missing');
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      sizeGroup.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
      const firstSize = sizeGroup.querySelector('input:not(:disabled)');
      if (firstSize) firstSize.focus({ preventScroll: true });
    };
    window.addEventListener('click', guard, true);
    window.addEventListener('submit', guard, true);
    gallery.addEventListener('scroll', pager, { passive: true });
    window.addEventListener('resize', pager);
    if (groups.length) select(current, true);
    if (!colorGroup) layout();

    /* Größenhilfe */
    root.addEventListener('click', (event) => {
      const open = event.target.closest('[data-nf-open-size]');
      if (open) {
        const dialog = document.getElementById(open.getAttribute('href').slice(1));
        if (dialog && dialog.showModal) { event.preventDefault(); if (!dialog.open) dialog.showModal(); }
        return;
      }
      const dialog = event.target.closest('dialog.nf-sizedialog');
      if (dialog && (event.target === dialog || event.target.closest('[data-nf-close-size]'))) dialog.close();
    });

    /* Leiste mit Warenkorb-Knopf, sobald der Knopf oben aus dem Bild ist */
    const bar = root.querySelector('[data-lux-bar]');
    if (bar && 'IntersectionObserver' in window) {
      let seen = true;
      const wide = window.matchMedia('(min-width: 990px)');
      const update = () => {
        const gone = wide.matches ? root.getBoundingClientRect().bottom < window.innerHeight * 0.5 : add.getBoundingClientRect().bottom < 0;
        bar.classList.toggle('is-visible', !seen && gone);
      };
      new IntersectionObserver((e) => { seen = e[0].isIntersecting; update(); }).observe(add);
      window.addEventListener('scroll', update, { passive: true });
    }

    /* Mengenangebot: 1 Stück vorausgewählt, Summe im Knopf */
    const enhance = (block) => {
      if (block.dataset.luxDone) return;
      const sr = block.shadowRoot;
      if (!sr || !sr.querySelector('.bundle-option input')) { setTimeout(() => enhance(block), 120); return; }
      block.dataset.luxDone = '1';
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(BUNDLE_CSS);
      sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, sheet];
      const total = () => {
        const on = sr.querySelector('.bundle-option > input:checked');
        const box = on && on.closest('.bundle-option');
        const el = box && (box.querySelector('.price-total .discounted') || box.querySelector('.price-total'));
        bundleTotal = !on || on.id === 'bundle-option-1111' || !el ? '' : el.textContent.trim();
        label();
      };
      const one = sr.querySelector('#bundle-option-1111');
      if (one && !one.checked) one.click();
      /* Shirt 2 und 3 starten mit der Groesse, die oben gewaehlt ist. In den Details bewusst gewaehlte Groessen bleiben. */
      const valuesOf = (v) => (Array.isArray(v.selectedOptions) ? v.selectedOptions.map((o) => o.value) : v.options || []).map((x) => String(x && x.value ? x.value : x));
      const syncSizes = () => {
        if (!sizeGroup) return;
        const size = optionOf(current, sizeGroup);
        const modal = sr.querySelector('.product-picker-modal');
        const chosen = modal && modal.dataset.view === 'details';
        sr.querySelectorAll('.mix-and-match-item + .mix-and-match-item .product-variant-selectors *').forEach((el) => {
          if (typeof el.selectOptionByVariantId !== 'function' || !el.selectedVariant || el.dataset.luxSized) return;
          el.dataset.luxSized = '1';
          if (chosen) return;
          const now = valuesOf(el.selectedVariant);
          const list = el.variants || (el.variantSelection && el.variantSelection.variants) || [];
          const match = list.find((v) => {
            const next = valuesOf(v);
            return v.available !== false && v.availableForSale !== false && next.length === now.length
              && next.includes(size) && next.filter((x, i) => x !== now[i]).every((x) => x === size);
          });
          if (match) el.selectOptionByVariantId(match.id);
        });
      };
      new MutationObserver(() => setTimeout(syncSizes, 0)).observe(sr, { childList: true, subtree: true });
      /* Mischangebot: Rueckenprint statt Vorderseite zeigen, damit man die Designs unterscheiden kann */
      let backs = null;
      const fileOf = (src) => decodeURIComponent((src || '').split('?')[0].split('/').pop());
      const swapImages = () => {
        if (!backs) return;
        sr.querySelectorAll('.mix-and-match-item__image, .product-picker-modal__products img').forEach((img) => {
          const file = fileOf(img.getAttribute('src'));
          if (Object.values(backs).some((b) => fileOf(b) === file)) return;
          const back = backs[file] || backs['t:' + img.alt];
          if (!back) return;
          img.removeAttribute('srcset');
          img.src = back;
        });
      };
      const loadBacks = () => {
        if (backs || !root.dataset.backs || !sr.querySelector('.bundle-option > input:checked + label .mix-and-match-items')) return;
        backs = {};
        fetch(root.dataset.backs).then((r) => r.text()).then((html) => {
          const data = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-lux-backs]');
          if (data) backs = JSON.parse(data.textContent);
          swapImages();
        }).catch(() => {});
      };
      new MutationObserver(swapImages).observe(sr, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
      sr.addEventListener('change', () => setTimeout(loadBacks, 60));
      sr.addEventListener('change', () => setTimeout(total, 60));
      new MutationObserver(total).observe(sr, { childList: true, subtree: true, characterData: true });
      total();
    };
    const find = () => {
      const block = form.querySelector('section-store--bundle-block');
      if (block) enhance(block);
      return !!block;
    };
    if (!find()) {
      const mo = new MutationObserver(() => { if (find()) mo.disconnect(); });
      mo.observe(form, { childList: true, subtree: true });
    }
  }

  const init = (scope) => scope.querySelectorAll('[data-lux-pdp]').forEach(setup);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init(document), { once: true });
  else init(document);
  document.addEventListener('shopify:section:load', (e) => init(e.target));
})();
