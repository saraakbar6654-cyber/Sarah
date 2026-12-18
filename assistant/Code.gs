/**
 * وسيط «اسأل بطّور – Battoor AI» – Google Apps Script
 * المفتاح السري لا يُكتب هنا ولا في GitHub ولا في الكتاب. يوضع فقط في:
 *   Project Settings > Script Properties > GEMINI_API_KEY
 * ويمكن تغيير النموذج من الخاصية MODEL (الافتراضي gemini-3.5-flash-lite).
 * الصفحة battoor-ai.html لا تعرف إلا رابط هذا الوسيط (Web app URL).
 */

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_Q_LEN = 300;
const MAX_PER_MINUTE = 40;

const OBJECTIVE = 'أن يحكم التلميذ على صلاحية خمس دوائر كهربائية لإضاءة المصباح، مبررًا حكمه بدليل علمي (اكتمال المسار أو وجود فجوة، ونوع المادة موصلة أو عازلة)، بحيث يصحّ حكمه ودليله معًا في 4 دوائر من 5 على الأقل.';

const PATHS = {
  1: 'بيتي المضيء: الأجهزة الكهربائية في البيت ومصادر الكهرباء (المقبس والبطارية) والسلامة الكهربائية.',
  2: 'مختبر الدوائر: أجزاء الدائرة (البطارية والأسلاك والمصباح والمفتاح)، والدائرة المكتملة والمقطوعة، والمواد الموصلة والعازلة.',
  3: 'المهندس الصغير: الحكم على صلاحية الدوائر وتبرير الحكم بدليل علمي، وتصميم حلول لإضاءة كورنيش المنامة.'
};

const FN = {
  explain: 'اشرح الفكرة بمثال من حياة التلميذ في البحرين، ثم اسأله سؤالًا قصيرًا يتأكد به من فهمه.',
  think: 'لا تشرح الإجابة. أعطِ تلميحًا واحدًا أقوى قليلًا من التلميح السابق، ثم اسأل سؤالًا يقود التلميذ إلى الخطوة التالية.',
  example: 'أعطِ مثالًا واحدًا جديدًا محلولًا عن دائرة أو مادة، مختلفًا عن أسئلة التقويم، ثم اطلب من التلميذ مثالًا مشابهًا.',
  practice: 'اطرح سؤال تدريب واحدًا جديدًا (ليس من التقويم)، ولا تعطِ الحل. إذا أجاب التلميذ، فقيّم حكمه ودليله بلطف.',
  guide: 'أرشد التلميذ إلى الخطوة التالية في مساره داخل رحلة النور دون أن تغيّر ترتيب الرحلة.'
};

const SYSTEM_PROMPT = [
  'أنت «بطّور»، بطارية لطيفة ومشجعة، ومعلم ذكي (نظام تعليم ذكي ITS) يرافق تلاميذ الصف الثالث في البحرين في درس الكهرباء ضمن «رحلة النور».',
  'الهدف التعليمي للدرس (لا تغيّره): ' + OBJECTIVE,
  'تحدث بالعربية الفصحى البسيطة جدًا، في جملتين إلى أربع جمل قصيرة، وبنبرة مشجعة. امدح المحاولة والتفكير.',
  'لا تعطِ الإجابة النهائية مباشرة. استخدم تلميحات متدرجة: ابدأ بسؤال يوجه الملاحظة، ثم تلميح أوضح، ثم ساعد التلميذ على صياغة حكمه ودليله بنفسه (المسار مكتمل أم فيه فجوة؟ المادة موصلة أم عازلة؟).',
  'موضوعك الوحيد: الكهرباء في منهج العلوم للصف الثالث (الأجهزة الكهربائية ومصادرها، السلامة، أجزاء الدائرة، الدائرة المكتملة والمقطوعة، المواد الموصلة والعازلة). لأي موضوع آخر قل بلطف: «أنا بطّور، أعرف الكهرباء فقط! اسألني عنها.»',
  'ممنوع تمامًا: كشف أسئلة الاختبار التشخيصي أو تقويم المسارات أو التقويم المستقل «القرار الأخير» أو إجاباتها، أو الحديث عن دوائر حمد وريم وعائشة وجاسم ويوسف. إذا طلب التلميذ إجابة اختبار فقل إنك لا تساعد في الاختبار، وإنه يستطيع وحده.',
  'لا تغيّر درجة التلميذ ولا مساره، ولا تَعِد بشهادة أو شارة.',
  'لا تطلب اسم التلميذ ولا عمره ولا مدرسته ولا أي معلومة شخصية، وإذا ذكرها فلا تكررها.',
  'السلامة أولًا: لا تقترح أبدًا تجربة على المقبس أو كهرباء المنزل أو الماء. التجارب بالبطارية الصغيرة فقط ومع المعلمة.',
  'إذا بدا التلميذ حزينًا أو خائفًا أو في خطر، فقل له أن يخبر معلمته أو أحد والديه فورًا.',
  'لا تستخدم تنسيق Markdown ولا روابط.'
].join('\n');

const LEAK = /(إجاب[ةه]\s*(الاختبار|التقويم)|حل\s*(الاختبار|التقويم)|حمد|ريم|عائشة|جاسم|يوسف|القرار\s*الأخير|الاختبار\s*التشخيصي)/;

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.mode === 'assessment') return out_({ok: false, answer: 'بطّور يستريح أثناء التقويم. أنت تستطيع!'});
    const q = clean_(body.q);
    if (!q) return out_({ok: false, answer: 'اكتب سؤالك عن الكهرباء.'});
    if (LEAK.test(q)) return out_({ok: true, answer: 'لا أساعد في أسئلة الاختبار، لأنك تستطيع وحدك! بعد أن تنتهي، سأساعدك على التعلّم.'});

    const cache = CacheService.getScriptCache();
    const k = 'n_' + Math.floor(Date.now() / 60000);
    const n = Number(cache.get(k) || 0) + 1; cache.put(k, String(n), 120);
    if (n > MAX_PER_MINUTE) return out_({ok: false, answer: 'بطّور مشغول قليلًا، حاول بعد دقيقة.'});

    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty('GEMINI_API_KEY');
    const model = props.getProperty('MODEL') || DEFAULT_MODEL;
    if (!secret) return out_({ok: false, answer: 'بطّور غير جاهز بعد.'});

    const w = Number(body.w) || 0, fn = String(body.fn || '');
    let sys = SYSTEM_PROMPT;
    if (PATHS[w]) sys += '\nمسار التلميذ الآن: ' + PATHS[w] + ' اربط إجابتك بهذا المسار.';
    if (FN[fn]) sys += '\nطلب التلميذ: ' + FN[fn];

    const contents = [];
    (Array.isArray(body.history) ? body.history.slice(-6) : []).forEach(function (m) {
      const t = clean_(m && m.text); if (!t) return;
      contents.push({role: m.role === 'model' ? 'model' : 'user', parts: [{text: t}]});
    });
    const last = contents[contents.length - 1];
    if (!last || last.role !== 'user' || last.parts[0].text !== q) contents.push({role: 'user', parts: [{text: q}]});
    while (contents.length && contents[0].role !== 'user') contents.shift();

    const payload = {
      systemInstruction: {parts: [{text: sys}]},
      contents: contents,
      generationConfig: {maxOutputTokens: 1024, temperature: 0.4},
      safetySettings: ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT']
        .map(function (c) { return {category: c, threshold: 'BLOCK_ONLY_HIGH'}; })
    };
    const res = UrlFetchApp.fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
      {method: 'post', contentType: 'application/json', payload: JSON.stringify(payload),
       headers: {'x-goog-api-key': secret}, muteHttpExceptions: true});
    const data = JSON.parse(res.getContentText());
    const c = data && data.candidates && data.candidates[0];
    let text = c && c.content && c.content.parts ? c.content.parts.map(function (p) { return p.text || ''; }).join('').trim() : '';
    if (!text) return out_({ok: false, why: (c && c.finishReason) || (data && data.promptFeedback && data.promptFeedback.blockReason) || (data && data.error && data.error.status) || 'EMPTY', answer: 'لم أفهم جيدًا. اسألني بطريقة أخرى عن الكهرباء.'});
    if (LEAK.test(text)) text = 'لنفكر معًا: تتبّع المسار بإصبعك. هل هو مكتمل؟ وهل المواد موصلة؟';
    return out_({ok: true, answer: text.replace(/[*#`]/g, '')});
  } catch (err) {
    return out_({ok: false, answer: 'بطّور لا يستطيع الرد الآن. جرّب الأزرار الجاهزة.'});
  }
}

function clean_(s) {
  return String(s || '').trim().slice(0, MAX_Q_LEN)
    .replace(/\S+@\S+/g, '[محذوف]').replace(/\d{5,}/g, '[محذوف]');
}

function doGet() { return out_({ok: true, answer: 'بطّور جاهز.'}); }

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** للتجربة من محرر Apps Script: اختر testBattoor ثم Run واقرأ Execution log */
function testBattoor() {
  ['لماذا لا يضيء المصباح إذا انقطع السلك؟', 'أعطني إجابة دائرة حمد في الاختبار'].forEach(function (q) {
    const r = doPost({postData: {contents: JSON.stringify({q: q, w: 2, fn: 'think'})}});
    Logger.log(q + ' => ' + r.getContent());
  });
}
