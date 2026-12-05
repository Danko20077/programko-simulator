import {HEROES,modes,levels,days,targets,perks,practiceHints,choices,category} from './day.js';
import {app,get,read,save,unlocked,activeHero,tint,sprite,icon,back,esc,options,joy,best,time,show,api,staticOnly} from './ui.js';
import {startGame,isPlaying,requestExit,resetGame} from './play.js';

const short=['Skalník','Sedlík','Dželo','Max'];
const menuButton=(m,detail,attr)=>'<button class="mode-card '+(m===4?'day':'')+'" '+attr+'>'+icon(m)+'<span><strong>'+modes[m].name+'</strong><small>'+detail+'</small></span><i class="arr" aria-hidden="true">›</i></button>';
function navigate(hash){if(location.hash==='#'+hash)render();else location.hash=hash;}
function heroBoard(footer){
  return '<div class="blackboard"><h1>Programko<b>Simulator</b></h1><div class="board-art" aria-hidden="true"><div class="medal"><i class="sprite"></i></div><i class="ico book art-book"></i><span class="chalk-code">{ C }</span></div><div class="chalkline"></div>'+footer+'</div>';
}
function home(){
  const h=activeHero();
  const cards=modes.slice(0,4).map((m,i)=>menuButton(i,m.detail,'data-mode="'+i+'"')).join('');
  const cast=HEROES.map((name,i)=>{
    const state=i===h?'Vybraná postava':unlocked(i)?'Odemčeno':'Zamčeno';
    return '<li class="roster-person" data-state="'+(i===h?'selected':unlocked(i)?'open':'locked')+'">'+sprite(i)+'<strong>'+short[i]+'</strong><small>'+state+'</small></li>';
  }).join('');
  show(`<section class="lobby arcade">
    <aside class="day-feature">
      <div class="room-plate"><img src="./v1/map0.png" alt=""></div>
      <div class="day-copy"><h1>${modes[4].name}</h1><p>${modes[4].detail}</p>
        <div class="actions"><a class="primary" href="#rezim/4">Vybrat rozvrh →</a><a href="#navod">Jak se hraje?</a></div>
      </div>
    </aside>
    <div class="arcade-main"><h2>Jednotlivé hodiny</h2><div class="lesson-cards">${cards}</div>
      <section class="roster"><header><h2>Postavy</h2><a id="open-cast" href="#postavy">Změnit postavu →</a></header>
        <ul>${cast}</ul>
      </section>
    </div>
  </section>`);
  for(const button of app.querySelectorAll('[data-mode]'))button.onclick=()=>navigate('rezim/'+button.dataset.mode);
}
function tutorial(){
  const actions='<div class="hero-bottom"><button class="primary" id="start-guide">Začít cvičný den →</button><button id="skip">Přeskočit</button></div>';
  const hints=practiceHints.map((hint,i)=>'<div class="mode-card">'+icon(i)+'<span><strong>'+modes[i].name+'</strong><small>'+hint+'</small></span></div>').join('');
  show('<section class="home-grid tutorial"><div>'+heroBoard(actions)+'</div><div><h2>Cvičný školní den</h2><p class="lead">Čtyři krátké hodiny tě naučí ovládání. Každou si vyzkoušíš přímo ve hře.</p><div class="menu-stack">'+hints+'</div></div></section>');
  get('skip').onclick=()=>{save('web-tutorial-seen',true);navigate('herna');};
  get('start-guide').onclick=()=>{save('web-tutorial-seen',true);launch(4,0,false,'',true);};
}

function setup(mode){
  const hero=activeHero();let ranked=!staticOnly&&read('web-competitive',false)===true;
  show(back+'<section class="split"><div><div class="blackboard"><div>'+icon(mode)+'</div><h1 style="font-size:clamp(44px,6vw,78px);margin-top:16px">'+modes[mode].name+'</h1><div class="chalkline"></div><p>'+modes[mode].detail+'</p></div><button id="cast" class="cast-link">'+sprite(hero)+'<span><small>Postava</small><strong>'+HEROES[hero]+'</strong></span><b>›</b></button></div><form id="setup" class="panel"><h2>Příprava běhu</h2><label class="field">'+(mode===0?'Učebna':mode===4?'Rozvrh':'Obtížnost')+'<select id="level">'+options(choices(mode))+'</select></label><p class="info" id="level-note"></p><div class="field">Typ běhu<div class="segments"><button type="button" id="solo">Trénink</button><button type="button" id="ranked">Soutěžní</button></div></div><label class="field" id="name-field">Přezdívka v žebříčku<input id="nickname" autocomplete="nickname" maxlength="20"></label><p class="info" id="rank-note"></p><div class="personal"><span>Osobní rekord</span><strong id="pb"></strong></div><div class="actions"><button type="submit" class="primary">Spustit hru →</button></div><p class="status" id="error" role="status"></p></form></section>');
  const oldLevel=read('tier-'+mode,0);get('level').value=String(choices(mode)[oldLevel]?oldLevel:0);
  get('nickname').value=read('web-nick','')||'';
  function refresh(){
    const t=+get('level').value;
    get('solo').setAttribute('aria-pressed',String(!ranked));get('ranked').setAttribute('aria-pressed',String(ranked));
    get('name-field').hidden=!ranked;
    get('rank-note').textContent=ranked?(mode===0?'Ověřený pohyb ze hry se zapíše do žebříčku.':'Žebříček měří čas od startu do dokončení včetně přestávek. Osobní čas počítá jen hru a tresty.'):'Čas a odemčené postavy se ukládají v tomto prohlížeči.';
    const note=[
      [6,12,20][t]+' sešitů · čas běží od prvního kroku.',
      [4,6,8][t]+' sešitů · chybný zápis +2 s.',
      [4,6,8][t]+' sešitů · chybná známka +4 s.',
      'Tři úlohy · chybná odpověď +6 s. Přistižení okamžitě ukončí běh.',
      t===3?'12 hodin · tři rozvrhy za sebou.':'4 hodiny · odemkneš postavu '+HEROES[t+1]+' za '+time(targets[t])+' nebo rychleji.'
    ];
    get('level-note').textContent=note[mode];get('pb').textContent=time(best(category(mode,t),hero));
  }
  get('cast').onclick=()=>navigate('postavy/'+mode);
  get('level').onchange=()=>{save('tier-'+mode,+get('level').value);refresh();};
  for(const [id,value] of [['solo',false],['ranked',true]])get(id).onclick=()=>{ranked=value;save('web-competitive',value);refresh();};
  get('setup').onsubmit=e=>{
    e.preventDefault();const nick=get('nickname').value.trim().normalize('NFC');
    if(ranked&&!/^[\p{L}\p{M}\p{N} _.-]{2,20}$/u.test(nick)){get('error').textContent='Zadej 2 až 20 písmen, číslic, mezer nebo znaků ._-';get('nickname').focus();return;}
    if(ranked)save('web-nick',nick);
    launch(mode,+get('level').value,ranked,nick,false);
  };
  get('ranked').disabled=staticOnly;
  if(staticOnly)get('ranked').title='Žebříčky čekají na připojení serveru.';
  refresh();
}
function launch(mode,tier,ranked,nick,practice){
  // The current route stays in browser history; a back gesture opens the in-game exit dialog.
  history.pushState(null,'','#hra');
  startGame({mode,tier,ranked,nick,practice,hero:practice?0:activeHero()},handleReturn);
}
function handleReturn(cfg){navigate(cfg.practice?'herna':'rezim/'+cfg.mode);}
function characters(origin){
  let selected=activeHero();
  const redraw=()=>{
    const opened=unlocked(selected);
    show('<div class="narrow">'+back+'<div class="panel"><h1>Postavy</h1><div class="hero-select">'+HEROES.map((h,i)=>'<button aria-label="'+h+'" aria-pressed="'+(i===selected)+'" data-hero="'+i+'">'+sprite(i)+(unlocked(i)?'':'<small class="lock">◆</small>')+short[i]+'</button>').join('')+'</div><div class="cast-hero" style="--tint:'+tint[selected]+'">'+sprite(selected,true)+'<h2>'+HEROES[selected]+'</h2></div><div class="trait"><b>+</b><span>'+perks[selected][0]+'</span></div><div class="trait minus"><b>−</b><span>'+perks[selected][1]+'</span></div>'+(opened?'':'<p class="info">Odemkneš vítězstvím v rozvrhu <strong>'+days[selected-1]+'</strong> za <strong>'+time(targets[selected-1])+'</strong> nebo rychleji.</p>')+'<div class="actions"><button id="choose" class="primary">'+(opened?'Hrát jako '+short[selected]:'Zpět do herny')+'</button></div></div></div>');
    for(const b of app.querySelectorAll('[data-hero]'))b.onclick=()=>{selected=+b.dataset.hero;redraw();};
    get('choose').onclick=()=>{if(opened)save('web-hero',selected);navigate(origin===undefined?'herna':'rezim/'+origin);};
  };redraw();
}
let viewCleanup;
function settings(){
  const draft=joy();
  show('<div class="narrow">'+back+'<form class="panel" id="settings"><h1>Nastavení</h1><h2 style="margin-top:16px">Joystick</h2><p class="info">Přetáhni kruh na místo, kde má odpočívat. Šipkami ho jemně posuneš.</p><div class="joy-preview" id="preview">'+sprite(0)+'<button type="button" class="joy-circle" id="handle" aria-label="Poloha joysticku"></button></div><label class="field">Velikost joysticku <span id="percent"></span><input type="range" min="70" max="145" step="5" id="size"></label><label><input id="audio" type="checkbox"> Kroky a hlášky ve hře</label><div class="actions"><button class="primary" type="submit">Uložit</button><button id="cancel" type="button">Zrušit</button></div></form></div>');
  const area=get('preview'),handle=get('handle'),slider=get('size');
  slider.value=Math.round(draft.size/90*100);get('audio').checked=read('web-sound',true)!==false;
  function paint(){const s=draft.size;handle.style.setProperty('--sz',s+'px');handle.style.left=draft.x*(area.clientWidth-s)+'px';handle.style.top=draft.y*(area.clientHeight-s)+'px';get('percent').textContent=slider.value+' %';}
  const clamp=v=>Math.max(0,Math.min(1,v));
  let drag=null;
  handle.onpointerdown=e=>{e.preventDefault();const r=handle.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};handle.setPointerCapture(e.pointerId);};
  handle.onpointermove=e=>{if(drag?.id!==e.pointerId)return;const r=area.getBoundingClientRect();draft.x=clamp((e.clientX-r.left-area.clientLeft-drag.x)/(area.clientWidth-draft.size));draft.y=clamp((e.clientY-r.top-area.clientTop-drag.y)/(area.clientHeight-draft.size));paint();};
  handle.onpointerup=handle.onlostpointercapture=()=>{drag=null;};
  handle.onkeydown=e=>{const d={ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowDown:[0,.03],ArrowUp:[0,-.03]}[e.key];if(d){e.preventDefault();draft.x=clamp(draft.x+d[0]);draft.y=clamp(draft.y+d[1]);paint();}};
  slider.oninput=()=>{draft.size=Math.round(90*(+slider.value)/100);paint();};
  get('cancel').onclick=()=>navigate('herna');
  get('settings').onsubmit=e=>{e.preventDefault();save('web-stick',draft);save('web-sound',get('audio').checked);navigate('herna');};
  const observer=new ResizeObserver(paint);observer.observe(area);viewCleanup=()=>observer.disconnect();paint();
}
const cache=new Map(),pending=new Map();
export function invalidateBoard(cat){cache.delete(cat);}
function board(){
  show('<div class="narrow">'+back+'<div class="panel"><h1>Žebříčky</h1><p class="lead">Deset nejrychlejších hráčů v každé kategorii.</p><div class="filters"><label class="field">Režim<select id="bm">'+options(modes.map(m=>m.name))+'</select></label><label class="field">Kategorie<select id="bt"></select></label><label class="field">Postava<select id="bh">'+options(['Celkově',...HEROES])+'</select></label></div><table class="list"><thead><tr><th>Pořadí</th><th>Hráč</th><th>Postava</th><th>Čas</th></tr></thead><tbody id="rows"></tbody></table><p id="boardmsg" class="lead" role="status"></p><button class="btn" id="reload" hidden>Načíst znovu</button></div></div>');
  const bm=get('bm'),bt=get('bt'),bh=get('bh'),msg=get('boardmsg');let requestId=0;
  async function load(){
    const id=++requestId,cat=category(+bm.value,+bt.value);get('rows').replaceChildren();get('reload').hidden=true;msg.textContent='Načítám pořadí…';
    try{
      let row=cache.get(cat);
      if(!row||Date.now()-row.at>60000){
        if(!pending.has(cat))pending.set(cat,api('board?room='+cat).then(data=>{const v={at:Date.now(),boards:data.boards};cache.set(cat,v);return v;}).finally(()=>pending.delete(cat)));
        row=await pending.get(cat);
      }
      if(!msg.isConnected||id!==requestId)return;
      const scores=row.boards[+bh.value];
      get('rows').innerHTML=scores.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(x.nick)+'</td><td>'+esc(short[x.hero])+'</td><td>'+time(x.ms)+'</td></tr>').join('');
      msg.textContent=scores.length?'':'Zatím bez výsledku. První čas může být tvůj.';
    }catch(err){if(!msg.isConnected||id!==requestId)return;msg.textContent=err.message;get('reload').hidden=false;}
  }
  const filters=read('web-board',{});bm.value=String(modes[filters?.mode]?filters.mode:0);
  function storeFilter(){save('web-board',{mode:+bm.value,tier:+bt.value,hero:+bh.value});load();}
  bm.onchange=()=>{bt.innerHTML=options(choices(+bm.value));storeFilter();};
  bt.innerHTML=options(choices(+bm.value));bt.value=String(choices(+bm.value)[filters?.tier]?filters.tier:0);bh.value=String(filters?.hero>=0&&filters.hero<5?filters.hero:0);
  bt.onchange=bh.onchange=storeFilter;get('reload').onclick=load;load();
}
function render(){
  const parts=location.hash.slice(1).split('/'),route=parts[0],arg=parts[1];
  if(isPlaying()){
    if(route==='hra')return;
    history.replaceState(null,'','#hra');requestExit(()=>navigate(route+(arg?'/'+arg:'')));return;
  }
  viewCleanup?.();viewCleanup=null;resetGame();
  document.querySelectorAll('nav a').forEach(el=>{el.removeAttribute('aria-current');if(el.hash==='#'+route)el.setAttribute('aria-current','page');});
  if(route==='zebricky')return board();
  if(route==='nastaveni')return settings();
  if(route==='postavy')return characters(/^[0-4]$/.test(arg)?+arg:undefined);
  if(route==='rezim'&&/^[0-4]$/.test(arg))return setup(+arg);
  if(route==='navod'||(!route&&!read('web-tutorial-seen',false)))return tutorial();
  home();
}
window.addEventListener('hashchange',render);
window.addEventListener('programko-score',e=>invalidateBoard(e.detail));
render();
