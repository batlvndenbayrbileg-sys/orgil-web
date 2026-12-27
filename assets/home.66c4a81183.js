(function () {
  'use strict';

  // Нэг асуулт: дарсан хариуг шалгаж, тайлбарыг нь гаргана.
  document.querySelectorAll('.ask').forEach(function (ask) {
    var why = ask.querySelector('.why');
    ask.querySelectorAll('.opt').forEach(function (button) {
      button.addEventListener('click', function () {
        var ok = button.dataset.ok === '1';
        ask.querySelectorAll('.opt').forEach(function (b) { b.classList.remove('wrong', 'right'); });
        button.classList.add(ok ? 'right' : 'wrong');
        var lead = document.createElement('b');
        lead.textContent = ok ? 'Зөв. ' : 'Арай биш. ';
        why.replaceChildren(lead, ok ? why.dataset.why : 'Дахиад нэг бодоод үз.');
      });
    });
  });

  // Кино: харагдах үед л татаж, дуугүй тоглуулна. Хөдөлгөөн багасгасан, дата хэмнэсэн бол зөвхөн товчоор.
  var film = document.getElementById('film');
  var video = document.getElementById('film-video');
  var play = document.getElementById('film-play');
  var sound = document.getElementById('film-sound');
  var saver = navigator.connection && navigator.connection.saveData;
  var auto = !saver && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  function start() {
    if (!video.src) video.src = video.dataset.src;
    var p = video.play();
    if (p) p.catch(function () {});
  }
  function labels() {
    var on = !video.paused, loud = !video.muted;
    film.classList.toggle('playing', on);
    film.classList.toggle('loud', loud);
    play.setAttribute('aria-label', on ? play.dataset.pause : play.dataset.play);
    sound.setAttribute('aria-label', loud ? sound.dataset.on : sound.dataset.off);
  }
  ['play', 'pause', 'volumechange'].forEach(function (e) { video.addEventListener(e, labels); });
  play.addEventListener('click', function () {
    if (video.paused) { auto = true; start(); } else { auto = false; video.pause(); }
  });
  sound.addEventListener('click', function () {
    if (video.muted) { video.muted = false; video.currentTime = 0; auto = true; start(); } else { video.muted = true; }
  });
  new IntersectionObserver(function (entries) {
    var seen = entries[entries.length - 1].isIntersecting;
    if (seen && auto) start(); else if (!seen) video.pause();
  }, { threshold: 0.35 }).observe(film);
})();
