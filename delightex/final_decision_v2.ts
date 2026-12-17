// القرار الأخير – غرفة القيادة الكهربائية (الإصدار 2: سبعة مشاهد منظمة)
// تقويم نهائي مستقل: لا تلميحات ولا كشف للإجابات أثناء التقويم، وأول إجابة هي التي تُحتسب.
// النجاح: الحكم والدليل صحيحان معًا في 4 دوائر من 5 على الأقل.
// المشاهد: 1 الاستقبال، 2–6 الدوائر الخمس، 7 منصة النتائج. كل مشهد محطة مستقلة بينها مسافة آمنة 16 م.

const D = Math.PI / 180;
const GAP = 16; // المسافة الآمنة بين المحطات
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
const BOARD = new Vector3(90 * D, 0, 180 * D); // لوحات تقف أمام الطالب
const MODEL = new Vector3(0, 0, 180 * D); // مجسمات 3D تواجه الطالب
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
const sound = (n: string) => {
  const s = Scene.getItem(n) as SoundItem;
  if (s) {
    s.play();
  }
};
const sx = (k: number) => k * GAP;

// ===== بناء المحطات الثابتة =====
const wall = get("dx_wall.glb");
for (let k = 0; k < 7; k++) {
  const cx = sx(k);
  // جدار غرفة القيادة لكل محطة
  const w = k === 0 ? wall : wall.copy();
  put(w, cx, -12, 0, 6.5, BOARD);
  // منصة الوقوف الآمنة (أرضية زرقاء) وحدودها الذهبية
  const pad = Scene.createCuboid(new Vector3(cx, -3, 0.01));
  pad.transform.scale = new Vector3(10, 12, 0.02) as any;
  pad.color = Color.fromHex("#1f3f7a");
  const edge = Scene.createCuboid(new Vector3(cx, 2.9, 0.02));
  edge.transform.scale = new Vector3(10, 0.15, 0.03) as any;
  edge.color = Color.fromHex("#ffce4a");
  // لوحة الإرشاد: أين أنا؟ ماذا أفعل؟ إلى أين بعدها؟
  put(
    get("dx_guide" + (k + 1) + ".glb"),
    cx - 3.3,
    -6.2,
    0.2,
    2.3,
    new Vector3(90 * D, 0, 160 * D),
  );
  // ممر مضيء وسهم نحو المحطة التالية
  if (k < 6) {
    const path = Scene.createCuboid(new Vector3(cx + GAP / 2, 1.5, 0.015));
    path.transform.scale = new Vector3(GAP - 10, 1.4, 0.02) as any;
    path.color = Color.fromHex("#4ab8ff");
  }
}
// المحتوى الرئيس لكل محطة
put(
  get("dx_intro.glb"),
  sx(0) + 1.6,
  -6.8,
  0.3,
  2.6,
  new Vector3(90 * D, 0, 195 * D),
);
for (let i = 0; i < 5; i++)
  put(
    get("case" + (i + 1) + ".glb"),
    sx(i + 1) + 1.6,
    -6.8,
    0.3,
    2.6,
    new Vector3(90 * D, 0, 195 * D),
  );
const cert = get("dx_cert.glb"),
  review = get("dx_review.glb");
put(cert, sx(6) + 1.6, -6.8, 0.3, 2.6, new Vector3(90 * D, 0, 195 * D));
put(review, sx(6) + 1.6, -6.8, 0.3, 2.6, new Vector3(90 * D, 0, 195 * D));
show(cert, false);
show(review, false);
const trophy = get("trophy_gold.glb"),
  party = get("battoor_celebrate.glb"),
  star = get("fx_star.glb");
show(trophy, false);
show(party, false);
show(star, false);

// ===== العناصر التفاعلية (تنتقل مع الطالب من محطة إلى أخرى) =====
const boss = get("battoor_commander.glb");
const guideIcon = get("icon_guidance.glb");
const arrow = get("dx_arrow.glb");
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
  put(green, cx + 0.2, -3.0, 0, 0.75, MODEL);
  put(red, cx + 2.6, -3.0, 0, 0.75, MODEL);
  put(lValid, cx + 0.2, -3.0, 1.05, 0.9, BOARD);
  put(lInvalid, cx + 2.6, -3.0, 1.05, 0.9, BOARD);
  [green, red, lValid, lInvalid].forEach((it) => {
    show(it, v);
    if (it) it.opacity = 1;
  });
}
function setEvidenceRow(cx: number, v: boolean) {
  for (let i = 0; i < 4; i++) {
    put(cards[i], cx - 1.2 + i * 1.6, -2.2, 0, 0.6, MODEL);
    put(evLabels[i], cx - 1.2 + i * 1.6, -2.2, 0.95, 0.75, BOARD);
    show(cards[i], v);
    show(evLabels[i], v);
  }
}
function setSubmit(cx: number, v: boolean) {
  put(slot, cx + 4.6, -2.6, 0, 0.8, MODEL);
  put(lSubmit, cx + 4.6, -2.6, 1.15, 0.9, BOARD);
  show(slot, v);
  show(lSubmit, v);
}
function setArrow(cx: number, v: boolean) {
  put(arrow, cx + 5.2, -0.5, 0.25, 1.4, new Vector3(0, 0, 0));
  show(arrow, v);
}

function enter(k: number) {
  station = k;
  judged = null;
  chosen = -1;
  locked = false;
  const cx = sx(k);
  put(boss, cx - 1.0, -3.6, 0, 1.3, MODEL);
  put(guideIcon, cx - 5.4, -5.0, 0, 0.9, MODEL);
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
  (v ? red : green).opacity = 0.25;
  (v ? lInvalid : lValid).opacity = 0.25;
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
  if (cam)
    cam.transition.moveTo(new Vector3(sx(next), 3, 1.7), 2.5, () =>
      enter(next),
    );
  else enter(next);
}

function showResults() {
  const cx = sx(6);
  const pass = score >= 4;
  const jc = judgeOK.filter((x) => x).length,
    ec = evOK.filter((x) => x).length;
  sound("dx_results.mp3");
  show(pass ? cert : review, true);
  put(trophy, cx + 4.2, -3.5, 0, 1.0, MODEL);
  put(party, cx - 1.0, -3.6, 0, 1.3, MODEL);
  put(star, cx + 1.6, -4.0, 2.6, 0.6, MODEL);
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

// موسيقى خلفية هادئة
const amb = Scene.getItem("dx_ambient.mp3") as SoundItem;
if (amb) {
  amb.looping = true;
  amb.volume = 0.25;
  amb.play();
}

if (cam) {
  cam.transform.position = new Vector3(0, 3, 1.7);
}
enter(0);
