/* اسأل بطّور – Battoor AI
   - الوضع الذكي: يرسل السؤال إلى وسيط Google Apps Script (رابطه فقط في assistant/config.js).
     مفتاح Gemini محفوظ في Script Properties على خادم Google، ولا يصل أبدًا إلى هذه الصفحة.
   - الوضع المحلي: إذا لم يُضبط الوسيط أو تعذّر الاتصال، يجيب بطّور من بنك تلميحات متدرّج داخل الصفحة.
   - يتوقف تمامًا أثناء الاختبار التشخيصي وتقويم المسارات والتقويم المستقل.
   - لا يحفظ اسمًا ولا يرسل بيانات شخصية؛ المحادثة تُمسح عند «محادثة جديدة» أو إغلاق الصفحة. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var PROXY = (window.BATTOOR_PROXY_URL || '').trim();
  var params = new URLSearchParams(location.search);
  var OBJECTIVE = 'أن يحكم التلميذ على صلاحية خمس دوائر كهربائية لإضاءة المصباح، مبررًا حكمه بدليل علمي (اكتمال المسار أو وجود فجوة، ونوع المادة موصلة أو عازلة)، بحيث يصحّ حكمه ودليله معًا في 4 دوائر من 5 على الأقل.';
  var PATHS = {
    1: { name: 'بيتي المضيء', start: 'w1-tour.html', focus: 'الأجهزة الكهربائية في البيت ومصادر الكهرباء (المقبس والبطارية) والسلامة الكهربائية' },
    2: { name: 'مختبر الدوائر', start: 'w2-lab.html', focus: 'أجزاء الدائرة الكهربائية، والدائرة المكتملة والمقطوعة، والمواد الموصلة والعازلة' },
    3: { name: 'المهندس الصغير', start: 'w3-corniche.html', focus: 'الحكم على صلاحية الدوائر وتبرير الحكم بدليل علمي، وتصميم حلول لإضاءة الكورنيش' }
  };

  /* ---------- قفل التقويم ---------- */
  var ASSESS = /(diagnostic|w1-check|w-goal-check|final\.html|goal|assess|check)/i;
  var ref = document.referrer || '';
  var locked = params.get('lock') === '1' || params.get('mode') === 'assessment' ||
               (ref && ASSESS.test(ref) && !/battoor-ai/.test(ref));
  try { if (sessionStorage.getItem('bt_assess') === '1') locked = true; } catch (e) {}
  if (locked) {
    $('main').hidden = true; $('form').hidden = true; $('lock').hidden = false;
    $('modeTag').textContent = 'متوقف أثناء التقويم';
    $('modeTag').className = 'mode off'; $('modeTag').style.display = '';
    return;
  }

  /* ---------- الحالة ---------- */
  var path = Number(params.get('w')) || 0;
  if (!PATHS[path]) { try { path = Number(sessionStorage.getItem('bt_w')) || 0; } catch (e) { path = 0; } }
  if (!PATHS[path] && /w1-/.test(ref)) path = 1;
  if (!PATHS[path] && /w2-/.test(ref)) path = 2;
  if (!PATHS[path] && /w3-/.test(ref)) path = 3;
  var history = [];            // آخر الرسائل فقط، في الذاكرة
  var lastTopic = null, hintLevel = 0;
  var muted = false; try { muted = localStorage.getItem('bt_mute') === '1'; } catch (e) {}
  var smart = !!PROXY;
  setMode();

  function setMode() {
    var t = $('modeTag');
    t.textContent = ''; t.className = 'mode'; t.style.display = 'none';
  }

  /* ---------- الأصوات والحركة ---------- */
  var actx = null;
  function beep(f1, f2, dur) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f1, actx.currentTime);
      o.frequency.exponentialRampToValueAtTime(f2, actx.currentTime + dur);
      g.gain.setValueAtTime(0.12, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
    } catch (e) {}
  }
  function playFile(src) {
    if (muted) return;
    try { var a = new Audio(src); a.volume = 0.8; a.play().catch(function () {}); } catch (e) {}
  }
  function pose(cls, img) {
    var h = $('btHead'); h.className = 'bt ' + cls; if (img) h.src = 'img/battoor/' + img + '.png';
  }
  var arVoice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^ar/i.test(x.lang); });
    return v[0] || null;
  }
  if ('speechSynthesis' in window) { arVoice = pickVoice(); speechSynthesis.onvoiceschanged = function () { arVoice = pickVoice(); }; }
  function speak(text) {
    if (muted || !('speechSynthesis' in window)) return false;
    arVoice = arVoice || pickVoice();
    if (!arVoice) return false;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, ''));
    u.lang = arVoice.lang; u.voice = arVoice; u.rate = 0.92;
    u.onstart = function () { pose('talk'); };
    u.onend = function () { pose('', 'wave'); if (window.__btAfterSpeak) window.__btAfterSpeak(); };
    speechSynthesis.speak(u); return true;
  }

  /* ---------- عرض الرسائل ---------- */
  function add(who, text, links) {
    var m = document.createElement('div'); m.className = 'msg ' + who;
    if (who === 'bot') { var i = document.createElement('img'); i.src = 'img/battoor/point.png'; i.alt = ''; m.appendChild(i); }
    var b = document.createElement('div'); b.className = 'b'; b.textContent = text;
    (links || []).forEach(function (l) {
      b.appendChild(document.createElement('br'));
      var a = document.createElement('a'); a.href = l[1]; a.textContent = l[0]; b.appendChild(a);
    });
    m.appendChild(b); $('chat').appendChild(m); $('chat').scrollTop = 1e6;
    if (who === 'me' || history.length) try { $('chat').scrollIntoView({ block: 'end', behavior: 'smooth' }); } catch (e) {}
    return m;
  }
  function bot(text, links, sayIt) {
    add('bot', text, links);
    history.push({ role: 'model', text: text }); history = history.slice(-8);
    if (sayIt && !speak(text) && window.__btAfterSpeak) window.__btAfterSpeak();
  }

  /* ---------- حماية التقويم ---------- */
  var LEAK = /(إجاب[ةه]\s*(الاختبار|التقويم|السؤال)|حل\s*(الاختبار|التقويم)|أعطني\s*الإجابة|ما\s*الإجابة\s*الصحيحة|الجواب\s*الصحيح|حمد|ريم|عائشة|جاسم|يوسف|القرار\s*الأخير|الاختبار\s*التشخيصي)/;
  var NOANSWER = 'لن أعطيك الإجابة مباشرة، لأنك تستطيع الوصول إليها بنفسك! 💪\nلنفكر معًا: انظر إلى الدائرة، وتتبّع المسار بإصبعك من طرف البطارية إلى الطرف الآخر. هل المسار مكتمل؟ وهل كل الأجزاء مصنوعة من مواد موصلة؟';

  /* ---------- بنك التلميحات المحلي ---------- */
  var TOPICS = [
    { id: 'gap', re: /(لا\s*يضيء|ما\s*يضي|انطفأ|مقطوع|فجوة|انقطع|مفتوح)/,
      hints: ['سؤال رائع! تخيّل أن الكهرباء تمشي في طريق. ماذا يحدث لو كان في الطريق حفرة؟',
              'تتبّع المسار بإصبعك من طرف البطارية إلى المصباح ثم إلى الطرف الآخر. هل وجدت مكانًا ينقطع فيه الطريق؟',
              'إذا وجدت فجوة، فالدائرة مقطوعة. والدليل العلمي هنا: «المسار غير مكتمل». فكيف تصلحها؟'] },
    { id: 'conductor', re: /(موصل|عازل|بلاستيك|خشب|معدن|حديد|نحاس|مطاط|ورق|ملعق|مسمار|قلم)/,
      hints: ['فكّر: من أي مادة صُنع هذا الشيء؟ معدن أم بلاستيك أم خشب؟',
              'المواد التي تسمح بمرور الكهرباء نسميها موصلة، والتي تمنعها نسميها عازلة. إلى أي مجموعة تظن أن مادتك تنتمي؟',
              'جرّب في المحاكي: ضع المادة في الفجوة. إذا أضاء المصباح فهي موصلة، وإذا لم يضئ فهي عازلة. ماذا لاحظت؟'] },
    { id: 'parts', re: /(أجزاء|بطاري|سلك|أسلاك|مصباح|مفتاح|دائرة)/,
      hints: ['الدائرة البسيطة تحتاج أجزاء تعمل معًا. هل تستطيع أن تذكر جزأين منها؟',
              'نحتاج: بطارية تعطي الكهرباء، وأسلاكًا تنقلها، ومصباحًا يضيء، ومفتاحًا يفتح الطريق ويغلقه. ما وظيفة المفتاح برأيك؟',
              'عندما نغلق المفتاح يكتمل المسار فيضيء المصباح، وعندما نفتحه تظهر فجوة. جرّبها في مختبر الدوائر!'] },
    { id: 'safety', re: /(سلام|خطر|مقبس|فيش|كهربتني|صعق|ماء|مبلل)/,
      hints: ['السلامة أولًا! لا نلمس المقبس أبدًا ولا نُدخل فيه أي شيء، ولا نلمس الأجهزة بأيدٍ مبللة.',
              'التجارب نجريها بالبطارية الصغيرة فقط، ومع معلمتك. وإذا رأيت سلكًا مكشوفًا فابتعد وأخبر شخصًا بالغًا.',
              'تذكّر: كهرباء البيت قوية وخطيرة، والبطارية الصغيرة آمنة للتجربة. أيهما نستخدم في الصف؟'] },
    { id: 'source', re: /(مصدر|مصادر|جهاز|أجهزة|بيت|منزل|تلفاز|ثلاج)/,
      hints: ['انظر حولك في البيت: أي الأجهزة تعمل بالكهرباء؟',
              'بعض الأجهزة نوصلها بالمقبس، وبعضها يعمل بالبطارية. هل تعرف جهازًا من كل نوع؟',
              'جهاز التحكم عن بعد يعمل بالبطارية، والثلاجة تعمل من المقبس. صنّف أنت جهازين آخرين!'] }
  ];
  var FN = {
    explain: function () { return path === 1 ? 'في مسار «بيتي المضيء» نتعلم أن الأجهزة تحتاج مصدرًا للكهرباء: المقبس أو البطارية، وأن السلامة تأتي أولًا. اسألني عن أي جهاز أو مصدر!' :
      path === 3 ? 'المهندس الصغير يحكم على الدائرة بدليلين: هل المسار مكتمل أم فيه فجوة؟ وهل المواد موصلة أم عازلة؟ اكتب لي ما تراه في دائرتك، وسأساعدك على التفكير.' :
      'الدائرة الكهربائية طريق مغلق تمشي فيه الكهرباء من البطارية، عبر الأسلاك، إلى المصباح، ثم تعود إلى البطارية. إذا انقطع الطريق في أي مكان لا يضيء المصباح.'; },
    think: function () {
      if (lastTopic) { hintLevel = Math.min(hintLevel + 1, lastTopic.hints.length - 1); return lastTopic.hints[hintLevel]; }
      return 'لنفكر خطوة خطوة 🔍\n١) ماذا ترى في الدائرة؟\n٢) هل المسار مكتمل؟\n٣) هل المواد موصلة؟\nاكتب لي إجابتك عن السؤال الأول.'; },
    example: function () { return path === 1 ? 'مثال: المروحة الصغيرة تعمل بالبطارية، والغسالة تعمل من المقبس. فكّر أنت في مثال ثالث!' :
      'مثال: دائرة فيها بطارية ومصباح، ولكن بين السلك والمصباح مسطرة بلاستيكية. البلاستيك عازل، لذلك لا تمر الكهرباء ولا يضيء المصباح. ماذا لو استبدلنا المسطرة بمسمار حديدي؟'; },
    practice: function () { var q = [
        'تدريب: دائرة فيها بطارية وأسلاك ومصباح، لكن أحد الأسلاك غير متصل بالبطارية. هل يضيء المصباح؟ اكتب حكمك ودليلك.',
        'تدريب: وضعنا ملعقة معدنية في فجوة الدائرة. هل يضيء المصباح؟ ولماذا؟',
        'تدريب: وضعنا قطعة خشب في فجوة الدائرة. هل يضيء المصباح؟ ما الدليل؟',
        'تدريب: الدائرة مكتملة، لكن المفتاح مفتوح. هل يضيء المصباح؟'];
      return q[Math.floor(Math.random() * q.length)] + '\n(هذا تدريب للتعلّم وليس من أسئلة التقويم.)'; },
    tech: function () { return 'لا بأس، لنحلّها معًا 🛠️\n• إذا لم يظهر النموذج ثلاثي الأبعاد: أعد تحميل الصفحة، واسمح للمتصفح باستخدام الكاميرا.\n• إذا لم تسمع الصوت: ارفع صوت الجهاز وتأكد أن زر 🔈 غير مكتوم.\n• إذا لم يفتح رابط: تأكد من اتصال الإنترنت.\n• وإذا استمرت المشكلة: أخبر معلمتك.'; }
  };

  function localAnswer(q) {
    if (LEAK.test(q)) return NOANSWER;
    for (var i = 0; i < TOPICS.length; i++) {
      if (TOPICS[i].re.test(q)) {
        if (lastTopic === TOPICS[i]) hintLevel = Math.min(hintLevel + 1, TOPICS[i].hints.length - 1);
        else { lastTopic = TOPICS[i]; hintLevel = 0; }
        return TOPICS[i].hints[hintLevel] + (hintLevel < TOPICS[i].hints.length - 1 ? '\n(إذا احتجت تلميحًا آخر اضغط 🔍)' : '');
      }
    }
    return 'أنا بطّور، أعرف الكهرباء فقط! ⚡ اسألني عن الدائرة الكهربائية، أو المواد الموصلة والعازلة، أو السلامة.';
  }

  /* ---------- الاتصال بالوسيط ---------- */
  function clean(q) { return q.replace(/\S+@\S+/g, '[محذوف]').replace(/\d{5,}/g, '[محذوف]').slice(0, 300); }
  function ask(q, fn) {
    var typing = add('bot', 'بطّور يفكّر…'); typing.classList.add('typing');
    pose('think', 'think');
    var done = function (text) {
      typing.remove(); pose('cheer', 'celebrate'); playFile('audio/r_success.mp3');
      setTimeout(function () { pose('', 'wave'); }, 1900);
      bot(text, null, true);
    };
    if (!smart || fn === 'tech') { setTimeout(function () { done(fn && FN[fn] ? FN[fn]() : localAnswer(q)); }, 600); return; }
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    fetch(PROXY, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctrl && ctrl.signal,
      body: JSON.stringify({ q: clean(q), fn: fn || '', w: path, history: history.slice(-6) }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { clearTimeout(t); done(d && d.answer ? String(d.answer) : localAnswer(q)); })
      .catch(function () { clearTimeout(t); smart = false; setMode(); done(localAnswer(q)); });
  }

  function send(q, fn) {
    q = (q || '').trim(); if (!q) return;
    add('me', q); history.push({ role: 'user', text: clean(q) }); history = history.slice(-8);
    beep(520, 880, 0.18);
    if (LEAK.test(q)) { setTimeout(function () { bot(NOANSWER, null, true); }, 400); return; }
    ask(q, fn);
  }

  /* ---------- الأزرار ---------- */
  function setPath(n) {
    path = n; try { sessionStorage.setItem('bt_w', String(n)); } catch (e) {}
    document.querySelectorAll('.pill[data-w]').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.w) === n)); });
  }
  document.querySelectorAll('.pill[data-w]').forEach(function (b) {
    b.addEventListener('click', function () {
      setPath(Number(b.dataset.w)); beep(660, 990, 0.12);
      bot('رائع! نحن الآن في مسار «' + PATHS[path].name + '». سنركّز على: ' + PATHS[path].focus + '. بماذا أساعدك؟', null, true);
    });
  });
  var LABEL = { explain: 'اشرح لي', think: 'ساعدني على التفكير', example: 'أعطني مثالًا', practice: 'لنتدرب معًا', tech: 'أواجه مشكلة تقنية' };
  document.querySelectorAll('.fn').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.f;
      if (f === 'listen') {
        var last = [].slice.call(document.querySelectorAll('.msg.bot .b')).pop();
        var txt = last ? last.textContent : '';
        if (muted) { muted = false; $('mute').setAttribute('aria-pressed', 'false'); $('mute').textContent = '🔈 الصوت'; }
        if (!speak(txt)) bot('جهازك لا يحتوي صوتًا عربيًا للقراءة. اطلب من معلمتك تفعيل الصوت العربي في إعدادات الجهاز، أو اقرأ رسالتي معي ببطء. 🙂');
        return;
      }
      if (f === 'guide') {
        add('me', 'أرشدني في رحلتي');
        var p = PATHS[path];
        bot(p ? 'أنت في مسار «' + p.name + '». أكمل محطاته بالترتيب، ثم ارجع إلى البوابة لتأخذ شارتك. وتذكّر هدف رحلتنا: أن تحكم على الدوائر وتبرّر حكمك بدليل علمي.' :
          'رحلة النور: الاختبار التشخيصي يحدد مسارك، ثم تكمل محطات مسارك، ثم تقويم المسار، وأخيرًا التقويم المستقل «القرار الأخير». اختر مسارك من الأعلى لأرشدك أكثر.',
          p ? [['⬅ افتح محطات مسار ' + p.name, p.start], ['🗺️ بوابة الرحلة', 'portal.html']] : [['🗺️ بوابة الرحلة', 'portal.html']], true);
        return;
      }
      if (f === 'book') {
        add('me', 'العودة إلى كتابي');
        bot('ارجع إلى تطبيق الكتاب الإلكتروني الذي فتحت منه رحلة النور، وتابع من الصفحة التي توقفت عندها. أراك قريبًا يا بطل! 📖', null, true);
        setTimeout(function () { if (document.referrer) try { window.history.back(); } catch (e) {} }, 2500);
        return;
      }
      add('me', LABEL[f]); history.push({ role: 'user', text: LABEL[f] }); beep(520, 880, 0.18);
      ask(LABEL[f], f);
    });
  });
  /* ---------- المحادثة الصوتية: بطّور يسمع ويتكلم ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var talk = false, rec = null, hearing = false;
  function micLabel() {
    var b = $('mic'); if (!b) return;
    b.textContent = hearing ? '👂 أسمعك…' : (talk ? '⏹ أوقف المحادثة' : '🎤 تكلّم مع بطّور');
    b.setAttribute('aria-pressed', String(talk));
  }
  function listen() {
    if (!SR || !talk || hearing) return;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    rec = new SR(); rec.lang = 'ar-SA'; rec.interimResults = false; rec.maxAlternatives = 1; rec.continuous = false;
    var got = false;
    rec.onstart = function () { hearing = true; micLabel(); pose('think', 'think'); };
    rec.onresult = function (e) {
      got = true; var t = (e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
      hearing = false; micLabel(); if (t.trim()) send(t); else listen();
    };
    rec.onerror = function (e) {
      hearing = false; micLabel();
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        talk = false; micLabel();
        bot('لم أستطع استخدام الميكروفون. اطلب من معلمتك السماح للمتصفح باستخدام الميكروفون، ثم اضغط 🎤 مرة أخرى.', null, false);
      }
    };
    rec.onend = function () {
      hearing = false; micLabel(); pose('', 'wave');
      if (!got && talk) setTimeout(function () { if (talk && !hearing) { talk = false; micLabel(); } }, 50);
    };
    try { rec.start(); } catch (err) { hearing = false; micLabel(); }
  }
  window.__btAfterSpeak = function () { if (talk) setTimeout(listen, 350); };
  if ($('mic')) {
    micLabel();
    $('mic').addEventListener('click', function () {
      if (!SR) {
        bot('متصفحك لا يدعم الاستماع الصوتي. جرّب Google Chrome، أو اضغط زر الميكروفون في لوحة المفاتيح واكتب بصوتك، وأنا أرد عليك بصوتي. 🙂', null, true);
        return;
      }
      if (talk) { talk = false; if (rec) try { rec.abort(); } catch (e) {} hearing = false; micLabel(); return; }
      talk = true;
      if (muted) { muted = false; try { localStorage.setItem('bt_mute', '0'); } catch (e) {} $('mute').setAttribute('aria-pressed', 'false'); $('mute').textContent = '🔈 الصوت'; }
      micLabel(); listen();
    });
  }
  $('form').addEventListener('submit', function (e) { e.preventDefault(); var q = $('q').value; $('q').value = ''; send(q); });
  $('mute').setAttribute('aria-pressed', String(muted)); $('mute').textContent = muted ? '🔇 مكتوم' : '🔈 الصوت';
  $('mute').addEventListener('click', function () {
    muted = !muted; try { localStorage.setItem('bt_mute', muted ? '1' : '0'); } catch (e) {}
    if (muted && 'speechSynthesis' in window) speechSynthesis.cancel();
    this.setAttribute('aria-pressed', String(muted)); this.textContent = muted ? '🔇 مكتوم' : '🔈 الصوت';
  });
  $('reset').addEventListener('click', function () {
    history = []; lastTopic = null; hintLevel = 0; $('chat').textContent = ''; greet();
  });

  function greet() {
    pose('wave', 'wave');
    bot(PATHS[path] ? 'مرحبًا يا بطل! أنا بطّور ⚡ أنت في مسار «' + PATHS[path].name + '». اضغط زرًّا من الأزرار، أو اكتب سؤالك عن الكهرباء.' :
      'مرحبًا يا بطل! أنا بطّور ⚡ اختر مسارك من الأعلى، ثم اضغط زرًّا أو اكتب سؤالك عن الكهرباء.');
  }
  if (PATHS[path]) setPath(path);
  greet();
  window.BATTOOR_AI = { objective: OBJECTIVE, local: localAnswer };
})();
