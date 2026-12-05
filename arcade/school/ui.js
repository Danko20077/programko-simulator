import {HEROES,targets,category} from './day.js';
import {format} from '../v1/catalog.js';
import {leaderboardOrigin} from './config.js';

export const app=document.getElementById('app');
export const get=id=>document.getElementById(id);
const testMode=new URLSearchParams(location.search).get('build')==='test';
const storagePrefix=testMode?'programko-test:':'programko:';
const sessionValues=new Map();
export function read(key,fallback=null){
  if(sessionValues.has(key))return sessionValues.get(key);
  try{const item=localStorage.getItem(storagePrefix+key);return item===null?fallback:JSON.parse(item);}
  catch{return fallback;}
}
export function save(key,value){
  try{localStorage.setItem(storagePrefix+key,JSON.stringify(value));sessionValues.delete(key);}
  catch{sessionValues.set(key,value);}
}
export function dayBest(tier){
  const scores=HEROES.map((_,hero)=>best(category(4,tier),hero)).filter(ms=>ms>0);
  return scores.length?Math.min(...scores):null;
}
export function unlocked(i){
  if(i===0)return true;
  if(!Number.isInteger(i)||i<1||i>=HEROES.length)return false;
  if(testMode||read('web-unlocked-'+i)===true)return true;
  const record=dayBest(i-1);
  return record!==null && record<=targets[i-1];
}
export const activeHero=()=>{const h=read('web-hero',0);return Number.isInteger(h)&&h>=0&&h<HEROES.length&&unlocked(h)?h:0;};
export const tint=['#cbdac1','#b7d8e1','#e4c19b','#d4c8dd'];
export const sprite=(i,big=false)=>'<span class="'+(big?'big':'badgeface')+'" style="--tint:'+tint[i]+'" aria-hidden="true"><i class="sprite" style="--hero:'+i+'"></i></span>';
export const icon=i=>'<span class="mode-ico" aria-hidden="true" style="--icon-position:'+i*25+'%"></span>';
export const back='<a class="backlink" href="#herna">‹ Herna</a>';
export const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function options(items){return items.map((name,i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('');}
export function joy(){
  const v=read('web-stick')??{};
  const bounded=(n,lo,hi,fallback)=>Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):fallback;
  return {x:bounded(v.x,0,1,.5),y:bounded(v.y,0,1,1),size:bounded(v.size,63,131,90)};
}
export function best(cat,hero){
  const value=read('pb:'+cat+':'+hero);
  return Number.isFinite(value)&&value>=0?Math.round(value):null;
}
export function setBest(cat,hero,ms){
  const old=best(cat,hero);
  if(old===null||ms<old){save('pb:'+cat+':'+hero,ms);return true;}
  return false;
}
export const time=format;
export const staticOnly=!leaderboardOrigin && location.hostname.endsWith('.github.io');
let browserPlayer;
export function show(html,cls=''){
  document.body.classList.toggle('playing',cls==='game-page');
  app.className='page '+cls;app.innerHTML=html;window.scrollTo(0,0);
}
export async function api(path,data){
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),14000);
  try{
    if(staticOnly)throw Error('Společné žebříčky čekají na připojení herního serveru. Trénink a osobní rekordy už fungují.');
    const url=new URL('/api/'+path,leaderboardOrigin||location.origin);
    const cross=url.origin!==location.origin;
    if(cross&&data){
      const key='web-player:'+new URL('../',import.meta.url).pathname+':'+url.origin;
      browserPlayer??=read(key)||crypto.randomUUID();save(key,browserPlayer);
      data={...data,player:browserPlayer};
    }
    const response=await fetch(url,data?{method:'POST',credentials:cross?'omit':'same-origin',headers:{'Content-Type':cross?'text/plain;charset=UTF-8':'application/json'},body:JSON.stringify(data),signal:ctrl.signal}:{signal:ctrl.signal});
    if(!response.headers.get('Content-Type')?.includes('application/json'))throw Error('Žebříčky potřebují herní server. Trénink je dostupný i bez něj.');
    const body=await response.json();
    if(!response.ok)throw Error(body.error||'Server neodpověděl.');
    return body;
  }catch(err){
    if(err.name==='AbortError'||err instanceof TypeError)throw Error('Server není dostupný. Zkus to znovu nebo zvol trénink.');
    throw err;
  }finally{clearTimeout(timeout);}
}
