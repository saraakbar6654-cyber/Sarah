// القرار الأخير – غرفة القيادة الكهربائية (الإصدار 2: سبعة مشاهد منظمة)
// تقويم نهائي مستقل: لا تلميحات ولا كشف للإجابات أثناء التقويم، وأول إجابة هي التي تُحتسب.
// النجاح: الحكم والدليل صحيحان معًا في 4 دوائر من 5 على الأقل.
// المشاهد: 1 الاستقبال، 2–6 الدوائر الخمس، 7 منصة النتائج. كل مشهد محطة مستقلة بينها مسافة آمنة 16 م.

const D = Math.PI / 180;
const EV = ["اكتمال المسار", "وجود فجوة", "مادة موصلة", "مادة عازلة"];
const CASES = [
  { name: "مصباح غرفة حمد", on: true, ev: 0 },
  { name: "مصباح مكتب ريم", on: true, ev: 2 },
  { name: "مصباح حديقة عائشة", on: false, ev: 1 },
  { name: "مصباح دكان جاسم", on: false, ev: 3 },
  { name: "مصباح سفينة يوسف", on: true, ev: 2 },
];
const NUM = ["١", "٢", "٣", "٤", "٥"];

const get = (n: string) => {
  const it = Scene.getItem(n);
  if (!it) Debug.log("missing " + n);
  return it;
};
const BOARD = new Vector3(0, 0, 0); // لوحات تقف أمام الطالب
const MODEL = new Vector3(0, 0, 0);
const FLIP = new Vector3(0, 0, 180 * D); // مجسمات بلا دوران داخلي: نديرها لتواجه الطالب // مجسمات 3D تواجه الطالب
const put = (
  it: BaseItem,
  x: number,
  y: number,
  z: number,
  s: number,
  rot: Vector3,
) => {
  if (!it) return;
  const t = it.transform;
  t.position = new Vector3(x, y, z);
  t.rotation = Quat.fromEulerAngles(rot);
  t.scale = s;
};
const show = (it: BaseItem, v: boolean) => {
  if (it) it.active = v;
};
// أصوات مرفوعة إلى المشروع (معرّفات الملفات في Delightex)
const SND: { [k: string]: string } = {
  "dx_welcome.mp3": "r3/4XjV754ZDMXTZL8t3QBL914RYk0tOO2r6XbleqhhLPs",
  "dx_case1.mp3": "r3/8pAAAz4MiHJbhQPI9t4iHBqv678ssGWXjW9B6Y5EgKl",
  "dx_case2.mp3": "r3/93vEylrOJWcM9f8BbGzHBbjJAw3ZNXVVfJ2i98T1LBI",
  "dx_case3.mp3": "r3/2BOPJQom8A6CLWe2qhTjVU0nbSd3O4YSI3b1yAD0XDS",
  "dx_case4.mp3": "r3/c0j5lm9WkDSG1fpcqDhY0XCEXAdwSjf7Y4Wdy3HUgUH",
  "dx_case5.mp3": "r3/MrnqzP3qd4rMUtsfTmpMCBf2oGLp31SxLgamzneihA",
  "dx_evidence.mp3": "r3/DUlP1Cb0gGOJowbqf54UH8dhLolhXuMxBlaqeGELvhz",
  "dx_next.mp3": "r3/HeSdp0L5o1WbWqRKRImmvH9Cue4I2NMpKFZgg9Hy6I7",
  "dx_results.mp3": "r3/6Za2pK8llZMRGFf43YrWNLaqItZFJb0dxcoendKl2ag",
};
const loaded: { [k: string]: Sound } = {};
for (const k in SND) loaded[k] = Sound.load(SND[k]);
let voice: Sound | null = null;
const sound = (n: string) => {
  const s = loaded[n];
  if (!s) return;
  if (voice && voice !== s && voice.isPlaying()) voice.stop();
  voice = s;
  s.volume = 1;
  s.play();
};
const box = (x: number, y: number, z: number, w: number, l: number, h: number, c: Color) => {
  const b = Scene.createCuboid(new Vector3(x, y, z - h / 2)); b.width = w; b.length = l; b.height = h; b.color = c; return b; // z = سطح المنصة
};

// ===== بناء المحطات =====
// كل المشاهد تُعرض في المكان نفسه أمام التلميذ: يقف على منصة آمنة، ويتبدّل المشهد كاملًا عند ضغط السهم.
const sx = (_k: number) => 0;
put(get("dx_wall.glb"), 0, -9, 4.3, 5, BOARD);
// منصة الوقوف الآمنة (أرضية زرقاء) وحدودها الذهبية: كل العناصر داخلها وبينها مسافات واسعة
box(0, -1.5, 0.02, 12, 13, 0.04, new Color(70, 120, 190));
box(0, 5, 0.04, 12, 0.15, 0.06, new Color(255, 206, 74));
box(-6, -1.5, 0.04, 0.15, 13, 0.06, new Color(255, 206, 74));
box(6, -1.5, 0.04, 0.15, 13, 0.06, new Color(255, 206, 74));
const guides: BaseItem[] = [];
const mains: BaseItem[] = [];
for (let k = 0; k < 7; k++) {
  // لوحة الإرشاد لكل مشهد: أين أنا؟ ماذا أفعل؟ إلى أين بعدها؟
  const g = get("dx_guide" + (k + 1) + ".glb");
  put(g, -3.4, -4.6, 2.1, 2.2, new Vector3(0, 0, -20 * D));
  guides.push(g);
}
// المحتوى الرئيس لكل مشهد
const intro = get("dx_intro.glb");
put(intro, 1.6, -5.2, 2.2, 2.4, new Vector3(0, 0, 15 * D));
mains.push(intro);
for (let i = 0; i < 5; i++) {
  const c = get("case" + (i + 1) + ".glb");
  put(c, 1.6, -5.2, 2.3, 4.6, new Vector3(0, 0, 15 * D));
  mains.push(c);
}
const cert = get("dx_cert.glb"),
  review = get("dx_review.glb");
put(cert, 1.6, -5.2, 2.2, 2.4, new Vector3(0, 0, 15 * D));
put(review, 1.6, -5.2, 2.2, 2.4, new Vector3(0, 0, 15 * D));
show(cert, false);
show(review, false);
const showScene = (k: number) => {
  for (let j = 0; j < 7; j++) show(guides[j], j === k);
  for (let j = 0; j < mains.length; j++) show(mains[j], j === k);
};
const trophy = get("trophy_gold.glb"),
  party = get("battoor_celebrate.glb"),
  star = get("fx_star.glb");
show(trophy, false);
show(party, false);
show(star, false);

// ===== العناصر التفاعلية (تنتقل مع الطالب من محطة إلى أخرى) =====
const boss = get("battoor_commander.glb");
const guideIcon = get("icon_guidance.glb");
const arrow = get("dx_arrow_left.glb");
const green = get("btn_green.glb"),
  red = get("btn_red.glb");
const lValid = get("label_valid.glb"),
  lInvalid = get("label_invalid.glb");
const card0 = get("evidence_card.glb");
const cards: BaseItem[] = [card0, card0.copy(), card0.copy(), card0.copy()];
const evLabels: BaseItem[] = [
  get("label_ev1.glb"),
  get("label_ev2.glb"),
  get("label_ev3.glb"),
  get("label_ev4.glb"),
];
const slot = get("approval_slot.glb"),
  lSubmit = get("label_submit.glb");
const cam = Scene.getItem("Camera");

let station = 0,
  judged: boolean = null,
  chosen = -1,
  locked = false,
  score = 0;
const judgeOK: boolean[] = [],
  evOK: boolean[] = [];

function setJudgeRow(cx: number, v: boolean) {
  put(green, cx + 0.2, -3.0, 0.64, 0.75, FLIP);
  put(red, cx + 2.6, -3.0, 0.64, 0.75, FLIP);
  put(lValid, cx + 0.2, -3.0, 1.55, 2.0, BOARD);
  put(lInvalid, cx + 2.6, -3.0, 1.55, 2.0, BOARD);
  [green, red, lValid, lInvalid].forEach((it) => {
    show(it, v);
    if (it) it.opacity = 1;
  });
}
function setEvidenceRow(cx: number, v: boolean) {
  for (let i = 0; i < 4; i++) {
    put(cards[i], cx - 1.9 + i * 1.5, -2.4, 0.4, 0.6, FLIP);
    put(evLabels[i], cx - 1.9 + i * 1.5, -2.4, 0.95, 1.4, BOARD);
    show(cards[i], v);
    show(evLabels[i], v);
  }
}
function setSubmit(cx: number, v: boolean) {
  put(slot, cx + 0.4, -0.8, 0.45, 0.8, FLIP);
  put(lSubmit, cx + 0.4, -0.8, 1.2, 1.6, BOARD);
  show(slot, v);
  show(lSubmit, v);
}
function setArrow(cx: number, v: boolean) {
  put(arrow, cx + 1.2, -0.6, 0.9, 1.3, BOARD);
  show(arrow, v);
}

function enter(k: number) {
  showScene(k);
  station = k;
  judged = null;
  chosen = -1;
  locked = false;
  const cx = sx(k);
  put(boss, cx - 1.0, -3.6, 1.3, 1.3, MODEL);
  put(guideIcon, cx - 5.4, -4.6, 0.9, 0.9, new Vector3(0, 0, -90 * D));
  setJudgeRow(cx, false);
  setEvidenceRow(cx, false);
  setSubmit(cx, false);
  setArrow(cx, false);
  if (k === 0) {
    boss.speech = "مرحبًا يا مهندس! اقرأ لوحة الإرشاد ثم اضغط السهم الذهبي";
    sound("dx_welcome.mp3");
    setArrow(cx, true);
    GUI.HUD.showInfoPanel({
      title: "المشهد ١ من ٧: الاستقبال",
      text: "أين أنا؟ في غرفة القيادة الكهربائية.\nماذا أفعل؟ ستمر بخمس محطات، في كل محطة دائرة: احكم عليها بالزر الأخضر أو الأحمر، ثم اختر بطاقة الدليل، ثم اضغط «اعتمد قراري».\nإلى أين بعدها؟ اضغط السهم الذهبي على الأرض لتنتقل إلى المحطة الأولى.\nلا تلميحات أثناء القرار، وأول إجابة هي التي تُحتسب.",
    });
  } else if (k <= 5) {
    const c = CASES[k - 1];
    boss.speech =
      "المحطة " + NUM[k - 1] + ": " + c.name + ". هل الدائرة صالحة؟";
    sound("dx_case" + k + ".mp3");
    setJudgeRow(cx, true);
    GUI.HUD.showInfoPanel({
      title: "المشهد " + (k + 1) + " من ٧: " + c.name,
      text:
        "أين أنا؟ في المحطة " +
        NUM[k - 1] +
        " من ٥.\nماذا أفعل؟ ١) احكم: الزر الأخضر صالحة، والأحمر غير صالحة. ٢) اختر بطاقة دليل واحدة. ٣) اضغط «اعتمد قراري».\nإلى أين بعدها؟ يظهر السهم الذهبي ليأخذك إلى المحطة التالية.",
    });
  } else {
    showResults();
  }
}

function judge(v: boolean) {
  if (station < 1 || station > 5 || judged !== null) return;
  judged = v;
  const cx = sx(station);
  setJudgeRow(cx, false); // يُخفى صف الحكم بعد أول اختيار (لا تغيير ولا تلميح)
  boss.speech = "اختر الآن بطاقة الدليل التي تفسّر حكمك";
  sound("dx_evidence.mp3");
  setEvidenceRow(cx, true);
}
function pick(i: number) {
  if (judged === null || chosen >= 0) return;
  chosen = i;
  for (let j = 0; j < 4; j++)
    if (j !== i) {
      cards[j].opacity = 0.25;
      evLabels[j].opacity = 0.25;
    }
  cards[i].transition.moveBy(new Vector3(0, 0, 0.3), 0.4);
  boss.speech = "اضغط «اعتمد قراري» لتثبيت إجابتك";
  setSubmit(sx(station), true);
}
function submit() {
  if (judged === null || chosen < 0 || locked) return;
  locked = true;
  const c = CASES[station - 1];
  const j = judged === c.on,
    e = chosen === c.ev;
  judgeOK.push(j);
  evOK.push(e);
  if (j && e) score++;
  for (let i = 0; i < 4; i++) {
    cards[i].opacity = 1;
    evLabels[i].opacity = 1;
  }
  setJudgeRow(sx(station), false);
  setEvidenceRow(sx(station), false);
  setSubmit(sx(station), false);
  boss.speech = "تم اعتماد قرارك. اضغط السهم الذهبي للمحطة التالية";
  sound("dx_next.mp3");
  setArrow(sx(station), true);
}
function go() {
  if (station >= 6) return;
  if (station >= 1 && !locked) return;
  setArrow(sx(station), false);
  boss.speech = "";
  const next = station + 1;
  Time.schedule(() => enter(next), 0.6); // انتقال قصير إلى المشهد التالي
}

function showResults() {
  const cx = sx(6);
  const pass = score >= 4;
  const jc = judgeOK.filter((x) => x).length,
    ec = evOK.filter((x) => x).length;
  sound("dx_results.mp3");
  show(pass ? cert : review, true);
  put(trophy, cx + 4.2, -3.5, 1.0, 1.0, FLIP);
  put(party, cx - 1.0, -3.6, 1.3, 1.3, MODEL);
  put(star, cx + 1.6, -4.0, 2.6, 0.6, FLIP);
  show(trophy, pass);
  show(star, pass);
  show(party, pass);
  show(boss, !pass);
  if (pass) party.speech = "مبروك يا مهندس المنامة!";
  else boss.speech = "أوشكت! راجع مع معلمتك ثم أعد المحاولة";
  GUI.HUD.showInfoPanel({
    title: pass
      ? "المشهد ٧ من ٧: شهادة مهندس المنامة"
      : "المشهد ٧ من ٧: أوشكت يا مهندس",
    text:
      "الحكم الصحيح: " +
      jc +
      " من 5\nالدليل الصحيح: " +
      ec +
      " من 5\nالحكم والدليل معًا: " +
      score +
      " من 5\n" +
      (pass
        ? "حققت هدف الدرس: 4 من 5 على الأقل."
        : "الهدف 4 من 5 على الأقل. راجع نشاط مختبر الدوائر وسلال المواد مع معلمتك، ثم أعد المحاولة.") +
      "\nأرِ معلمتك هذه الشاشة لتسجّل نتيجتك في جواز الطاقة.",
  });
}

// ===== النقر =====
green.input.onClick(() => judge(true));
red.input.onClick(() => judge(false));
lValid.input.onClick(() => judge(true));
lInvalid.input.onClick(() => judge(false));
for (let i = 0; i < 4; i++) {
  const k = i;
  cards[i].input.onClick(() => pick(k));
  evLabels[i].input.onClick(() => pick(k));
}
slot.input.onClick(() => submit());
lSubmit.input.onClick(() => submit());
arrow.input.onClick(() => go());

// الموسيقى الخلفية الهادئة مضبوطة كصوت خلفية للمشهد في Delightex (dx_ambient.mp3)

// البداية: نضع التلميذ على نقطة الوقوف الآمنة في المشهد الأول
if (cam) cam.transform.position = new Vector3(0, 4, 1.7);
enter(0);
