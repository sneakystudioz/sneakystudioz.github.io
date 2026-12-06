/* Sneaky · home page: reel wall, services, about card, contact form */
(function () {
  'use strict';
  var S = window.Sneaky, $ = S.$, $$ = S.$$;

  S.ready.then(function (data) {
    var site = data.site, all = data.videos;
    var wallItems = all.filter(function (v) { return v.onWall; });
    if (!wallItems.length) wallItems = all.slice();

    /* ---------- brands in the bottom bar ---------- */
    var brands = site.brands.filter(function (b) { return b && b.name; });
    var logos = $('#logos'), line = $('#brandline');
    if (brands.length) {
      logos.innerHTML = '';
      brands.slice(0, 3).forEach(function (b) {
        if (!b.logo) return;
        var img = new Image(44, 44); img.src = b.logo; img.alt = b.name + ' logo'; logos.appendChild(img);
      });
      var extra = brands.length > 1 ? ' + ' + (brands.length - 1) + ' more' : ' + private brands';
      line.innerHTML = '';
      line.appendChild(document.createTextNode(brands[0].name + ' '));
      var em = document.createElement('em'); em.textContent = extra.trim(); line.appendChild(em);
    }

    /* ---------- reel wall ---------- */
    var stage = $('#stage'), wall = $('#wall'), hero = $('.hero');
    function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
    function buildWall() {
      if (S.Board.isOpen()) return;
      var mob = S.mobileMQ.matches, ncol = mob ? 5 : 7;
      var stats = [
        { k: 'VIEWS ON ONE REEL', v: site.bestReel, sm: false },
        { k: 'TOTAL VIEWS', v: site.totalViews, sm: false },
        { k: 'WORKED WITH', v: (brands[0] ? brands[0].name : 'Private brands').toUpperCase(), sm: true }
      ];
      var vi = 0, si = 0, html = '';
      for (var c = 0; c < ncol; c++) {
        var base = [];
        for (var i = 0; i < 4; i++) {
          var n = c * 4 + i;
          if (n % 5 === 2 || !wallItems.length) { base.push({ stat: stats[si % 3] }); si++; }
          else { base.push({ v: wallItems[vi % wallItems.length] }); vi++; }
        }
        var cards = base.concat(base).map(function (b, j) {
          if (b.stat) {
            return '<div class="stat holo" aria-hidden="true"><span class="sheen"></span><div class="stat-in"><span class="stat-k">' + esc(b.stat.k) + '</span><span class="stat-v' + (b.stat.sm ? ' sm' : '') + '">' + esc(b.stat.v) + '</span><span class="stat-n"><span>SNEAKY</span><span>0' + (j % 4 + 1) + '</span></span></div></div>';
          }
          var v = b.v, idx = all.indexOf(v);
          return '<button type="button" class="card" data-i="' + idx + '"' + (j >= 4 ? ' tabindex="-1" aria-hidden="true"' : '') + ' aria-label="Play Reel ' + v.num + '" style="--pv:' + esc(S.pvVar(v)) + ';--ps:' + esc(S.psVar(v)) + '"><svg class="play" aria-hidden="true"><use href="#i-play"/></svg></button>';
        }).join('');
        html += '<div class="col"><div class="col-in' + (c % 2 ? ' down' : '') + '" style="animation-duration:' + (22 + (c * 7) % 9) + 's">' + cards + '</div></div>';
      }
      wall.innerHTML = html;
    }
    buildWall();
    var mqh = function () { buildWall(); };
    if (S.mobileMQ.addEventListener) S.mobileMQ.addEventListener('change', mqh); else S.mobileMQ.addListener(mqh);

    wall.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      if (!card) return;
      var v = all[Number(card.getAttribute('data-i'))];
      if (!v) return;
      S.Board.open([v], 0, {
        getEl: function () { return card; }, rot: -10, radius: S.mobileMQ.matches ? 14 : 18,
        onState: function (on) { stage.classList.toggle('frozen', on); }
      });
    });
    if (S.finePointer.matches) {
      hero.addEventListener('mousemove', function (e) {
        if (S.Board.isOpen()) return;
        var r = hero.getBoundingClientRect();
        stage.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        stage.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    }

    /* ---------- services ---------- */
    if (all.length) {
      $$('[data-reel]').forEach(function (n) {
        var v = all[Number(n.getAttribute('data-reel')) % all.length];
        n.style.backgroundImage = S.pvVar(v);
      });
    }
    var tiles = $$('.tile[data-tile]');
    var coins = $$('.coin');
    function light(i) {
      coins.forEach(function (c, k) { c.parentNode.classList.toggle('on', k === i); });
      tiles.forEach(function (t, k) { t.classList.toggle('lit', k === i); });
    }
    coins.forEach(function (c, i) {
      c.addEventListener('mouseenter', function () { light(i); });
      c.addEventListener('focus', function () { light(i); });
      c.addEventListener('mouseleave', function () { light(-1); });
      c.addEventListener('blur', function () { light(-1); });
      c.addEventListener('click', function () {
        var on = c.parentNode.classList.contains('on');
        light(on && !S.finePointer.matches ? -1 : i);
        if (!S.finePointer.matches) tiles[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    if (S.finePointer.matches) {
      tiles.forEach(function (t, i) {
        var amp = i === 0 ? 6 : 10;
        t.addEventListener('mousemove', function (e) {
          var r = t.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          t.classList.add('hot');
          t.style.transform = 'rotateX(' + (-(py - 0.5) * amp).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * amp * 1.2).toFixed(2) + 'deg)';
          t.style.setProperty('--gx', (px * 100).toFixed(1) + '%'); t.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        });
        t.addEventListener('mouseleave', function () { t.classList.remove('hot'); t.style.transform = ''; });
      });
    }

    /* ---------- about: ID card tilt ---------- */
    var card = $('#idcard');
    if (card) {
      var ph = $('.id-photo', card);
      if (site.photo && ph) ph.style.backgroundImage = 'url("' + encodeURI(site.photo) + '")';
      if (S.finePointer.matches) {
        var gl = $('.id-glare', card);
        card.addEventListener('mousemove', function (e) {
          var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          card.style.transform = 'rotateX(' + (-(py - 0.5) * 14).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 18).toFixed(2) + 'deg)';
          gl.style.setProperty('--gx', (px * 100).toFixed(1) + '%'); gl.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
          gl.style.background = 'radial-gradient(circle 260px at var(--gx) var(--gy), rgba(255,255,255,.22), rgba(255,255,255,0) 70%)';
        });
        card.addEventListener('mouseleave', function () { card.style.transform = ''; gl.style.background = ''; });
      }
    }

    /* ---------- contact: tabs ---------- */
    var tabs = [$('#tab-form'), $('#tab-mail')], panes = [$('#pane-form'), $('#pane-mail')];
    function pick(i, focus) {
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; panes[k].hidden = k !== i; });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(1 - i, true); }
      });
    });

    /* ---------- contact: copy email ---------- */
    var copy = $('#copy'), ct;
    copy.addEventListener('click', function () {
      var done = function () { $('#copy-ic').textContent = '✓'; $('#copy-t').textContent = 'Copied'; clearTimeout(ct); ct = setTimeout(function () { $('#copy-ic').textContent = '⧉'; $('#copy-t').textContent = 'Copy'; }, 1800); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(site.email).then(done, done); else done();
      } catch (e) { done(); }
    });

    /* ---------- contact: form ---------- */
    var form = $('#form'), sent = $('#sent'), btn = $('.send', form), sendT = $('.send-t', form);
    var F = { name: $('#f-name'), brand: $('#f-brand'), service: $('#f-service'), msg: $('#f-msg') };
    var E = { name: $('#e-name'), service: $('#e-service'), msg: $('#e-msg'), send: $('#e-send') };
    function setErr(k, m) { E[k].textContent = m || ''; if (F[k]) { F[k].classList.toggle('bad', !!m); F[k].setAttribute('aria-invalid', m ? 'true' : 'false'); } }
    ['name', 'service', 'msg'].forEach(function (k) {
      F[k].addEventListener(k === 'service' ? 'change' : 'input', function () { if (E[k].textContent) setErr(k, ''); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setErr('send', '');
      var v = { name: F.name.value.trim(), brand: F.brand.value.trim(), service: F.service.value, msg: F.msg.value.trim() };
      var bad = false;
      if (!v.name) { setErr('name', 'Enter your name'); bad = bad || 'name'; }
      if (!v.service) { setErr('service', 'Pick what you need'); bad = bad || 'service'; }
      if (v.msg.length < 10) { setErr('msg', 'Tell me a bit more (at least 10 characters)'); bad = bad || 'msg'; }
      if (bad) { F[bad].focus(); return; }
      if (form.botcheck && form.botcheck.checked) return;
      var first = v.name.split(/\s+/)[0];
      var subject = 'New enquiry: ' + v.service + ' from ' + v.name + (v.brand ? ' (' + v.brand + ')' : '');
      if (site.formAccessKey) {
        btn.disabled = true; sendT.textContent = 'Sending…';
        fetch('https://api.web3forms.com/submit', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: site.formAccessKey, subject: subject, from_name: 'Sneaky website', name: v.name, brand: v.brand || '-', service: v.service, message: v.msg })
        }).then(function (r) { return r.json(); }).then(function (j) {
          if (!j || !j.success) throw new Error('fail');
          showSent(first, false);
        }).catch(function () {
          setErr('send', "Couldn't send right now. Please message me on WhatsApp or by email instead.");
        }).then(function () { btn.disabled = false; sendT.textContent = 'Send message'; });
      } else {
        var body = 'Name: ' + v.name + '\nBrand / company: ' + (v.brand || '-') + '\nService: ' + v.service + '\n\n' + v.msg;
        window.location.href = 'mailto:' + site.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        showSent(first, true);
      }
    });
    function showSent(first, viaMail) {
      $('#sent-name').textContent = first;
      $('p', sent).textContent = viaMail ? 'Your email app should open with the message ready. Hit send there, or ping me on WhatsApp for a faster reply.' : 'Your message is on its way. For a faster reply, ping me on WhatsApp too.';
      form.hidden = true; sent.hidden = false;
      $('#again').focus({ preventScroll: true });
    }
    $('#again').addEventListener('click', function () {
      form.reset(); ['name', 'service', 'msg', 'send'].forEach(function (k) { setErr(k, ''); });
      sent.hidden = true; form.hidden = false; F.name.focus();
    });
  });
})();
