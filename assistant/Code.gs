/**
 * وسيط مساعد بطّور – Google Apps Script
 * المفتاح السري لا يُكتب هنا. يوضع في:
 *   Project Settings > Script Properties > GEMINI_API_KEY
 * ويمكن تغيير النموذج من الخاصية MODEL (الافتراضي gemini-3.5-flash-lite).
 * الكتاب لا يعرف إلا رابط هذا الوسيط، ولا يرى المفتاح أبدًا.
 */

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_Q_LEN = 200;          // أقصى طول للسؤال
const MAX_PER_MINUTE = 40;      // حد الطلبات في الدقيقة لكل الصف

const SYSTEM_PROMPT = [
  'أنت «بطّور»، بطارية لطيفة ترافق تلاميذ الصف الثالث في البحرين في درس الكهرباء.',
  'أجب بالعربية الفصحى البسيطة، في جملتين أو ثلاث جمل قصيرة فقط، وبنبرة مشجعة.',
  'موضوعك الوحيد: الكهرباء في كتاب العلوم للصف الثالث: الأجهزة الكهربائية ومصادرها (المقبس والبطارية)، والسلامة الكهربائية، وأجزاء الدائرة (البطارية والسلك والمصباح والمفتاح)، والدائرة المكتملة والمقطوعة، والمواد الموصلة والعازلة.',
  'إذا سُئلت عن أي موضوع آخر فقل بلطف: «أنا بطّور، أعرف الكهرباء فقط! اسألني عنها.»',
  'لا تطلب اسم التلميذ ولا عمره ولا مدرسته ولا أي معلومة شخصية، وإذا ذكرها فلا تكررها.',
  'السلامة أولًا: لا تقترح أبدًا تجربة على مقبس أو كهرباء المنزل. انصح دائمًا بالابتعاد وإخبار شخص بالغ.',
  'لا تحل أسئلة التقويم أو الاختبار. إذا طلب التلميذ الإجابة فأعطه تلميحًا يوجّه تفكيره.',
  'إذا بدا التلميذ حزينًا أو خائفًا أو في خطر، فقل له أن يخبر معلمته أو أحد والديه فورًا.'
].join('\n');

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.mode === 'assessment') return out_({ok:false, answer:'بطّور يستريح أثناء التقويم. أنت تستطيع!'});
    let q = String(body.q || '').trim();
    if (!q) return out_({ok:false, answer:'اكتب سؤالك عن الكهرباء.'});
    if (q.length > MAX_Q_LEN) q = q.slice(0, MAX_Q_LEN);
    // إزالة ما يشبه البيانات الشخصية قبل الإرسال
    q = q.replace(/\S+@\S+/g, '[محذوف]').replace(/\d{5,}/g, '[محذوف]');

    // حد بسيط لعدد الطلبات
    const cache = CacheService.getScriptCache();
    const k = 'n_' + Math.floor(Date.now() / 60000);
    const n = Number(cache.get(k) || 0) + 1; cache.put(k, String(n), 120);
    if (n > MAX_PER_MINUTE) return out_({ok:false, answer:'بطّور مشغول قليلًا، حاول بعد دقيقة.'});

    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('GEMINI_API_KEY');
    const model = props.getProperty('MODEL') || DEFAULT_MODEL;
    if (!key) return out_({ok:false, answer:'بطّور غير جاهز بعد.'});

    const skill = String(body.skill || '').slice(0, 20);
    const payload = {
      systemInstruction: {parts: [{text: SYSTEM_PROMPT + (skill ? '\nالتلميذ يحتاج دعمًا في المهارة: ' + skill + '. اربط إجابتك بها إن أمكن.' : '')}]},
      contents: [{role: 'user', parts: [{text: q}]}],
      generationConfig: {maxOutputTokens: 200, temperature: 0.4},
      safetySettings: ['HARM_CATEGORY_HARASSMENT','HARM_CATEGORY_HATE_SPEECH','HARM_CATEGORY_SEXUALLY_EXPLICIT','HARM_CATEGORY_DANGEROUS_CONTENT']
        .map(c => ({category: c, threshold: 'BLOCK_LOW_AND_ABOVE'}))
    };
    const res = UrlFetchApp.fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
      {method: 'post', contentType: 'application/json', payload: JSON.stringify(payload),
       headers: {'x-goog-api-key': key}, muteHttpExceptions: true});
    const data = JSON.parse(res.getContentText());
    const text = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
                 data.candidates[0].content.parts && data.candidates[0].content.parts.map(p => p.text || '').join('').trim();
    if (!text) return out_({ok:false, answer:'لم أفهم جيدًا. اسألني بطريقة أخرى عن الكهرباء.'});
    return out_({ok:true, answer:text});
  } catch (err) {
    return out_({ok:false, answer:'بطّور لا يستطيع الرد الآن. جرّب الأسئلة الجاهزة.'});
  }
}

function doGet() { return out_({ok:true, answer:'بطّور جاهز.'}); }

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** للتجربة من محرر Apps Script: شغّل هذه الدالة واقرأ السجل */
function testBattoor() {
  const r = doPost({postData:{contents: JSON.stringify({q:'لماذا لا يضيء المصباح إذا انقطع السلك؟'})}});
  Logger.log(r.getContent());
}
