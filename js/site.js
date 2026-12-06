(function () {
  'use strict';
  var M = window.MENU;
  var FORM_TO = 'https://formsubmit.co/ajax/shopjustasyp@gmail.com';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var Mo = window.Motion || null;
  var motion = !!(Mo && !still);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var group = {}; M.groups.forEach(function (g) { group[g.id] = g; });
  var byId = {}; M.items.forEach(function (it) { it.price = group[it.group].price; byId[it.id] = it; });
  var pic = function (id, w) { return 'img/p/' + id + '-' + (w || 480) + '.webp'; };

  /* ---------- order (kept in this browser) ---------- */
  var bag = {};
  try { bag = JSON.parse(localStorage.getItem('jsyp-bag') || '{}') || {}; } catch (e) { bag = {}; }
  Object.keys(bag).forEach(function (k) { if (!byId[k]) delete bag[k]; });
  function save() { try { localStorage.setItem('jsyp-bag', JSON.stringify(bag)); } catch (e) {} }
  function count() { return Object.keys(bag).reduce(function (n, k) { return n + bag[k]; }, 0); }
  function sum() { return Object.keys(bag).reduce(function (n, k) { return n + bag[k] * byId[k].price; }, 0); }

  /* ---------- menu ---------- */
  var tabs = $('.tabs'), grid = $('#grid'), current = 'all';
  tabs.innerHTML = [{ id: 'all', name: 'Everything' }].concat(M.groups).map(function (g) {
    return '<button class="tab" role="tab" type="button" data-g="' + g.id + '" aria-selected="' + (g.id === 'all') + '">' +
      esc(g.name) + (g.price ? '<small>' + money(g.price) + '</small>' : '') + '</button>';
  }).join('');

  function drawGrid() {
    var list = M.items.filter(function (it) { return current === 'all' || it.group === current; });
    grid.innerHTML = list.map(function (it) {
      return '<article class="item" data-id="' + it.id + '">' +
        '<button class="item-open" type="button" aria-label="' + esc(it.name) + ', ' + money(it.price) + '. See details">' +
        '<div class="item-pic"><img src="' + pic(it.id) + '" alt="" loading="lazy" width="480" height="480"></div>' +
        '<h3>' + esc(it.name) + '</h3><span class="price">' + money(it.price) + '</span></button>' +
        '<button class="item-add" type="button" aria-label="Add one ' + esc(it.name) + ' to your order">+</button></article>';
    }).join('');
    if (motion) Mo.animate($$('.item', grid), { opacity: [0, 1], transform: ['translateY(18px)', 'none'] }, { duration: .45, delay: Mo.stagger(.035), easing: [.2, .8, .2, 1] });
  }
  tabs.addEventListener('click', function (e) {
    var t = e.target.closest('.tab'); if (!t) return;
    current = t.dataset.g;
    $$('.tab', tabs).forEach(function (b) { b.setAttribute('aria-selected', b === t); });
    drawGrid();
  });
  grid.addEventListener('click', function (e) {
    var card = e.target.closest('.item'); if (!card) return;
    var id = card.dataset.id;
    if (e.target.closest('.item-add')) { add(id, 1, e.target.closest('.item-add')); return; }
    if (e.target.closest('.item-open')) openSheet(id);
  });
  drawGrid();

  /* ---------- product sheet ---------- */
  var sheet = $('#sheet'), sq = 1, sid = null;
  function openSheet(id) {
    var it = byId[id]; sid = id; sq = 1;
    var img = $('.sheet-img', sheet); img.src = pic(id, 960); img.alt = it.name;
    $('#sheet-name').textContent = it.name;
    $('.sheet-note', sheet).textContent = it.note;
    $('.sheet output', sheet).textContent = sq;
    $('.sheet .add').textContent = 'Add for ' + money(it.price);
    sheet.showModal();
    if (motion) {
      var wide = innerWidth >= 720;
      Mo.animate(sheet, { transform: [wide ? 'translateY(24px) scale(.96)' : 'translateY(100%)', 'none'], opacity: [wide ? 0 : 1, 1] }, { type: 'spring', stiffness: 380, damping: 34 });
      Mo.animate(img, { transform: ['scale(1.12)', 'scale(1)'] }, { duration: .7, easing: [.2, .8, .2, 1] });
    }
  }
  sheet.addEventListener('click', function (e) {
    if (e.target === sheet) { closeDialog(sheet); return; }
    var q = e.target.closest('[data-q]');
    if (q) { sq = Math.max(1, Math.min(24, sq + +q.dataset.q)); $('.sheet output', sheet).textContent = sq; $('.sheet .add').textContent = 'Add ' + sq + ' for ' + money(sq * byId[sid].price); }
    if (e.target.closest('.add')) { add(sid, sq, e.target.closest('.add')); closeDialog(sheet); }
  });

  function closeDialog(d) {
    if (!d.open) return;
    if (!motion) { d.close(); return; }
    var side = d === drawer;
    Mo.animate(d, { transform: side ? 'translateX(100%)' : (innerWidth >= 720 ? 'scale(.96)' : 'translateY(100%)'), opacity: side || innerWidth < 720 ? 1 : 0 }, { duration: .25, easing: [.4, 0, 1, 1] })
      .then(function () { d.close(); d.style.transform = ''; d.style.opacity = ''; });
  }
  $$('dialog').forEach(function (d) {
    d.addEventListener('cancel', function (e) { e.preventDefault(); closeDialog(d); });
    $$('form[method="dialog"] button', d).forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); closeDialog(d); }); });
  });

  /* ---------- add to order, with the dot flying to the bag ---------- */
  var bagBtn = $('.bag-btn'), bagN = $('.bag-n');
  function add(id, n, from) {
    bag[id] = (bag[id] || 0) + n; save(); paintCount(true);
    if (!motion || !from) return;
    var a = from.getBoundingClientRect(), b = bagBtn.getBoundingClientRect();
    var dot = document.createElement('i'); dot.className = 'fly'; document.body.appendChild(dot);
    var x0 = a.left + a.width / 2 - 9, y0 = a.top + a.height / 2 - 9, x1 = b.right - 26, y1 = b.top + b.height / 2 - 9;
    var mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 120;
    Mo.animate(dot, {
      transform: ['translate(' + x0 + 'px,' + y0 + 'px) scale(.4)', 'translate(' + mx + 'px,' + my + 'px) scale(1.2)', 'translate(' + x1 + 'px,' + y1 + 'px) scale(.6)']
    }, { duration: .7, easing: [.3, 0, .2, 1] }).then(function () { dot.remove(); });
  }
  function paintCount(bump) {
    bagN.textContent = count();
    bagBtn.setAttribute('aria-label', 'Open your order, ' + count() + ' items');
    if (bump && motion) Mo.animate(bagN, { transform: ['scale(1)', 'scale(1.5)', 'scale(1)'], backgroundColor: ['#15100b', '#cb9c37', '#15100b'] }, { duration: .5, delay: .6 });
  }
  paintCount(false);

  /* ---------- order drawer ---------- */
  var drawer = $('#bag'), lines = $('.lines', drawer), checkout = $('[data-checkout]');
  var stepBag = $('.step-bag', drawer), foot = $('.bag-foot', drawer), back = $('.back', drawer), title = $('#bag-h');
  // two steps: the order itself, then pickup details
  function showStep(which, animate) {
    var toInfo = which === 'info', from = toInfo ? stepBag : checkout, to = toInfo ? checkout : stepBag;
    title.textContent = toInfo ? 'Pickup details' : 'Your order';
    back.hidden = !toInfo;
    if (toInfo) $('.sum-line', checkout).textContent = count() + (count() === 1 ? ' item, ' : ' items, ') + money(sum()) + ' total.';
    if (!animate || !motion || from.hidden) { from.hidden = true; to.hidden = false; }
    else {
      var dir = toInfo ? 1 : -1;
      Mo.animate(from, { transform: ['none', 'translateX(' + (-30 * dir) + '%)'], opacity: [1, 0] }, { duration: .22, easing: [.4, 0, 1, 1] }).then(function () {
        from.hidden = true; from.style.transform = ''; from.style.opacity = ''; to.hidden = false;
        Mo.animate(to, { transform: ['translateX(' + (30 * dir) + '%)', 'none'], opacity: [0, 1] }, { duration: .35, easing: [.2, .8, .2, 1] });
      });
    }
    drawer.scrollTop = 0;
    if (toInfo) setTimeout(function () { checkout.elements.name.focus({ preventScroll: true }); }, motion && animate ? 450 : 0);
  }
  $('.go-checkout', drawer).addEventListener('click', function () { showStep('info', true); });
  back.addEventListener('click', function () { showStep('bag', true); });
  $('[data-edit]', checkout).addEventListener('click', function () { showStep('bag', true); });
  function drawBag() {
    var ids = Object.keys(bag);
    if (!ids.length) {
      lines.innerHTML = '<div class="empty"><p>Your order is empty. Pick a few things from the bakery case.</p><a class="btn gold" href="#menu" data-close>See the menu</a></div>';
      foot.hidden = true; return;
    }
    foot.hidden = false;
    lines.innerHTML = ids.map(function (id) {
      var it = byId[id];
      return '<div class="line" data-id="' + id + '"><img src="' + pic(id) + '" alt=""><div><b>' + esc(it.name) + '</b><span>' + money(it.price * bag[id]) + '</span></div>' +
        '<div class="qty"><button type="button" data-d="-1" aria-label="One fewer ' + esc(it.name) + '">−</button><output>' + bag[id] + '</output><button type="button" data-d="1" aria-label="One more ' + esc(it.name) + '">+</button></div></div>';
    }).join('');
    $('.sum', drawer).textContent = money(sum());
    $('.go-checkout', drawer).textContent = 'Check out, ' + money(sum());
  }
  function openBag() {
    drawBag(); showStep('bag', false); drawer.showModal();
    if (motion) Mo.animate(drawer, { transform: ['translateX(100%)', 'none'] }, { type: 'spring', stiffness: 360, damping: 36 });
  }
  $$('[data-open-bag]').forEach(function (b) { b.addEventListener('click', openBag); });
  drawer.addEventListener('click', function (e) {
    if (e.target === drawer) { closeDialog(drawer); return; }
    if (e.target.closest('[data-close]')) { drawer.close(); return; }
    var d = e.target.closest('[data-d]'); if (!d) return;
    var id = d.closest('.line').dataset.id;
    bag[id] += +d.dataset.d; if (bag[id] <= 0) delete bag[id];
    save(); paintCount(false); drawBag();
  });
  var day = checkout.elements.pickup, t = new Date(); t.setDate(t.getDate() + 1);
  day.min = t.toISOString().slice(0, 10);

  /* ---------- sending forms ---------- */
  function send(form, subject, extra, done) {
    var msg = $('.form-msg', form), btn = $('button[type="submit"]', form), label = btn.textContent;
    var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
    Object.assign(data, extra || {}, { _subject: subject, _template: 'table', _captcha: 'false' });
    btn.disabled = true; btn.textContent = 'Sending…'; msg.className = 'form-msg wide'; msg.textContent = '';
    fetch(FORM_TO, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || String(j.success) === 'false') throw new Error(j.message || 'failed'); }); })
      .then(function () { form.reset(); done(msg); })
      .catch(function () {
        msg.className = 'form-msg wide err';
        msg.innerHTML = 'That didn’t send. Check your connection and try again, or email <a href="mailto:shopjustasyp@gmail.com">shopjustasyp@gmail.com</a>.';
      })
      .then(function () { btn.disabled = false; btn.textContent = label; });
  }
  $$('[data-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var kind = f.dataset.form, topic = f.elements.topic ? f.elements.topic.value : '';
      send(f, 'Justasyp website: ' + (topic || kind), null, function (msg) { msg.textContent = 'Sent. We’ll reply by email soon.'; });
    });
  });
  checkout.addEventListener('submit', function (e) {
    e.preventDefault();
    var order = Object.keys(bag).map(function (id) { return bag[id] + ' × ' + byId[id].name + ' (' + money(bag[id] * byId[id].price) + ')'; }).join('\n');
    send(checkout, 'New pickup order: ' + money(sum()), { order: order, total: money(sum()) }, function () {
      bag = {}; save(); paintCount(false);
      showStep('bag', true);
      lines.innerHTML = '<div class="empty sent"><p><b>Order request sent.</b> We’ll email you to confirm your order and pickup time.</p><a class="btn gold" href="#menu" data-close>Back to the menu</a></div>';
      foot.hidden = true;
    });
  });

  /* ---------- forms fold open only when asked for ---------- */
  function setFold(btn, open, quiet) {
    var box = document.getElementById(btn.getAttribute('aria-controls'));
    if ((btn.getAttribute('aria-expanded') === 'true') === open) return;
    btn.setAttribute('aria-expanded', open);
    if (open) {
      box.hidden = false;
      if (motion && !quiet) {
        var h = box.scrollHeight;
        Mo.animate(box, { height: [0, h + 'px'], opacity: [0, 1] }, { duration: .5, easing: [.2, .8, .2, 1] }).then(function () { box.style.height = ''; });
        Mo.animate($$('label, button[type="submit"]', box), { transform: ['translateY(16px)', 'none'], opacity: [0, 1] }, { duration: .45, delay: Mo.stagger(.04, { start: .08 }), easing: [.2, .8, .2, 1] });
      }
      var first = $('input, select, textarea', box);
      if (first && !quiet) setTimeout(function () { first.focus({ preventScroll: true }); }, motion ? 350 : 0);
    } else if (motion && !quiet) {
      Mo.animate(box, { height: [box.scrollHeight + 'px', 0], opacity: [1, 0] }, { duration: .35, easing: [.4, 0, .2, 1] }).then(function () { box.hidden = true; box.style.height = ''; box.style.opacity = ''; });
    } else {
      box.hidden = true;
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.fold-btn'); if (!b) return;
    setFold(b, b.getAttribute('aria-expanded') !== 'true');
  });

  /* ---------- top bar ---------- */
  var bar = $('.bar');
  function onScroll() { bar.classList.toggle('solid', scrollY > 40); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $$('[data-year]').forEach(function (s) { s.textContent = new Date().getFullYear(); });

  /* ---------- the two orchestrated moments ---------- */
  // 1. Page load: on the first visit the wordmark builds itself, then the headline rises out of its lines.
  var h1 = $('.hero h1');
  h1.innerHTML = h1.innerHTML.split(/<br\s*\/?>/i).map(function (l) { return '<span class="ln"><span>' + l + '</span></span>'; }).join('');
  function heroIn() {
    if (!motion) return;
    Mo.animate('.hero h1 .ln > span', { transform: ['translateY(105%)', 'none'] }, { duration: .9, delay: Mo.stagger(.12, { start: .1 }), easing: [.2, .9, .1, 1] });
    Mo.animate('.where, .lede, .cta', { opacity: [0, 1], transform: ['translateY(14px)', 'none'] }, { duration: .7, delay: Mo.stagger(.1, { start: .45 }), easing: [.2, .8, .2, 1] });
  }
  if (motion) {
    // the video drifts slower than the page as you scroll away
    Mo.scroll(Mo.animate('.hero-v', { transform: ['translateY(0) scale(1.06)', 'translateY(18%) scale(1.06)'] }, { easing: 'linear' }), { target: $('.hero'), offset: ['start start', 'end start'] });
  }

  var intro = $('.intro'), root = document.documentElement;
  function introGone() { if (intro) intro.remove(); intro = null; root.classList.add('no-intro', 'intro-done'); }
  if (!intro || root.classList.contains('no-intro') || !motion) {
    introGone(); heroIn();
  } else {
    try { sessionStorage.setItem('jsyp-intro', '1'); } catch (e) {}
    $$('.hero h1 .ln > span').forEach(function (e) { e.style.transform = 'translateY(105%)'; });
    $$('.where, .lede, .cta').forEach(function (e) { e.style.opacity = 0; });
    var word = $('.intro-word', intro), gold = $('b', word);
    // split the wordmark into letters, keeping the gold a as its own piece
    word.innerHTML = 'Just'.split('').map(function (c) { return '<span class="ch">' + c + '</span>'; }).join('') +
      '<b class="ch">a</b>' + 'syp'.split('').map(function (c) { return '<span class="ch">' + c + '</span>'; }).join('');
    gold = $('b', word);
    var tab = $('.intro-tab', intro);
    var gb = gold.getBoundingClientRect(), mb = $('.intro-mark', intro).getBoundingClientRect();
    tab.style.left = (gb.left - mb.left - gb.width * .1) + 'px'; tab.style.width = (gb.width * 1.2) + 'px'; tab.style.fontSize = '1em';
    var plain = $$('span.ch', word), done = false;
    plain.forEach(function (c) { c.style.transform = 'translateY(40%)'; c.style.opacity = 0; });
    gold.style.opacity = 0; tab.style.transform = 'scaleX(0)'; $('.intro-line', intro).style.opacity = 0;
    Mo.animate(plain, { transform: ['translateY(40%)', 'none'], opacity: [0, 1] }, { duration: .55, delay: Mo.stagger(.05), easing: [.2, .9, .1, 1] });
    Mo.animate(gold, { transform: ['translateY(-140%) rotate(-12deg)', 'none'], opacity: [0, 1] }, { type: 'spring', stiffness: 420, damping: 14, delay: .45 });
    Mo.animate(tab, { transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: .45, delay: .85, easing: [.6, 0, .2, 1] });
    Mo.animate('.intro-line', { opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { duration: .5, delay: 1 });
    var leave = function () {
      if (done) return; done = true;
      Mo.animate('.intro-mark, .intro-line', { transform: 'translateY(-30px)', opacity: 0 }, { duration: .35, easing: [.4, 0, 1, 1] });
      Mo.animate(intro, { clipPath: ['inset(0 0 0 0)', 'inset(0 0 100% 0)'] }, { duration: .75, delay: .15, easing: [.7, 0, .2, 1] }).then(introGone);
      Mo.animate('.hero-v', { transform: ['scale(1.25)', 'scale(1.06)'] }, { duration: 1.6, delay: .15, easing: [.2, .8, .2, 1] });
      setTimeout(heroIn, 450);
    };
    setTimeout(leave, 2100);
    intro.addEventListener('click', leave);
    addEventListener('keydown', leave, { once: true });
  }

  // Hamburger menu for phones
  var nav = $('#navsheet'), burger = $('.bar .burger');
  var EASE_OUT = [.16, 1, .3, 1], rootEl = document.documentElement;
  burger.addEventListener('click', function () {
    burger.setAttribute('aria-expanded', 'true');
    rootEl.classList.toggle('nav-lock', true);
    nav.showModal();
    if (motion) {
      // opacity and transform only: they run on the GPU, so the sheet stays smooth on phones
      Mo.animate(nav, { opacity: [0, 1], transform: ['translateY(-3%)', 'none'] }, { duration: .45, easing: EASE_OUT });
      Mo.animate($$('.navsheet-links a', nav), { transform: ['translateY(36px)', 'none'], opacity: [0, 1] }, { duration: .6, delay: Mo.stagger(.05, { start: .08 }), easing: EASE_OUT });
      Mo.animate($$('.navsheet-foot > *', nav), { transform: ['translateY(16px)', 'none'], opacity: [0, 1] }, { duration: .5, delay: Mo.stagger(.04, { start: .28 }), easing: EASE_OUT });
    }
  });
  function closeNav(then) {
    burger.setAttribute('aria-expanded', 'false');
    var finish = function () { nav.close(); nav.style.opacity = ''; nav.style.transform = ''; rootEl.classList.toggle('nav-lock', false); if (then) then(); };
    if (!motion) { finish(); return; }
    Mo.animate(nav, { opacity: 0, transform: 'translateY(-2%)' }, { duration: .25, easing: [.4, 0, 1, 1] }).then(finish);
  }
  nav.addEventListener('cancel', function (e) { e.preventDefault(); closeNav(); });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('[data-close-nav]')) { closeNav(); return; }
    var go = e.target.closest('[data-go]'); if (!go) return;
    e.preventDefault();
    var href = go.getAttribute('href');
    closeNav(function () {
      if (go.hasAttribute('data-open-bag')) return;
      var t = href && href.length > 1 ? $(href) : null;
      if (t) t.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); else scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    });
  });

  // 2. The free-from list: each word gets struck through in gold, one after another.
  var free = $('[data-strike]');
  // a slightly different hand-drawn stroke for each word, so it reads like a marker, not a rule
  var SCRIBBLES = ['M2 60 C 22 44, 48 70, 70 50 S 92 44, 98 40', 'M2 52 C 26 64, 52 40, 74 56 S 94 50, 98 46',
    'M2 58 C 30 46, 58 66, 98 44', 'M2 48 C 24 60, 60 42, 98 54', 'M2 62 C 20 50, 44 66, 66 48 S 90 52, 98 42'];
  var rows = $$('li', free), paths = rows.map(function (li) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg'); svg.setAttribute('class', 'scribble'); svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(ns, 'path');
    svg.appendChild(p); $('s', li).appendChild(svg); return p;
  });
  // draw in real pixels so the stroke keeps an even width and the dash length is exact;
  // redone once the web font has loaded and on resize, since word widths change
  function shapeScribbles() {
    paths.forEach(function (p, i) {
      var svg = p.ownerSVGElement, r = svg.getBoundingClientRect(), w = r.width || 100, h = r.height || 20, k = 0;
      svg.setAttribute('viewBox', '0 0 ' + w.toFixed(1) + ' ' + h.toFixed(1));
      p.setAttribute('d', SCRIBBLES[i % SCRIBBLES.length].replace(/-?\d+(\.\d+)?/g, function (n) { return (k++ % 2 ? n * h / 100 : n * w / 100).toFixed(1); }));
      if (motion) { var L = Math.ceil(p.getTotalLength()) + 2; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; }
    });
  }
  shapeScribbles();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(shapeScribbles);
  addEventListener('resize', shapeScribbles);
  if (motion) {
    free.classList.add('anim');
    Mo.inView(free, function () {
      rows.forEach(function (li, i) {
        setTimeout(function () { li.classList.add('drawn'); }, 150 + i * 260);
        setTimeout(function () { li.classList.add('struck'); }, 430 + i * 260);
      });
    }, { amount: .4 });
  } else {
    rows.forEach(function (li) { li.classList.add('struck'); });
  }

  /* ---------- the map: dark, tilted, in brand colours; loads only when you get near it ---------- */
  var SHOP = [-74.3721016, 40.5086388];
  var mapEl = $('#map'), map = null;
  function loadMapLib(cb) {
    if (window.maplibregl) return cb();
    var sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.js';
    sc.onload = cb; sc.onerror = mapFallback; document.head.appendChild(sc);
  }
  function mapFallback() {
    mapEl.innerHTML = '<iframe title="Map showing Justasyp at 2595 Woodbridge Ave, Edison, NJ" style="width:100%;height:100%;border:0" loading="lazy" src="https://maps.google.com/maps?q=2595%20Woodbridge%20Ave%2C%20Edison%2C%20NJ%2008817&z=15&output=embed"></iframe>';
    $('.map-ctl').hidden = true;
  }
  function tint(m) {
    // repaint the base style in roast, char and gold
    m.getStyle().layers.forEach(function (l) {
      var id = l.id, set = function (k, v) { try { m.setPaintProperty(id, k, v); } catch (e) {} };
      if (l.type === 'background') set('background-color', '#1a130c');
      else if (/water/.test(id) && l.type === 'fill') set('fill-color', '#0d0a07');
      else if (/water/.test(id) && l.type === 'line') set('line-color', '#0d0a07');
      else if (/park|wood|grass|landcover|landuse/.test(id) && l.type === 'fill') { set('fill-color', '#211a12'); set('fill-opacity', .9); }
      else if (/building/.test(id) && l.type === 'fill') set('fill-color', '#2a2118');
      else if (l.type === 'line' && /motorway|trunk|primary/.test(id)) set('line-color', '#5a4526');
      else if (l.type === 'line' && /road|street|highway|transportation|minor|secondary|tertiary|path|bridge|tunnel/.test(id)) set('line-color', '#34291d');
      else if (l.type === 'symbol') { set('text-color', '#a79a86'); set('text-halo-color', '#15100b'); set('icon-opacity', .55); }
    });
  }
  function buildMap() {
    if (!window.maplibregl) return mapFallback();
    try {
      map = new maplibregl.Map({
        container: mapEl, style: 'https://tiles.openfreemap.org/styles/dark',
        center: SHOP, zoom: motion ? 12.2 : 16.2, pitch: motion ? 0 : 55, bearing: motion ? 0 : -24,
        attributionControl: { compact: true }, cooperativeGestures: true, dragRotate: true
      });
    } catch (e) { return mapFallback(); }
    map.on('load', function () {
      tint(map);
      // 3D buildings, so the block around the shop stands up when the map tilts
      var src = Object.keys(map.getStyle().sources).filter(function (k) { return map.getStyle().sources[k].type === 'vector'; })[0];
      if (src) {
        try {
          map.addLayer({ id: 'jsyp-3d', type: 'fill-extrusion', source: src, 'source-layer': 'building', minzoom: 14,
            paint: { 'fill-extrusion-color': '#30261b', 'fill-extrusion-opacity': .9,
              'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0] } });
        } catch (e) {}
      }
      var el = document.createElement('div'); el.className = 'pin';
      el.innerHTML = '<i class="pin-pulse"></i><span class="pin-dot"><b>a</b></span><span class="pin-label">Justasyp</span>';
      new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(SHOP).addTo(map);
      if (motion) map.flyTo({ center: SHOP, zoom: 16.2, pitch: 55, bearing: -24, duration: 3800, essential: true, curve: 1.3 });
    });
    map.on('error', function (e) { if (!map.loaded() && e && e.error && /style|fetch/i.test(String(e.error.message))) mapFallback(); });
  }
  $('.map-ctl').addEventListener('click', function (e) {
    if (!map) return;
    var z = e.target.closest('[data-zoom]');
    if (z) map.easeTo({ zoom: map.getZoom() + +z.dataset.zoom, duration: 300 });
    if (e.target.closest('[data-recenter]')) map.flyTo({ center: SHOP, zoom: 16.2, pitch: 55, bearing: -24, duration: motion ? 1600 : 0 });
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      if (en.some(function (x) { return x.isIntersecting; })) { io.disconnect(); loadMapLib(buildMap); }
    }, { rootMargin: '0px 0px -25% 0px' });
    io.observe(mapEl);
  } else loadMapLib(buildMap);
})();
