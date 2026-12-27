// Өөр сайт энэ хуудсыг frame дотор нууж, товчийг нь дарамгүй болгоно (clickjacking).
if (window.top !== window.self) {
  document.documentElement.classList.add('framed');
  document.addEventListener('DOMContentLoaded', function () {
    var p = document.createElement('p');
    p.className = 'framed-note';
    p.textContent = 'Аюулгүй байдлын үүднээс энэ хуудас өөр сайтын дотор ажиллахгүй. Шинэ цонхонд ' + location.host + ' хаягаар нээнэ үү.';
    document.getElementById('main').replaceChildren(p);
  });
}
