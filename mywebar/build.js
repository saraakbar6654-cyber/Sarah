(()=>{
const R='https://raw.githubusercontent.com/saraakbar6654-cyber/Sarah/83abb1f09af2bff269cfad95a7427924a9bb0451/mywebar/';
const G='https://saraakbar6654-cyber.github.io/Sarah/';
const CDN='https://user.cdn.mywebar.com/951414/';
const I=n=>R+n+'.png', M=n=>R+'glb/'+n+'.glb', A=n=>G+'audio/'+n+'.mp3';
const s=useNuxtApp().$pinia._s.get('editor-page-objects');
const ed=useNuxtApp().$pinia._s.get('editor');
const K=window.__K||1, PARK=-60;
// wipe all but lights
for(const id of [...s.objects.keys()]){const o=s.objects.get(id); if([1,2,15].includes(o.object_list_id)){ s.removeObject(id); s.objectBehaviours.delete(id);} }
const rid=()=>-Math.floor(1e12+Math.random()*9e12);
const objs={};
const mk=(k,type,url,pos,w,opt={})=>{
  const id=rid();
  const base= type==='img'? {object_list_id:1,vars:{url,Alpha_Transparency:'1'},rules:{url:'required|url|max:2048',Alpha_Transparency:'boolean'},object_list_version_id:521,allow_upload:{url:{maxSize:52428800,ext:['png','gif','jpg','jpeg']}}}
   : type==='glb'? {object_list_id:2,vars:{url},rules:{url:'required|url|max:2048'},object_list_version_id:524,allow_upload:{url:{maxSize:52428800,ext:['glb','fbx','dae']}}}
   : {object_list_id:15,vars:{url,muted:'0',autoplay:'1',loop:'0',volume:'1'},rules:{url:'required|url|max:2048',muted:'boolean',autoplay:'boolean',loop:'boolean',volume:'numeric'},object_list_version_id:526,allow_upload:{url:{maxSize:52428800,ext:['mp3']}}};
  const sc= type==='img'? w*K : w;
  const o=Object.assign({id,caption:k,transform_scale_x:sc,transform_scale_y:sc,transform_scale_z:sc,transform_pos_x:pos[0],transform_pos_y:pos[1],transform_pos_z:pos[2],transform_rot_x:0,transform_rot_y:opt.q?opt.q[1]:0,transform_rot_z:0,transform_rot_w:opt.q?opt.q[3]:0,visible:true},base);
  objs[k]={id,o,pos,scene:opt.scene,beh:[],opt};
  return objs[k];
};
const B=(o,list,src,vars)=>o.beh.push({id:rid(),behaviour_list_id:list,source_page_object_id:src,page_object_id:o.id,vars});
const RULES={15:{Do_show:'boolean|required',Do_hide:'boolean|required'},14:{Move_end_position:'regex:/^-?\\d+(\\.\\d+)?;-?\\d+(\\.\\d+)?;-?\\d+(\\.\\d+)?$/|required',Move_speed:'required|min:0.01|max:10000|numeric',Delay:'numeric'},3:{url:'required|url|max:2048'},1:{url:'required|url|max:2048',target:'required|in:_blank,_self,_parent,_top'},8:{Rotate_by_default:'required|boolean',Rotation_speed_in_degrees_per_second:'required|numeric'},7:{Index:'required|integer|min:0',Loop:'required|boolean',Stop_animation_on_last_frame:'boolean',Delay:'integer|min:0'}};
// ---------- layout ----------
const T=[0,1.85,-0.4], BD=[0,1.08,-0.4], BAT=[1.5,0.3,-0.1], LST=[-1.25,1.85,-0.35], NX=[-0.95,0.2,0.15], PV=[0.95,0.2,0.15], ACT=[0,0.2,0.25], HNX=[-0.95,0.55,0.2];
const sceneVoice={1:'r_welcome',2:'r_goal',3:'r_map',4:'r_nav',5:'r_safety',6:'r_insp',7:'r_guide',8:'r_insp_done',9:'r_assess',10:'r_cmd'};
const listenVoice={1:'r_welcome',2:'r_goal_obj',3:'r_map',4:'r_nav',5:'r_safety',6:'r_guide',7:'r_guide',8:'r_insp_done',9:'r_assess_steps',10:'r_cmd'};
const S={};
const add=(n,k,type,url,pos,w,opt={})=>{opt.scene=n;const o=mk(k+'_s'+n,type,url,pos,w,opt);(S[n]=S[n]||[]).push(o);return o;};
// scene 1
add(1,'title3d','glb',CDN+'title_rehla_1797598959905.glb',[0,1.75,-0.5],1.5);
add(1,'prog','img',I('prog_0'),[0,2.4,-0.6],1.1);
add(1,'platform','glb',CDN+'energy_platform_1797599014314.glb',[0,-0.1,0],1.4);
add(1,'battoor','glb',M('battoor_celebrate'),[0.95,0,0.1],0.9);
const start=add(1,'next','glb',CDN+'btn_start_journey_1797599023640.glb',[0,0.5,0.55],0.8);
add(1,'hint','img',I('hint_start'),[0,0.85,0.6],0.42,{hint:'next'});
add(1,'listen','img',I('btn_listen'),LST,0.55);
add(1,'nocam','img',I('btn_nocam'),[-1.1,0.2,0.2],0.6,{link:G+'final.html'});
add(1,'autovoice','aud',A('r_welcome'),[0,0,0],1);
// board scenes 2-6, 9
const boards={2:['board_goal','battoor_inspector'],3:['board_map','battoor_inspector'],4:['board_navigation','battoor_inspector'],5:['board_safety','battoor_inspector'],6:['board_mission','battoor_inspector'],9:['board_assessment','battoor_engineer']};
for(const n of [2,3,4,5,6,7,8,9,10,11]){
  add(n,'title','img',I('title_'+n),T,1.25);
  if(n<11) add(n,'next','img',I('next_'+n),NX,0.6);
  add(n,'prev','img',I('prev_'+n),PV,0.6);
  if(listenVoice[n]) add(n,'listen','img',I('btn_listen'),LST,0.55);
}
for(const [n,[b,bat]] of Object.entries(boards)){ add(+n,'board','img',G+'img/rehla/'+b+'.jpg',BD,1.6); add(+n,'battoor','glb',M(bat),BAT,0.75,bat==='battoor_engineer'?{q:[0,-0.7071,0,0.7071]}:{}); }
add(2,'hint','img',I('hint_listen'),[-1.25,2.1,-0.3],0.42,{hint:'listen'});
add(6,'hint','img',I('hint_read'),[-0.95,0.5,0.2],0.45,{hint:'next'});
// 7 activity
add(7,'board','img',I('board_7'),[0,1.3,-0.45],1.35);
add(7,'city','glb',M('manama_city'),[0,0.45,-0.35],0.7);
add(7,'battoor','glb',M('battoor_inspector'),BAT,0.75);
add(7,'start','img',I('btn_start_inspect'),ACT,0.6,{link:G+'w-city.html'});
add(7,'hint','img',I('hint_here'),[0,0.48,0.3],0.4,{hint:'start'});
// 8 badge
add(8,'board','img',I('board_8'),[0,1.3,-0.45],1.35);
add(8,'badge','glb',M('badge_inspector'),[-0.4,0.5,0],0.45,{spin:40});
add(8,'key','glb',M('golden_key'),[0.4,0.5,0],0.45,{spin:25});
add(8,'battoor','glb',M('battoor_celebrate'),BAT,0.75);
add(8,'hint','img',I('hint_final'),HNX,0.48,{hint:'next'});
// 10 command room
add(10,'board','img',I('board_10'),[0,1.3,-0.45],1.35);
add(10,'desk','glb',M('control_desk'),[0,0.5,-0.4],0.95);
add(10,'battoor','glb',M('battoor_engineer'),BAT,0.75,{q:[0,-0.7071,0,0.7071]});
add(10,'ready','img',I('btn_ready'),ACT,0.55,{link:'https://edu.delightex.com/BGV-RVR',voice:'r_ready'});
add(10,'backup','img',I('btn_backup'),[0,-0.1,0.3],0.75,{link:G+'w-goal-check.html'});
add(10,'hint','img',I('hint_here'),[0,0.48,0.3],0.4,{hint:'ready'});
// 11 closing
add(11,'board','img',I('board_11'),[0,1.3,-0.45],1.35);
add(11,'battoor','glb',M('battoor_engineer'),BAT,0.75,{q:[0,-0.7071,0,0.7071]});
add(11,'cert','img',I('btn_cert'),[0,0.5,0.2],0.6,{link:G+'rehla.html#s11'});
add(11,'book','img',I('btn_book'),[-0.55,0.12,0.25],0.6);
add(11,'end','img',I('btn_end'),[0.3,0.12,0.25],0.5);
add(11,'hint','img',I('hint_here'),[0,0.8,0.25],0.4,{hint:'cert'});
const nb=add(11,'notebook','img',I('note_book'),[0,1.3,0.35],1.2,{popup:'book'});
const ne=add(11,'noteend','img',I('note_end'),[0,1.3,0.35],1.2,{popup:'end'});
// ---------- wiring ----------
const g=(n,k)=>objs[k+'_s'+n];
const P=o=>o.pos.join(';'), PK=o=>[o.pos[0],PARK,o.pos[2]].join(';');
const show=(o,src)=>{B(o,14,src,{Move_end_position:P(o),Move_speed:'10000',Delay:'0'});B(o,15,src,{Do_show:'1',Do_hide:'0'});};
const hide=(o,src)=>{B(o,15,src,{Do_show:'0',Do_hide:'1'});B(o,14,src,{Move_end_position:PK(o),Move_speed:'10000',Delay:'0'});};
for(let n=1;n<=11;n++){
  for(const o of S[n]){
    if(o.opt.popup){ // popups start parked; open by button; close by self or leaving
      o.o.visible=false; o.o.transform_pos_y=PARK;
      show(o,g(11,o.opt.popup).id); hide(o,o.id); hide(o,g(11,'prev').id); continue; }
    if(o.o.object_list_id===15){ continue; }
    if(n>1){ o.o.visible=false; o.o.transform_pos_y=PARK; }
    const ins=[g(n-1,'next'), g(n+1,'prev')].filter(Boolean), outs=[g(n,'next'),g(n,'prev')].filter(Boolean);
    ins.forEach(t=>show(o,t.id)); outs.forEach(t=>hide(o,t.id));
    if(o.opt.hint){ const t=g(n,o.opt.hint); hide(o,t.id); }
    if(o.opt.link) B(o,1,o.id,{url:o.opt.link,target:'_blank'});
    if(o.opt.voice) B(o,3,o.id,{url:A(o.opt.voice)});
    if(o.opt.spin) B(o,8,o.id,{Rotate_by_default:'1',Rotation_speed_in_degrees_per_second:String(o.opt.spin)});
  }
  const L=g(n,'listen'); if(L) B(L,3,L.id,{url:A(listenVoice[n])});
  const nx=g(n,'next'); if(nx&&sceneVoice[n+1]) B(nx,3,nx.id,{url:A(sceneVoice[n+1])});
  const pv=g(n,'prev'); if(pv&&sceneVoice[n-1]) B(pv,3,pv.id,{url:A(sceneVoice[n-1])});
}
// end button also replays nothing; book/end popups handled
for(const o of Object.values(objs)){
  s.upsertObject(o.o);
  s.objectBehaviours.set(o.id,o.beh.map(b=>Object.assign(b,{rules:RULES[b.behaviour_list_id],allow_upload:[]})));
}
ed.hasUnsavedChanges=true;
window.__objs=Object.fromEntries(Object.entries(objs).map(([k,v])=>[k,v.id]));
return {n:Object.keys(objs).length, beh:Object.values(objs).reduce((a,o)=>a+o.beh.length,0), total:s.objects.size};
})()
