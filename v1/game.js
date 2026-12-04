export const HEROES = ['Skalník','Tonda Sedlík','Dželo Zejňák','Max Vdolík'];
export const ROOMS = ['PC Lab','Art Studio','Science Lab'];
export const HZ = 30;
export const MAX_TICKS = HZ * 300;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function classroom(id) {
  const desks = [], seats = [];
  let width, height, barriers;
  const desk = (x,y,w,h) => desks.push({x,y,w,h});
  const seat = (x,y) => seats.push({x,y});
  if (id === 0) {
    width=height=320;
    for (const y of [64,214]) {
      for (const x of [64,128,192]) { desk(x,y,64,40); seat(x+42,y+29); }
    }
    desk(126,142,68,36);
    barriers=[{x:64,y:64,w:192,h:40},{x:64,y:214,w:192,h:40},desks[6]];
  } else if (id === 1) {
    width=366; height=372;
    for (const cy of [115,212]) for (const cx of [97,269]) {
      desk(cx-49,cy-30,98,60); seat(cx-37,cy); seat(cx+37,cy); seat(cx,cy+(cy===115?20:-20));
    }
  } else {
    width=454; height=539;
    for (let col=0;col<4;col++) for (let block=0;block<3;block++) {
      const cx=60+111*col, cy=120+144*block, h=block===1?76:114;
      desk(cx-21,cy-h/2,42,h);
      const n=block===1?1:2;
      for(let i=0;i<n;i++) seat(cx+((col+block+i)%2===0?11:-11),cy+(n===1?0:i*54-27));
    }
  }
  return {width,height,seats,barriers:barriers??desks};
}
export const maps = ROOMS.map((_,i)=>classroom(i));
// The introductory PC room has two joined desks and a shorter teacher's desk.
const practiceMap = {
  width:216, height:216,
  seats:[{x:86,y:131},{x:150,y:131}],
  barriers:[{x:44,y:102,w:128,h:40},{x:82,y:48,w:52,h:30}]
};
export const format = ms => ms==null?'—':Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+','+String(Math.floor(ms/10)%100).padStart(2,'0');
export const timeMs = run => Math.round(run.ticks*1000/HZ);

// Desk edges use the same seven-unit corner radius and eight-unit player radius as the APK.
function hit(map,x,y) {
  for (const t of map.barriers) {
    const dx=x-clamp(x,t.x+7,t.x+t.w-7),dy=y-clamp(y,t.y+7,t.y+t.h-7);
    if(dx*dx+dy*dy<225) return t;
  }
}
function open(map,x,y) {
  return x>=20 && x<=map.width-20 && y>=38 && y<=map.height-20 && !hit(map,x,y);
}
function walk(run,vx,vy) {
  const map=run.map, speed=142*(run.hero===2?1.3:1)/HZ;
  const length=Math.max(8,Math.hypot(vx,vy)), steps=Math.ceil(speed/3.5);
  const ax=vx/length*speed/steps, ay=vy/length*speed/steps;
  for(let i=0;i<steps;i++) {
    const x=run.x,y=run.y,nx=x+ax,ny=y+ay;
    if(open(map,nx,ny)){run.x=nx;run.y=ny;continue;}
    const t=hit(map,nx,ny);
    if(t) {
      const dx=x-clamp(x,t.x+7,t.x+t.w-7),dy=y-clamp(y,t.y+7,t.y+t.h-7);
      const norm=dx*dx+dy*dy;
      if(norm>0){
        const inward=Math.min(0,(ax*dx+ay*dy)/norm);
        if(open(map,nx-inward*dx,ny-inward*dy)){run.x=nx-inward*dx;run.y=ny-inward*dy;continue;}
      }
    }
    if(open(map,nx,y))run.x=nx;
    if(open(map,run.x,ny))run.y=ny;
  }
}
function nextFreeze(run){
  run.seed=(Math.imul(run.seed,1664525)+1013904223)>>>0;
  run.nextFreeze=run.ticks+HZ*(10+run.seed%11);
}
export function createRun(room=0,hero=0,seed=1,practice=false) {
  const map=practice?practiceMap:maps[room];
  const run={room,hero,map,seed,x:map.width/2,y:map.height-31,ticks:0,count:0,walk:0,facing:1,
    picked:new Int32Array(map.seats.length).fill(-1),frozen:false,done:false};
  nextFreeze(run);return run;
}
// Input (9,9) is a tap on Sedlík's snowflake. Time is derived from these fixed simulation ticks.
export function step(run,x,y){
  if(run.done)return;
  if(run.hero===1 && run.ticks===run.nextFreeze)run.frozen=true;
  const thaw=x===9 && y===9;
  if(thaw && run.frozen){run.frozen=false;nextFreeze(run);}
  const sx=run.x,sy=run.y;
  if(!thaw && !run.frozen && (x||y))walk(run,x,y);
  const moved=sx!==run.x || sy!==run.y;
  if(!run.ticks && !moved)return;
  run.ticks++;
  if(!moved)return;
  if(Math.abs(run.x-sx)>.02)run.facing=run.x>sx?1:-1;
  run.walk+=Math.hypot(run.x-sx,run.y-sy);
  run.map.seats.forEach((s,i)=>{
    if(run.picked[i]!==-1)return;
    const dx=run.x-s.x,dy=run.y-s.y;
    if(dx*dx+dy*dy<=900){run.picked[i]=run.ticks;run.count++;}
  });
  run.done=run.count===run.picked.length;
}
export function record(log,x,y) {
  const last=log.at(-1);
  if(last && last[0]===x && last[1]===y)last[2]++;
  else log.push([x,y,1]);
}
export function verify(room,hero,seed,log,wallMs){
  if(!Array.isArray(log)||!log.length||log.length>MAX_TICKS)return null;
  let ticks=0;
  for(const entry of log){
    if(!Array.isArray(entry)||entry.length!==3||!entry.every(Number.isSafeInteger))return null;
    const [x,y,n]=entry;
    if(n<1 || (!(x===9&&y===9)&&(Math.abs(x)>8||Math.abs(y)>8)))return null;
    ticks+=n;
  }
  if(ticks>MAX_TICKS||ticks*1000/HZ>wallMs+150)return null;
  const run=createRun(room,hero,seed);
  for(const [x,y,n] of log) for(let i=0;i<n;i++){
    if(run.done)return null;
    step(run,x,y);
  }
  return run.done && run.ticks===ticks?timeMs(run):null;
}
