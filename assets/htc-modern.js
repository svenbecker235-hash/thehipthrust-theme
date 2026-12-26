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

  function sectionHtml(html) {
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var next = wrap.querySelector('[data-cart-drawer]');
    return next;
  }

  function refreshCart(open) {
    return fetch(root + '?sections=htc-cart-drawer')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var html = data['htc-cart-drawer'];
        var next = sectionHtml(html);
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
      upsell.addEventListener('click', function () {
        addItems([{ id: Number(upsell.getAttribute('data-upsell-add')), quantity: 1 }]);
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
  });

  document.querySelectorAll('form[data-product-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var id = form.querySelector('[data-variant-id]').value;
      addItems([{ id: Number(id), quantity: 1 }]).catch(function () {
        form.submit();
      });
    });
  });

  var sticky = document.querySelector('[data-sticky-atc]');
  var atc = document.querySelector('[data-atc]');
  if (sticky && atc && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      sticky.classList.toggle('is-visible', !entries[0].isIntersecting);
    }).observe(atc);
  }
  var stickyAdd = document.querySelector('[data-sticky-add]');
  if (stickyAdd) {
    stickyAdd.addEventListener('click', function () {
      var form = document.querySelector('form[data-product-form]');
      if (form) form.requestSubmit();
    });
  }

  var productRoot = document.querySelector('[data-product-root]');
  if (productRoot) {
    var jsonEl = document.querySelector('[data-product-json]');
    var variants = [];
    try { variants = JSON.parse(jsonEl.textContent); } catch (err) {}
    productRoot.querySelectorAll('[data-option]').forEach(function (input) {
      input.addEventListener('change', function () {
        var selected = [];
        productRoot.querySelectorAll('fieldset').forEach(function (fs) {
          var checked = fs.querySelector('[data-option]:checked');
          if (checked) selected.push(checked.value);
        });
        var match = variants.find(function (v) {
          return selected.every(function (val, i) { return v.options[i] === val; });
        });
        if (!match) return;
        var idInput = document.querySelector('[data-variant-id]');
        if (idInput) idInput.value = match.id;
        var price = document.querySelector('[data-price]');
        if (price && window.Shopify && Shopify.formatMoney) price.textContent = Shopify.formatMoney(match.price);
        else if (price) price.textContent = (match.price / 100).toFixed(2);
        var btn = document.querySelector('[data-atc]');
        if (btn) btn.disabled = !match.available;
      });
    });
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
  if (filters) {
    filters.addEventListener('submit', function (e) {
      e.preventDefault();
      applyFilters();
    });
    filters.addEventListener('change', function () { applyFilters(); });
  }
  function applyFilters() {
    var params = new URLSearchParams(new FormData(filters));
    var url = window.location.pathname + '?' + params.toString();
    var sectionId = document.querySelector('[data-collection-root]').closest('.shopify-section');
    var sid = sectionId ? sectionId.id.replace('shopify-section-', '') : '';
    fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'sections=' + sid)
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
  function bindFilters() {
    filters = document.querySelector('[data-collection-filters]');
    if (!filters) return;
    filters.addEventListener('submit', function (e) { e.preventDefault(); applyFilters(); });
    filters.addEventListener('change', function () { applyFilters(); });
  }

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
