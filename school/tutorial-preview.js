import {mountCollection} from './collection.js?v=b73a6100d52c';
import {mountAttendance,mountGrading} from './desks.js?v=e645a87e8c44';
import {mountExam} from './exam.js';

const root=document.querySelector('#demo');
const lessons=[mountCollection,mountAttendance,mountGrading,mountExam];
let active;
const names=['Sběr sešitů','Docházka','Kontrola sešitů','Písemka z C'];
const outcomes=['Oba sešity máš u sebe.','Docházka je zapsaná.','Všechny sešity mají hodnocení.','Písemku máš úspěšně za sebou.'];
function finish(result){
  active?.dispose();
  active=null;
  const frame=window.frameElement;
  const index=Number(frame.dataset.lesson);
  const title=result.success?'Hodina dokončena':'Písemka se nepovedla';
  const detail=result.success?outcomes[index]:result.caught?'Skalník tě přistihl při opisování.':'Zkus znovu doplnit chybějící znak.';
  root.innerHTML=`<section class="guide-finish"><h2 tabindex="-1">${title}</h2><p>${detail}</p>
    <button id="next">${names[index+1]?'Pokračovat na '+names[index+1]:'Zpět do herny'}</button>
    <button id="repeat">Zopakovat hodinu</button></section>`;
  sizeExam();
  root.querySelector('h2').focus();
  root.querySelector('#repeat').onclick=start;
  root.querySelector('#next').onclick=()=>frame.dispatchEvent(new Event('guidenext'));
}
const desktop=matchMedia('(min-width:650px)');
const examSize=new ResizeObserver(([entry])=>{
  if(entry.target.isConnected && desktop.matches)
    window.frameElement.style.height=Math.ceil(entry.target.getBoundingClientRect().height+2)+'px';
});
function sizeExam(){
  examSize.disconnect();
  window.frameElement.style.removeProperty('height');
  const layout=root.querySelector('.ex-layout');
  if(layout && desktop.matches)examSize.observe(layout);
}
desktop.addEventListener('change',sizeExam);
function start(){
  active?.dispose();
  const index=Number(window.frameElement?.dataset.lesson);
  active=(lessons[index]||mountCollection)(root,{
    guide:true,tier:0,hero:0,seed:1,practice:true,ranked:false,sound:false,
    status(){},setClockRunning(){},mistake(){return false;},finish
  });
  sizeExam();
  const control=root.querySelector('.collection-room,button:not(:disabled)');
  if(control){
    window.frameElement.focus({preventScroll:true});
    control.focus({preventScroll:true});
  }
}
window.addEventListener('keydown',event=>{
  if(event.key.toLowerCase()==='e' && !event.target.matches('textarea,input'))event.stopImmediatePropagation();
},true);
window.addEventListener('lessonchange',start);
window.addEventListener('pagehide',()=>active?.dispose());
start();
