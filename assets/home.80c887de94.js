(function () {
  'use strict';

  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saver = navigator.connection && navigator.connection.saveData;
  function all(q, from) { return Array.prototype.slice.call((from || document).querySelectorAll(q)); }

  // ------------------------------------------------- долоон оргил
  var stage = document.getElementById('grades'), dawn = document.getElementById('dawn'), canvas = document.getElementById('range');
  var radios = all('.peaks input'), labels = all('.peaks label'), panels = all('.grade'), tally = document.getElementById('tally');
  var at = null, lit = [], seen = new Set(), mode = 'stage';
  var middle = all('.trail,.exams,.tutors,.parents'), stops = all('.step,.exams,.tutors,.parents');
  var world = null;
  try { world = window.Range && window.Range.start(canvas, { still: calm, ratio: innerWidth < 760 ? 1.5 : 1.75 }); } catch (e) { world = null; }

  function speed(s) { return calm ? 0 : s; }
  function scene() { return at === null ? 'range' : 'g' + at; }

  function place() {   // тоо бүрийг өөрийнх нь оргилын дээр байрлуулна
    if (at !== null || mode !== 'stage') return;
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

  // Дунд хэсгүүд: гүйлгэсэн хэмжээгээр камер шөнийн замаар урагшилна.
  function way(jump) {
    var mid = innerHeight / 2, last = null, s = 0;
    for (var i = 0; i < stops.length; i++) {
      var r = stops[i].getBoundingClientRect(), y = r.top + r.height / 2;
      if (y > mid) { s = last === null ? 0 : i - 1 + (mid - last) / (y - last); break; }
      last = y; s = i;
    }
    world.path(s, jump || calm);
  }
  function run() {
    if (!world) return;
    var want = seen.has(stage) ? 'stage' : seen.has(dawn) ? 'dawn' : middle.some(function (m) { return seen.has(m); }) ? 'way' : '';
    if (want && want !== mode) {
      if (want === 'stage') world.go(scene(), 0);
      else {
        world.lift(0);
        if (want === 'way') { way(mode === 'stage'); world.go('path', mode === 'stage' ? 0 : speed(2)); }
        else world.go('summit', speed(5));
      }
      dawn.classList.toggle('up', want === 'dawn');
      mode = want;
    }
    if (want) world.play(); else world.pause();
  }
  if (world) {
    root.classList.add('gl');
    world.onframe = place;
    world.go('range', 0);
    world.play();
    requestAnimationFrame(function () { requestAnimationFrame(function () { canvas.classList.add('on'); }); });
    new ResizeObserver(function () { world.resize(); }).observe(canvas);
    addEventListener('scroll', function () { if (mode === 'stage') world.lift(Math.min(1, scrollY / innerHeight) * (calm ? 0 : 1)); else if (mode === 'way') way(); }, { passive: true });
    if (!calm && matchMedia('(hover: hover)').matches) addEventListener('pointermove', function (e) { world.sway(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }, { passive: true });
    canvas.addEventListener('webglcontextlost', function () { root.classList.remove('gl'); labels.forEach(function (l) { l.style.transform = ''; }); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var ok = e.intersectionRatio > 0 && (e.target !== dawn || e.intersectionRect.height > innerHeight * .3);
        if (ok) seen.add(e.target); else seen.delete(e.target);
      });
      run();
    }, { threshold: [0, .1, .2, .3] });
    [stage, dawn].concat(middle).forEach(function (m) { io.observe(m); });
  }

  // Кино: нэг нь нээлттэй, бусад нь хажууд нь эвхээтэй. Утсан дээр хажуу тийш гүйлгэнэ. Нээлттэйг нь л татаж, дуугүй тоглоно.
  var reel = document.querySelector('.reel'), open = 0, auto = !saver && !calm, inView = false;
  var films = all('.film').map(function (film, i) {
    var video = film.querySelector('video'), play = film.querySelector('.film-play'), sound = film.querySelector('.film-sound');
    if (film.classList.contains('on')) open = i;
    function state() {
      var on = !video.paused, loud = !video.muted;
      film.classList.toggle('playing', on);
      film.classList.toggle('loud', loud);
      play.setAttribute('aria-label', on ? play.dataset.pause : play.dataset.play);
      sound.setAttribute('aria-label', loud ? sound.dataset.on : sound.dataset.off);
    }
    ['play', 'pause', 'volumechange'].forEach(function (e) { video.addEventListener(e, state); });
    play.addEventListener('click', function () { auto = video.paused; pick(i); if (auto) start(i); else video.pause(); });
    sound.addEventListener('click', function () {
      if (video.muted) { auto = true; pick(i); video.muted = false; video.currentTime = 0; start(i); } else video.muted = true;
    });
    film.querySelector('.film-open').addEventListener('click', function () { pick(i); play.focus({ preventScroll: true }); if (!saver && !calm) { auto = true; start(i); } });
    new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting && reel.scrollWidth > reel.clientWidth + 4) pick(i); }, { root: reel, threshold: .7 }).observe(film);
    return { film: film, video: video };
  });
  function start(i) {
    var v = films[i].video, p;
    if (!v.src) v.src = v.dataset.src;
    p = v.play(); if (p) p.catch(function () {});
  }
  function pick(i) {
    if (i === open) return;
    films[open].video.pause(); films[open].video.muted = true; films[open].film.classList.remove('on');
    open = i; films[i].film.classList.add('on');
    if (inView && auto) start(i);
  }
  new IntersectionObserver(function (e) {
    inView = e[e.length - 1].isIntersecting;
    if (inView && auto) start(open); else if (!inView) films[open].video.pause();
  }, { threshold: .3 }).observe(reel);
})();
