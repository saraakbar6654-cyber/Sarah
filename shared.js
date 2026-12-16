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
