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
    var format = drawer && drawer.getAttribute('data-money-format');
    var currency = drawer && drawer.getAttribute('data-ship-currency');
    var value = Number(cents) || 0;
    if (window.Shopify && Shopify.formatMoney && format) return Shopify.formatMoney(value, format);
    if (window.Shopify && Shopify.formatMoney) return Shopify.formatMoney(value);
    var amount = (value / 100).toFixed(2);
    if (!format) {
      if (currency === 'USD') return '$' + amount;
      if (currency === 'EUR' || !currency) return amount.replace('.', ',') + ' €';
      return amount + ' ' + currency;
    }
    return format
      .replace(/\{\{\s*amount_with_comma_separator\s*\}\}/, amount.replace('.', ','))
      .replace(/\{\{\s*amount_no_decimals\s*\}\}/, String(Math.round(value / 100)))
      .replace(/\{\{\s*amount\s*\}\}/, amount);
  }

  var cartState = null;
  var upsellPool = [];
  var lineTimers = {};
  var lineSeq = {};
  var lineInflight = {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setCount(count) {
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = count;
    });
  }

  function showCartError(message) {
    var el = drawer && drawer.querySelector('[data-cart-error]');
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  function readUpsellPool() {
    var node = drawer && drawer.querySelector('[data-upsell-pool]');
    if (!node) return;
    try { upsellPool = JSON.parse(node.textContent); } catch (err) { upsellPool = []; }
  }

  function lockScroll(on) {
    document.documentElement.classList.toggle('htc-cart-open', on);
  }

  function openCart() {
    if (!drawer || typeof drawer.showModal !== 'function') {
      window.location.href = root + 'cart';
      return;
    }
    lastFocus = document.activeElement;
    if (!drawer.open) drawer.showModal();
    lockScroll(true);
    if (reduceMotion) drawer.classList.add('is-open');
    else requestAnimationFrame(function () { drawer.classList.add('is-open'); });
    var closeBtn = drawer.querySelector('[data-cart-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closeCart() {
    if (!drawer || !drawer.open) return;
    drawer.classList.remove('is-open');
    var finish = function () {
      if (drawer.open) drawer.close();
      lockScroll(false);
    };
    if (reduceMotion) finish();
    else window.setTimeout(finish, 280);
  }

  function shipState(total) {
    var threshold = Number(drawer.getAttribute('data-ship-threshold')) || 0;
    var remaining = Math.max(threshold - total, 0);
    var progress = threshold > 0 ? Math.min(100, Math.round(total * 100 / threshold)) : 100;
    var msg = remaining > 0
      ? (drawer.getAttribute('data-ship-remaining') || '').replace('__AMOUNT__', money(remaining))
      : (drawer.getAttribute('data-ship-reached') || '');
    return { progress: progress, msg: msg };
  }

  function paintTotals(total, count) {
    var sub = drawer.querySelector('[data-cart-subtotal]');
    if (sub) sub.textContent = money(total);
    if (drawer.getAttribute('data-free-shipping-enabled') === 'true') {
      var ship = shipState(total);
      var msg = drawer.querySelector('[data-ship-msg]');
      var bar = drawer.querySelector('[data-ship-bar]');
      if (msg) msg.textContent = ship.msg;
      if (bar) bar.style.width = ship.progress + '%';
    }
    setCount(count);
  }

  function lineFromDom(line) {
    return {
      key: line.getAttribute('data-line'),
      quantity: Number(line.getAttribute('data-qty')) || 0,
      unit: Number(line.getAttribute('data-unit-price')) || 0,
      linePrice: Number(line.getAttribute('data-line-price')) || 0,
      productId: Number(line.getAttribute('data-product-id')) || 0
    };
  }

  function paintLine(line, quantity) {
    var unit = Number(line.getAttribute('data-unit-price')) || 0;
    var linePrice = unit * quantity;
    line.setAttribute('data-qty', String(quantity));
    line.setAttribute('data-line-price', String(linePrice));
    var input = line.querySelector('[data-qty-input]');
    if (input) input.value = quantity;
    var price = line.querySelector('[data-line-price-text]');
    if (price) price.textContent = money(linePrice);
  }

  function optimisticTotals() {
    var total = 0;
    var count = 0;
    drawer.querySelectorAll('[data-line]').forEach(function (line) {
      if (line.classList.contains('is-removing')) return;
      var qty = Number(line.getAttribute('data-qty')) || 0;
      total += Number(line.getAttribute('data-line-price')) || 0;
      count += qty;
    });
    paintTotals(total, count);
    var removing = drawer.querySelector('[data-line].is-removing');
    var empty = count === 0 && !removing;
    var emptyEl = drawer.querySelector('[data-cart-empty]');
    var filled = drawer.querySelector('[data-cart-filled]');
    var foot = drawer.querySelector('[data-cart-foot]');
    var status = drawer.querySelector('[data-cart-status]');
    if (emptyEl) emptyEl.hidden = !empty;
    if (filled) filled.hidden = empty;
    if (foot) foot.hidden = empty;
    if (status) status.hidden = empty || drawer.getAttribute('data-free-shipping-enabled') !== 'true';
  }

  function productIdsInCart() {
    var ids = {};
    drawer.querySelectorAll('[data-line]').forEach(function (line) {
      if (!line.classList.contains('is-removing')) ids[line.getAttribute('data-product-id')] = true;
    });
    return ids;
  }

  function renderUpsell(product) {
    var filled = drawer.querySelector('[data-cart-filled]');
    if (!filled || !product) return;
    var copy = { heading: 'Pairs with', add: 'Add' };
    var copyNode = drawer.querySelector('[data-upsell-copy]');
    try { if (copyNode) copy = JSON.parse(copyNode.textContent); } catch (err) {}
    var current = filled.querySelector('[data-upsell]');
    if (current) current.remove();
    var wrap = document.createElement('div');
    wrap.className = 'htc-upsell';
    wrap.setAttribute('data-upsell', '');
    wrap.setAttribute('data-upsell-product', String(product.id));
    if (product.preorder) wrap.setAttribute('data-preorder-value', product.preorder);
    var img = product.image ? '<img src="' + product.image + '" alt="" width="80" height="100" loading="lazy">' : '';
    var sizes = '';
    if (product.needsSize) {
      sizes = '<div class="htc-sizes" data-upsell-sizes>' + product.variants.map(function (variant) {
        var label = (variant.options && variant.options.length > 1) ? variant.options[variant.options.length - 1] : variant.title;
        return '<label><input type="radio" name="upsell-size" value="' + variant.id + '" data-upsell-variant' + (variant.available ? '' : ' disabled') + '><span>' + label + '</span></label>';
      }).join('') + '</div>';
    }
    wrap.innerHTML = '<div class="htc-upsell__row">' + img + '<div><p>' + copy.heading + '</p><a href="' + product.url + '" data-upsell-title></a><p data-upsell-price></p></div></div>' + sizes + '<button type="button" class="htc-btn" data-upsell-add data-default-id="' + product.defaultId + '" data-needs-size="' + (product.needsSize ? 'true' : 'false') + '" data-add-label="' + copy.add + '"' + (product.preorder ? ' data-preorder-value="' + String(product.preorder).replace(/"/g, '&quot;') + '"' : '') + '>' + copy.add + '</button>';
    wrap.querySelector('[data-upsell-title]').textContent = product.title;
    wrap.querySelector('[data-upsell-price]').textContent = money(product.price);
    filled.appendChild(wrap);
  }

  function syncUpsell() {
    var current = drawer.querySelector('[data-upsell]');
    var ids = productIdsInCart();
    if (current && !ids[current.getAttribute('data-upsell-product')]) return;
    var next = upsellPool.find(function (product) { return !ids[String(product.id)]; });
    if (!next) {
      if (current) current.remove();
      return;
    }
    if (current && current.getAttribute('data-upsell-product') === String(next.id)) return;
    renderUpsell(next);
  }

  function ensureLine(item) {
    var list = drawer.querySelector('[data-cart-lines]');
    if (!list) return;
    var line = list.querySelector('[data-line="' + item.key + '"]');
    if (line) {
      line.classList.remove('is-removing');
      line.setAttribute('data-unit-price', String(item.final_price));
      line.setAttribute('data-product-id', String(item.product_id));
      paintLine(line, item.quantity);
      line.setAttribute('data-line-price', String(item.final_line_price));
      var price = line.querySelector('[data-line-price-text]');
      if (price) price.textContent = money(item.final_line_price);
      return;
    }
    line = document.createElement('li');
    line.className = 'htc-line';
    line.setAttribute('data-line', item.key);
    line.setAttribute('data-product-id', String(item.product_id));
    line.setAttribute('data-unit-price', String(item.final_price));
    line.setAttribute('data-line-price', String(item.final_line_price));
    line.setAttribute('data-qty', String(item.quantity));
    var variant = item.variant_title && item.variant_title !== 'Default Title' ? '<p>' + item.variant_title + '</p>' : '';
    var props = '';
    if (item.properties) {
      Object.keys(item.properties).forEach(function (key) {
        if (!key || key.charAt(0) === '_' || !item.properties[key]) return;
        props += '<p class="htc-line__prop"></p>';
      });
    }
    var image = item.image ? '<a href="' + item.url + '"><img src="' + item.image + '" alt="" width="84" height="105" loading="lazy"></a>' : '<a href="' + item.url + '"></a>';
    line.innerHTML = image + '<div><a href="' + item.url + '"></a>' + variant + props + '<p data-line-price-text></p><div class="htc-line__actions"><div class="htc-qty"><button type="button" data-qty-step="-1" aria-label="' + drawer.getAttribute('data-label-decrease') + '">−</button><input type="number" min="0" data-qty-input value="' + item.quantity + '"><button type="button" data-qty-step="1" aria-label="' + drawer.getAttribute('data-label-increase') + '">+</button></div><button type="button" class="htc-remove" data-qty-remove>' + drawer.getAttribute('data-label-remove') + '</button></div></div>';
    line.querySelector('div a').textContent = item.product_title;
    if (item.properties) {
      var propNodes = line.querySelectorAll('.htc-line__prop');
      var propIndex = 0;
      Object.keys(item.properties).forEach(function (key) {
        if (!key || key.charAt(0) === '_' || !item.properties[key]) return;
        if (propNodes[propIndex]) propNodes[propIndex].textContent = (key === 'Pre-order' ? drawer.getAttribute('data-label-preorder') || key : key) + ': ' + item.properties[key];
        propIndex += 1;
      });
    }
    line.querySelector('[data-line-price-text]').textContent = money(item.final_line_price);
    list.appendChild(line);
  }

  function reconcile(cart) {
    cartState = cart;
    var list = drawer.querySelector('[data-cart-lines]');
    var keys = {};
    (cart.items || []).forEach(function (item) {
      keys[item.key] = true;
      ensureLine(item);
    });
    if (list) {
      list.querySelectorAll('[data-line]').forEach(function (line) {
        if (!keys[line.getAttribute('data-line')]) {
          if (line.classList.contains('is-removing')) window.setTimeout(function () { line.remove(); optimisticTotals(); }, 180);
          else line.remove();
        }
      });
    }
    paintTotals(cart.total_price, cart.item_count);
    var empty = cart.item_count === 0 && !drawer.querySelector('[data-line].is-removing');
    var emptyEl = drawer.querySelector('[data-cart-empty]');
    var filled = drawer.querySelector('[data-cart-filled]');
    var foot = drawer.querySelector('[data-cart-foot]');
    var status = drawer.querySelector('[data-cart-status]');
    if (emptyEl) emptyEl.hidden = !empty;
    if (filled) filled.hidden = empty;
    if (foot) foot.hidden = empty;
    if (status) status.hidden = empty || drawer.getAttribute('data-free-shipping-enabled') !== 'true';
    syncUpsell();
  }

  function refreshCartQuiet() {
    return fetch(root + 'cart.js').then(function (r) { return r.json(); }).then(function (cart) {
      var busy = Object.keys(lineInflight).some(function (key) { return lineInflight[key]; });
      if (!busy) reconcile(cart);
      else setCount(cart.item_count);
      return cart;
    });
  }

  function queueLine(key, quantity) {
    var line = drawer.querySelector('[data-line="' + key + '"]');
    if (!line) return;
    showCartError('');
    if (quantity <= 0) {
      line.classList.add('is-removing');
      line.style.maxHeight = line.scrollHeight + 'px';
      requestAnimationFrame(function () { line.style.maxHeight = '0px'; });
    } else {
      line.classList.remove('is-removing');
      paintLine(line, quantity);
    }
    optimisticTotals();
    lineSeq[key] = (lineSeq[key] || 0) + 1;
    var seq = lineSeq[key];
    clearTimeout(lineTimers[key]);
    lineTimers[key] = setTimeout(function () { flushLine(key, quantity, seq); }, 90);
  }

  function flushLine(key, quantity, seq) {
    if (lineInflight[key]) {
      lineTimers[key] = setTimeout(function () { flushLine(key, quantity, seq); }, 90);
      return;
    }
    lineInflight[key] = true;
    fetch(root + 'cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: key, quantity: quantity })
    })
      .then(function (r) { return r.json().then(function (data) { return { ok: r.ok, data: data }; }); })
      .then(function (res) {
        if (seq !== lineSeq[key]) return;
        if (!res.ok || res.data.status) {
          showCartError(res.data.description || res.data.message || 'Cart update failed');
          return refreshCartQuiet();
        }
        reconcile(res.data);
      })
      .catch(function () {
        if (seq !== lineSeq[key]) return;
        showCartError('Cart update failed');
        return refreshCartQuiet();
      })
      .finally(function () { lineInflight[key] = false; });
  }

  function bindDrawer() {
    if (!drawer || drawer.getAttribute('data-bound') === 'true') return;
    drawer.setAttribute('data-bound', 'true');
    readUpsellPool();
    drawer.addEventListener('close', function () {
      drawer.classList.remove('is-open');
      lockScroll(false);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    });
    drawer.addEventListener('cancel', function (e) {
      e.preventDefault();
      closeCart();
    });
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer) closeCart();
      if (e.target.closest('[data-cart-close]')) closeCart();
      var step = e.target.closest('[data-qty-step]');
      if (step) {
        var line = step.closest('[data-line]');
        queueLine(line.getAttribute('data-line'), (Number(line.getAttribute('data-qty')) || 0) + Number(step.getAttribute('data-qty-step')));
      }
      if (e.target.closest('[data-qty-remove]')) {
        var removeLine = e.target.closest('[data-line]');
        queueLine(removeLine.getAttribute('data-line'), 0);
      }
      var upsell = e.target.closest('[data-upsell-add]');
      if (upsell) {
        var needs = upsell.getAttribute('data-needs-size') === 'true';
        var chosen = drawer.querySelector('[data-upsell-variant]:checked');
        if (needs && !chosen) {
          var first = drawer.querySelector('[data-upsell-variant]:not(:disabled)');
          if (first) first.focus();
          return;
        }
        var id = chosen ? chosen.value : upsell.getAttribute('data-default-id');
        upsell.classList.add('is-loading');
        addItems([cartItem(id, upsell)], upsell);
      }
    });
    drawer.addEventListener('change', function (e) {
      if (!e.target.matches('[data-qty-input]')) return;
      var line = e.target.closest('[data-line]');
      queueLine(line.getAttribute('data-line'), Number(e.target.value));
    });
  }

  function cartItem(id, trigger) {
    var item = { id: Number(id), quantity: 1 };
    var value = trigger && trigger.getAttribute('data-preorder-value');
    if (!value) {
      var field = document.querySelector('[data-preorder-property]');
      if (field && trigger && trigger.closest('[data-product-root], form[data-product-form], [data-sticky-atc]')) value = field.value;
    }
    if (value) item.properties = { 'Pre-order': value };
    return item;
  }

  function addItems(items, trigger, beforeOpen) {
    if (trigger) trigger.classList.add('is-loading');
    return fetch(root + 'cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items })
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (data.status) throw data;
      announce(data.title || '');
      return fetch(root + 'cart.js').then(function (r) { return r.json(); });
    }).then(function (cart) {
      reconcile(cart);
      if (beforeOpen) beforeOpen();
      openCart();
      return cart;
    }).finally(function () {
      if (trigger) trigger.classList.remove('is-loading');
    });
  }

  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-cart-open]');
    if (open && drawer) {
      e.preventDefault();
      lastFocus = open;
      openCart();
      refreshCartQuiet();
    }
    var quick = e.target.closest('[data-quick-add]');
    if (quick) {
      e.preventDefault();
      if (quick.getAttribute('data-needs-size') === 'true') {
        openQuick(quick);
        return;
      }
      addItems([cartItem(quick.getAttribute('data-variant-id'), quick)], quick);
    }
  });

  var quickSheet = document.querySelector('[data-quick-sheet]');
  var quickState = null;
  var COLOR_NAMES = ['color', 'colour', 'farbe', 'couleur', 'colore', 'kleur'];
  var SIZE_NAMES = ['size', 'größe', 'groesse', 'taille', 'talla', 'tamaño', 'taglia', 'misura', 'maat'];

  function quickPart(name) {
    return quickSheet.querySelector('[data-quick-' + name + ']');
  }

  function openQuick(trigger) {
    var url = trigger.getAttribute('data-product-url');
    if (!quickSheet || typeof quickSheet.showModal !== 'function') {
      window.location.href = url;
      return;
    }
    trigger.classList.add('is-loading');
    fetch(url.split('?')[0] + '.js')
      .then(function (r) {
        if (!r.ok) throw r;
        return r.json();
      })
      .then(function (product) {
        fillQuick(product, trigger, url);
        quickSheet.showModal();
        lockScroll(true);
      })
      .catch(function () { window.location.href = url; })
      .finally(function () { trigger.classList.remove('is-loading'); });
  }

  function fillQuick(product, trigger, url) {
    var first = product.variants.find(function (v) { return v.available; }) || product.variants[0];
    var card = trigger.closest('.htc-card');
    var note = trigger.getAttribute('data-preorder-value');
    var box = quickPart('options');
    quickState = { product: product, trigger: trigger, selected: [], colors: [] };
    box.textContent = '';
    product.options.forEach(function (option, index) {
      var name = String(option.name).toLowerCase();
      var isColor = COLOR_NAMES.indexOf(name) > -1;
      var isSize = SIZE_NAMES.indexOf(name) > -1;
      var fieldset = document.createElement('fieldset');
      var legend = document.createElement('legend');
      var list = document.createElement('div');
      fieldset.className = 'htc-opt';
      legend.textContent = isColor ? quickSheet.getAttribute('data-label-color') : (isSize ? quickSheet.getAttribute('data-label-size') : option.name);
      list.className = isColor ? 'htc-swatches' : 'htc-sizes';
      quickState.selected[index] = isColor ? first.options[index] : null;
      quickState.colors[index] = isColor;
      option.values.forEach(function (value) {
        var label = document.createElement('label');
        var input = document.createElement('input');
        var face = document.createElement('span');
        input.type = 'radio';
        input.name = 'quick-option-' + index;
        input.value = value;
        input.checked = quickState.selected[index] === value;
        input.setAttribute('data-quick-option', String(index));
        label.appendChild(input);
        label.appendChild(face);
        if (isColor) {
          var hidden = document.createElement('span');
          var swatchName = document.createElement('span');
          var dot = card && Array.prototype.find.call(card.querySelectorAll('.htc-card__swatches i'), function (el) { return el.title === value; });
          hidden.className = 'visually-hidden';
          hidden.textContent = value;
          face.appendChild(hidden);
          if (dot) face.style.background = dot.style.background;
          swatchName.className = 'htc-swatch-name';
          swatchName.setAttribute('aria-hidden', 'true');
          swatchName.textContent = value;
          label.appendChild(swatchName);
        } else {
          face.textContent = value;
        }
        list.appendChild(label);
      });
      fieldset.appendChild(legend);
      fieldset.appendChild(list);
      box.appendChild(fieldset);
    });
    quickPart('name').textContent = product.title;
    quickPart('link').href = url;
    quickPart('note').textContent = note || '';
    quickPart('note').hidden = !note;
    quickPart('error').hidden = true;
    syncQuick();
  }

  function quickMatches(variant, skipIndex) {
    return quickState.selected.every(function (value, i) {
      return i === skipIndex || value === null || variant.options[i] === value;
    });
  }

  function syncQuick() {
    var product = quickState.product;
    var submit = quickPart('submit');
    var complete = quickState.selected.indexOf(null) === -1;
    var current = product.variants.find(function (v) { return quickMatches(v, -1); }) || product.variants[0];
    var image = current.featured_image ? current.featured_image.src : product.featured_image;
    var img = quickPart('image');
    var compare = quickPart('compare');
    quickSheet.querySelectorAll('[data-quick-option]').forEach(function (input) {
      var index = Number(input.getAttribute('data-quick-option'));
      input.disabled = !product.variants.some(function (v) {
        return v.available && v.options[index] === input.value && (quickState.colors[index] || quickMatches(v, index));
      });
    });
    if (image) img.src = image + (image.indexOf('?') > -1 ? '&' : '?') + 'width=240';
    img.hidden = !image;
    quickPart('price').textContent = money(current.price);
    compare.hidden = !(current.compare_at_price > current.price);
    compare.textContent = compare.hidden ? '' : money(current.compare_at_price);
    quickState.variant = complete ? current : null;
    submit.textContent = quickSheet.getAttribute(!complete ? 'data-label-choose' : (current.available ? 'data-label-add' : 'data-label-sold'));
    submit.disabled = complete && !current.available;
    if (complete) submit.removeAttribute('aria-disabled');
    else submit.setAttribute('aria-disabled', 'true');
  }

  if (quickSheet) {
    quickSheet.addEventListener('change', function (e) {
      if (!e.target.matches('[data-quick-option]')) return;
      var changed = Number(e.target.getAttribute('data-quick-option'));
      quickState.selected[changed] = e.target.value;
      var fits = quickState.product.variants.some(function (v) { return v.available && quickMatches(v, -1); });
      if (quickState.colors[changed] && !fits) {
        quickState.selected = quickState.selected.map(function (value, i) { return quickState.colors[i] ? value : null; });
        quickSheet.querySelectorAll('[data-quick-option]').forEach(function (input) {
          if (!quickState.colors[Number(input.getAttribute('data-quick-option'))]) input.checked = false;
        });
      }
      quickPart('error').hidden = true;
      syncQuick();
    });
    quickSheet.addEventListener('click', function (e) {
      if (e.target === quickSheet || e.target.closest('[data-quick-close]')) quickSheet.close();
      var submit = e.target.closest('[data-quick-submit]');
      if (!submit) return;
      if (!quickState.variant) {
        var open = Array.prototype.find.call(quickSheet.querySelectorAll('[data-quick-option]:not(:disabled)'), function (input) {
          return quickState.selected[Number(input.getAttribute('data-quick-option'))] === null;
        });
        if (open) open.focus();
        return;
      }
      submit.classList.add('is-loading');
      addItems([cartItem(quickState.variant.id, quickState.trigger)], submit, function () { quickSheet.close(); })
        .catch(function (err) {
          quickPart('error').textContent = (err && err.description) || quickSheet.getAttribute('data-label-error');
          quickPart('error').hidden = false;
        });
    });
    quickSheet.addEventListener('close', function () { lockScroll(Boolean(drawer && drawer.open)); });
  }

  function sizeMissing() {
    var picker = document.querySelector('[data-size-picker]');
    if (!picker) return false;
    return !picker.querySelector('[data-option]:checked');
  }

  function clearSizePrompt() {
    var picker = document.querySelector('[data-size-picker]');
    var err = document.querySelector('[data-size-error]');
    if (picker) picker.classList.remove('is-needed');
    if (err) {
      err.hidden = true;
      err.textContent = '';
    }
  }

  function promptSize() {
    var picker = document.querySelector('[data-size-picker]');
    var err = document.querySelector('[data-size-error]');
    var message = (picker && picker.getAttribute('data-size-needed')) || '';
    if (picker) {
      picker.classList.add('is-needed');
      picker.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      var first = picker.querySelector('[data-option]:not(:disabled)');
      if (first) first.focus();
    }
    if (err && message) {
      err.hidden = false;
      err.textContent = message;
    }
    announce(message);
  }

  function focusSize() {
    promptSize();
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
      var submitBtn = form.querySelector('[data-atc]');
      addItems([cartItem(id, submitBtn)], submitBtn).catch(function () { form.submit(); });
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
      stickyAdd.classList.add('is-loading');
      if (form) form.requestSubmit();
      window.setTimeout(function () { stickyAdd.classList.remove('is-loading'); }, 1200);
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

    // Sizes follow the chosen colour. Returns true when a sold-out size was cleared.
    function syncSizes(state) {
      if (!sizePicker || !variants.length) return false;
      var sizeIndex = Array.prototype.indexOf.call(productRoot.querySelectorAll('[data-option-group]'), sizePicker);
      var cleared = false;
      sizePicker.querySelectorAll('[data-option]').forEach(function (input) {
        input.disabled = !variants.some(function (v) {
          return v.available && v.options.every(function (val, i) {
            return i === sizeIndex ? val === input.value : !state.selected[i] || state.selected[i] === val;
          });
        });
        if (input.disabled && input.checked) {
          input.checked = false;
          cleared = true;
        }
      });
      return cleared;
    }

    function syncVariant() {
      var state = selectedOptions();
      var btn = document.querySelector('[data-atc]');
      var stickyBtn = document.querySelector('[data-sticky-add]');
      var stickySize = document.querySelector('[data-sticky-size]');
      var colorCheckedEarly = productRoot.querySelector('.htc-swatches [data-option]:checked');
      var colorNameEarly = document.querySelector('[data-color-name]');
      if (colorNameEarly && colorCheckedEarly) colorNameEarly.textContent = colorCheckedEarly.value;
      if (colorCheckedEarly) {
        reorderGallery(colorCheckedEarly.value);
        syncBenefits(colorCheckedEarly.value);
      }
      if (syncSizes(state)) state = selectedOptions();
      if (!state.complete) {
        if (idInput) idInput.value = '';
        if (btn) {
          btn.textContent = btn.getAttribute('data-choose');
          btn.removeAttribute('aria-disabled');
          btn.disabled = false;
        }
        if (stickyBtn) {
          stickyBtn.textContent = btn ? btn.getAttribute('data-choose') : stickyBtn.textContent;
          stickyBtn.removeAttribute('aria-disabled');
        }
        if (stickySize && btn) stickySize.textContent = btn.getAttribute('data-choose');
        return;
      }
      clearSizePrompt();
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
      if (colorChecked) reorderGallery(colorChecked.value);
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
  var galleryColor = '';
  function gallerySlides() {
    if (!track) return [];
    var slides = track.querySelectorAll('.htc-gallery__slide:not([hidden])');
    return slides.length ? slides : track.querySelectorAll('img');
  }
  function syncGallery() {
    if (!track) return;
    var slides = gallerySlides();
    var count = document.querySelector('[data-gallery-count]');
    var progress = document.querySelector('[data-gallery-progress]');
    var i = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    if (count) count.textContent = (i + 1) + ' / ' + slides.length;
    if (progress) progress.style.width = (((i + 1) / Math.max(slides.length, 1)) * 100) + '%';
  }
  function reorderGallery(color) {
    if (!track || !color) return;
    var key = String(color).toLowerCase();
    if (key === galleryColor) return;
    galleryColor = key;
    var slides = Array.prototype.slice.call(track.querySelectorAll('.htc-gallery__slide'));
    slides.sort(function (a, b) {
      var aMatch = (a.getAttribute('data-media-color') || '') === key ? 0 : 1;
      var bMatch = (b.getAttribute('data-media-color') || '') === key ? 0 : 1;
      return aMatch - bMatch;
    });
    var onlyColor = track.hasAttribute('data-only-color') && slides.some(function (slide) {
      return slide.getAttribute('data-media-color') === key;
    });
    var sorted = document.createDocumentFragment();
    slides.forEach(function (slide) {
      var slideColor = slide.getAttribute('data-media-color') || '';
      slide.hidden = onlyColor && slideColor !== '' && slideColor !== key;
      sorted.appendChild(slide);
    });
    track.insertBefore(sorted, track.firstChild);
    track.scrollLeft = 0;
    pinDropBadge();
    syncGallery();
  }
  function pinDropBadge() {
    var badge = document.querySelector('.htc-drop-pdp__badge');
    var slide = track && track.querySelector('.htc-gallery__slide');
    if (badge && slide && badge.parentNode !== slide) slide.appendChild(badge);
  }
  function syncBenefits(color) {
    var root = document.querySelector('[data-benefits]');
    if (!root || !color) return;
    var key = String(color).toLowerCase();
    root.querySelectorAll('[data-benefit-media]').forEach(function (node) {
      var map = {};
      try { map = JSON.parse(node.getAttribute('data-benefit-media') || '{}'); } catch (err) { map = {}; }
      // The empty key holds the image picked in the theme editor.
      var next = map[key] || map[''];
      var img = node.querySelector('img');
      if (!next) {
        var empty = node.querySelector('template');
        if (img && empty) img.replaceWith(empty.content.cloneNode(true));
        return;
      }
      if (!img) {
        img = document.createElement('img');
        img.width = 900;
        img.height = 900;
        img.loading = 'lazy';
        img.sizes = '(max-width: 749px) 78vw, 30vw';
        var placeholder = node.querySelector('svg');
        if (placeholder) placeholder.replaceWith(img);
        else node.appendChild(img);
      }
      var file = function (src) { return String(src || '').split('?')[0].replace(/^https?:/, ''); };
      if (file(img.getAttribute('src')) === file(next.src)) return;
      img.src = next.src;
      if (next.srcset) img.srcset = next.srcset;
      if (next.alt) img.alt = next.alt;
    });
  }
  if (track) {
    var initialColor = document.querySelector('[data-product-root] .htc-swatches [data-option]:checked');
    var firstSlide = track.querySelector('.htc-gallery__slide');
    if (initialColor && firstSlide && firstSlide.getAttribute('data-media-color') === initialColor.value.toLowerCase()) galleryColor = initialColor.value.toLowerCase();
    else if (initialColor) reorderGallery(initialColor.value);
    pinDropBadge();
    syncGallery();
    track.addEventListener('scroll', syncGallery, { passive: true });
  }

  var sizeGuide = document.querySelector('[data-size-guide]');
  if (sizeGuide) {
    document.querySelectorAll('[data-size-open]').forEach(function (sizeOpen) {
      sizeOpen.addEventListener('click', function () {
        lastFocus = sizeOpen;
        sizeGuide.showModal();
      });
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

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }
  function bindCountdown(bar) {
    if (!bar || bar.getAttribute('data-countdown-bound') === 'true') return;
    bar.setAttribute('data-countdown-bound', 'true');
    var end = Date.parse(bar.getAttribute('data-countdown-end') || '');
    if (!end) return;
    var live = bar.getAttribute('data-countdown-live') || '';
    var liveDays = Number(bar.getAttribute('data-countdown-live-days') || '7');
    var announceText = bar.getAttribute('data-countdown-announce') || '';
    var liveUntil = end + Math.max(0, liveDays) * 86400000;
    var timer = null;
    function showLive() {
      if (bar.querySelector('[data-countdown-live-text]')) return;
      bar.innerHTML = '';
      var span = document.createElement('span');
      span.setAttribute('data-countdown-live-text', '');
      span.textContent = live;
      bar.appendChild(span);
    }
    function showAnnounce() {
      if (!announceText) {
        bar.hidden = true;
        return;
      }
      var wrap = document.createElement('div');
      wrap.className = 'htc-announce';
      var p = document.createElement('p');
      p.textContent = announceText;
      wrap.appendChild(p);
      bar.replaceWith(wrap);
    }
    function setNum(sel, value) {
      var el = bar.querySelector(sel);
      if (el) el.textContent = value;
    }
    function tick() {
      var now = Date.now();
      var remain = Math.max(0, Math.floor((end - now) / 1000));
      if (remain > 0) {
        var days = Math.floor(remain / 86400);
        var hours = Math.floor((remain % 86400) / 3600);
        var mins = Math.floor((remain % 3600) / 60);
        var secs = remain % 60;
        setNum('[data-cd-d]', pad2(days));
        setNum('[data-cd-h]', pad2(hours));
        setNum('[data-cd-m]', pad2(mins));
        setNum('[data-cd-s]', pad2(secs));
        return;
      }
      if (liveDays > 0 && now < liveUntil) {
        showLive();
        return;
      }
      showAnnounce();
      stop();
    }
    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }
    function start() {
      stop();
      tick();
      if (Date.now() < liveUntil || (liveDays <= 0 && Date.now() < end)) timer = setInterval(tick, 1000);
    }
    function onVis() {
      if (document.hidden) stop();
      else start();
    }
    document.addEventListener('visibilitychange', onVis);
    start();
  }
  document.querySelectorAll('[data-countdown]').forEach(bindCountdown);
  document.addEventListener('shopify:section:load', function (event) {
    var bar = event.target && event.target.querySelector('[data-countdown]');
    if (bar) bindCountdown(bar);
  });
})();
