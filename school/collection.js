import { HZ, MAX_TICKS, ROOMS, createRun, step, record, timeMs } from '../v1/game.js';

const covers = ['#f1a945', '#e87d72', '#7fafd2', '#ab8cc9', '#71b5a2', '#dcc356'];
const directionKeys = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'KeyA', 'KeyS', 'KeyD', 'KeyW'];
const clamp = (n, low, high) => Math.max(low, Math.min(n, high));

function bitmap(path) {
  const image = new Image();
  image.src = new URL(path, import.meta.url);
  return image;
}

function book(ctx, x, y, angle, scale, cover) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  function rect(x,y,w,h,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  }
  rect(-8,-9,17,22,2,'#2a332638');
  rect(-9,-11,17,22,2,'#644f47');
  rect(-8,-9,15.8,19,1,'#ffefd3');
  rect(-9,-12,17,20,1.8,cover);
  rect(-8,-12,2.4,20,.8,'#243e3448');
  rect(-3.3,-7,8.5,5.3,.6,'#fff5dc');
  rect(-1.7,-4.5,5.5,.8,.4,'#756d5e');
  ctx.restore();
}

function lastBookCue(ctx, x, y, width, height, radius) {
  ctx.save();
  if (x > radius && x < width-radius && y > radius && y < height-radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI*2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#203d34';
    ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#ffc65c';
    ctx.stroke();
  } else {
    const dx = x-width/2, dy = y-height/2;
    const ratio = Math.max(1, Math.abs(dx)/(width/2-14), Math.abs(dy)/(height/2-14));
    ctx.translate(width/2+dx/ratio, height/2+dy/ratio);
    ctx.rotate(Math.atan2(dy,dx));
    ctx.fillStyle = '#203d34';
    ctx.beginPath();
    ctx.arc(0,0,11,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#ffc65c';
    ctx.beginPath();
    ctx.moveTo(7,0);
    ctx.lineTo(-4,-5);
    ctx.lineTo(-4,5);
    ctx.fill();
  }
  ctx.restore();
}

export function mountCollection(root, opts) {
  const { practice=false, hero=0, tier=0, seed=1 } = opts;
  const room = practice ? 0 : tier;
  const run = createRun(room, hero, seed, practice);
  const { map } = run;
  const actions = [], keys = new Set();
  const events = new AbortController();
  const listen = (el, name, fn) => el.addEventListener(name, fn, {signal:events.signal});
  const local = selector => root.querySelector(selector);
  const editing = Boolean(opts.editJoystick);
  const touch = matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  const controls = touch ? 'Pohyb tažením kdekoli po mapě.' : 'Pohyb šipkami nebo klávesami WASD.';
  root.innerHTML = `<div class="collection">
    <div class="collection-field">
      <canvas class="collection-room" tabindex="${editing?-1:0}" aria-label="${practice?'Cvičná učebna':ROOMS[room]}. Dojdi k sešitům. ${controls}"></canvas>
      ${opts.guide?'<span class="book-guide" aria-hidden="true"></span>':''}
      <div class="collection-count" role="status" aria-atomic="true"></div>
      ${editing ? '<button id="handle" type="button" class="collection-stick" aria-label="Poloha joysticku"><i></i></button>' :
        '<div class="collection-stick" aria-hidden="true"><i></i></div>'}
      <button type="button" class="collection-zoom"><canvas width="112" height="112" aria-hidden="true"></canvas><span></span></button>
      <div class="collection-ice" hidden><div><strong>Zamrznutí</strong><small>Klepni na ledovou vločku.</small></div>
        <button type="button" aria-label="Rozmrazit">❄</button></div>
    </div>
    <p class="collection-hint">${editing ? 'Klepnutím nebo tažením nastav polohu joysticku.' : touch ? 'Táhni prstem a dojdi k sešitům.' : 'Dojdi k sešitům na lavicích. '+controls}</p>
  </div>`;
  const field = local('.collection-field'), canvas = local('.collection-room'), ctx = canvas.getContext('2d');
  const guide=local('.book-guide');
  const stick = local('.collection-stick'), knob = stick.firstElementChild, counter = local('.collection-count');
  const zoom = local('.collection-zoom'), mini = zoom.querySelector('canvas').getContext('2d');
  const ice = local('.collection-ice'), iceButton = ice.querySelector('button');
  const atlas = bitmap('../v1/players.png'), background = bitmap(practice ? './practice.png' : '../v1/map'+room+'.png');
  const settings = opts.joystick ?? {};
  let size = settings.size || 90;
  let state = editing ? 'preview' : 'play', ready = false, frame = 0, last = 0, carry = 0, overview = room===0;
  let pointer = null, originX = 0, originY = 0, dx = 0, dy = 0, thaw = false, shownCount = -1;
  let width = 0, height = 0, dockX = 0, dockY = 0;
  const sprites = covers.map(color => {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 96;
    book(sprite.getContext('2d'),48,48,0,3,color);
    return sprite;
  });
  function drawBook(i,x,y,angle,size) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(sprites[i % sprites.length],-16*size,-16*size,32*size,32*size);
    ctx.restore();
  }
  let previousX = run.x, previousY = run.y;
  let paintedX, paintedY;
  let pickupAnimationEnd = 0;

  function home() {
    stick.style.left = dockX+'px';
    stick.style.top = dockY+'px';
    knob.style.transform = '';
  }
  function releasePointer() {
    const id = pointer;
    pointer = null;
    if (id!==null && field.hasPointerCapture(id)) field.releasePointerCapture(id);
    dx = dy = 0;
    stick.classList.remove('active');
    home();
  }
  function clearInput() {
    keys.clear();
    thaw = false;
    releasePointer();
  }
  function drawMini() {
    const side = 112, scale = 94/Math.max(map.width,map.height);
    mini.clearRect(0,0,side,side);
    mini.setTransform(scale,0,0,scale,(side-map.width*scale)/2,(side-map.height*scale)/2);
    mini.fillStyle = '#e2e8d8';
    mini.fillRect(0,0,map.width,map.height);
    mini.fillStyle = '#afbaa5';
    for (const t of map.barriers) mini.fillRect(t.x,t.y,t.w,t.h);
    for (let i=0;i<map.seats.length;i++) if (run.picked[i]<0) {
      const {x,y} = map.seats[i], lastBook = run.count===map.seats.length-1;
      mini.beginPath();
      mini.arc(x,y,(lastBook?6:3)/scale,0,Math.PI*2);
      mini.fillStyle = lastBook?'#bb7b26':'#935c2f';
      mini.fill();
    }
    mini.beginPath();
    mini.arc(run.x,run.y,5/scale,0,Math.PI*2);
    mini.fillStyle = '#285447';
    mini.fill();
    mini.strokeStyle = '#fff9e7';
    mini.lineWidth = 2/scale;
    mini.stroke();
    mini.resetTransform();
  }
  function draw(x = run.x, y = run.y) {
    if (!width || !height || state==='disposed') return;
    paintedX = x; paintedY = y;
    const ratio = canvas.width/width;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    // The Android viewport leaves the controls below the classroom.
    const viewWidth = Math.max(32,width-16), viewHeight = Math.max(32,height-Math.min(104,height*.24)-16);
    const scale = Math.min(viewWidth/map.width,viewHeight/map.height)*(overview?1:1.6);
    const w = map.width*scale, h = map.height*scale;
    const left = w<=viewWidth ? (viewWidth-w)/2 : clamp(viewWidth/2-x*scale,viewWidth-w,0);
    const top = h<=viewHeight ? (viewHeight-h)/2 : clamp(viewHeight/2-y*scale,viewHeight-h,0);
    ctx.save();
    ctx.translate(8,8);
    ctx.beginPath();
    ctx.rect(0,0,viewWidth,viewHeight);
    ctx.clip();
    ctx.save();
    ctx.translate(left,top);
    ctx.scale(scale,scale);
    if (background.naturalWidth) ctx.drawImage(background,0,0,map.width,map.height);
    const coverSize = touch && width<720 ? .8 : .59;
    let remaining;
    for (let i=0;i<map.seats.length;i++) {
      const s = map.seats[i], picked = run.picked[i];
      if (picked<0) {
        if(!remaining || !opts.guide)remaining = s;
        drawBook(i,s.x,s.y,(i%3-1)*Math.PI*7/180,coverSize);
      }
    }
    if (atlas.naturalWidth) {
      const pose = Math.round(run.walk*.22*8/(2*Math.PI))%8;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(run.facing,1);
      ctx.drawImage(atlas,pose*120,(hero===2?2:0)*144,120,144,-20,-34,40,48);
      ctx.restore();
    }
    for (let i=0;i<map.seats.length;i++) {
      if (run.picked[i]<0) continue;
      const t = (run.ticks-run.picked[i])/11, s = map.seats[i];
      if (t<1) drawBook(i,s.x+(x-s.x)*t,s.y+(y-16-s.y)*t-Math.sin(t*Math.PI)*18,-t*.244,(1-t)*coverSize);
    }
    ctx.restore();
    if(guide && remaining){
      const bx=left+remaining.x*scale, by=top+remaining.y*scale;
      const outside=bx<0 || bx>viewWidth || by<0 || by>viewHeight;
      const angle=outside?Math.atan2(by-viewHeight/2,bx-viewWidth/2):
        Math.atan2(by>48?1:-1,bx>48?1:-1);
      const gap=outside?0:Math.max(11,14*scale);
      guide.style.left=(8+clamp(bx-gap*Math.cos(angle),6,viewWidth-6))+'px';
      guide.style.top=(8+clamp(by-gap*Math.sin(angle),6,viewHeight-6))+'px';
      guide.style.transform='rotate('+angle+'rad)';
    }else if(remaining && run.count===map.seats.length-1)
      lastBookCue(ctx,left+remaining.x*scale,top+remaining.y*scale,viewWidth,viewHeight,Math.max(9,11*scale));
    ctx.restore();
  }
  function layoutStick() {
    size = settings.size || 90;
    stick.style.width = stick.style.height = size+'px';
    const pad = size/2+7;
    dockX = pad+Math.max(0,width-2*pad)*clamp(settings.x??.5,0,1);
    dockY = pad+Math.max(0,height-2*pad)*clamp(settings.y??1,0,1);
    zoom.classList.toggle('collection-zoom-left',dockX+size/2>width-86 && dockY+size/2>height-95);
    if (pointer===null) home();
  }
  function resize() {
    width = field.clientWidth;
    height = field.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1,2);
    canvas.width = Math.max(1,Math.round(width*dpr));
    canvas.height = Math.max(1,Math.round(height*dpr));
    layoutStick();
    draw();
  }
  function updateHud() {
    if (shownCount!==run.count) {
      shownCount = run.count;
      const label = shownCount===run.picked.length-1 ? 'Poslední sešit' : 'Sešity';
      counter.textContent = label+' · '+shownCount+' / '+run.picked.length;
    }
    if (ice.hidden===run.frozen) {
      ice.hidden = !run.frozen;
      if (run.frozen) {
        clearInput();
        iceButton.style.left = (14+run.seed%73)+'%';
        iceButton.style.top = (40+(run.seed>>>8)%44)+'%';
        iceButton.focus({preventScroll:true});
      } else canvas.focus({preventScroll:true});
    }
  }
  function zoomLabel() {
    const action = overview ? 'Přiblížit mapu' : 'Celá mapa';
    zoom.lastElementChild.textContent = action;
    zoom.setAttribute('aria-label',overview?'Přiblížit učebnu':'Zobrazit celou učebnu');
  }
  function axes() {
    if (thaw) { thaw = false; return [9,9]; }
    if (pointer!==null) return [dx,dy];
    return [
      8*(Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))),
      8*(Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW')))
    ];
  }
  function wake() {
    if (frame || !ready || state!=='play') return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }
  function loop(now) {
    frame = 0;
    if (state!=='play') return;
    const delta = now-last;
    if (last && !document.hidden && delta<=1500) carry += Math.max(0,delta)*HZ/1000;
    last = now;
    const before = run.ticks, oldX = run.x, oldY = run.y, wasFrozen = run.frozen;
    while (carry>=1 && !run.done) {
      carry--;
      const [x,y] = axes(), old = run.ticks;
      previousX = run.x; previousY = run.y;
      step(run,x,y);
      if (old===run.ticks) continue;
      if (run.ticks<=MAX_TICKS) record(actions,x,y);
      if (run.ticks===MAX_TICKS+1) {
        actions.length = 0;
        opts.status?.('Soutěžní limit 5 minut uplynul. Běh můžeš dokončit v tréninku.');
      }
    }
    if (before!==run.ticks) {
      const moved = oldX!==run.x || oldY!==run.y;
      const pickedUp = shownCount!==run.count;
      if (pickedUp) {
        pickupAnimationEnd = run.ticks+11;
        opts.cue?.('pickup');
      }
      if (pickedUp || wasFrozen!==run.frozen) updateHud();
      opts.setCollectionTime?.(timeMs(run));
      if (moved || pickedUp) drawMini();
    }
    // Draw between fixed simulation ticks without altering verified positions or timing.
    const x = previousX + (run.x-previousX)*carry;
    const y = previousY + (run.y-previousY)*carry;
    if (x!==paintedX || y!==paintedY || (before!==run.ticks && before<pickupAnimationEnd)) draw(x,y);
    if (run.done) {
      state = 'done';
      clearInput();
      opts.finish({success:true,actions,ms:timeMs(run)});
    } else if (run.ticks || keys.size || dx || dy) frame = requestAnimationFrame(loop);
    else carry = 0;
  }
  function press(event) {
    if (state!=='play' || !ready || run.frozen || !directionKeys.includes(event.code)) return;
    if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    keys.add(event.code);
    wake();
    event.preventDefault();
  }
  function point(event) {
    const box = field.getBoundingClientRect();
    const x = event.clientX-box.left-originX, y = event.clientY-box.top-originY;
    const distance = Math.hypot(x,y), scale = size/92;
    const strength = clamp((distance/scale-4)/28,0,1);
    dx = distance ? Math.round(8*x*strength/distance) : 0;
    dy = distance ? Math.round(8*y*strength/distance) : 0;
    if (dx || dy) wake();
    knob.style.transform = 'translate('+dx*size/36+'px,'+dy*size/36+'px)';
  }
  if (editing) {
    let dragId = null, gripX = 0, gripY = 0;
    function place(event) {
      const rect = field.getBoundingClientRect(), pad = size/2+7;
      const x = (event.clientX-rect.left)*width/rect.width - gripX;
      const y = (event.clientY-rect.top)*height/rect.height - gripY;
      settings.x = clamp((x-pad)/Math.max(1,width-2*pad),0,1);
      settings.y = clamp((y-pad)/Math.max(1,height-2*pad),0,1);
      layoutStick();
    }
    listen(field,'pointerdown',event=>{
      if (dragId!==null || event.button!==0 || zoom.contains(event.target)) return;
      const rect = field.getBoundingClientRect(), onStick = stick.contains(event.target);
      gripX = onStick ? (event.clientX-rect.left)*width/rect.width-dockX : 0;
      gripY = onStick ? (event.clientY-rect.top)*height/rect.height-dockY : 0;
      dragId = event.pointerId;
      field.setPointerCapture(dragId);
      event.preventDefault();
      stick.focus({preventScroll:true});
      place(event);
    });
    listen(field,'pointermove',event=>{ if (event.pointerId===dragId) place(event); });
    listen(field,'lostpointercapture',event=>{ if (event.pointerId===dragId) dragId=null; });
    listen(stick,'keydown',event=>{
      const delta = {ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowUp:[0,-.03],ArrowDown:[0,.03]}[event.key];
      if (!delta) return;
      event.preventDefault();
      settings.x = clamp(settings.x+delta[0],0,1);
      settings.y = clamp(settings.y+delta[1],0,1);
      layoutStick();
    });
  }
  listen(window,'keydown',press);
  listen(window,'keyup',event=>keys.delete(event.code));
  listen(window,'blur',clearInput);
  listen(field,'pointerdown',event=>{
    if (event.pointerType!=='touch' && event.pointerType!=='pen') return;
    if (state!=='play' || !ready || run.frozen || pointer!==null || event.button!==0 || event.target.closest('button')) return;
    event.preventDefault();
    canvas.focus({preventScroll:true});
    pointer = event.pointerId;
    field.setPointerCapture(pointer);
    const box = field.getBoundingClientRect(), x = event.clientX-box.left, y = event.clientY-box.top;
    const onStick = stick.offsetWidth>0 && Math.hypot(x-dockX,y-dockY)<=size/2+2;
    stick.classList.add('active');
    originX = onStick?dockX:x;
    originY = onStick?dockY:y;
    point(event);
  });
  listen(field,'pointermove',event=>{ if (event.pointerId===pointer) point(event); });
  for (const name of ['pointerup','pointercancel','lostpointercapture'])
    listen(field,name,event=>{ if (event.pointerId===pointer) releasePointer(); });
  listen(iceButton,'click',()=>{ if (state==='play' && run.frozen) thaw = true; });
  listen(zoom,'click',()=>{
    if ((state!=='play' && state!=='preview') || run.frozen) return;
    overview = !overview;
    zoomLabel();
    draw();
    if (!editing) canvas.focus({preventScroll:true});
  });
  const observer = new ResizeObserver(resize);
  observer.observe(field);
  opts.setCollectionTime?.(0);
  zoomLabel();
  updateHud();
  drawMini();
  resize();
  Promise.all([background.decode(),atlas.decode()]).then(()=>{
    if (state==='disposed') return;
    ready = true;
    draw();
    wake();
  }).catch(()=>{
    if (state!=='disposed') opts.status?.('Obrázky učebny se nepodařilo načíst. Zkus otevřít učebnu znovu.');
  });
  return {
    layoutStick,
    pause() {
      if (state!=='play') return;
      state = 'paused';
      cancelAnimationFrame(frame);
      frame = 0;
      clearInput();
    },
    resume() {
      if (state!=='paused') return;
      state = 'play';
      wake();
    },
    dispose() {
      state = 'disposed';
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearInput();
    }
  };
}
