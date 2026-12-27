// Нүүр хуудасны дунд хэсэг: тоон шулуун дээрх √2, асуулт, давталтын муруй, хувилбарын далбаанууд, түүдэг гал.
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(q, from) { return Array.prototype.slice.call((from || document).querySelectorAll(q)); }
  function id(n) { return document.getElementById(n); }
  function near(el, call) { new IntersectionObserver(function (e) { call(e[e.length - 1].isIntersecting); }, { rootMargin: '10%' }).observe(el); }

  // ------------------------------------------------- 1. Диагоналийг тоон шулуун руу буулгах
  (function () {
    var board = id('root-board'), svg = board.querySelector('svg'), slider = board.querySelector('input'), out = id('root-found');
    var ray = svg.querySelector('.ray'), arc = svg.querySelector('.arc'), tips = all('.tip,.halo,.hit', svg);
    var X = 90, Y = 330, R = 230 * Math.SQRT2, held = false;
    function set(v) {   // v: 0 = квадратын орой, 45 = тоон шулуун
      v = Math.max(0, Math.min(45, v));
      var home = v > 42, a = (45 - (home ? 45 : v)) * Math.PI / 180, x = X + R * Math.cos(a), y = Y - R * Math.sin(a);
      ray.setAttribute('d', 'M' + X + ' ' + Y + 'L' + x.toFixed(1) + ' ' + y.toFixed(1));
      tips.forEach(function (c) { c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); });
      arc.style.strokeDashoffset = 1 - (home ? 1 : v / 45);
      slider.value = home ? 45 : v;
      slider.setAttribute('aria-valuetext', home ? 'Тоон шулуун дээр буулаа' : Math.round(v / 45 * 100) + ' хувь буусан');
      board.classList.toggle('moved', v > 0);
      if (home !== board.classList.contains('there')) {
        board.classList.toggle('there', home);
        out.textContent = home ? 'Яг энд: 1,41421… 1 ба 2-ын хооронд байдаг, хэзээ ч дуусахгүй, давтагдахгүй тоо.' : '';
      }
    }
    svg.addEventListener('pointerdown', function (e) {
      if (!e.target.classList.contains('hit')) return;
      held = true; svg.setPointerCapture(e.pointerId); e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) {
      if (!held) return;
      var m = svg.getScreenCTM().inverse(), x = e.clientX * m.a + e.clientY * m.c + m.e - X, y = Y - (e.clientX * m.b + e.clientY * m.d + m.f);
      set(45 - Math.atan2(Math.max(0, y), Math.max(1, x)) * 180 / Math.PI);
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { svg.addEventListener(n, function () { held = false; }); });
    slider.addEventListener('input', function () { set(+slider.value); });
    set(0);
  })();

  // ------------------------------------------------- 2. Асуулт
  (function () {
    var why = id('solve-why'), group = all('.numbers button');
    group.forEach(function (b) {
      b.addEventListener('click', function () {
        var ok = b.dataset.ok === '1', lead = document.createElement('b');
        group.forEach(function (o) { o.classList.remove('right', 'wrong'); });
        b.classList.add(ok ? 'right' : 'wrong');
        lead.textContent = ok ? 'Зөв. ' : 'Арай биш. ';
        why.replaceChildren(lead, b.dataset.why);
      });
    });
  })();

  // ------------------------------------------------- 3. Санах ой
  (function () {
    var fig = document.querySelector('.memory'), keys = all('.switch button');
    keys.forEach(function (b) {
      b.addEventListener('click', function () {
        keys.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        fig.classList.toggle('gone', !b.dataset.keep);
      });
    });
    if (calm) return;
    fig.classList.add('wait');
    new IntersectionObserver(function (e, me) { if (e[e.length - 1].isIntersecting) { fig.classList.remove('wait'); me.disconnect(); } }, { threshold: .5 }).observe(fig);
  })();

  // ------------------------------------------------- 4. Далбаанууд: хувилбар бүр нэг далбаа
  (function () {
    var canvas = id('flags'), c = canvas.getContext('2d'), buttons = all('.board button'), out = id('picked');
    // Хадагны таван өнгө
    var INK = ['#4f8df0', '#f3f4fb', '#e0503f', '#ffc41f', '#2f9e6b'], TEXT = ['#0d1a4a', '#1c1b33', '#fff', '#3a2500', '#04240f'];
    var flags = [], ropes = 0, W = 0, H = 0, on = -1, gust = 0, wind = 0, raf = 0, t0 = 0, seen = false;
    buttons.forEach(function (b, s) { b.dataset.flags.split(' ').forEach(function (f) { flags.push({ s: s, year: f.slice(0, 4), v: f.slice(4), glow: 0 }); }); });
    var font = getComputedStyle(document.documentElement).getPropertyValue('--display');

    function size() {
      var r = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * r; canvas.height = H * r; c.setTransform(r, 0, 0, r, 0, 0);
      var per = W < 620 ? 8 : W < 1000 ? 10 : 14;
      ropes = Math.ceil(flags.length / per);
      flags.forEach(function (f, i) { f.row = Math.floor(i / per); f.u = (i % per + .5) / per; f.w = W / per * .74; });
      draw(t0);
    }
    function rope(row, x, t) {   // олс: хоёр үзүүрээсээ унжсан муруй, салхинд бага зэрэг хөдөлнө
      var p = x / W, gap = H / (ropes + .35), tilt = (row % 2 ? 1 : -1) * gap * .16;
      return gap * (row + .12) + tilt * (p - .5) + 4 * p * (1 - p) * gap * .34 + Math.sin(t * 1.1 + row * 1.7 + p * 5) * 2.2;
    }
    function draw(t) {
      c.clearRect(0, 0, W, H);
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(230,235,255,.75)';
      for (var r = 0; r < ropes; r++) { c.beginPath(); for (var x = -4; x <= W + 8; x += 12) c.lineTo(x, rope(r, x, t)); c.stroke(); }
      flags.forEach(function (f, i) {
        var sel = on < 0 || f.s === on, k = on >= 0 && sel ? f.glow : 0, tall = H / (ropes + .35) * .72, w = f.w * (1 + .1 * k), h = Math.min(w * 1.18, tall) * (1 + .1 * k);
        var x0 = f.u * W - w / 2, N = 7, blow = (.16 + wind) * h, col = f.s % 5;
        c.globalAlpha = sel ? 1 : 1 - .8 * f.glow;
        var px, py, qx, qy;
        for (var n = 0; n <= N; n++) {
          var x = x0 + w * n / N, y = rope(f.row, x, t), ph = t * (2.3 + wind * 3) - n * .75 + i * .9 + f.row;
          var bx = x + blow * (.6 + .4 * Math.sin(t * 1.3 + i)) + Math.sin(ph) * w * .045, by = y + h * (1 - .05 * wind) + Math.cos(ph) * h * .055;
          if (n) {
            c.fillStyle = INK[col]; c.beginPath(); c.moveTo(px, py); c.lineTo(x + .6, y); c.lineTo(bx + .6, by); c.lineTo(qx, qy); c.fill();
            var sh = Math.sin(ph + .4) * .17;
            c.fillStyle = sh > 0 ? 'rgba(255,255,255,' + sh + ')' : 'rgba(10,14,50,' + -sh * 1.5 + ')'; c.fill();
          }
          px = x; py = y; qx = bx; qy = by;
        }
        if (sel) {   // он, хувилбарын үсэг: сонгосон үед тодорно
          var lean = blow * (.6 + .4 * Math.sin(t * 1.3 + i)) / h, a = on < 0 ? .85 : 1, ty = rope(f.row, x0 + w / 2, t);
          c.save(); c.globalAlpha *= a; c.transform(1, 0, lean, 1, x0 + w / 2, ty);
          c.fillStyle = TEXT[col]; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '800 ' + (w * .47).toFixed(1) + 'px ' + font; c.fillText(f.v, 0, h * .38);
          c.font = '700 ' + (w * .27).toFixed(1) + 'px ' + font; c.fillText(f.year, 0, h * .74);
          c.restore();
        }
      });
      c.globalAlpha = 1;
    }
    function tick(now) {
      raf = requestAnimationFrame(tick); t0 = now / 1000;
      wind += ((.12 + .1 * Math.sin(t0 * .37) + gust) - wind) * .06; gust *= .95;
      flags.forEach(function (f) { f.glow += ((on >= 0 ? 1 : 0) - f.glow) * .12; });
      draw(t0);
    }
    function run() { cancelAnimationFrame(raf); raf = 0; if (seen && !calm) raf = requestAnimationFrame(tick); }
    buttons.forEach(function (b, s) {
      b.addEventListener('click', function () {
        on = on === s ? -1 : s;
        buttons.forEach(function (o, i) { o.setAttribute('aria-pressed', String(i === on)); });
        gust = .55;
        out.textContent = on < 0 ? 'Хичээлээ сонго.' : b.textContent + ', ' + b.dataset.flags.split(' ').length + ' хувилбар. ' + b.parentNode.querySelector('p').textContent;
        if (calm) { flags.forEach(function (f) { f.glow = on < 0 ? 0 : 1; }); draw(1); }
      });
    });
    canvas.addEventListener('pointermove', function (e) { gust = Math.min(.8, gust + Math.abs(e.movementX || 0) * .006); }, { passive: true });
    near(canvas, function (v) { seen = v; run(); });
    new ResizeObserver(size).observe(canvas);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(t0); });
  })();

  // ------------------------------------------------- 5. Түүдэг гал
  try { if (window.Range && window.Range.flame(id('hearth'), calm)) id('hearth').classList.add('on'); } catch (e) { /* галгүй ч уншигдана */ }
})();
