import {HEROES,ROOMS} from '../v1/catalog.js';

export const modes = [
  {name:'Sběr sešitů', detail:'Projdi učebnu a posbírej sešity z lavic.', icon:'book'},
  {name:'Docházka', detail:'Zapiš do Bakaláře sešity i chybějící žáky.', icon:'pc'},
  {name:'Kontrola sešitů', detail:'Prolistuj úkoly a přiděl plus nebo minus.', icon:'grade'},
  {name:'Písemka z C', detail:'Doplň kód na papír. Pozor na Skalníka.', icon:'pencil'},
  {name:'Školní den', detail:'Zvládni všechny čtyři hodiny za sebou.', icon:'day'}
];
export const levels=['Lehká','Střední','Těžká'];
export const days=['Lehký den','Těžší den','Nejtěžší den','Všechno'];
export const targets=[55000,75000,150000];
export const penalty=[0,2000,4000,6000];
export const practiceHints=['Dojdi ke dvěma sešitům v malé PC učebně.','Zapiš dva sešity a jednu absenci.','Prolistuj dva krátké sešity. Označ + nebo −.','Doplň do programu jediný znak.'];
export const perks=[
 ['Původní rychlost a pravidla.','Žádná zvláštní nevýhoda.'],
 ['První chyba v každé hodině se promíjí.','Při zamrznutí musíš klepnout na vločku.'],
 ['Běh 1,3× rychlejší. Nápověda za 3–7 klepnutí.','Skalník tě při opisování uvidí z větší dálky (+12 %).'],
 ['Spolužák zamumlá a odláká Skalníka na 2 sekundy. Obnova za 6 sekund.','O 10 procentních bodů vyšší šance na chybějící úkol.']
];
export function choices(mode){return mode===0?ROOMS:mode===4?days:levels;}
export function category(mode,tier){return mode*3+tier;}
export function selection(cat){return {mode:Math.min(4,Math.floor(cat/3)),tier:cat>=12?cat-12:cat%3};}
export function lessons(mode,tier){
  if(mode!==4)return [{mode,tier}];
  return (tier===3?[0,1,2]:[tier]).flatMap(d=>[0,1,2,3].map(m=>({mode:m,tier:d})));
}
export function lessonSeed(seed,i){
  if(!i)return seed>>>0;
  let v=(seed ^ Math.imul(i,0x9e3779b9))>>>0;
  v=Math.imul(v^(v>>>16),0x85ebca6b);return (v^(v>>>13))>>>0;
}
export function unlockFor(mode,tier,ms,success,practice){
  return mode===4 && success && !practice && ms<=targets[tier]?tier+1:0;
}
export function label(cat){const {mode,tier}=selection(cat);return modes[mode].name+' · '+choices(mode)[tier];}
export {HEROES,ROOMS};
