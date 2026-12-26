/* AI Pages v2: the motion of Default's studio look. Runs beside ss2.js and needs nothing else.
   The buy box, the picker, the cart, the folds and the sticky bar are all ss2.js.
   Here: headings that rise word by word, the tab thumb, glass rims that catch the pointer, products that shift a
   little on their wall, photos that push in as they pass, figures that count up, the options stage, and the bar
   between a before and an after.
   Each one leaves the page whole when this file never runs: headings stand, every figure reads, every answer shows. */
// The stylesheet keeps every answer open until this class says the file is here.
document.documentElement.classList.add('ss2-st-js');
(function () {
  if (window.__ss2st) return;
  window.__ss2st = true;
  var root = document.documentElement;
  // As ss2.js: the window hears a scroll on the way down, whichever box scrolled.
  var SCROLL = { passive: true, capture: true };
  // Every studio section and the buy box. The ticker is a div, so the tag is left open.
  var SECTIONS = '.ss2.ss2-st, .ss2.ss2-st-buy';

  function all(selector, scope) { return [].slice.call((scope || document).querySelectorAll(selector)); }
  function one(selector, scope) { return (scope || document).querySelector(selector); }
  function once(el, key) {
    if (!el || el['__ss2st' + key]) return false;
    el['__ss2st' + key] = true;
    return true;
  }
  // Each piece starts alone, so one that breaks leaves the rest running. Its error still reaches the console.
  function later(error) { setTimeout(function () { throw error; }, 0); }
  function start(selector, scope, key, run) {
    all(selector, scope).forEach(function (el) {
      if (!once(el, key)) return;
      try { run(el); } catch (error) { later(error); }
    });
  }
  // Gentle motion switched off in the look, a still picture of the page, or a shopper who asked for less motion.
  function calm() {
    return root.hasAttribute('data-ss2-still') || root.hasAttribute('data-ss2-st-calm') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  // The look switches gentle motion off with a token. It is read once the page is there, since the look's own
  // styles may come after this file.
  function heed() {
    if (!window.getComputedStyle) return;
    if (getComputedStyle(root).getPropertyValue('--ss2-motion').trim() === 'off') root.setAttribute('data-ss2-st-calm', '');
    else root.removeAttribute('data-ss2-st-calm');
  }

  // One observer serves the whole page. It tells each watched piece when it comes on screen and when it leaves.
  var watcher = null;
  var watched = [];
  function watch(el, seen) {
    if (!('IntersectionObserver' in window)) return;
    watcher = watcher || new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.target.__ss2stSeen) entry.target.__ss2stSeen(entry); });
    }, { threshold: [0, .2, .35, .5] });
    el.__ss2stSeen = seen;
    watched.push(el);
    watcher.observe(el);
  }
  // On screen means a good part of it shows, or it fills half the window: a tall one on a phone never shows whole.
  function inView(entry) {
    return entry.intersectionRatio >= .35 || entry.intersectionRect.height >= (window.innerHeight || 800) * .5;
  }

  // Turns run while their block is on screen and nobody is in it. Keyboard focus inside holds them, since a
  // keyboard has no hover. The line starts again when focus leaves. The stop that comes back ends them for good.
  function turns(box, mark) {
    var auto = true;
    var seen = !('IntersectionObserver' in window);
    var held = false;
    function set() { mark.classList.toggle('is-timed', auto && seen && !held); }
    box.addEventListener('focusin', function () { held = true; set(); });
    box.addEventListener('focusout', function (event) { held = !!event.relatedTarget && box.contains(event.relatedTarget); set(); });
    watch(box, function (entry) { seen = inView(entry); set(); });
    set();
    return function () { auto = false; set(); };
  }

  // A section out of sight is marked, so the stylesheet can rest its endless motion until it is back.
  function away(section) {
    watch(section, function (entry) {
      if (entry.isIntersecting) section.removeAttribute('data-ss2-st-away');
      else section.setAttribute('data-ss2-st-away', '');
    });
  }

  // The sticky bar steps aside while another buy button of the page is on screen, so it never lies on one.
  function room() {
    var busy = watched.some(function (el) { return el.__ss2stBuy && el.__ss2stOn; });
    all('[data-ss2-sticky]').forEach(function (bar) {
      if (busy) bar.setAttribute('data-ss2-st-clear', '');
      else bar.removeAttribute('data-ss2-st-clear');
    });
  }
  function add(el) {
    // The bar's own button and the buy box are not in its way: ss2.js already hides the bar beside the buy box.
    if (el.closest('[data-ss2-sticky], [data-ss2-buy-box]')) return;
    el.__ss2stBuy = true;
    watch(el, function (entry) { el.__ss2stOn = entry.isIntersecting; room(); });
  }

  // A heading is cut into words, so each can rise on its own. A screen reader still hears the sentence.
  function rise(heading) {
    // Words wait below their line until their block arrives. A heading outside such a block is left whole.
    if (!heading.closest || !heading.closest('.ss2-rv')) return;
    var said = heading.textContent.replace(/\s+/g, ' ').trim();
    if (!said) return;
    // A word is a run of pieces. A marked piece keeps its mark, and a full stop right after it stays on its word.
    var words = [];
    var open = false;
    [].slice.call(heading.childNodes).forEach(function (node) {
      var marked = node.nodeType === 1 && node.classList.contains('ss2-hl');
      var text = node.textContent || '';
      text.split(/(\s+)/).forEach(function (piece) {
        if (!piece) return;
        if (/^\s+$/.test(piece)) { open = false; return; }
        if (!open) { words.push([]); open = true; }
        words[words.length - 1].push({ text: piece, marked: marked });
      });
    });
    heading.setAttribute('aria-label', said);
    heading.textContent = '';
    words.forEach(function (pieces, index) {
      var outer = document.createElement('span');
      var inner = document.createElement('span');
      outer.className = 'ss2-st-w';
      outer.setAttribute('aria-hidden', 'true');
      pieces.forEach(function (piece) {
        if (!piece.marked) { inner.appendChild(document.createTextNode(piece.text)); return; }
        var mark = document.createElement('span');
        mark.className = 'ss2-hl';
        mark.textContent = piece.text;
        inner.appendChild(mark);
      });
      inner.style.setProperty('--i', index);
      outer.appendChild(inner);
      heading.appendChild(outer);
      heading.appendChild(document.createTextNode(' '));
    });
  }

  // The thumb sits under the pressed tab.
  function slide(group) {
    var thumb = one('.ss2-st-thumb', group);
    var on = one('[aria-pressed="true"]', group);
    if (!thumb || !on) return;
    thumb.style.width = on.offsetWidth + 'px';
    thumb.style.translate = on.offsetLeft + 'px ' + (on.offsetTop - 3) + 'px';
    thumb.style.height = on.offsetHeight + 'px';
    thumb.style.bottom = 'auto';
  }
  function tabs(group) {
    var thumb = document.createElement('span');
    thumb.className = 'ss2-st-thumb';
    group.insertBefore(thumb, group.firstChild);
    group.classList.add('is-set');
    slide(group);
  }
  function press(group, chosen) {
    all('button', group).forEach(function (button) { button.setAttribute('aria-pressed', String(button === chosen)); });
    slide(group);
  }
  function settle() { all('.ss2-st-tabs.is-set').forEach(slide); }

  // A figure as the store wrote it: what stands before and after the number, its decimals, and the marks
  // between its thousands. One or two digits after the last mark are decimals. Text with two numbers is no figure.
  function figure(text) {
    var found = /^(\D*)(\d[\d.,'   ]*\d|\d)(\D*)$/.exec(text);
    if (!found) return null;
    var tail = /[.,](\d{1,2})$/.exec(found[2]);
    var whole = tail ? found[2].slice(0, tail.index) : found[2];
    var group = /\D/.exec(whole);
    var value = parseFloat(whole.replace(/\D/g, '') + (tail ? '.' + tail[1] : ''));
    if (!isFinite(value)) return null;
    return { before: found[1], after: found[3], value: value, places: tail ? tail[1].length : 0, point: tail ? tail[0].charAt(0) : '', group: group ? group[0] : '' };
  }
  function written(fig, value) {
    var parts = value.toFixed(fig.places).split('.');
    var whole = fig.group ? parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, fig.group) : parts[0];
    return fig.before + whole + (fig.places ? fig.point + parts[1] : '') + fig.after;
  }
  // The figure's own text: the first run of text with a digit in it, outside its unit.
  function digits(el) {
    for (var node = el.firstChild; node; node = node.nextSibling) {
      if (node.nodeType === 3 && /\d/.test(node.nodeValue)) return node;
      if (node.nodeType === 1 && node.tagName !== 'SMALL' && node.childNodes.length === 1 && node.firstChild.nodeType === 3 && /\d/.test(node.firstChild.nodeValue)) return node.firstChild;
    }
    return null;
  }
  // A figure counts up to itself once, as it comes on screen. Nought stays still. The last frame writes the
  // store's own text back, so nothing a count does can change what the page says.
  function count(el) {
    var node = digits(el);
    var fig = node && figure(node.nodeValue.trim());
    if (!fig || fig.value === 0 || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return;
    var own = node.nodeValue;
    var from = null;
    var begun = false;
    var over = false;
    function rest() {
      over = true;
      node.nodeValue = own;
      el.style.minWidth = '';
    }
    function frame(now) {
      if (over) return;
      if (from === null) from = now;
      var part = Math.min(1, (now - from) / 1500);
      if (part < 1 && document.contains(el)) {
        node.nodeValue = written(fig, fig.value * (1 - Math.pow(1 - part, 4)));
        requestAnimationFrame(frame);
      } else {
        rest();
      }
    }
    // Until it is seen the page says the store's own figure: a reader, a printer or a script never meets a nought.
    watch(el, function (entry) {
      if (begun || !entry.isIntersecting) return;
      begun = true;
      // It keeps its width while it counts, so the words beside it stay put.
      el.style.minWidth = el.getBoundingClientRect().width + 'px';
      node.nodeValue = written(fig, 0);
      setTimeout(function () { requestAnimationFrame(frame); }, 250);
    });
    resting = resting.filter(function (held) { return document.contains(held.el); });
    resting.push({ el: el, go: function () { begun = true; rest(); } });
  }
  // A printed page says every figure in full. One listener for them all, and a figure the editor drew again is let go.
  var resting = [];
  window.addEventListener('beforeprint', function () { resting.forEach(function (held) { held.go(); }); });
  // A list of amounts in one unit draws its measure: each row's line fills as far as its amount goes against
  // the largest. Amounts in different units can't be set against each other, so that list keeps plain lines.
  function measure(list) {
    var unit = null;
    var most = 0;
    var rows = [];
    var alike = true;
    all('li', list).forEach(function (row) {
      var el = one('[data-ss2-st-num]', row);
      var node = el && digits(el);
      var fig = node && figure(node.nodeValue.trim());
      if (!fig) return;
      var small = one('small', el);
      var said = small ? small.textContent.trim().toLowerCase() : '';
      if (fig.value > 0) {
        if (unit === null) unit = said;
        else if (unit !== said) alike = false;
      }
      most = Math.max(most, fig.value);
      rows.push([row, fig.value]);
    });
    if (!alike || rows.length < 2 || most <= 0) return;
    function fill() { rows.forEach(function (pair) { pair[0].style.setProperty('--fill', pair[1] ? Math.max(pair[1] / most, .02).toFixed(3) : '0'); }); }
    if (calm() || !('IntersectionObserver' in window)) return fill();
    var drawn = false;
    watch(list, function (entry) {
      if (drawn || !entry.isIntersecting) return;
      drawn = true;
      fill();
    });
  }

  // A fold-out row of the options stage. One is open at a time.
  function plus(list) {
    var rows = all('li', list);
    rows.forEach(function (row) {
      var button = one('button', row);
      if (!button) return;
      button.addEventListener('click', function () {
        var open = !row.classList.contains('is-open');
        rows.forEach(function (other) {
          other.classList.remove('is-open');
          var otherButton = one('button', other);
          if (otherButton) otherButton.setAttribute('aria-expanded', 'false');
        });
        if (open) { row.classList.add('is-open'); button.setAttribute('aria-expanded', 'true'); }
      });
    });
    list.__ss2stPick = function (block) {
      var button = rows.indexOf(block) > -1 && one('button', block);
      if (button && !block.classList.contains('is-open')) button.click();
    };
  }

  function same(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }

  // One listener hears the buy box's pick and tells every stage on the page.
  var stages = [];
  var picked = '';
  document.addEventListener('ss2:variant', function (event) {
    picked = String((event.detail && event.detail.name) || '');
    stages = stages.filter(function (stage) { return document.contains(stage.box); });
    stages.forEach(function (stage) { stage.hear(picked); });
  });
  // The variant the buy form holds now, named as ss2.js names it. ss2.js may have said so before this file listened.
  function variantNow() {
    var picker = one('[data-ss2-buy-box]');
    if (!picker) return '';
    var source = one('[data-ss2-variants]', picker);
    var buy = one('[data-ss2-buy]', picker);
    var input = one('input[name="id"]', (buy && buy.form) || one('form', picker) || picker);
    var variants = [];
    try { variants = JSON.parse(source ? source.textContent : '[]'); } catch (error) { variants = []; }
    var id = input ? String(input.value) : '';
    var now = variants.filter(function (v) { return String(v.id) === id; })[0] || variants[0];
    return now && now.options ? now.options.join(' / ') : '';
  }

  // The options stage: the wall takes the picked option's colour from where the shopper pressed, the products trade
  // places, and the buy box's own picker follows. A pick made in the buy box moves the stage too.
  function stage(box) {
    var group = one('.ss2-st-tabs', box);
    var buttons = all('.ss2-st-tabs button', box);
    var objs = all('.ss2-st-obj[data-value]', box);
    var notes = all('[data-ss2-st-note]', box);
    var flood = one('.ss2-st-flood', box);
    var names = buttons.map(function (button) { return button.getAttribute('data-value'); });
    // The one of ours the buy box has picked, if any.
    function match(title) {
      var parts = String(title || '').split(' / ');
      return names.filter(function (name) { return parts.some(function (part) { return same(part, name); }); })[0];
    }
    // The stage opens on the variant the page opens on.
    var current = match(picked || variantNow()) || names[0];
    var flooding = null;
    function colour(name) {
      var button = buttons.filter(function (candidate) { return same(candidate.getAttribute('data-value'), name); })[0];
      return (button && button.getAttribute('data-colour')) || '';
    }
    function wall(name) {
      var value = colour(name);
      if (value) box.style.setProperty('--ss2-st-wall', value);
      else box.style.removeProperty('--ss2-st-wall');
    }
    function done() {
      if (!flooding) return;
      wall(flooding);
      flood.classList.remove('is-go');
      flooding = null;
    }
    if (flood) flood.addEventListener('transitionend', done);
    // The picked one leads. The next two stand left and right of it. Any others wait out of sight.
    function seat(name) {
      // Only values with a picture take a seat. A pick without one leaves the products where they stand.
      var pictured = objs.map(function (obj) { return obj.getAttribute('data-value'); });
      var seats = names.filter(function (value) { return pictured.indexOf(value) !== -1; });
      var at = seats.indexOf(name);
      var count = seats.length;
      if (at === -1) return;
      objs.forEach(function (obj) {
        var mine = seats.indexOf(obj.getAttribute('data-value'));
        var step = ((mine - at) % count + count) % count;
        var place = step === 0 ? 'is-lead' : (step === 1 ? 'is-right' : (step === count - 1 ? 'is-left' : 'is-off'));
        if (count === 2 && step === 1) place = 'is-right';
        obj.classList.remove('is-lead', 'is-left', 'is-right', 'is-off');
        obj.classList.add(place);
      });
    }
    // The tab, the note and the products all show the same one.
    function mark(name) {
      var chosen = buttons.filter(function (button) { return button.getAttribute('data-value') === name; })[0];
      if (group && chosen) press(group, chosen);
      notes.forEach(function (note) { note.classList.toggle('is-on', note.getAttribute('data-ss2-st-note') === name); });
      seat(name);
    }
    function pour(name, x, y, quiet) {
      if (names.indexOf(name) < 0) return;
      done();
      if (name !== current) {
        var next = colour(name);
        if (flood && next && !calm() && colour(current) !== next) {
          flood.style.setProperty('--ss2-st-wall', next);
          flood.style.setProperty('--fx', (x || 90) + 'px');
          flood.style.setProperty('--fy', (y || 40) + 'px');
          void flood.offsetWidth;
          flood.classList.add('is-go');
          flooding = name;
        } else {
          wall(name);
        }
      }
      current = name;
      mark(name);
      if (!quiet) tell(name);
    }
    // The buy box's picker takes the same value, so the price and the button follow.
    function tell(name) {
      var picker = one('[data-ss2-buy-box]');
      if (!picker) return;
      var chip = all('[data-ss2-option] [role="radio"][data-value]', picker).filter(function (candidate) { return same(candidate.getAttribute('data-value'), name); })[0];
      if (chip) {
        if (!chip.disabled && chip.getAttribute('aria-checked') !== 'true') chip.click();
        return;
      }
      all('[data-ss2-option] select', picker).forEach(function (select) {
        var option = all('option', select).filter(function (candidate) { return same(candidate.value, name); })[0];
        if (!option || option.disabled || select.value === option.value) return;
        select.value = option.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
    // Where the colour starts. A press by key has no place of its own, so it starts from the middle of what was pressed.
    function from(event, el) {
      var frame = box.getBoundingClientRect();
      if (event && event.detail !== 0) return [event.clientX - frame.left, event.clientY - frame.top];
      var own = el.getBoundingClientRect();
      return [own.left + own.width / 2 - frame.left, own.top + own.height / 2 - frame.top];
    }
    buttons.concat(objs).forEach(function (el) {
      el.addEventListener('click', function (event) { var at = from(event, el); pour(el.getAttribute('data-value'), at[0], at[1]); });
    });
    stages.push({ box: box, hear: function (title) {
      var name = match(title);
      if (name && name !== current) pour(name, 0, 0, true);
    } });
    box.__ss2stPick = function (block) {
      if (buttons.indexOf(block) < 0) return;
      var at = from(null, block);
      pour(block.getAttribute('data-value'), at[0], at[1]);
    };
    wall(current);
    mark(current);
  }

  // Before and after share one frame. The shopper drags the bar that parts them, or moves it with the arrow keys.
  function compare(box) {
    var range = one('input[type="range"]', box);
    var held = false;
    // Where a finger came down, until it shows which way it goes.
    var touch = null;
    function set(value) {
      value = Math.max(4, Math.min(96, value));
      box.classList.add('is-set');
      box.style.setProperty('--ss2-st-at', value.toFixed(1) + '%');
      if (range) range.value = Math.round(value);
    }
    function at(event) {
      var frame = box.getBoundingClientRect();
      return frame.width ? (event.clientX - frame.left) / frame.width * 100 : 50;
    }
    function hold(event) {
      held = true;
      box.classList.add('is-held');
      set(at(event));
    }
    box.addEventListener('pointerdown', function (event) {
      if (event.button) return;
      // A finger may be on its way down the page. The bar waits until it moves sideways. The browser keeps a
      // finger's moves coming to the frame by itself.
      if (event.pointerType === 'touch') { touch = { id: event.pointerId, x: event.clientX, y: event.clientY }; return; }
      try { box.setPointerCapture(event.pointerId); } catch (error) { /* an old browser drags without it */ }
      hold(event);
    });
    box.addEventListener('pointermove', function (event) {
      if (held) return set(at(event));
      if (!touch || touch.id !== event.pointerId) return;
      var across = Math.abs(event.clientX - touch.x);
      if (across > 8 && across > Math.abs(event.clientY - touch.y)) hold(event);
    });
    // A tap that scrolled nothing places the bar, as a click does. A scroll ends in pointercancel and never gets here.
    box.addEventListener('pointerup', function (event) { if (touch && !held && touch.id === event.pointerId) set(at(event)); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (name) {
      box.addEventListener(name, function () { held = false; touch = null; box.classList.remove('is-held'); });
    });
    if (range) range.addEventListener('input', function () { set(Number(range.value)); });
  }

  // One of several shows at a time: a tab, a face or a marker picks it. With data-ss2-st-auto they take turns while
  // they are on screen. The line on the pressed one runs out, and the next comes. A pick by the shopper ends the turns.
  function panes(box) {
    var gos = all('[data-ss2-st-go]', box);
    var list = all('[data-ss2-st-pane]', box);
    var groups = all('.ss2-st-tabs', box);
    if (!list.length) return;
    function number(el, name) { return Number(el.getAttribute(name)); }
    var count = 1 + Math.max.apply(null, list.map(function (pane) { return number(pane, 'data-ss2-st-pane'); }));
    var at = -1;
    var stop = null;
    function show(index) {
      list.forEach(function (pane) {
        var mine = number(pane, 'data-ss2-st-pane');
        pane.classList.toggle('is-was', mine === at && mine !== index);
        pane.classList.toggle('is-on', mine === index);
      });
      gos.forEach(function (go) {
        var on = number(go, 'data-ss2-st-go') === index;
        go.setAttribute('aria-pressed', String(on));
        // A marker on a photo says where it is, and the photo leans in to it.
        if (on && go.hasAttribute('data-x')) {
          box.style.setProperty('--fx', go.getAttribute('data-x') + '%');
          box.style.setProperty('--fy', go.getAttribute('data-y') + '%');
        }
      });
      groups.forEach(slide);
      at = index;
    }
    function pick(index) {
      box.removeAttribute('data-ss2-st-auto');
      box.classList.remove('is-timed');
      if (stop) stop();
      show(index);
    }
    var first = list.filter(function (pane) { return pane.classList.contains('is-on'); })[0];
    show(first ? number(first, 'data-ss2-st-pane') : 0);
    gos.forEach(function (go) {
      go.addEventListener('click', function () { pick(number(go, 'data-ss2-st-go')); });
    });
    box.__ss2stPick = function (block) {
      if (block.hasAttribute('data-ss2-st-pane')) pick(number(block, 'data-ss2-st-pane'));
    };
    if (!box.hasAttribute('data-ss2-st-auto') || count < 2 || calm() || !('IntersectionObserver' in window)) return;
    box.addEventListener('animationend', function (event) {
      if (event.animationName === 'ss2-st-clock' && box.classList.contains('is-timed')) show((at + 1) % count);
    });
    stop = turns(box, box);
  }

  // Moments stand side by side. The one under the pointer, or the one touched, opens wide.
  function fan(box) {
    var leaves = all('.ss2-st-fan__leaf', box);
    // While the leaves change size their labels step aside, and come back once the photos have settled.
    // Glass over a photo that moves is blurred anew every frame, and that is what makes the turn stutter.
    var settling = 0;
    function settle() {
      clearTimeout(settling);
      settling = 0;
      box.classList.remove('is-moving');
    }
    box.addEventListener('transitionend', function (event) {
      if (settling && leaves.indexOf(event.target) > -1 && /^(flex-grow|height)$/.test(event.propertyName)) settle();
    });
    function open(leaf) {
      if (!leaf.classList.contains('is-on') && !calm()) {
        box.classList.add('is-moving');
        clearTimeout(settling);
        settling = setTimeout(settle, 1100);
      }
      leaves.forEach(function (other) {
        var button = one('.ss2-st-fan__open', other);
        other.classList.toggle('is-on', other === leaf);
        if (button) button.setAttribute('aria-expanded', String(other === leaf));
      });
    }
    leaves.forEach(function (leaf) {
      var button = one('.ss2-st-fan__open', leaf);
      leaf.addEventListener('pointerenter', function (event) { if (event.pointerType === 'mouse') open(leaf); });
      if (!button) return;
      button.addEventListener('click', function () { open(leaf); });
      button.addEventListener('focus', function () { open(leaf); });
    });
    box.__ss2stPick = function (block) { if (leaves.indexOf(block) > -1) open(block); };
  }

  // How far a scene has travelled through the window, 0 to 1. Its photo pushes in on it, very slightly.
  var scenes = [];
  var asked = false;
  function travel() {
    asked = false;
    var height = window.innerHeight || 800;
    scenes = scenes.filter(function (scene) { return document.contains(scene); });
    // Every box is read before anything is written, so the page is laid out once a frame and not once a scene.
    var boxes = scenes.map(function (scene) { return scene.getBoundingClientRect(); });
    scenes.forEach(function (scene, index) {
      var box = boxes[index];
      if (box.bottom < -200 || box.top > height + 200) return;
      var p = (height - box.top) / (height + box.height);
      scene.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
    });
  }
  function onMove() {
    if (asked || !scenes.length) return;
    asked = true;
    (window.requestAnimationFrame || setTimeout)(travel);
  }

  // A product on a wall shifts a little with the pointer.
  // One pass a frame is enough, however fast the pointer moves: every box is read first, then every one is written.
  var sets = [];
  var pointerX = 0;
  var pointerY = 0;
  var pointing = false;
  function home(el) { el.__ss2stHome = el.closest ? el.closest(SECTIONS) : null; }
  // A section out of sight has nothing to catch.
  function near(el) { return !(el.__ss2stHome && el.__ss2stHome.hasAttribute('data-ss2-st-away')); }
  function boxed(el) { return [el, el.getBoundingClientRect()]; }
  function point() {
    pointing = false;
    var height = window.innerHeight || 800;
    var x = pointerX;
    var y = pointerY;
    var walls = sets.filter(near).map(boxed);
    walls.forEach(function (pair) {
      var box = pair[1];
      if (box.bottom < 0 || box.top > height) return;
      var inside = x > box.left && x < box.right && y > box.top && y < box.bottom;
      pair[0].style.setProperty('--px', inside ? (((x - box.left) / box.width - .5) * -2).toFixed(3) : 0);
      pair[0].style.setProperty('--py', inside ? (((y - box.top) / box.height - .5) * -2).toFixed(3) : 0);
    });
  }
  function onPointer(event) {
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (pointing || !sets.length) return;
    pointing = true;
    (window.requestAnimationFrame || setTimeout)(point);
  }

  // Liquid glass. The stylesheet draws the glass on every browser: rim, light, shadows, blur. Here it gets two
  // things the stylesheet cannot do alone.
  // A lens: where the browser can run a drawn filter on what lies behind a box, each piece gets a map of its own
  // edge. The map bends the photo at the rim, the way a thick piece of glass does, and leaves the centre clear.
  // A copy lens: the other browsers cannot bend what lies behind a box. Where a piece sits on one still photo, the
  // piece draws that photo's edge again itself, pulled in ring by ring, and lays it under its own rim.
  // Light: the rim's bright side turns toward the pointer, and on a touch screen it tilts as the piece scrolls.
  // Call glass.start(scope) from init and glass.prune(leaving) from prune.
  var glass = (function () {
    var SELECTOR = '.ss2-st-glass, .ss2-tag.ss2-glass';
    var NS = 'http://www.w3.org/2000/svg';
    var pieces = [];
    var filters = {};
    var count = 0;
    var holder = null;
    var sizer = null;
    var seer = null;
    var shown = [];
    var queued = false;
    var pointerX = -1;
    var pointerY = -1;
    var media = function (query) { return !!(window.matchMedia && window.matchMedia(query).matches); };

    // Only one engine runs a drawn filter on the backdrop. The others say they support it and draw nothing,
    // so the engine is asked for by name. A phone browser on that engine counts too; see lensFits for size limits.
    function lensWorks() {
      if (media('(prefers-reduced-transparency: reduce)')) return false;
      if (!window.CSS || !CSS.supports || !CSS.supports('backdrop-filter', 'url(#a)')) return false;
      if (!('ResizeObserver' in window)) return false;
      var data = navigator.userAgentData;
      if (data && data.brands) return data.brands.some(function (b) { return /Chromium/.test(b.brand); });
      var agent = navigator.userAgent || '';
      return /\bChrome\/\d/.test(agent) && !/\bFirefox\/|\bCriOS\/|\bFxiOS\//.test(agent);
    }
    var LENS = lensWorks();
    var STILL = media('(prefers-reduced-motion: reduce)');
    // The copy lens needs the plain glass under it, a way to ask what lies at a point, and a shopper who has not
    // asked for less see-through.
    var COPY = !LENS && !media('(prefers-reduced-transparency: reduce)') && 'ResizeObserver' in window && !!document.elementsFromPoint &&
      !!(window.CSS && CSS.supports && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')));
    // A phone fills its screen with few pixels to spare. Measured: a big lens costs frames there, small ones do not.
    function lensFits(w, h) {
      var narrow = (window.innerWidth || 1000) < 700;
      return w >= 12 && h >= 12 && (!narrow || w * h <= 40000);
    }

    // How far the rim bends light, from the outer edge (0) to where the bezel meets the flat top (1).
    // The bezel's surface rises like a squircle: steep at the edge, flat inside. Light enters that slope and bends
    // by Snell's law (glass 1.5, air 1). The bend is strongest at the very edge and gone by mid-bezel.
    var BEND = (function () {
      var table = [];
      var most = 0;
      function rise(t) { return Math.pow(1 - Math.pow(1 - t, 4), .25); }
      for (var i = 0; i < 128; i++) {
        var t = Math.min(Math.max(i / 127, .004), .996);
        var slope = (rise(t + .002) - rise(t - .002)) / .004;
        var into = Math.atan(slope * 3);
        var out = Math.asin(Math.sin(into) / 1.5);
        table[i] = Math.tan(into - out);
        most = Math.max(most, table[i]);
      }
      return table.map(function (v) { return v / most; });
    })();

    // The bezel and the filter's numbers for one size. A small chip gets a short bezel and a small bend, a panel
    // a wider one, so a chip still reads as a lens and a panel's centre stays clear.
    function recipe(w, h, r) {
      var short = Math.min(w, h);
      var bezel = Math.min(Math.max(short * .34, 7), 26, short / 2 - .5);
      return {
        bezel: bezel,
        bend: Math.round(Math.min(bezel * 2.2, 56) * 10) / 10,
        // A chip stays nearly clear. A panel people read through gets more blur, so a busy photo stays quiet.
        soft: short < 40 ? .8 : short < 90 ? 1.4 : short < 200 ? 2.5 : 5,
        // Colour splits at the rim: three bends instead of one. Chips are too small to show it, and on a big panel
        // it triples the cost of every frame, so it is kept to the middle sizes.
        split: short >= 44 && w * h <= 60000
      };
    }

    // The map: red pushes left and right, green up and down, 128 leaves a pixel where it is.
    // Each pixel of the bezel looks a little inward, along the normal of the rounded edge, so the photo near the
    // rim is pulled in and squeezed, like the edge of a lens.
    function draw(w, h, r, bezel) {
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var pen = canvas.getContext('2d');
      pen.fillStyle = 'rgb(128,128,128)';
      pen.fillRect(0, 0, w, h);
      var img = pen.getImageData(0, 0, w, h);
      var px = img.data;
      var hw = w / 2;
      var hh = h / 2;
      var band = Math.ceil(Math.max(bezel, r)) + 1;
      for (var y = 0; y < h; y++) {
        var full = y < band || y >= h - band;
        for (var x = 0; x < w; x++) {
          if (!full && x === band && w - band > band) x = w - band;
          var dx = x + .5 - hw;
          var dy = y + .5 - hh;
          var qx = Math.abs(dx) - (hw - r);
          var qy = Math.abs(dy) - (hh - r);
          var nx = 0;
          var ny = 0;
          var inside;
          if (qx > 0 && qy > 0) {
            var len = Math.sqrt(qx * qx + qy * qy);
            inside = r - len;
            nx = qx / len;
            ny = qy / len;
          } else if (qx > qy) {
            inside = r - qx;
            nx = 1;
          } else {
            inside = r - qy;
            ny = 1;
          }
          if (inside >= bezel || inside < -1) continue;
          var bend = BEND[Math.round(Math.min(Math.max(inside / bezel, 0), 1) * 127)];
          var at = (y * w + x) * 4;
          px[at] = Math.round(128 - (dx < 0 ? -nx : nx) * bend * 127);
          px[at + 1] = Math.round(128 - (dy < 0 ? -ny : ny) * bend * 127);
        }
      }
      pen.putImageData(img, 0, 0);
      return canvas.toDataURL('image/png');
    }

    function node(name, attrs, parent) {
      var el = document.createElementNS(NS, name);
      for (var key in attrs) el.setAttribute(key, attrs[key]);
      if (parent) parent.appendChild(el);
      return el;
    }

    // The tone line is the dimming layer. Clear glass keeps the photo's own range and presses it into the dark
    // part, no further than white words need: each channel ends no lighter than .44, so white keeps 4.9:1 over a
    // pure white photo and the quiet lines at 94% keep 4.5:1. Pale glass, for a piece over the page, does the
    // reverse: no channel ends darker than .6, and ink keeps 5.6:1 over black.
    // A piece with no words, only a mark (the play disc, the slider's knob, a rail of swatches), needs 3:1 for the
    // mark, so it is dimmed less and stays clearer.
    var TONE = { pale: '0.6 1', dark: '0.02 0.42', paleMark: '0.42 1', darkMark: '0.02 0.58' };
    // Glass with words is as clear as its words allow. Each step is how light a white photo may stay under the
    // piece. The first is the safe one, for a photo we cannot read. See "Clear glass" below.
    var STEPS = [.44, .52, .6, .68, .76, .84];
    // Ink words read 4.5:1 on a backdrop this light or lighter (as a share of white, the way a screen stores it).
    // Only where glass is see-through: a solid piece keeps its white words.
    var INK_FLOOR = .6;
    // Frosted all the way, glass blurs the photo by this many pixels more. Lettering behind a line of words
    // turns to a soft shape, and the words are the only thing left to read.
    var FROST = 9;
    var INK = !media('(prefers-reduced-transparency: reduce)') && !!(window.CSS && CSS.supports && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')));

    // One filter serves every piece of the same size, corner and shade. The theme editor and a resize make new ones
    // and the last piece to leave one takes it away.
    function filterFor(w, h, r, tone) {
      var key = w + 'x' + h + 'r' + r + tone;
      var entry = filters[key];
      if (entry) {
        entry.uses++;
        return entry;
      }
      if (!holder) {
        holder = node('svg', { width: '0', height: '0', 'aria-hidden': 'true', focusable: 'false' });
        holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
        document.body.appendChild(holder);
      }
      var cut = recipe(w, h, r);
      var id = 'ss2-glass-' + (++count);
      var f = node('filter', { id: id, x: '0', y: '0', width: w, height: h, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, holder);
      // A cleared piece: "dark@0.68" is dark glass that leaves white at .68. It blurs less too, so it reads as clear.
      // "dark@1~0.5" is clear glass half frosted: lettering in the photo crosses its words. See level().
      var clear = parseFloat(tone.split('@')[1]) || 0;
      var frost = parseFloat(tone.split('~')[1]) || 0;
      var shade = tone.split(/[@~]/)[0];
      node('feGaussianBlur', { 'in': 'SourceGraphic', stdDeviation: (clear ? Math.max(.6, cut.soft * .35) : cut.soft) + frost * FROST, edgeMode: 'duplicate', result: 'soft' }, f);
      node('feImage', { href: draw(w, h, r, cut.bezel), x: '0', y: '0', width: w, height: h, preserveAspectRatio: 'none', result: 'map' }, f);
      if (cut.split) {
        // Red bends least and blue most, so the rim shows a faint colour fringe and the centre none.
        [['r', .9, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'], ['g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'], ['b', 1.1, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']].forEach(function (c) {
          node('feDisplacementMap', { 'in': 'soft', in2: 'map', scale: Math.round(cut.bend * c[1] * 10) / 10, xChannelSelector: 'R', yChannelSelector: 'G', result: 'bent' + c[0] }, f);
          node('feColorMatrix', { 'in': 'bent' + c[0], type: 'matrix', values: c[2], result: c[0] }, f);
        });
        node('feComposite', { 'in': 'r', in2: 'g', operator: 'arithmetic', k2: '1', k3: '1', result: 'rg' }, f);
        node('feComposite', { 'in': 'rg', in2: 'b', operator: 'arithmetic', k2: '1', k3: '1', result: 'bent' }, f);
      } else {
        node('feDisplacementMap', { 'in': 'soft', in2: 'map', scale: cut.bend, xChannelSelector: 'R', yChannelSelector: 'G', result: 'bent' }, f);
      }
      node('feColorMatrix', { 'in': 'bent', type: 'saturate', values: /^dark/.test(tone) ? '1.5' : '1.7', result: 'rich' }, f);
      var curve = node('feComponentTransfer', { 'in': 'rich' }, f);
      ['R', 'G', 'B'].forEach(function (c) { node('feFunc' + c, { type: 'table', tableValues: clear ? '0.02 ' + clear : TONE[shade] }, curve); });
      entry = filters[key] = { id: id, el: f, uses: 1, key: key };
      return entry;
    }
    function letGo(entry) {
      if (!entry || --entry.uses > 0) return;
      delete filters[entry.key];
      if (entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
    }

    // The part of a box that is on the screen, or nothing when less than a sliver is.
    function onScreen(box) {
      var root = document.documentElement;
      var wide = Math.min(window.innerWidth || root.clientWidth, root.clientWidth || window.innerWidth);
      var high = Math.min(window.innerHeight || root.clientHeight, root.clientHeight || window.innerHeight);
      var part = { left: Math.max(box.left, 0), top: Math.max(box.top, 0), right: Math.min(box.right, wide), bottom: Math.min(box.bottom, high) };
      return part.right - part.left >= 3 && part.bottom - part.top >= 3 ? part : null;
    }

    // ----- The copy lens -----
    // The one photo under a piece, or nothing. Five points of the piece must all lie on the same photo, with nothing
    // painted between the two, and the photo must be whole: loaded, fully shown, not masked, not turned.
    function under(el, box, reading) {
      var found = null;
      var spots = [[.5, .5], [.1, .22], [.9, .22], [.1, .78], [.9, .78]];
      // A browser answers for points on the screen only. To read a photo's brightness, the points move onto the
      // part of the piece that is on the screen. A piece is then settled as its first sliver scrolls in, and its
      // words do not change colour under the shopper's eyes.
      var seen = reading ? onScreen(box) : null;
      if (reading && !seen) return null;
      for (var i = 0; i < spots.length; i++) {
        var x = box.left + box.width * spots[i][0];
        var y = box.top + box.height * spots[i][1];
        if (seen) {
          x = Math.min(seen.right - 1, Math.max(seen.left + 1, x));
          y = Math.min(seen.bottom - 1, Math.max(seen.top + 1, y));
        }
        var stack = document.elementsFromPoint(x, y);
        var hit = null;
        // What lies over the piece, a bar that sticks to the screen's edge, hides nothing of the photo under it.
        var from = 0;
        if (reading) for (var k = 0; k < stack.length; k++) if (stack[k] === el || el.contains(stack[k])) { from = k; break; }
        for (var j = from; j < stack.length; j++) {
          var n = stack[j];
          if (n === el || el.contains(n)) continue;
          var look = getComputedStyle(n);
          // A slide that has faded out, a chip that is hidden for now: nothing of it is drawn.
          if (parseFloat(look.opacity) < .02) continue;
          // Nor is anything inside a slide that has faded out.
          if (n.checkVisibility && !n.checkVisibility({ checkOpacity: true })) continue;
          if (n.tagName === 'IMG') { hit = n; break; }
          // The before and after photos let a drag through to their frame, so a point never lands on them.
          // The bar says which of the two shows here.
          if (n.hasAttribute('data-ss2-st-compare')) {
            var frame = n.getBoundingClientRect();
            var bar = parseFloat(n.style.getPropertyValue('--ss2-st-at')) || 50;
            var was = n.querySelector('.ss2-st-compare__was .ss2-st-compare__img');
            var now = [].slice.call(n.querySelectorAll('.ss2-st-compare__img')).filter(function (img) { return img !== was; })[0];
            hit = (x - frame.left) / (frame.width || 1) * 100 < bar ? was : now;
            break;
          }
          if (/^(VIDEO|CANVAS|IFRAME|svg|OBJECT)$/.test(n.tagName)) return null;
          if (look.backgroundImage !== 'none' || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(look.backgroundColor)) return null;
        }
        if (!hit || (found && hit !== found)) return null;
        found = hit;
      }
      if (!found.complete || !found.naturalWidth) return null;
      var steps = 0;
      for (var up = found; up && up.nodeType === 1 && up !== document.documentElement; up = up.parentNode) {
        var style = getComputedStyle(up);
        // To read a photo's brightness it need not be fully shown yet: a section still arriving counts.
        // A slide that has faded out does not. Slides fade on the photo or its frame.
        if (reading) {
          if (steps++ < 2 && parseFloat(style.opacity) < .5) return null;
          continue;
        }
        if (parseFloat(style.opacity) < .99) return null;
        if ((style.maskImage || style.webkitMaskImage || 'none') !== 'none') return null;
        // A veil that has finished opening cuts nothing away.
        if (!/^(none|inset\(0(px)?( round [^)]*)?\))$/.test(style.clipPath || 'none')) return null;
      }
      return found;
    }
    // Where the whole photo lies on the screen, the part its frame cuts away too. A browser may count a photo's own
    // pixels in more than one way, so the copy is placed by its size on the screen and never by a cut of the file.
    function placed(img) {
      var box = img.getBoundingClientRect();
      var style = getComputedStyle(img);
      var w = img.offsetWidth;
      var h = img.offsetHeight;
      if (!w || !h) return null;
      var kx = box.width / w;
      var ky = box.height / h;
      // A turned or squeezed photo has a box this sum cannot follow.
      if (Math.abs(kx - ky) > .012) return null;
      var at = /^([\d.]+)% ([\d.]+)%$/.exec(style.objectPosition || '50% 50%');
      if (!at) return null;
      var nw = img.naturalWidth;
      var nh = img.naturalHeight;
      var fit = style.objectFit;
      var sx = w / nw;
      var sy = h / nh;
      if (fit === 'cover') sx = sy = Math.max(sx, sy);
      else if (fit === 'contain') sx = sy = Math.min(sx, sy);
      else if (fit !== 'fill') return null;
      return {
        left: box.left + (w - nw * sx) * (parseFloat(at[1]) / 100) * kx,
        top: box.top + (h - nh * sy) * (parseFloat(at[2]) / 100) * ky,
        width: nw * sx * kx,
        height: nh * sy * ky
      };
    }
    function round(pen, x, y, w, h, r) {
      r = Math.max(0, Math.min(r, w / 2, h / 2));
      pen.moveTo(x + r, y);
      pen.lineTo(x + w - r, y);
      pen.arcTo(x + w, y, x + w, y + r, r);
      pen.lineTo(x + w, y + h - r);
      pen.arcTo(x + w, y + h, x + w - r, y + h, r);
      pen.lineTo(x + r, y + h);
      pen.arcTo(x, y + h, x, y + h - r, r);
      pen.lineTo(x, y + r);
      pen.arcTo(x, y, x + r, y, r);
      pen.closePath();
    }
    // Draws the rim. Each ring of the bezel shows the photo a little further in than it lies, the same bend the
    // drawn filter makes, most at the edge and none where the bezel meets the flat top. The canvas takes the
    // piece's own blur and dimming, so rim and centre match.
    function copyDraw(el, state, box, spot) {
      var w = state.w;
      var h = state.h;
      var cut = recipe(w, h, state.r);
      var pad = state.pad;
      var canvas = state.canvas;
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var cw = Math.round((w + pad * 2) * ratio);
      var ch = Math.round((h + pad * 2) * ratio);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      var pen = canvas.getContext('2d');
      pen.setTransform(ratio, 0, 0, ratio, pad * ratio, pad * ratio);
      pen.clearRect(-pad, -pad, w + pad * 2, h + pad * 2);
      var hw = w / 2;
      var hh = h / 2;
      // A ring a pixel wide, so the bend reads as one curve even before the blur.
      var rings = Math.max(4, Math.min(26, Math.round(cut.bezel)));
      // The whole photo, placed from the piece's centre.
      var atX = spot.left - box.left - hw;
      var atY = spot.top - box.top - hh;
      for (var i = 0; i < rings; i++) {
        var outer = i ? cut.bezel * i / rings : -pad;
        var inner = cut.bezel * (i + 1) / rings;
        var bend = BEND[Math.round(Math.min(Math.max((i + .5) / rings, 0), 1) * 127)] * cut.bend / 2;
        var fx = Math.max(.25, (hw - bend) / hw);
        var fy = Math.max(.25, (hh - bend) / hh);
        pen.save();
        pen.beginPath();
        round(pen, outer, outer, w - outer * 2, h - outer * 2, state.r - Math.max(outer, 0));
        round(pen, inner, inner, w - inner * 2, h - inner * 2, state.r - inner);
        pen.clip('evenodd');
        pen.translate(hw, hh);
        pen.scale(1 / fx, 1 / fy);
        pen.drawImage(state.img, atX, atY, spot.width, spot.height);
        pen.restore();
      }
      // The glass's own tint lies under the canvas, so the rim gets it here.
      // As deep as the glass's own, so words that reach the rim read as well there. Under ink words it is the wash.
      var clear = el.__ss2clear || {};
      var deep = state.mark ? .39 : Math.max(.16, (1 - (clear.step || STEPS[0])) / .945);
      pen.fillStyle = clear.wash ? 'rgba(255, 255, 255, ' + clear.wash + ')' : 'rgba(14, 14, 13, ' + deep.toFixed(3) + ')';
      pen.beginPath();
      round(pen, -pad, -pad, w + pad * 2, h + pad * 2, state.r + pad);
      round(pen, cut.bezel, cut.bezel, w - cut.bezel * 2, h - cut.bezel * 2, state.r - cut.bezel);
      pen.fill('evenodd');
    }
    function copyDrop(el) {
      var state = el.__ss2copy;
      if (!state) return;
      if (state.canvas.parentNode) state.canvas.parentNode.removeChild(state.canvas);
      el.__ss2copy = null;
      el.removeAttribute('data-ss2-lens-copy');
    }
    // Finds the photo once, then redraws only when photo and piece have moved against each other.
    function copyFit(el, box) {
      var w = el.offsetWidth;
      var h = el.offsetHeight;
      var state = el.__ss2copy;
      var pale = el.classList.contains('ss2-st-glass--pale');
      // A piece mid-way through a grow or a turn waits for the next pass.
      var steady = w && h && Math.abs(box.width - w) < 1 && Math.abs(box.height - h) < 1;
      if (pale || !w || !h || !lensFits(w, h)) return copyDrop(el);
      if (!steady) return;
      // A video that starts, a slide that turns: what lies under a piece can change. It is asked again now and then.
      if (state && (!document.contains(state.img) || state.src !== (state.img.currentSrc || state.img.src) || (el.__ss2copyCheck && under(el, box) !== state.img))) {
        copyDrop(el);
        el.__ss2copyAsk = 0;
        state = null;
      }
      el.__ss2copyCheck = false;
      if (!state) {
        // Asked four times a second at most while the section arrives, then left alone.
        var now = Date.now();
        if ((el.__ss2copyAsk || 0) > 40 || now - (el.__ss2copyAt || 0) < 240) return;
        el.__ss2copyAt = now;
        el.__ss2copyAsk = (el.__ss2copyAsk || 0) + 1;
        var img = under(el, box);
        if (!img) return;
        var canvas = document.createElement('canvas');
        canvas.className = 'ss2-st-lens';
        canvas.setAttribute('aria-hidden', 'true');
        state = el.__ss2copy = { img: img, src: img.currentSrc || img.src, canvas: canvas, key: '' };
        el.insertBefore(canvas, el.firstChild);
        el.setAttribute('data-ss2-lens-copy', '');
      }
      var spot = placed(state.img);
      if (!spot) return copyDrop(el);
      var r = corner(el, w, h);
      var key = [w, h, r, Math.round((box.left - spot.left) * 2), Math.round((box.top - spot.top) * 2), Math.round(spot.width * 2), Math.round(spot.height * 2), el.__ss2clear ? el.__ss2clear.step + (el.__ss2clear.wash || 0) + '~' + (el.__ss2clear.frost || 0) : 0].join(' ');
      if (key === state.key) return;
      state.key = key;
      state.w = w;
      state.h = h;
      state.r = r;
      state.mark = !/\S/.test(el.textContent);
      // The canvas takes the same blur and dimming the piece gives its backdrop, and reaches past the edge by
      // twice the blur so the blur has photo to draw from. It is cut back to the piece's own shape.
      var look = getComputedStyle(el);
      var through = look.backdropFilter || look.webkitBackdropFilter || 'none';
      var blur = /blur\(([\d.]+)px\)/.exec(through);
      state.pad = Math.ceil((blur ? parseFloat(blur[1]) : 0) * 2) + 1;
      var style = state.canvas.style;
      style.left = style.top = -state.pad + 'px';
      style.width = w + state.pad * 2 + 'px';
      style.height = h + state.pad * 2 + 'px';
      style.filter = through === 'none' ? '' : through;
      style.clipPath = 'inset(' + state.pad + 'px round ' + r + 'px)';
      try { copyDraw(el, state, box, spot); } catch (error) { copyDrop(el); el.__ss2copyAsk = 99; }
    }

    // ----- Clear glass -----
    // A small copy of a photo we can read pixel by pixel. A photo from another host is asked for once more, with
    // leave to read it. A host that says no leaves the piece on its safe dimming.
    var probes = {};
    function probe(img) {
      var src = img.currentSrc || img.src;
      var entry = probes[src];
      if (entry) return entry.px ? entry : null;
      entry = probes[src] = { px: null };
      function read(from) {
        var w = Math.min(96, from.naturalWidth);
        var h = Math.max(1, Math.round(w * from.naturalHeight / from.naturalWidth));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var pen = canvas.getContext('2d');
        pen.drawImage(from, 0, 0, w, h);
        entry.px = pen.getImageData(0, 0, w, h).data;
        entry.w = w;
        entry.h = h;
        entry.from = from;
      }
      try { read(img); } catch (error) {
        var again = new Image();
        again.crossOrigin = 'anonymous';
        again.onload = function () { try { read(again); ask(true); } catch (denied) { entry.px = null; } };
        again.src = src;
      }
      return entry.px ? entry : null;
    }
    // Where the words and marks of a piece lie on the screen, line by line.
    function words(el) {
      var rects = [];
      var walker = document.createTreeWalker(el, 4, null);
      var range = document.createRange();
      var text;
      while ((text = walker.nextNode())) {
        if (!/\S/.test(text.nodeValue)) continue;
        range.selectNodeContents(text);
        var lines = range.getClientRects();
        for (var i = 0; i < lines.length; i++) if (lines[i].width > 1 && lines[i].height > 1) rects.push(lines[i]);
      }
      [].slice.call(el.querySelectorAll('svg')).forEach(function (mark) { rects.push(mark.getBoundingClientRect()); });
      return rects;
    }
    // How light the glass may stay: the photo under the words, at its bright end, must leave white words 4.5:1.
    // The bright end is the level 92% of the pixels under the words stay below. A glint smaller than that is left
    // to the soft shadow the words carry.
    var LIN = [];
    for (var shade = 0; shade < 256; shade++) LIN[shade] = shade / 255 <= .04045 ? shade / 255 / 12.92 : Math.pow((shade / 255 + .055) / 1.055, 2.4);
    // How light each sample is: brightness the way contrast is counted (a red and a green of one number are not
    // as bright), then back to the grey a screen would store for it.
    function lights(shot) {
      var light = new Float32Array(shot.w * shot.h);
      for (var i = 0; i < light.length; i++) {
        var lum = LIN[shot.px[i * 4]] * .2126 + LIN[shot.px[i * 4 + 1]] * .7152 + LIN[shot.px[i * 4 + 2]] * .0722;
        light[i] = lum <= .0031308 ? lum * 12.92 : 1.055 * Math.pow(lum, 1 / 2.4) - .055;
      }
      return light;
    }
    // The same samples as frosted glass shows them: each the mean of its neighbours, r samples to every side.
    function soften(light, w, h, r) {
      if (r < 1) return light;
      var pass = function (from, across, along, step, stride) {
        var to = new Float32Array(from.length);
        for (var a = 0; a < across; a++) {
          var sum = 0;
          var n = 0;
          for (var k = 0; k <= Math.min(r, along - 1); k++) { sum += from[a * stride + k * step]; n++; }
          for (var i = 0; i < along; i++) {
            to[a * stride + i * step] = sum / n;
            if (i + r + 1 < along) { sum += from[a * stride + (i + r + 1) * step]; n++; }
            if (i - r >= 0) { sum -= from[a * stride + (i - r) * step]; n--; }
          }
        }
        return to;
      };
      return pass(pass(light, h, w, 1, w), w, h, w, 1);
    }
    function level(el, box, shot, spot) {
      var light = shot.light || (shot.light = lights(shot));
      var bins = [];
      var total = 0;
      for (var b = 0; b <= 32; b++) bins[b] = 0;
      // Each line is read on its own as well. Lettering in the photo may cross one line and miss the rest: there
      // it is a few pixels of the whole, and all that the shopper sees behind that line.
      var lines = [];
      var busy = 0;
      var loud = 0;
      words(el).forEach(function (rect) {
        var x0 = Math.max(box.left, rect.left - 3);
        var x1 = Math.min(box.right, rect.right + 3);
        var y0 = Math.max(box.top, rect.top - 3);
        var y1 = Math.min(box.bottom, rect.bottom + 3);
        if (x1 <= x0 || y1 <= y0) return;
        var px0 = Math.max(0, Math.min(shot.w - 1, Math.floor((x0 - spot.left) / spot.width * shot.w)));
        var px1 = Math.max(px0 + 1, Math.min(shot.w, Math.ceil((x1 - spot.left) / spot.width * shot.w)));
        var py0 = Math.max(0, Math.min(shot.h - 1, Math.floor((y0 - spot.top) / spot.height * shot.h)));
        var py1 = Math.max(py0 + 1, Math.min(shot.h, Math.ceil((y1 - spot.top) / spot.height * shot.h)));
        // Swings of light along the line. One hard edge is one swing. Lettering is many.
        var hops = 0;
        var jumps = 0;
        for (var y = py0; y < py1; y++) {
          var hop = light[y * shot.w + px0];
          var jump = hop;
          for (var x = px0; x < px1; x++) {
            var at = light[y * shot.w + x];
            bins[Math.min(32, Math.round(at * 32))]++;
            total++;
            if (Math.abs(at - hop) >= .22) { hops++; hop = at; }
            if (Math.abs(at - jump) >= .45) { jumps++; jump = at; }
          }
        }
        busy = Math.max(busy, hops / (py1 - py0));
        loud = Math.max(loud, jumps / (py1 - py0));
        lines.push([px0, px1, py0, py1]);
      });
      if (!total) return { step: STEPS[0], wash: 0, frost: 0 };
      var run = 0;
      var bright = 1;
      var dark = -1;
      for (var k = 0; k <= 32; k++) {
        run += bins[k];
        if (dark < 0 && run >= total * .03) dark = k / 32;
        if (run >= total * .92) { bright = k / 32; break; }
      }
      // A twentieth is kept back: the photo may sit a pixel off what was read, and the blur moves light about.
      var most = STEPS[0] / Math.max(bright, .01) * .95;
      var step = STEPS[0];
      STEPS.forEach(function (s) { if (s <= most + .001) step = s; });
      // Frost. Lettering on a pack, a tiled wall: a second pattern behind a line of words makes both hard to read,
      // whatever the contrast. There the glass blurs more, by how many swings cross the busiest line, and what
      // lay behind the words is a soft shape. Dimmed glass presses the photo's range together, so under white
      // words only the big swings count.
      var frosted = function (swings) { return Math.round(Math.max(0, Math.min(1, (swings - 1.5) / 1.5)) * 4) / 4; };
      // Ink. Over a bright photo white words would need the glass dimmed to a dark pill. Ink words need the
      // opposite: the dark end of the photo (the level 3% of the pixels under the words stay below) lifted to
      // 4.5:1 under them, which a thin white wash does. Where that wash is thin, the words turn to ink and the
      // glass stays clear.
      var lift = INK && step < .68 ? Math.max(0, (INK_FLOOR - dark) / (1 - dark)) : 1;
      if (lift > .28) return { step: step, wash: 0, frost: frosted(loud) };
      // The darkest line asks for more, as the frosted glass shows it: half white at most, where ink keeps 4.5:1
      // over pure black.
      var frost = frosted(busy);
      var seen = soften(light, shot.w, shot.h, Math.round(frost * FROST * .85 / (shot.per || spot.width / shot.w)));
      lines.forEach(function (line) {
        var part = [];
        var count = 0;
        for (var l = 0; l <= 32; l++) part[l] = 0;
        for (var y = line[2]; y < line[3]; y++) for (var x = line[0]; x < line[1]; x++) { part[Math.min(32, Math.round(seen[y * shot.w + x] * 32))]++; count++; }
        var sum = 0;
        for (var d = 0; d <= 32; d++) {
          sum += part[d];
          if (sum >= count * .03) { lift = Math.max(lift, Math.min(.5, (INK_FLOOR - d / 32) / (1 - d / 32))); break; }
        }
      });
      return { step: 1, wash: Math.max(.08, Math.ceil(lift * 25) / 25), frost: frost };
    }
    // The part of the photo under a piece, read close: two screen pixels to a sample, so thin lettering shows.
    // The small copy of the whole photo would blur it away.
    function close(shot, box, spot) {
      var from = shot.from;
      var left = Math.max(box.left, spot.left);
      var top = Math.max(box.top, spot.top);
      var wide = Math.min(box.right, spot.left + spot.width) - left;
      var high = Math.min(box.bottom, spot.top + spot.height) - top;
      if (!from || wide < 8 || high < 8) return null;
      var per = Math.max(2, wide / 320, high / 240);
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(wide / per));
      canvas.height = Math.max(1, Math.round(high / per));
      var kx = from.naturalWidth / spot.width;
      var ky = from.naturalHeight / spot.height;
      try {
        var pen = canvas.getContext('2d');
        pen.drawImage(from, (left - spot.left) * kx, (top - spot.top) * ky, wide * kx, high * ky, 0, 0, canvas.width, canvas.height);
        return { px: pen.getImageData(0, 0, canvas.width, canvas.height).data, w: canvas.width, h: canvas.height, per: per, spot: { left: left, top: top, width: wide, height: high } };
      } catch (error) { return null; }
    }
    function clearSet(el, step, wash, frost) {
      var state = el.__ss2clear;
      wash = wash || 0;
      frost = frost || 0;
      if (state.step === step && (state.wash || 0) === wash && (state.frost || 0) === frost) return;
      state.step = step;
      state.wash = wash;
      state.frost = frost;
      if (wash) {
        el.setAttribute('data-ss2-ink', '');
        el.style.setProperty('--g-wash', wash.toFixed(2));
      } else {
        el.removeAttribute('data-ss2-ink');
        el.style.removeProperty('--g-wash');
      }
      if (step > STEPS[0]) {
        el.setAttribute('data-ss2-clear', wash ? 'ink' : Math.round(step * 100));
        // Plain glass and the copy lens dim with a tint, as deep as leaves white at the step (the style sheet
        // turns --g-dim into it). Under ink words nothing is dimmed.
        el.style.setProperty('--g-dim', wash ? '1' : Math.min(1, (step - .014) / .74).toFixed(2));
        // Plain glass blurs by --g-blur times this: barely when clear, twice over when frosted.
        el.style.setProperty('--g-soft', (.3 + frost * 1.7).toFixed(2));
      } else {
        el.removeAttribute('data-ss2-clear');
        el.style.removeProperty('--g-dim');
        if (frost) el.style.setProperty('--g-soft', (1 + frost * 1.4).toFixed(2));
        else el.style.removeProperty('--g-soft');
      }
      if (LENS) fit(el);
    }
    function clearDrop(el) {
      var state = el.__ss2clear;
      if (!state) return;
      state.img = null;
      state.key = '';
      clearSet(el, STEPS[0]);
    }
    // Finds the photo under a piece, reads it under the words, and clears the glass as far as they allow.
    // A piece with a mark and no words is clear enough already. A point with a number on it is a mark too, and the
    // photo may slide under it. Pale glass lies on the page, not on a photo.
    function clearFit(el, box) {
      if (el.classList.contains('ss2-st-glass--pale') || el.hasAttribute('aria-pressed') || el.textContent.replace(/\s+/g, '').length < 3) return;
      var w = el.offsetWidth;
      var h = el.offsetHeight;
      if (!w || !h || Math.abs(box.width - w) >= 1 || Math.abs(box.height - h) >= 1) return;
      var state = el.__ss2clear || (el.__ss2clear = { img: null, key: '', step: STEPS[0], asks: 0 });
      // A slide that turns, a video that starts: what lies under a piece can change, and the words must still read.
      // A piece that has scrolled off the screen keeps its look, and is looked at again once it is back.
      var check = el.__ss2clearCheck && !!onScreen(box);
      if (state.img && (!document.contains(state.img) || state.src !== (state.img.currentSrc || state.img.src) || (check && under(el, box, true) !== state.img))) {
        clearDrop(el);
        state.asks = 0;
      }
      if (check) el.__ss2clearCheck = false;
      if (!state.img) {
        // A piece still under the screen's edge waits without using up a look: its first sliver gets one at once.
        if (!onScreen(box)) return;
        var now = Date.now();
        if (state.asks > 40 || now - (state.at || 0) < 240) return;
        state.at = now;
        state.asks++;
        var img = under(el, box, true);
        if (!img) return;
        state.img = img;
        state.src = img.currentSrc || img.src;
      }
      var shot = probe(state.img);
      if (!shot) return;
      var spot = placed(state.img);
      if (!spot) return clearDrop(el);
      var key = [w, h, Math.round((box.left - spot.left) / 4), Math.round((box.top - spot.top) / 4), Math.round(spot.width / 8), Math.round(spot.height / 8)].join(' ');
      if (key === state.key) return;
      state.key = key;
      var near = close(shot, box, spot);
      var found = near ? level(el, box, near, near.spot) : level(el, box, shot, spot);
      clearSet(el, found.step, found.wash, found.frost);
    }

    // The corner as drawn. A round piece says 50%, and a corner can never pass half the short side.
    function corner(el, w, h) {
      var raw = getComputedStyle(el).borderTopLeftRadius || '0';
      var r = parseFloat(raw) || 0;
      if (/%/.test(raw)) r = Math.min(w, h) * r / 100;
      return Math.round(Math.min(r, w / 2, h / 2) * 2) / 2;
    }

    // A piece takes the filter of its size, or drops its lens when it is too big for the screen or hidden.
    function fit(el) {
      var w = el.offsetWidth;
      var h = el.offsetHeight;
      var tone = (el.classList.contains('ss2-st-glass--pale') ? 'pale' : 'dark') + (/\S/.test(el.textContent) ? '' : 'Mark');
      if (el.__ss2clear && el.__ss2clear.step > STEPS[0]) tone += '@' + el.__ss2clear.step;
      if (el.__ss2clear && el.__ss2clear.frost) tone += '~' + el.__ss2clear.frost;
      var had = el.__ss2glass;
      if (!w || !h || !lensFits(w, h)) {
        if (had) {
          letGo(had);
          el.__ss2glass = null;
          el.removeAttribute('data-ss2-lens');
          el.style.removeProperty('--ss2-lens');
        }
        return;
      }
      var r = corner(el, w, h);
      if (had && had.key === w + 'x' + h + 'r' + r + tone) return;
      var entry = filterFor(w, h, r, tone);
      letGo(had);
      el.__ss2glass = entry;
      el.style.setProperty('--ss2-lens', 'url(#' + entry.id + ')');
      el.setAttribute('data-ss2-lens', '');
    }

    // Light. The rim's bright arc faces the light: the pointer where there is one, the upper left where there is not.
    // On a touch screen the light swings a little as a piece moves up the screen, as if the phone were tilted.
    function aim(el, box, height) {
      var cx = box.left + box.width / 2;
      var cy = box.top + box.height / 2;
      var lx;
      var ly;
      if (pointerX >= 0) {
        lx = pointerX - cx;
        ly = pointerY - cy;
      } else {
        lx = -1;
        ly = -1.1 + (cy / height - .5) * 1.4;
      }
      var len = Math.sqrt(lx * lx + ly * ly) || 1;
      lx /= len;
      ly /= len;
      // A new angle repaints the rim and the shadows. Steps of a few degrees look smooth and save most repaints.
      var aimed = Math.round(Math.atan2(lx, -ly) * 180 / Math.PI / (pointerX >= 0 ? 1 : 4)) * (pointerX >= 0 ? 1 : 4);
      if (aimed === el.__ss2ga && pointerX < 0 && (el.__ss2gaNow === undefined || el.__ss2gaNow === aimed)) return;
      el.__ss2ga = aimed;
      // The light turns towards where it is aimed at an unhurried pace: a pointer that crosses a piece would
      // otherwise whip the rim half-way round in a frame or two. A quarter turn takes about a second.
      var angle = aimed;
      if (typeof el.__ss2gaNow === 'number') {
        var gap = ((aimed - el.__ss2gaNow) % 360 + 540) % 360 - 180;
        var dt = Math.min(.1, Math.max(.004, (stamp - (el.__ss2gaAt || stamp)) / 1000 || .016));
        var step = Math.max(-TURN * dt, Math.min(TURN * dt, gap * (1 - Math.exp(-dt * 5))));
        angle = Math.abs(gap) < .4 ? aimed : el.__ss2gaNow + step;
        if (angle !== aimed) turning = true;
      }
      el.__ss2gaNow = angle;
      el.__ss2gaAt = stamp;
      angle = Math.round(angle * 2) / 2;
      lx = Math.sin(angle * Math.PI / 180);
      ly = -Math.cos(angle * Math.PI / 180);
      el.style.setProperty('--ss2-ga', angle + 'deg');
      el.style.setProperty('--ss2-gx', lx.toFixed(3));
      el.style.setProperty('--ss2-gy', ly.toFixed(3));
      if (pointerX >= 0) {
        el.style.setProperty('--ss2-hx', (pointerX - box.left).toFixed(0) + 'px');
        el.style.setProperty('--ss2-hy', (pointerY - box.top).toFixed(0) + 'px');
      }
    }
    // Degrees a second, at most, that the light on a rim turns.
    var TURN = 110;
    var turning = false;
    var stamp = 0;
    // One pass a frame, every box read before any is written.
    function light() {
      queued = false;
      var height = window.innerHeight || 800;
      var boxes = shown.map(function (el) { return el.getBoundingClientRect(); });
      turning = false;
      stamp = Date.now();
      if (!STILL) shown.forEach(function (el, i) { aim(el, boxes[i], height); });
      // A light still on its way round gets the next frame too.
      if (turning) ask();
      // A scroll moves a piece and its photo together, so a piece that has its photo has nothing to do then.
      // Only a pass asked for by a resize, a new photo, a click or the slow beat looks at every piece again.
      var all = deep;
      deep = false;
      shown.forEach(function (el, i) {
        if (!all && !seeks(el)) return;
        try { clearFit(el, boxes[i]); } catch (error) { clearDrop(el); if (el.__ss2clear) el.__ss2clear.asks = 99; }
        if (COPY) try { copyFit(el, boxes[i]); } catch (error) { copyDrop(el); el.__ss2copyAsk = 99; }
      });
    }
    // A piece that is still looking for the photo under it.
    function seeks(el) {
      if (COPY && !el.__ss2copy && (el.__ss2copyAsk || 0) <= 40 && !el.classList.contains('ss2-st-glass--pale')) return true;
      return !!el.__ss2clear && !el.__ss2clear.img && el.__ss2clear.asks <= 40;
    }
    var deep = true;
    function ask(whole) {
      if (whole === true) deep = true;
      if (queued || !shown.length) return;
      queued = true;
      (window.requestAnimationFrame || setTimeout)(light);
    }

    function start(scope) {
      if (STILL) document.documentElement.setAttribute('data-ss2-glass-still', '');
      if (LENS && !sizer) {
        sizer = new ResizeObserver(function (entries) {
          entries.forEach(function (entry) { try { fit(entry.target); } catch (error) { setTimeout(function () { throw error; }, 0); } });
        });
      }
      if (!seer && 'IntersectionObserver' in window) {
        seer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            var at = shown.indexOf(entry.target);
            if (entry.isIntersecting && at < 0) shown.push(entry.target);
            if (!entry.isIntersecting && at >= 0) shown.splice(at, 1);
          });
          ask(true);
        }, { rootMargin: '80px 0px' });
        window.addEventListener('pointermove', function (event) {
          if (event.pointerType === 'touch') return;
          pointerX = event.clientX;
          pointerY = event.clientY;
          ask();
        }, { passive: true });
        window.addEventListener('scroll', ask, SCROLL);
        window.addEventListener('resize', function () { ask(true); }, { passive: true });
        // A photo that arrives late gives every piece that gave up on it a fresh start.
        document.addEventListener('load', function (event) {
          if (!event.target || event.target.tagName !== 'IMG') return;
          shown.forEach(function (el) {
            if (!el.__ss2copy) el.__ss2copyAsk = 0;
            if (el.__ss2clear && !el.__ss2clear.img) el.__ss2clear.asks = 0;
          });
          ask(true);
        }, true);
        var again = function () {
          shown.forEach(function (el) {
            if (el.__ss2copy) el.__ss2copyCheck = true;
            if (el.__ss2clear && el.__ss2clear.img) el.__ss2clearCheck = true;
          });
          ask(true);
        };
        var beat = 0;
        setInterval(function () {
          if (!shown.length || document.hidden) return;
          if (++beat % 3 === 0) again();
          else if (shown.some(function (el) { return (COPY && !el.__ss2copy && (el.__ss2copyAsk || 0) <= 40) || (el.__ss2clear && !el.__ss2clear.img && el.__ss2clear.asks <= 40); })) ask();
        }, 700);
        // A click can turn a slide or open a leaf. While that moves, the page is left to draw: a piece in the
        // clicked section whose photo is no longer under it goes back to the safe tint at once, every box read
        // before any is written. The full look waits until the motion is over.
        var quick = function (home) {
          shown.filter(function (el) { return el.__ss2clear && el.__ss2clear.img && (!home || home.contains(el)); })
            .map(function (el) { return [el, under(el, el.getBoundingClientRect(), true)]; })
            .forEach(function (pair) {
              if (pair[1] === pair[0].__ss2clear.img) return;
              clearDrop(pair[0]);
              pair[0].__ss2clear.asks = 0;
            });
        };
        document.addEventListener('click', function (event) {
          var home = event.target && event.target.closest ? event.target.closest('.ss2-section, .shopify-section') : null;
          setTimeout(function () { try { quick(home); } catch (error) {} }, 80);
          setTimeout(again, 950);
        }, true);
        // A photo that has just come to rest after a zoom or a slide lies somewhere new under its glass.
        var rested = 0;
        document.addEventListener('transitionend', function (event) {
          var moved = event.target;
          if (rested || !moved || !moved.contains || !shown.some(function (el) { return el.__ss2clear && el.__ss2clear.img && moved.contains(el.__ss2clear.img); })) return;
          rested = setTimeout(function () { rested = 0; ask(true); }, 60);
        }, true);
        document.addEventListener('play', function () { setTimeout(again, 80); }, true);
      }
      // Two screens before a piece shows, it asks for a copy it can read of the photos under it. Its look is then
      // settled as it comes into view, and the words do not change colour under the shopper's eyes.
      if (!scout && 'IntersectionObserver' in window) {
        scout = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            scout.unobserve(entry.target);
            try { warm(entry.target); } catch (error) {}
          });
        }, { rootMargin: '200% 0px' });
      }
      [].slice.call((scope || document).querySelectorAll(SELECTOR)).forEach(function (el) {
        if (el.__ss2glassOn) return;
        el.__ss2glassOn = true;
        pieces.push(el);
        if (sizer) sizer.observe(el);
        if (seer) seer.observe(el);
        if (scout) scout.observe(el);
      });
    }
    var scout = null;
    function warm(el) {
      if (el.classList.contains('ss2-st-glass--pale') || el.textContent.replace(/\s+/g, '').length < 3) return;
      var box = el.getBoundingClientRect();
      var x = box.left + box.width / 2;
      var y = box.top + box.height / 2;
      [].slice.call((el.closest('.ss2') || document).querySelectorAll('img')).forEach(function (img) {
        var at = img.getBoundingClientRect();
        if (x < at.left || x > at.right || y < at.top || y > at.bottom) return;
        if (img.complete && img.naturalWidth) probe(img);
        else img.addEventListener('load', function () { probe(img); }, { once: true });
      });
    }

    // The theme editor takes sections away. Their pieces stop being watched and give back their filters.
    function prune(leaving) {
      pieces = pieces.filter(function (el) {
        if (document.contains(el) && !(leaving && leaving.contains(el))) return true;
        if (sizer) sizer.unobserve(el);
        if (seer) seer.unobserve(el);
        if (scout) scout.unobserve(el);
        var at = shown.indexOf(el);
        if (at >= 0) shown.splice(at, 1);
        letGo(el.__ss2glass);
        el.__ss2glass = null;
        el.__ss2glassOn = false;
        copyDrop(el);
        el.__ss2copyAsk = 0;
        return false;
      });
    }

    return { start: start, prune: prune, copies: COPY, pieces: SELECTOR };
  })();

  // The theme editor takes sections away and draws them again. What has left the page, or is about to, is let go.
  function prune(leaving) {
    function stays(el) { return document.contains(el) && !(leaving && leaving.contains(el)); }
    watched = watched.filter(function (el) {
      if (stays(el)) return true;
      watcher.unobserve(el);
      return false;
    });
    stages = stages.filter(function (stage) { return stays(stage.box); });
    scenes = scenes.filter(stays);
    sets = sets.filter(stays);
    glass.prune(leaving);
    room();
  }

  function init(scope) {
    scope = scope || document;
    prune();
    try { heed(); } catch (error) { later(error); }
    try { glass.start(scope); } catch (error) { later(error); }
    // Every section heading on the page rises, the dressed sections' too.
    start('.ss2-st-h, .ss2-h2', scope, 'rise', rise);
    start('.ss2-st-tabs', scope, 'tabs', tabs);
    // Measures are read before a count sets its figures to nought.
    start('[data-ss2-st-measure]', scope, 'measure', measure);
    start('.ss2-st-plus', scope, 'plus', plus);
    start('[data-ss2-st-stage]', scope, 'stage', stage);
    start('[data-ss2-st-compare]', scope, 'compare', compare);
    start('[data-ss2-st-panes]', scope, 'panes', panes);
    start('[data-ss2-st-fan]', scope, 'fan', fan);
    // Every button that adds to the cart from outside the buy box, and the closing offer's rows.
    start('[data-ss2-relay], [data-ss2-offers]', scope, 'add', add);
    room();
    if (calm()) return;
    start(SECTIONS, scope, 'away', away);
    start('[data-ss2-st-num]', scope, 'count', count);
    // Where the rim of a glass piece is a copy of the photo under it, that photo holds still: a photo that
    // pushed in with the scroll would slide out from under its own rim, and the glass would blur anew every frame.
    start('[data-ss2-st-scene]', scope, 'scene', function (el) { if (!(glass.copies && el.querySelector(glass.pieces))) scenes.push(el); });
    start('.ss2-st-set', scope, 'set', function (el) { home(el); sets.push(el); });
    travel();
  }

  window.addEventListener('scroll', onMove, SCROLL);
  window.addEventListener('resize', function () { onMove(); settle(); });
  window.addEventListener('pointermove', onPointer, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);

  // The editor draws a section again and starts ss2.js on it. The studio's motion starts with it, even when ss2.js breaks.
  var base = window.ss2Init;
  window.ss2Init = function (scope) {
    try { if (base) base(scope); } finally { init(scope); }
  };
  window.ss2stInit = init;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(document); });
  else init(document);
  // The theme editor swaps sections in and out.
  document.addEventListener('shopify:section:load', function (event) { init(event.target); });
  document.addEventListener('shopify:section:unload', function (event) { prune(event.target); });
  // A block picked in the editor's sidebar opens on the page, as if the merchant had pressed it, and its turns end.
  document.addEventListener('shopify:block:select', function (event) {
    var block = event.target;
    if (!block || !block.getAttribute) return;
    // A colour's swatch is ss2.js's own. A press shows it.
    if (block.hasAttribute('data-ss2-swatch')) {
      if (block.getAttribute('aria-checked') !== 'true') block.click();
      return;
    }
    for (var box = block; box && box !== document; box = box.parentNode) {
      if (box.__ss2stPick) return box.__ss2stPick(block);
    }
  });
})();
