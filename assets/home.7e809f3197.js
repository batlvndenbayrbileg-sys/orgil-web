(function () {
  'use strict';

  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saver = navigator.connection && navigator.connection.saveData;
  function all(q, from) { return Array.prototype.slice.call((from || document).querySelectorAll(q)); }

  // ------------------------------------------------- долоон оргил
  var stage = document.getElementById('grades'), dawn = document.getElementById('dawn'), canvas = document.getElementById('range');
  var radios = all('.peaks input'), labels = all('.peaks label'), panels = all('.grade'), tally = document.getElementById('tally');
  var at = null, lit = [], seen = { stage: true, dawn: false }, risen = false;
  var world = null;
  try { world = window.Range && window.Range.start(canvas, { still: calm, ratio: innerWidth < 760 ? 1.5 : 1.75 }); } catch (e) { world = null; }

  function speed(s) { return calm ? 0 : s; }
  function scene() { return at === null ? 'range' : 'g' + at; }

  function place() {   // тоо бүрийг өөрийнх нь оргилын дээр байрлуулна
    if (at !== null || !seen.stage) return;
    var w = canvas.clientWidth, h = canvas.clientHeight, edge = 30;
    labels.forEach(function (label, i) {
      var p = world.peak(i); if (!p) return;
      var x = Math.min(w - edge, Math.max(edge, p.x * w));
      label.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (p.y * h).toFixed(1) + 'px) translate(-50%,-128%)';
    });
  }

  function show(i, focus) {
    at = i;
    stage.classList.toggle('at', i !== null);
    panels.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    radios.forEach(function (r, k) { r.checked = k === i; });
    if (world) world.go(scene(), speed(2.4));
    if (i !== null && focus) panels[i].querySelector('h2').focus({ preventScroll: true });
    if (stage.getBoundingClientRect().top < -80) stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }

  function next(from) {
    for (var k = 1; k < 7; k++) if (lit.indexOf((from + k) % 7) < 0) return (from + k) % 7;
    return null;
  }

  function ignite(i) {
    if (lit.indexOf(i) < 0) lit.push(i);
    labels[i].classList.add('lit');
    if (world) world.light(i);
    var left = 7 - lit.length, button = panels[i].querySelector('.next'), to = next(i);
    tally.textContent = left ? lit.length + ' гал аслаа. Үлдсэн ' + left + ' оргилоос дараагийнхаа руу ав.' : 'Долоон гал бүгд аслаа. Доошоо гүйлгээд үүр цайхыг хар.';
    button.textContent = to === null ? 'Үүр цайхыг харах' : (to + 6) + '-р ангийн оргил руу';
    button.hidden = false;
    var end = document.getElementById('dawn-tally');
    if (lit.length) end.textContent = left ? 'Чи ' + lit.length + ' гал асаалаа. Үлдсэн ' + left + ' нь чамайг хүлээж байна.' : 'Чи долоон галыг бүгдийг нь асаалаа.';
  }

  radios.forEach(function (r, i) { r.addEventListener('change', function () { show(i, true); }); });
  panels.forEach(function (panel, i) {
    var why = panel.querySelector('.why'), options = all('.opt', panel);
    options.forEach(function (button) {
      button.addEventListener('click', function () {
        var ok = button.dataset.ok === '1', lead = document.createElement('b');
        options.forEach(function (b) { b.classList.remove('wrong', 'right'); });
        button.classList.add(ok ? 'right' : 'wrong');
        lead.textContent = ok ? 'Зөв. ' : 'Арай биш. ';
        why.replaceChildren(lead, ok ? why.dataset.why : 'Дахиад нэг бодоод үз.');
        if (ok) ignite(i);
        panel.querySelector('.ask-act').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      });
    });
    panel.querySelector('.back').addEventListener('click', function () { show(null); radios[i].focus({ preventScroll: true }); });
    panel.querySelector('.next').addEventListener('click', function () {
      var to = next(i);
      if (to === null) dawn.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); else show(to, true);
    });
  });
  all('a[href="#grades"], a[href="/#grades"]').forEach(function (a) { a.addEventListener('click', function () { show(null); }); });
  root.classList.add('js');

  function run() {
    if (!world) return;
    if (seen.dawn && !seen.stage) {
      if (!risen) { risen = true; world.lift(0); world.go('camp', 0); world.go('summit', speed(5)); }
      dawn.classList.add('up');
    } else if (seen.stage && risen) { risen = false; dawn.classList.remove('up'); world.go(scene(), 0); }
    if (seen.stage || seen.dawn) world.play(); else world.pause();
  }
  if (world) {
    root.classList.add('gl');
    world.onframe = place;
    world.go('range', 0);
    world.play();
    requestAnimationFrame(function () { requestAnimationFrame(function () { canvas.classList.add('on'); }); });
    new ResizeObserver(function () { world.resize(); }).observe(canvas);
    addEventListener('scroll', function () { if (seen.stage) world.lift(Math.min(1, scrollY / innerHeight) * (calm ? 0 : 1)); }, { passive: true });
    if (!calm && matchMedia('(hover: hover)').matches) addEventListener('pointermove', function (e) { world.sway(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }, { passive: true });
    canvas.addEventListener('webglcontextlost', function () { root.classList.remove('gl'); labels.forEach(function (l) { l.style.transform = ''; }); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target === stage ? 'stage' : 'dawn'] = e.isIntersecting; });
      run();
    }, { threshold: [0, .12] });
    io.observe(stage); io.observe(dawn);
  }

  // Кино: эхнийх нь харагдах үед л татаж, дуугүй тоглоно. Хөдөлгөөн багасгасан, дата хэмнэсэн бол зөвхөн товчоор.
  var films = all('.film').map(function (film) {
    var video = film.querySelector('video'), play = film.querySelector('.film-play'), sound = film.querySelector('.film-sound');
    var auto = film.hasAttribute('data-auto') && !saver && !calm;
    function start() {
      if (!video.src) video.src = video.dataset.src;
      var p = video.play();
      if (p) p.catch(function () {});
    }
    function state() {
      var on = !video.paused, loud = !video.muted;
      film.classList.toggle('playing', on);
      film.classList.toggle('loud', loud);
      play.setAttribute('aria-label', on ? play.dataset.pause : play.dataset.play);
      sound.setAttribute('aria-label', loud ? sound.dataset.on : sound.dataset.off);
    }
    function alone() { films.forEach(function (f) { if (f.video !== video) { f.stop(); } }); }
    ['play', 'pause', 'volumechange'].forEach(function (e) { video.addEventListener(e, state); });
    play.addEventListener('click', function () {
      if (video.paused) { auto = true; alone(); start(); } else { auto = false; video.pause(); }
    });
    sound.addEventListener('click', function () {
      if (video.muted) { video.muted = false; video.currentTime = 0; auto = true; alone(); start(); } else { video.muted = true; }
    });
    new IntersectionObserver(function (entries) {
      var visible = entries[entries.length - 1].isIntersecting;
      if (visible && auto) start(); else if (!visible) video.pause();
    }, { threshold: 0.35 }).observe(film);
    return { video: video, stop: function () { auto = false; video.pause(); video.muted = true; } };
  });
})();
