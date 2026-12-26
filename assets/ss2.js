/* AI Pages v2. Small behaviours for the ss2 sections. No dependencies.
   Each behaviour finds its own section by a data-ss2-* hook and touches nothing else. */
(function () {
  if (window.__ss2) return;
  window.__ss2 = true;
  var root = document.documentElement;
  root.classList.add('ss2-js');
  // Some themes scroll a box inside the window, and the window itself never moves. A scroll does not bubble,
  // so the window hears it on the way down (capture), whichever box scrolled.
  var SCROLL = { passive: true, capture: true };

  function all(selector, scope) { return [].slice.call((scope || document).querySelectorAll(selector)); }
  function one(selector, scope) { return (scope || document).querySelector(selector); }
  function calm() {
    return root.hasAttribute('data-ss2-still') || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function once(el, key) {
    if (!el || el['__ss2' + key]) return false;
    el['__ss2' + key] = true;
    return true;
  }

  // Blocks fade up once as they scroll into view. Siblings follow each other by a beat.
  var seen = null;
  function reveal(scope) {
    var nodes = all('.ss2-rv', scope).filter(function (el) { return once(el, 'rv'); });
    if (!nodes.length) return;
    if (calm() || !('IntersectionObserver' in window)) {
      nodes.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    seen = seen || new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        seen.unobserve(entry.target);
        aside(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    nodes.forEach(function (el) { seen.observe(el); });
  }
  // A row that scrolls sideways holds cards off to the side. They arrive with the row's first card, at once,
  // so an arrow or a swipe never brings in an empty slot. A card that comes up the page still waits its turn.
  function aside(card) {
    if (!window.getComputedStyle || !card.getBoundingClientRect) return;
    var row = card.parentElement;
    for (var up = 0; row && up < 3; up++, row = row.parentElement) {
      var flow = window.getComputedStyle(row).overflowX;
      if ((flow === 'auto' || flow === 'scroll') && row.scrollWidth > row.clientWidth + 1) break;
    }
    if (!row || up === 3) return;
    var edge = row.getBoundingClientRect();
    all('.ss2-rv', row).forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      var box = el.getBoundingClientRect();
      if (box.left < edge.right - 1 && box.right > edge.left + 1) return;
      el.style.setProperty('--d', '0s');
      el.classList.add('is-in');
      if (seen) seen.unobserve(el);
    });
  }

  // Gallery: thumbs and arrows pick the photo. It fades out, changes and fades back in.
  // A picked variant with its own photo shows it: from the gallery, or one of the store's kept out of it.
  function gallery(box) {
    var shots = all('[data-ss2-shot]', box);
    var extra = all('[data-ss2-variant-shot]', box);
    var thumbs = all('[data-ss2-thumb]', box);
    var count = one('[data-ss2-count]', box);
    var at = 0;
    function show(index) {
      at = (index + shots.length) % shots.length;
      extra.forEach(function (shot) { shot.classList.remove('is-on'); });
      shots.forEach(function (shot, i) { shot.classList.toggle('is-on', i === at); });
      thumbs.forEach(function (thumb, i) { thumb.setAttribute('aria-current', i === at ? 'true' : 'false'); });
      if (count) { count.textContent = (at + 1) + ' / ' + shots.length; count.hidden = false; }
    }
    function showVariant(image) {
      var index = shots.map(function (shot) { return shot.getAttribute('data-ss2-image'); }).indexOf(String(image));
      if (index > -1) return show(index);
      var frame = extra.filter(function (shot) { return shot.getAttribute('data-ss2-image') === String(image); })[0];
      if (!frame) return;
      var stamp = one('template', frame);
      if (stamp) frame.replaceChild(stamp.content.cloneNode(true), stamp);
      shots.concat(extra).forEach(function (shot) { shot.classList.toggle('is-on', shot === frame); });
      thumbs.forEach(function (thumb) { thumb.setAttribute('aria-current', 'false'); });
      // The count is for the gallery's own photos; this one sits outside it.
      if (count) count.hidden = true;
    }
    var buyBox = box.closest('[data-ss2-buy-box]');
    var source = buyBox && one('[data-ss2-variants]', buyBox);
    var variants = [];
    try { variants = JSON.parse(source ? source.textContent : '[]'); } catch (error) { variants = []; }
    // The gallery opens on the page's first photo, beside the first variant in stock. Only a new photo moves it,
    // so a size pick leaves the shopper where they were, and a link to another variant opens on its photo.
    var opening = variants.filter(function (v) { return v.available; })[0] || variants[0];
    var lastImage = opening ? opening.image : null;
    document.addEventListener('ss2:variant', function (event) {
      var image = (event.detail && event.detail.image) || null;
      if (image === lastImage) return;
      lastImage = image;
      if (image) return showVariant(image);
      // A variant without its own photo doesn't keep wearing the last one's.
      if (extra.some(function (shot) { return shot.classList.contains('is-on'); })) show(at);
    });
    if (shots.length < 2) return;
    thumbs.forEach(function (thumb, i) { thumb.addEventListener('click', function () { show(i); }); });
    all('[data-ss2-step]', box).forEach(function (button) {
      button.addEventListener('click', function () { show(at + Number(button.getAttribute('data-ss2-step'))); });
    });
  }

  // The variant picker: a track or a select per option. A pick finds the variant in stock with those
  // values; when there is none, the variant in stock with the picked value that keeps most of the other
  // picks. The form's id, the prices and the button follow. A value no variant in stock has is off.
  // A value in stock only beside other picks goes quiet but can still be picked.
  // Prices are the store's own HTML, so they go in as HTML. A pick puts the variant in the address, as the theme does.
  function picker(box) {
    var source = one('[data-ss2-variants]', box);
    var variants = [];
    try { variants = JSON.parse(source ? source.textContent : '[]'); } catch (error) { return; }
    var groups = all('[data-ss2-option]', box);
    var buy = one('[data-ss2-buy]', box);
    var form = (buy && buy.form) || one('form', box);
    // The form's own field: an app block in the box may hold another product's.
    var input = one('input[name="id"]', form || box);
    var label = one('[data-ss2-buy-label]', box);
    var planInput = one('[data-ss2-plan-input]', box);
    var planHome = planInput && planInput.parentElement;
    var planRows = all('[data-ss2-plans] [role="radio"]', box);
    var plan = planInput ? planInput.value : '';
    if (!variants.length || (!groups.length && !planRows.length && !planInput)) return;
    var idNow = input ? String(input.value) : '';
    var current = variants.filter(function (v) { return String(v.id) === idNow; })[0] || variants[0];
    var chosen = current.options.slice();

    function matches(v, values) {
      return values.every(function (value, i) { return v.options[i] === value; });
    }
    function stocked(at, value) {
      return variants.some(function (v) { return v.available && v.options[at] === value; });
    }
    function open(at, value) {
      return variants.some(function (v) {
        return v.available && v.options[at] === value && v.options.every(function (other, i) { return i === at || other === chosen[i]; });
      });
    }
    function show() {
      groups.forEach(function (group, at) {
        var now = one('[data-ss2-pick-now]', group);
        if (now) now.textContent = chosen[at];
        var row = one('[role="radiogroup"]', group);
        if (row) {
          var chips = all('[role="radio"]', row);
          chips.forEach(function (chip, i) {
            var on = chip.getAttribute('data-value') === chosen[at];
            chip.setAttribute('aria-checked', on ? 'true' : 'false');
            chip.tabIndex = on ? 0 : -1;
            var value = chip.getAttribute('data-value');
            chip.disabled = !stocked(at, value);
            chip.classList.toggle('is-off', !chip.disabled && !open(at, value));
            if (on) {
              row.style.setProperty('--i', i);
              row.style.setProperty('--now', chip.style.getPropertyValue('--a') || 'transparent');
            }
          });
        }
        var select = one('select', group);
        if (select) {
          select.value = chosen[at];
          all('option', select).forEach(function (option) { option.disabled = !stocked(at, option.value); });
        }
      });
      if (input && String(input.value) !== String(current.id)) {
        input.value = current.id;
        // A Section Store bundle in the buy box follows the form's variant through this event.
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      var plans = current.plans || {};
      // A plan this variant doesn't offer goes back to buying once, or to the first plan when one is required.
      if (plan && !plans[plan]) plan = planRows.some(function (row) { return row.getAttribute('data-plan') === ''; }) ? '' : (Object.keys(plans)[0] || '');
      planRows.forEach(function (row) {
        var id = row.getAttribute('data-plan');
        var price = id ? plans[id] : current.price;
        var on = id === plan;
        row.hidden = !price;
        row.setAttribute('aria-checked', on ? 'true' : 'false');
        row.tabIndex = on ? 0 : -1;
        var shown = one('[data-ss2-plan-price]', row);
        if (shown && price) shown.innerHTML = price;
        var was = one('[data-ss2-plan-was]', row);
        if (was) { was.innerHTML = current.price; was.hidden = !price || price === current.price; }
      });
      if (planInput) planInput.value = plan;
      ownPlans();
      var price = plan ? plans[plan] : current.price;
      all('[data-ss2-price]', box).forEach(function (el) { el.innerHTML = price; });
      all('[data-ss2-was]', box).forEach(function (el) { var was = plan ? '' : current.was; el.innerHTML = was || ''; el.hidden = !was; });
      // The sale tag: its word, then the saving as the store writes money. A plan has its own price, so the tag rests.
      all('[data-ss2-save]', box).forEach(function (el) {
        var save = plan ? '' : current.save;
        var shown = el.hidden ? '' : el.textContent;
        el.textContent = save ? el.getAttribute('data-label') + ' ' : '';
        if (save) el.insertAdjacentHTML('beforeend', save);
        el.hidden = !save;
        // A saving that changed says so once (.is-new).
        if (el.classList && save && el.textContent !== shown) {
          el.classList.remove('is-new');
          void el.offsetWidth;
          el.classList.add('is-new');
        }
      });
      all('[data-ss2-option-notes] [data-value]', box).forEach(function (el) { el.hidden = chosen.indexOf(el.getAttribute('data-value')) < 0; });
      if (buy) buy.disabled = !current.available;
      if (label) label.textContent = current.available ? label.getAttribute('data-buy') : label.getAttribute('data-sold-out');
      document.dispatchEvent(new CustomEvent('ss2:variant', { detail: { id: current.id, name: chosen.join(' / '), price: price, available: current.available, image: current.image || null } }));
    }
    // How many of the other picks a variant keeps.
    function kept(v, at) {
      return v.options.filter(function (value, i) { return i !== at && value === chosen[i]; }).length;
    }
    function pick(at, value) {
      chosen[at] = value;
      var found = variants.filter(function (v) { return v.available && matches(v, chosen); })[0];
      if (!found) {
        var near = variants.filter(function (v) { return v.available && v.options[at] === value; })
          .sort(function (a, b) { return kept(b, at) - kept(a, at); })[0];
        found = near || variants.filter(function (v) { return matches(v, chosen); })[0] || variants.filter(function (v) { return v.options[at] === value; })[0];
        if (!found) return;
        chosen = found.options.slice();
      }
      current = found;
      show();
      if (window.history && window.history.replaceState && window.URL) {
        var url = new URL(window.location.href);
        url.searchParams.set('variant', current.id);
        window.history.replaceState(window.history.state, '', url.toString());
      }
    }
    groups.forEach(function (group, at) {
      var chips = all('[role="radio"]', group);
      chips.forEach(function (chip, index) {
        chip.addEventListener('click', function () { if (!chip.disabled) pick(at, chip.getAttribute('data-value')); });
        chip.addEventListener('keydown', function (event) {
          var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          if (!step) return;
          event.preventDefault();
          for (var n = 1; n < chips.length; n += 1) {
            var next = chips[(index + step * n + chips.length * n) % chips.length];
            if (!next.disabled) { pick(at, next.getAttribute('data-value')); next.focus(); return; }
          }
        });
      });
      var select = one('select', group);
      if (select) select.addEventListener('change', function () { pick(at, select.value); });
    });
    radios(planRows, function (row) { plan = row.getAttribute('data-plan'); show(); });

    // Shoppers pick their plan here. A store's subscription app may put its own picker in the form too, and may
    // take our plan field out for its own. Its picker goes out of sight, and every plan field the form sends
    // carries the shopper's pick here. So does a plan picker the merchant added to the box as an app block, when
    // its field goes out with our form: two pickers would let a shopper pick in one and buy by the other.
    // Any other app block stays, whatever fields it holds: one with a cart form of its own sells something else,
    // and one with no form sends nothing through ours. A Section Store bundle in the buy box keeps its own.
    // With the product's plans switched off, the field is empty and stays empty: the box sells no subscription.
    function ownPlans() {
      if (!planInput || !form) return;
      all('.shopify-app-block', box).forEach(function (block) {
        if (all('[name="selling_plan"]', block).some(function (field) { return field.form === form && !inBundle(field); })) hide(block);
      });
      var fields = planFields(form).filter(function (field) { return !inBundle(field); });
      if (!fields.length && planHome) { planHome.appendChild(planInput); fields = [planInput]; }
      fields.forEach(function (field) {
        // Written only when it differs. An app may redraw on every write, and a redraw brings us back here:
        // writing the same value again would keep the two going round for good.
        if (field.type === 'radio' || field.type === 'checkbox') { if (field.checked !== (field.value === plan)) field.checked = field.value === plan; }
        else if (field.value !== plan) field.value = plan;
        var app = field === planInput ? null : appBlock(field, form);
        if (app) hide(app);
      });
    }
    // Marked once. Marking it again on every pass would be one more change for an app to answer.
    function hide(el) {
      if (!el.hasAttribute('data-ss2-app-plans')) el.setAttribute('data-ss2-app-plans', '');
    }
    if (planInput && form) {
      // Apps add their pickers after the page loads, and redraw them when the variant changes.
      if ('MutationObserver' in window) new MutationObserver(ownPlans).observe(box, { childList: true, subtree: true });
      // And right before an add, whoever sends it: the form, our button, or an app's copy of it.
      form.addEventListener('click', ownPlans, true);
      form.addEventListener('submit', ownPlans, true);
    }
    // Drawn once at the start too: a product sold only by subscription opens on the plan's price,
    // and a form the browser filled back in on Back shows the variant it will send.
    show();
  }

  // Every field the form sends as selling_plan, its own and those that name it from outside.
  function planFields(form) {
    var fields = form.elements ? [].slice.call(form.elements) : all('[name]', form);
    return fields.filter(function (field) { return (field.name || field.getAttribute('name')) === 'selling_plan'; });
  }
  function inBundle(el) {
    return !!(el.closest && el.closest('section-store--bundle-block, [data-ss2-bundle-preview]'));
  }
  // The box an app put in the form around its own field: the outermost one that holds nothing of ours.
  function appBlock(field, form) {
    if (form.contains && !form.contains(field)) return null;
    var block = null;
    for (var node = field.parentElement; node && node !== form; node = node.parentElement) {
      if (node.hasAttribute('data-ss2-plans') || one('[data-ss2-plans], [data-ss2-buy], [data-ss2-option], [data-ss2-variants]', node)) break;
      block = node;
    }
    return block;
  }

  // One tap, one add: a second submit within two seconds is the same tap twice.
  function guard(box) {
    var buy = one('[data-ss2-buy]', box);
    var form = buy && buy.form;
    if (!form) return;
    var sent = 0;
    form.addEventListener('submit', function (event) {
      if (Date.now() - sent < 2000) { event.preventDefault(); event.stopImmediatePropagation(); return; }
      sent = Date.now();
    }, true);
    window.addEventListener('pageshow', function () { sent = 0; });
  }

  // A Section Store bundle the Bundles app embed placed in the buy box shows the deal prices,
  // so the buy box marks itself and its own price steps aside. The bundle removes itself when no deal applies.
  function bundleWatch(box) {
    function check() {
      box.classList.toggle('ss2-buy--bundle', !!one('section-store--bundle-block:not([data-without-bundle="true"]), [data-ss2-bundle-preview]', box));
    }
    check();
    if ('MutationObserver' in window) new MutationObserver(check).observe(box, { childList: true, subtree: true });
  }

  // An app block that draws nothing, such as a bundle with no deal for this product, takes no row in the column.
  // It steps out of the column's flow, so no gap is left for it, and steps back in once it has something to show.
  function appBlocks(box) {
    if (!('ResizeObserver' in window)) return;
    var watch = new window.ResizeObserver(function (entries) {
      entries.forEach(function (entry) { entry.target.classList.toggle('ss2-app--none', !entry.target.offsetHeight); });
    });
    all('.ss2-info > .shopify-app-block', box).forEach(function (block) { watch.observe(block); });
  }

  // Buyer quotes take turns, and rest while pointed at.
  function quotes(box) {
    var slides = all('[data-ss2-slide]', box);
    var dots = all('[data-ss2-dot]', box);
    if (slides.length < 2 || calm()) return;
    var turn = 0;
    var timer = null;
    function show(index) {
      turn = index % slides.length;
      slides.forEach(function (slide, i) { slide.classList.toggle('is-on', i === turn); });
      dots.forEach(function (dot, i) { dot.classList.toggle('is-on', i === turn); });
    }
    function start() { timer = timer || setInterval(function () { show(turn + 1); }, 5200); }
    function stop() { clearInterval(timer); timer = null; }
    box.addEventListener('mouseenter', stop);
    box.addEventListener('mouseleave', start);
    start();
  }

  // Fold-outs. In a group, one is open at a time.
  function folds(scope) {
    all('[data-ss2-fold]', scope).forEach(function (button) {
      if (!once(button, 'fold')) return;
      button.addEventListener('click', function () {
        var open = button.getAttribute('aria-expanded') !== 'true';
        var item = button.closest('[data-ss2-qa]');
        var group = button.closest('[data-ss2-qas]');
        if (open && group) {
          all('[data-ss2-qa]', group).forEach(function (other) {
            other.classList.remove('is-open');
            var otherButton = one('[data-ss2-fold]', other);
            if (otherButton) otherButton.setAttribute('aria-expanded', 'false');
          });
        }
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (item) item.classList.toggle('is-open', open);
      });
    });
  }

  // Hotspots: one pair lit at a time. It walks through the parts every 4 s while in view,
  // and stops for good once someone points at a marker or a row.
  function hotspots(box) {
    var points = all('[data-ss2-pt]', box);
    var rows = all('[data-ss2-row]', box);
    if (!points.length || points.length !== rows.length) return;
    function light(index) {
      points.forEach(function (point, i) { point.setAttribute('aria-pressed', i === index ? 'true' : 'false'); });
      rows.forEach(function (row, i) { row.classList.toggle('is-on', i === index); });
    }
    var at = 0;
    var timer = null;
    var done = false;
    function pause() { clearInterval(timer); timer = null; box.classList.remove('is-auto'); }
    function start() {
      if (timer || done || calm()) return;
      box.classList.add('is-auto');
      timer = setInterval(function () { at = (at + 1) % points.length; light(at); }, 4000);
    }
    points.concat(rows).forEach(function (node) {
      var index = Math.max(points.indexOf(node), rows.indexOf(node));
      ['pointerenter', 'focus', 'click'].forEach(function (type) {
        node.addEventListener(type, function () { done = true; pause(); at = index; light(index); });
      });
    });
    // It walks while the section crosses the middle half of the window. An observer says so; a browser without one checks as the page scrolls.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (entries[entries.length - 1].isIntersecting) start(); else pause();
      }, { rootMargin: '-25% 0px -25% 0px' }).observe(box);
      return;
    }
    function check() {
      var rect = box.getBoundingClientRect();
      var height = window.innerHeight || 800;
      if (rect.top < height * .75 && rect.bottom > height * .25) start(); else pause();
    }
    window.addEventListener('scroll', check, SCROLL);
    check();
  }

  // Review cards scroll sideways. A stop is a place the row can rest: one more than the cards out of view.
  // There is one dot per stop, the arrows step one card, and an arrow at its end is off.
  function slider(box) {
    var track = one('[data-ss2-track]', box);
    var nav = one('[data-ss2-slide-nav]', box);
    var dots = all('[data-ss2-dots] i', box);
    var buttons = all('[data-ss2-slide-by]', box);
    if (!track) return;
    function step() {
      var cards = track.children;
      if (cards.length > 1) return cards[1].offsetLeft - cards[0].offsetLeft;
      return cards.length ? cards[0].getBoundingClientRect().width : 290;
    }
    function draw() {
      var room = track.scrollWidth - track.clientWidth;
      var stops = room > 2 ? Math.round(room / step()) + 1 : 1;
      var index = room - track.scrollLeft < 2 ? stops - 1 : Math.min(Math.round(track.scrollLeft / step()), stops - 1);
      if (nav) nav.hidden = stops < 2;
      dots.forEach(function (dot, i) {
        dot.hidden = i >= stops;
        dot.classList.toggle('is-on', i === index);
      });
      buttons.forEach(function (button) {
        button.disabled = Number(button.getAttribute('data-ss2-slide-by')) < 0 ? index === 0 : index === stops - 1;
      });
    }
    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        track.scrollBy({ left: Number(button.getAttribute('data-ss2-slide-by')) * step(), behavior: calm() ? 'auto' : 'smooth' });
      });
    });
    track.addEventListener('scroll', draw, { passive: true });
    window.addEventListener('resize', draw);
    if (window.ResizeObserver) new ResizeObserver(draw).observe(track);
    draw();
  }

  // Copy the shop's address.
  function copy(button) {
    var text = one('[data-ss2-copy-text]', button.parentElement);
    if (!text) return;
    button.addEventListener('click', function () {
      var done = function () {
        button.textContent = button.getAttribute('data-done') || button.textContent;
        if (button.classList) button.classList.add('is-done');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text.textContent.trim()).then(done, function () {});
      } else {
        var range = document.createRange();
        range.selectNodeContents(text);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  }

  // The buy box form is the page's one cart form. Apps that work on cart forms, a subscription picker or a
  // customer's options, set up there once, and every other buy button adds through it. So every add carries
  // the variant, the plan and whatever the apps put in the form, and a sold-out pick adds nothing.
  function buyForm() {
    var box = one('[data-ss2-buy-box]');
    if (!box) return null;
    var buy = one('[data-ss2-buy]', box);
    return (buy && buy.form) || one('form', box);
  }
  function shown(el) {
    return !el.hidden && !(el.getClientRects && !el.getClientRects().length);
  }
  // The buy box button the shopper sees. An app may hide ours and show its own copy in its place.
  // An order form's app hides every button that adds to the cart and puts its own in our form. Our form holds
  // no button but ours, so with ours out of sight, a button in sight there is the app's.
  function buyButton(form) {
    var box = (form.closest && form.closest('[data-ss2-buy-box]')) || form;
    return all('[data-ss2-buy]', box).filter(shown)[0] ||
      all('button[type="submit"], input[type="submit"], button[name="add"]', form).filter(shown)[0] ||
      all('button', form).filter(shown)[0] || null;
  }
  // A button that adds more than one puts its quantity in the form for that add only.
  // The shopper's own next touch in the buy box takes it out again.
  function setQuantity(form, quantity) {
    var input = one('[data-ss2-relay-quantity]', form);
    if (quantity < 2) {
      if (input && input.parentElement) input.parentElement.removeChild(input);
      return;
    }
    if (!input) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'quantity';
      input.setAttribute('data-ss2-relay-quantity', '');
      form.appendChild(input);
    }
    input.value = quantity;
  }
  function ownTouch(box) {
    var form = buyForm();
    if (!form || !box.contains || !box.contains(form)) return;
    function clear(event) { if (event.isTrusted) setQuantity(form, 1); }
    // The whole box: the options and the plans sit above the form.
    box.addEventListener('pointerdown', clear, true);
    box.addEventListener('keydown', clear, true);
    window.addEventListener('pageshow', function () { setQuantity(form, 1); });
  }
  // A page whose buy box was taken out in the theme editor: the button adds its own variant.
  function addAlone(button, quantity) {
    var form = document.createElement('form');
    form.method = 'post';
    form.action = ((window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/') + 'cart/add';
    [['id', button.getAttribute('data-variant')], ['quantity', quantity], ['selling_plan', button.getAttribute('data-plan')]].forEach(function (pair) {
      if (!pair[1]) return;
      var input = document.createElement('input');
      input.type = 'hidden';
      input.name = pair[0];
      input.value = pair[1];
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit();
  }

  // A theme with a cart drawer or an added-to-cart popup opens it from the buy box too. A theme catches
  // only the forms inside its own product form, so the buy box adds by itself and hands the answer over the way the
  // theme's own button does. A theme set to its cart page draws none of these, and the add goes to the cart as before.
  // The add is ours only when nobody else took it: the listener sits on the window, the last stop of the submit,
  // so a cart app that already took the add (our own cart drawer does) is left to it. A Section Store bundle
  // waits behind this listener and puts its deal in the fetch below, so the theme's cart opens with the bundle in it.
  // quiet: a card's quick add stays on the page, so it also tells a Horizon cart that is set not to open. The
  // drawer stays shut by its own rule and the header count still moves.
  function themeCart(quiet) {
    var dawn = one('cart-notification') || one('cart-drawer');
    if (dawn && typeof dawn.renderContents === 'function' && typeof dawn.getSectionsToRender === 'function') return { kind: 'dawn', el: dawn };
    // Horizon draws its drawer whenever the cart is a drawer. It opens by itself on an add only with auto-open,
    // which is off as the theme ships. The buy box opens it then (show): the plain add went to the cart page,
    // which a theme with a drawer never does. A card's quick add leaves it shut.
    var horizon = one('cart-drawer-component');
    if (horizon) {
      var map = one('script[type="importmap"]');
      // Horizon 4 and later speak Shopify's standard cart events. Earlier ones listen for cart:update.
      return { kind: map && map.textContent.indexOf('"@shopify/events"') !== -1 ? 'standard' : 'horizon', el: horizon, show: !quiet && !horizon.hasAttribute('auto-open') };
    }
    return null;
  }
  // Shopify's cart events, from the script the theme loads. Shopify minifies a theme's scripts and turns a plain
  // import() into a require() no browser has, so the import sits in a string, which the minifier leaves alone.
  function cartEvents() {
    try { return Function('return import("@shopify/events")')(); } catch (error) { return Promise.reject(error); }
  }
  // Opens Horizon's drawer once the cart in it is drawn again. A drawer we can't open stays shut: the button
  // has said its thanks and the header count has moved, as on the theme's own product page.
  function showCart(cart) {
    if (!cart.show || typeof window.setTimeout !== 'function') return;
    var drawer = cart.el;
    var host = drawer.closest ? drawer.closest('theme-drawer') : null;
    var call = function (target, names) {
      for (var i = 0; target && i < names.length; i++) {
        if (typeof target[names[i]] !== 'function') continue;
        try { target[names[i]](); } catch (error) {}
        return true;
      }
      return false;
    };
    window.setTimeout(function () {
      if (host && host.isOpen) return;
      if (!call(host, ['open'])) call(drawer, ['showDialog', 'open']);
      // A cart app may hide the theme's drawer and show its own. A drawer that opened unseen shuts again,
      // so the theme never counts a drawer nobody sees as open.
      window.setTimeout(function () {
        var dialog = (drawer.closest && drawer.closest('dialog')) || one('dialog', drawer);
        if (!dialog || !dialog.open || !dialog.getClientRects || dialog.getClientRects().length) return;
        if (!call(host, ['close'])) call(drawer, ['closeDialog', 'close']);
      }, 400);
    }, 0);
  }
  function cartRoot() { return (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/'; }
  // answered: Shopify took the request, so the add may have happened. A busy or broken answer (429, 5xx) added nothing.
  function cartJson(path, body, answered) {
    return window.fetch(cartRoot() + path, { method: body ? 'POST' : 'GET', body: body, credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      .then(function (response) { if (answered && response.ok) answered(); return response.json(); });
  }
  // Shopify's own words when it adds nothing, such as "All 3 are in your cart", under the button. The shopper stays put.
  function addError(form, message) {
    var buy = one('[data-ss2-buy]', form);
    var note = one('[data-ss2-add-error]', form);
    if (!note) {
      note = document.createElement('p');
      note.className = 'ss2-buy__error';
      note.setAttribute('role', 'alert');
      note.setAttribute('data-ss2-add-error', '');
      if (buy && buy.parentElement) buy.parentElement.insertBefore(note, buy.nextSibling);
      else form.appendChild(note);
    }
    note.textContent = message || '';
    note.hidden = !message;
  }
  // The add landed: the button says so for a moment, each template in its own motion (.is-added).
  // A cart that adds for us says so with ss2:added on the form.
  function landed(form) {
    var buy = form && one('[data-ss2-buy]', form);
    var echo = pressed();
    relayed = null;
    if (!buy || buy.classList.contains('is-added')) return;
    var label = one('[data-ss2-buy-label]', buy);
    var words = label && label.getAttribute('data-added');
    var before = label && label.textContent;
    // The mark is a moment's thanks. With no clock to end it, or no words for it (the setting is empty), it is not shown.
    if (!words || typeof setTimeout !== 'function') return;
    // The pressed button elsewhere on the page says the same thanks, in the place of its own words. It keeps its width.
    var slot = echo && one('[data-ss2-relay-label]', echo);
    var own = slot && slot.textContent;
    var marks = slot ? [buy, echo] : [buy];
    var mark = function (name, on) { marks.forEach(function (el) { el.classList[on ? 'add' : 'remove'](name); }); };
    if (slot) {
      if (echo.style && echo.offsetWidth) echo.style.minWidth = echo.offsetWidth + 'px';
      slot.textContent = words;
    }
    mark('is-back', false);
    mark('is-added', true);
    if (words) label.textContent = words;
    setTimeout(function () {
      // The thanks leaves the way it came: its words fade (.is-leaving), then the button's own come back in (.is-back).
      mark('is-leaving', true);
      setTimeout(function () {
        mark('is-added', false);
        mark('is-leaving', false);
        if (words && label.textContent === words) label.textContent = before;
        if (slot && slot.textContent === words) slot.textContent = own;
        if (slot && echo.style) echo.style.minWidth = '';
        mark('is-back', true);
        setTimeout(function () { mark('is-back', false); }, 600);
      }, calm() ? 0 : 200);
    }, 2200);
  }
  // Between the click and the cart's answer the button waits (.is-sending). The stylesheet holds the look back
  // for a moment, so a quick cart never flickers.
  function sending(form, on) {
    var buy = form && one('[data-ss2-buy]', form);
    if (buy && buy.classList) buy.classList[on ? 'add' : 'remove']('is-sending');
    var echo = pressed();
    if (echo) echo.classList[on ? 'add' : 'remove']('is-sending');
  }
  // The buy box is often out of sight when another buy button is pressed. That button waits and thanks with it.
  // Only our own button (.ss2-cta) knows these looks: a template's own button stays as it is.
  var relayed = null;
  var relayedAt = 0;
  function pressed() {
    return relayed && new Date().getTime() - relayedAt < 15000 ? relayed : null;
  }
  document.addEventListener('ss2:added', function (event) {
    var form = event.target && event.target.closest ? event.target.closest('form') : null;
    landed(form || buyForm());
  });
  var themeAdded = false;
  function themeAdd(box) {
    var form = buyForm();
    if (!form || !box.contains || !box.contains(form) || !window.fetch || !window.FormData) return;
    if (themeAdded) return;
    themeAdded = true;
    var busy = false;
    window.addEventListener('submit', function (event) {
      var activeForm = buyForm();
      if (!activeForm || event.target !== activeForm || event.defaultPrevented) return;
      form = activeForm;
      var cart = themeCart();
      if (!cart) return;
      event.preventDefault();
      if (busy) return;
      busy = true;
      addError(form, '');
      sending(form, true);
      var data = new window.FormData(form);
      var quantity = parseInt(data.get('quantity'), 10) || 1;
      // The shopper stays on the page, so a quantity a relayed button put in the form goes now, not on the next page show.
      var done = function () { busy = false; sending(form, false); setQuantity(form, 1); };
      var added = function () { done(); landed(form); };
      // The add happened but the theme couldn't show it: the cart page shows it. A second add would double it.
      var toCart = function () { window.location.href = cartRoot() + 'cart'; };
      var failed = function (response) { done(); relayed = null; addError(form, response.description || response.message); };
      var sent = false;
      var post = function () { return cartJson('cart/add.js', data, function () { sent = true; }); };
      // The add never reached Shopify, so the form sends it the plain way. One that did goes to the cart page.
      var offline = function () { if (sent) { done(); toCart(); } else { form.submit(); done(); } };
      if (cart.kind === 'dawn') {
        data.append('sections', cart.el.getSectionsToRender().map(function (section) { return section.id; }));
        data.append('sections_url', window.location.pathname);
        if (cart.el.setActiveElement) cart.el.setActiveElement(document.activeElement);
        post().then(function (response) {
          if (response.status) return failed(response);
          added();
          try {
            cart.el.renderContents(response);
            cart.el.classList.remove('is-empty');
            if (typeof publish === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') publish(PUB_SUB_EVENTS.cartUpdate, { source: 'product-form', productVariantId: data.get('id'), cartData: response });
          } catch (error) { toCart(); }
        }, offline);
        return;
      }
      var sections = all('cart-items-component').map(function (el) { return el.getAttribute('data-section-id'); }).filter(Boolean);
      if (sections.length) data.append('sections', sections.join(','));
      var detail = { source: 'product-form-component', sourceId: form.id || 'ss2-buy', itemCount: quantity };
      if (cart.kind === 'horizon') {
        post().then(function (response) {
          if (response.status) return failed(response);
          added();
          detail.sections = response.sections;
          form.dispatchEvent(new CustomEvent('cart:update', { bubbles: true, detail: { resource: {}, sourceId: detail.sourceId, data: detail } }));
          showCart(cart);
        }, offline);
        return;
      }
      // The standard event comes from Shopify's script, as the theme loads it. The drawer opens on it and
      // waits for the cart the promise brings.
      cartEvents().then(function (events) {
        var Lines = events.CartLinesUpdateEvent;
        var later = Lines.createPromise();
        form.dispatchEvent(new Lines({ action: 'add', context: 'product', lines: [{ merchandiseId: String(data.get('id')), quantity: quantity }], promise: later.promise }));
        post().then(function (response) {
          var error = !!response.status;
          if (error) failed(response); else added();
          detail.sections = response.sections;
          detail.didError = error;
          return cartJson('cart.js').then(function (ajax) {
            detail.items = ajax.items;
            later.resolve({ cart: Lines.createCartFromAjaxResponse(ajax), detail: detail });
            if (!error) showCart(cart);
          }).catch(function (problem) { later.reject(problem); if (!error) toCart(); });
        }, function (problem) { later.reject(problem); offline(); });
      }, offline);
    });
  }

  // A product card's own button adds its variant and stays on the page. The theme's cart opens the way it does
  // for the buy box: the same drawer, the same events. data-variant-id is the variant, data-url the product,
  // data-added the word the button says for a moment. A [data-ss2-quick-label] inside the button holds the word
  // when the button holds more than text. With no store behind the page (the editor's preview) the button only
  // says the word. A card with no variant, or an add Shopify refuses, takes the shopper to the product.
  // The button stays focusable while it works (aria-disabled, never disabled), so a keyboard keeps its place and
  // the theme's drawer hands focus back to the button. A screen reader hears the word from a status line.
  var quickStatus = null;
  function announce(words) {
    if (!document.body || !document.createElement) return;
    if (!quickStatus) {
      quickStatus = document.createElement('p');
      quickStatus.setAttribute('role', 'status');
      quickStatus.setAttribute('data-ss2-status', '');
      quickStatus.setAttribute('style', 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0');
      document.body.appendChild(quickStatus);
    }
    quickStatus.textContent = words;
  }
  // A theme with no drawer shows the cart's count in its header. Dawn and its family redraw it from a section.
  function cartBubble(response) {
    var bubble = document.getElementById && document.getElementById('cart-icon-bubble');
    var html = response && response.sections && response.sections['cart-icon-bubble'];
    if (!bubble || typeof html !== 'string' || !window.DOMParser) return;
    try {
      var drawn = new window.DOMParser().parseFromString(html, 'text/html').querySelector('.shopify-section');
      if (drawn) bubble.innerHTML = drawn.innerHTML;
    } catch (error) {}
  }
  function quickAdd(button) {
    var busy = false;
    button.addEventListener('click', function (event) {
      event.preventDefault();
      if (busy) return;
      var slot = one('[data-ss2-quick-label]', button) || button;
      var id = button.getAttribute('data-variant-id');
      var url = button.getAttribute('data-url');
      var label = button.getAttribute('data-label') || slot.textContent;
      button.setAttribute('data-label', label);
      // The button's name, when it has one of its own ("Add: Cloud tee"), says the same as its words.
      var name = button.getAttribute('aria-label');
      var rest = function () { busy = false; button.removeAttribute('aria-disabled'); };
      var said = function () {
        var added = button.getAttribute('data-added') || label;
        var addedName = name && name.indexOf(label) === 0 ? added + name.slice(label.length) : '';
        slot.textContent = added;
        if (addedName) button.setAttribute('aria-label', addedName);
        announce(addedName || added);
        window.setTimeout(function () {
          slot.textContent = label;
          if (addedName) button.setAttribute('aria-label', name);
          rest();
        }, 1400);
      };
      var toProduct = function () { rest(); if (url && url.charAt(0) !== '#') window.location.href = url; };
      // The add happened but the theme couldn't show it: the cart page shows it. A second add would double it.
      var toCart = function () { rest(); window.location.href = cartRoot() + 'cart'; };
      busy = true;
      if (!window.Shopify) return said();
      if (!id || id === '0' || !window.fetch || !window.FormData) return toProduct();
      var cart = themeCart(true);
      // The theme's drawer gives focus back to the button when it closes.
      if (cart && cart.kind === 'dawn' && cart.el.setActiveElement) cart.el.setActiveElement(button);
      button.setAttribute('aria-disabled', 'true');
      var data = new window.FormData();
      data.append('id', id);
      data.append('quantity', '1');
      var sent = false;
      var post = function () { return cartJson('cart/add.js', data, function () { sent = true; }); };
      var offline = function () { if (sent) toCart(); else toProduct(); };
      var detail = { source: 'product-form-component', sourceId: button.id || 'ss2-quick-add', itemCount: 1 };
      if (cart && cart.kind === 'dawn') {
        data.append('sections', cart.el.getSectionsToRender().map(function (section) { return section.id; }));
        data.append('sections_url', window.location.pathname);
      } else if (cart) {
        var sections = all('cart-items-component').map(function (el) { return el.getAttribute('data-section-id'); }).filter(Boolean);
        if (sections.length) data.append('sections', sections.join(','));
      } else if (document.getElementById && document.getElementById('cart-icon-bubble')) {
        data.append('sections', 'cart-icon-bubble');
        data.append('sections_url', window.location.pathname);
      }
      if (cart && cart.kind === 'standard') {
        cartEvents().then(function (events) {
          var Lines = events.CartLinesUpdateEvent;
          var later = Lines.createPromise();
          button.dispatchEvent(new Lines({ action: 'add', context: 'product', lines: [{ merchandiseId: String(id), quantity: 1 }], promise: later.promise }));
          post().then(function (response) {
            var error = !!response.status;
            detail.sections = response.sections;
            detail.didError = error;
            return cartJson('cart.js').then(function (ajax) {
              detail.items = ajax.items;
              later.resolve({ cart: Lines.createCartFromAjaxResponse(ajax), detail: detail });
              if (error) toProduct(); else said();
            }).catch(function (problem) { later.reject(problem); if (error) toProduct(); else toCart(); });
          }, function (problem) { later.reject(problem); offline(); });
        }, toProduct);
        return;
      }
      post().then(function (response) {
        if (response.status) return toProduct();
        if (cart && cart.kind === 'dawn') {
          try {
            cart.el.renderContents(response);
            cart.el.classList.remove('is-empty');
          } catch (error) { return toCart(); }
        } else if (cart) {
          detail.sections = response.sections;
          button.dispatchEvent(new CustomEvent('cart:update', { bubbles: true, detail: { resource: {}, sourceId: detail.sourceId, data: detail } }));
        } else {
          cartBubble(response);
        }
        said();
      }, offline);
    });
  }

  // Other buy buttons on the page add through the buy box. They show the pick's price and go off when it is sold out.
  function relay(button) {
    var price = one('[data-ss2-price]', button);
    button.addEventListener('click', function (event) {
      event.preventDefault();
      var quantity = Math.max(1, parseInt(button.getAttribute('data-quantity'), 10) || 1);
      var form = buyForm();
      if (!form) return addAlone(button, quantity);
      setQuantity(form, quantity);
      relayed = button.classList && button.classList.contains('ss2-cta') ? button : null;
      relayedAt = new Date().getTime();
      var buy = buyButton(form);
      if (buy) buy.click();
      else if (form.requestSubmit) form.requestSubmit();
      else form.submit();
    });
    document.addEventListener('ss2:variant', function (event) {
      button.disabled = !event.detail.available;
      if (price && event.detail.price) price.innerHTML = event.detail.price;
    });
  }

  // The sticky bar comes up once the buy button has scrolled out above the window,
  // and goes down again where the page ends, so it never sits on the store's footer.
  // The buy button is the one the shopper sees: an app's when it hid ours. One out of sight has no place
  // on the page, so it is never taken for one that scrolled away.
  function sticky(bar) {
    if (!one('[data-ss2-buy]')) return;
    var page = bar.closest('main');
    function onScroll() {
      var form = buyForm();
      var buy = (form && buyButton(form)) || one('[data-ss2-buy]');
      if (!buy) return;
      var height = window.innerHeight || 800;
      bar.classList.toggle('is-up', buy.getBoundingClientRect().bottom < 0 && (!page || page.getBoundingClientRect().bottom > height));
    }
    // One check a frame is enough, however fast the page scrolls.
    var queued = false;
    function onMove() {
      if (!window.requestAnimationFrame) return onScroll();
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () { queued = false; onScroll(); });
    }
    window.addEventListener('scroll', onMove, SCROLL);
    window.addEventListener('resize', onMove);
    onScroll();
    var name = one('[data-ss2-sticky-name]', bar);
    document.addEventListener('ss2:variant', function (event) {
      if (name && event.detail.name) name.textContent = event.detail.name;
    });
    // The small link beside the chosen option goes back up to the picker and puts the keyboard on it.
    var swap = one('[data-ss2-sticky-swap]', bar);
    var picker = one('[data-ss2-picker]', document);
    if (swap && !picker) swap.hidden = true;
    if (swap && picker) {
      swap.addEventListener('click', function () {
        var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        picker.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
        var at = one('[role="radio"][aria-checked="true"]', picker) || one('select, [role="radio"], button', picker);
        if (at) at.focus({ preventScroll: true });
      });
    }
  }

  // A radio group moved with the arrow keys, as any radio group is.
  function radios(list, pick) {
    list.forEach(function (item, index) {
      item.addEventListener('click', function () { pick(item); });
      item.addEventListener('keydown', function (event) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        var next = list[(index + step + list.length) % list.length];
        next.focus();
        pick(next);
      });
    });
  }
  function check(list, chosen) {
    list.forEach(function (item) {
      var on = item === chosen;
      item.setAttribute('aria-checked', on ? 'true' : 'false');
      item.tabIndex = on ? 0 : -1;
    });
  }

  // Colours: a swatch shows the photo of its colour.
  function hues(box) {
    var swatches = all('[data-ss2-swatch]', box);
    var shots = all('.ss2-hue__stage > *', box);
    radios(swatches, function (swatch) {
      check(swatches, swatch);
      var at = swatches.indexOf(swatch);
      shots.forEach(function (shot, i) { shot.classList.toggle('is-on', i === at); });
    });
  }

  // Closing offer: the chosen row sets how many its button adds, and the button shows the row's price.
  // The button adds through the buy box, like the page's other buy buttons.
  function offers(box) {
    var rows = all('[role="radio"]', box);
    var buy = one('[data-ss2-offer-buy]', box);
    var price = one('[data-ss2-offer-price]', box);
    radios(rows, function (row) {
      check(rows, row);
      if (buy) buy.setAttribute('data-quantity', row.getAttribute('data-quantity') || 1);
      var next = row.getAttribute('data-price') || '';
      if (!price || price.textContent === next) return;
      price.textContent = next;
      if (!price.classList) return;
      price.classList.remove('is-new');
      void price.offsetWidth;
      price.classList.add('is-new');
    });
  }

  // Packable detail: the outline waits around the whole product, and shrinks to the packed size once, when most of the photo is in view.
  function packable(fig) {
    if (calm() || !('IntersectionObserver' in window)) return;
    fig.classList.add('is-wide');
    var seen = new IntersectionObserver(function (entries) {
      var height = window.innerHeight || 800;
      if (!entries.some(function (entry) { return entry.intersectionRatio >= .7 || entry.intersectionRect.height >= height * .6; })) return;
      fig.classList.remove('is-wide');
      seen.disconnect();
    }, { threshold: [.3, .5, .7] });
    seen.observe(fig);
  }

  // Video: with a film, the button plays it in place. Without one, it only marks the poster as playing.
  function film(poster) {
    var button = one('.ss2-play', poster);
    if (!button) return;
    button.addEventListener('click', function () {
      var src = poster.getAttribute('data-src');
      if (!src) { poster.classList.toggle('is-playing'); return; }
      var video = document.createElement('video');
      video.className = 'ss2-film__video';
      video.src = src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      poster.appendChild(video);
      poster.classList.add('has-video');
      var played = video.play && video.play();
      if (played && played.catch) played.catch(function () {});
    });
  }

  // Tabs in the buy box: one panel at a time. The arrow keys move between the tabs.
  // A marker slides to the open tab, the panel comes in from the side it lies on, and the box grows or
  // shrinks to it, so nothing under the tabs jumps.
  function tabs(box) {
    var buttons = all('[data-ss2-tab]', box);
    var panels = all('[data-ss2-panel]', box);
    if (!buttons.length || buttons.length !== panels.length) return;
    var row = buttons[0].parentNode;
    var at = 0;
    buttons.forEach(function (button, i) { if (button.getAttribute('aria-selected') === 'true') at = i; });
    function put(el, name, value) { if (el && el.style && el.style.setProperty) el.style.setProperty(name, value); }
    function mark() {
      put(row, '--bx-tab-x', (buttons[at].offsetLeft || 0) + 'px');
      put(row, '--bx-tab-w', (buttons[at].offsetWidth || 0) + 'px');
    }
    function height(el) { return el.getBoundingClientRect ? el.getBoundingClientRect().height : 0; }
    function show(index, focus) {
      var before = index !== at && !calm() ? height(panels[at]) : 0;
      put(box, '--bx-tab-dir', index < at ? '-1' : '1');
      buttons.forEach(function (button, i) {
        button.setAttribute('aria-selected', i === index ? 'true' : 'false');
        button.tabIndex = i === index ? 0 : -1;
        panels[i].classList.toggle('is-on', i === index);
      });
      at = index;
      mark();
      if (focus) buttons[index].focus();
      // A row of tabs wider than a phone scrolls sideways: bring the open one to the middle.
      if (row && row.scrollWidth > row.clientWidth) {
        var left = row.scrollLeft + buttons[index].getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - buttons[index].offsetWidth) / 2;
        if (row.scrollTo && !calm()) row.scrollTo({ left: left, behavior: 'smooth' });
        else row.scrollLeft = left;
      }
      var after = before ? height(panels[index]) : 0;
      if (after && Math.abs(after - before) > 1 && panels[index].animate) {
        panels[index].animate([{ height: before + 'px', overflow: 'hidden' }, { height: after + 'px', overflow: 'hidden' }], { duration: 340, easing: 'cubic-bezier(.2, .7, .2, 1)' });
      }
    }
    buttons.forEach(function (button, i) {
      button.addEventListener('click', function () { if (i !== at) show(i); });
      button.addEventListener('keydown', function (event) {
        var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'Home' ? -i : event.key === 'End' ? buttons.length - 1 - i : 0;
        if (!step) return;
        event.preventDefault();
        show((i + step + buttons.length) % buttons.length, true);
      });
    });
    mark();
    box.classList.add('is-ready');
    // The marker lands without a slide. It moves only once it has a place.
    var live = function () { mark(); box.classList.add('is-live'); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { window.requestAnimationFrame(live); });
    else live();
    window.addEventListener('resize', mark);
    if (window.ResizeObserver) new ResizeObserver(mark).observe(row);
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(mark);
  }

  // More than three buyers' faces take turns. Three show. Every few seconds the first leaves to the left,
  // the others step up, and the next comes in from the right. A still page shows the first three.
  var FACES_EVERY = 2400;
  var FACES_OUT = 700;
  function faces(row) {
    var list = [].slice.call(row.children);
    var count = list.length;
    if (count < 4 || calm()) return;
    var step = 0;
    function place(leaving) {
      list.forEach(function (face, index) {
        var at = ((index - step) % count + count) % count;
        var shown = at < 3;
        face.style.setProperty('--at', shown ? at : 3);
        face.style.zIndex = shown ? at + 1 : 0;
        if (shown) { face.removeAttribute('data-out'); face.removeAttribute('data-wait'); return; }
        if (face !== leaving) { face.removeAttribute('data-out'); face.setAttribute('data-wait', ''); return; }
        face.setAttribute('data-out', '');
        setTimeout(function () { if (face.hasAttribute('data-out')) { face.removeAttribute('data-out'); face.setAttribute('data-wait', ''); } }, FACES_OUT);
      });
    }
    place(null);
    row.classList.add('is-turning');
    // A pointer on the row, or the keyboard in it, holds the faces still.
    var held = false;
    ['pointerenter', 'focusin'].forEach(function (name) { row.addEventListener(name, function () { held = true; }); });
    ['pointerleave', 'focusout'].forEach(function (name) { row.addEventListener(name, function () { held = false; }); });
    var turning = setInterval(function () {
      // A row the editor drew again is gone for good: its timer goes with it.
      if (!row.isConnected) { clearInterval(turning); return; }
      if (document.hidden || held) return;
      var leaving = list[step % count];
      step += 1;
      place(leaving);
    }, FACES_EVERY);
  }

  // The day an order placed now ships: the store's working days from today, Saturday and Sunday skipped,
  // written the page's way. Liquid can't say it: a cached page would name yesterday.
  function ship(el) {
    var days = parseInt(el.getAttribute('data-ss2-ship'), 10);
    var out = one('[data-ss2-ship-date]', el);
    if (!out || !(days >= 0)) return;
    var day = new Date();
    var left = days;
    var weekend = function () { return day.getDay() === 0 || day.getDay() === 6; };
    while (left > 0 || weekend()) {
      day.setDate(day.getDate() + 1);
      if (!weekend()) left -= 1;
    }
    try {
      out.textContent = day.toLocaleDateString(document.documentElement.lang || undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    } catch (error) { return; }
    out.closest('[hidden]').hidden = false;
    el.hidden = false;
  }

  // A receipt carries today's date, written the page's way.
  function today(el) {
    try {
      el.textContent = new Date().toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (error) { /* the date Liquid wrote stays */ }
  }

  function init(scope) {
    scope = scope || document;
    all('[data-ss2-gallery]', scope).forEach(function (el) { if (once(el, 'gal')) gallery(el); });
    all('[data-ss2-quotes]', scope).forEach(function (el) { if (once(el, 'quotes')) quotes(el); });
    all('[data-ss2-hot]', scope).forEach(function (el) { if (once(el, 'hot')) hotspots(el); });
    all('[data-ss2-slider]', scope).forEach(function (el) { if (once(el, 'slider')) slider(el); });
    all('[data-ss2-copy]', scope).forEach(function (el) { if (once(el, 'copy')) copy(el); });
    all('[data-ss2-relay]', scope).forEach(function (el) { if (once(el, 'relay')) relay(el); });
    all('[data-ss2-sticky]', scope).forEach(function (el) { if (once(el, 'sticky')) sticky(el); });
    all('[data-ss2-hue]', scope).forEach(function (el) { if (once(el, 'hue')) hues(el); });
    all('[data-ss2-offers]', scope).forEach(function (el) { if (once(el, 'offers')) offers(el); });
    all('[data-ss2-pack]', scope).forEach(function (el) { if (once(el, 'pack')) packable(el); });
    all('[data-ss2-film]', scope).forEach(function (el) { if (once(el, 'film')) film(el); });
    all('[data-ss2-today]', scope).forEach(function (el) { if (once(el, 'today')) today(el); });
    all('[data-ss2-tabs]', scope).forEach(function (el) { if (once(el, 'tabs')) tabs(el); });
    all('[data-ss2-ship]', scope).forEach(function (el) { if (once(el, 'ship')) ship(el); });
    all('[data-ss2-faces]', scope).forEach(function (el) { if (once(el, 'faces')) faces(el); });
    all('[data-ss2-quick-add]', scope).forEach(function (el) { if (once(el, 'quick')) quickAdd(el); });
    // Last, so every button and bar above hears the picker's first word.
    all('[data-ss2-buy-box]', scope).forEach(function (el) { if (once(el, 'pick')) { picker(el); guard(el); bundleWatch(el); ownTouch(el); themeAdd(el); appBlocks(el); } });
    folds(scope);
    reveal(scope);
  }

  window.ss2Init = init;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(document); });
  else init(document);
  // The theme editor swaps sections in and out.
  document.addEventListener('shopify:section:load', function (event) { init(event.target); });
})();
