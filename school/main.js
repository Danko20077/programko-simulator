import {HEROES,modes,days,targets,perks,practiceHints,choices,category} from './day.js';
import {app,get,read,save,unlocked,activeHero,dayBest,tint,sprite,icon,back,esc,options,joy,best,time,show,api,staticOnly} from './ui.js';
import {primeSound} from './sound.js';
let engine,launchId=0;

// Keep native caret, selection handles and paste in editable fields.
for(const name of ['copy','cut'])document.addEventListener(name,event=>event.preventDefault(),true);
document.addEventListener('contextmenu',event=>{
  if(!event.target.closest('input,textarea,a[href]'))event.preventDefault();
});
document.addEventListener('dragstart',event=>{
  if(event.dataTransfer?.types.includes('text/plain'))event.preventDefault();
},true);

const short=['Skalník','Sedlík','Dželo','Max'];
function navigate(hash){if(location.hash==='#'+hash)render();else location.hash=hash;}

function campusBuilding(mode){
  const badges=['<i class="book-cover"></i>','<i class="terminal-screen"></i>','<i class="ledger-pages"></i>','<b class="code-sign">{ }</b>'];
  const landmarks=['<i class="gable"></i>','<i class="clock-tower"><i class="dial"></i></i>','<i class="reading-wing"></i>','<i class="glass-dome"></i>'];
  return `<a class="landmark building-${mode}" data-mode="${mode}" href="#rezim/${mode}" title="${modes[mode].detail}">
    <span class="building-art" aria-hidden="true">
      <i class="foundation"></i><i class="wing"></i><i class="facade"></i><i class="roof"></i>
      <i class="chimney"></i><i class="windows"></i><i class="door"></i><i class="awning"></i>${landmarks[mode]}
      <i class="shop-sign">${badges[mode]}</i>
    </span>
    <strong class="map-label">${modes[mode].name}</strong></a>`;
}
function campusMap(hero,guide){
  return `<div class="campus-map" role="group" aria-label="Mapa školního areálu">
    <div class="grounds" aria-hidden="true">
      <i class="street vertical"></i><i class="street horizontal"></i>
      <i class="green quad-nw"></i><i class="green quad-ne"></i><i class="green quad-sw"></i><i class="green quad-se"></i>
      <i class="grove g1"></i><i class="grove g2"></i><i class="grove g3"></i><i class="grove g4"></i>
      <i class="grove g5"></i><i class="grove g6"></i><i class="grove g7"></i><i class="grove g8"></i>
      <i class="bench bn1"></i><i class="bench bn2"></i><i class="bench bn3"></i><i class="bench bn4"></i>
      <i class="flowers f1"></i><i class="flowers f2"></i><i class="flowers f3"></i>
      <i class="garden-wall west"></i><i class="garden-wall east"></i>
      <i class="lamp lp1"></i><i class="lamp lp2"></i><i class="gate"></i>
      <i class="school-flags"><i></i><i></i><i></i><i></i></i>
    </div>
    ${modes.slice(0,4).map((_,i)=>campusBuilding(i)).join('')}
    <a class="bell-plaza" href="${guide?'#navod':'#rezim/4'}" ${guide?'data-practice':'data-mode="4"'} title="${guide?'Začít cvičný den':modes[4].detail}">
      <span class="plaza-art" aria-hidden="true"><i class="plinth"></i><i class="bell-frame"></i><i class="school-bell"></i></span>
      <strong class="map-label">${guide?'Cvičný den':modes[4].name}</strong>
    </a>
    <span class="map-player sprite" style="--hero:${hero}" aria-hidden="true"></span>
  </div>`;
}
function home(guide=false){
  const hero=activeHero(),record=dayBest(0);
  const dayAction=guide?'<button type="button" class="arcade-go" id="start-guide">Začít cvičný den <b aria-hidden="true">▶</b></button>':
    '<a class="arcade-go" href="#rezim/4">Vybrat rozvrh <b aria-hidden="true">▶</b></a>';
  const timetable=modes.slice(0,4).map((m,i)=>guide
    ? `<li><div class="practice-lesson"><i aria-hidden="true"></i><span>${m.name}<small>${practiceHints[i]}</small></span></div></li>`
    : `<li><a href="#rezim/${i}"><i aria-hidden="true"></i>${m.name}<b aria-hidden="true">›</b></a></li>`).join('');
  show(`<section class="campus">
    <header class="campus-heading"><div><h1>Školní areál</h1><p>${guide?'U školního zvonu začíná cvičný den.':'Vyber budovu a začni hrát.'}</p></div></header>
    <div class="campus-grid">
      <div class="map-case">${campusMap(hero,guide)}</div>
      <aside class="campus-rail">
        <section class="day-pass">
          <div class="pass-top"><i class="pass-icon" aria-hidden="true"></i><h2>${guide?'Cvičný školní den':'Školní den'}</h2></div>
          <p>${guide?'Čtyři krátké hodiny tě naučí ovládání.':'Všechny čtyři hodiny v jednom běhu.'}</p>
          <ol class="timetable">${timetable}</ol>
          ${!guide&&record!==null?`<p class="saved-time">Rekord · Lehký den <strong>${time(record)}</strong></p>`:''}
          ${dayAction}
        </section>
        <a id="open-cast" class="campus-cast" href="#postavy">${sprite(hero)}<span><small>Tvoje postava</small><strong>${HEROES[hero]}</strong></span><b aria-hidden="true">›</b></a>
        ${guide?'<button class="campus-help" id="skip">Přeskočit návod</button>':'<a class="campus-help" id="guide" href="#navod">Jak se hraje <span aria-hidden="true">↗</span></a>'}
      </aside>
    </div></section>`,'campus-page');
  if(guide){
    function startPractice(){save('web-tutorial-seen',true);launch(4,0,false,'',true);}
    get('start-guide').onclick=startPractice;
    app.querySelector('[data-practice]').onclick=e=>{e.preventDefault();startPractice();};
    get('skip').onclick=()=>{save('web-tutorial-seen',true);navigate('herna');};
  }
}
function setupScene(mode){
  const paper=[
    '<b>Sešity</b><i class="book-stack"></i>',
    '<b>Bakalář</b><span>Jméno <i>Sešit</i></span><span>Ema Horská <i>✓</i></span><span>Jonáš Král <i>□</i></span>',
    '<b>Skalníkův zápisník</b><span>Úkol <i>+/−</i></span><span>Celá čísla <i>+</i></span><span>Výpis <i>−</i></span>',
    '<b>Doplň výpis.</b><code>int body = 5;<br>printf("%d", <mark>___</mark>);</code>',
    '<b>Rozvrh</b><span>Sběr a docházka</span><span>Kontrola sešitů</span><span>Písemka z C</span>'
  ];
  return `<div class="scene scene-${mode}" aria-hidden="true">
    <div class="scene-map"><i class="sprite"></i></div>
    <div class="scene-paper">${paper[mode]}</div><i class="scene-pencil"></i>
  </div>`;
}
function setup(mode){
  const hero=activeHero(),labels=choices(mode);
  let ranked=!staticOnly&&read('web-competitive',false)===true;
  const levelLabel=mode===0?'Učebna':mode===4?'Rozvrh':'Obtížnost';
  const titles=['Sběr <em>sešitů</em>','<em>Docházka</em>','Kontrola <em>sešitů</em>','Písemka <em>z C</em>','Školní <em>den</em>'];
  show(`${back}<section class="setup-layout">
    <article class="setup-cover blackboard cover-${mode}">
      <div class="cover-copy">${icon(mode)}<h1>${titles[mode]}</h1><p>${modes[mode].detail}</p></div>
      ${setupScene(mode)}
    </article>
    <form class="panel setup-sheet" id="setup">
      <h2>Příprava běhu</h2>
      <fieldset class="setup-group tier-picker"><legend>${levelLabel}</legend>
        <select id="level" aria-label="${levelLabel}">${options(labels)}</select>
        <div class="tier-choices">${labels.map((label,i)=>`<button type="button" data-tier="${i}" aria-pressed="false">${label}</button>`).join('')}</div>
        <p class="info" id="level-note"></p>
      </fieldset>
      <button id="cast" class="cast-link setup-cast" type="button">${sprite(hero)}<span><small>Postava</small><strong>${HEROES[hero]}</strong></span><b>Změnit ›</b></button>
      <fieldset class="setup-group"><legend>Typ běhu</legend>
        <div class="segments"><button type="button" id="solo">Trénink</button><button type="button" id="ranked">Soutěžní</button></div>
        <label class="field" id="name-field">Přezdívka v žebříčku<input id="nickname" autocomplete="nickname" maxlength="20"></label>
        <p class="info" id="rank-note"></p>
      </fieldset>
      <div class="setup-foot"><div class="personal"><span>Osobní rekord</span><strong id="pb"></strong></div>
      <button type="submit" class="primary start-game">Spustit hru <span aria-hidden="true">→</span></button></div>
      <p class="status" id="error" role="status"></p>
    </form></section>`,'setup-page');
  const level=get('level'),oldLevel=read('tier-'+mode,0),tierButtons=get('setup').querySelectorAll('[data-tier]');
  level.value=String(labels[oldLevel]?oldLevel:0);
  get('nickname').value=read('web-nick','')||'';
  function refresh(){
    const t=+level.value;
    for(const button of tierButtons)button.setAttribute('aria-pressed',String(+button.dataset.tier===t));
    get('solo').setAttribute('aria-pressed',String(!ranked));get('ranked').setAttribute('aria-pressed',String(ranked));
    get('name-field').hidden=!ranked;
    get('rank-note').textContent=ranked?(mode===0?'Ověřený pohyb ze hry se zapíše do žebříčku.':'Žebříček měří čas od startu včetně přestávek. Osobní čas počítá hru a tresty.'):
      (staticOnly?'Trénink ukládá rekordy i postavy. Soutěžní režim čeká na připojení žebříčku.':'Osobní rekordy a postavy se ukládají v tomto prohlížeči.');
    const note=[
      [6,12,20][t]+' sešitů · čas běží od prvního kroku.',
      [4,6,8][t]+' sešitů · chybný zápis +2 s.',
      [4,6,8][t]+' sešitů · chybná známka +4 s.',
      'Tři úlohy · chybná odpověď +6 s. Přistižení okamžitě ukončí běh.',
      t===3?'12 hodin · tři rozvrhy za sebou.':'4 hodiny · odemkneš postavu '+HEROES[t+1]+' za '+time(targets[t])+' nebo rychleji.'
    ];
    get('level-note').textContent=note[mode];get('pb').textContent=time(best(category(mode,t),hero));
    const map=mode===0||mode===4?Math.min(t,2):0;
    app.querySelector('.scene-map').style.setProperty('--map','url('+new URL('../v1/map'+map+'.png',import.meta.url).href+')');
  }
  get('cast').onclick=()=>navigate('postavy/'+mode);
  level.onchange=()=>{save('tier-'+mode,+level.value);refresh();};
  for(const button of tierButtons)button.onclick=()=>{level.value=button.dataset.tier;level.onchange();};
  for(const [id,value] of [['solo',false],['ranked',true]])get(id).onclick=()=>{ranked=value;save('web-competitive',value);refresh();};
  get('setup').onsubmit=e=>{
    e.preventDefault();const nick=get('nickname').value.trim().normalize('NFC');
    if(ranked&&!/^[\p{L}\p{M}\p{N} _.-]{2,20}$/u.test(nick)){get('error').textContent='Zadej 2 až 20 písmen, číslic, mezer nebo znaků ._-';get('nickname').focus();return;}
    if(ranked)save('web-nick',nick);
    launch(mode,+level.value,ranked,nick,false);
  };
  get('ranked').disabled=staticOnly;
  refresh();
}
async function launch(mode,tier,ranked,nick,practice){
  const attempt=++launchId;
  primeSound(read('web-sound',true)!==false);
  try{engine??=await import('./play.js');}
  catch{
    if(attempt!==launchId)return;
    const message=get('error')||document.createElement('p');
    message.textContent='Hru se nepodařilo načíst. Zkontroluj připojení a zkus to znovu.';
    message.setAttribute('role','status');if(!message.isConnected)app.append(message);
    return;
  }
  if(attempt!==launchId)return;
  // The current route stays in browser history; a back gesture opens the in-game exit dialog.
  history.pushState(null,'','#hra');
  engine.startGame({mode,tier,ranked,nick,practice,hero:practice?0:activeHero()},handleReturn);
}
function handleReturn(cfg){navigate(cfg.practice?'herna':'rezim/'+cfg.mode);}
function characters(origin){
  const returnTo=origin===undefined?'herna':'rezim/'+origin;
  let equipped=activeHero();
  const available=HEROES.map((_,i)=>unlocked(i));
  show(`<div class="cast-page"><a class="backlink" href="#${returnTo}">‹ ${origin===undefined?'Herna':'Příprava běhu'}</a>
    <div class="panel"><h1>Postavy</h1>
    <div class="hero-select" aria-label="Výběr postavy">${HEROES.map((name,i)=>`<button type="button" class="hero-option" data-hero="${i}" aria-label="${name}" style="--tint:${tint[i]}">
        ${sprite(i)}<strong>${short[i]}</strong><small class="hero-state"></small></button>`).join('')}</div>
    <div class="cast-details"><div class="cast-hero" id="cast-detail"></div><div class="cast-text">
    <div class="trait"><b>+</b><span id="buff"></span></div><div class="trait minus"><b>−</b><span id="debuff"></span></div>
    <p class="unlock-info" id="unlock-note"></p><div class="actions"><button id="choose" class="primary" type="button"></button></div></div></div>
    </div></div>`,'characters-page');
  const buttons=app.querySelectorAll('[data-hero]');
  function preview(i){
    const open=available[i];
    for(const button of buttons){
      const id=+button.dataset.hero,active=id===equipped,picked=id===i;
      button.dataset.preview=String(picked);button.dataset.locked=String(!available[id]);
      button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',HEROES[id]+' · '+(active?'Vybráno':available[id]?'Vybrat':'Zamčeno'));
      button.querySelector('small').textContent=active?'✓ Vybráno':available[id]?'Vybrat':'Zamčeno';
    }
    const detail=get('cast-detail');detail.style.setProperty('--tint',tint[i]);
    detail.innerHTML=sprite(i,true)+'<h2>'+HEROES[i]+'</h2>';
    get('buff').textContent=perks[i][0];get('debuff').textContent=perks[i][1];
    const note=get('unlock-note');
    note.hidden=open;
    if(!open){
      const pb=dayBest(i-1);
      note.textContent='Pro odemčení vyhraj celý rozvrh '+days[i-1]+' za '+time(targets[i-1])+' nebo rychleji.'+(pb===null?'':' Tvůj nejlepší čas: '+time(pb)+'.');
    }
    const action=get('choose');
    action.textContent=open?(origin===undefined?'Zpět do herny':'Pokračovat s postavou '+short[i]):'Hrát rozvrh: '+days[i-1];
    action.onclick=()=>{if(open)navigate(returnTo);else {save('tier-4',i-1);navigate('rezim/4');}};
  }
  for(const button of buttons)button.onclick=()=>{
    const i=+button.dataset.hero;
    if(available[i]){equipped=i;save('web-hero',i);}
    preview(i);
  };
  preview(equipped);
}
let viewCleanup;
function settings(){
  const touch=matchMedia('(pointer:coarse)').matches;
  const draft=joy();
  const control=touch?`<h2>Joystick</h2><p class="info">Přetáhni kruh na místo, kde má odpočívat. Šipkami ho jemně posuneš.</p>
    <div class="joy-preview" id="preview">${sprite(0)}<button type="button" class="joy-circle" id="handle" aria-label="Poloha joysticku"></button></div>
    <label class="field">Velikost joysticku <span id="percent"></span><input type="range" min="70" max="145" step="5" id="size"></label>`:
    '<h2>Ovládání na počítači</h2><p class="key-guide"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> nebo šipky pro pohyb po učebně.</p>';
  show(`<div class="narrow">${back}<form class="panel prefs" id="settings"><h1>Nastavení</h1>${control}
    <label class="sound-option"><input id="audio" type="checkbox"> Zvukové efekty, kroky a hlášky</label>
    <div class="actions"><button class="primary" type="submit">Uložit</button><button id="cancel" type="button">Zrušit</button></div></form></div>`);
  get('audio').checked=read('web-sound',true)!==false;
  get('cancel').onclick=()=>navigate('herna');
  get('settings').onsubmit=e=>{
    e.preventDefault();if(touch)save('web-stick',draft);
    const enabled=get('audio').checked;save('web-sound',enabled);primeSound(enabled);navigate('herna');
  };
  if(!touch)return;
  const area=get('preview'),handle=get('handle'),slider=get('size');
  slider.value=Math.round(draft.size/90*100);
  function paint(){const s=draft.size;handle.style.setProperty('--sz',s+'px');handle.style.left=draft.x*(area.clientWidth-s)+'px';handle.style.top=draft.y*(area.clientHeight-s)+'px';get('percent').textContent=slider.value+' %';}
  const clamp=v=>Math.max(0,Math.min(1,v));
  let drag=null;
  handle.onpointerdown=e=>{e.preventDefault();const r=handle.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};handle.setPointerCapture(e.pointerId);};
  handle.onpointermove=e=>{if(drag?.id!==e.pointerId)return;const r=area.getBoundingClientRect();draft.x=clamp((e.clientX-r.left-area.clientLeft-drag.x)/(area.clientWidth-draft.size));draft.y=clamp((e.clientY-r.top-area.clientTop-drag.y)/(area.clientHeight-draft.size));paint();};
  handle.onpointerup=handle.onlostpointercapture=()=>{drag=null;};
  handle.onkeydown=e=>{const d={ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowDown:[0,.03],ArrowUp:[0,-.03]}[e.key];if(d){e.preventDefault();draft.x=clamp(draft.x+d[0]);draft.y=clamp(draft.y+d[1]);paint();}};
  slider.oninput=()=>{draft.size=Math.round(90*(+slider.value)/100);paint();};
  const observer=new ResizeObserver(paint);observer.observe(area);viewCleanup=()=>observer.disconnect();paint();
}
const cache=new Map(),pending=new Map();
export function invalidateBoard(cat){cache.delete(cat);}
function board(){
  const boardIntro=staticOnly?'Tady najdeš osobní rekordy z tohoto prohlížeče. Společný žebříček zatím není připojený.':'Deset nejrychlejších hráčů v každé kategorii.';
  show('<div class="narrow">'+back+'<div class="panel board-panel"><h1>Žebříčky</h1><p class="lead">'+boardIntro+'</p><div class="filters"><label class="field">Režim<select id="bm">'+options(modes.map(m=>m.name))+'</select></label><label class="field">Kategorie<select id="bt"></select></label><label class="field">Postava<select id="bh">'+options(['Celkově',...HEROES])+'</select></label></div><table class="list"><thead><tr><th>Pořadí</th><th>Hráč</th><th>Postava</th><th>Čas</th></tr></thead><tbody id="rows"></tbody></table><p id="boardmsg" class="lead" role="status"></p><button class="btn" id="reload" hidden>Načíst znovu</button></div></div>');
  const bm=get('bm'),bt=get('bt'),bh=get('bh'),msg=get('boardmsg');let requestId=0;
  function showScores(scores,emptyMessage){
    get('rows').innerHTML=scores.map((entry,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(entry.nick)+'</td><td>'+esc(short[entry.hero])+'</td><td>'+time(entry.ms)+'</td></tr>').join('');
    msg.textContent=scores.length?'':emptyMessage;
  }
  async function load(){
    const id=++requestId,cat=category(+bm.value,+bt.value);get('rows').replaceChildren();get('reload').hidden=true;msg.textContent='Načítám pořadí…';
    if(staticOnly){
      const selected=Number(bh.value);
      const scores=HEROES.map((_,hero)=>({hero,nick:'Ty',ms:best(cat,hero)}))
        .filter(row=>row.ms!==null && (!selected || row.hero===selected-1)).sort((a,b)=>a.ms-b.ms);
      showScores(scores,'Pro tento výběr ještě nemáš dokončený běh.');
      return;
    }
    try{
      let row=cache.get(cat);
      if(!row||Date.now()-row.at>60000){
        if(!pending.has(cat))pending.set(cat,api('board?room='+cat).then(data=>{const v={at:Date.now(),boards:data.boards};cache.set(cat,v);return v;}).finally(()=>pending.delete(cat)));
        row=await pending.get(cat);
      }
      if(!msg.isConnected||id!==requestId)return;
      showScores(row.boards[+bh.value],'Zatím bez výsledku. První čas může být tvůj.');
    }catch(err){if(!msg.isConnected||id!==requestId)return;msg.textContent=err.message;get('reload').hidden=false;}
  }
  const filters=read('web-board',{});bm.value=String(modes[filters?.mode]?filters.mode:0);
  function storeFilter(){save('web-board',{mode:+bm.value,tier:+bt.value,hero:+bh.value});load();}
  bm.onchange=()=>{bt.innerHTML=options(choices(+bm.value));storeFilter();};
  bt.innerHTML=options(choices(+bm.value));bt.value=String(choices(+bm.value)[filters?.tier]?filters.tier:0);bh.value=String(filters?.hero>=0&&filters.hero<5?filters.hero:0);
  bt.onchange=bh.onchange=storeFilter;get('reload').onclick=load;load();
}
function render(){
  launchId++;
  const parts=location.hash.slice(1).split('/'),route=parts[0],arg=parts[1];
  if(engine?.isPlaying()){
    if(route==='hra')return;
    history.replaceState(null,'','#hra');engine.requestExit(()=>navigate(route+(arg?'/'+arg:'')));return;
  }
  viewCleanup?.();viewCleanup=null;engine?.resetGame();
  const navRoute=route==='zebricky'||route==='nastaveni'?route:'herna';
  document.querySelectorAll('nav a').forEach(el=>{
    if(el.hash==='#'+navRoute)el.setAttribute('aria-current',navRoute===route||!route?'page':'location');
    else el.removeAttribute('aria-current');
  });
  if(route==='zebricky')return board();
  if(route==='nastaveni')return settings();
  if(route==='postavy')return characters(/^[0-4]$/.test(arg)?+arg:undefined);
  if(route==='rezim'&&/^[0-4]$/.test(arg))return setup(+arg);
  home(route==='navod'||(!route&&!read('web-tutorial-seen',false)));
}
window.addEventListener('hashchange',render);
window.addEventListener('programko-score',e=>invalidateBoard(e.detail));
render();
