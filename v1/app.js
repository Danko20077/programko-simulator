import {HEROES,ROOMS,HZ,MAX_TICKS,createRun,step,record,timeMs,format} from './game.js';
const $=id=>document.getElementById(id);
const read=k=>{try{return localStorage.getItem('programko:'+k);}catch{return null;}};
const save=(k,v)=>{try{localStorage.setItem('programko:'+k,v);}catch{}};
const roomSelect=$('room'),heroSelect=$('hero'),canvas=$('canvas'),ctx=canvas.getContext('2d');
const boardCache=new Map(), boardPending=new Map(), pictures=new Map();
const perks=['Původní rychlost běhu.','Občas zamrzne. Klepni na vločku.','Sbírá osobně a běží 1,3× rychleji.','Sešity za něj sbírá Skalník.'];
const colors=['#eba83d','#df736c','#78a8c9','#ad93c7','#60aa95','#dfbe54'];
let state='setup',run,session=null,log=[],frame=0,last=0,carry=0,viewId=0,nick='',uploading=false,uploadDone=false;
let dx=0,dy=0,pointer=null,thaw=false,origin,sticks=false;
const keys=new Set();
for(const [id,names] of [['room',ROOMS],['boardRoom',ROOMS],['hero',HEROES],['boardHero',['Celkově',...HEROES]]]){
  names.forEach((name,i)=>$(id).add(new Option(name,String(id==='boardHero'?i-1:i))));
}
function image(file){
  if(!pictures.has(file)){const img=new Image();pictures.set(file,img);img.onload=draw;img.src='/v1/'+file+'.png';}
  return pictures.get(file);
}
function pbKey(r){return 'pb:'+r.room+':'+r.hero;}
function configure(){
  if(state!=='setup')return;
  run=createRun(+roomSelect.value,+heroSelect.value);
  $('roomTitle').textContent=ROOMS[run.room];$('best').textContent=format(read(pbKey(run))===null?null:Number(read(pbKey(run))));
  $('portrait').style.backgroundPosition='0 -'+(48*run.hero)+'px';$('perk').textContent=perks[run.hero];
  $('nickField').hidden=!ranked();$('setupStatus').textContent='';updateHud();draw();
}
function ranked(){return document.querySelector('input[name=type]:checked').value==='ranked';}
function clearInput(){keys.clear();pointer=null;dx=0;dy=0;thaw=false;$('stick').style.left='50%';$('stick').style.top='';$('stick').style.bottom='8px';$('stick').style.transform='translateX(-50%)';$('stick').firstElementChild.style.transform='';}
function updateHud(){
  $('clock').textContent=format(timeMs(run));$('counter').textContent=run.count+' / '+run.picked.length;
  $('pause').hidden=state!=='play';
  $('stick').hidden=state!=='play'||!(sticks||matchMedia('(pointer:coarse)').matches);
  const ice=$('ice');ice.hidden=state!=='play'||!run.frozen;
  if(!ice.hidden){ice.style.left=(8+run.seed%66)+'%';ice.style.top=(10+(run.seed>>>8)%58)+'%';}
}
function draw(){
  if(!run||!ctx||$('gamePage').hidden)return;
  const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
  const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(box.width*dpr),h=Math.round(box.height*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
  const map=run.map,scale=Math.min((w-16*dpr)/map.width,(h-12*dpr)/map.height);
  ctx.setTransform(scale,0,0,scale,(w-scale*map.width)/2,(h-scale*map.height)/2);
  const bg=image('map'+run.room);
  if(bg.naturalWidth)ctx.drawImage(bg,0,0,map.width,map.height);
  for(let i=0;i<map.seats.length;i++){
    const s=map.seats[i],at=run.picked[i],t=at<0?0:(run.ticks-at)/11;
    if(t>=1)continue;
    ctx.save();ctx.translate(s.x+(run.x-s.x)*t,s.y+(run.y-18-s.y)*t-Math.sin(Math.PI*t)*18);
    ctx.scale(1-t,1-t);ctx.rotate(((i%3)-1)*.12);ctx.fillStyle='#695b49';ctx.fillRect(-6,-7,12,16);
    ctx.fillStyle='#fff0ce';ctx.fillRect(-5,-6,10,14);ctx.fillStyle=colors[i%6];ctx.fillRect(-6,-8,12,14);
    ctx.fillStyle='#594c454f';ctx.fillRect(-5,-8,1.4,14);ctx.fillStyle='#fff8da';ctx.fillRect(-2,-5,6,3);ctx.restore();
  }
  const atlas=image('players'),pose=Math.round(run.walk*.28)%8;
  if(atlas.naturalWidth){
    ctx.save();ctx.translate(run.x,run.y);ctx.scale(run.facing,1);
    ctx.drawImage(atlas,pose*120,(run.hero===2?2:0)*144,120,144,-20,-34,40,48);ctx.restore();
  }
}
function controlsLock(on){
  document.querySelectorAll('#setup select,#setup input,#start').forEach(el=>el.disabled=on);
  document.body.classList.toggle('running',on);
}
function button(label,fn){
  const el=document.createElement('button');el.type='button';el.textContent=label;el.onclick=fn;$('overlayButtons').append(el);
}
function overlay(title,text){
  $('overlayTitle').textContent=title;$('overlayText').textContent=text;$('uploadStatus').textContent='';
  $('overlayButtons').replaceChildren();$('overlay').hidden=false;$('overlayTitle').focus({preventScroll:true});
}
async function request(path,data){
  const result=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)}:{signal:AbortSignal.timeout(12000)});
  const contentType=result.headers.get('Content-Type')||'';
  if(!contentType.includes('application/json'))throw Error('Žebříček není dostupný. Trénink funguje místně.');
  const value=await result.json();if(!result.ok)throw Object.assign(Error(value.error||'Server není dostupný.'),{status:result.status});
  return value;
}
function reset(){
  viewId++;cancelAnimationFrame(frame);clearInput();state='setup';session=null;uploading=uploadDone=false;
  controlsLock(false);$('overlay').hidden=true;configure();
}
async function start(){
  if(state!=='setup')return;
  nick=$('nick').value.trim().normalize('NFC');
  if(ranked()&&!/^[\p{L}\p{M}\p{N} _.-]{2,20}$/u.test(nick)){
    $('setupStatus').textContent='Přezdívka musí mít 2 až 20 znaků.';$('nick').focus();return;
  }
  const room=+roomSelect.value,hero=+heroSelect.value,version=++viewId;
  state='starting';controlsLock(true);$('overlay').hidden=true;$('setupStatus').textContent='';
  let ticket;
  try{
    if(ranked()){save('nick',nick);ticket=await request('start',{room,hero});}
  }catch(err){
    if(version===viewId){reset();$('setupStatus').textContent=err.message+' Můžeš zvolit trénink.';}
    return;
  }
  if(version!==viewId)return;
  session=ticket||null;run=createRun(room,hero,ticket?.seed??crypto.getRandomValues(new Uint32Array(1))[0]);
  log=[];clearInput();state='play';last=performance.now();carry=0;updateHud();draw();
  canvas.focus({preventScroll:true});if(matchMedia('(max-width:760px)').matches)window.scrollTo(0,0);
  if(document.hidden){pause();return;}
  frame=requestAnimationFrame(loop);
}
function axes(){
  if(thaw){thaw=false;return [9,9];}
  if(pointer!==null)return [dx,dy];
  return [8*(Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))),
    8*(Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW')))];
}
function loop(now){
  if(state!=='play')return;
  const delta=now-last;last=now;
  if(delta>1500){pause();return;}
  carry+=Math.max(0,delta)*HZ/1000;
  while(carry>=1 && !run.done){
    carry--;
    const [x,y]=axes(),old=run.ticks;step(run,x,y);
    if(session&&run.ticks!==old)record(log,x,y);
    if(session&&run.ticks>=MAX_TICKS&&!run.done){session=null;log=[];$('controlsHint').textContent='Uplynulo 5 minut soutěžního času. Běh můžeš dokončit v tréninku.';}
  }
  updateHud();draw();
  if(run.done){finish();return;}frame=requestAnimationFrame(loop);
}
function pause(){
  if(state!=='play')return;
  cancelAnimationFrame(frame);state='paused';clearInput();updateHud();
  overlay('Pauza','Čas stojí.');button('Pokračovat',()=>{
    state='play';$('overlay').hidden=true;last=performance.now();canvas.focus({preventScroll:true});updateHud();frame=requestAnimationFrame(loop);
  });button('Zpět k výběru',reset);
}
function finish(){
  clearInput();state='done';const ms=timeMs(run),old=read(pbKey(run)),recordSet=old===null||ms<Number(old);
  if(recordSet)save(pbKey(run),ms);
  $('best').textContent=format(Math.min(ms,old===null?ms:Number(old)));updateHud();
  overlay(recordSet?'Nový osobní rekord!':'Sešity sebrány!',ROOMS[run.room]+' · '+format(ms)+' · '+run.count+' sešitů');
  button('Hrát znovu',()=>{reset();start();});button('Zpět k výběru',reset);
  if(session)submit();
}
async function submit(){
  if(!session||uploading||uploadDone)return;
  const version=viewId,room=run.room,hero=run.hero;uploading=true;
  $('retrySend')?.remove();$('uploadStatus').textContent='Ukládám soutěžní čas…';
  try{
    const reply=await request('finish',{token:session.token,nick,log});
    boardCache.delete(room);
    if(version!==viewId)return;
    for(const [board,result] of [[-1,reply.overall],[hero,reply.individual]]){
      save('standing:'+room+':'+board,result.rank+'. místo · '+format(result.ms));
    }
    uploadDone=true;$('uploadStatus').textContent='Osobní pořadí při dojezdu: '+reply.overall.rank+'. celkově · '+reply.individual.rank+'. za '+HEROES[hero]+'.';
    button('Žebříčky',()=>{ $('boardRoom').value=room;location.hash='zebricky';});
  }catch(err){
    if(version!==viewId)return;
    $('uploadStatus').textContent='Osobní čas uložen v zařízení. '+err.message;
    if(!err.status||err.status>=500){button('Znovu odeslat',submit);$('overlayButtons').lastChild.id='retrySend';}
  }finally{if(version===viewId)uploading=false;}
}
async function showBoard(){
  const room=+$('boardRoom').value, filter=+$('boardHero').value;
  const personal=read('standing:'+room+':'+filter);
  $('myResult').hidden=!personal;$('myResult').textContent=personal?'Tvoje pořadí při posledním dojezdu: '+personal:'';
  $('rows').replaceChildren();$('retryBoard').hidden=true;
  $('boardMessage').textContent='Načítám časy…';
  let packet=boardCache.get(room);
  try{
    if(!packet||Date.now()-packet.time>60000){
      if(!boardPending.has(room))boardPending.set(room,request('board?room='+room).then(data=>{
        const ready={time:Date.now(),boards:data.boards};boardCache.set(room,ready);return ready;
      }).finally(()=>boardPending.delete(room)));
      packet=await boardPending.get(room);
    }
    if($('boardPage').hidden||+$('boardRoom').value!==room||+$('boardHero').value!==filter)return;
    $('rows').replaceChildren();const rows=packet.boards[filter+1];let place=0;
    rows.forEach((r,i)=>{
      if(i===0||rows[i-1].ms!==r.ms)place=i+1;
      const tr=document.createElement('tr');
      for(const value of [place+'.',r.nick,HEROES[r.hero],format(r.ms)]){const td=document.createElement('td');td.textContent=value;tr.append(td);}
      $('rows').append(tr);
    });
    $('boardMessage').textContent=rows.length?'Časy se obnovují nejvýše jednou za minutu.':'Zatím žádný čas. První místo čeká na tebe.';
  }catch(err){
    if(+$('boardRoom').value!==room||$('boardPage').hidden)return;
    $('boardMessage').textContent='Žebříček se nepodařilo načíst. '+err.message;$('retryBoard').hidden=false;
  }
}
function navigate(){
  const board=location.hash==='#zebricky';
  if(board){if(state==='play')pause();if(state==='starting')reset();}
  $('gamePage').hidden=board;$('boardPage').hidden=!board;
  document.body.classList.toggle('running',!board&&state!=='setup');
  $('navGame').toggleAttribute('aria-current',!board);$('navBoard').toggleAttribute('aria-current',board);
  if(board)showBoard();else draw();
}
const directionKeys=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyS','KeyD','KeyW'];
window.addEventListener('keydown',e=>{
  if(state!=='play'||$('gamePage').hidden)return;
  if(directionKeys.includes(e.code)){keys.add(e.code);e.preventDefault();}
  if(e.code==='Escape'){e.preventDefault();pause();}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function point(ev){
  const distance=Math.hypot(ev.clientX-origin.x,ev.clientY-origin.y),factor=8/Math.max(27,distance);
  dx=Math.round((ev.clientX-origin.x)*factor);dy=Math.round((ev.clientY-origin.y)*factor);
  $('stick').firstElementChild.style.transform='translate('+dx*2+'px,'+dy*2+'px)';
}
canvas.addEventListener('pointerdown',e=>{
  if(state!=='play'||pointer!==null||e.button!==0)return;
  e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);
  origin={x:e.clientX,y:e.clientY};sticks=true;const box=canvas.getBoundingClientRect();
  const stick=$('stick');stick.hidden=false;stick.style.left=(e.clientX-box.left)+'px';stick.style.top=(e.clientY-box.top)+'px';
  stick.style.bottom='auto';stick.style.transform='translate(-50%,-50%)';point(e);
});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===pointer)point(e);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===pointer)clearInput();});
$('ice').onclick=()=>thaw=true;
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
new ResizeObserver(draw).observe(canvas);
$('pause').onclick=pause;$('start').onclick=()=>{$('controlsHint').textContent='Šipky nebo WASD · na telefonu táhni prstem po učebně';start();};
roomSelect.onchange=heroSelect.onchange=configure;document.querySelectorAll('[name=type]').forEach(i=>i.onchange=configure);
$('nick').value=read('nick')||'';$('boardRoom').onchange=$('boardHero').onchange=$('retryBoard').onclick=showBoard;
window.addEventListener('hashchange',navigate);configure();navigate();
