import {account} from './account.js';
import {HEROES,modes,days,targets,perks,choices,category} from './day.js';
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

function still(mode){
  return `<span class="still" aria-hidden="true">${icon(mode)}</span>`;
}
function home(guide=false){
  const hero=activeHero(),record=dayBest(0);
  const action=guide?'<button id="start-guide" class="feature-action" type="button">Začít cvičný den <span aria-hidden="true">→</span></button>':
    '<a class="feature-action" href="#rezim/4" data-mode="4">Vybrat rozvrh <span aria-hidden="true">→</span></a>';
  const auxiliary=guide?'<button type="button" class="quiet-action" id="skip">Přeskočit návod</button>':'<a class="quiet-action" href="#navod">Jak se hraje?</a>';
  const lessons=modes.slice(0,4).map((m,i)=>`<a class="mode-card" data-mode="${i}" href="#rezim/${i}">${still(i)}<span><strong>${m.name}</strong><small>${m.detail}</small></span></a>`).join('');
  const cast=HEROES.map((name,i)=>{
    const state=i===hero?'selected':unlocked(i)?'open':'locked';
    const label=state==='selected'?'Vybraná postava':state==='open'?'Odemčeno':'Zamčeno';
    return `<li class="roster-person" data-state="${state}">${sprite(i)}<strong>${short[i]}</strong><small>${label}</small></li>`;
  }).join('');
  show(`<section class="lobby arcade">
    <article class="day-feature">
      <div class="room-plate"><img src="./v1/map0.png" alt=""></div>
      <div class="day-copy"><h1>${guide?'Cvičný den':'Školní den'}</h1>
        <p>${guide?'Dva sešity, krátká docházka a jeden znak v programu. Vyzkoušej si všechny čtyři hodiny nanečisto.':'Seber sešity, zapiš docházku, zkontroluj úkoly a zvládni písemku. Čtyři hodiny na jeden čas.'}</p>
        <div class="actions">${action}${auxiliary}</div>
        ${!guide&&record!==null?`<small class="feature-record">Nejlepší lehký den <b>${time(record)}</b></small>`:''}
      </div>
    </article>
    <div class="arcade-main"><h2>Jednotlivé hodiny</h2><div class="lesson-cards">${lessons}</div>
      <section class="roster"><header><h2>Postavy</h2><a id="open-cast" href="#postavy" aria-label="Změnit postavu, nyní ${HEROES[hero]}">Změnit postavu →</a></header><ul>${cast}</ul></section>
    </div></section>`,'library-page');
  if(guide){
    get('start-guide').onclick=()=>{save('web-tutorial-seen',true);launch(4,0,false,true);};
    get('skip').onclick=()=>{save('web-tutorial-seen',true);navigate('herna');};
  }
}
function setup(mode){
  const hero=activeHero(),labels=choices(mode);
  let ranked=!staticOnly&&read('web-competitive',false)===true;
  const levelLabel=mode===0?'Učebna':mode===4?'Rozvrh':'Obtížnost';
  show(`${back}<section class="setup-layout">
    <article class="lesson-cover cover-${mode}">
      <div class="cover-copy"><h1>${modes[mode].name}</h1><p>${modes[mode].detail}</p></div>
      ${still(mode)}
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
        <p id="name-field" class="info" role="status"></p>
        <p class="info" id="rank-note"></p>
      </fieldset>
      <div class="setup-foot"><div class="personal"><span>Osobní rekord</span><strong id="pb"></strong></div>
      <button type="submit" class="primary start-game">Spustit hru <span aria-hidden="true">→</span></button></div>
      <p class="status" id="error" role="status"></p>
    </form></section>`,'setup-page');
  const level=get('level'),oldLevel=read('tier-'+mode,0),tierButtons=get('setup').querySelectorAll('[data-tier]');
  level.value=String(labels[oldLevel]?oldLevel:0);
  const accountLine=get('name-field'),start=get('setup').querySelector('[type=submit]');
  let player=null,loading=false;
  async function rankedAccount(){
    if(!ranked || loading)return;
    loading=true;player=null;refresh();
    try{
      const data=await api('account');player=data.name;
      if(accountLine.isConnected)accountLine.innerHTML=player?'Hraješ jako <strong>'+esc(player)+'</strong>.':'Soutěžní čas se uloží pod jménem tvého účtu.';
    }catch(err){if(accountLine.isConnected)accountLine.textContent=err.message;}
    finally{loading=false;if(accountLine.isConnected)refresh();}
  }
  function refresh(){
    const t=+level.value;
    for(const button of tierButtons)button.setAttribute('aria-pressed',String(+button.dataset.tier===t));
    get('solo').setAttribute('aria-pressed',String(!ranked));get('ranked').setAttribute('aria-pressed',String(ranked));
    accountLine.hidden=!ranked;
    if(ranked && loading)accountLine.textContent='Načítám účet…';
    start.disabled=ranked && loading;
    start.firstChild.textContent=ranked&&!player&&!loading?'Přihlásit se ':'Spustit hru ';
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

  }
  get('cast').onclick=()=>navigate('postavy/'+mode);
  level.onchange=()=>{save('tier-'+mode,+level.value);refresh();};
  for(const button of tierButtons)button.onclick=()=>{level.value=button.dataset.tier;level.onchange();};
  for(const [id,value] of [['solo',false],['ranked',true]])get(id).onclick=()=>{ranked=value;save('web-competitive',value);refresh();if(value)rankedAccount();};
  get('setup').onsubmit=e=>{
    e.preventDefault();
    if(ranked&&!player){navigate('ucet/'+mode);return;}
    launch(mode,+level.value,ranked,false);
  };
  get('ranked').disabled=staticOnly;
  refresh();rankedAccount();
}
async function launch(mode,tier,ranked,practice){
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
  engine.startGame({mode,tier,ranked,practice,hero:practice?0:activeHero()},handleReturn);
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
async function settings(){
  const touch=matchMedia('(any-pointer:coarse)').matches || navigator.maxTouchPoints>0;
  const draft=joy();
  const control=touch?`<p class="info">Přesuň joystick prstem nebo šipkami.</p>
    <div class="stick-preview" id="preview"></div>
    <label class="field">Velikost joysticku <span id="percent"></span><input type="range" min="70" max="145" step="5" id="size"></label>`:
    '<h2>Ovládání na počítači</h2><p class="key-guide"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> nebo šipky pro pohyb po učebně.</p>';
  show(`<div class="narrow"><form class="panel prefs" id="settings"><header class="prefs-heading"><h1>Nastavení</h1>${back}</header>${control}
    <label class="sound-option"><input id="audio" type="checkbox"> Zvukové efekty, kroky a hlášky</label>
    <div class="actions"><button class="primary" type="submit">Uložit</button><button id="cancel" type="button">Zrušit</button></div></form></div>`,'settings-page');
  get('audio').checked=read('web-sound',true)!==false;
  get('cancel').onclick=()=>navigate('herna');
  get('settings').onsubmit=e=>{
    e.preventDefault();if(touch)save('web-stick',draft);
    const enabled=get('audio').checked;save('web-sound',enabled);primeSound(enabled);navigate('herna');
  };
  if(!touch)return;
  const area=get('preview'),slider=get('size'),percent=get('percent');
  slider.value=Math.round(draft.size/90*100);
  let preview;
  function sizeLabel(){percent.textContent=slider.value+' %';}
  sizeLabel();
  slider.oninput=()=>{draft.size=Math.round(90*(+slider.value)/100);sizeLabel();preview?.layoutStick();};
  try{
    const {loadCollection}=await import('./play.js');
    const mount=await loadCollection();
    if(!area.isConnected)return;
    const tier=Number(read('tier-0',0));
    function fit(){
      const width=document.documentElement.clientWidth,height=Math.max(215,window.innerHeight-52);
      const scale=Math.min(area.clientWidth/width,area.clientHeight/height,1);
      area.style.setProperty('--field-width',width+'px');
      area.style.setProperty('--scene-height',height+'px');
      area.style.setProperty('--scene-scale',scale);
    }
    fit();
    preview=mount(area,{hero:activeHero(),tier:[0,1,2].includes(tier)?tier:0,joystick:draft,editJoystick:true});
    const observer=new ResizeObserver(fit);observer.observe(area);
    window.addEventListener('resize',fit);
    viewCleanup=()=>{observer.disconnect();window.removeEventListener('resize',fit);preview.dispose();};
  }catch{
    if(area.isConnected)area.textContent='Náhled učebny se nepodařilo načíst. Obnov stránku a zkus to znovu.';
  }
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
  const navRoute=['zebricky','nastaveni','ucet'].includes(route)?route:'herna';
  document.querySelectorAll('nav a').forEach(el=>{
    if(el.hash==='#'+navRoute)el.setAttribute('aria-current',navRoute===route||!route?'page':'location');
    else el.removeAttribute('aria-current');
  });
  if(route==='ucet')return account(arg);
  if(route==='zebricky')return board();
  if(route==='nastaveni')return settings();
  if(route==='postavy')return characters(/^[0-4]$/.test(arg)?+arg:undefined);
  if(route==='rezim'&&/^[0-4]$/.test(arg))return setup(+arg);
  home(route==='navod'||(!route&&!read('web-tutorial-seen',false)));
}
window.addEventListener('hashchange',render);
window.addEventListener('programko-score',e=>invalidateBoard(e.detail));
render();
