import {questions,seats,paperText,createExam,advanceExam,examAction,tapCost,markExam,passed,position,route,verifiedGap} from './exam-rules.js';
import {primeSound,cue,prepareSteps,footstep,speak,stopSound} from './sound.js';

const stages={away:'Je dál',turning:'Otáčí se',watching:'Dívá se',distracted:'Je odlákán'};
const levels=['Lehká','Střední','Těžká'];
const here=file=>new URL(file,import.meta.url);
const portrait=new Image(),room=new Image();
portrait.src=here('../v1/players.png');room.src=here('../v1/map0.png');
const buttons=[[';','(',')','{','}','[',']'],['"','%','&','=','<','>','Konec']];
const shirts=['#db9c58','#998ac1','#699aa2','#cc7978','#799b71','#6383ad'];
const hair=['#554133','#312e2b','#9b6845','#483628','#a97e48','#513d35'];
const skin=['#e7bd92','#b78161','#e2ad87','#b58562','#e7bd98','#cc9674'];
const placeholder=['Chybějící znak nebo číslo','Chybějící výraz','Chybějící řádek C'];
function element(tag,className,value){
  const el=document.createElement(tag);if(className)el.className=className;
  if(value!==undefined)el.textContent=value;return el;
}
function button(text,style,fn){
  const b=element('button','ex-button '+style,text);b.type='button';b.onclick=fn;return b;
}
function ellipse(c,x,y,rx,ry,fill){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function rect(c,x,y,w,h,r,fill){
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function tag(c,text,x,y,w,color,ink){
  rect(c,x-w/2,y-9,w,15,4,color);c.fillStyle=ink;c.font='bold 9px system-ui';c.textAlign='center';c.fillText(text,x,y+2);
}
function drawRoom(canvas,s) {
  const w=Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2));
  if(!w) return;
  if(canvas.width!==w || canvas.height!==w)canvas.width=canvas.height=w;
  const c=canvas.getContext('2d');c.setTransform(w/320,0,0,w/320,0,0);
  if(room.naturalWidth)c.drawImage(room,0,0,320,320);
  for(let i=0;i<seats.length;i++){
    const {x,y}=seats[i],me=s.seatId===i;
    if(me)ellipse(c,x,y,13,9,'#ffcb59');
    if(me && s.hero && portrait.naturalWidth)c.drawImage(portrait,0,s.hero*144,120,144,x-16,y-27,32,38);
    else {
      ellipse(c,x,y+4,10,3,'#21362b38');rect(c,x-7,y-7,14,12,4,shirts[i]);
      ellipse(c,x,y-9,6.4,6.6,skin[i]);ellipse(c,x,y-11,6.6,5,hair[i]);
      if(i%2)ellipse(c,x-5,y-10,3,4,hair[i]);
    }
  }
  const p=route(s),{x,y}=position(p);
  const face=s.stage==='distracted'?seats[s.mumbler].x:s.stage==='away'?position(p+s.dir).x:s.seat.x;
  const pose=Math.round(p/3.5)%8;
  const mini=canvas.clientWidth<100;
  const zoom=mini?Math.max(1,90/canvas.clientWidth):1;
  if(mini){
    ellipse(c,x,y,17*zoom,9*zoom,'#fff6dd');
    ellipse(c,x,y,13*zoom,6*zoom,'#9b5525');
  }
  if(portrait.naturalWidth){
    c.save();c.translate(x,y);c.scale(face>=x?zoom:-zoom,zoom);
    c.drawImage(portrait,pose*120,0,120,144,-20,-34,40,48);c.restore();
  }
  tag(c,'TY',s.seat.x,s.seat.y+19,27,'#285641','#fffde8');
  if(s.stage==='distracted'){
    const first=s.time-s.at<450,who=first?seats[s.mumbler]:{x,y:y-17},bw=first?43:103;
    const bx=Math.max(bw/2+2,Math.min(318-bw/2,who.x));
    tag(c,first?'Hmm…':'Pojď sem, broučku!',bx,who.y-22,bw,'#fffdf3','#243e36');
  }
}
// Each submission owns a fresh local interpreter. Termination also stops non-yielding C.
function grade(q,answer,done){
  let worker,deadline,index=0,out='',closed=false;
  const cancel=()=>{closed=true;clearTimeout(deadline);worker?.terminate();};
  const finish=(ok,msg)=>{if(!closed){cancel();done(ok,msg);}};
  const unavailable=()=>finish(null,'Opravu se nepodařilo spustit. Zkus odevzdat znovu.');
  const code='#include <stdio.h>\nint main(){\n'+paperText(q,answer)+'\nreturn 0;\n}';
  const run=()=>{out='';worker.postMessage([index+1,'run',code,q.cases[index][0]+'\n',{maxTimeout:1200}]);};
  try{
    worker=new Worker(here('jscpp.js'));worker.onerror=e=>{e.preventDefault();unavailable();};
    worker.onmessage=({data:m})=>{
      if(closed)return;
      if(m.err){finish(false,'Chyba v programu. '+String(m.msg || 'Zkontroluj zápis.').slice(0,120));return;}
      if(m.type==='stdio.write'){out+=m.data;if(out.length>4096)finish(false,'Program vypsal příliš mnoho textu.');return;}
      if(!m.id)return;
      const actual=out.replace(/[\r\n]+$/,''),[input,expected]=q.cases[index];
      if(actual!==expected){finish(false,'Vstup '+(input||'(prázdný)')+' · očekáváno '+expected+' · vypsáno '+(actual.slice(0,50)||'(nic)'));return;}
      if(++index===q.cases.length)finish(true,'Program prošel všemi testy.');else run();
    };
    deadline=setTimeout(()=>finish(false,'Program překročil časový limit.'),12000);run();
  }catch{queueMicrotask(unavailable);}
  return cancel;
}

export function mountExam(root,opts){
  if(!document.getElementById('exam-styles')){
    const link=element('link');link.id='exam-styles';link.rel='stylesheet';link.href=here('exam.css');document.head.append(link);
  }
  const s=createExam(opts);
  const actions=[],review=[];
  let phase='brief',paused=false,dead=false,activeAt=0,clockBase=0,frame=0,cancelGrade=null,pending=null;
  let stepDue=0,leftShoe=false;
  let editor,cheat,chat,chatText,chatToggle,call,submit,symbols,notice,unwatch=false;
  let draft='',lastStage='',lastText='',forgiven=false;
  const wrapper=element('section','ex-layout'),mapPanel=element('div','ex-room');
  const canvas=element('canvas','ex-map');canvas.setAttribute('aria-label','Učebna s procházejícím učitelem. Tvoje místo '+(s.seatId+1)+'.');
  const mapFrame=element('button','ex-map-frame');mapFrame.type='button';mapFrame.append(canvas);
  const strip=element('div','ex-watch'),eye=element('span','ex-eye'),watchLabel=element('span'),countdown=element('progress');
  eye.setAttribute('aria-hidden','true');countdown.max=1500;countdown.setAttribute('aria-label','Čas na schování chatu');
  watchLabel.setAttribute('role','status');strip.append(eye,watchLabel,countdown);
  const roomCaption=element('div','ex-caption','PC Lab · místo '+(s.seatId+1));
  mapPanel.append(roomCaption,mapFrame,strip);
  const sheet=element('section','ex-sheet');wrapper.append(mapPanel,sheet);root.replaceChildren(wrapper);
  const layout=root.closest('.game-layout')||wrapper;
  canvas.id='exam-classroom';
  mapFrame.setAttribute('aria-controls',canvas.id);
  function setMapSize(expanded){
    wrapper.classList.toggle('ex-reading',!expanded);
    mapFrame.setAttribute('aria-expanded',String(expanded));
    mapFrame.title=expanded?'Zmenšit učebnu a přečíst zadání':'Zvětšit učebnu';
    mapFrame.setAttribute('aria-label',mapFrame.title);
    if(!expanded)sheet.querySelector('.ex-question')?.scrollTo(0,0);
  }
  setMapSize(!matchMedia('(max-width:670px), (pointer:coarse)').matches);
  mapFrame.onpointerdown=e=>{if(document.activeElement===editor)e.preventDefault();};
  mapFrame.onclick=()=>setMapSize(wrapper.classList.contains('ex-reading'));
  sheet.addEventListener('pointerdown',event=>{
    if(document.activeElement===editor && event.target.closest('.ex-actions button,.ex-chat button,.ex-hide-ime'))event.preventDefault();
  });
  function header(text,title){
    wrapper.classList.remove('ex-writing','ex-typing','ex-keyboard');
    sheet.replaceChildren(element('div','ex-tag',text),element('h2','ex-title',title));
  }
  function startClock(){
    if(phase==='write' && !paused && !dead){clockBase=s.time;activeAt=performance.now();opts.setClockRunning(true);}
  }
  function elapsed(){return clockBase+Math.max(0,Math.floor(performance.now()-activeAt));}
  function startSound(){primeSound(opts.sound);prepareSteps();}
  function stopClock(){opts.setClockRunning(false);stepDue=0;stopSound();}
  function walk(){
    if(s.stage==='distracted'||s.stage==='turning'){stepDue=0;return;}
    if(s.time<stepDue)return;
    const {x,y}=position(route(s));
    footstep(x-s.seat.x,y-s.seat.y,leftShoe);
    leftShoe=!leftShoe;stepDue=s.time+20/s.speed;
  }
  function finish(caught=false){
    if(dead || phase==='end')return;
    stopClock();phase='end';cancelAnimationFrame(frame);
    if(caught)speak('skalka-k-tabuli');
    opts.finish({success:passed(s),caught,actions,review});
  }
  function tick(){
    if(phase!=='write'||paused||dead)return false;
    if(!advanceExam(s,elapsed())){if(s.caught)finish(true);return false;}
    return true;
  }
  function watch(){
    const active=phase==='write' && !paused,stage=active?s.stage:'quiet';
    const label=active?(stage==='turning' && s.chat?'Otáčí se · schovej chat':stages[stage]):(phase==='brief'?'V lavici':'Písemka');
    if(stage!==lastStage){strip.dataset.state=stage;lastStage=stage;countdown.hidden=stage!=='turning';}
    if(label!==lastText){watchLabel.textContent=label;lastText=label;}
    if(stage==='turning')countdown.value=Math.max(0,s.until-s.time);
    if(active && call){
      const seconds=Math.max(0,Math.ceil(((stage==='distracted'?s.until:s.cooldown)-s.time)/1000));
      const label=stage==='distracted'?'Stojí · '+seconds+' s':seconds?'Za '+seconds+' s':'Rozptýlit učitele';
      if(call.textContent!==label)call.textContent=label;call.disabled=seconds>0;
    }
  }
  function draw(){
    if(dead || paused)return;
    if(phase==='write'){if(!tick())return;walk();}
    drawRoom(canvas,s);watch();
    if(phase==='write')frame=requestAnimationFrame(draw);
  }
  const resize=new ResizeObserver(()=>{if(!dead)drawRoom(canvas,s);});resize.observe(canvas);
  function assetLoaded(){if(!dead)drawRoom(canvas,s);}
  portrait.addEventListener('load',assetLoaded);room.addEventListener('load',assetLoaded);
  function brief(){
    opts.setClockRunning(false);opts.status(levels[opts.tier]+' · místo '+(s.seatId+1));
    header(opts.practice?'NÁCVIK PÍSEMKY':'INFORMATIKA · PÍSEMKA Z C','Doplň chybějící část');
    const cost=opts.practice?'3×':s.hero===2?'3–7×':'3–15×';
    const body=opts.practice?'V programu chybí jediný znak. Napiš ho na papír a odevzdej.':'Na každý ze tří úkolů máš jeden pokus. Pro úspěch získej alespoň dva body. Chybná odpověď přičte 6 sekund.';
    sheet.append(element('p','ex-copy',body),element('p','ex-copy','Když je Skalník daleko, klepni '+cost+' na Opisovat. Jakmile se otočí, máš 1,5 sekundy na schování chatu. Přistižení ukončí písemku. Psát můžeš kdykoli.'));
    const perk=['','Sedlíkovi se první chyba promíjí.','Skalník si Džela všimne z větší dálky.','Max může každých 6 sekund rozptýlit učitele na 2 sekundy.'][s.hero];
    if(perk)sheet.append(element('p','ex-perk',perk));
    sheet.append(button('Začít psát','ex-primary',()=>{if(!paused && !dead){startSound();write();}}));draw();
  }
  function toggleChat(kind){
    if(!tick())return;
    if(!examAction(s,s.time,kind)){if(s.caught)finish(true);return;}
    actions.push([s.time,kind]);
    if(kind==='call')speak('classroom-distraction');
    updateChat();watch();
  }
  function immediateHide(b){
    let swallowed=false;
    const click=b.onclick;
    b.onpointerdown=e=>{
      swallowed=false;
      if(s.chat && e.button===0){swallowed=true;toggleChat('hide');}
    };
    b.onclick=e=>{
      if(swallowed && e.detail>0){swallowed=false;return;}
      swallowed=false;click(e);
    };
  }
  function updateChat(){
    chat.dataset.open=String(s.chat);
    cheat.textContent=s.chat?'Schovat chat':s.earned?'Otevřít chat':'Opisovat · '+s.taps+' / '+tapCost(s);
    chat.hidden=!s.earned;chatText.textContent=s.chat?questions[s.paper[s.page]].gap.answer:'Nápověda uložena';
    chatToggle.textContent=s.chat?'Skrýt':'Číst';
  }
  function typing(on){
    wrapper.classList.toggle('ex-typing',on);
    if(symbols)symbols.hidden=!on;
    viewport();
  }
  function viewport(){
    const view=window.visualViewport;
    const h=Math.round(view?.height??innerHeight);
    const compact=wrapper.classList.contains('ex-typing') && h<620;
    const entering=compact && !wrapper.classList.contains('ex-keyboard');
    wrapper.classList.toggle('ex-keyboard',compact);
    wrapper.classList.toggle('ex-short',h<315);
    layout.style.setProperty('--ex-view',h+'px');
    layout.style.setProperty('--ex-top',Math.round(view?.offsetTop??0)+'px');
    if(entering && !wrapper.classList.contains('ex-reading'))requestAnimationFrame(()=>{
      const question=sheet.querySelector('.ex-question'),gap=question?.querySelector('mark');
      if(gap && question.clientHeight)question.scrollTop+=gap.getBoundingClientRect().top-question.getBoundingClientRect().top-question.clientHeight/2;
    });
  }
  window.visualViewport?.addEventListener('resize',viewport);
  window.visualViewport?.addEventListener('scroll',viewport);
  window.addEventListener('resize',viewport);
  viewport();
  function write(message=''){
    phase='write';const q=questions[s.paper[s.page]],index=s.page+1;
    opts.status('Úloha '+index+' / '+s.paper.length);
    header('PÍSEMKA · ÚLOHA '+index+' Z '+s.paper.length,q.title);
    wrapper.classList.add('ex-writing');
    const question=element('div','ex-question'),answerPanel=element('div','ex-answer');
    question.append(...Array.from(sheet.children));
    const prompt=element('p','ex-prompt',q.prompt),code=element('pre','ex-code');
    const [before,after]=paperText(q,'\u0000').split('\u0000');
    const gap=element('mark','','___');gap.setAttribute('aria-label','mezera');code.append(before,gap,after);
    const field=element('div','ex-field'),fieldHead=element('div','ex-field-head');
    const label=element('label','ex-label',placeholder[opts.practice?0:opts.tier]);
    label.htmlFor='exam-answer';
    editor=element('textarea','ex-editor');editor.rows=2;editor.maxLength=4096;editor.spellcheck=false;editor.value=draft;
    editor.setAttribute('autocapitalize','off');editor.setAttribute('autocomplete','off');editor.setAttribute('autocorrect','off');
    editor.id='exam-answer';editor.setAttribute('aria-label','Řešení v C');
    const hideKeyboard=button('Skrýt klávesnici','ex-hide-ime',()=>editor.blur());
    fieldHead.append(label,hideKeyboard);field.append(fieldHead,editor);
    editor.oninput=()=>{draft=editor.value;submit.disabled=!draft.trim();};
    editor.onfocus=()=>typing(true);
    editor.onblur=()=>requestAnimationFrame(()=>{
      if(!dead && !sheet.querySelector('.ex-keys :focus') && document.activeElement!==editor) typing(false);
    });
    symbols=element('div','ex-keys');symbols.hidden=true;
    for(const row of buttons){
      const group=element('div');
      for(const ch of row){
        const key=button(ch,'ex-key',()=>{
          if(paused || phase!=='write')return;
          editor.focus({preventScroll:true});
          if(ch==='Konec')editor.setSelectionRange(editor.value.length,editor.value.length);
          else if(editor.value.length-(editor.selectionEnd-editor.selectionStart)<4096){
            editor.setRangeText(ch,editor.selectionStart,editor.selectionEnd,'end');editor.oninput();
          }
        });
        key.setAttribute('aria-label',ch==='Konec'?'Na konec řešení':'Vložit '+ch);key.onpointerdown=e=>e.preventDefault();group.append(key);
      }
      symbols.append(group);
    }
    chat=element('div','ex-chat');chatText=element('code');chatText.setAttribute('aria-live','polite');
    chatToggle=button('Číst','ex-link',()=>toggleChat(s.chat?'hide':'read'));immediateHide(chatToggle);
    chat.append(element('strong','','ChatGPT'),chatText,chatToggle);
    cheat=button('Opisovat','ex-cheat',()=>toggleChat(s.chat?'hide':s.earned?'read':'tap'));immediateHide(cheat);
    call=s.hero===3?button('Rozptýlit učitele','ex-call',()=>toggleChat('call')):null;
    submit=button('Odevzdat','ex-primary',handIn);submit.disabled=!draft.trim();
    const bar=element('div','ex-actions');bar.append(cheat);if(call)bar.append(call);bar.append(submit);
    notice=element('p','ex-notice',message);notice.setAttribute('role','status');
    question.append(prompt,code);answerPanel.append(field,symbols,notice);
    sheet.append(question,answerPanel,chat,bar);
    updateChat();startClock();cancelAnimationFrame(frame);draw();
  }
  function handIn(){
    if(!tick() || !draft.trim())return;
    const q=questions[s.paper[s.page]],answer=draft;
    if(s.chat){examAction(s,s.time,'hide');actions.push([s.time,'hide']);}
    stopClock();cue('page');phase='checking';cancelAnimationFrame(frame);
    header('PÍSEMKA · ÚLOHA '+(s.page+1),'Opravuji písemku');
    sheet.append(element('p','ex-copy','Zkouším tvůj program na testovacích vstupech.'));
    draw();cancelGrade=grade(q,answer,(ok,message)=>{
      if(dead)return;const result=()=>onMark(q,answer,ok,message);
      if(paused)pending=result;else result();
    });
  }
  function onMark(q,answer,ok,message){
    cancelGrade=null;
    if(ok===null){write(message);return;}
    if(opts.ranked && ok && !verifiedGap(q,answer)){
      write('Výstup je správný. Pro soutěžní zápis doplň znak, celočíselný výraz nebo příkaz s printf, putchar či if.');return;
    }
    const number=s.page+1;
    phase='mark';actions.push([s.time,'answer',answer]);
    const firstForgiven=!ok && s.hero===1 && s.wrong===0;
    markExam(s,ok);cue(ok?'grade':'wrong');
    if(!ok){
      forgiven=opts.mistake()===true || firstForgiven;
      const details=['Úloha '+number+' · '+q.title,q.prompt,'Tvoje řešení',paperText(q,answer),message,'Vzorové řešení'];
      q.lines.forEach((line,i)=>details.push('Řádek '+(i+1)+' · '+line,q.notes[i]));review.push(details.join('\n'));
    }
    draft='';header('PÍSEMKA · ÚLOHA '+number,ok?'Správně':'Chyba v řešení');
    sheet.append(element('p','ex-copy',message));
    if(!ok)sheet.append(element('p','ex-perk',forgiven?'Sedlíkovi se první chyba promíjí. Bod zůstává.':'Za chybu se přičítá 6 sekund.'));
    const last=s.page===s.paper.length;
    sheet.append(button(last?'Výsledek':'Další úloha','ex-primary',()=>{if(!paused && !dead){if(last)finish();else write();}}));
    watch();
  }
  function pause(){
    if(dead || paused || phase==='end')return;
    if(phase==='write'){
      if(!tick())return;
      if(s.chat){examAction(s,s.time,'hide');actions.push([s.time,'hide']);updateChat();}
    }
    paused=true;cancelAnimationFrame(frame);stopClock();if(document.activeElement===editor)editor.blur();
    wrapper.inert=true;watch();
  }
  function resume(){
    if(dead || !paused || phase==='end')return;
    paused=false;wrapper.inert=false;
    if(pending){const fn=pending;pending=null;fn();return;}
    if(phase==='write'){startSound();startClock();}
    draw();
  }
  function dispose(){
    if(dead)return;dead=true;cancelAnimationFrame(frame);cancelGrade?.();
    if(!s.caught)stopSound();
    resize.disconnect();room.removeEventListener('load',assetLoaded);portrait.removeEventListener('load',assetLoaded);
    window.visualViewport?.removeEventListener('resize',viewport);
    window.visualViewport?.removeEventListener('scroll',viewport);
    window.removeEventListener('resize',viewport);wrapper.remove();
  }
  brief();return {pause,resume,dispose};
}
