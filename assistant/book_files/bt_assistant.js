/*
 * مساعد بطّور الصوتي – للكتاب الإلكتروني (EPUB3)
 * ضعي رابط وسيط Google Apps Script في PROXY_URL فقط. المفتاح السري لا يوضع هنا أبدًا.
 * في صفحات التقويم: أضيفي data-battoor="off" إلى وسم body فلا يظهر المساعد.
 */
(function () {
  'use strict';
  var PROXY_URL = 'PASTE_APPS_SCRIPT_URL_HERE';

  if (document.body && document.body.getAttribute('data-battoor') === 'off') return;

  /* المهارات الضعيفة من نتيجة الاختبار التشخيصي المحفوظة على الجهاز (لا تُرسل) */
  var QMAP = [["m1",1],["m5",0],["m9",3],["m2",2],["m3",0],["m5",1],["m9",2],["m1",3],["m2",0],["m6",2],["m7",1],["m3",2],["m10",0],["m8",1],["m4",3],["m7",2],["m10",0],["m6",1],["m8",3],["m4",3]];
  function weakSkills() {
    try {
      var st = JSON.parse(localStorage.getItem('rahlat_alnoor_v3') || 'null');
      if (!st || !st.ans) return [];
      var ok = {}, tot = {};
      QMAP.forEach(function (m, i) { tot[m[0]] = (tot[m[0]] || 0) + 1; if (st.ans[i] === m[1]) ok[m[0]] = (ok[m[0]] || 0) + 1; });
      return Object.keys(tot).filter(function (k) { return (ok[k] || 0) < tot[k]; });
    } catch (e) { return []; }
  }

  /* أسئلة مقترحة لكل مهارة، مع جواب محلي يعمل دون إنترنت */
  var BANK = {
    m1: [['كيف أعرف أن الجهاز يعمل بالكهرباء؟', 'الجهاز الكهربائي يتوقف إذا لم تصله الكهرباء. فكّر: هل له سلك أو بطارية؟']],
    m2: [['من أين تأتي كهرباء جهاز التحكم؟', 'من بطارية صغيرة داخله. أما الثلاجة والغسالة فنوصلهما بالمقبس.']],
    m3: [['ماذا أفعل إذا كانت يدي مبللة؟', 'جفّف يديك أولًا، ولا تلمس الأجهزة أو المقابس. واطلب المساعدة من شخص بالغ.']],
    m4: [['كيف أعرف أن السلك خطر؟', 'إذا كان غلافه مقشورًا أو مقطوعًا فهو خطر. ابتعد عنه وأخبر شخصًا بالغًا.']],
    m5: [['ما شكل البطارية؟', 'البطارية أسطوانة لها طرفان، وهي التي تعطي الكهرباء للأجهزة الصغيرة.']],
    m6: [['ما عمل المفتاح؟', 'المفتاح نضغطه لنشغّل الجهاز أو نطفئه، مثل مفتاح النور على الجدار.']],
    m7: [['لماذا لا يضيء المصباح إذا انقطع السلك؟', 'لأن الكهرباء تحتاج طريقًا كاملًا من البطارية إلى المصباح ثم إلى البطارية. الفجوة تقطع الطريق.']],
    m8: [['ماذا يحدث إذا سحبنا القابس؟', 'ينفصل الجهاز عن مصدر الكهرباء فيتوقف عن العمل.']],
    m9: [['كيف أعرف أن الشيء من الفلز؟', 'الفلز لامع وصلب وبارد عند لمسه، مثل الملعقة والمسمار.']],
    m10: [['هل يكون في الشيء مادتان؟', 'نعم! المقلاة مثلًا وعاؤها من الفلز ومقبضها من الخشب.']]
  };
  var GENERAL = [['ما هي الدائرة الكهربائية؟', 'هي طريق كامل تسير فيه الكهرباء من البطارية إلى المصباح ثم تعود إلى البطارية.']];

  function speak(t) {
    try { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(t); u.lang = 'ar-SA'; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {}
  }
  function el(tag, attrs, text) { var e = document.createElement(tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (text) e.appendChild(document.createTextNode(text)); return e; }

  var fab = el('button', { id: 'bt-fab', type: 'button', 'aria-label': 'اسأل بطّور' });
  var img = el('img', { src: '../Images/bt_battoor.png', alt: 'بطّور' }); fab.appendChild(img);
  var panel = el('div', { id: 'bt-panel', role: 'dialog', 'aria-label': 'مساعد بطّور' });
  panel.appendChild(el('h3', null, 'اسأل بطّور عن الكهرباء'));
  var ans = el('div', { id: 'bt-answer', 'aria-live': 'polite' }, 'مرحبًا يا بطل! اختر سؤالًا أو اكتب سؤالك.');
  var chips = el('div', { 'class': 'bt-chips' });
  var row = el('div', { 'class': 'bt-row' });
  var q = el('input', { id: 'bt-q', type: 'text', maxlength: '200', placeholder: 'اكتب سؤالك هنا…', autocomplete: 'off' });
  var send = el('button', { 'class': 'bt-btn', type: 'button' }, 'اسأل');
  var listen = el('button', { 'class': 'bt-btn', type: 'button', 'aria-label': 'استمع' }, '🔊');
  row.appendChild(q); row.appendChild(send); row.appendChild(listen);
  panel.appendChild(ans); panel.appendChild(chips); panel.appendChild(row);
  panel.appendChild(el('p', { 'class': 'bt-note' }, 'بطّور مساعد ذكي يعمل بالذكاء الاصطناعي ويجيب عن الكهرباء فقط. لا تكتب اسمك أو معلوماتك الشخصية.'));
  document.body.appendChild(panel); document.body.appendChild(fab);

  var weak = weakSkills();
  var list = [];
  weak.forEach(function (s) { (BANK[s] || []).forEach(function (x) { list.push(x); }); });
  if (list.length < 3) GENERAL.concat(BANK.m7, BANK.m3).forEach(function (x) { if (list.indexOf(x) < 0) list.push(x); });
  list.slice(0, 4).forEach(function (x) {
    var c = el('button', { 'class': 'bt-chip', type: 'button' }, x[0]);
    c.addEventListener('click', function () { show(x[1]); });
    chips.appendChild(c);
  });

  function show(t) { ans.textContent = t; speak(t); }
  function localAnswer(text) {
    var all = GENERAL.slice(); Object.keys(BANK).forEach(function (k) { all = all.concat(BANK[k]); });
    var best = null, bestN = 0;
    all.forEach(function (x) { var n = x[0].split(/\s+/).filter(function (w) { return w.length > 2 && text.indexOf(w) >= 0; }).length; if (n > bestN) { bestN = n; best = x[1]; } });
    return best || 'سؤال جميل! اسأل معلمتك عنه، أو اختر سؤالًا من الأسئلة الجاهزة.';
  }
  function ask() {
    var text = (q.value || '').trim(); if (!text) return;
    ans.textContent = 'بطّور يفكّر…';
    if (!PROXY_URL || PROXY_URL.indexOf('http') !== 0 || !navigator.onLine) { show(localAnswer(text)); return; }
    fetch(PROXY_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ q: text, skill: weak.slice(0, 2).join(',') }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { show(d && d.answer ? d.answer : localAnswer(text)); })
      .catch(function () { show(localAnswer(text)); });
    q.value = '';
  }
  send.addEventListener('click', ask);
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(); });
  listen.addEventListener('click', function () { speak(ans.textContent); });
  fab.addEventListener('click', function () { panel.classList.toggle('open'); if (panel.classList.contains('open')) speak(ans.textContent); });
})();
