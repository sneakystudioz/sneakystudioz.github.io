/* Sneaky · shared site code: content loading, animations, menu, reel board */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var mobileMQ = window.matchMedia('(max-width: 899px)');

  var DEFAULT_SITE = {
    name: 'Sneaky', role: 'Creator · Editor', available: true, availableText: 'Available for brand deals',
    whatsapp: '8801880873456', email: 'myschool070@gmail.com', formAccessKey: '',
    city: 'Dhaka', country: 'Bangladesh', bestReel: '1.7M', totalViews: '8M+', experienceYears: 4,
    languages: 'Bangla · English', focus: 'Short-form', focusNote: 'Clipping, Reels & more, shaped to each brief',
    photo: '/media/about/sneaky.jpg', brands: [{ name: 'The No Outsiders', logo: '/media/brands/the-no-outsiders.png' }]
  };

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
  }

  /* ---------- media helpers ---------- */
  function stem(path) {
    var f = String(path || '').split('?')[0].split('/').pop();
    return f.replace(/\.[^.]+$/, '');
  }
  function enc(u) { return encodeURI(u).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29'); }
  function normVideos(data) {
    var list = (data && Array.isArray(data.videos)) ? data.videos : [];
    list = list.filter(function (v) { return v && v.video && v.hidden !== true; }).map(function (v, i) {
      var s = stem(v.video);
      var pos = Number(v.position);
      return {
        video: v.video,
        poster: v.poster || '/media/posters/' + s + '.jpg',
        preview: '/media/previews/' + s + '.webp',
        category: (v.category || '').trim(),
        onWall: v.onWall !== false,
        pos: isFinite(pos) && v.position !== '' && v.position !== null ? pos : 9999,
        order: i
      };
    });
    list.sort(function (a, b) { return a.pos - b.pos || a.order - b.order; });
    list.forEach(function (v, i) { v.num = String(i + 1).padStart(2, '0'); });
    return list;
  }
  /* preview loop, falling back to the still frame if the loop is missing */
  function pvVar(v) { return 'url("' + enc(v.preview) + '"), url("' + enc(v.poster) + '")'; }
  function psVar(v) { return 'url("' + enc(v.poster) + '")'; }

  /* ---------- site settings ---------- */
  var site = DEFAULT_SITE;
  function waHref(msg) {
    var n = String(site.whatsapp || '').replace(/\D/g, '');
    return 'https://wa.me/' + n + (msg ? '?text=' + encodeURIComponent(msg) : '');
  }
  function applySite() {
    $$('[data-wa]').forEach(function (a) { a.href = waHref(a.getAttribute('data-wa')); });
    $$('a[data-email]').forEach(function (a) { a.href = 'mailto:' + site.email; });
    $$('[data-email-text]').forEach(function (e) { e.textContent = site.email; });
    var loc = [site.city, site.country].filter(Boolean).join(', ');
    $$('[data-site]').forEach(function (e) {
      var k = e.getAttribute('data-site');
      var v = k === 'location' ? loc : site[k];
      if (k === 'role' && v) v = String(v).toUpperCase();
      if (v !== undefined && v !== null && v !== '') e.textContent = v;
    });
    $$('[data-avail]').forEach(function (e) { e.hidden = site.available === false; });
    $$('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });
  }

  /* ---------- headings: split into animated letters ---------- */
  function splitTitles() {
    $$('[data-split]').forEach(function (h) {
      var words = h.getAttribute('data-split').split(' ');
      var n = 0;
      h.innerHTML = words.map(function (w) {
        return '<span class="w" aria-hidden="true">' + Array.prototype.map.call(w, function (c) {
          var d = (0.1 + n * 0.05).toFixed(2) + 's, ' + (n * 0.15).toFixed(2) + 's';
          n++;
          return '<span class="lt" style="animation-delay:' + d + '">' + c.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>';
        }).join('') + '</span>';
      }).join('');
    });
  }

  /* ---------- count-ups ---------- */
  function parseStat(v) {
    var m = String(v).match(/^\s*([\d.,]+)\s*(.*)$/);
    if (!m) return null;
    var num = parseFloat(m[1].replace(/,/g, ''));
    var dec = (m[1].split('.')[1] || '').length;
    return isFinite(num) ? { num: num, dec: dec, suf: m[2] } : null;
  }
  function statText(el) {
    var k = el.getAttribute('data-count'), v = site[k];
    if (el.getAttribute('data-fmt') === 'years') return { num: Number(v) || 0, dec: 0, suf: '+ years' };
    return parseStat(v) || { raw: String(v) };
  }
  function runCount(el) {
    var s = statText(el);
    clearInterval(el._t); clearTimeout(el._d);
    if (s.raw !== undefined) { el.textContent = s.raw; return; }
    var show = function (x) { el.textContent = x.toFixed(s.dec) + s.suf; };
    show(0);
    el._d = setTimeout(function () {
      var t0 = Date.now();
      el._t = setInterval(function () {
        var p = Math.min(1, (Date.now() - t0) / 1400);
        show(s.num * (1 - Math.pow(1 - p, 3)));
        if (p >= 1) { clearInterval(el._t); show(s.num); }
      }, 30);
    }, 700);
  }

  /* ---------- sections replay their entrance each time they come into view ---------- */
  function watchSections() {
    var secs = $$('.sec');
    if (!('IntersectionObserver' in window)) { secs.forEach(function (s) { s.classList.add('inview'); $$('[data-count]', s).forEach(runCount); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var s = e.target;
        if (e.isIntersecting && e.intersectionRatio > 0.12) {
          if (!s.classList.contains('inview')) { s.classList.add('inview'); $$('[data-count]', s).forEach(runCount); }
        } else if (!e.isIntersecting) {
          if (Board.isOpen()) return;
          s.classList.remove('inview');
        }
      });
    }, { threshold: [0, 0.12, 0.3] });
    secs.forEach(function (s) { io.observe(s); });
  }

  /* ---------- light that follows the mouse ---------- */
  function followOrb(sec) {
    var orb = $('.fx-orb', sec);
    if (!orb || !finePointer.matches) return;
    sec.addEventListener('mousemove', function (e) {
      var r = sec.getBoundingClientRect();
      orb.style.setProperty('--ox', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      orb.style.setProperty('--oy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  }

  /* ---------- phone menu ---------- */
  function menu() {
    var m = $('#menu'), b = $('.menu-btn');
    if (!m || !b) return;
    var open = function () { m.classList.add('open'); b.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('lock'); setTimeout(function () { var c = $('.menu-close', m); if (c) c.focus(); }, 60); };
    var close = function () { m.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); if (!Board.isOpen()) document.documentElement.classList.remove('lock'); };
    b.addEventListener('click', open);
    $$('[data-close]', m).forEach(function (a) { a.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('open')) { close(); b.focus(); } });
    mobileMQ.addEventListener && mobileMQ.addEventListener('change', function () { if (!mobileMQ.matches) close(); });
  }

  /* ---------- reel board: the clicked video flies out and plays on a holographic board ---------- */
  var Board = (function () {
    var layer, board, fly, video, prog, ctl, snd, label, waBtn, closeBtn;
    var st = { open: false, busy: false, items: [], i: 0, opts: null, el: null, raf: 0, timer: 0, lastFocus: null };
    var EASE = 'cubic-bezier(.76,0,.24,1)';

    function init() {
      layer = $('#layer'); if (!layer) return;
      board = $('.board', layer); fly = $('.fly', layer); video = $('video', fly); prog = $('.prog i', fly);
      ctl = $('.ctl', layer); snd = $('.snd', layer); label = $('.board-label', layer); waBtn = $('.board-wa', layer);
      closeBtn = $('.rb-close', layer);
      $('.bd', layer).addEventListener('click', close);
      $$('.rb-close, .rb-back, .x-m', layer).forEach(function (b) { b.addEventListener('click', close); });
      var pv = $('.rb-prev', layer), nx = $('.rb-next', layer);
      if (pv) pv.addEventListener('click', function () { step(-1); });
      if (nx) nx.addEventListener('click', function () { step(1); });
      $('.tap', layer).addEventListener('click', function () {
        if (video.paused) { video.play().catch(function () {}); } else { video.pause(); }
      });
      video.addEventListener('play', function () { ctl.classList.remove('is-paused'); });
      video.addEventListener('pause', function () { if (st.open) ctl.classList.add('is-paused'); });
      snd.addEventListener('click', function () { video.muted = !video.muted; syncSnd(); });
      document.addEventListener('keydown', onKey);
      window.addEventListener('resize', function () { if (st.open && !st.busy) place(false); });
    }
    function syncSnd() { snd.classList.toggle('muted', video.muted); snd.setAttribute('aria-label', video.muted ? 'Unmute' : 'Mute'); }

    function geom() {
      var W = window.innerWidth, H = window.innerHeight;
      if (mobileMQ.matches) {
        var bw = W - 24, bh = H - 24;
        return { board: { x: 12, y: 12, w: bw, h: bh }, slot: { x: 24, y: 24, w: bw - 24, h: bh - 80 } };
      }
      var vh = Math.max(280, Math.min(640, H - 150)), vw = vh * 9 / 16;
      var bW = vw + 40, bH = vh + 90, x = (W - bW) / 2, y = (H - bH) / 2;
      return { board: { x: x, y: y, w: bW, h: bH }, slot: { x: x + 20, y: y + 20, w: vw, h: vh } };
    }
    function setBox(n, r) { n.style.left = r.x + 'px'; n.style.top = r.y + 'px'; n.style.width = r.w + 'px'; n.style.height = r.h + 'px'; }
    function fromRect(el, rot) {
      var r = el.getBoundingClientRect();
      if (!rot) return { x: r.left, y: r.top, w: r.width, h: r.height, rot: 0 };
      var w0 = el.offsetWidth, h0 = el.offsetHeight, a = Math.abs(rot) * Math.PI / 180;
      var p = Math.max(0.3, Math.min(1.8, r.height / (h0 * Math.cos(a) + w0 * Math.sin(a))));
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      return { x: cx - w0 * p / 2, y: cy - h0 * p / 2, w: w0 * p, h: h0 * p, rot: rot };
    }
    function setFly(r, rad, anim) {
      fly.style.transition = anim ? ['left', 'top', 'width', 'height', 'transform'].map(function (p) { return p + ' .72s ' + EASE; }).join(', ') + ', border-radius .72s ease, opacity .4s ease' : 'none';
      setBox(fly, r);
      fly.style.transform = 'rotate(' + (r.rot || 0) + 'deg)';
      fly.style.borderRadius = rad + 'px';
    }
    function place(anim) {
      var g = geom();
      setBox(board, g.board); setBox(ctl, g.slot);
      setFly({ x: g.slot.x, y: g.slot.y, w: g.slot.w, h: g.slot.h, rot: 0 }, mobileMQ.matches ? 16 : 20, anim);
    }
    function load(item) {
      video.poster = item.poster;
      video.src = item.video;
      video.currentTime = 0;
      var tag = item.category ? ' · ' + item.category.toUpperCase() : '';
      label.textContent = 'REEL ' + item.num + tag;
      board.setAttribute('aria-label', 'Reel ' + item.num);
      if (waBtn) waBtn.href = waHref('Hi Sneaky, I saw Reel ' + item.num + ' on your site and want one like it.');
    }
    function play() {
      video.muted = false;
      var p = video.play();
      if (p && p.catch) p.catch(function () { video.muted = true; syncSnd(); video.play().catch(function () {}); });
      syncSnd();
    }
    function tick() {
      if (!st.open) return;
      var d = video.duration;
      prog.style.transform = 'scaleX(' + (d ? Math.min(1, video.currentTime / d) : 0) + ')';
      st.raf = requestAnimationFrame(tick);
    }

    function open(items, i, opts) {
      if (st.open || st.busy || !layer) return;
      st.items = items; st.i = i; st.opts = opts || {};
      var el = st.opts.getEl(i);
      if (!el) return;
      st.el = el; st.open = true; st.busy = true; st.lastFocus = document.activeElement;
      load(items[i]); play();
      var g = geom(); setBox(board, g.board); setBox(ctl, g.slot);
      fly.style.opacity = '1';
      setFly(fromRect(el, st.opts.rot || 0), st.opts.radius || 18, false);
      layer.classList.add('show'); layer.setAttribute('aria-hidden', 'false');
      document.documentElement.classList.add('lock');
      el.style.visibility = 'hidden';
      if (st.opts.onState) st.opts.onState(true);
      cancelAnimationFrame(st.raf);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          layer.classList.add('open');
          place(true);
          tick();
          clearTimeout(st.timer);
          st.timer = setTimeout(function () { st.busy = false; }, 740);
          setTimeout(function () { (closeBtn && closeBtn.offsetParent ? closeBtn : $('.x-m', layer)).focus({ preventScroll: true }); }, 400);
        });
      });
    }
    function close() {
      if (!st.open) return;
      clearTimeout(st.timer);
      st.open = false; st.busy = true;
      layer.classList.remove('open');
      ctl.classList.remove('is-paused');
      var el = st.el;
      if (el && el.isConnected && el.getClientRects().length) {
        setFly(fromRect(el, st.opts.rot || 0), st.opts.radius || 18, true);
      } else {
        fly.style.transition = 'opacity .4s ease'; fly.style.opacity = '0';
      }
      st.timer = setTimeout(function () {
        layer.classList.remove('show'); layer.setAttribute('aria-hidden', 'true');
        video.pause(); video.removeAttribute('src'); video.load();
        if (el) el.style.visibility = '';
        document.documentElement.classList.remove('lock');
        if (st.opts.onState) st.opts.onState(false);
        st.busy = false;
        var f = st.lastFocus && st.lastFocus.isConnected ? st.lastFocus : el;
        if (f && f.focus) f.focus({ preventScroll: true });
      }, 760);
    }
    function step(d) {
      if (!st.open || st.busy || st.items.length < 2) return;
      if (st.el) st.el.style.visibility = '';
      st.i = (st.i + d + st.items.length) % st.items.length;
      st.el = st.opts.getEl(st.i);
      if (st.el) st.el.style.visibility = 'hidden';
      st.lastFocus = st.el;
      fly.classList.remove('swap'); void fly.offsetWidth; fly.classList.add('swap');
      load(st.items[st.i]); play();
    }
    function onKey(e) {
      if (!st.open) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight' && $('.rb-next', layer)) step(1);
      else if (e.key === 'ArrowLeft' && $('.rb-prev', layer)) step(-1);
      else if (e.key === 'Tab') {
        var f = $$('button, a[href]', layer).filter(function (n) { return n.offsetParent !== null && n.tabIndex !== -1 && getComputedStyle(n).visibility !== 'hidden'; });
        if (!f.length) return;
        var a = f.indexOf(document.activeElement);
        if (e.shiftKey && (a <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (a === -1 || a === f.length - 1)) { e.preventDefault(); f[0].focus(); }
      }
    }
    return { init: init, open: open, close: close, isOpen: function () { return st.open || st.busy; } };
  })();

  /* ---------- boot ---------- */
  var ready = Promise.all([
    getJSON('/content/site.json').catch(function () { return {}; }),
    getJSON('/content/videos.json').catch(function () { return { videos: [] }; })
  ]).then(function (res) {
    site = Object.assign({}, DEFAULT_SITE, res[0] || {});
    if (!Array.isArray(site.brands) || !site.brands.length) site.brands = DEFAULT_SITE.brands;
    applySite();
    return { site: site, videos: normVideos(res[1]) };
  });

  /* nav slides away while scrolling down, comes back when scrolling up */
  (function () {
    var nav = $('.nav'); if (!nav) return;
    var last = window.scrollY, tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        if (y < 140 || y < last - 4) nav.classList.remove('away');
        else if (y > last + 4) nav.classList.add('away');
        last = y; tick = false;
      });
    }, { passive: true });
  })();

  splitTitles();
  applySite();
  Board.init();
  menu();
  $$('.fx').forEach(function (f) { followOrb(f.parentNode); });
  ready.then(function () { watchSections(); });

  window.Sneaky = {
    ready: ready, Board: Board, $: $, $$: $$, pvVar: pvVar, psVar: psVar, waHref: waHref,
    finePointer: finePointer, mobileMQ: mobileMQ, site: function () { return site; }, runCount: runCount
  };
})();
