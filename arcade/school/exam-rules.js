import questions from './questions.json' with {type:'json'};

export {questions};
export const seats = [112,262].flatMap(y => [106,170,234].map(x => ({x,y})));
const perimeter = 780;
const wrap = p => (p % perimeter + perimeter) % perimeter;
function javaRandom(seed) {
  const mult=0x5deece66dn,mask=(1n<<48n)-1n;
  let state=(BigInt(seed)^mult)&mask;
  const bits=n=>{state=(state*mult+11n)&mask;return Number(state>>BigInt(48-n));};
  return {
    int(bound){
      let n,v;
      do{n=bits(31);if((bound&(bound-1))===0)return Math.floor(n*bound/2**31);v=n%bound;}while(n-v+bound-1>=2**31);
      return v;
    },
    long:()=>BigInt.asIntN(64,(BigInt(bits(32)|0)<<32n)+BigInt(bits(32)|0)),
    float:()=>bits(24)/2**24,bool:()=>bits(1)!==0
  };
}

export function paperText(q, answer) {
  const lines = q.lines.slice();
  lines[q.gap.line] = lines[q.gap.line].replace(q.gap.answer, () => answer);
  return lines.join('\n');
}
export function position(p) {
  p = wrap(p);
  if (p < 240) return {x:40+p,y:122};
  if (p < 390) return {x:280,y:122+p-240};
  if (p < 630) return {x:280-(p-390),y:272};
  return {x:40,y:272-(p-630)};
}
function crossings(seat,radius) {
  const result = [];
  for (const [start,length,x,y,dx,dy] of [[0,240,40,122,1,0],[240,150,280,122,0,1],[390,240,280,272,-1,0],[630,150,40,272,0,-1]]) {
    const along = (seat.x-x)*dx+(seat.y-y)*dy;
    const across = (seat.x-x)*dy-(seat.y-y)*dx;
    if (Math.abs(across) >= radius) continue;
    const reach = Math.sqrt(radius*radius-across*across);
    for (const value of [along-reach,along+reach]) if (value>0 && value<length) result.push(start+value);
  }
  return result;
}
export function createExam({tier,hero,seed,practice=false}) {
  const rng=javaRandom(seed),seatId=rng.int(seats.length),seat=seats[seatId];
  const routeSeed=rng.long(),patrol=javaRandom(routeSeed);
  const pool=Array.from({length:7},(_,i)=>tier*7+i);
  const paper=practice?[0]:Array.from({length:3},(_,i)=>{
    const j=i+rng.int(pool.length-i),id=pool[j];pool[j]=pool[i];return id;
  });
  const radius=[49,56,65][tier]*(hero===2?1.12:1);
  const state={
    routeSeed,hero,practice,paper,seatId,seat,radius,boundaries:crossings(seat,radius),
    anchor:patrol.float()*perimeter,at:0,dir:patrol.bool()?1:-1,speed:[39,53,70][tier]*(.9+patrol.float()*.2)/1000,
    page:0,wrong:0,taps:0,earned:false,chat:false,caught:false,cooldown:0,mumbler:-1,time:0
  };
  startAt(state,0);
  return state;
}
export function route(s,t=s.time) {
  const moving=s.stage==='away'||s.stage==='watching';
  return wrap(s.anchor+(moving?(t-s.at)*s.dir*s.speed:0));
}
function transition(s,stage,t) {
  s.stage=stage;s.at=t;
  if(stage==='turning') s.until=t+1500;
  else if(stage==='distracted') s.until=t+2000;
  else {
    let distance=Infinity;
    for(const boundary of s.boundaries){
      const d=wrap((boundary-s.anchor)*s.dir);
      if(d>.00001 && d<distance) distance=d;
    }
    s.until=t+distance/s.speed;
  }
}
function startAt(s,t) {
  const {x,y}=position(s.anchor);
  transition(s,Math.hypot(x-s.seat.x,y-s.seat.y)<=s.radius?'turning':'away',t);
}
export function advanceExam(s,t) {
  if(s.caught || s.page>=s.paper.length || !Number.isSafeInteger(t) || t<s.time || t>86400000) return false;
  while(s.until<=t) {
    s.anchor=route(s,s.until);
    if(s.stage==='turning' && s.chat) {s.time=Math.ceil(s.until);s.at=s.until;s.caught=true;return false;}
    if(s.stage==='distracted') startAt(s,s.until);
    else transition(s,{away:'turning',turning:'watching',watching:'away'}[s.stage],s.until);
  }
  s.time=t;
  return true;
}
export function tapCost(s) {
  if(s.practice) return 3;
  const rng=javaRandom(s.routeSeed^(BigInt(s.paper[s.page])*0x9e3779b97f4a7c15n));
  return Math.min(3+rng.int(13),s.hero===2?7:15);
}
export function examAction(s,t,kind) {
  if(!advanceExam(s,t)) return false;
  if(kind==='call') {
    if(s.hero!==3 || t<s.cooldown) return false;
    s.anchor=route(s);s.cooldown=t+6000;
    const id=javaRandom(s.routeSeed^BigInt(t)*1000000n).int(seats.length-1);
    s.mumbler=id+(id>=s.seatId?1:0);
    transition(s,'distracted',t);
  } else if(kind==='hide') {
    if(!s.chat) return false;
    s.chat=false;
  } else if(kind==='tap' || kind==='read') {
    if(s.chat || s.earned!==(kind==='read')) return false;
    if(s.stage==='watching') {s.caught=true;return false;}
    if(s.earned || ++s.taps===tapCost(s)) {s.chat=true;s.earned=true;}
  } else return false;
  return true;
}
export function markExam(s,correct) {
  s.wrong+=Number(!correct);s.page++;s.taps=0;s.earned=false;s.chat=false;
}
export function passed(s) {
  const lost=Math.max(0,s.wrong-(s.hero===1?1:0));
  return !s.caught && s.page===s.paper.length && s.paper.length-lost>=Math.ceil(s.paper.length/2);
}

// Ranked submissions run only this bounded integer-C grammar on the server.
// The browser uses the original JSCPP interpreter for diagnostics and unrestricted training.
const operators = [
  ['||'],['&&'],['|'],['^'],['&'],['==','!='],['<','<=','>','>='],['<<','>>'],['+','-'],['*','/','%']
];
const precedence = new Map(operators.flatMap((ops,i)=>ops.map(op=>[op,i+1])));
const calc = {
  '||':(a,b)=>+(!!a||!!b),'&&':(a,b)=>+(!!a&&!!b),'|':(a,b)=>a|b,'^':(a,b)=>a^b,'&':(a,b)=>a&b,
  '==':(a,b)=>+(a===b),'!=':(a,b)=>+(a!==b),'<':(a,b)=>+(a<b),'<=':(a,b)=>+(a<=b),'>':(a,b)=>+(a>b),'>=':(a,b)=>+(a>=b),
  '<<':(a,b)=>a<<b,'>>':(a,b)=>a>>b,'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>Math.trunc(a/b),'%':(a,b)=>a%b
};
function invalid(){throw Error('Unsupported C');}
function integer(n){if(!Number.isInteger(n) || n < -2147483648 || n > 2147483647) invalid();return n;}
function quoted(s){
  return s.slice(1,-1).replace(/\\(x[0-9a-fA-F]+|[0-7]{1,3}|[nrt\\"'])/g,(_,e)=>{
    if(e.startsWith('x'))return String.fromCharCode(parseInt(e.slice(1),16));
    if(/^[0-7]/.test(e))return String.fromCharCode(parseInt(e,8));
    return ({n:'\n',r:'\r',t:'\t'})[e]??e;
  });
}
function tokens(body) {
  const lex=/\s+|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\(?:x[0-9a-fA-F]+|[0-7]{1,3}|[nrt\\"']))*"|'(?:[^'\\\n]|\\(?:x[0-9a-fA-F]+|[0-7]{1,3}|[nrt\\"']))'|[a-zA-Z_]\w*|0[xX][0-9a-fA-F]+|\d+|\+\+|--|&&|\|\||<<|>>|==|!=|<=|>=|[-+*/%]=|[-+*/%&|^~!<>=(){}?,:;]/gy;
  const out=[];let i=0;
  while(i<body.length) {
    const m=lex.exec(body);if(!m || out.length>=256) invalid();i=lex.lastIndex;
    if(!/^\s|^\/[/\*]/.test(m[0])) out.push(m[0]);
  }
  return out;
}
function runIntegerC(code,input) {
  const vars=new Map();let i=0,output='',offset=0;
  const take=s=>{if(code[i]!==s) return false;i++;return true;};
  const expect=s=>{if(!take(s)) invalid();};
  const name=()=>{const v=code[i++];if(!/^[a-zA-Z_]\w*$/.test(v??'') || ['int','if','else','return'].includes(v)) invalid();return v;};
  function call(id,active) {
    if(id==='getchar'){expect(')');return active && offset<input.length?input.charCodeAt(offset++):-1;}
    if(id==='scanf'){
      const fmt=code[i++];if(!/^"(?:%d)+"$/.test(fmt??'')) invalid();
      const count=(fmt.length-2)/2;
      for(let j=0;j<count;j++){
        expect(',');expect('&');const v=name();if(!vars.has(v)) invalid();
        if(active){
          const m=/^\s*([+-]?\d+)/.exec(input.slice(offset));if(!m) invalid();
          vars.set(v,integer(Number(m[1])));offset+=m[0].length;
        }
      }
      expect(')');return count;
    }
    if(id==='putchar'){
      const v=expr(active);expect(')');if(active) output+=String.fromCharCode(v&255);return v&255;
    }
    if(id!=='printf' && id!=='puts') invalid();
    const lit=code[i++];if(!lit?.startsWith('"')) invalid();
    const args=[];while(take(','))args.push(expr(active));expect(')');
    const fmt=quoted(lit);let j=0;
    const value=id==='puts'?fmt+'\n':fmt.replace(/%([\s\S]?)/g,(_,spec)=>{
      if(spec==='%') return '%';
      if(j>=args.length || !['d','i','c'].includes(spec)) invalid();
      const v=args[j++];return spec==='c'?String.fromCharCode(v&255):String(v);
    });
    if(active)output+=value;return value.length;
  }
  function atom(active) {
    if(take('(')){const v=expr(active);expect(')');return v;}
    for(const op of ['+','-','~','!'])if(take(op)){
      const v=atom(active);return active?integer(op==='-'?-v:op==='~'?~v:op==='!'?+!v:v):0;
    }
    const token=code[i++];
    if(/^\d/.test(token??'')) {
      if(!/^(?:0[xX][0-9a-fA-F]+|0[0-7]*|[1-9]\d*)$/.test(token)) invalid();
      return integer(/^0[0-7]+$/.test(token)?parseInt(token,8):Number(token));
    }
    if(token?.startsWith("'"))return quoted(token).charCodeAt(0);
    if(take('('))return call(token,active);
    if(!vars.has(token) || (active && vars.get(token)===undefined)) invalid();
    return vars.get(token)??0;
  }
  function expr(active,min=0) {
    let a=atom(active);
    while(precedence.has(code[i]) && precedence.get(code[i])>=min) {
      const op=code[i++],useRight=active && (op!=='&&'||!!a) && (op!=='||'||!a);
      const b=expr(useRight,precedence.get(op)+1);
      if(active) {
        if((op==='>>'||op==='<<') && (b<0||b>31)) invalid();
        a=integer(calc[op](a,b));
      }
    }
    if(min===0 && take('?')){
      const yes=expr(active&&!!a);expect(':');const no=expr(active&&!a);a=a?yes:no;
    }
    return a;
  }
  function statement(active) {
    if(take(';'))return;
    if(take('{')){while(!take('}'))statement(active);return;}
    if(take('if')){
      expect('(');const cond=expr(active);expect(')');statement(active&&!!cond);
      if(take('else'))statement(active&&!cond);return;
    }
    if(take('int')){
      do{const v=name();if(vars.has(v))invalid();const value=take('=')?expr(active):undefined;vars.set(v,value);}while(take(','));
    }else if(vars.has(code[i]) && ['=','+=','-=','*=','/=','%=','++','--'].includes(code[i+1])){
      const v=code[i++],op=code[i++],old=vars.get(v);
      const value=op==='++'||op==='--'?1:expr(active);
      if(active)vars.set(v,integer(op==='='?value:calc[op[0]](old,value)));
    }else expr(active);
    expect(';');
  }
  while(i<code.length)statement(true);
  return output.replace(/[\r\n]+$/,'');
}
export function verifiedGap(q,answer) {
  if(typeof answer!=='string' || !answer.trim() || answer.length>4096) return false;
  if(answer===q.gap.answer) return true;
  try{
    const code=tokens(paperText(q,answer));
    return q.cases.every(([input,expected])=>runIntegerC(code,input+'\n')===expected);
  }catch{return false;}
}
export function validateExam(opts,actions) {
  if(!opts || !Number.isInteger(opts.hero) || opts.hero<0 || opts.hero>3 || !Number.isInteger(opts.tier) || opts.tier<0 || opts.tier>2 ||
    !Number.isInteger(opts.seed) || opts.seed<0 || opts.seed>0xffffffff || opts.practice || !Array.isArray(actions) || actions.length<3 || actions.length>2048)return null;
  const s=createExam(opts);
  for(const a of actions){
    if(!Array.isArray(a) || !Number.isInteger(a[0]) || a[0]>3600000 || a.length!==(a[1]==='answer'?3:2))return null;
    if(a[1]==='answer'){
      if(!advanceExam(s,a[0]) || typeof a[2]!=='string' || !a[2].trim() || a[2].length>4096) return null;
      markExam(s,verifiedGap(questions[s.paper[s.page]],a[2]));
    }else if(!examAction(s,a[0],a[1]))return null;
  }
  return passed(s)?s.wrong:null;
}
