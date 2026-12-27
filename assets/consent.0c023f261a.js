// Холбоосын token нь fragment-д (#t=..., #r=...) тул байршуулагчийн логт очихгүй. API-ийн хаягийг build.py config.json-д бичнэ.
(function () {
  'use strict';
  if (window.top !== window.self) return; // frame.js мэдэгдэл гаргана, товчнууд идэвхгүй хэвээр
  document.querySelectorAll('button[disabled]').forEach(function (b) { b.disabled = false; });
  var TEXT_VERSION = 'v2';
  var $ = function (id) { return document.getElementById(id); };
  var m = /^#([tr])=([0-9a-f]{64})$/.exec(location.hash);
  var token = m ? m[2] : null, api = null, busy = false;
  var TEXT = {
    pending: 'Доорх зүйлсийг уншаад сонголтоо хийнэ үү.',
    granted: 'Та зөвшөөрөл өгсөн байна. Баярлалаа.',
    declined: 'Та зөвшөөрөөгүй. Хүсэлт 24 цагийн дараа устна. Апп зочин горимоор үргэлжилнэ.',
    expired: 'Холбоосын хугацаа дууссан. Хүүхдээсээ аппаас дахин илгээхийг хүснэ үү.',
    withdrawn: 'Зөвшөөрөл буцаагдсан. Серверийн өгөгдөл 30 хоногийн дараа устна, зөвшөөрлийн бүртгэл үлдэнэ.',
    not_adult: 'Зөвшөөрлийг 18 нас хүрсэн эцэг эх, асран хамгаалагч өгнө.',
    invalid: 'Заавал гэсэн хоёр сонголтыг тэмдэглэж, төрсөн оноо оруулна уу.',
    reload: 'Зөвшөөрлийн бичвэр шинэчлэгдсэн. Хуудсаа дахин ачаална уу.',
    rate: 'Хэт олон оролдлого. Нэг цагийн дараа дахин оролдоно уу.',
    bad: 'Холбоос буруу эсвэл хүчингүй болсон.',
    net: 'Холбогдож чадсангүй. Дахин оролдоно уу.'
  };
  function show(status, text) {
    $('msg').textContent = text || TEXT[status] || TEXT.bad;
    $('form').hidden = status !== 'pending';
    $('granted').hidden = status !== 'granted';
  }
  function call(body) {
    return fetch(api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), referrerPolicy: 'no-referrer', credentials: 'omit' })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j || {} }; }); });
  }
  function run(body, onOk) {
    if (busy) return;
    busy = true;
    call(body).then(function (r) {
      busy = false;
      if (r.body.ok) return onOk(r.body);
      var c = r.body.code;
      if (c === 'not_adult') $('msg').textContent = TEXT.not_adult;
      else if (c === 'consent_expired') show('expired');
      else if (c === 'rate_limited') $('msg').textContent = TEXT.rate;
      else if (c === 'invalid_request' && body.action === 'decide') $('msg').textContent = TEXT.invalid;
      else if (c === 'not_found' || c === 'invalid_request') show('bad');
      else $('msg').textContent = TEXT.net;
    }).catch(function () { busy = false; $('msg').textContent = TEXT.net; });
  }
  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var year = parseInt($('year').value, 10);
    if (!$('c_data').checked || !$('c_ai').checked || !(year >= 1900)) { $('msg').textContent = TEXT.invalid; return; }
    run({ action: 'decide', token: token, decision: 'grant', birth_year: year, text_version: TEXT_VERSION,
      choices: { data: true, ai_cloud: true, free_ask: $('c_free').checked, voice: $('c_voice').checked, league: $('c_league').checked } },
      function (b) { show(b.status); });
  });
  $('decline').addEventListener('click', function () {
    run({ action: 'decide', token: token, decision: 'decline', text_version: TEXT_VERSION, choices: {} }, function (b) { show(b.status); });
  });
  $('revoke').addEventListener('click', function () {
    run({ action: 'revoke', token: token }, function (b) { show(b.status); });
  });
  if (!token) { show('bad'); return; }
  fetch('config.json', { cache: 'no-store', credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (cfg) {
    if (!cfg || typeof cfg.api !== 'string' || cfg.api.indexOf('https://') !== 0) throw new Error('config');
    api = cfg.api;
    run({ action: 'view', token: token }, function (b) {
      if (b.status === 'pending' && b.text_version !== TEXT_VERSION) { show('reload', TEXT.reload); return; }
      show(b.status);
    });
  }).catch(function () { $('msg').textContent = TEXT.net; });
})();
