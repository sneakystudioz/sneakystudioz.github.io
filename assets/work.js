/* Sneaky · work page: filterable grid of every video */
(function () {
  'use strict';
  var S = window.Sneaky, $ = S.$, $$ = S.$$;
  var ORDER = ['Sponsored', 'UGC', 'Edit', 'Growth'];

  S.ready.then(function (data) {
    var all = data.videos;
    var grid = $('#grid'), chips = $('#chips'), ind = $('.ind', chips), filters = $('#filters');
    var sec = $('.work'), count = $('#count'), empty = $('#empty');
    var cur = 'All', list = [], els = [];

    var cats = [];
    all.forEach(function (v) { if (v.category && cats.indexOf(v.category) < 0) cats.push(v.category); });
    cats.sort(function (a, b) {
      var ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
    if (cats.length) {
      filters.hidden = false;
      ['All'].concat(cats).forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = c; b.setAttribute('aria-pressed', c === cur ? 'true' : 'false');
        b.addEventListener('click', function () { if (!S.Board.isOpen() && c !== cur) { cur = c; render(); } });
        chips.appendChild(b);
      });
    }
    function moveInd() {
      var on = $$('button', chips).filter(function (b) { b.setAttribute('aria-pressed', b.textContent === cur ? 'true' : 'false'); return b.textContent === cur; })[0];
      if (!on) return;
      ind.style.width = on.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    }

    function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
    function render() {
      list = all.filter(function (v) { return cur === 'All' || v.category === cur; });
      count.textContent = list.length;
      empty.hidden = list.length > 0;
      grid.classList.remove('dim');
      grid.innerHTML = list.map(function (v, i) {
        return '<div class="tilew tin" style="animation-delay:' + (0.05 + Math.min(i, 18) * 0.06).toFixed(2) + 's"><button type="button" class="vt" data-k="' + i + '" aria-label="Play Reel ' + v.num + (v.category ? ', ' + esc(v.category) : '') + '" style="--pv:' + esc(S.pvVar(v)) + ';--ps:' + esc(S.psVar(v)) + '">' +
          '<span class="vt-shade" aria-hidden="true"></span><span class="vt-glare" aria-hidden="true"></span><span class="vt-n">' + v.num + '</span>' +
          (v.category ? '<span class="vt-tag">' + esc(v.category) + '</span>' : '') + '</button></div>';
      }).join('');
      els = $$('.vt', grid);
      moveInd();
    }
    render();
    window.addEventListener('resize', moveInd);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);

    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.vt');
      if (!b) return;
      b.style.transition = 'none';
      unhover();
      void b.offsetWidth;
      setTimeout(function () { b.style.transition = ''; }, 50);
      S.Board.open(list, Number(b.getAttribute('data-k')), {
        getEl: function (i) { return els[i]; }, rot: 0, radius: S.mobileMQ.matches ? 12 : 16,
        onState: function (on) { sec.classList.toggle('frozen', on); }
      });
    });

    var hov = null;
    function unhover() {
      if (hov) { hov.classList.remove('hov'); hov.style.transform = ''; hov = null; }
      grid.classList.remove('dim');
    }
    if (S.finePointer.matches) {
      grid.addEventListener('mousemove', function (e) {
        if (S.Board.isOpen()) return;
        var b = e.target.closest('.vt');
        if (!b) { unhover(); return; }
        if (hov !== b) { unhover(); hov = b; b.classList.add('hov'); grid.classList.add('dim'); }
        var r = b.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        b.style.transform = 'rotateX(' + (-(py - 0.5) * 18).toFixed(1) + 'deg) rotateY(' + ((px - 0.5) * 22).toFixed(1) + 'deg) translateY(-8px) scale(1.04)';
        b.style.setProperty('--gx', (px * 100).toFixed(1) + '%'); b.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
      grid.addEventListener('mouseleave', unhover);
    }
  });
})();
