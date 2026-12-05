import {HEROES,modes,choices,lessons,category,lessonSeed,penalty,practiceHints,unlockFor} from './day.js';
import {get,show,api,read,save,joy,time,unlocked,setBest,best,esc,icon} from './ui.js';
import {primeSound,cue,stopSound} from './sound.js';

let game=null;
const sheets=new Map();
function css(url){
  if(!sheets.has(url)){
    const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL(url,import.meta.url);
    const ready=new Promise((resolve,reject)=>{sheet.onload=resolve;sheet.onerror=()=>{sheet.remove();sheets.delete(url);reject(Error('Herní vzhled se nepodařilo načíst.'));};});
    sheets.set(url,ready);document.head.append(sheet);
  }
  return sheets.get(url);
}
export async function loadCollection(){
  const [module]=await Promise.all([import('./collection.js'),css('collection.css?v=b23c73531fa5')]);
  return module.mountCollection;
}
async function component(mode){
  if(mode===0)return loadCollection();
  if(mode===3){return (await import('./exam.js')).mountExam;}
  const [module]=await Promise.all([import('./desks.js'),css('desks.css?v=82293876d77b')]);return mode===1?module.mountAttendance:module.mountGrading;
}
export function isPlaying(){return game!==null&&game.phase!=='result';}
function advanceClock(g){
  const now=performance.now();
  if(g.since!==null){g.current+=now-g.since;g.since=now;}
}
function synchronize(g){
  advanceClock(g);g.since=g.phase==='live' && !document.hidden && (g.wantsClock||g.frozen) && g.plan[g.index].mode!==0?performance.now():null;
}
function tick(g){
  if(g!==game||g.phase!=='live')return;
  advanceClock(g);
  if(g.since!==null && g.watch)g.watch.textContent=time(g.total+g.current+g.fines);
  if(g.cfg.hero===1&&g.plan[g.index].mode!==0&&g.wantsClock&&!g.frozen&&g.current>=g.iceAt)freeze(g);
}
function freeze(g){
  g.frozen=true;g.handle?.pause();get('lesson').inert=true;
  const layer=document.createElement('div');layer.className='overlay-ui frost-ui';layer.id='frost';
  layer.innerHTML='<h2>Zamrznutí</h2><p>Klepni na ledovou vločku.</p><button aria-label="Rozmrazit">❄</button>';
  get('layout').append(layer);const button=layer.querySelector('button');
  button.style.left=(15+Math.random()*70)+'%';button.style.top=(35+Math.random()*45)+'%';
  button.onclick=()=>{g.frozen=false;layer.remove();get('lesson').inert=false;g.iceAt=g.current+10000+Math.random()*10000;if(g.phase==='live')g.handle?.resume();};
  button.focus({preventScroll:true});
}
function unmount(g){
  clearInterval(g.timer);g.timer=0;g.since=null;g.handle?.dispose();g.handle=null;
}
export function resetGame(){if(game){const g=game;game=null;unmount(g);stopSound();}}
const errorMessage=err=>err?.message||'Načtení hry se nezdařilo.';
export async function startGame(cfg,onReturn){
  resetGame();
  primeSound(read('web-sound',true)!==false);
  const g={cfg,onReturn,cat:category(cfg.mode,cfg.tier),plan:lessons(cfg.mode,cfg.tier),index:0,total:0,fines:0,current:0,since:null,phase:'starting',records:[],review:[],failed:false};
  game=g;show('<div class="narrow panel"><h2>Připravuji učebnu…</h2><div class="actions"><button id="leave">Zrušit</button></div></div>');get('leave').onclick=()=>exit(g);
  try{
    const [factory,ticket]=await Promise.all([component(g.plan[0].mode),cfg.ranked?api('start',{room:g.cat,hero:cfg.hero}):Promise.resolve(null)]);
    if(g!==game)return;
    g.seed=ticket?.seed??crypto.getRandomValues(new Uint32Array(1))[0];g.ticket=ticket;
    mount(g,factory);
  }catch(err){if(g===game)loadError(g,err);}
}
function exit(g){if(g!==game)return;resetGame();g.onReturn(g.cfg);}
function loadError(g,err){
  unmount(g);g.phase='error';show('<div class="narrow panel"><h2>Hru se nepodařilo načíst</h2><p class="lead" id="loaderr"></p><div class="actions"><button class="primary" id="again">Zkusit znovu</button><button id="leave">Zpět</button></div></div>');
  get('loaderr').textContent=errorMessage(err);get('again').onclick=()=>startGame(g.cfg,g.onReturn);get('leave').onclick=()=>exit(g);
}
function mount(g,factory){
  if(game!==g)return;
  const {mode,tier}=g.plan[g.index],token=Symbol();g.lessonToken=token;
  g.phase='live';g.current=0;g.since=null;g.wantsClock=true;g.errors=0;g.frozen=false;g.iceAt=10000+Math.random()*10000;
  const title=g.cfg.practice?'Cvičný školní den':g.cfg.mode===4?choices(4)[g.cfg.tier]:choices(mode)[tier];
  const sub=title+(g.plan.length>1?' · '+(g.index+1)+' / '+g.plan.length:'');
  show('<section id="layout" class="game-layout"><header class="playbar"><div class="play-name">'+icon(mode)+'<div><small>'+esc(sub)+'</small><strong>'+modes[mode].name+'</strong></div></div><div class="play-status" id="playstatus"></div><div class="play-right"><span id="watch" class="watch" aria-label="Herní čas">'+time(g.total+g.fines)+'</span><button class="pause-btn" id="pause" aria-label="Pozastavit hru">Pauza</button></div></header><div class="lesson-root" id="lesson"></div></section>','game-page');
  const current=()=>game===g&&g.lessonToken===token&&['live','paused'].includes(g.phase);
  get('layout').dataset.mode=mode;
  if(document.fullscreenEnabled){
    const full=document.createElement('button');full.className='pause-btn';full.type='button';
    full.textContent='⛶';full.setAttribute('aria-label','Přepnout celou obrazovku');full.title='Celá obrazovka';
    full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{full.hidden=true;}};
    get('pause').before(full);
  }
  g.watch=get('watch');
  const opts={tier,hero:g.cfg.hero,seed:lessonSeed(g.seed,g.index),practice:g.cfg.practice,ranked:g.cfg.ranked,sound:read('web-sound',true)!==false,cue,joystick:mode===0?joy():undefined,roster:mode===2?g.roster:undefined,
    status(text){if(current())get('playstatus').textContent=text??'';},
    setCollectionTime(ms){if(current()&&mode===0&&ms!==g.current){g.current=ms;g.watch.textContent=time(g.total+ms+g.fines);}},
    setClockRunning(value){if(current()){g.wantsClock=Boolean(value);synchronize(g);}},
    mistake(){if(!current())return false;g.errors++;const forgiven=g.cfg.hero===1&&g.errors===1;if(!forgiven)g.fines+=penalty[mode];return forgiven;},
    finish(outcome){if(current())completeLesson(g,outcome);}
  };
  get('pause').onclick=()=>pause(g);synchronize(g);
  g.handle=factory(get('lesson'),opts);
  if(mode!==0)g.timer=setInterval(()=>tick(g),90);
  if(document.hidden)pause(g);
}
function completeLesson(g,out){
  advanceClock(g);const lesson=g.plan[g.index];
  if(lesson.mode===0&&Number.isFinite(out.ms))g.current=out.ms;
  g.total+=Math.round(g.current);g.current=0;if(!out.success)g.failed=true;
  if(out.caught)g.caught=true;
  g.records.push({actions:out.actions,errors:g.errors});
  if(lesson.mode===1)g.roster=out.roster;
  if(out.review?.length)g.review.push(...out.review);
  unmount(g);g.lessonToken=null;
  if(g.index+1===g.plan.length||out.caught||(!out.success&&!(g.cfg.mode===4&&g.cfg.tier===3)))return result(g,!g.failed);
  g.index++;g.phase='between';const next=g.plan[g.index];
  if(next.mode===0)g.roster=undefined;
  show('<div class="narrow panel lesson-slip">'+icon(next.mode)+'<p class="info">'+(g.cfg.practice?'Cvičný školní den':esc(choices(4)[g.cfg.tier]))+' · '+(g.index+1)+' / '+g.plan.length+'</p><h1>'+modes[next.mode].name+'</h1><p class="lead">'+(g.cfg.practice?practiceHints[next.mode]:modes[next.mode].detail)+'</p><div class="personal"><span>Dosavadní čas s tresty</span><strong>'+time(g.total+g.fines)+'</strong></div><div class="actions"><button class="primary" id="next">Pokračovat <span aria-hidden="true">→</span></button><button id="stop">Ukončit den</button></div></div>');
  get('next').onclick=async()=>{if(g.phase!=='between')return;g.phase='loading';get('next').disabled=true;try{const maker=await component(next.mode);if(g===game)mount(g,maker);}catch(err){if(g===game)loadError(g,err);}};
  get('stop').onclick=()=>requestExit(()=>g.onReturn(g.cfg));
}
function pause(g,onLeave){
  stopSound();
  if(g.phase==='live'){
    advanceClock(g);g.phase='paused';g.since=null;
    if(!g.frozen)g.handle?.pause();
    get('lesson').inert=true;
  }
  const old=get('pause-layer');if(old)old.remove();
  const layer=document.createElement('div');layer.className='overlay-ui';layer.id='pause-layer';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');
  layer.innerHTML='<div class="panel"><h2>'+ (onLeave?'Ukončit rozehranou hru?':'Pauza')+'</h2><p class="lead">'+(onLeave?'Rozběhnutý pokus se neuloží.':g.cfg.ranked&&g.cat>2?'Osobní stopky stojí. Soutěžní čas běží od startu.':'Herní čas je pozastavený.')+'</p><div class="actions"><button id="resume" class="primary">Pokračovat</button><button id="quit">Ukončit pokus</button></div></div>';
  document.body.append(layer);get('resume').focus({preventScroll:true});
  get('resume').onclick=()=>{if(document.hidden)return;layer.remove();if(g.phase==='paused'){g.phase='live';get('lesson').inert=g.frozen;if(!g.frozen)g.handle?.resume();synchronize(g);}};
  get('quit').onclick=()=>{layer.remove();if(onLeave){if(game===g)resetGame();onLeave();}else exit(g);};
}
export function requestExit(onLeave){
  const g=game;if(!g){onLeave();return;}
  if(g.phase==='error'||g.phase==='starting'){resetGame();onLeave();return;}
  pause(g,onLeave);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game?.phase==='live')pause(game);});
window.addEventListener('pagehide',()=>{if(game?.phase==='live')pause(game);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&game?.phase==='live'&&document.activeElement?.tagName!=='TEXTAREA'){e.preventDefault();pause(game);}});
function result(g,won){
  g.phase='result';const cfg=g.cfg,ms=g.total+g.fines,eligible=won&&!cfg.practice;
  const unlock=unlockFor(cfg.mode,cfg.tier,ms,won,cfg.practice),fresh=unlock&&!unlocked(unlock);

  if(won)cue('finish');
  if(fresh)save('web-unlocked-'+unlock,true);
  show('<div class="narrow panel lesson-slip result-slip">'+icon(cfg.mode)+'<p class="info">'+(cfg.practice?'Cvičný školní den':modes[cfg.mode].name+' · '+choices(cfg.mode)[cfg.tier])+'</p><h1>'+(won?(cfg.practice?'Návod dokončen':'Hotovo!'):'Pokus skončil')+'</h1><strong class="result-time">'+time(ms)+'</strong><div class="result-line"><span>Aktivní hra</span><strong>'+time(g.total)+'</strong></div><div class="result-line"><span>Časové tresty</span><strong>+'+(g.fines/1000)+' s</strong></div>'+(eligible?'<div class="result-line"><span id="best-label">Osobní rekord</span><strong id="best-value">'+time(best(g.cat,cfg.hero))+'</strong></div>':'')+(fresh?'<p class="lead"><strong>Nová postava: '+HEROES[unlock]+'</strong></p>':'')+(g.review.length?'<details><summary>Projít chyby po řádcích</summary></details>':'')+'<p id="upload" class="info" role="status"></p><button class="btn" id="retry-send" hidden>Odeslat znovu</button><div class="actions"><button id="again" class="primary">'+(cfg.practice?'Do herny':'Hrát znovu')+'</button><button id="leave">'+(cfg.practice?'Zopakovat návod':'Zpět k výběru')+'</button>'+(cfg.ranked?'<button id="leader">Žebříčky</button>':'')+'</div></div>');
  if(g.review.length){
    const details=document.querySelector('details');
    const lines=g.review.flatMap(entry=>{
      const [context,solution='']=String(entry).split('\nVzorové řešení\n');
      const groups=solution.split(/\n(?=Řádek \d+ · )/);
      return groups.map(line=>({context,line}));
    });
    const progress=document.createElement('p'),context=document.createElement('pre'),line=document.createElement('pre');
    const controls=document.createElement('div'),prev=document.createElement('button'),next=document.createElement('button');
    details.querySelectorAll('pre').forEach(el=>el.remove());
    controls.className='actions';context.className=line.className='review';progress.className='info';
    prev.textContent='‹ Předchozí řádek';next.textContent='Další řádek ›';controls.append(prev,next);
    details.append(context,progress,line,controls);
    let index=0;
    function update(){
      progress.textContent='Vzorové řešení · '+(index+1)+' / '+lines.length;
      context.textContent=lines[index].context;line.textContent=lines[index].line;
      prev.disabled=index===0;next.disabled=index===lines.length-1;
    }
    prev.onclick=()=>{index--;update();};next.onclick=()=>{index++;update();};update();
  }
  if(!won){
    const why=document.createElement('p');why.className='lead';
    why.textContent=g.caught?'Skalník tě přistihl při opisování. „Tak pojď k tabuli, broučku!“':'V písemce chyběly body k úspěšnému dokončení.';
    document.querySelector('.result-time').before(why);
  }
  get('again').onclick=()=>cfg.practice?exit(g):startGame(cfg,g.onReturn);
  get('leave').onclick=()=>cfg.practice?startGame(cfg,g.onReturn):exit(g);
  if(cfg.ranked)get('leader').onclick=()=>{save('web-board',{mode:cfg.mode,tier:cfg.tier,hero:0});location.hash='zebricky';};
  if(!eligible)return;
  const actions=get('again').parentElement,choice=document.createElement('div');
  choice.className='actions';
  choice.innerHTML='<button class="primary" id="keep-time">Zaznamenat čas</button><button id="omit-time">Nezaznamenat čas</button>';
  actions.before(choice);actions.hidden=true;
  const payload=g.ticket?{token:g.ticket.token,log:g.cat<=2?g.records[0].actions:g.records.map(r=>r.actions)}:null;
  // Verify at the finish line so time spent choosing never counts toward the score.
  const prepare=()=>api('prepare',payload).then(()=>null,err=>err);
  let prepared=payload?prepare():null;
  get('omit-time').onclick=async()=>{
    if(payload){
      choice.inert=true;
      try{await prepared;await api('discard',{token:payload.token});}
      catch(err){get('upload').textContent=errorMessage(err);choice.inert=false;return;}
    }
    choice.remove();actions.hidden=false;get('upload').textContent='Čas se nezaznamenal.';
  };
  get('keep-time').onclick=()=>{
    choice.remove();actions.hidden=false;
    if(setBest(g.cat,cfg.hero,ms)){get('best-label').textContent='Nový osobní rekord';get('best-value').textContent=time(ms);}
    if(payload)send();else get('upload').textContent='Čas byl zaznamenán.';
  };
  const msg=get('upload'),retry=get('retry-send');
  async function send(){
    msg.textContent='Ověřuji výsledek…';retry.hidden=true;
    
    try{
      const problem=await prepared;if(problem)throw problem;
      const data=await api('confirm',{token:g.ticket.token});
      msg.textContent='Soutěžní čas '+time(data.ms)+' · nejlepší pořadí celkově: '+data.overall.rank+'. · za postavu: '+data.individual.rank+'.';
      window.dispatchEvent(new CustomEvent('programko-score',{detail:g.cat}));
    }catch(err){msg.textContent='Výsledek se nezapsal. '+errorMessage(err);retry.hidden=false;}
  }
  retry.onclick=async()=>{if(await prepared)prepared=prepare();send();};
}
