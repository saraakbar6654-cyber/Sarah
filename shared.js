// أدوات مشتركة: الصوت، وفقاعة بطّور، وتشخيص الجهاز. لا تُرسل أي بيانات.
const BXR = {
  speak(text){
    try{
      if(!('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = speechSynthesis.getVoices().find(v=>/^ar/i.test(v.lang));
      if(v) u.voice = v;
      u.lang = v ? v.lang : 'ar-SA'; u.rate = 0.9;
      speechSynthesis.speak(u);
    }catch(e){}
  },
  say(text, speak=true){
    const el = document.querySelector('.bubble .say');
    if(el) el.textContent = text;
    BXR.lastText = text;
    if(speak) BXR.speak(text);
  },
  log(line){
    const d = document.getElementById('diag');
    if(d) d.textContent += line + "\n";
    console.log('[BXR]', line);
  },
  async diagnose(){
    BXR.log('UA: ' + navigator.userAgent);
    BXR.log('Secure context (HTTPS): ' + window.isSecureContext);
    BXR.log('Camera API: ' + !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia));
    let xrAR=false, xrVR=false;
    if(navigator.xr){
      try{ xrAR = await navigator.xr.isSessionSupported('immersive-ar'); }catch(e){}
      try{ xrVR = await navigator.xr.isSessionSupported('immersive-vr'); }catch(e){}
    }
    BXR.log('WebXR: ' + !!navigator.xr + ' | immersive-ar: ' + xrAR + ' | immersive-vr: ' + xrVR);
    const a = document.createElement('a');
    BXR.log('AR Quick Look: ' + !!(a.relList && a.relList.supports && a.relList.supports('ar')));
    BXR.log('Speech synthesis: ' + ('speechSynthesis' in window));
    return {xrAR, xrVR};
  }
};
if('speechSynthesis' in window){ speechSynthesis.onvoiceschanged = ()=>{}; }
document.addEventListener('click', e=>{
  if(e.target.closest('[data-listen]')) BXR.speak(BXR.lastText || '');
});
