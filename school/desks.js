import { attendanceInput, gradeInput, input, newAttendance, newGrading, notes, registerPageSize } from './desk-rules.js';

const covers = ['#efa746', '#de8070', '#80accc', '#ac90c5', '#71b29e', '#d2bc5e'];
const esc = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const disable = value => value ? ' disabled' : '';

function pager(page, count, notebook = false) {
  return `<nav class="ds-pages" aria-label="Stránky">
    <button data-key="prev" aria-label="Předchozí stránka"${disable(page === 0)}>‹</button>
    <span aria-label="Stránka ${page + 1} z ${count}">${page + 1} / ${count}</span>
    <button data-key="next" aria-label="Další stránka"${notebook ? ' aria-keyshortcuts="E" title="Další stránka (E)"' : ''}${disable(page + 1 >= count)}>›</button>
  </nav>`;
}

function result(title, subtitle, statLabel, stat, errors, message, reason) {
  return `<section class="ds-result"><div class="ds-seal" aria-hidden="true">✓</div>
    <h2>${title}</h2><p>${subtitle}</p>
    <dl><div><dt>${statLabel}</dt><dd>${stat}</dd></div><div><dt>Počet chyb</dt><dd>${errors}</dd></div></dl>
    <div class="ds-feedback"><b>${esc(message)}</b><p>${esc(reason)}</p></div>
    <button class="ds-primary" data-key="finish">Pokračovat <span aria-hidden="true">›</span></button></section>`;
}

// Keep keyboard focus across page turns and prevent stale controls from acting after a pause.
function surface(root, opts, click) {
  const view = document.createElement('div');
  view.className = 'ds';
  root.replaceChildren(view);
  let paused = false, disposed = false, running = null;
  view.addEventListener('click', event => {
    const key = event.target.closest('button[data-key]')?.dataset.key;
    if (!paused && !disposed && key) click(key);
  });
  return {
    view,
    html(html, firstKey) {
      const focused = view.contains(document.activeElement);
      const key = document.activeElement?.dataset.key;
      view.innerHTML = html;
      if (focused) {
        const buttons = [...view.querySelectorAll('button[data-key]:not(:disabled)')];
        (buttons.find(b => b.dataset.key === key) || buttons.find(b => b.dataset.key === firstKey) || buttons[0])?.focus({ preventScroll: true });
      }
    },
    clock(enabled) {
      const next = enabled && !paused && !disposed;
      if (running !== next) { running = next; opts.setClockRunning?.(next); }
    },
    pause() { paused = view.inert = true; this.clock(false); },
    resume() { if (!disposed) paused = view.inert = false; },
    dispose() { disposed = true; view.inert = true; view.remove(); }
  };
}

// The desk artwork follows the Android board's coordinates. The two objects also have real buttons.
function paintDesk(canvas, s) {
  const c = canvas.getContext('2d');
  if (!c) return;
  c.scale(canvas.width / 332, canvas.height / 209);
  const box = (x, y, w, h, color, radius = 0) => {
    c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, radius); c.fill();
  };
  const oval = (x, y, rx, ry, color) => {
    c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI); c.fill();
  };
  const line = (x, y, x2, y2, color, width = 1) => {
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
  };
  const text = (value, x, y, font, color, align = 'left') => {
    c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(value, x, y);
  };
  const held = s.stage === 'holding';
  box(0, 0, 332, 209, '#cedcd0', 8);
  box(9, 8, 314, 111, '#dce6d6', 5);
  box(15, 21, 65, 53, '#99ad9b', 2); box(18, 24, 59, 47, '#c6e0df');
  line(48, 24, 48, 72, '#edf0dc', 2); line(18, 47, 77, 47, '#edf0dc', 2);
  box(12, 72, 71, 4, '#a99572', 1);
  box(121, 17, 128, 62, '#a28c6b', 3); box(124, 20, 122, 56, '#577f69', 1);
  text('2. B', 134, 44, 'bold 18px Barlow, sans-serif', '#edf2d9');
  line(135, 51, 166, 51, '#a9c7af'); line(136, 60, 150, 60, '#a9c7af');
  box(131, 73, 14, 2, '#fff8dc'); box(222, 71, 14, 4, '#abc1aa');
  oval(289, 41, 16, 16, '#879b88'); oval(289, 41, 13.5, 13.5, '#fffbed');
  for (let i = 0; i < 4; i++) {
    c.save(); c.translate(289, 41); c.rotate(i * Math.PI / 2);
    line(0, -11, 0, -9, '#6c7666'); c.restore();
  }
  line(289, 41, 295, 41, '#374c40', 1.4); line(289, 41, 286, 34, '#374c40', 1.4);
  c.save(); c.translate(177, 127); c.scale(held ? -2.55 : 2.55, 2.55);
  box(-7, -13, 14.5, 16, '#fafaf0', 2.4); box(-10, -12, 5, 7, '#eef2e8', 2);
  box(6, -12, 5, 7, '#e8eee1', 2); box(-9.7, -6, 3.6, 7, '#d6a784', 1.5);
  box(7.4, -6, 3.6, 7, '#d6a784', 1.5);
  for (let i = 0; i < 3; i++) line(-6, -8.6 + i * 1.35, 6.4, -8.3 + i * 1.35, '#626d68', .55);
  oval(0, -13.1, 3, 2.6, '#d9ab86'); oval(-.2, -20.3, 8.2, 9.3, '#4b4135');
  oval(0, -18.9, 7.6, 8.4, '#e7b997'); oval(-7, -18.2, 1.6, 2.5, '#d3a181');
  oval(7, -18.2, 1.6, 2.5, '#d3a181'); oval(-.8, -26, 6.9, 3.8, '#4b4135');
  oval(-5.7, -23.9, 2.3, 3.7, '#524839'); oval(5.7, -24.4, 1.7, 3.1, '#5b5143');
  line(-4, -20.6, -1.7, -20.8, '#66523e', .8); line(2.7, -20.8, 4.9, -20.6, '#66523e', .8);
  oval(-2.3, -19.2, .77, .92, '#203d34'); oval(4.1, -19.2, .77, .92, '#203d34');
  line(1, -19, 1.5, -16.5, '#bc8b6c', .8); line(-1.3, -14.5, 2.9, -14.6, '#a4715b', .8); c.restore();
  box(26, 178, 8, 30, '#977455', 1); box(295, 178, 8, 30, '#977455', 1);
  box(12, 185, 308, 14, '#b59069', 3); box(1, 124, 330, 67, '#88684f', 6);
  box(2, 121, 328, 58, '#d3aa7a', 5); line(6, 124, 326, 124, '#edcd99', 1.4);
  line(141, 164, 185, 164, '#bd936b', .8); line(176, 169, 202, 169, '#bd936b', .8);
  if (held) box(14, 57, 121, 105, '#ecc268', 5);
  box(60, 114, 24, 29, '#526663', 2); box(45, 140, 54, 5, '#425851', 2);
  box(18, 61, 113, 67, '#334a49', 5); box(23, 66, 103, 54, '#234e63', 2);
  box(28, 71, 93, 9, '#34657b', 1); oval(34, 75, 1.5, 1.5, '#a8dcce');
  text('Bakalář', 33, 100, 'bold 20px Barlow, sans-serif', '#fff9e7');
  line(34, 107, 81, 107, '#86bdc3', 1.2); line(34, 112, 66, 112, '#719ca7');
  box(33, 146, 69, 13, '#53665e', 2);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 10; col++)
    box(36 + col * 6.3, 148 + row * 4.5, 4.7, 2.6, '#a5b3a5', .5);
  oval(113, 153, 4.3, 6, '#65766c'); line(113, 149, 113, 152, '#bac4b3');
  function book(id, x, y, angle) {
    c.save(); c.translate(x, y); c.rotate(angle * Math.PI / 180);
    box(-32, 0, 65, 28, '#6d614b', 2); box(-31, -1, 63, 26, '#f0e2bc', 2);
    box(-32, -4, 65, 26, covers[id % covers.length], 2); box(-29, -4, 3, 26, '#23372c4a', 1);
    box(-23, .5, 53, 15, '#fffbed', 1);
    text(s.names[id], 3.5, 10.4, 'bold 6.6px DM, sans-serif', '#203d34', 'center'); c.restore();
  }
  const first = s.completed + Number(held);
  oval(268, 159, 40, 9, '#79513636');
  for (let i = Math.min(3, s.order.length - first) - 1; i >= 0; i--)
    book(s.order[first + i], 268, (held ? 137 : 132) + i * 3.6, -7 + i * 4);
  if (held) {
    book(s.order[s.completed], 178, 117, 6);
    oval(146, 125, 3.8, 5, '#d5a683'); oval(209, 129, 3.8, 5, '#d5a683');
  }
  const x = held ? 70 : 268, y = held ? 45 : 106;
  oval(x, y, 10, 10, '#efb547');
  line(x, y - 5, x, y + 4, '#263c30', 1.6);
  line(x - 3.5, y, x, y + 4, '#263c30', 1.6); line(x, y + 4, x + 3.5, y, '#263c30', 1.6);
}

export function mountAttendance(root, opts) {
  const s = newAttendance(opts), actions = [];
  let confirmation = false, timer = null, due = 0, remaining = 0, forgiven = 0, finished = false;
  const ui = surface(root, opts, press);
  const pageCount = Math.ceil(s.names.length / registerPageSize);

  function desk() {
    const held = s.stage === 'holding';
    const title = held ? s.roster[s.completed] : s.completed ? s.roster[s.completed - 1] : 'Vezmi první sešit';
    const hint = held ? 'V třídní knize najdi stejné jméno.' : 'Hromádka sešitů leží napravo od Skalníka.';
    const action = held ? 'open' : 'take';
    const label = held ? 'Otevřít Bakalář' : 'Vzít sešit';
    ui.html(`<div class="ds-desk"><div class="ds-scene"><div class="ds-art">
      <canvas width="996" height="627" aria-hidden="true"></canvas>
      <button class="ds-hotspot ds-${action}" data-key="${action}" aria-label="${label} ${held ? 'na počítači' : 'ze stolu'}"></button></div></div>
      <section class="ds-slip"><p class="ds-kicker">${held ? 'Sešit v ruce' : s.completed ? 'Zapsáno v třídní knize' : 'Sešity na stole'}</p>
      <h2>${esc(title)}</h2><p>${hint}</p><button class="ds-primary" data-key="${action}">${label} <span aria-hidden="true">›</span></button>
      <div class="ds-meter"><div><span>Zapsané sešity</span><strong>${s.completed} / ${s.order.length}</strong></div>
      <div class="ds-bars">${s.order.map((_, i) => `<i class="${i < s.completed ? 'filled' : ''}"></i>`).join('')}</div></div></section></div>`, action);
    paintDesk(ui.view.querySelector('canvas'), s);
    opts.status?.(held ? `Na sešitě je napsáno ${title}. Otevři Bakalář na počítači.` : `${title}. ${hint}`);
  }

  function register() {
    const absence = s.stage === 'absence' && !confirmation;
    const row = s.order[confirmation ? s.completed - 1 : s.completed];
    const hint = confirmation ? 'Sešit zapsán.' : s.wrong >= 0 ? 'Chybný zápis. Zkontroluj jméno i sloupec.' :
      absence ? 'Zaškrtni absenci u žáka bez sešitu.' : 'Vyber jméno a sloupec Sešit.';
    let rows = '';
    for (let i = s.page * registerPageSize; i < Math.min(s.names.length, (s.page + 1) * registerPageSize); i++) {
      const checked = s.marked.has(i), name = esc(s.names[i]);
      rows += `<div class="ds-row ${s.wrong === i ? 'wrong' : checked ? 'checked' : ''}">
        <button data-key="${input.present + i}" class="ds-presence" aria-label="Zapsat ${name}"${disable(checked || absence || confirmation)}>
          <strong>${name}</strong><i aria-hidden="true">${checked ? '✓' : ''}</i></button>
        <button data-key="${input.absent + i}" class="ds-absence" aria-label="Chybí ${name}"${disable(confirmation || (!absence && checked))}>
          <i aria-hidden="true"></i></button></div>`;
    }
    ui.html(`<div class="ds-register"><div class="ds-idcard" style="--cover:${absence ? '#dda58e' : covers[row % covers.length]}">
      <div><p class="ds-kicker">${absence ? 'Kontrola docházky' : 'Jméno na sešitu'}</p>
      <h2>${absence ? 'Kdo neodevzdal sešit?' : esc(s.names[row])}</h2></div>
      ${absence || confirmation ? '' : '<button data-key="back">‹ Ke stolu</button>'}</div>
      <section class="ds-screen"><div class="ds-screenbar"><h3>Bakalář</h3>
      ${pageCount > 1 ? pager(s.page, pageCount) : '<span>Třídní kniha</span>'}</div>
      <p class="ds-crumb">2. B &nbsp; / &nbsp; Informatika &nbsp; / &nbsp; Docházka</p>
      <div class="ds-cols"><span>Jméno žáka</span><span>Sešit</span><span>Chybí</span></div>
      ${rows}<p class="ds-registerhint${s.wrong >= 0 ? ' wrong' : ''}">${hint}</p></section></div>`, 'back');
    if(opts.guide && !confirmation){
      const key=absence ? input.absent+s.absent : input.present+row;
      ui.view.querySelector(`[data-key="${key}"] i`)?.classList.add('guide-target');
    }
    opts.status?.(confirmation || absence ? hint : `${s.names[row]}. ${hint}`);
  }

  function render() {
    ui.clock(s.stage !== 'done' && !confirmation);
    if (confirmation || s.stage === 'register' || s.stage === 'absence') register();
    else if (s.stage !== 'done') desk();
    else {
      const last = s.absent >= 0 ? s.names[s.absent] : s.roster.at(-1);
      ui.html(result('Docházka zapsána', 'Všechny sešity jsou v třídní knize.', 'Zapsané sešity',
        s.completed + ' / ' + s.order.length, s.mistakes - forgiven, s.absent >= 0 ? 'Nepřítomný žák' : 'Poslední zápis', last), 'finish');
      opts.status?.('Docházka je zapsaná.');
    }
  }
  function confirmFor(ms) {
    remaining = ms;
    due = performance.now() + ms;
    timer = setTimeout(() => { timer = null; confirmation = false; render(); }, ms);
  }
  function press(key) {
    if (confirmation || finished) return;
    if (key === 'finish' && s.stage === 'done') {
      finished = true; opts.finish({ success: true, actions, roster: s.roster }); return;
    }
    const action = Object.hasOwn(input, key) ? input[key] : Number(key);
    const completed = s.completed, mistakes = s.mistakes;
    if (!attendanceInput(s, action)) return;
    actions.push(action);
    if (s.mistakes > mistakes) {
      if (opts.mistake?.() === true) forgiven++;
      opts.cue?.('wrong');
    } else if (s.completed !== completed || s.stage === 'done') opts.cue?.('stamp');
    else if (action === input.take) opts.cue?.('pickup');
    if (s.completed !== completed) { confirmation = true; confirmFor(900); }
    render();
  }
  render();
  return {
    pause() {
      ui.pause();
      if (timer !== null) { clearTimeout(timer); timer = null; remaining = Math.max(0, due - performance.now()); }
    },
    resume() {
      ui.resume();
      if (confirmation && timer === null) confirmFor(remaining);
      ui.clock(s.stage !== 'done' && !confirmation);
    },
    dispose() { clearTimeout(timer); confirmation = false; finished = true; ui.dispose(); }
  };
}

export function mountGrading(root, opts) {
  const narrow = matchMedia('(max-width:670px)');
  const s = newGrading(opts);
  let page = 0, reader = false, enlarged = false, forgiven = 0, lastForgiven = false;
  let showRows = false;
  let hint = '', drag = null, suppressClick = false, finished = false;
  const ui = surface(root, opts, press);
  const current = () => s.marks.length;
  const complete = () => current() === s.names.length;
  const blank = () => s.missing[current()] === page;
  function feedback() {
    const i = current() - 1;
    const correct = (s.marks[i] > 0) === (s.missing[i] < 0);
    return {
      title: (correct ? 'Správně' : lastForgiven ? 'Chyba prominuta' : 'Chybná značka') + ' · ' + s.names[i],
      reason: s.missing[i] < 0 ? 'Patří sem +. Všechny stránky byly vyplněné.' :
        `Patří sem −. Stránka ${s.missing[i] + 1} byla prázdná.`
    };
  }
  function leaf() {
    const [heading, example, annotation] = notes[page];
    return `<span class="ds-leaf" aria-hidden="true">${blank() ? '' :
      `<b>${esc(heading)}</b><code>${esc(example)}</code><span>${esc(annotation)}</span>`}</span>`;
  }
  function pageDescription() {
    return `Stránka ${page + 1} z ${s.pageCount}. ${notes[page][0]}. ${blank() ? 'Prázdná stránka.' : notes[page].slice(1).join(' ')}`;
  }
  function ledger() {
    const start = Math.floor(current() / 4) * 4;
    const rows = s.names.slice(start, start + 4).map((name, offset) => {
      const i = start + offset, active = i === current(), [first, last] = name.split(' ');
      const buttons = [1, -1].map(sign => {
        const checked = s.marks[i] === sign;
        const symbol = sign === 1 ? '+' : '−';
        return `<button data-key="mark-${i}-${sign}" aria-label="${sign === 1 ? 'Plus' : 'Minus'} ${esc(name)}"
          class="ds-sign ${sign === 1 ? 'plus' : 'minus'} ${checked ? 'marked' : active ? 'active' : ''}"${disable(i < current())}>
          <span aria-hidden="true">${active || checked ? symbol : '·'}</span></button>`;
      }).join('');
      return `<div class="ds-student${active ? ' current' : ''}"><span>${esc(first)}<strong>${esc(last)}</strong></span>${buttons}</div>`;
    }).join('');
    const f = current() ? feedback() : null;
    const gradeSheet = `<section class="ds-ledger" data-expanded="${showRows}"><div class="ds-ledgertitle"><h3>Skalníkův zápisník</h3>
        <button class="ds-class-toggle" data-key="rows" aria-expanded="${showRows}">${showRows ? 'Skrýt seznam' : 'Jména na listu'}</button></div>
        <div class="ds-ledgerhead"><span>Jméno</span><strong>+</strong><strong>−</strong></div>${rows}
        <small>List ${start / 4 + 1} / ${Math.ceil(s.names.length / 4)}</small></section>`;
    const preview = `<button data-key="read" class="ds-preview" aria-label="${esc(pageDescription())} Zvětšit stránku.">${leaf()}
          <span class="ds-zoomlink"><i aria-hidden="true"></i> Zvětšit stránku</span></button>`;
    const pages = pager(page, s.pageCount, true);
    const notebook = `<section class="ds-notebook" style="--cover:${covers[current() % covers.length]}"><h3>${esc(notes[page][0])}</h3>
      ${narrow.matches ? pages + preview : preview + pages}</section>`;
    ui.html(`<div class="ds-grading"><div class="ds-gradehead"><div><p class="ds-kicker">Sešit ${current() + 1} / ${s.names.length}</p>
        <h2>${esc(s.names[current()])}</h2></div><i class="ds-bookicon" aria-hidden="true"></i></div>
      <div class="ds-wood">${narrow.matches ? notebook + gradeSheet : gradeSheet + notebook}</div>
      <div class="ds-gradefeedback">${hint ? `<h3>Zkontroluj jméno</h3><p>${esc(hint)}</p>` :
        f ? `<h3>${esc(f.title)}</h3><p>${esc(f.reason)}</p>` :
        '<h3>Prolistuj sešit a zapiš značku.</h3><p><b>+</b> Všechny stránky jsou vyplněné.</p><p><b>−</b> Alespoň jedna stránka je prázdná.</p>'}
      </div></div>`, 'read');
  }
  function showReader() {
    const guidance = enlarged ? 'Pro čtení posouvej stránku tažením.' : 'Listuj šipkami nebo přejetím po stránce.';
    ui.html(`<section class="ds-reader"><div class="ds-readerhead"><div><p class="ds-kicker">Žákovský sešit · ${esc(s.names[current()])}</p>
      <h2>${esc(notes[page][0])}</h2></div><button data-key="close">‹ K sešitům</button></div>
      <div class="ds-viewport${enlarged ? ' enlarged' : ''}"><button data-key="zoom" class="ds-readerleaf"
        aria-label="${esc(pageDescription())} ${enlarged ? 'Celá stránka' : 'Přiblížit text'}">${leaf()}</button></div>
      <div class="ds-readertools">${pager(page, s.pageCount, true)}
        <button data-key="zoom" class="ds-zoom">${enlarged ? 'Celá stránka' : 'Přiblížit text'}</button></div>
      <p class="ds-readerhelp">${guidance}</p></section>`, 'zoom');
    if (enlarged) {
      const area = ui.view.querySelector('.ds-viewport');
      area.scrollLeft = (area.scrollWidth - area.clientWidth) * .08;
      area.scrollTop = (area.scrollHeight - area.clientHeight) * .045;
    }
  }
  function render() {
    ui.clock(!complete());
    if (complete()) {
      const f = feedback();
      ui.html(result('Sešity zkontrolovány', 'Zápisník obsahuje značku u každého žáka.', 'Správné značky',
        (s.names.length - s.mistakes) + ' / ' + s.names.length, s.mistakes - forgiven, f.title, f.reason), 'finish');
      opts.status?.('Kontrola sešitů dokončena. ' + f.title + '. ' + f.reason);
    } else {
      if (reader) showReader();
      else ledger();
      if(opts.guide){
        const more=page<s.pageCount-1 && !blank();
        const key=more?'next':reader?'close':`mark-${current()}-${s.missing[current()]<0?1:-1}`;
        ui.view.querySelector(`[data-key="${key}"]`)?.classList.add('guide-target');
      }
      opts.status?.(hint || (reader ? pageDescription() : 'Na řadě je ' + s.names[current()] + '.'));
    }
  }
  function turn(direction) {
    const next = page + direction;
    if (next < 0 || next >= s.pageCount) return;
    page = next; hint = ''; opts.cue?.('page'); render();
  }
  function press(key) {
    if (finished) return;
    if (complete()) {
      if (key === 'finish') {
        finished = true; opts.finish({ success: true, actions: s.marks, roster: s.names });
      }
      return;
    }
    if (key === 'next' || key === 'prev') return turn(key === 'next' ? 1 : -1);
    if (key === 'rows') showRows = !showRows;
    else if (key === 'read') { reader = true; enlarged = false; }
    else if (key === 'close') { reader = enlarged = false; }
    else if (key === 'zoom' && reader) enlarged = !enlarged;
    else if (key.startsWith('mark-') && !reader) {
      const match = /^mark-(\d+)-(-?1)$/.exec(key);
      if (!match) return;
      if (Number(match[1]) !== current()) hint = 'Teď je na řadě ' + s.names[current()] + '.';
      else {
        const previous = s.mistakes;
        gradeInput(s, Number(match[2]));
        opts.cue?.(s.mistakes > previous ? 'wrong' : 'grade');
        lastForgiven = s.mistakes > previous && opts.mistake?.() === true;
        if (lastForgiven) forgiven++;
        page = 0; hint = '';
      }
    } else return;
    render();
  }
  ui.view.addEventListener('pointerdown', e => {
    const area = e.target.closest('.ds-viewport');
    if (!area || !e.isPrimary || e.button !== 0 || ui.view.inert) return;
    suppressClick = false;
    drag = { area, id: e.pointerId, x: e.clientX, y: e.clientY, left: area.scrollLeft, top: area.scrollTop, moved: false };
    // Capture on the button so an undragged tap still activates page zoom.
    (e.target.closest('button') || area).setPointerCapture(e.pointerId);
  });
  ui.view.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 7) drag.moved = true;
    if (drag.moved && enlarged) {
      drag.area.scrollLeft = drag.left - dx;
      drag.area.scrollTop = drag.top - dy;
    }
  });
  ui.view.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    suppressClick = drag.moved;
    drag = null;
    if (!enlarged && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1);
  });
  ui.view.addEventListener('pointercancel', () => { drag = null; });
  ui.view.addEventListener('click', e => {
    if (suppressClick) { suppressClick = false; if (e.target.closest('.ds-viewport')) e.stopImmediatePropagation(); }
  }, true);
  function nextPage(event) {
    if (event.key.toLowerCase() !== 'e' || event.repeat || event.defaultPrevented ||
        event.altKey || event.ctrlKey || event.metaKey || event.isComposing ||
        ui.view.inert || ui.view.closest('[inert]') ||
        event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const next = ui.view.querySelector('button[data-key="next"]:enabled');
    if (next) { event.preventDefault(); next.click(); }
  }
  window.addEventListener('keydown', nextPage);
  const reorder = () => { if (ui.view.querySelector('.ds-wood')) ledger(); };
  narrow.addEventListener('change', reorder);
  render();
  return {
    pause() { drag = null; ui.pause(); },
    resume() { ui.resume(); ui.clock(!complete()); },
    dispose() { window.removeEventListener('keydown', nextPage); narrow.removeEventListener('change', reorder); drag = null; finished = true; ui.dispose(); }
  };
}
