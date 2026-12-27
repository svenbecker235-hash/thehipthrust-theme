(function () {
  var root = (window.Shopify && Shopify.routes && Shopify.routes.root) || '/';
  var drawer = document.querySelector('[data-cart-drawer]');
  var lastFocus = null;
  var announcer = document.getElementById('sr-announcer');

  function announce(text) {
    if (!announcer || !text) return;
    announcer.textContent = '';
    requestAnimationFrame(function () { announcer.textContent = text; });
  }

  function money(cents) {
    if (window.Shopify && Shopify.formatMoney) return Shopify.formatMoney(cents);
    return (Number(cents) / 100).toFixed(2).replace('.', ',') + ' €';
  }

  function sectionHtml(html) {
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    return wrap.querySelector('[data-cart-drawer]');
  }

  function refreshCart(open) {
    return fetch(root + '?sections=htc-cart-drawer')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var next = sectionHtml(data['htc-cart-drawer']);
        if (next && drawer) {
          var wasOpen = drawer.open;
          drawer.replaceWith(next);
          drawer = next;
          bindDrawer();
          if (open || wasOpen) openCart();
        }
        return fetch(root + 'cart.js').then(function (r) { return r.json(); });
      })
      .then(function (cart) {
        document.querySelectorAll('[data-cart-count]').forEach(function (el) {
          el.textContent = cart.item_count;
        });
        return cart;
      });
  }

  function openCart() {
    if (!drawer || typeof drawer.showModal !== 'function') {
      window.location.href = root + 'cart';
      return;
    }
    lastFocus = document.activeElement;
    if (!drawer.open) drawer.showModal();
    var closeBtn = drawer.querySelector('[data-cart-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closeCart() {
    if (drawer && drawer.open) drawer.close();
  }

  function bindDrawer() {
    if (!drawer) return;
    drawer.addEventListener('close', function () {
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    });
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer) closeCart();
    });
    var closeBtn = drawer.querySelector('[data-cart-close]');
    if (closeBtn) closeBtn.addEventListener('click', closeCart);
    drawer.querySelectorAll('[data-qty-change]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        changeLine(btn.getAttribute('data-qty-change'), Number(btn.getAttribute('data-qty')));
      });
    });
    drawer.querySelectorAll('[data-qty-input]').forEach(function (input) {
      input.addEventListener('change', function () {
        changeLine(input.getAttribute('data-qty-input'), Number(input.value));
      });
    });
    var upsell = drawer.querySelector('[data-upsell-add]');
    if (upsell) {
      drawer.querySelectorAll('[data-upsell-variant]').forEach(function (input) {
        input.addEventListener('change', function () {
          upsell.textContent = upsell.getAttribute('data-add-label') || upsell.textContent;
        });
      });
      upsell.addEventListener('click', function () {
        var needs = upsell.getAttribute('data-needs-size') === 'true';
        var chosen = drawer.querySelector('[data-upsell-variant]:checked');
        if (needs && !chosen) {
          var first = drawer.querySelector('[data-upsell-variant]:not(:disabled)');
          if (first) first.focus();
          return;
        }
        var id = chosen ? chosen.value : upsell.getAttribute('data-default-id');
        addItems([{ id: Number(id), quantity: 1 }]);
      });
    }
  }

  function changeLine(key, quantity) {
    if (!drawer) return;
    drawer.setAttribute('aria-busy', 'true');
    fetch(root + 'cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: key, quantity: quantity, sections: 'htc-cart-drawer' })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.sections && data.sections['htc-cart-drawer']) {
          var next = sectionHtml(data.sections['htc-cart-drawer']);
          if (next) {
            drawer.replaceWith(next);
            drawer = next;
            bindDrawer();
            openCart();
          }
        } else {
          return refreshCart(true);
        }
        document.querySelectorAll('[data-cart-count]').forEach(function (el) {
          el.textContent = data.item_count;
        });
      })
      .finally(function () { if (drawer) drawer.removeAttribute('aria-busy'); });
  }

  function addItems(items) {
    return fetch(root + 'cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items, sections: 'htc-cart-drawer' })
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (data.status) throw data;
      announce(data.title || '');
      if (data.sections && data.sections['htc-cart-drawer']) {
        var next = sectionHtml(data.sections['htc-cart-drawer']);
        if (next && drawer) {
          drawer.replaceWith(next);
          drawer = next;
          bindDrawer();
        }
      }
      return refreshCart(true);
    });
  }

  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-cart-open]');
    if (open && drawer) {
      e.preventDefault();
      lastFocus = open;
      openCart();
    }
    var quick = e.target.closest('[data-quick-add]');
    if (quick) {
      e.preventDefault();
      if (quick.getAttribute('data-needs-size') === 'true') {
        window.location.href = quick.getAttribute('data-product-url');
        return;
      }
      addItems([{ id: Number(quick.getAttribute('data-variant-id')), quantity: 1 }]);
    }
  });

  function sizeMissing() {
    var picker = document.querySelector('[data-size-picker]');
    if (!picker) return false;
    return !picker.querySelector('[data-option]:checked');
  }

  function focusSize() {
    var picker = document.querySelector('[data-size-picker]');
    if (!picker) return;
    picker.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var first = picker.querySelector('[data-option]:not(:disabled)');
    if (first) first.focus();
  }

  document.querySelectorAll('form[data-product-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sizeMissing()) {
        focusSize();
        return;
      }
      var id = form.querySelector('[data-variant-id]').value;
      if (!id) {
        focusSize();
        return;
      }
      addItems([{ id: Number(id), quantity: 1 }]).catch(function () { form.submit(); });
    });
  });

  var sticky = document.querySelector('[data-sticky-atc]');
  var atc = document.querySelector('[data-atc]');
  function syncSticky() {
    if (!sticky || !atc) return;
    var show = window.matchMedia('(max-width: 989px)').matches && atc.getBoundingClientRect().bottom < 0;
    sticky.classList.toggle('is-visible', show);
  }
  if (sticky && atc) {
    sticky.classList.remove('is-visible');
    window.addEventListener('scroll', syncSticky, { passive: true });
    window.addEventListener('resize', syncSticky);
    syncSticky();
  }
  var stickyAdd = document.querySelector('[data-sticky-add]');
  if (stickyAdd) {
    stickyAdd.addEventListener('click', function () {
      if (sizeMissing()) {
        focusSize();
        return;
      }
      var form = document.querySelector('form[data-product-form]');
      if (form) form.requestSubmit();
    });
  }

  var productRoot = document.querySelector('[data-product-root]');
  var variants = [];
  if (productRoot) {
    var jsonEl = document.querySelector('[data-product-json]');
    try { variants = JSON.parse(jsonEl.textContent); } catch (err) {}
    var idInput = document.querySelector('[data-variant-id]');
    var sizePicker = document.querySelector('[data-size-picker]');
    if (!sizePicker && variants[0] && idInput) idInput.value = variants[0].id;

    function selectedOptions() {
      var selected = [];
      var complete = true;
      productRoot.querySelectorAll('[data-option-group]').forEach(function (fs) {
        var checked = fs.querySelector('[data-option]:checked');
        if (!checked) complete = false;
        selected.push(checked ? checked.value : null);
      });
      return { selected: selected, complete: complete };
    }

    function syncVariant() {
      var state = selectedOptions();
      var btn = document.querySelector('[data-atc]');
      var stickyBtn = document.querySelector('[data-sticky-add]');
      var stickySize = document.querySelector('[data-sticky-size]');
      if (!state.complete) {
        if (idInput) idInput.value = '';
        if (btn) {
          btn.textContent = btn.getAttribute('data-choose');
          btn.setAttribute('aria-disabled', 'true');
        }
        if (stickyBtn) {
          stickyBtn.textContent = btn ? btn.getAttribute('data-choose') : stickyBtn.textContent;
          stickyBtn.setAttribute('aria-disabled', 'true');
        }
        if (stickySize && btn) stickySize.textContent = btn.getAttribute('data-choose');
        return;
      }
      var match = variants.find(function (v) {
        return state.selected.every(function (val, i) { return v.options[i] === val; });
      });
      if (!match) return;
      if (idInput) idInput.value = match.id;
      var price = document.querySelector('[data-price]');
      if (price) price.textContent = money(match.price);
      var stickyPrice = document.querySelector('[data-sticky-price]');
      if (stickyPrice) stickyPrice.textContent = money(match.price);
      var colorName = document.querySelector('[data-color-name]');
      var colorChecked = productRoot.querySelector('.htc-swatches [data-option]:checked');
      if (colorName && colorChecked) colorName.textContent = colorChecked.value;
      if (btn) {
        btn.textContent = match.available ? btn.getAttribute('data-add') : btn.getAttribute('data-sold');
        btn.disabled = !match.available;
        btn.removeAttribute('aria-disabled');
      }
      if (stickyBtn && btn) {
        stickyBtn.textContent = btn.textContent;
        stickyBtn.removeAttribute('aria-disabled');
      }
      if (stickySize) {
        var sizeChecked = sizePicker && sizePicker.querySelector('[data-option]:checked');
        stickySize.textContent = sizeChecked ? sizeChecked.value : '';
      }
    }

    productRoot.querySelectorAll('[data-option]').forEach(function (input) {
      input.addEventListener('change', syncVariant);
    });
    syncVariant();
  }

  var track = document.querySelector('[data-gallery-track]');
  if (track) {
    var slides = track.querySelectorAll('.htc-gallery__slide');
    if (!slides.length) slides = track.querySelectorAll('img');
    var count = document.querySelector('[data-gallery-count]');
    var progress = document.querySelector('[data-gallery-progress]');
    function syncGallery() {
      var i = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
      if (count) count.textContent = (i + 1) + ' / ' + slides.length;
      if (progress) progress.style.width = (((i + 1) / Math.max(slides.length, 1)) * 100) + '%';
    }
    syncGallery();
    track.addEventListener('scroll', syncGallery, { passive: true });
  }

  var sizeGuide = document.querySelector('[data-size-guide]');
  var sizeOpen = document.querySelector('[data-size-open]');
  if (sizeGuide && sizeOpen) {
    sizeOpen.addEventListener('click', function () {
      lastFocus = sizeOpen;
      sizeGuide.showModal();
    });
    sizeGuide.querySelector('[data-size-close]').addEventListener('click', function () { sizeGuide.close(); });
    sizeGuide.addEventListener('close', function () { if (lastFocus) lastFocus.focus(); });
  }

  var menuBtn = document.querySelector('[data-htc-menu]');
  var menu = document.querySelector('[data-htc-drawer]');
  if (menuBtn && menu && typeof menu.showModal === 'function') {
    menuBtn.addEventListener('click', function () {
      menu.showModal();
      menuBtn.setAttribute('aria-expanded', 'true');
    });
    menu.addEventListener('close', function () {
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.focus();
    });
    menu.addEventListener('click', function (e) {
      if (e.target === menu || e.target.closest('[data-htc-drawer-close]') || e.target.closest('a')) menu.close();
    });
  }

  var filters = document.querySelector('[data-collection-filters]');
  function applyFilters() {
    var params = new URLSearchParams(new FormData(filters));
    var url = window.location.pathname + '?' + params.toString();
    var sectionEl = document.querySelector('[data-collection-root]').closest('.shopify-section');
    var sid = sectionEl ? sectionEl.id.replace('shopify-section-', '') : '';
    fetch(url + '&sections=' + sid)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var html = data[sid];
        if (!html) { window.location.href = url; return; }
        var wrap = document.createElement('div');
        wrap.innerHTML = html;
        var next = wrap.querySelector('[data-collection-root]');
        var current = document.querySelector('[data-collection-root]');
        if (next && current) current.replaceWith(next);
        history.replaceState({}, '', url);
        bindFilters();
      })
      .catch(function () { window.location.href = url; });
  }
  function syncFilterMenu() {
    var menu = document.querySelector('.htc-filter-menu');
    if (!menu) return;
    if (window.matchMedia('(min-width: 640px)').matches) menu.setAttribute('open', '');
    else menu.removeAttribute('open');
  }
  function bindFilters() {
    filters = document.querySelector('[data-collection-filters]');
    if (!filters) return;
    filters.addEventListener('change', function () { applyFilters(); });
    syncFilterMenu();
  }
  bindFilters();
  window.addEventListener('resize', syncFilterMenu);

  var video = document.querySelector('[data-hero-video]');
  var pauseBtn = document.querySelector('[data-hero-pause]');
  if (video) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      video.src = video.getAttribute('data-src');
      video.play().catch(function () {});
      if (pauseBtn) {
        pauseBtn.hidden = false;
        pauseBtn.addEventListener('click', function () {
          if (video.paused) { video.play(); pauseBtn.textContent = '❚❚'; }
          else { video.pause(); pauseBtn.textContent = '▶'; }
        });
      }
    }
  }

  bindDrawer();
})();
