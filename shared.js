// أدوات مشتركة: الصوت، وفقاعة بطّور، وتشخيص الجهاز. لا تُرسل أي بيانات.
const BXR = {
  speak(text) {
    try {
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = speechSynthesis.getVoices().find((v) => /^ar/i.test(v.lang));
      if (v) u.voice = v;
      u.lang = v ? v.lang : "ar-SA";
      u.rate = 0.9;
      speechSynthesis.speak(u);
    } catch (e) {}
  },
  // يشغّل تسجيلًا بشريًا من audio/<key>.mp3 إن وُجد، وإلا يقرأ النص بصوت الجهاز
  play(key, text) {
    if (BXR.cur) {
      try {
        BXR.cur.pause();
      } catch (e) {}
      BXR.cur = null;
    }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (!key) {
      BXR.speak(text);
      return;
    }
    const a = new Audio("audio/" + key + ".mp3");
    BXR.cur = a;
    a.onerror = () => {
      if (BXR.cur === a) BXR.speak(text);
    };
    a.play().catch(() => {
      if (BXR.cur === a) BXR.speak(text);
    });
  },
  say(text, speak = true, key) {
    const el = document.querySelector(".bubble .say");
    if (el) el.textContent = text;
    BXR.lastText = text;
    BXR.lastKey = key;
    if (speak) BXR.play(key, text);
  },
  log(line) {
    const d = document.getElementById("diag");
    if (d) d.textContent += line + "\n";
    console.log("[BXR]", line);
  },
  async diagnose() {
    BXR.log("UA: " + navigator.userAgent);
    BXR.log("Secure context (HTTPS): " + window.isSecureContext);
    BXR.log(
      "Camera API: " +
        !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
    );
    let xrAR = false,
      xrVR = false;
    if (navigator.xr) {
      try {
        xrAR = await navigator.xr.isSessionSupported("immersive-ar");
      } catch (e) {}
      try {
        xrVR = await navigator.xr.isSessionSupported("immersive-vr");
      } catch (e) {}
    }
    BXR.log(
      "WebXR: " +
        !!navigator.xr +
        " | immersive-ar: " +
        xrAR +
        " | immersive-vr: " +
        xrVR,
    );
    const a = document.createElement("a");
    BXR.log(
      "AR Quick Look: " +
        !!(a.relList && a.relList.supports && a.relList.supports("ar")),
    );
    BXR.log("Speech synthesis: " + ("speechSynthesis" in window));
    return { xrAR, xrVR };
  },
};
if ("speechSynthesis" in window) {
  speechSynthesis.onvoiceschanged = () => {};
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-listen]")) BXR.play(BXR.lastKey, BXR.lastText || "");
});

// وضعيات بطّور: تبدّل الصورة مع حركة قفزة صغيرة، وإن غابت صورة الوضعية تُستخدم البديلة
BXR.FALLBACK = { sad: "think", happy: "celebrate" };
BXR.pose = (n) => {
  const im = document.querySelector(".bubble img");
  if (!im) return;
  im.onerror = () => {
    const f = BXR.FALLBACK[n];
    im.onerror = null;
    if (f) im.src = "img/battoor/" + f + ".png";
  };
  im.src = "img/battoor/" + n + ".png";
  im.classList.remove("bxr-pop");
  void im.offsetWidth;
  im.classList.add("bxr-pop");
};
// حزين أولًا ثم يعود مشجّعًا
BXR.sadThen = (after = "think", ms = 1800) => {
  BXR.pose("sad");
  clearTimeout(BXR._moodT);
  BXR._moodT = setTimeout(() => BXR.pose(after), ms);
};

(function () {
  const css = document.createElement("style");
  css.textContent = `
  .bxr-pop{animation:bxrPop .5s cubic-bezier(.3,1.6,.5,1)}
  @keyframes bxrPop{0%{transform:scale(.6) rotate(-8deg)}100%{transform:none}}
  #bxrHello{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;
    background:radial-gradient(circle at 50% 40%,#fff8d6,#ffd54a 60%,#1b3f8f);cursor:pointer;transition:opacity .45s}
  #bxrHello img{width:min(360px,78vw);transform-origin:50% 100%;
    animation:bxrIn .7s cubic-bezier(.3,1.5,.5,1) both,bxrWave 1.1s .7s ease-in-out 2}
  #bxrHello small{position:absolute;bottom:6vh;font:600 16px system-ui;color:#0d2a6b;opacity:.75}
  @keyframes bxrIn{0%{transform:translateY(60vh) scale(.4)}100%{transform:none}}
  @keyframes bxrWave{0%,100%{transform:rotate(0)}25%{transform:rotate(-6deg) translateY(-8px)}75%{transform:rotate(6deg) translateY(-8px)}}
  @media (prefers-reduced-motion:reduce){#bxrHello img,.bxr-pop{animation:none}}`;
  document.head.appendChild(css);
  const p = location.pathname;
  if (/(\/|index\.html)$/.test(p) || document.documentElement.dataset.noWelcome !== undefined) return;
  const show = () => {
    const d = document.createElement("div");
    d.id = "bxrHello";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-label", "بطّور يقول: مرحبًا يا بطل!");
    d.innerHTML = '<img src="img/battoor/welcome.png" alt="بطّور يقول: مرحبًا يا بطل!"><small>المس الشاشة للبدء</small>';
    const close = () => {
      if (!d.isConnected) return;
      d.style.opacity = "0";
      setTimeout(() => d.remove(), 450);
    };
    d.addEventListener("click", (e) => {
      e.stopPropagation();
      close();
    });
    setTimeout(close, 3200);
    document.body.appendChild(d);
  };
  if (document.body) show();
  else document.addEventListener("DOMContentLoaded", show);
})();

// مؤثرات صوتية مولّدة في المتصفح (لا ملفات): نجاح، وخطأ، ونقرة، وإضاءة
BXR.sfx = (kind) => {
  try {
    const C = (BXR._ac = BXR._ac || new (window.AudioContext || window.webkitAudioContext)());
    if (C.state === "suspended") C.resume();
    const NOTES = { ok: [523, 659, 784], no: [330, 262], click: [880], zap: [220, 440, 880], star: [784, 988, 1175, 1568] };
    const ns = NOTES[kind] || NOTES.click, t0 = C.currentTime;
    ns.forEach((f, i) => {
      const o = C.createOscillator(), g = C.createGain();
      o.type = kind === "no" ? "triangle" : kind === "zap" ? "sawtooth" : "sine";
      o.frequency.value = f;
      const s = t0 + i * (kind === "click" ? 0 : 0.11), d = kind === "click" ? 0.06 : 0.18;
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(kind === "zap" ? 0.06 : 0.18, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
      o.connect(g).connect(C.destination); o.start(s); o.stop(s + d + 0.02);
    });
  } catch (e) {}
};
// يوجّه كاميرا A-Frame (مع السحب للنظر 360) نحو زاوية معيّنة دون تعطيل look-controls
BXR.aim = (cam, pos, pitchDeg = -32, yawDeg = 0) => {
  cam.setAttribute("position", pos);
  const lc = cam.components && cam.components["look-controls"];
  if (lc && lc.pitchObject) { lc.pitchObject.rotation.x = (pitchDeg * Math.PI) / 180; lc.yawObject.rotation.y = (yawDeg * Math.PI) / 180; }
  else cam.setAttribute("rotation", `${pitchDeg} ${yawDeg} 0`);
};

// شريط «رحلتي»: يُظهر للتلميذ أين هو من رحلة الدرس كلها (يُضاف عندما يحمل body السمة data-journey)
(function () {
  const step = +document.body.dataset.journey; if (!step) return;
  const path = document.body.dataset.path || "";
  const S = [["📖", "الاختبار التشخيصي", ""], ["🧭", "مساري" + (path ? ": " + path : ""), "index.html"], ["📖", "هيا نتعلم (في الكتاب)", ""], ["🌃", "أعد النور إلى المنامة", "w-city.html"], ["🏅", "التقويم النهائي", "https://edu.delightex.com/BGV-RVR"]];
  const css = document.createElement("style");
  css.textContent = `.jrny{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin:0 auto 10px;max-width:1100px;padding:0 10px;list-style:none;font-size:14px}
  .jrny li{padding:3px 10px;border-radius:999px;background:#eef2f9;color:#7a869e;font-weight:700}
  .jrny li.done{background:#d9f2e4;color:#1f7a49}.jrny li.now{background:var(--gold);color:#fff}
  .jrny li:not(:last-child)::after{content:" ←";color:#b8c2d6}.jrny a{color:inherit;text-decoration:none}`;
  document.head.appendChild(css);
  const ol = document.createElement("ol"); ol.className = "jrny"; ol.setAttribute("aria-label", "رحلتي في الدرس");
  S.forEach(([ic, t, href], k) => { const li = document.createElement("li"); li.className = k + 1 < step ? "done" : k + 1 === step ? "now" : "";
    li.innerHTML = (k + 1 < step ? "✔ " : ic + " ") + (href && k + 1 !== step ? `<a href="${href}">${t}</a>` : t); ol.appendChild(li); });
  const main = document.querySelector("main"); if (main) main.prepend(ol);
})();

// ===== رحلة البوابة: حفظ الإنجاز على جهاز التلميذ فقط (localStorage)، دون أسماء أو بيانات شخصية =====
BXR.KEY = "bxr_journey_v1";
BXR.store = {
  get() { try { return JSON.parse(localStorage.getItem(BXR.KEY) || "{}"); } catch (e) { return {}; } },
  set(o) { try { localStorage.setItem(BXR.KEY, JSON.stringify(o)); } catch (e) {} },
};
// تُستدعى من داخل النشاط نفسه عند إنجاز المهمة فعلًا (لا عند فتح الرابط)
BXR.done = (task, info) => {
  const s = BXR.store.get(); s.done = s.done || {};
  s.done[task] = Object.assign({ at: Date.now(), auto: true }, info || {});
  BXR.store.set(s);
};
BXR.muted = () => BXR.store.get().mute === true;
BXR.setMute = (m) => { const s = BXR.store.get(); s.mute = !!m; BXR.store.set(s); if (m) { try { speechSynthesis.cancel(); } catch (e) {} if (BXR.cur) try { BXR.cur.pause(); } catch (e) {} } };
(function () { // احترام الكتم في كل الأصوات
  const p = BXR.play, x = BXR.sfx, sp = BXR.speak;
  BXR.play = (k, t) => { if (!BXR.muted()) p(k, t); };
  BXR.sfx = (k) => { if (!BXR.muted()) x(k); };
  BXR.speak = (t) => { if (!BXR.muted()) sp(t); };
})();
// رقم المرحلة من رابط مثل w2-lab.html#t2 أو w3-corniche.html#s3
BXR.startStep = (max) => { const m = /^#[ts](\d)$/.exec(location.hash); const n = m ? +m[1] : 1; return n >= 1 && n <= max ? n : 1; };
// زر العودة إلى البوابة يظهر في الأنشطة عندما يكون للتلميذ عالم في البوابة
(function () {
  if (!document.body || !document.body.dataset.journey) return;
  const s = BXR.store.get(); if (!s.world) return;
  const a = document.createElement("a"); a.href = "portal.html"; a.className = "bxr-portal-btn";
  a.innerHTML = "🔑 بوابتي"; a.setAttribute("aria-label", "العودة إلى بوابة بطّور");
  const st = document.createElement("style");
  st.textContent = ".bxr-portal-btn{position:fixed;left:12px;bottom:12px;z-index:80;background:linear-gradient(180deg,#ffe07a,#f5b400);color:#3b1d6e;font:800 17px Tajawal,system-ui;padding:10px 16px;border-radius:999px;box-shadow:0 6px 0 #c48a00,0 10px 18px rgba(0,0,0,.25);text-decoration:none;border:3px solid #fff}";
  document.head.appendChild(st); document.body.appendChild(a);
})();
